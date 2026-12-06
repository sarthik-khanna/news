import { describe, expect, it } from "vitest";
import { preferFresh } from "../lib/news";
import { take, takeWithLead } from "../lib/select";
import type { Article } from "../lib/types";

const NOW = Date.parse("2026-12-06T12:00:00Z");
const DAY = 86_400_000;

function story(id: string, daysAgo: number, image: string | null = null): Article {
  return {
    id, slug: id, lang: "pa", category: "politics", title: `t${id}`, summary: "", link: `https://x/${id}`,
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
