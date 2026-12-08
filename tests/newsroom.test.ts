import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * In-memory stand-in for the Neon query function. It answers exactly the
 * statements lib/newsroom/store.ts sends, so the store's own logic (validation,
 * ordering, photo clean-up) runs for real without a database.
 */
const fake = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const state = { posts: [] as Row[], media: new Map<string, { mime: string; data: string }>(), meta: new Map<string, Row>() };
  const POST_KEYS = ["id", "lang", "category", "title", "summary", "body", "author", "image", "published_at"];

  async function query(text: string, params: unknown[] = []): Promise<Row[]> {
    const sql = text.replace(/\s+/g, " ").trim();
    if (sql.startsWith("SELECT lang, title, description FROM post_meta")) {
      return [...state.meta.values()].filter((m) => m.post_id === params[0]);
    }
    if (sql.startsWith("WITH input AS") && sql.includes("post_meta")) {
      // Same effect as the real statement: empty editions are cleared, the rest written.
      const [postId, langs, titles, descriptions] = params as [string, string[], (string | null)[], (string | null)[]];
      langs.forEach((lang, i) => {
        const key = `${postId}:${lang}`;
        if (titles[i] === null && descriptions[i] === null) state.meta.delete(key);
        else state.meta.set(key, { post_id: postId, lang, title: titles[i], description: descriptions[i] });
      });
      return [];
    }
    if (sql.startsWith("SELECT") && sql.includes("FROM posts WHERE id")) {
      return state.posts.filter((p) => p.id === params[0]);
    }
    if (sql.startsWith("UPDATE posts")) {
      const row = state.posts.find((p) => p.id === params[0]);
      if (!row) return [];
      ["lang", "category", "title", "summary", "body", "author", "image"].forEach((key, i) => (row[key] = params[i + 1]));
      return [row];
    }
    if (sql.startsWith("SELECT") && sql.includes("FROM posts")) {
      return [...state.posts].sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
    }
    if (sql.startsWith("INSERT INTO posts")) {
      const row = Object.fromEntries(POST_KEYS.map((key, i) => [key, params[i]]));
      state.posts.push(row);
      return [row];
    }
    if (sql.startsWith("DELETE FROM posts")) {
      const index = state.posts.findIndex((p) => p.id === params[0]);
      return index < 0 ? [] : state.posts.splice(index, 1);
    }
    if (sql.startsWith("INSERT INTO media")) {
      state.media.set(String(params[0]), { mime: String(params[1]), data: String(params[2]) });
      return [];
    }
    if (sql.startsWith("DELETE FROM media")) {
      state.media.delete(String(params[0]));
      return [];
    }
    if (sql.startsWith("SELECT encode(bytes")) {
      const file = state.media.get(String(params[0]));
      return file ? [{ data: file.data }] : [];
    }
    throw new Error(`Unexpected SQL in test: ${sql}`);
  }

  return { state, query };
});

vi.mock("../lib/db", () => ({
  db: () => ({ query: fake.query }),
  isDatabaseConfigured: () => true,
}));

import { AttemptLimiter, createSessionToken, readSessionToken, SESSION_TTL_MS, sessionKey, verifySessionToken } from "../lib/admin/auth";
import { hashPassword, verifyPassword } from "../lib/admin/password";
import { normalizeEmail } from "../lib/admin/repository";
import { getArticle, getNewsroomArticles } from "../lib/news";
import { postToArticle } from "../lib/newsroom/article";
import { parseMetaForm, storyMeta } from "../lib/newsroom/meta";
import { metaOverridesFor, readMetaOverrides, saveMetaOverrides } from "../lib/newsroom/meta-store";
import { cleanText, detectImageType, parsePostInput, type PostInput } from "../lib/newsroom/schema";
import { createPost, deletePost, getPost, listPosts, readUpload, saveUpload, updatePost } from "../lib/newsroom/store";
import { idFromSlug } from "../lib/parse";

const validInput = {
  lang: "pa",
  category: "news",
  title: "  Ludhiana   gets a new bus terminal  ",
  summary: "The city opened a bus terminal with 40 bays on Friday, replacing the old stand near the clock tower.",
  body: "The terminal took two years to build.\r\n\r\n\r\nIt has waiting halls, a ticket office and parking for 300 cars. Officials said buses will start running from Monday morning.",
  author: "Harpreet Kaur",
  imageUrl: "",
};

describe("parsePostInput", () => {
  it("accepts a complete story and tidies its text", () => {
    const result = parsePostInput(validInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.title).toBe("Ludhiana gets a new bus terminal");
    expect(result.data.body).toBe(
      "The terminal took two years to build.\n\nIt has waiting halls, a ticket office and parking for 300 cars. Officials said buses will start running from Monday morning.",
    );
  });

  it("accepts each of the five sections", () => {
    for (const category of ["news", "sports", "entertainment", "technology", "digital-play"]) {
      expect(parsePostInput({ ...validInput, category }).ok).toBe(true);
    }
  });

  it("reports each bad field by name", () => {
    const result = parsePostInput({ ...validInput, category: "", title: "Short", imageUrl: "http://insecure.example/a.jpg", author: undefined });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["author", "category", "imageUrl", "title"]);
  });

  it("rejects a language or a retired section", () => {
    const result = parsePostInput({ ...validInput, lang: "fr", category: "punjab" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toMatchObject({ lang: "lang", category: "category" });
  });

  it("accepts an https photo link", () => {
    expect(parsePostInput({ ...validInput, imageUrl: "https://example.com/photo.jpg" }).ok).toBe(true);
  });

  it("strips control characters from story text", () => {
    expect(cleanText("one\u0000 two\u0007\nthree")).toBe("one two\nthree");
  });
});

describe("detectImageType", () => {
  it("recognises JPG, PNG and WebP by their first bytes", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe("png");
    expect(detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
  });

  it("refuses anything else, whatever it is called", () => {
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(new Uint8Array([]))).toBeNull();
  });
});

describe("admin passwords", () => {
  it("verifies the right password and nothing else", async () => {
    const stored = await hashPassword("river@desk42");
    expect(stored).toMatch(/^scrypt\$16384\$8\$1\$[\w-]+\$[\w-]+$/);
    expect(await verifyPassword("river@desk42", stored)).toBe(true);
    expect(await verifyPassword("river@Desk42", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("never matches a malformed hash", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "plain-text-password")).toBe(false);
    expect(await verifyPassword("x", "scrypt$0$8$1$c2FsdA$aGFzaA")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$16384$8$1$c2FsdA$aGFzaA")).toBe(false);
  });

  it("compares emails case-insensitively", () => {
    expect(normalizeEmail("  Admin@Example.COM ")).toBe("admin@example.com");
  });
});

describe("admin sessions", () => {
  const key = sessionKey("s".repeat(32), "scrypt$hash-one");
  const now = 1_700_000_000_000;

  it("accepts a fresh token and carries the admin id", () => {
    const token = createSessionToken(key, 7, now);
    expect(verifySessionToken(token, key, now + 1000)).toBe(true);
    expect(readSessionToken(token)).toEqual({ adminId: 7, expires: now + SESSION_TTL_MS });
  });

  it("rejects expired, tampered or foreign tokens", () => {
    const token = createSessionToken(key, 7, now);
    const [, expires, signature] = token.split(".");
    expect(verifySessionToken(token, key, now + SESSION_TTL_MS + 1)).toBe(false);
    expect(verifySessionToken(`8.${expires}.${signature}`, key, now)).toBe(false);
    expect(verifySessionToken(`7.${Number(expires) + 1}.${signature}`, key, now)).toBe(false);
    // A password change gives a new hash, which signs out old sessions.
    expect(verifySessionToken(token, sessionKey("s".repeat(32), "scrypt$hash-two"), now)).toBe(false);
    expect(verifySessionToken("garbage", key, now)).toBe(false);
    expect(readSessionToken("1.2.3.4")).toBeNull();
  });

  it("locks an address out after too many failures until the window ends", () => {
    const limiter = new AttemptLimiter(2, 60_000);
    expect(limiter.retryAfterMs("1.2.3.4", 0)).toBe(0);
    limiter.fail("1.2.3.4", 0);
    expect(limiter.retryAfterMs("1.2.3.4", 5)).toBe(0);
    limiter.fail("1.2.3.4", 10);
    expect(limiter.retryAfterMs("1.2.3.4", 20)).toBe(59_980);
    expect(limiter.retryAfterMs("5.6.7.8", 20)).toBe(0);
    expect(limiter.retryAfterMs("1.2.3.4", 60_001)).toBe(0);
  });

  it("clears an address after a successful sign-in", () => {
    const limiter = new AttemptLimiter(1, 60_000);
    limiter.fail("1.2.3.4", 0);
    limiter.reset("1.2.3.4");
    expect(limiter.retryAfterMs("1.2.3.4", 1)).toBe(0);
  });

  it("keeps a bounded number of addresses, dropping the oldest", () => {
    const limiter = new AttemptLimiter(1, 60_000, 3);
    ["a", "b", "c", "d"].forEach((k) => limiter.fail(k, 0));
    expect(limiter.retryAfterMs("a", 1)).toBe(0);
    expect(limiter.retryAfterMs("d", 1)).toBeGreaterThan(0);
  });
});

describe("newsroom store", () => {
  const input = (overrides: Partial<PostInput> = {}): PostInput => {
    const parsed = parsePostInput(validInput);
    if (!parsed.ok) throw new Error("fixture is invalid");
    return { ...parsed.data, ...overrides };
  };

  beforeEach(() => {
    fake.state.posts.length = 0;
    fake.state.media.clear();
  });

  it("starts empty, then lists stories newest first", async () => {
    expect(await listPosts()).toEqual([]);
    const first = await createPost(input(), null, new Date("2026-12-01T10:00:00Z"));
    const second = await createPost(input({ title: "Second story about the terminal" }), null, new Date("2026-12-02T10:00:00Z"));
    expect((await listPosts()).map((p) => p.id)).toEqual([second.id, first.id]);
  });

  it("deletes a story together with its uploaded photo", async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const image = await saveUpload(bytes);
    expect(image).toMatch(/^\/media\/[0-9a-f-]{36}\.jpg$/);
    const name = image.slice("/media/".length);
    const stored = await readUpload(name);
    expect(stored?.type).toBe("image/jpeg");
    expect(new Uint8Array(stored?.bytes ?? [])).toEqual(bytes);

    const post = await createPost(input(), image);
    expect((await deletePost(post.id))?.id).toBe(post.id);
    expect(await listPosts()).toEqual([]);
    expect(fake.state.media.size).toBe(0);
    expect(await deletePost(post.id)).toBeNull();
  });

  it("refuses uploads that are not pictures", async () => {
    await expect(saveUpload(new TextEncoder().encode("<svg/>"))).rejects.toThrow(/Unsupported/);
    expect(fake.state.media.size).toBe(0);
  });

  it("only looks up upload names it could have created", async () => {
    const spy = vi.spyOn(fake, "query");
    expect(await readUpload("../secret.txt")).toBeNull();
    expect(await readUpload("secret.txt")).toBeNull();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("rejects a stored photo link that isn't an upload or https", async () => {
    const row = { id: "abcdef0123", lang: "en", category: "news", title: "T", summary: "", body: "", author: "", published_at: "2026-12-01T00:00:00Z" };
    fake.state.posts.push({ ...row, image: "javascript:alert(1)" });
    await expect(listPosts()).rejects.toThrow(/not valid/);
    fake.state.posts.length = 0;
    fake.state.posts.push({ ...row, image: "/media/00000000-0000-0000-0000-000000000000.png" });
    expect(await listPosts()).toHaveLength(1);
  });

  it("serves a published story as an article with its own permalink", async () => {
    const post = await createPost(input(), "https://example.com/bus.jpg");
    const article = postToArticle(post);
    expect(article).toMatchObject({ id: post.id, lang: "pa", category: "news", origin: "newsroom", author: "Harpreet Kaur" });
    expect(article.source).toBe("ਤਰਨ ਅੱਪਡੇਟਸ");
    expect(idFromSlug(article.slug)).toBe(post.id);
    expect(article.link).toContain(`/pa/news/`);
  });

  it("serves a Punjabi story to readers straight from the database, in Punjabi", async () => {
    const post = await createPost(input({ lang: "pa" }));
    // Found without waiting on any outside feed; the pages translate it for the other editions.
    expect(await getArticle(post.id)).toMatchObject({ title: post.title, lang: "pa" });
  });

  it("treats a post typed in Punjabi but saved as English (the old form) as Punjabi", async () => {
    const parsed = parsePostInput({ ...validInput, lang: "en", title: "ਲੁਧਿਆਣਾ ਵਿੱਚ ਨਵਾਂ ਬੱਸ ਅੱਡਾ ਖੁੱਲ੍ਹਿਆ" });
    if (!parsed.ok) throw new Error("test input should be valid");
    const article = postToArticle(await createPost(parsed.data));
    expect(article.lang).toBe("pa");
    expect(article.link).toContain("/pa/news/");
    // English typed under English stays English.
    expect(postToArticle(await createPost(input({ lang: "en" }))).lang).toBe("en");
  });

  it("edits a story in place, keeping its id and publish time", async () => {
    const post = await createPost(input({ lang: "en" }), "https://example.com/old.jpg", new Date("2026-12-01T00:00:00Z"));
    const changed = await updatePost(post.id, input({ lang: "pa", title: "ਲੁਧਿਆਣਾ ਵਿੱਚ ਨਵਾਂ ਬੱਸ ਅੱਡਾ ਖੁੱਲ੍ਹਿਆ", category: "sports" }), null);
    expect(changed).toMatchObject({ id: post.id, lang: "pa", category: "sports", image: null, publishedAt: post.publishedAt });
    expect(await getPost(post.id)).toEqual(changed);
    expect(await listPosts()).toHaveLength(1);
  });

  it("finds nothing to edit once a story is gone", async () => {
    expect(await getPost("0000000000")).toBeNull();
    expect(await updatePost("0000000000", input(), null)).toBeNull();
  });

  it("shows readers posts written in every language", async () => {
    const punjabi = await createPost(input({ lang: "pa" }), null, new Date("2026-12-01T00:00:00Z"));
    const hindi = await createPost(input({ lang: "hi" }), null, new Date("2026-12-02T00:00:00Z"));
    const english = await createPost(input({ lang: "en" }), null, new Date("2026-12-03T00:00:00Z"));
    expect((await getNewsroomArticles()).map((a) => a.id)).toEqual([english.id, hindi.id, punjabi.id]);
  });
});

describe("storyMeta", () => {
  it("describes a story for search and sharing in its own language, with every edition listed", async () => {
    const parsed = parsePostInput({ ...validInput, lang: "pa", summary: "ਸ਼ਹਿਰ ਵਿੱਚ ".repeat(30).trim() });
    if (!parsed.ok) throw new Error("test input should be valid");
    const post = await createPost(parsed.data);
    const meta = storyMeta(postToArticle(post));
    expect(meta).toMatchObject({ lang: "pa", title: post.title, locale: "pa_IN" });
    expect(meta.description.length).toBeLessThanOrEqual(180);
    expect(meta.description.endsWith("…")).toBe(true);
    expect(meta.path.startsWith("/pa/news/")).toBe(true);
    expect(Object.keys(meta.alternates)).toEqual(["en-IN", "hi-IN", "pa-IN", "x-default"]);
    expect(meta.alternates["x-default"]).toBe(meta.alternates["en-IN"]);
    expect(meta.alternates["en-IN"].startsWith("/news/")).toBe(true);
  });
});

describe("custom search and share text", () => {
  const article = {
    id: "abcdef0123", slug: "bus-terminal-abcdef0123", lang: "en" as const, category: "news" as const,
    title: "Ludhiana gets a new bus terminal", summary: "The city opened a bus terminal.", link: "", image: null,
    source: "Taran Updates", author: "Desk", publishedAt: "2026-12-01T00:00:00Z", origin: "newsroom" as const,
  };

  it("uses the admin's text where given, the automatic text elsewhere", () => {
    expect(storyMeta(article)).toMatchObject({ title: article.title, description: article.summary, custom: false });
    expect(storyMeta(article, { title: "Bus terminal opens", description: null })).toMatchObject({
      title: "Bus terminal opens",
      description: article.summary,
      custom: true,
    });
  });

  it("reads the form: tidies text, treats empty as automatic, refuses text too long", () => {
    const ok = parseMetaForm({ title_en: "  Bus   terminal opens ", description_en: "", title_pa: "ਨਵਾਂ ਬੱਸ ਅੱਡਾ" });
    expect(ok).toEqual({
      ok: true,
      overrides: {
        en: { title: "Bus terminal opens", description: null },
        hi: { title: null, description: null },
        pa: { title: "ਨਵਾਂ ਬੱਸ ਅੱਡਾ", description: null },
      },
    });
    expect(parseMetaForm({ title_hi: "x".repeat(121), description_pa: "y".repeat(301) })).toEqual({
      ok: false,
      fields: { title_hi: true, description_pa: true },
    });
  });

  it("saves per edition and clears an edition left empty", async () => {
    const empty = { title: null, description: null };
    await saveMetaOverrides("abcdef0123", { en: { title: "Bus terminal opens", description: null }, hi: empty, pa: { title: null, description: "ਵੇਰਵਾ" } });
    expect(await readMetaOverrides("abcdef0123")).toEqual({
      en: { title: "Bus terminal opens", description: null },
      pa: { title: null, description: "ਵੇਰਵਾ" },
    });
    await saveMetaOverrides("abcdef0123", { en: empty, hi: empty, pa: empty });
    expect(await readMetaOverrides("abcdef0123")).toEqual({});
  });

  it("gives reader pages the automatic text when the table can't be read", async () => {
    const quiet = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const broken = vi.spyOn(fake, "query").mockRejectedValueOnce(new Error('relation "post_meta" does not exist'));
    expect(await metaOverridesFor("abcdef0123")).toEqual({});
    broken.mockRestore();
    quiet.mockRestore();
  });
});
