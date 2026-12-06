import type { Article } from "./types";

interface TakeOptions {
  /** Only stories with a picture. */
  image?: boolean;
}

/**
 * Take up to `count` stories not shown elsewhere on the page yet, and record
 * them in `used` so later sections don't repeat them.
 */
export function take(list: Article[], count: number, used: Set<string>, options: TakeOptions = {}): Article[] {
  const out: Article[] = [];
  for (const article of list) {
    if (out.length === count) break;
    if (used.has(article.id)) continue;
    if (options.image && !article.image) continue;
    out.push(article);
    used.add(article.id);
  }
  return out;
}

/** Same as `take`, but the first story is the newest one that has a picture. */
export function takeWithLead(list: Article[], count: number, used: Set<string>): Article[] {
  const lead = take(list, 1, used, { image: true });
  return [...lead, ...take(list, count - lead.length, used)];
}

export function toLite<T extends Article>(a: T) {
  return { id: a.id, slug: a.slug, title: a.title, source: a.source, publishedAt: a.publishedAt, category: a.category };
}

export function toFeedItem<T extends Article>(a: T) {
  return { ...toLite(a), image: a.image };
}
