import type { Category } from "./i18n";

export interface FeedSource {
  url: string;
  /** Publisher name shown on stories. */
  source: string;
  /** Max items taken from this feed (some feeds return 200). */
  limit?: number;
  /** Keep only stories whose headline, summary or link matches (for mixed feeds). */
  only?: RegExp;
}

export type FeedKey = Category | "top";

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
const NDTV = (feed: string, source = "NDTV"): FeedSource => ({ url: `https://feeds.feedburner.com/${feed}`, source, limit: 30 });

/**
 * Gaming stories inside general tech feeds, in all three scripts. "game" alone
 * would also catch "game-changer", so that phrase is excluded.
 */
export const GAMING =
  /\b(?:gam(?:e|es|ing|er|ers)\b(?![- ]chang)|e-?sports?\b|playstation|ps5|xbox|nintendo|steam deck|gta\b|bgmi|free fire|pubg|valorant|minecraft|fortnite|call of duty)|गेम|ई-स्पोर्ट्स|ਗੇਮ|ਈ-ਸਪੋਰਟਸ/i;
const gaming = (feed: FeedSource): FeedSource => ({ ...feed, only: GAMING });

/**
 * Public RSS feeds per section, in English only: the Hindi and Punjabi editions
 * translate these same stories. Every source here ships a photo with each
 * story; feeds without pictures (Google News search, Amar Ujala) were dropped
 * so every card can show the publisher's own image.
 */
export const FEEDS: Record<FeedKey, FeedSource[]> = {
  top: [NDTV("ndtvnews-top-stories"), HT("india-news"), IE("india")],
  news: [HT("india-news"), IE("india"), HT("cities/chandigarh-news"), BBC("news/world"), NDTV("ndtvnews-top-stories")],
  sports: [HT("sports"), IE("sports"), NDTV("ndtvsports-latest", "NDTV Sports")],
  entertainment: [HT("entertainment"), IE("entertainment")],
  technology: [NDTV("gadgets360-latest", "Gadgets 360"), IE("technology"), HT("technology"), BBC("news/technology")],
  "digital-play": [IE("technology/gaming"), gaming(NDTV("gadgets360-latest", "Gadgets 360")), gaming(HT("technology")), gaming(BBC("news/technology"))],
};

/** Distinct publisher names, for the footer credit list. */
export function publishersFor(): string[] {
  return [...new Set(Object.values(FEEDS).flatMap((list) => list.map((feed) => feed.source)))];
}
