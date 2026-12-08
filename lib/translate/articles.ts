import { articlePath, siteUrl } from "@/lib/format";
import { DEFAULT_LOCALE, getDictionary, type Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";
import { translateTexts } from "./index";

/**
 * The Hindi and Punjabi editions: the same English stories with their words
 * translated. Id, slug, photo and publisher link never change, so a story has
 * the same address in every language.
 */
function inLanguage(article: Article, lang: Locale, words: Pick<Article, "title" | "summary" | "body">): Article {
  const own = article.origin === "newsroom";
  return {
    ...article,
    ...words,
    lang,
    source: own ? getDictionary(lang).site.name : article.source,
    link: own ? `${siteUrl()}${articlePath(lang, article.slug)}` : article.link,
  };
}

/** For cards and lists, which show only the headline. Summary and text are dropped rather than left in English. */
export async function localizeHeadlines(articles: readonly Article[], lang: Locale): Promise<Article[]> {
  if (lang === DEFAULT_LOCALE) return [...articles];
  const titles = await translateTexts(articles.map((a) => a.title), lang);
  return articles.map((a, i) => inLanguage(a, lang, { title: titles[i], summary: "", body: undefined }));
}

/** Headline, summary and full text, for the places that show them. */
export async function localizeStories(articles: readonly Article[], lang: Locale): Promise<Article[]> {
  if (lang === DEFAULT_LOCALE) return [...articles];
  const out = await translateTexts(
    articles.flatMap((a) => [a.title, a.summary, a.body ?? ""]),
    lang,
  );
  return articles.map((a, i) => {
    const [title, summary, body] = out.slice(i * 3, i * 3 + 3);
    return inLanguage(a, lang, { title, summary, body: a.body === undefined ? undefined : body });
  });
}

/** Headlines for several named lists at once, so a page asks the translator in as few requests as possible. */
export async function localizeGroups<K extends string>(groups: Record<K, readonly Article[]>, lang: Locale): Promise<Record<K, Article[]>> {
  const entries = Object.entries(groups) as [K, readonly Article[]][];
  const translated = await localizeHeadlines(
    entries.flatMap(([, list]) => list),
    lang,
  );
  let start = 0;
  return Object.fromEntries(
    entries.map(([key, list]) => {
      const part = translated.slice(start, start + list.length);
      start += list.length;
      return [key, part];
    }),
  ) as Record<K, Article[]>;
}
