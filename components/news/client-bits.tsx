"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { formatClock, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

interface TimeAgoProps {
  iso: string;
  lang: Locale;
  className?: string;
}

/** Relative time that keeps itself current while the page is open. */
export function TimeAgo({ iso, lang, className }: TimeAgoProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning title={iso}>
      {timeAgo(iso, lang, now)}
    </time>
  );
}

/** India Standard Time clock for the top bar. */
export function LiveClock({ lang }: { lang: Locale }) {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString());
    tick();
    const timer = window.setInterval(tick, 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="tabular-nums" aria-live="off">
      {now ? `${formatClock(now, lang)} IST` : " "}
    </span>
  );
}

interface NewsImageProps {
  src: string | null;
  alt: string;
  source: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

/**
 * Publisher image with a designed fallback: when a story has no picture (or
 * the CDN refuses it) a typographic tile with the publisher name takes its place.
 */
export function NewsImage({ src, alt, source, className, imgClassName, priority = false }: NewsImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const showImage = src && failedSrc !== src;

  // An image that failed before hydration never fires onError for React; check once mounted.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0 && src) setFailedSrc(src);
  }, [src]);
  return (
    <div className={cn("relative overflow-hidden bg-mist", className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote publisher CDNs, served unoptimised by design
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className={cn("h-full w-full object-cover", imgClassName)}
        />
      ) : (
        <div className="absolute inset-0 flex items-end bg-ink p-4" aria-hidden>
          <svg className="absolute inset-0 h-full w-full opacity-[0.14]" preserveAspectRatio="none" viewBox="0 0 100 100">
            {[18, 34, 50, 66, 82].map((x, i) => (
              <path
                key={x}
                d={`M${x - 14} 100 C ${x - 6} 70, ${x + 8} 45, ${x} 0`}
                fill="none"
                stroke={i % 2 ? "#F2B705" : "#C8102E"}
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <span className="headline relative text-lg leading-none text-white/85">{source}</span>
        </div>
      )}
    </div>
  );
}
