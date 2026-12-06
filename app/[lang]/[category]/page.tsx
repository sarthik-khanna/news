import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/news/breadcrumbs";
import { TimeAgo } from "@/components/news/client-bits";
import { JsonLd } from "@/components/news/json-ld";
import { LatestFeed } from "@/components/news/latest-feed";
import { Meta, RiverMark } from "@/components/news/primitives";
import { StoryRow, StoryTile } from "@/components/news/stories";
import { articlePath, siteUrl } from "@/lib/format";
import { CATEGORIES, fill, getDictionary, INTL_LOCALE, isCategory, isLocale, LOCALES, type Category } from "@/lib/i18n";
import { getSection } from "@/lib/news";
import { pickTrending } from "@/lib/rank";
import { take, takeWithLead, toFeedItem } from "@/lib/select";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { lang, category } = await params;
  if (!isLocale(lang) || !isCategory(category)) return {};
  const dict = getDictionary(lang);
  const { label, description } = dict.categories[category];
  return {
    title: label,
    description,
    alternates: {
      canonical: `/${lang}/${category}`,
      languages: Object.fromEntries(LOCALES.map((l) => [INTL_LOCALE[l], `/${l}/${category}`])),
    },
    openGraph: { title: `${label} | ${dict.site.name}`, description, type: "website" },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  const { lang, category } = await params;
  if (!isLocale(lang) || !isCategory(category)) notFound();
  const dict = getDictionary(lang);
  const { label, description } = dict.categories[category];
  const articles = await getSection(lang, category);

  const used = new Set<string>();
  const [lead, ...secondary] = takeWithLead(articles, 3, used);
  const row = take(articles, 3, used, { image: true });
  const rest = articles.filter((a) => !used.has(a.id));
  const trending = pickTrending(articles, 5);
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
          url: `${base}/${lang}/${category}`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: articles.slice(0, 10).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}${articlePath(lang, a.slug)}`, name: a.title })),
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.ui.home, item: `${base}/${lang}` },
            { "@type": "ListItem", position: 2, name: label, item: `${base}/${lang}/${category}` },
          ],
        }}
      />

      <header className="border-b border-rule bg-mist">
        <div className="mx-auto max-w-[84rem] px-4 pb-8 pt-6 sm:px-6 sm:pb-10">
          <Breadcrumbs items={[{ label: dict.ui.home, href: `/${lang}` }, { label }]} />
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

      {!lead ? (
        <p className="mx-auto max-w-xl px-4 py-24 text-center text-slate">{dict.ui.emptySection}</p>
      ) : (
        <div className="mx-auto max-w-[84rem] px-4 pt-10 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <StoryTile article={lead} lang={lang} dict={dict} aspect="aspect-[16/10]" titleClass="headline-tight text-3xl md:text-[2.75rem] leading-[1.05]" withSummary className="lg:col-span-7" />
            <div className="flex flex-col gap-8 lg:col-span-5 lg:border-l lg:border-rule lg:pl-10">
              {secondary.map((a) => (
                <StoryTile key={a.id} article={a} lang={lang} dict={dict} aspect="aspect-[16/8]" titleClass="text-xl" />
              ))}
            </div>
          </div>

          {row.length ? (
            <div className="mt-12 grid gap-8 border-t-2 border-ink pt-8 sm:grid-cols-3">
              {row.map((a) => (
                <StoryRow key={a.id} article={a} lang={lang} dict={dict} />
              ))}
            </div>
          ) : null}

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
                        <Link href={`/${lang}/${c}`} className="headline block py-1.5 text-xl hover:text-mustard">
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
