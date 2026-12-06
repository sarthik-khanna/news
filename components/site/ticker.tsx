"use client";

import Link from "next/link";
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { Marquee } from "@/components/ui/marquee";
import { RiverMark } from "@/components/news/primitives";
import type { Locale } from "@/lib/i18n";
import { articlePath, formatClock } from "@/lib/format";
import { useLiveFeed, type LiteArticle } from "./live-feed";

interface TickerProps {
  lang: Locale;
  label: string;
  pauseLabel: string;
  playLabel: string;
  initial: LiteArticle[];
}

/** Breaking-news chyron under the navigation, styled after a TV lower third. */
export function Ticker({ lang, label, initial, pauseLabel, playLabel }: TickerProps) {
  const items = useLiveFeed(lang, initial).slice(0, 12);
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;

  return (
    <div className="border-b border-crimson-deep bg-crimson text-white">
      <div className="mx-auto flex max-w-[84rem] items-stretch">
        <div className="relative z-10 flex shrink-0 items-center gap-2 bg-mustard px-3 text-ink sm:px-5 [clip-path:polygon(0_0,100%_0,calc(100%-10px)_100%,0_100%)] sm:pr-7">
          <RiverMark live className="h-4" />
          <span className="headline-tight text-base leading-none sm:text-lg">{label}</span>
        </div>
        <Marquee
          pauseOnHover
          paused={paused}
          draggable
          duration={Math.max(40, items.length * 9)}
          gap="2.5rem"
          fadeAmount={4}
          label={label}
          className="min-w-0 flex-1 py-2.5"
        >
          {items.map((item) => (
            <Link
              key={item.id}
              href={articlePath(lang, item.slug)}
              className="group/item flex items-center gap-3 whitespace-nowrap text-[0.95rem] font-medium"
            >
              <span className="tabular-nums text-white/70" suppressHydrationWarning>
                {formatClock(item.publishedAt, lang)}
              </span>
              <span className="group-hover/item:underline">{item.title}</span>
            </Link>
          ))}
        </Marquee>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? playLabel : pauseLabel}
          className="flex w-10 shrink-0 items-center justify-center border-l border-white/20 hover:bg-crimson-deep motion-reduce:hidden"
        >
          {paused ? <Play className="h-3.5 w-3.5 fill-current" aria-hidden /> : <Pause className="h-3.5 w-3.5 fill-current" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
