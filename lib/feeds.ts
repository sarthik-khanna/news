import type { Category, Locale } from "./i18n";

export interface FeedSource {
  url: string;
  /** Publisher name shown on stories. Google News items carry their own. */
  source: string;
  /** Max items taken from this feed (some feeds return 200). */
  limit?: number;
}

export type FeedKey = Category | "top";

const gn = (lang: "en" | "hi" | "pa", query: string): FeedSource => ({
  url: `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${lang === "en" ? "en-IN" : lang}&gl=IN&ceid=IN:${lang}`,
  source: "Google News",
  limit: 25,
});

const HT = (path: string): FeedSource => ({
  url: `https://www.hindustantimes.com/feeds/rss/${path}/rssfeed.xml`,
  source: "Hindustan Times",
  limit: 30,
});
const IE = (path: string): FeedSource => ({
  url: `https://indianexpress.com/section/${path}/feed/`,
  source: "The Indian Express",
  limit: 30,
});
const BBC = (path: string, source = "BBC News"): FeedSource => ({
  url: `https://feeds.bbci.co.uk/${path}/rss.xml`,
  source,
  limit: 30,
});
const ABP = (path: string): FeedSource => ({ url: `https://www.abplive.com/${path}/feed`, source: "ABP Live" });
const AU = (path: string): FeedSource => ({ url: `https://www.amarujala.com/rss/${path}.xml`, source: "Amar Ujala", limit: 25 });
const SANJHA = (path: string): FeedSource => ({ url: `https://punjabi.abplive.com/${path}/feed`, source: "ABP Sanjha" });

/**
 * Public RSS feeds per language and section. Each section merges several
 * newsrooms; Google News search feeds fill thin Punjabi/Hindi sections.
 */
export const FEEDS: Record<Locale, Record<FeedKey, FeedSource[]>> = {
  en: {
    top: [
      { url: "https://feeds.feedburner.com/ndtvnews-top-stories", source: "NDTV" },
      { url: "https://timesofindia.indiatimes.com/rssfeedstopstories.cms", source: "The Times of India", limit: 25 },
      HT("india-news"),
    ],
    punjab: [HT("cities/chandigarh-news"), IE("cities/chandigarh"), gn("en", "Punjab")],
    india: [HT("india-news"), IE("india"), { url: "https://www.thehindu.com/news/national/feeder/default.rss", source: "The Hindu", limit: 30 }],
    world: [BBC("news/world"), HT("world-news"), IE("world")],
    politics: [IE("political-pulse"), gn("en", "India politics")],
    sports: [HT("sports"), IE("sports")],
    entertainment: [HT("entertainment"), IE("entertainment")],
    business: [IE("business"), HT("business"), BBC("news/business")],
    technology: [IE("technology"), HT("technology"), BBC("news/technology")],
  },
  hi: {
    top: [ABP("home"), AU("breaking-news"), BBC("hindi", "BBC Hindi")],
    punjab: [ABP("states/punjab"), AU("punjab")],
    india: [ABP("news/india"), AU("india-news"), BBC("hindi/india", "BBC Hindi")],
    world: [ABP("news/world"), BBC("hindi/international", "BBC Hindi"), AU("world-news")],
    politics: [ABP("news/politics"), ABP("elections"), gn("hi", "राजनीति")],
    sports: [ABP("sports"), AU("sports-news")],
    entertainment: [ABP("entertainment"), AU("entertainment")],
    business: [ABP("business"), AU("business")],
    technology: [ABP("technology"), AU("technology")],
  },
  pa: {
    top: [SANJHA("news"), BBC("punjabi", "BBC Punjabi")],
    punjab: [SANJHA("news/punjab"), gn("pa", "ਪੰਜਾਬ")],
    india: [SANJHA("news/india"), BBC("punjabi/india", "BBC Punjabi")],
    world: [SANJHA("news/world"), BBC("punjabi/international", "BBC Punjabi")],
    politics: [SANJHA("news/politics"), gn("pa", "ਸਿਆਸਤ")],
    sports: [SANJHA("sports"), gn("pa", "ਖੇਡਾਂ")],
    entertainment: [SANJHA("entertainment"), gn("pa", "ਪੰਜਾਬੀ ਗਾਇਕ")],
    business: [SANJHA("business"), gn("pa", "ਕਾਰੋਬਾਰ")],
    technology: [SANJHA("technology"), gn("pa", "ਤਕਨੀਕ")],
  },
};

/** Distinct publisher names per language, for the footer credit list. */
export function publishersFor(lang: Locale): string[] {
  const names = new Set<string>();
  for (const list of Object.values(FEEDS[lang])) {
    for (const feed of list) {
      if (feed.source !== "Google News") names.add(feed.source);
    }
  }
  return [...names];
}
