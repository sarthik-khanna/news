import { CATEGORIES, type Category, type Locale } from "./i18n";
import { FEEDS, type FeedKey, type FeedSource } from "./feeds";
import { mergeArticles, parseFeed } from "./parse";
import { isDatabaseConfigured } from "./db";
import { postToArticle } from "./newsroom/article";
import { listPosts } from "./newsroom/store";
import type { Article } from "./types";

/** Seconds between feed refreshes (also used as the pages' ISR window). */
export const FEED_REVALIDATE_SECONDS = 300;
const FETCH_TIMEOUT_MS = 9000;
/** In-process memo lives well inside the ISR window so the layers don't stack up staleness. */
const MEMORY_TTL_MS = 90_000;
/** After an empty or partial result, retry sooner. */
const RETRY_TTL_MS = 30_000;
/** Stories remembered after they leave the feeds, so their permalinks keep working. */
const ARCHIVE_LIMIT = 4000;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36 PanjDaryaReader/1.0";

interface FeedResult {
  ok: boolean;
  items: Article[];
}

async function fetchFeed(feed: FeedSource, lang: Locale, key: FeedKey): Promise<FeedResult> {
  try {
    const res = await fetch(feed.url, {
      headers: { "user-agent": USER_AGENT, accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8" },
      next: { revalidate: FEED_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const parsed = parseFeed(xml, { lang, category: key === "top" ? null : key, source: feed.source, limit: feed.limit });
    const { only } = feed;
    const items = only ? parsed.filter((a) => only.test(`${a.title} ${a.summary} ${a.link}`)) : parsed;
    return { ok: true, items };
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[news] feed failed (${lang}/${key}) ${feed.url}: ${reason}`);
    return { ok: false, items: [] };
  }
}

interface Loaded {
  articles: Article[];
  /** False when any source failed: cache briefly and try again. */
  complete: boolean;
}
interface CacheEntry {
  expires: number;
  value: Promise<Article[]>;
}
const memory = new Map<string, CacheEntry>();

/** In-process memo so one render doesn't parse the same feeds many times. */
function memo(key: string, load: () => Promise<Loaded>): Promise<Article[]> {
  const hit = memory.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = load().then(
    ({ articles, complete }) => {
      if (!complete || !articles.length) memory.set(key, { expires: Date.now() + RETRY_TTL_MS, value: Promise.resolve(articles) });
      return articles;
    },
    (error: unknown) => {
      memory.delete(key);
      throw error;
    },
  );
  memory.set(key, { expires: Date.now() + MEMORY_TTL_MS, value });
  return value;
}

/** Bounded per-language archive of every story seen (insertion-ordered, oldest evicted first). */
const archive = new Map<Locale, Map<string, Article>>();

function remember(lang: Locale, articles: Article[]) {
  let store = archive.get(lang);
  if (!store) {
    store = new Map();
    archive.set(lang, store);
  }
  for (const a of articles) {
    store.delete(a.id);
    store.set(a.id, a);
  }
  while (store.size > ARCHIVE_LIMIT) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

/** Stories from the outside feeds only (memoised). */
function getFeedSection(lang: Locale, key: FeedKey): Promise<Article[]> {
  return memo(`${lang}:${key}`, async () => {
    const results = await Promise.all(FEEDS[lang][key].map((feed) => fetchFeed(feed, lang, key)));
    const articles = preferFresh(mergeArticles(results.map((r) => withPhotos(r.items)), 80));
    remember(lang, articles);
    return { articles, complete: results.every((r) => r.ok) };
  });
}

/** Only stories that came with the publisher's own photo, so every card shows a real picture. */
export function withPhotos(articles: Article[]): Article[] {
  return articles.filter((a) => a.image);
}

/** Our own stories, or none while no database is configured (the site then runs on the feeds alone). */
function ownPosts() {
  return isDatabaseConfigured() ? listPosts() : Promise.resolve([]);
}

/**
 * Stories published from our own newsroom for one language, newest first.
 * Read on every call (outside the feed memo) so a new story shows up at once.
 * A broken store must not take the feeds down with it, so errors are logged and skipped.
 */
export async function getNewsroomArticles(lang: Locale): Promise<Article[]> {
  try {
    const posts = await ownPosts();
    return posts.filter((p) => p.lang === lang).map(postToArticle);
  } catch (error: unknown) {
    console.error("[newsroom] could not read stories", error);
    return [];
  }
}

/** Newsroom stories first so they win any duplicate check, then everything sorted newest first. */
function withNewsroom(own: Article[], feed: Article[]): Article[] {
  return own.length ? mergeArticles([own, feed], own.length + feed.length) : feed;
}

/** One section (or "top") with our own stories mixed in by time. */
export async function getSection(lang: Locale, key: FeedKey): Promise<Article[]> {
  const [feed, own] = await Promise.all([getFeedSection(lang, key), getNewsroomArticles(lang)]);
  return withNewsroom(key === "top" ? own : own.filter((a) => a.category === key), feed);
}

const FRESH_WINDOW_MS = 10 * 24 * 60 * 60 * 1000;
const MIN_FRESH_STORIES = 8;

/** Drop stale stories (some feeds keep weeks-old items) unless that would leave a section too thin. */
export function preferFresh(articles: Article[], now = Date.now()): Article[] {
  const fresh = articles.filter((a) => now - Date.parse(a.publishedAt) < FRESH_WINDOW_MS);
  return fresh.length >= MIN_FRESH_STORIES ? fresh : articles;
}

export type SectionMap = Record<Category, Article[]>;

export async function getAllSections(lang: Locale): Promise<SectionMap> {
  const lists = await Promise.all(CATEGORIES.map((c) => getSection(lang, c)));
  return Object.fromEntries(CATEGORIES.map((c, i) => [c, lists[i]])) as SectionMap;
}

/** Every story we know for a language, section feeds first so their category wins. */
export async function getAllArticles(lang: Locale): Promise<Article[]> {
  const [feed, own] = await Promise.all([
    memo(`${lang}:all`, async () => {
      const lists = await Promise.all([...CATEGORIES.map((c) => getFeedSection(lang, c)), getFeedSection(lang, "top")]);
      return { articles: mergeArticles(lists, 1000), complete: true };
    }),
    getNewsroomArticles(lang),
  ]);
  return withNewsroom(own, feed);
}

export class FeedsUnavailableError extends Error {
  constructor(lang: Locale) {
    super(`No feeds could be loaded for ${lang}`);
    this.name = "FeedsUnavailableError";
  }
}

/**
 * Find a story by id in the live feeds, then in the archive of stories seen
 * earlier. Throws (rather than returning null) when no feed loaded at all, so
 * ISR keeps serving the last good page instead of caching a 404.
 */
export async function getArticle(lang: Locale, id: string): Promise<Article | null> {
  // Read the store directly: if it fails, throw so ISR keeps the last good page instead of caching a 404.
  const post = (await ownPosts()).find((p) => p.id === id && p.lang === lang);
  if (post) return postToArticle(post);
  const all = await getAllArticles(lang);
  const found = all.find((a) => a.id === id) ?? archive.get(lang)?.get(id) ?? null;
  if (!found && !all.length) throw new FeedsUnavailableError(lang);
  return found;
}

/** Breaking/live list: the top-stories feeds, newest first. */
export async function getBreaking(lang: Locale, count = 20): Promise<Article[]> {
  const top = await getSection(lang, "top");
  if (top.length) return top.slice(0, count);
  const all = await getAllArticles(lang);
  return all.slice(0, count);
}
