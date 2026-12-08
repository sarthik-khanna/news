import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { Breadcrumbs } from "@/components/news/breadcrumbs";
import { StoryRow } from "@/components/news/stories";
import { localePath, CATEGORIES, fill, getDictionary, INTL_LOCALE, isCategory, isLocale, type Category } from "@/lib/i18n";
import { getAllArticles } from "@/lib/news";
import { searchArticles } from "@/lib/rank";
import { translateQuery } from "@/lib/translate";
import { localizeHeadlines } from "@/lib/translate/articles";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_QUERY = 100;
const MAX_RESULTS = 60;

function readParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value ?? "").trim().slice(0, MAX_QUERY);
}

/** Devanagari or Gurmukhi letters: the search was typed in Hindi or Punjabi. */
const INDIC = /[ऀ-ॿ਀-੿]/;

/**
 * Search the stories. A Hindi or Punjabi query is also translated to English,
 * since most stories are English; the words as typed still find newsroom
 * stories written in that language. Matches on the typed words come first.
 */
async function searchStories(stories: Article[], query: string): Promise<Article[]> {
  const asTyped = searchArticles(stories, query, null);
  const english = INDIC.test(query) ? await translateQuery(query) : null;
  if (!english) return asTyped;
  const seen = new Set(asTyped.map((a) => a.id));
  return [...asTyped, ...searchArticles(stories, english, null).filter((a) => !seen.has(a.id))];
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = getDictionary(lang);
  const q = readParam((await searchParams).q);
  return {
    title: q ? fill(dict.ui.resultsFor, { q }) : dict.ui.searchTitle,
    robots: { index: false, follow: true },
    alternates: { canonical: localePath(lang, "/search") },
  };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const query = await searchParams;
  const q = readParam(query.q);
  const rawCat = readParam(query.cat);
  const cat: Category | null = isCategory(rawCat) ? rawCat : null;

  // One search pass; section counts and the filtered list both derive from it.
  const matches = q ? await searchStories(await getAllArticles(), q) : [];
  const results = await localizeHeadlines((cat ? matches.filter((a) => a.category === cat) : matches).slice(0, MAX_RESULTS), lang);
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  matches.forEach((a) => (counts[a.category] += 1));

  const href = (c: Category | null) => {
    const sp = new URLSearchParams({ q });
    if (c) sp.set("cat", c);
    return `${localePath(lang, "/search")}?${sp.toString()}`;
  };

  return (
    <div className="mx-auto max-w-[60rem] px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: dict.ui.home, href: localePath(lang) }, { label: dict.ui.search }]} />
      <h1 className="headline-tight mt-6 text-5xl sm:text-7xl">{q ? fill(dict.ui.resultsFor, { q }) : dict.ui.searchTitle}</h1>

      <form action={localePath(lang, "/search")} role="search" className="mt-8">
        <div className="flex items-center gap-3 border-b-[3px] border-ink pb-2 focus-within:border-crimson">
          <Search className="h-6 w-6 shrink-0 text-ink" aria-hidden />
          <input
            name="q"
            type="search"
            aria-label={dict.ui.search}
            defaultValue={q}
            maxLength={MAX_QUERY}
            autoFocus={!q}
            placeholder={dict.ui.searchPlaceholder}
            className="w-full bg-transparent font-body text-2xl text-ink placeholder:text-slate/70 focus:outline-none sm:text-3xl"
          />
          {cat ? <input type="hidden" name="cat" value={cat} /> : null}
          <button type="submit" className="shrink-0 bg-ink px-5 py-2.5 font-semibold text-white hover:bg-crimson">
            {dict.ui.search}
          </button>
        </div>
      </form>

      {!q ? (
        <p className="mt-8 max-w-lg text-lg text-slate">{dict.ui.searchPrompt}</p>
      ) : (
        <>
          <nav aria-label={dict.ui.sections} className="scrollbar-none -mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {[null, ...CATEGORIES].map((c) => {
              const active = c === cat;
              const count = c ? counts[c] : matches.length;
              if (c && !count) return null;
              return (
                <Link
                  key={c ?? "all"}
                  href={href(c)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "shrink-0 border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    active ? "border-ink bg-ink text-white" : "border-rule text-ink hover:border-ink",
                  )}
                >
                  {c ? dict.categories[c].label : dict.ui.all}
                  <span className={cn("ml-2 tabular-nums", active ? "text-white/70" : "text-slate")}>{count.toLocaleString(INTL_LOCALE[lang])}</span>
                </Link>
              );
            })}
          </nav>

          <p className="mt-6 text-sm text-slate" role="status">
            {fill(dict.ui.resultCount, { n: results.length.toLocaleString(INTL_LOCALE[lang]) })}
          </p>

          {results.length ? (
            <ol className="mt-4 divide-y divide-rule border-y border-rule">
              {results.map((a) => (
                <li key={a.id} className="py-5">
                  <StoryRow article={a} lang={lang} dict={dict} showKicker className="sm:grid-cols-[11rem_1fr] [&_h3]:text-xl" />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-6 border-l-4 border-mustard bg-mist px-5 py-4 text-ink">{fill(dict.ui.noResults, { q })}</p>
          )}
        </>
      )}
    </div>
  );
}
