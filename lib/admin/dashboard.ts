import { TIME_ZONE } from "@/lib/format";
import { CATEGORIES, getDictionary, LOCALES, type Category, type Locale } from "@/lib/i18n";
import type { NewsroomPost } from "@/lib/newsroom/schema";

/** Figures for the admin overview, worked out from the list of published stories. */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
/** How many weeks the publishing chart covers. */
export const CHART_WEEKS = 8;

/** The dashboard is in English; section names come from the reader site's dictionary. */
export function categoryLabels(): Record<Category, string> {
  const { categories } = getDictionary("en");
  return Object.fromEntries(CATEGORIES.map((c) => [c, categories[c].label])) as Record<Category, string>;
}

export interface DashboardSummary {
  total: number;
  /** Published in the last seven days. */
  lastSevenDays: number;
  byLang: Record<Locale, number>;
  byCategory: Record<Category, number>;
  /** ISO time of the newest story, or null when nothing is published. */
  lastPublishedAt: string | null;
}

function zeroes<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

export function summarize(posts: readonly NewsroomPost[], now = Date.now()): DashboardSummary {
  const byLang = zeroes(LOCALES);
  const byCategory = zeroes(CATEGORIES);
  let lastSevenDays = 0;
  let newest = -Infinity;
  for (const post of posts) {
    const at = Date.parse(post.publishedAt);
    byLang[post.lang] += 1;
    byCategory[post.category] += 1;
    if (now - at < WEEK_MS && at <= now) lastSevenDays += 1;
    if (at > newest) newest = at;
  }
  return {
    total: posts.length,
    lastSevenDays,
    byLang,
    byCategory,
    lastPublishedAt: Number.isFinite(newest) ? new Date(newest).toISOString() : null,
  };
}

export type WeekRow = { week: string; label: string } & Record<Locale, number>;

/**
 * Stories per week for the last `weeks` weeks, oldest first, split by language.
 * Weeks are seven-day windows counted back from `now`, so the last bar is
 * always "the past seven days" and matches the summary card.
 */
export function weeklyCounts(posts: readonly NewsroomPost[], now = Date.now(), weeks = CHART_WEEKS): WeekRow[] {
  const label = new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, day: "numeric", month: "short" });
  const rows: WeekRow[] = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(now - (weeks - i) * WEEK_MS);
    return { week: start.toISOString(), label: label.format(start), ...zeroes(LOCALES) };
  });
  for (const post of posts) {
    const age = now - Date.parse(post.publishedAt);
    if (age < 0) continue;
    const weeksAgo = Math.floor(age / WEEK_MS);
    if (weeksAgo >= weeks) continue;
    const row = rows[weeks - 1 - weeksAgo];
    rows[weeks - 1 - weeksAgo] = { ...row, [post.lang]: row[post.lang] + 1 };
  }
  return rows;
}
