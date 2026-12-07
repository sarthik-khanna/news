import Link from "next/link";
import type { Category, Dictionary, Locale } from "@/lib/i18n";
import { localePath } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface RiverMarkProps {
  className?: string;
  /** Animate the five bars like a broadcast level meter (used for "Live"). */
  live?: boolean;
}

/** The five rivers of Punjab as five bars: logo, section marker and live meter. */
export function RiverMark({ className, live = false }: RiverMarkProps) {
  const heights = [55, 80, 100, 80, 55];
  return (
    <span aria-hidden className={cn("inline-flex items-end gap-[2px]", live && "river-meter", className)}>
      {heights.map((h, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full", i % 2 === 0 ? "bg-crimson" : "bg-mustard")}
          style={{ height: `${h}%` }}
        />
      ))}
    </span>
  );
}

interface KickerProps {
  lang: Locale;
  category: Category;
  dict: Dictionary;
  tone?: "light" | "dark";
  className?: string;
}

/** Section label above a headline, linking to the section. */
export function Kicker({ lang, category, dict, tone = "light", className }: KickerProps) {
  return (
    <Link
      href={localePath(lang, `/${category}`)}
      className={cn(
        "relative z-10 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold tracking-wide",
        tone === "light" ? "text-crimson hover:text-crimson-deep" : "text-mustard hover:text-white",
        className,
      )}
    >
      <span aria-hidden className={cn("h-3 w-[3px] rounded-full", tone === "light" ? "bg-crimson" : "bg-mustard")} />
      {dict.categories[category].label}
    </Link>
  );
}

interface SectionHeadProps {
  title: string;
  href?: string;
  linkLabel?: string;
  note?: string;
  tone?: "light" | "dark";
  id?: string;
}

/** Section title: river mark, display title, optional "all stories" link on the right. */
export function SectionHead({ title, href, linkLabel, note, tone = "light", id }: SectionHeadProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-2 pb-3", dark ? "border-white/25" : "border-ink")}>
      <div>
        <div className="flex items-center gap-3">
          <RiverMark className="h-6 md:h-7" />
          <h2 id={id} className={cn("headline-tight pt-1 text-3xl leading-none md:text-[2.5rem]", dark ? "text-white" : "text-ink")}>
            {href ? (
              <Link href={href} className={dark ? "hover:text-mustard" : "hover:text-crimson"}>
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
        </div>
        {note ? <p className={cn("mt-2 text-sm", dark ? "text-white/70" : "text-slate")}>{note}</p> : null}
      </div>
      {href && linkLabel ? (
        <Link
          href={href}
          className={cn(
            "story-link pb-0.5 text-sm font-semibold",
            dark ? "text-mustard" : "text-crimson",
          )}
        >
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

interface MetaProps {
  source: string;
  children?: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
}

/** Source + time line under a headline. */
export function Meta({ source, children, tone = "light", className }: MetaProps) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem]", tone === "dark" ? "text-white/70" : "text-slate", className)}>
      <span className={cn("font-semibold", tone === "dark" ? "text-white" : "text-ink")}>{source}</span>
      {children}
    </p>
  );
}
