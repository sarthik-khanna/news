import type { Category, Locale } from "./i18n";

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
const ABP = (path: string): FeedSource => ({ url: `https://www.abplive.com/${path}/feed`, source: "ABP Live" });
const SANJHA = (path: string): FeedSource => ({ url: `https://punjabi.abplive.com/${path}/feed`, source: "ABP Sanjha" });

/**
 * Gaming stories inside general tech feeds, in all three scripts. "game" alone
 * would also catch "game-changer", so that phrase is excluded.
 */
export const GAMING =
  /\b(?:gam(?:e|es|ing|er|ers)\b(?![- ]chang)|e-?sports?\b|playstation|ps5|xbox|nintendo|steam deck|gta\b|bgmi|free fire|pubg|valorant|minecraft|fortnite|call of duty)|गेम|ई-स्पोर्ट्स|ਗੇਮ|ਈ-ਸਪੋਰਟਸ/i;
const gaming = (feed: FeedSource): FeedSource => ({ ...feed, only: GAMING });

/**
 * Public RSS feeds per language and section. Every source here ships a photo
 * with each story; feeds without pictures (Google News search, Amar Ujala)
 * were dropped so every card can show the publisher's own image.
 */
export const FEEDS: Record<Locale, Record<FeedKey, FeedSource[]>> = {
  en: {
    top: [NDTV("ndtvnews-top-stories"), HT("india-news"), IE("india")],
    news: [HT("india-news"), IE("india"), HT("cities/chandigarh-news"), BBC("news/world"), NDTV("ndtvnews-top-stories")],
    sports: [HT("sports"), IE("sports"), NDTV("ndtvsports-latest", "NDTV Sports")],
    entertainment: [HT("entertainment"), IE("entertainment")],
    technology: [NDTV("gadgets360-latest", "Gadgets 360"), IE("technology"), HT("technology"), BBC("news/technology")],
    "digital-play": [IE("technology/gaming"), gaming(NDTV("gadgets360-latest", "Gadgets 360")), gaming(HT("technology")), gaming(BBC("news/technology"))],
  },
  hi: {
    top: [ABP("home"), NDTV("ndtvkhabar-latest", "NDTV India"), BBC("hindi", "BBC Hindi")],
    news: [ABP("news/india"), NDTV("ndtvkhabar-latest", "NDTV India"), BBC("hindi", "BBC Hindi")],
    sports: [ABP("sports")],
    entertainment: [ABP("entertainment")],
    technology: [ABP("technology")],
    "digital-play": [gaming(ABP("technology")), gaming(NDTV("ndtvkhabar-latest", "NDTV India"))],
  },
  pa: {
    top: [SANJHA("news"), BBC("punjabi", "BBC Punjabi")],
    news: [SANJHA("news/punjab"), SANJHA("news"), BBC("punjabi", "BBC Punjabi")],
    sports: [SANJHA("sports")],
    entertainment: [SANJHA("entertainment")],
    technology: [SANJHA("technology")],
    "digital-play": [gaming(SANJHA("technology")), gaming(SANJHA("news"))],
  },
};

/** Distinct publisher names per language, for the footer credit list. */
export function publishersFor(lang: Locale): string[] {
  const names = new Set<string>();
  for (const list of Object.values(FEEDS[lang])) {
    for (const feed of list) names.add(feed.source);
  }
  return [...names];
}
