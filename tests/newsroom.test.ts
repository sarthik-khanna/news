import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { postToArticle } from "../lib/newsroom/article";
import { AttemptLimiter, createSessionToken, passwordMatches, SESSION_TTL_MS, sessionKey, verifySessionToken } from "../lib/newsroom/auth";
import { cleanText, detectImageType, parsePostInput, type PostInput } from "../lib/newsroom/schema";
import { createPost, deletePost, listPosts, readUpload, saveUpload } from "../lib/newsroom/store";
import { getArticle } from "../lib/news";
import { idFromSlug } from "../lib/parse";

const validInput = {
  lang: "pa",
  category: "punjab",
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

  it("reports each bad field by name", () => {
    const result = parsePostInput({ ...validInput, category: "", title: "Short", imageUrl: "http://insecure.example/a.jpg", author: undefined });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["author", "category", "imageUrl", "title"]);
  });

  it("rejects a language or section that doesn't exist", () => {
    const result = parsePostInput({ ...validInput, lang: "fr", category: "weather" });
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

describe("editor sessions", () => {
  const key = sessionKey("s".repeat(32), "correct horse battery");

  it("matches only the exact password", () => {
    expect(passwordMatches("correct horse battery", "correct horse battery")).toBe(true);
    expect(passwordMatches("correct horse", "correct horse battery")).toBe(false);
    expect(passwordMatches("", "")).toBe(false);
  });

  it("accepts a fresh token and rejects expired, tampered or foreign ones", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken(key, now);
    expect(verifySessionToken(token, key, now + 1000)).toBe(true);
    expect(verifySessionToken(token, key, now + SESSION_TTL_MS + 1)).toBe(false);
    const [expires, signature] = token.split(".");
    expect(verifySessionToken(`${Number(expires) + 1}.${signature}`, key, now)).toBe(false);
    expect(verifySessionToken(token, sessionKey("s".repeat(32), "a new password"), now)).toBe(false);
    expect(verifySessionToken("garbage", key, now)).toBe(false);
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
    ["a", "b", "c", "d"].forEach((key) => limiter.fail(key, 0));
    expect(limiter.retryAfterMs("a", 1)).toBe(0);
    expect(limiter.retryAfterMs("d", 1)).toBeGreaterThan(0);
  });
});

describe("newsroom store", () => {
  let dir: string;
  const input = (overrides: Partial<PostInput> = {}): PostInput => {
    const parsed = parsePostInput(validInput);
    if (!parsed.ok) throw new Error("fixture is invalid");
    return { ...parsed.data, ...overrides };
  };

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "newsroom-"));
    process.env.NEWSROOM_DATA_DIR = dir;
  });

  afterAll(() => {
    delete process.env.NEWSROOM_DATA_DIR;
  });

  it("starts empty, then lists stories newest first", async () => {
    expect(await listPosts()).toEqual([]);
    const first = await createPost(input(), null, new Date("2026-12-01T10:00:00Z"));
    const second = await createPost(input({ title: "Second story about the terminal" }), null, new Date("2026-12-02T10:00:00Z"));
    expect((await listPosts()).map((p) => p.id)).toEqual([second.id, first.id]);
    await rm(dir, { recursive: true, force: true });
  });

  it("keeps every story when two are published at the same moment", async () => {
    await Promise.all([createPost(input()), createPost(input({ title: "Another story from the desk" }))]);
    expect(await listPosts()).toHaveLength(2);
    await rm(dir, { recursive: true, force: true });
  });

  it("deletes a story together with its uploaded photo", async () => {
    const image = await saveUpload(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    expect(image).toMatch(/^\/media\/[0-9a-f-]{36}\.jpg$/);
    const name = image.slice("/media/".length);
    expect(await readUpload(name)).toMatchObject({ type: "image/jpeg" });

    const post = await createPost(input(), image);
    expect((await deletePost(post.id))?.id).toBe(post.id);
    expect(await listPosts()).toEqual([]);
    expect(await readdir(path.join(dir, "uploads"))).toEqual([]);
    expect(await deletePost(post.id)).toBeNull();
    await rm(dir, { recursive: true, force: true });
  });

  it("only serves upload names it could have created", async () => {
    await writeFile(path.join(dir, "secret.txt"), "nope");
    expect(await readUpload("../secret.txt")).toBeNull();
    expect(await readUpload("secret.txt")).toBeNull();
    await rm(dir, { recursive: true, force: true });
  });

  it("rejects a stored photo link that isn't an upload or https", async () => {
    const post = { id: "abcdef0123", lang: "en", category: "india", title: "T", summary: "", body: "", author: "", publishedAt: "2026-12-01T00:00:00Z" };
    await writeFile(path.join(dir, "newsroom.json"), JSON.stringify({ version: 1, posts: [{ ...post, image: "javascript:alert(1)" }] }));
    await expect(listPosts()).rejects.toThrow(/not valid/);
    await writeFile(path.join(dir, "newsroom.json"), JSON.stringify({ version: 1, posts: [{ ...post, image: "/media/00000000-0000-0000-0000-000000000000.png" }] }));
    expect(await listPosts()).toHaveLength(1);
    await rm(dir, { recursive: true, force: true });
  });

  it("refuses to read a damaged file instead of treating it as empty", async () => {
    await writeFile(path.join(dir, "newsroom.json"), JSON.stringify({ version: 1, posts: [{ id: "nope" }] }));
    await expect(listPosts()).rejects.toThrow(/not valid/);
    await expect(createPost(input())).rejects.toThrow(/not valid/);
    await rm(dir, { recursive: true, force: true });
  });

  it("serves a published story as an article with its own permalink", async () => {
    const post = await createPost(input(), "https://example.com/bus.jpg");
    const article = postToArticle(post);
    expect(article).toMatchObject({ id: post.id, lang: "pa", category: "punjab", origin: "newsroom", author: "Harpreet Kaur" });
    expect(article.source).toBe("ਪੰਜ ਦਰਿਆ");
    expect(idFromSlug(article.slug)).toBe(post.id);
    expect(article.link).toContain(`/pa/news/`);

    // Found straight from the store, without waiting on any outside feed.
    expect((await getArticle("pa", post.id))?.title).toBe(post.title);
    await rm(dir, { recursive: true, force: true });
  });
});
