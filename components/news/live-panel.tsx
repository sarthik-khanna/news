"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveFeed, type LiteArticle } from "@/components/site/live-feed";
import type { Locale } from "@/lib/i18n";
import { articlePath, formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RiverMark } from "./primitives";

interface LivePanelProps {
  lang: Locale;
  initial: LiteArticle[];
  labels: { title: string; live: string; refresh: string };
  /** Stories already shown beside the panel (lead, top strip). */
  excludeIds?: string[];
}

/** Timeline of the newest headlines; new arrivals flash mustard once. */
export function LivePanel({ lang, initial, labels, excludeIds = [] }: LivePanelProps) {
  const items = useLiveFeed(lang, initial)
    .filter((i) => !excludeIds.includes(i.id))
    .slice(0, 9);
  const known = useRef(new Set(initial.map((i) => i.id)));
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    const arrivals = items.filter((i) => !known.current.has(i.id)).map((i) => i.id);
    if (!arrivals.length) return;
    arrivals.forEach((id) => known.current.add(id));
    setFresh(new Set(arrivals));
  }, [items]);

  return (
    <section aria-labelledby="live-title" id="live" className="flex h-full flex-col border-t-4 border-crimson bg-paper">
      <div className="flex items-center justify-between gap-3 border-b border-rule py-3">
        <h2 id="live-title" className="headline-tight flex items-center gap-2.5 text-2xl leading-none">
          <span className="inline-flex items-center gap-1.5 bg-crimson px-2 py-1 text-[0.8125rem] font-semibold text-white">
            <RiverMark live className="h-3 [&>span]:bg-white" />
            {labels.live}
          </span>
          {labels.title}
        </h2>
        <p className="text-xs text-slate">{labels.refresh}</p>
      </div>
      <ol className="relative flex-1 py-2" aria-live="polite" aria-relevant="additions">
        <span aria-hidden className="absolute bottom-4 left-[3.65rem] top-4 w-px bg-rule" />
        {items.map((item) => (
          <li key={item.id} className={cn("relative grid grid-cols-[3.2rem_1fr] gap-4 py-2.5", fresh.has(item.id) && "fresh")}>
            <time dateTime={item.publishedAt} className="pt-0.5 text-right text-[0.8125rem] font-semibold tabular-nums text-river" suppressHydrationWarning>
              {formatClock(item.publishedAt, lang)}
            </time>
            <div className="relative pl-1">
              <span aria-hidden className="absolute -left-[0.6rem] top-[0.45rem] h-2 w-2 rounded-full border-2 border-paper bg-crimson ring-1 ring-crimson/40" />
              <Link href={articlePath(lang, item.slug)} className="story-link headline text-[1.02rem] leading-snug text-ink hover:text-crimson">
                {item.title}
              </Link>
              <p className="mt-0.5 text-xs text-slate">{item.source}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
