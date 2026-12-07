import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  currentAdmin: vi.fn(),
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
vi.mock("@/lib/newsroom/store", () => ({
  createPost: vi.fn(),
  deletePost: mocks.deletePost,
  MEDIA_PREFIX: "/media/",
  POSTS_TAG: "newsroom-posts",
  removeUpload: vi.fn(),
  saveUpload: vi.fn(),
}));

import { deleteStory } from "../app/admin/actions";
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
