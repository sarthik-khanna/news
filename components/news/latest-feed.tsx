"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CATEGORIES, type Category, type Locale } from "@/lib/i18n";
import { articlePath, formatClock } from "@/lib/format";
import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NewsImage, TimeAgo } from "./client-bits";

export type FeedItem = Pick<Article, "id" | "slug" | "title" | "source" | "publishedAt" | "category" | "image">;

interface LatestFeedProps {
  lang: Locale;
  items: FeedItem[];
  /** Filter chips by section (front page) or by publisher (section pages). */
  filterBy?: "category" | "source";
  labels: { all: string; showMore: string; categories: Record<Category, string>; filterLabel: string; empty: string };
}

const PAGE = 10;

/** Chronological wire with an in-place filter and progressive "show more". */
export function LatestFeed({ lang, items, labels, filterBy = "category" }: LatestFeedProps) {
  const [filter, setFilter] = useState<string>("all");
  const [visible, setVisible] = useState(PAGE);
  const listRef = useRef<HTMLOListElement>(null);

  const options = useMemo(() => {
    if (filterBy === "category") {
      const present = new Set(items.map((i) => i.category));
      return CATEGORIES.filter((c) => present.has(c)).map((c) => ({ value: c as string, label: labels.categories[c] }));
    }
    const counts = new Map<string, number>();
    items.forEach((i) => counts.set(i.source, (counts.get(i.source) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => ({ value: name, label: name }));
  }, [items, filterBy, labels.categories]);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((i) => (filterBy === "category" ? i.category : i.source) === filter)),
    [items, filter, filterBy],
  );
  const shown = filtered.slice(0, visible);

  const choose = (value: string) => {
    setFilter(value);
    setVisible(PAGE);
  };

  return (
    <div>
      {options.length > 1 ? (
        <div role="group" aria-label={labels.filterLabel} className="scrollbar-none -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ value: "all", label: labels.all }, ...options].map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => choose(option.value)}
                className={cn(
                  "shrink-0 border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                  active ? "border-ink bg-ink text-white" : "border-rule text-ink hover:border-ink",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {shown.length ? (
        <ol ref={listRef} className="divide-y divide-rule border-y border-rule">
          {shown.map((item) => (
            <li key={item.id} className="group relative grid grid-cols-[3.5rem_1fr] gap-4 py-4 sm:grid-cols-[4.5rem_1fr_9rem]">
              <time dateTime={item.publishedAt} className="pt-1 text-sm font-semibold tabular-nums text-crimson" suppressHydrationWarning>
                {formatClock(item.publishedAt, lang)}
              </time>
              <div className="min-w-0">
                {filterBy === "category" ? <p className="text-[0.8125rem] font-semibold text-slate">{labels.categories[item.category]}</p> : null}
                <h3 className="headline mt-0.5 text-lg leading-snug sm:text-xl">
                  <Link href={articlePath(lang, item.slug)} className="story-link after:absolute after:inset-0 after:content-[''] group-hover:text-crimson">
                    {item.title}
                  </Link>
                </h3>
                <p className="mt-1 text-[0.8125rem] text-slate">
                  <span className="font-semibold text-ink">{item.source}</span>
                  <TimeAgo iso={item.publishedAt} lang={lang} className="ml-3" />
                </p>
              </div>
              <NewsImage src={item.image} alt="" source={item.source} className="hidden aspect-[3/2] rounded-[3px] sm:block" />
            </li>
          ))}
        </ol>
      ) : (
        <p className="border-y border-rule py-10 text-center text-slate">{labels.empty}</p>
      )}

      {visible < filtered.length ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => {
              const firstNew = visible;
              setVisible(visible + PAGE);
              // Move focus to the first newly shown story so keyboard users keep their place.
              requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLAnchorElement>("li h3 a")[firstNew]?.focus());
            }}
            className="border-2 border-ink px-6 py-2.5 font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            {labels.showMore}
          </button>
        </div>
      ) : null}
    </div>
  );
}
