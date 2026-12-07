import { describe, expect, it } from "vitest";
import { keywords, pickTrending, relatedTo, searchArticles } from "../lib/rank";
import { fill } from "../lib/i18n";
import { timeAgo } from "../lib/format";
import type { Article } from "../lib/types";

const NOW = Date.parse("2026-12-06T12:00:00Z");
let n = 0;
function story(title: string, source: string, hoursAgo = 1, extra: Partial<Article> = {}): Article {
  n += 1;
  return {
    id: `id${n}`, slug: `s${n}`, lang: "en", category: "news", title, summary: "", link: `https://x/${n}`,
    image: null, source, author: null, publishedAt: new Date(NOW - hoursAgo * 3_600_000).toISOString(), ...extra,
  };
}

describe("keywords", () => {
  it("drops stopwords and short words across scripts", () => {
    expect([...keywords("Modi to visit Moga for the rally")]).toEqual(["modi", "visit", "moga", "rally"]);
    expect([...keywords("ਮੋਗਾ ਵਿੱਚ ਮੋਦੀ ਦੀ ਰੈਲੀ")]).toEqual(["ਮੋਗਾ", "ਮੋਦੀ", "ਰੈਲੀ"]);
  });
});

describe("pickTrending", () => {
  it("ranks the story most newsrooms cover, one pick per event", () => {
    const list = [
      story("Quiet local fair opens", "A"),
      story("Modi Moga rally draws crowds", "A"),
      story("Moga rally: Modi targets AAP", "B"),
      story("Modi rally in Moga today", "C"),
      story("Budget session to begin Monday", "B"),
    ];
    const picks = pickTrending(list, 3, NOW);
    expect(picks[0].title).toMatch(/Moga|Modi/);
    expect(picks.filter((p) => /Moga/.test(p.title))).toHaveLength(1);
    expect(picks).toHaveLength(3);
  });
});

describe("searchArticles", () => {
  const list = [
    story("Farmers protest in Ludhiana", "A", 2, { category: "news" }),
    story("Ludhiana weather turns cold", "B", 1, { category: "news", summary: "fog warning" }),
    story("Stock market in Mumbai", "C", 1, { category: "digital-play", summary: "Ludhiana traders" }),
  ];

  it("requires every term and ranks headline hits first", () => {
    const res = searchArticles(list, "ludhiana", null);
    expect(res.map((a) => a.source)).toEqual(["B", "A", "C"]);
    expect(searchArticles(list, "ludhiana fog")).toHaveLength(1);
  });

  it("filters by category and ignores empty queries", () => {
    expect(searchArticles(list, "ludhiana", "digital-play")).toHaveLength(1);
    expect(searchArticles(list, "   ")).toEqual([]);
  });
});

describe("relatedTo", () => {
  it("excludes the story itself and prefers shared keywords", () => {
    const base = story("Punjab assembly special session", "A");
    const pool = [base, story("Special session of Punjab assembly ends", "B"), story("Cricket score", "C")];
    expect(relatedTo(base, pool, 1)[0].source).toBe("B");
  });
});

describe("i18n helpers", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(fill("{source} 'ਤੇ ਪੜ੍ਹੋ {x}", { source: "BBC" })).toBe("BBC 'ਤੇ ਪੜ੍ਹੋ {x}");
  });

  it("formats relative time per language", () => {
    const iso = new Date(NOW - 5 * 60_000).toISOString();
    expect(timeAgo(iso, "en", NOW)).toMatch(/5 min/);
    expect(timeAgo(iso, "hi", NOW)).toMatch(/5/);
  });
});
