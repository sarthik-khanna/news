import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/news/breadcrumbs";
import { TimeAgo } from "@/components/news/client-bits";
import { JsonLd } from "@/components/news/json-ld";
import { LatestFeed } from "@/components/news/latest-feed";
import { Meta, RiverMark } from "@/components/news/primitives";
import { BENTO_SIZE, NewsBento } from "./news-bento";
import { articlePath, siteUrl } from "@/lib/format";
import { localePath, CATEGORIES, fill, getDictionary, INTL_LOCALE, LOCALES, type Category, type Locale } from "@/lib/i18n";
import { getSection } from "@/lib/news";
import { pickTrending } from "@/lib/rank";
import { ownFirst, take, toFeedItem } from "@/lib/select";
import { localizeGroups } from "@/lib/translate/articles";

interface CategoryProps {
  lang: Locale;
  category: Category;
}

/** Title, description and language alternates for a section page. */
export function categoryMetadata({ lang, category }: CategoryProps): Metadata {
  const dict = getDictionary(lang);
  const { label, description } = dict.categories[category];
  return {
    title: label,
    description,
    alternates: {
      canonical: localePath(lang, `/${category}`),
      languages: Object.fromEntries(LOCALES.map((l) => [INTL_LOCALE[l], localePath(l, `/${category}`)])),
    },
    openGraph: { title: `${label} | ${dict.site.name}`, description, type: "website" },
  };
}

/** A section front: bento of the newest stories, the rest as a filterable stream, trending beside it. */
export async function CategoryView({ lang, category }: CategoryProps) {
  const dict = getDictionary(lang);
  const { label, description } = dict.categories[category];
  // Chosen from the English originals; only the words are translated.
  const articles = await getSection(category);

  const used = new Set<string>();
  // Stories published from the admin dashboard lead the section.
  const topPicks = take(ownFirst(articles), BENTO_SIZE, used, { image: true });
  const { top, rest, trending, listed } = await localizeGroups(
    {
      top: topPicks,
      rest: articles.filter((a) => !used.has(a.id)),
      trending: pickTrending(articles, 5),
      listed: articles.slice(0, 10),
    },
    lang,
  );
  const others = CATEGORIES.filter((c) => c !== category);
  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c, dict.categories[c].label])) as Record<Category, string>;
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: label,
          description,
          inLanguage: INTL_LOCALE[lang],
          url: `${base}${localePath(lang, `/${category}`)}`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: listed.map((a, i) =>({ "@type": "ListItem", position: i + 1, url: `${base}${articlePath(lang, a.slug)}`, name: a.title })),
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.ui.home, item: `${base}${localePath(lang)}` },
            { "@type": "ListItem", position: 2, name: label, item: `${base}${localePath(lang, `/${category}`)}` },
          ],
        }}
      />

      <header className="border-b border-rule bg-mist">
        <div className="mx-auto max-w-[84rem] px-4 pb-8 pt-6 sm:px-6 sm:pb-10">
          <Breadcrumbs items={[{ label: dict.ui.home, href: localePath(lang) }, { label }]} />
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div className="flex items-end gap-4">
              <RiverMark className="h-14 sm:h-20 [&>span]:w-[5px]" />
              <div>
                <h1 className="headline-tight text-6xl leading-[0.9] sm:text-8xl">{label}</h1>
                <p className="mt-3 max-w-xl font-body text-lg text-ink/75">{description}</p>
              </div>
            </div>
            {articles[0] ? (
              <p className="flex gap-4 text-sm text-slate">
                <span>{fill(dict.ui.storyCount, { n: articles.length.toLocaleString(INTL_LOCALE[lang]) })}</span>
                <span>
                  {dict.ui.updated} <TimeAgo iso={articles[0].publishedAt} lang={lang} className="font-semibold text-ink" />
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </header>

      {!top.length ? (
        <p className="mx-auto max-w-xl px-4 py-24 text-center text-slate">{dict.ui.emptySection}</p>
      ) : (
        <div className="mx-auto max-w-[84rem] px-4 pt-10 sm:px-6">
          <NewsBento lang={lang} articles={top} priority />

          <div className="mt-14 grid gap-12 lg:grid-cols-12">
            <section aria-labelledby="stream-title" className="lg:col-span-8">
              <h2 id="stream-title" className="headline-tight mb-4 text-3xl">
                {fill(dict.ui.moreFrom, { category: label })}
              </h2>
              <LatestFeed
                lang={lang}
                items={rest.map(toFeedItem)}
                filterBy="source"
                labels={{ all: dict.ui.allSources, showMore: dict.ui.showMore, categories: categoryLabels, filterLabel: dict.ui.source, empty: dict.ui.emptySection }}
              />
            </section>

            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-20">
                {trending.length ? (
                  <section aria-labelledby="cat-trending" className="border-t-4 border-crimson pt-4">
                    <h2 id="cat-trending" className="headline-tight text-2xl">{dict.ui.trending}</h2>
                    <ol className="mt-4 divide-y divide-rule">
                      {trending.map((a, i) => (
                        <li key={a.id} className="relative grid grid-cols-[2rem_1fr] gap-3 py-3">
                          <span aria-hidden className="headline-tight text-3xl leading-none text-crimson">{(i + 1).toLocaleString(INTL_LOCALE[lang])}</span>
                          <div>
                            <h3 className="headline text-base leading-snug">
                              <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] hover:text-crimson">
                                {a.title}
                              </Link>
                            </h3>
                            <Meta source={a.source} className="mt-1" />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
                <nav aria-labelledby="other-sections" className="mt-10 bg-ink p-6 text-white">
                  <h2 id="other-sections" className="headline text-lg text-mustard">{dict.ui.sections}</h2>
                  <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                    {others.map((c) => (
                      <li key={c}>
                        <Link href={localePath(lang, `/${c}`)} className="headline block py-1.5 text-xl hover:text-mustard">
                          {dict.categories[c].label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
