import type { Article } from "./types";

interface TakeOptions {
  /**
   * Only stories with a picture. Our own stories are always kept: the photo is
   * optional when publishing, and cards show a designed tile without one.
   */
  image?: boolean;
}

export function isOwnStory(article: Article): boolean {
  return article.origin === "newsroom";
}

/**
 * Stories published from the admin dashboard first (newest first), then the
 * feed stories in their order, so our own reporting leads its section.
 */
export function ownFirst(list: Article[]): Article[] {
  return [...list.filter(isOwnStory), ...list.filter((a) => !isOwnStory(a))];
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
    if (options.image && !article.image && !isOwnStory(article)) continue;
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
