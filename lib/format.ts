import { INTL_LOCALE, localePath, type Locale } from "./i18n";

export const TIME_ZONE = "Asia/Kolkata";

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

/** "5 minutes ago" / "5 मिनट पहले" / "5 ਮਿੰਟ ਪਹਿਲਾਂ". */
export function timeAgo(iso: string, lang: Locale, now = Date.now()): string {
  const diff = Date.parse(iso) - now;
  const rtf = new Intl.RelativeTimeFormat(INTL_LOCALE[lang], { numeric: "auto", style: "short" });
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms || unit === "minute") {
      const value = Math.round(diff / ms);
      if (unit === "day" && Math.abs(value) > 6) return formatDate(iso, lang);
      return rtf.format(value === 0 && unit === "minute" ? 0 : value, unit);
    }
  }
  return rtf.format(0, "minute");
}

export function formatDate(iso: string, lang: Locale, withTime = false): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function formatClock(iso: string, lang: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatToday(lang: Locale, date = new Date()): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

let warnedAboutSiteUrl = false;

/**
 * Public origin for canonical URLs, sitemap, RSS and JSON-LD. Uses
 * NEXT_PUBLIC_SITE_URL, then Vercel's production host, then localhost
 * (with a one-time warning in production builds).
 */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const candidate = process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "");
  try {
    if (candidate) return new URL(candidate).origin;
  } catch {
    // fall through to the local default below
  }
  if (process.env.NODE_ENV === "production" && !warnedAboutSiteUrl) {
    warnedAboutSiteUrl = true;
    console.warn("[site] NEXT_PUBLIC_SITE_URL is missing or invalid; canonical URLs will point at http://localhost:3000");
  }
  return "http://localhost:3000";
}

/** Story URL path; the slug is percent-encoded so Devanagari/Gurmukhi URLs are valid in XML and sitemaps. */
export function articlePath(lang: Locale, slug: string): string {
  return localePath(lang, `/news/${encodeURIComponent(slug)}`);
}
