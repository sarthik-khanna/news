import Link from "next/link";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import { articlePath } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NewsImage, TimeAgo } from "./client-bits";

interface NewsBentoProps {
  lang: Locale;
  articles: Article[];
  className?: string;
  /** Load the first picture eagerly (it is above the fold on section pages). */
  priority?: boolean;
}

/** Most stories one bento fills: a 2×2 lead and five single cells make a full 3×3 grid. */
export const BENTO_SIZE = 6;

/**
 * Stories on an Aceternity bento grid: the lead takes a 2×2 cell, the rest
 * fill the grid around it. Each cell is one link to the story.
 */
export function NewsBento({ lang, articles, className, priority = false }: NewsBentoProps) {
  if (!articles.length) return null;
  return (
    <BentoGrid className={cn("max-w-none md:auto-rows-[19rem]", className)}>
      {articles.slice(0, BENTO_SIZE).map((article, i) => {
        const lead = i === 0;
        return (
          <BentoGridItem
            key={article.id}
            className={cn("relative space-y-3 border-rule bg-white hover:border-ink/30", lead && "md:col-span-2 md:row-span-2")}
            header={
              <NewsImage
                src={article.image}
                alt=""
                source={article.source}
                priority={priority && lead}
                className="aspect-[16/9] w-full rounded-lg md:aspect-auto md:min-h-0 md:flex-1"
                imgClassName="transition-transform duration-500 group-hover/bento:scale-[1.03] motion-reduce:transition-none"
              />
            }
            title={
              <h3 className={cn("headline leading-snug text-ink", lead ? "line-clamp-3 text-2xl md:text-[2rem] md:leading-[1.1]" : "line-clamp-3 text-[1.0625rem]")}>
                <Link href={articlePath(lang, article.slug)} className="after:absolute after:inset-0 after:content-[''] group-hover/bento:text-crimson">
                  {article.title}
                </Link>
              </h3>
            }
            description={
              <p className="flex flex-wrap gap-x-3 text-[0.8125rem] text-slate">
                <span className="font-semibold text-ink">{article.source}</span>
                <TimeAgo iso={article.publishedAt} lang={lang} />
              </p>
            }
          />
        );
      })}
    </BentoGrid>
  );
}
