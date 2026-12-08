import { notFound } from "next/navigation";
import {
  DigitalPlaySection,
  EntertainmentSection,
  LeadStory,
  NewsSection,
  SportsBlock,
  TECH_SIZE,
  TechnologySection,
  TopStrip,
  TrendingBand,
} from "@/components/news/home-sections";
import { BENTO_SIZE } from "@/components/news/news-bento";
import { JsonLd } from "@/components/news/json-ld";
import { LatestFeed } from "@/components/news/latest-feed";
import { LivePanel } from "@/components/news/live-panel";
import { SectionHead } from "@/components/news/primitives";
import { articlePath, siteUrl } from "@/lib/format";
import { localePath, CATEGORIES, getDictionary, INTL_LOCALE, isLocale, type Category } from "@/lib/i18n";
import { getAllArticles, getAllSections, getSection } from "@/lib/news";
import { pickTrending } from "@/lib/rank";
import { isOwnStory, ownFirst, take, takeWithLead, toFeedItem, toLite } from "@/lib/select";
import { localizeGroups, localizeStories } from "@/lib/translate/articles";
import type { Article } from "@/lib/types";

export const revalidate = 300;

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  // Stories are chosen from the English originals, so every edition carries the
  // same ones in the same places; only what the page shows is then translated.
  const [sections, top, all] = await Promise.all([getAllSections(), getSection("top"), getAllArticles()]);
  const used = new Set<string>();
  // Stories published from the admin dashboard lead the section they were
  // published in (see ownFirst below), so the lead, strip and trending picks
  // above the sections leave them alone.
  const wire = (list: Article[]) => list.filter((a) => !isOwnStory(a));
  const front = wire(top.length ? top : all);

  const withImage = take(front, 1, used, { image: true });
  const [leadOriginal] = withImage.length ? withImage : take(front, 1, used);
  if (!leadOriginal) {
    return (
      <div className="mx-auto max-w-[84rem] px-4 py-24 text-center sm:px-6">
        <h1 className="headline-tight text-4xl">{dict.site.name}</h1>
        <p className="mx-auto mt-4 max-w-md text-slate">{dict.ui.emptySection}</p>
      </div>
    );
  }

  const stripPicks = take(front, 3, used);
  const shownAbove = [leadOriginal.id, ...stripPicks.map((a) => a.id)];
  const trendingPicks = pickTrending(wire(all).filter((a) => !used.has(a.id)), 5);
  trendingPicks.forEach((a) => used.add(a.id));

  const newsPicks = take(ownFirst(sections.news), BENTO_SIZE, used, { image: true });
  const sportsPicks = takeWithLead(ownFirst(sections.sports), 6, used);
  const entertainmentPicks = take(ownFirst(sections.entertainment), 6, used, { image: true });
  // Digital Play is picked before Technology: both draw on the same tech feeds,
  // and the gaming stories belong in the gaming band.
  const digitalPlayPicks = take(ownFirst(sections["digital-play"]), 6, used, { image: true });
  const technologyPicks = take(ownFirst(sections.technology), TECH_SIZE, used, { image: true });

  const [[lead], shown] = await Promise.all([
    // The lead is the one card that also shows a summary.
    localizeStories([leadOriginal], lang),
    localizeGroups(
      {
        strip: stripPicks,
        trending: trendingPicks,
        news: newsPicks,
        sports: sportsPicks,
        entertainment: entertainmentPicks,
        digitalPlay: digitalPlayPicks,
        technology: technologyPicks,
        live: top.slice(0, 16),
        latest: all.slice(0, 80),
      },
      lang,
    ),
  ]);
  const { strip, trending, news, sports, entertainment, digitalPlay, technology } = shown;
  const live = shown.live.map(toLite);
  const latest = shown.latest.map(toFeedItem);

  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c, dict.categories[c].label])) as Record<Category, string>;
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: dict.site.name,
          url: `${base}${localePath(lang)}`,
          inLanguage: INTL_LOCALE[lang],
          potentialAction: {
            "@type": "SearchAction",
            target: `${base}${localePath(lang, "/search")}?q={search_term_string}`,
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

      <TrendingBand lang={lang} dict={dict} articles={trending} />
      <NewsSection lang={lang} dict={dict} articles={news} />
      <SportsBlock lang={lang} dict={dict} articles={sports} />
      <EntertainmentSection lang={lang} dict={dict} articles={entertainment} />
      <TechnologySection lang={lang} dict={dict} articles={technology} />
      <DigitalPlaySection lang={lang} dict={dict} articles={digitalPlay} />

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
