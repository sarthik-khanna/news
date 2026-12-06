import type { Category, Locale } from "./i18n";

export interface Article {
  /** Stable 10-char hex id derived from the article URL. */
  id: string;
  /** URL path segment: readable title words followed by the id. */
  slug: string;
  lang: Locale;
  category: Category;
  title: string;
  /** Plain-text summary from the feed (may be empty). */
  summary: string;
  /** Original publisher URL. */
  link: string;
  image: string | null;
  source: string;
  author: string | null;
  /** ISO 8601 timestamp. */
  publishedAt: string;
  /** Set for stories written in our own newsroom (feed stories leave it out). */
  origin?: "newsroom";
  /** Full story text, newsroom stories only. Paragraphs are separated by newlines. */
  body?: string;
}
