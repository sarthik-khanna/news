import Link from "next/link";
import { fill, type Category, type Dictionary, type Locale } from "@/lib/i18n";
import { articlePath } from "@/lib/format";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NewsImage, TimeAgo } from "./client-bits";
import { Kicker, Meta, SectionHead } from "./primitives";
import { StoryRow, StoryText, StoryTile } from "./stories";

interface SectionProps {
  lang: Locale;
  dict: Dictionary;
  articles: Article[];
}

const container = "mx-auto max-w-[84rem] px-4 sm:px-6";

function sectionLink(lang: Locale, dict: Dictionary, category: Category) {
  return { href: `/${lang}/${category}`, linkLabel: fill(dict.ui.seeAll, { category: dict.categories[category].label }) };
}

/**
 * The lead story as a broadcast lower third: a wide picture with the
 * headline set on an ink slab that overlaps its bottom edge.
 */
export function LeadStory({ lang, dict, article }: { lang: Locale; dict: Dictionary; article: Article }) {
  return (
    <article className="group relative">
      <NewsImage
        src={article.image}
        alt={article.title}
        source={article.source}
        priority
        className="aspect-[16/10] sm:aspect-[16/9]"
        imgClassName="transition-transform duration-700 group-hover:scale-[1.02] motion-reduce:transition-none"
      />
      <div className="relative -mt-10 mr-4 border-l-[6px] border-crimson bg-ink px-5 pb-6 pt-4 text-white sm:-mt-24 sm:mr-16 sm:px-8 sm:pb-8 sm:pt-6">
        <Kicker lang={lang} category={article.category} dict={dict} tone="dark" />
        <h2 className="lead-in headline-tight mt-2 text-[1.9rem] leading-[1.05] sm:text-5xl lg:text-[3.4rem]">
          <Link href={articlePath(lang, article.slug)} className="after:absolute after:inset-0 after:content-[''] hover:text-mustard">
            {article.title}
          </Link>
        </h2>
        {article.summary ? (
          <p className="mt-3 line-clamp-3 max-w-[62ch] font-body text-[1.05rem] leading-relaxed text-white/80">{article.summary}</p>
        ) : null}
        <Meta source={article.source} tone="dark" className="mt-4">
          <TimeAgo iso={article.publishedAt} lang={lang} />
        </Meta>
      </div>
    </article>
  );
}

/** Three supporting stories under the lead, divided by column rules. */
export function TopStrip({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-rule">
      {articles.map((a, i) => (
        <StoryText key={a.id} article={a} lang={lang} dict={dict} showKicker className={cn(i > 0 && "sm:pl-6", i < articles.length - 1 && "sm:pr-6")} />
      ))}
    </div>
  );
}

/** Ranked by how many newsrooms carry the story, so the numerals are real ranks. */
export function TrendingBand({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <section aria-labelledby="trending-title" className="mt-16 bg-mist py-10">
      <div className={container}>
        <SectionHead id="trending-title" title={dict.ui.trending} note={dict.ui.trendingNote} />
        <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {articles.map((a, i) => (
            <li key={a.id} className="relative grid grid-cols-[2.75rem_1fr] gap-3">
              <span
                aria-hidden
                className="headline-tight text-[3.25rem] leading-[0.8] text-transparent [-webkit-text-stroke:1.5px_var(--color-crimson)]"
              >
                {(i + 1).toLocaleString(lang === "en" ? "en-IN" : `${lang}-IN`)}
              </span>
              <div>
                <h3 className="headline text-[1.0625rem] leading-snug">
                  <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] hover:text-crimson">
                    {a.title}
                  </Link>
                </h3>
                <Meta source={a.source} className="mt-1.5">
                  <TimeAgo iso={a.publishedAt} lang={lang} />
                </Meta>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Punjab gets the home edition's dark full-bleed band. */
export function PunjabDesk({ lang, dict, articles }: SectionProps) {
  const [lead, ...rest] = articles;
  if (!lead) return null;
  const rows = rest.slice(0, 3);
  const wire = rest.slice(3, 9);
  return (
    <section aria-labelledby="punjab-title" className="mt-16 bg-ink py-12 text-white">
      <div className={container}>
        <SectionHead id="punjab-title" title={dict.categories.punjab.label} note={dict.categories.punjab.description} tone="dark" {...sectionLink(lang, dict, "punjab")} />
        <div className="grid gap-10 lg:grid-cols-12">
          <StoryTile article={lead} lang={lang} dict={dict} tone="dark" aspect="aspect-[4/3]" titleClass="text-2xl md:text-[2rem]" withSummary className="lg:col-span-5" />
          <div className="flex flex-col gap-6 lg:col-span-4 lg:border-l lg:border-white/15 lg:pl-8">
            {rows.map((a) => (
              <article key={a.id} className="group relative grid grid-cols-[1fr_6.5rem] gap-4">
                <div>
                  <h3 className="headline text-lg leading-snug">
                    <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] hover:text-mustard">
                      {a.title}
                    </Link>
                  </h3>
                  <Meta source={a.source} tone="dark" className="mt-1.5">
                    <TimeAgo iso={a.publishedAt} lang={lang} />
                  </Meta>
                </div>
                <NewsImage src={a.image} alt="" source={a.source} className="aspect-square rounded-[3px]" />
              </article>
            ))}
          </div>
          <ul className="divide-y divide-white/15 lg:col-span-3 lg:border-l lg:border-white/15 lg:pl-8">
            {wire.map((a) => (
              <li key={a.id} className="relative py-3 first:pt-0">
                <TimeAgo iso={a.publishedAt} lang={lang} className="text-xs font-semibold text-mustard" />
                <h3 className="headline mt-1 text-base leading-snug">
                  <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] hover:text-mustard">
                    {a.title}
                  </Link>
                </h3>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** India: big tile + thumb list; Politics: a text column beside it. */
export function IndiaAndPolitics({ lang, dict, india, politics }: { lang: Locale; dict: Dictionary; india: Article[]; politics: Article[] }) {
  const [lead, ...list] = india;
  return (
    <div className={cn(container, "mt-16 grid gap-12 lg:grid-cols-12")}>
      {lead ? (
        <section aria-labelledby="india-title" className="lg:col-span-8">
          <SectionHead id="india-title" title={dict.categories.india.label} {...sectionLink(lang, dict, "india")} />
          <div className="grid gap-8 md:grid-cols-[1.15fr_1fr]">
            <StoryTile article={lead} lang={lang} dict={dict} titleClass="text-2xl" withSummary />
            <div className="flex flex-col gap-5">
              {list.slice(0, 4).map((a) => (
                <StoryRow key={a.id} article={a} lang={lang} dict={dict} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
      {politics.length ? (
        <section aria-labelledby="politics-title" className="lg:col-span-4">
          <SectionHead id="politics-title" title={dict.categories.politics.label} {...sectionLink(lang, dict, "politics")} />
          <div className="divide-y divide-rule">
            {politics.slice(0, 5).map((a, i) => (
              <StoryText key={a.id} article={a} lang={lang} dict={dict} size={i === 0 ? "lg" : "md"} withSummary={i === 0} className="py-4 first:pt-0" />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

/** World as a horizontal rail — swipe on phones, scroll on desktop. */
export function WorldRail({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <section aria-labelledby="world-title" className={cn(container, "mt-16")}>
      <SectionHead id="world-title" title={dict.categories.world.label} {...sectionLink(lang, dict, "world")} />
      <ul className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {articles.slice(0, 8).map((a) => (
          <li key={a.id} className="w-[78%] shrink-0 snap-start sm:w-[19rem]">
            <StoryTile article={a} lang={lang} dict={dict} aspect="aspect-[3/2]" titleClass="text-lg" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sports: one wide action picture with overlaid headline, results-style list beside it. */
export function SportsBlock({ lang, dict, articles }: SectionProps) {
  const [lead, ...rest] = articles;
  if (!lead) return null;
  return (
    <section aria-labelledby="sports-title" className={cn(container, "mt-16")}>
      <SectionHead id="sports-title" title={dict.categories.sports.label} {...sectionLink(lang, dict, "sports")} />
      <div className="grid gap-8 lg:grid-cols-12">
        <article className="group relative overflow-hidden rounded-[3px] lg:col-span-7">
          <NewsImage src={lead.image} alt="" source={lead.source} className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-5 pt-24 text-white sm:p-7 sm:pt-32">
            <h3 className="headline-tight text-2xl leading-tight sm:text-4xl">
              <Link href={articlePath(lang, lead.slug)} className="after:absolute after:inset-0 after:content-[''] hover:text-mustard">
                {lead.title}
              </Link>
            </h3>
            <Meta source={lead.source} tone="dark" className="mt-3">
              <TimeAgo iso={lead.publishedAt} lang={lang} />
            </Meta>
          </div>
        </article>
        <ol className="divide-y divide-rule border-t-4 border-ink lg:col-span-5">
          {rest.slice(0, 5).map((a) => (
            <li key={a.id} className="group relative grid grid-cols-[1fr_5.5rem] items-start gap-4 py-3.5">
              <div>
                <h3 className="headline text-[1.0625rem] leading-snug">
                  <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] group-hover:text-crimson">
                    {a.title}
                  </Link>
                </h3>
                <Meta source={a.source} className="mt-1">
                  <TimeAgo iso={a.publishedAt} lang={lang} />
                </Meta>
              </div>
              <NewsImage src={a.image} alt="" source={a.source} className="aspect-[4/3] rounded-[3px]" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Entertainment as a row of film-poster crops. */
export function PosterRow({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <section aria-labelledby="ent-title" className="mt-16 border-y border-rule bg-[linear-gradient(180deg,var(--color-mist),transparent)] py-12">
      <div className={container}>
        <SectionHead id="ent-title" title={dict.categories.entertainment.label} {...sectionLink(lang, dict, "entertainment")} />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {articles.slice(0, 5).map((a, i) => (
            <li key={a.id} className={cn("group relative overflow-hidden rounded-[3px] bg-ink", i === 3 && "md:hidden lg:block", i === 4 && "hidden lg:block")}>
              <NewsImage src={a.image} alt="" source={a.source} className="aspect-[3/4]" imgClassName="transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/85 to-transparent p-4 pt-20 text-white">
                <h3 className="headline line-clamp-4 text-base leading-snug sm:text-lg">
                  <Link href={articlePath(lang, a.slug)} className="after:absolute after:inset-0 after:content-[''] group-hover:text-mustard">
                    {a.title}
                  </Link>
                </h3>
                <p className="mt-1.5 text-xs text-white/70">{a.source}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Business and Technology side by side as compact desks. */
export function TwinDesks({ lang, dict, business, technology }: { lang: Locale; dict: Dictionary; business: Article[]; technology: Article[] }) {
  const desks: [Category, Article[]][] = [
    ["business", business],
    ["technology", technology],
  ];
  return (
    <div className={cn(container, "mt-16 grid gap-12 md:grid-cols-2")}>
      {desks.map(([category, list]) =>
        list.length ? (
          <section key={category} aria-labelledby={`${category}-title`}>
            <SectionHead id={`${category}-title`} title={dict.categories[category].label} {...sectionLink(lang, dict, category)} />
            <StoryRow article={list[0]} lang={lang} dict={dict} className="pb-5 [&_h3]:text-xl" />
            <ul className="divide-y divide-rule border-t border-rule">
              {list.slice(1, 5).map((a) => (
                <li key={a.id} className="py-3">
                  <StoryText article={a} lang={lang} dict={dict} size="sm" />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}
