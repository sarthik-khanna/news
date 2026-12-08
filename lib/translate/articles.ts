import { articlePath, siteUrl } from "@/lib/format";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";
import { translateTexts } from "./index";

/**
 * Every story in all three editions. A story is shown as written in its own
 * language (feed stories are English; a newsroom post is in whichever language
 * it was written in) and translated for the other two. Id, slug, photo and
 * publisher link never change, so a story has the same address in every language.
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

type Words = Pick<Article, "title" | "summary" | "body">;

/**
 * Translate the stories not already in `lang`, keeping the rest as they are.
 * `pick` names the texts to send; `place` builds the translated words from them.
 */
async function localize(
  articles: readonly Article[],
  lang: Locale,
  pick: (a: Article) => string[],
  place: (a: Article, out: string[]) => Words,
): Promise<Article[]> {
  const foreign = articles.filter((a) => a.lang !== lang);
  if (!foreign.length) return [...articles];
  const sizes = foreign.map((a) => pick(a).length);
  const out = await translateTexts(foreign.flatMap(pick), lang);
  const translated = new Map<Article, Article>();
  let start = 0;
  foreign.forEach((a, i) => {
    translated.set(a, inLanguage(a, lang, place(a, out.slice(start, start + sizes[i]))));
    start += sizes[i];
  });
  return articles.map((a) => translated.get(a) ?? a);
}

/** For cards and lists, which show only the headline. A translated card drops summary and text rather than leave them untranslated. */
export function localizeHeadlines(articles: readonly Article[], lang: Locale): Promise<Article[]> {
  return localize(articles, lang, (a) => [a.title], (_a, [title]) => ({ title, summary: "", body: undefined }));
}

/** Headline, summary and full text, for the places that show them. */
export function localizeStories(articles: readonly Article[], lang: Locale): Promise<Article[]> {
  return localize(
    articles,
    lang,
    (a) => [a.title, a.summary, a.body ?? ""],
    (a, [title, summary, body]) => ({ title, summary, body: a.body === undefined ? undefined : body }),
  );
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
