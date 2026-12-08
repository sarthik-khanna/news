import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  currentAdmin: vi.fn(),
  createPost: vi.fn(),
  saveMetaOverrides: vi.fn(),
  metaOverridesFor: vi.fn(async () => ({})),
  getPost: vi.fn(),
  updatePost: vi.fn(),
  removeUpload: vi.fn(),
  saveUpload: vi.fn(),
  deletePost: vi.fn(),
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath, updateTag: mocks.updateTag }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/admin/session", () => ({
  adminConfigured: () => true,
  clientAddress: async () => "test",
  currentAdmin: mocks.currentAdmin,
  endSession: vi.fn(),
  startSession: vi.fn(),
}));
vi.mock("@/lib/newsroom/meta-store", () => ({ saveMetaOverrides: mocks.saveMetaOverrides, metaOverridesFor: mocks.metaOverridesFor }));
// No database: translations are kept in memory only.
vi.mock("@/lib/db", () => ({ db: vi.fn(), isDatabaseConfigured: () => false }));
vi.mock("@/lib/newsroom/store", () => ({
  createPost: mocks.createPost,
  getPost: mocks.getPost,
  updatePost: mocks.updatePost,
  deletePost: mocks.deletePost,
  MEDIA_PREFIX: "/media/",
  POSTS_TAG: "newsroom-posts",
  removeUpload: mocks.removeUpload,
  saveUpload: mocks.saveUpload,
}));

import { deleteStory, publishStory, saveStoryMeta, updateStory } from "../app/admin/actions";
import { categoryLabels, summarize, weeklyCounts } from "../lib/admin/dashboard";
import { GAMING } from "../lib/feeds";
import type { NewsroomPost } from "../lib/newsroom/schema";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-08T12:00:00Z");

function post(id: string, daysAgo: number, overrides: Partial<NewsroomPost> = {}): NewsroomPost {
  return {
    id,
    lang: "en",
    category: "news",
    title: `Story ${id}`,
    summary: "",
    body: "",
    author: "Desk",
    image: null,
    publishedAt: new Date(NOW - daysAgo * DAY).toISOString(),
    ...overrides,
  };
}

describe("summarize", () => {
  it("counts stories by language, section and the last seven days", () => {
    const posts = [
      post("a", 0.5, { lang: "hi", category: "technology" }),
      post("b", 6.9, { lang: "pa", category: "sports" }),
      post("c", 7.1, { category: "technology" }),
      post("d", 40),
    ];
    const summary = summarize(posts, NOW);
    expect(summary.total).toBe(4);
    expect(summary.lastSevenDays).toBe(2);
    expect(summary.byLang).toEqual({ en: 2, hi: 1, pa: 1 });
    expect(summary.byCategory).toEqual({ news: 1, sports: 1, entertainment: 0, technology: 2, "digital-play": 0 });
    expect(summary.lastPublishedAt).toBe(posts[0].publishedAt);
  });

  it("has zeroes and no last date when nothing is published", () => {
    const summary = summarize([], NOW);
    expect(summary.total).toBe(0);
    expect(summary.lastPublishedAt).toBeNull();
    expect(Object.values(summary.byCategory).every((n) => n === 0)).toBe(true);
  });
});

describe("weeklyCounts", () => {
  it("buckets stories into weeks, oldest first, split by language", () => {
    const rows = weeklyCounts([post("a", 1), post("b", 2, { lang: "pa" }), post("c", 8, { lang: "hi" }), post("d", 60), post("e", -1)], NOW, 8);
    expect(rows).toHaveLength(8);
    expect(rows[7]).toMatchObject({ en: 1, hi: 0, pa: 1 });
    expect(rows[6]).toMatchObject({ en: 0, hi: 1, pa: 0 });
    // Older than the chart, or dated in the future: left out.
    expect(rows.reduce((sum, r) => sum + r.en + r.hi + r.pa, 0)).toBe(3);
    expect(rows[0].week < rows[7].week).toBe(true);
  });

  it("labels each week by its first day in Indian time", () => {
    const [first] = weeklyCounts([], NOW, 1);
    expect(first.label).toBe("1 Dec");
  });
});

describe("categoryLabels", () => {
  it("names all five sections in English", () => {
    expect(categoryLabels()).toEqual({
      news: "News",
      sports: "Sports",
      entertainment: "Entertainment",
      technology: "Technology",
      "digital-play": "Digital Play",
    });
  });
});

describe("GAMING filter", () => {
  it.each([
    "GTA 6 trailer breaks records",
    "BGMI tournament prize pool announced",
    "Sony PS5 price cut in India",
    "Esports team qualifies for world finals",
    "नए मोबाइल गेम्स की सूची",
    "ਨਵੀਂ ਗੇਮ ਲਾਂਚ ਹੋਈ",
  ])("keeps gaming story: %s", (title) => {
    expect(GAMING.test(title)).toBe(true);
  });

  it.each(["Budget is a game-changer for farmers", "New AI phone launched with a bigger battery", "Game-changing chip from Intel"])(
    "drops non-gaming story: %s",
    (title) => {
      expect(GAMING.test(title)).toBe(false);
    },
  );
});

describe("deleteStory action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentAdmin.mockResolvedValue({ id: 1, email: "admin@example.com", passwordHash: "x" });
  });

  it("deletes the story and refreshes the reader pages and the dashboard", async () => {
    mocks.deletePost.mockResolvedValue(post("0123456789", 1, { lang: "hi" }));
    await expect(deleteStory("0123456789")).resolves.toEqual({ ok: true });
    expect(mocks.deletePost).toHaveBeenCalledWith("0123456789");
    // The cached story list expires, so the reader pages read the database again...
    expect(mocks.updateTag).toHaveBeenCalledWith("newsroom-posts");
    // ...and the route pattern, not a literal "/hi": a literal path with "layout" matches no route file.
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/[lang]", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin", "layout");
  });

  it("refuses an id that isn't a story id, without touching the database", async () => {
    await expect(deleteStory("1; DROP TABLE posts")).resolves.toEqual({ ok: false });
    await expect(deleteStory(42)).resolves.toEqual({ ok: false });
    expect(mocks.deletePost).not.toHaveBeenCalled();
  });

  it("reports a failure when the database errors, so the dialog can say so", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.deletePost.mockRejectedValue(new Error("connection lost"));
    await expect(deleteStory("0123456789")).resolves.toEqual({ ok: false });
    quiet.mockRestore();
  });

  it("sends a signed-out visitor to the sign-in page", async () => {
    mocks.currentAdmin.mockResolvedValue(null);
    await expect(deleteStory("0123456789")).rejects.toThrow("redirect:/admin/login");
    expect(mocks.deletePost).not.toHaveBeenCalled();
  });
});

describe("publishStory action", () => {
  const punjabi = {
    title: "ਲੁਧਿਆਣਾ ਵਿੱਚ ਨਵਾਂ ਬੱਸ ਅੱਡਾ ਖੁੱਲ੍ਹਿਆ",
    summary: "ਸ਼ਹਿਰ ਨੇ ਸ਼ੁੱਕਰਵਾਰ ਨੂੰ 40 ਬੇਆਂ ਵਾਲਾ ਨਵਾਂ ਬੱਸ ਅੱਡਾ ਖੋਲ੍ਹਿਆ, ਜੋ ਘੰਟਾ ਘਰ ਨੇੜੇ ਪੁਰਾਣੇ ਅੱਡੇ ਦੀ ਥਾਂ ਲਵੇਗਾ।",
    body: "ਅੱਡਾ ਬਣਾਉਣ ਵਿੱਚ ਦੋ ਸਾਲ ਲੱਗੇ। ".repeat(10).trim(),
    author: "ਹਰਪ੍ਰੀਤ ਕੌਰ",
  };

  function form(fields: Record<string, string>): FormData {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentAdmin.mockResolvedValue({ id: 1, email: "admin@example.com", passwordHash: "x" });
    mocks.createPost.mockImplementation(async (input: { lang: "pa" }) => post("abcdef0123", 0, { ...input, ...punjabi }));
    // Stand-in for Google: "translates" by prefixing the target language.
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      const to = new URL(url).searchParams.get("tl");
      const sent = (init.body as URLSearchParams).getAll("q");
      return new Response(JSON.stringify(sent.map((t) => [`${to}:${t}`, "pa"])), { status: 200 });
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("saves a Punjabi story as Punjabi and shows its meta in all three editions", async () => {
    const result = await publishStory({ status: "idle", version: 0 }, form({ lang: "pa", category: "news", imageUrl: "", ...punjabi }));
    expect(mocks.createPost).toHaveBeenCalledWith(expect.objectContaining({ lang: "pa", title: punjabi.title }), null);
    if (result.status !== "success") throw new Error(`expected success, got ${result.status}`);
    expect(result.href.startsWith("/pa/news/")).toBe(true);

    const byLang = Object.fromEntries(result.metas.map((m) => [m.lang, m]));
    expect(Object.keys(byLang)).toEqual(["en", "hi", "pa"]);
    expect(byLang.pa).toMatchObject({ title: punjabi.title, original: true, translated: true, locale: "pa_IN" });
    expect(byLang.en).toMatchObject({ title: `en:${punjabi.title}`, original: false, translated: true, locale: "en_IN" });
    expect(byLang.en.path.startsWith("/news/")).toBe(true);
    expect(byLang.hi).toMatchObject({ title: `hi:${punjabi.title}`, description: `hi:${punjabi.summary}` });
  });

  it("still publishes when the translator is down, marking the editions not yet translated", async () => {
    const quiet = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", async () => new Response("busy", { status: 503 }));
    // A headline the earlier test hasn't put in the translation memory.
    const story = { ...punjabi, title: "ਅੰਮ੍ਰਿਤਸਰ ਵਿੱਚ ਨਵਾਂ ਪੁਲ ਖੁੱਲ੍ਹਿਆ" };
    mocks.createPost.mockImplementation(async (input: { lang: "pa" }) => post("abcdef0124", 0, { ...input, ...story }));
    const result = await publishStory({ status: "idle", version: 0 }, form({ lang: "pa", category: "news", imageUrl: "", ...story }));
    if (result.status !== "success") throw new Error(`expected success, got ${result.status}`);
    expect(result.metas.find((m) => m.lang === "en")).toMatchObject({ title: story.title, translated: false });
    quiet.mockRestore();
  });

  const OLD_UPLOAD = "/media/00000000-0000-0000-0000-000000000000.png";
  const NEW_UPLOAD = "/media/11111111-1111-1111-1111-111111111111.png";
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const edit = (extra: Record<string, string> = {}) => form({ id: "abcdef0123", lang: "pa", category: "sports", imageUrl: "", ...punjabi, ...extra });
  const saved = (input: object, image: string | null) => post("abcdef0123", 0, { ...input, ...punjabi, image });

  it("saves an edit and keeps the photo when none is chosen", async () => {
    mocks.getPost.mockResolvedValue(post("abcdef0123", 3, { image: OLD_UPLOAD }));
    mocks.updatePost.mockImplementation(async (_id: string, input: object, image: string | null) => saved(input, image));
    const result = await updateStory({ status: "idle", version: 4 }, edit());
    expect(mocks.updatePost).toHaveBeenCalledWith("abcdef0123", expect.objectContaining({ lang: "pa", category: "sports" }), OLD_UPLOAD);
    expect(result).toMatchObject({ status: "success", version: 5, title: punjabi.title });
    expect(mocks.removeUpload).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/[lang]", "layout");
  });

  it("replaces an uploaded photo and deletes the old file", async () => {
    mocks.getPost.mockResolvedValue(post("abcdef0123", 3, { image: OLD_UPLOAD }));
    mocks.saveUpload.mockResolvedValue(NEW_UPLOAD);
    mocks.updatePost.mockImplementation(async (_id: string, input: object, image: string | null) => saved(input, image));
    const data = edit();
    data.set("imageFile", new File([PNG], "new.png", { type: "image/png" }));
    await updateStory({ status: "idle", version: 0 }, data);
    expect(mocks.updatePost).toHaveBeenCalledWith("abcdef0123", expect.anything(), NEW_UPLOAD);
    expect(mocks.removeUpload).toHaveBeenCalledWith(OLD_UPLOAD.slice("/media/".length));
  });

  it("removes the photo when asked", async () => {
    mocks.getPost.mockResolvedValue(post("abcdef0123", 3, { image: "https://example.com/old.jpg" }));
    mocks.updatePost.mockImplementation(async (_id: string, input: object, image: string | null) => saved(input, image));
    await updateStory({ status: "idle", version: 0 }, edit({ removePhoto: "on" }));
    expect(mocks.updatePost).toHaveBeenCalledWith("abcdef0123", expect.anything(), null);
  });

  it("says the story is gone, and keeps no new upload, when it was deleted meanwhile", async () => {
    mocks.getPost.mockResolvedValue(post("abcdef0123", 3));
    mocks.saveUpload.mockResolvedValue(NEW_UPLOAD);
    mocks.updatePost.mockResolvedValue(null);
    const data = edit();
    data.set("imageFile", new File([PNG], "new.png", { type: "image/png" }));
    expect(await updateStory({ status: "idle", version: 0 }, data)).toMatchObject({ status: "error", message: "missing" });
    expect(mocks.removeUpload).toHaveBeenCalledWith(NEW_UPLOAD.slice("/media/".length));
  });

  it("refuses an edit with a bad id or when signed out, without touching the database", async () => {
    expect(await updateStory({ status: "idle", version: 0 }, edit({ id: "1; DROP TABLE posts" }))).toMatchObject({ message: "missing" });
    mocks.currentAdmin.mockResolvedValue(null);
    expect(await updateStory({ status: "idle", version: 0 }, edit())).toMatchObject({ message: "signedOut" });
    expect(mocks.getPost).not.toHaveBeenCalled();
    expect(mocks.updatePost).not.toHaveBeenCalled();
  });

  it("refuses a language the site doesn't publish in", async () => {
    const result = await publishStory({ status: "idle", version: 0 }, form({ lang: "fr", category: "news", imageUrl: "", ...punjabi }));
    expect(result).toMatchObject({ status: "error", message: "invalid", fields: { lang: true } });
    expect(mocks.createPost).not.toHaveBeenCalled();
  });
});

describe("saveStoryMeta action", () => {
  function form(fields: Record<string, string>): FormData {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentAdmin.mockResolvedValue({ id: 1, email: "admin@example.com", passwordHash: "x" });
    mocks.getPost.mockResolvedValue(post("abcdef0123", 1, { lang: "pa" }));
  });

  it("saves each edition's text and refreshes the reader pages", async () => {
    const result = await saveStoryMeta({ status: "idle", version: 2 }, form({ id: "abcdef0123", title_en: "Bus terminal opens", description_hi: "नया बस अड्डा" }));
    expect(result).toEqual({ status: "success", version: 3 });
    expect(mocks.saveMetaOverrides).toHaveBeenCalledWith("abcdef0123", {
      en: { title: "Bus terminal opens", description: null },
      hi: { title: null, description: "नया बस अड्डा" },
      pa: { title: null, description: null },
    });
    expect(mocks.updateTag).toHaveBeenCalledWith("newsroom-posts");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/[lang]", "layout");
  });

  it("marks text that is too long and saves nothing", async () => {
    const result = await saveStoryMeta({ status: "idle", version: 0 }, form({ id: "abcdef0123", title_pa: "ਸ".repeat(121) }));
    expect(result).toMatchObject({ status: "error", message: "invalid", fields: { title_pa: true } });
    expect(mocks.saveMetaOverrides).not.toHaveBeenCalled();
  });

  it("refuses a missing story, a bad id, or a signed-out visitor", async () => {
    mocks.getPost.mockResolvedValue(null);
    expect(await saveStoryMeta({ status: "idle", version: 0 }, form({ id: "abcdef0123" }))).toMatchObject({ message: "missing" });
    expect(await saveStoryMeta({ status: "idle", version: 0 }, form({ id: "../etc" }))).toMatchObject({ message: "missing" });
    mocks.currentAdmin.mockResolvedValue(null);
    expect(await saveStoryMeta({ status: "idle", version: 0 }, form({ id: "abcdef0123" }))).toMatchObject({ message: "signedOut" });
    expect(mocks.saveMetaOverrides).not.toHaveBeenCalled();
  });

  it("reports a failed save, so the form can say so", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.saveMetaOverrides.mockRejectedValue(new Error('relation "post_meta" does not exist'));
    expect(await saveStoryMeta({ status: "idle", version: 0 }, form({ id: "abcdef0123", title_en: "Hi" }))).toMatchObject({ message: "saveFailed" });
    quiet.mockRestore();
  });
});
