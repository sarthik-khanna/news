import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n";
import { articlePath } from "@/lib/format";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NewsImage, TimeAgo } from "./client-bits";
import { Kicker, Meta } from "./primitives";

interface StoryProps {
  article: Article;
  lang: Locale;
  dict: Dictionary;
  className?: string;
  showKicker?: boolean;
}

/** Headline link that stretches over its whole card. */
function StoryLink({ article, lang, className }: { article: Article; lang: Locale; className?: string }) {
  return (
    <Link
      href={articlePath(lang, article.slug)}
      className={cn("story-link after:absolute after:inset-0 after:content-['']", className)}
    >
      {article.title}
    </Link>
  );
}

/** Image left, headline right. Dense lists and sidebars. */
export function StoryRow({ article, lang, dict, className, showKicker = false }: StoryProps) {
  return (
    <article className={cn("group relative grid grid-cols-[6.5rem_1fr] gap-4 sm:grid-cols-[8.5rem_1fr]", className)}>
      <NewsImage src={article.image} alt="" source={article.source} className="aspect-[4/3] rounded-[3px]" />
      <div className="min-w-0">
        {showKicker ? <Kicker lang={lang} category={article.category} dict={dict} className="mb-1" /> : null}
        <h3 className="headline text-[1.0625rem] leading-snug text-ink">
          <StoryLink article={article} lang={lang} />
        </h3>
        <Meta source={article.source} className="mt-1.5">
          <TimeAgo iso={article.publishedAt} lang={lang} />
        </Meta>
      </div>
    </article>
  );
}

/** Text-only headline with optional summary. Used where pictures would crowd. */
export function StoryText({ article, lang, dict, className, showKicker = false, withSummary = false, size = "md" }: StoryProps & { withSummary?: boolean; size?: "sm" | "md" | "lg" }) {
  return (
    <article className={cn("relative", className)}>
      {showKicker ? <Kicker lang={lang} category={article.category} dict={dict} className="mb-1.5" /> : null}
      <h3
        className={cn(
          "headline leading-snug text-ink",
          size === "sm" && "text-base",
          size === "md" && "text-lg",
          size === "lg" && "text-2xl leading-tight md:text-[1.75rem]",
        )}
      >
        <StoryLink article={article} lang={lang} />
      </h3>
      {withSummary && article.summary ? (
        <p className="mt-2 line-clamp-3 font-body text-[0.98rem] leading-relaxed text-ink/80">{article.summary}</p>
      ) : null}
      <Meta source={article.source} className="mt-2">
        <TimeAgo iso={article.publishedAt} lang={lang} />
      </Meta>
    </article>
  );
}

/** Picture on top, headline below. */
export function StoryTile({
  article,
  lang,
  dict,
  className,
  showKicker = false,
  aspect = "aspect-[16/10]",
  titleClass = "text-xl",
  withSummary = false,
  tone = "light",
}: StoryProps & { aspect?: string; titleClass?: string; withSummary?: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <NewsImage src={article.image} alt="" source={article.source} className={cn(aspect, "rounded-[3px]")} imgClassName="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
      <div className="mt-3">
        {showKicker ? <Kicker lang={lang} category={article.category} dict={dict} tone={tone} className="mb-1.5" /> : null}
        <h3 className={cn("headline leading-tight", titleClass, dark ? "text-white" : "text-ink")}>
          <StoryLink article={article} lang={lang} />
        </h3>
        {withSummary && article.summary ? (
          <p className={cn("mt-2 line-clamp-2 font-body text-[0.98rem] leading-relaxed", dark ? "text-white/75" : "text-ink/75")}>{article.summary}</p>
        ) : null}
        <Meta source={article.source} tone={tone} className="mt-2">
          <TimeAgo iso={article.publishedAt} lang={lang} />
        </Meta>
      </div>
    </article>
  );
}
