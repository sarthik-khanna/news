import { notFound } from "next/navigation";
import {
  IndiaAndPolitics,
  LeadStory,
  PosterRow,
  PunjabDesk,
  SportsBlock,
  TopStrip,
  TrendingBand,
  TwinDesks,
  WorldRail,
} from "@/components/news/home-sections";
import { JsonLd } from "@/components/news/json-ld";
import { LatestFeed } from "@/components/news/latest-feed";
import { LivePanel } from "@/components/news/live-panel";
import { NewsroomDesk } from "@/components/news/newsroom-desk";
import { SectionHead } from "@/components/news/primitives";
import { articlePath, siteUrl } from "@/lib/format";
import { CATEGORIES, getDictionary, INTL_LOCALE, isLocale, type Category } from "@/lib/i18n";
import { getNewsroomStrings } from "@/lib/newsroom/strings";
import { getAllArticles, getAllSections, getSection } from "@/lib/news";
import { pickTrending } from "@/lib/rank";
import { take, takeWithLead, toFeedItem, toLite } from "@/lib/select";

export const revalidate = 300;

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  const [sections, top, all] = await Promise.all([getAllSections(lang), getSection(lang, "top"), getAllArticles(lang)]);
  const used = new Set<string>();
  const front = top.length ? top : all;
  // Our own stories get their own band, so the wire sections below don't repeat them.
  const desk = take(all.filter((a) => a.origin === "newsroom"), 5, used);
  const newsroom = getNewsroomStrings(lang);

  const withImage = take(front, 1, used, { image: true });
  const [lead] = withImage.length ? withImage : take(front, 1, used);
  if (!lead) {
    return (
      <div className="mx-auto max-w-[84rem] px-4 py-24 text-center sm:px-6">
        <h1 className="headline-tight text-4xl">{dict.site.name}</h1>
        <p className="mx-auto mt-4 max-w-md text-slate">{dict.ui.emptySection}</p>
      </div>
    );
  }

  const strip = take(front, 3, used);
  const shownAbove = [lead.id, ...strip.map((a) => a.id)];
  const live = top.slice(0, 16).map(toLite);
  const trending = pickTrending(all.filter((a) => !used.has(a.id)), 5);
  trending.forEach((a) => used.add(a.id));

  const punjab = takeWithLead(sections.punjab, 10, used);
  const india = takeWithLead(sections.india, 5, used);
  const politics = take(sections.politics, 5, used);
  const world = take(sections.world, 8, used, { image: true });
  const sports = takeWithLead(sections.sports, 6, used);
  const entertainment = take(sections.entertainment, 5, used, { image: true });
  const business = takeWithLead(sections.business, 5, used);
  const technology = takeWithLead(sections.technology, 5, used);
  const latest = all.slice(0, 80).map(toFeedItem);

  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c, dict.categories[c].label])) as Record<Category, string>;
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: dict.site.name,
          url: `${base}/${lang}`,
          inLanguage: INTL_LOCALE[lang],
          potentialAction: {
            "@type": "SearchAction",
            target: `${base}/${lang}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: [lead, ...strip, ...trending].map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${base}${articlePath(lang, a.slug)}`,
            name: a.title,
          })),
        }}
      />
      <h1 className="sr-only">
        {dict.site.name}: {dict.ui.topStories}
      </h1>

      <div className="mx-auto grid max-w-[84rem] gap-10 px-4 pt-6 sm:px-6 sm:pt-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LeadStory lang={lang} dict={dict} article={lead} />
          <TopStrip lang={lang} dict={dict} articles={strip} />
        </div>
        <div className="lg:col-span-4">
          <LivePanel lang={lang} initial={live} excludeIds={shownAbove} labels={{ title: dict.ui.liveUpdates, live: dict.ui.live, refresh: dict.ui.liveRefresh }} />
        </div>
      </div>

      <NewsroomDesk lang={lang} dict={dict} articles={desk} title={newsroom.deskTitle} note={newsroom.deskNote} />
      <TrendingBand lang={lang} dict={dict} articles={trending} />
      <PunjabDesk lang={lang} dict={dict} articles={punjab} />
      <IndiaAndPolitics lang={lang} dict={dict} india={india} politics={politics} />
      <WorldRail lang={lang} dict={dict} articles={world} />
      <SportsBlock lang={lang} dict={dict} articles={sports} />
      <PosterRow lang={lang} dict={dict} articles={entertainment} />
      <TwinDesks lang={lang} dict={dict} business={business} technology={technology} />

      <section aria-labelledby="latest-title" className="mx-auto mt-16 max-w-[60rem] px-4 sm:px-6">
        <SectionHead id="latest-title" title={dict.ui.latest} />
        <LatestFeed
          lang={lang}
          items={latest}
          labels={{ all: dict.ui.all, showMore: dict.ui.showMore, categories: categoryLabels, filterLabel: dict.ui.sections, empty: dict.ui.emptySection }}
        />
      </section>
    </>
  );
}
