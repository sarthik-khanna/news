import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Breadcrumbs } from "@/components/news/breadcrumbs";
import { NewsImage, TimeAgo } from "@/components/news/client-bits";
import { JsonLd } from "@/components/news/json-ld";
import { Kicker, RiverMark } from "@/components/news/primitives";
import { StoryRow, StoryTile } from "@/components/news/stories";
import { articlePath, formatDate, siteUrl } from "@/lib/format";
import { localePath, fill, getDictionary, INTL_LOCALE, isLocale, LOCALES, type Locale } from "@/lib/i18n";
import { getAllArticles, getArticle, getSection } from "@/lib/news";
import { localizeGroups, localizeHeadlines, localizeStories } from "@/lib/translate/articles";
import { absoluteImage } from "@/lib/newsroom/article";
import { ogLocale, storyMeta, type MetaOverrides, type StoryMeta } from "@/lib/newsroom/meta";
import { metaOverridesFor } from "@/lib/newsroom/meta-store";
import { idFromSlug } from "@/lib/parse";
import { relatedTo } from "@/lib/rank";
import type { Article } from "@/lib/types";

export const revalidate = 300;

// Stories are rendered on first visit and then cached (ISR).
export function generateStaticParams() {
  return [];
}

interface Loaded {
  lang: Locale;
  article: Article;
  original: Article;
  /** Title and description for <head>, with any text the admin wrote for this edition. */
  meta: StoryMeta;
}

/** The story in the reader's language, plus the original as written (English for feed stories). */
async function load(lang: string, slug: string): Promise<Loaded | null> {
  if (!isLocale(lang)) return null;
  const id = idFromSlug(slug);
  if (!id) return null;
  const original = await getArticle(id);
  if (!original) return null;
  const [[article], custom] = await Promise.all([
    localizeStories([original], lang),
    original.origin === "newsroom" ? metaOverridesFor(original.id) : Promise.resolve<MetaOverrides>({}),
  ]);
  return { lang, article, original, meta: storyMeta(article, custom[lang]) };
}

/** "The Indian Express" → "IE", "BBC Punjabi" → "BP". */
function initials(source: string): string {
  const words = source.split(/\s+/).filter((w) => w && w.toLowerCase() !== "the");
  return words
    .slice(0, 2)
    .map((w) => [...w][0] ?? "")
    .join("")
    .toUpperCase();
}

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const found = await load(lang, slug);
  if (!found) return { title: "404", robots: { index: false } };
  const { article, meta } = found;
  const dict = getDictionary(found.lang);
  const author = article.author ?? article.source;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: meta.path, languages: meta.alternates },
    authors: [{ name: author }],
    openGraph: {
      type: "article",
      siteName: dict.site.name,
      locale: meta.locale,
      alternateLocale: LOCALES.filter((l) => l !== found.lang).map(ogLocale),
      title: meta.title,
      description: meta.description,
      url: meta.path,
      publishedTime: article.publishedAt,
      authors: [author],
      section: dict.categories[article.category].label,
      images: article.image ? [{ url: article.image, alt: meta.title }] : undefined,
    },
    twitter: { card: article.image ? "summary_large_image" : "summary", title: meta.title, description: meta.description, images: article.image ? [article.image] : undefined },
  };
}

export default async function StoryPage({ params }: PageProps<"/[lang]/news/[slug]">) {
  const { lang: rawLang, slug } = await params;
  const found = await load(rawLang, slug);
  if (!found) notFound();
  const { lang, article, original, meta } = found;
  const dict = getDictionary(lang);
  const category = dict.categories[article.category];

  // Related stories are matched on English headlines (most stories are English), then translated.
  const [all, sectionList, [english]] = await Promise.all([
    getAllArticles(),
    getSection(original.category),
    lang === "en" ? [article] : localizeHeadlines([original], "en"),
  ]);
  const relatedPicks = relatedTo(english, all, 4);
  const relatedIds = new Set(relatedPicks.map((a) => a.id));
  const { related, moreInSection } = await localizeGroups(
    {
      related: relatedPicks,
      moreInSection: sectionList.filter((a) => a.id !== original.id && !relatedIds.has(a.id)).slice(0, 6),
    },
    lang,
  );

  const base = siteUrl();
  const url = `${base}${articlePath(lang, article.slug)}`;
  // Newsroom stories carry their full text; feed stories only have the publisher's summary.
  const own = article.origin === "newsroom";
  const paragraphs = article.summary.split("\n").filter(Boolean);
  const [standfirst, ...body] = own
    ? [article.summary, ...(article.body ?? "").split(/\n+/).filter(Boolean)]
    : paragraphs.length > 1
      ? paragraphs
      : [null, ...paragraphs];
  const image = absoluteImage(article.image);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: article.title.slice(0, 110),
          description: meta.description,
          image: image ? [image] : undefined,
          datePublished: article.publishedAt,
          dateModified: article.publishedAt,
          inLanguage: INTL_LOCALE[lang],
          articleSection: category.label,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          isBasedOn: own ? undefined : article.link,
          author: article.author ? { "@type": "Person", name: article.author } : { "@type": "Organization", name: article.source },
          publisher: { "@type": "Organization", name: dict.site.name, url: `${base}${localePath(lang)}` },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.ui.home, item: `${base}${localePath(lang)}` },
            { "@type": "ListItem", position: 2, name: category.label, item: `${base}${localePath(lang, `/${article.category}`)}` },
            { "@type": "ListItem", position: 3, name: article.title, item: url },
          ],
        }}
      />

      <div className="mx-auto grid max-w-[84rem] gap-12 px-4 pt-6 sm:px-6 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <Breadcrumbs items={[{ label: dict.ui.home, href: localePath(lang) }, { label: category.label, href: localePath(lang, `/${article.category}`) }]} />

          <header className="mt-8">
            <Kicker lang={lang} category={article.category} dict={dict} />
            <h1 className="headline-tight mt-3 text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-[3.6rem]">{article.title}</h1>
            {standfirst ? <p className="mt-5 max-w-[60ch] font-body text-xl leading-relaxed text-ink/80 sm:text-[1.4rem]">{standfirst}</p> : null}

            <div className="mt-6 border-y border-rule py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-lg font-semibold text-mustard" aria-hidden>
                  {initials(article.source)}
                </span>
                <div className="text-sm leading-snug">
                  <p className="font-semibold text-ink">
                    {article.source}
                    {article.author ? <span className="font-normal text-slate"> / {article.author}</span> : null}
                  </p>
                  <p className="text-slate">
                    {dict.ui.published} <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, lang, true)}</time>
                    <span className="ml-2">(<TimeAgo iso={article.publishedAt} lang={lang} />)</span>
                  </p>
                </div>
              </div>
            </div>
            {/* Left out on the story's own edition, and when translation failed and the page is still in the original language. */}
            {article.title === original.title ? null : (
              <p className="mt-3 text-sm text-slate">{fill(dict.ui.translatedNote, { language: dict.ui.writtenIn[original.lang] })}</p>
            )}
          </header>

          {article.image ? (
            <figure className="mt-8">
              <NewsImage src={article.image} alt={article.title} source={article.source} priority className="aspect-[16/9] rounded-[3px]" />
              <figcaption className="mt-2 text-sm text-slate">{fill(dict.ui.imageCredit, { source: article.source })}</figcaption>
            </figure>
          ) : null}

          <div className="prose-news mt-8 max-w-[66ch] space-y-5 text-ink/90">
            {body.map((p, i) => (
              <p key={i} className={i === 0 && lang === "en" ? "first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[3.4em] first-letter:font-bold first-letter:leading-[0.85] first-letter:text-crimson" : undefined}>
                {p}
              </p>
            ))}
          </div>

          {own ? null : (
            <aside className="relative mt-10 overflow-hidden bg-ink p-6 text-white sm:p-8">
              <RiverMark className="absolute right-6 top-6 h-10 opacity-80 [&>span]:w-1" />
              <p className="max-w-[52ch] pr-12 font-body text-lg leading-relaxed text-white/85">{fill(dict.ui.summaryNote, { source: article.source })}</p>
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2.5 bg-mustard px-5 py-3 font-semibold text-ink transition-colors hover:bg-white"
              >
                {fill(dict.ui.readFull, { source: article.source })}
                <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            </aside>
          )}

          {related.length ? (
            <section aria-labelledby="related-title" className="mt-14">
              <h2 id="related-title" className="headline-tight border-b-2 border-ink pb-2 text-3xl">{dict.ui.related}</h2>
              <div className="mt-6 grid gap-8 sm:grid-cols-2">
                {related.map((a) => (
                  <StoryTile key={a.id} article={a} lang={lang} dict={dict} showKicker aspect="aspect-[16/9]" titleClass="text-xl" />
                ))}
              </div>
            </section>
          ) : null}
        </article>

        <aside className="lg:col-span-4">
          <div className="border-t-4 border-crimson pt-4 lg:sticky lg:top-20">
            <h2 className="headline-tight text-2xl">{fill(dict.ui.moreFrom, { category: category.label })}</h2>
            <div className="mt-5 flex flex-col gap-5">
              {moreInSection.map((a) => (
                <StoryRow key={a.id} article={a} lang={lang} dict={dict} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
