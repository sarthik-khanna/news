import Link from "next/link";
import { localePath, fill, type Category, type Dictionary, type Locale } from "@/lib/i18n";
import { articlePath } from "@/lib/format";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FocusCards } from "@/components/ui/focus-cards";
import { HoverEffect } from "@/components/ui/card-hover-effect";
import { NewsImage, TimeAgo } from "./client-bits";
import { NewsBento } from "./news-bento";
import { Kicker, Meta, SectionHead } from "./primitives";
import { StoryText } from "./stories";

interface SectionProps {
  lang: Locale;
  dict: Dictionary;
  articles: Article[];
}

const container = "mx-auto max-w-[84rem] px-4 sm:px-6";

function sectionLink(lang: Locale, dict: Dictionary, category: Category) {
  return { href: localePath(lang, `/${category}`), linkLabel: fill(dict.ui.seeAll, { category: dict.categories[category].label }) };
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

/** News: the day's main reporting on an Aceternity bento grid. */
export function NewsSection({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <section aria-labelledby="news-title" className={cn(container, "mt-16")}>
      <SectionHead id="news-title" title={dict.categories.news.label} note={dict.categories.news.description} {...sectionLink(lang, dict, "news")} />
      <NewsBento lang={lang} articles={articles} />
    </section>
  );
}

/** Entertainment on Aceternity focus cards: hovering one poster blurs the rest. */
export function EntertainmentSection({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  const cards = articles.map((a) => ({
    id: a.id,
    href: articlePath(lang, a.slug),
    title: a.title,
    image: a.image,
    source: a.source,
    meta: (
      <>
        <span className="font-semibold text-white">{a.source}</span> · <TimeAgo iso={a.publishedAt} lang={lang} />
      </>
    ),
  }));
  return (
    <section aria-labelledby="ent-title" className="mt-16 border-y border-rule bg-[linear-gradient(180deg,var(--color-mist),transparent)] py-12">
      <div className={container}>
        <SectionHead id="ent-title" title={dict.categories.entertainment.label} note={dict.categories.entertainment.description} {...sectionLink(lang, dict, "entertainment")} />
        <FocusCards cards={cards} />
      </div>
    </section>
  );
}

/** How many stories the Technology row shows. */
export const TECH_SIZE = 4;

/** Technology: a row of picture cards, each headline under a thin crimson rule. */
export function TechnologySection({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  return (
    <section aria-labelledby="tech-title" className={cn(container, "mt-16")}>
      <SectionHead id="tech-title" title={dict.categories.technology.label} note={dict.categories.technology.description} {...sectionLink(lang, dict, "technology")} />
      <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {articles.map((a) => (
          <li key={a.id}>
            <article className="group relative">
              <NewsImage
                src={a.image}
                alt=""
                source={a.source}
                className="aspect-[16/10] rounded-[3px]"
                imgClassName="transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
              />
              <div className="mt-3 border-t-2 border-crimson pt-2.5">
                <h3 className="headline line-clamp-3 text-[1.0625rem] leading-snug">
                  <Link href={articlePath(lang, a.slug)} className="story-link after:absolute after:inset-0 after:content-[''] group-hover:text-crimson">
                    {a.title}
                  </Link>
                </h3>
                <Meta source={a.source} className="mt-1.5">
                  <TimeAgo iso={a.publishedAt} lang={lang} />
                </Meta>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Digital Play: a dark band of Aceternity hover cards, picture on top. */
export function DigitalPlaySection({ lang, dict, articles }: SectionProps) {
  if (!articles.length) return null;
  const items = articles.map((a) => ({
    id: a.id,
    href: articlePath(lang, a.slug),
    header: <NewsImage src={a.image} alt="" source={a.source} className="aspect-[16/9] rounded-xl" />,
    title: <span className="headline line-clamp-3 text-lg leading-snug tracking-normal">{a.title}</span>,
    meta: (
      <>
        <span className="font-semibold text-zinc-300">{a.source}</span> · <TimeAgo iso={a.publishedAt} lang={lang} />
      </>
    ),
  }));
  return (
    <section aria-labelledby="digital-title" className="mt-16 bg-ink py-12 text-white">
      <div className={container}>
        <SectionHead id="digital-title" title={dict.categories["digital-play"].label} note={dict.categories["digital-play"].description} tone="dark" {...sectionLink(lang, dict, "digital-play")} />
        <HoverEffect items={items} className="-mx-2 py-0" cardClassName="p-0 [&>div>div]:p-3" />
      </div>
    </section>
  );
}
