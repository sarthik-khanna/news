import { describe, expect, it } from "vitest";
import { preferFresh } from "../lib/news";
import { ownFirst, take, takeWithLead } from "../lib/select";
import type { Article } from "../lib/types";

const NOW = Date.parse("2026-12-06T12:00:00Z");
const DAY = 86_400_000;

function story(id: string, daysAgo: number, image: string | null = null): Article {
  return {
    id, slug: id, lang: "pa", category: "news", title: `t${id}`, summary: "", link: `https://x/${id}`,
    image, source: "X", author: null, publishedAt: new Date(NOW - daysAgo * DAY).toISOString(),
  };
}

describe("preferFresh", () => {
  it("drops stories older than ten days when enough fresh ones remain", () => {
    const list = [...Array.from({ length: 8 }, (_, i) => story(`f${i}`, i * 0.5)), story("old", 45)];
    expect(preferFresh(list, NOW).map((a) => a.id)).not.toContain("old");
  });

  it("keeps old stories when the section would be too thin", () => {
    const list = [story("a", 1), story("old", 45)];
    expect(preferFresh(list, NOW)).toHaveLength(2);
  });
});

describe("take / takeWithLead", () => {
  it("never repeats a story across sections", () => {
    const used = new Set<string>();
    const list = [story("a", 0), story("b", 0, "img"), story("c", 0)];
    expect(take(list, 1, used).map((a) => a.id)).toEqual(["a"]);
    expect(takeWithLead(list, 2, used).map((a) => a.id)).toEqual(["b", "c"]);
    expect(take(list, 5, used)).toEqual([]);
  });
});

describe("ownFirst", () => {
  const own = (id: string, daysAgo: number, image: string | null = null): Article => ({ ...story(id, daysAgo, image), origin: "newsroom" });

  it("puts stories published from the dashboard ahead of feed stories", () => {
    const list = [story("wire-new", 0, "img"), own("ours-a", 1, "img"), story("wire-old", 2, "img"), own("ours-b", 3, "img")];
    expect(ownFirst(list).map((a) => a.id)).toEqual(["ours-a", "ours-b", "wire-new", "wire-old"]);
  });

  it("keeps our own story in a photo-only section even without a photo", () => {
    const used = new Set<string>();
    const list = ownFirst([story("wire", 0, "img"), story("wire-bare", 0), own("ours", 1)]);
    expect(take(list, 3, used, { image: true }).map((a) => a.id)).toEqual(["ours", "wire"]);
  });
});
