import Link from "next/link";
import { PenLine, Search } from "lucide-react";
import { CATEGORIES, type Category, type Dictionary, type Locale } from "@/lib/i18n";
import { formatToday } from "@/lib/format";
import { getNewsroomStrings } from "@/lib/newsroom/strings";
import { RiverMark } from "@/components/news/primitives";
import { LiveClock } from "@/components/news/client-bits";
import { LanguageSwitcher, NavBar } from "./nav";

interface HeaderProps {
  lang: Locale;
  dict: Dictionary;
}

export function Wordmark({ lang, dict, tone = "light" }: HeaderProps & { tone?: "light" | "dark" }) {
  return (
    <Link href={`/${lang}`} className="group inline-flex items-center gap-3" aria-label={dict.site.name}>
      <span className="flex h-12 w-12 shrink-0 items-end justify-center bg-ink pb-2.5 sm:h-14 sm:w-14">
        <RiverMark className="h-6 sm:h-7 [&>span]:w-1" />
      </span>
      <span className="flex flex-col">
        <span className={`headline-tight text-[2rem] leading-[0.95] sm:text-[2.6rem] ${tone === "dark" ? "text-white" : "text-ink"}`}>{dict.site.name}</span>
        <span className={`mt-1 text-[0.8125rem] ${tone === "dark" ? "text-white/65" : "text-slate"}`}>{dict.site.tagline}</span>
      </span>
    </Link>
  );
}

export function Header({ lang, dict }: HeaderProps) {
  const categories = Object.fromEntries(CATEGORIES.map((c) => [c, dict.categories[c].label])) as Record<Category, string>;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-mustard focus:px-4 focus:py-2 focus:text-ink">
        {dict.ui.skipToContent}
      </a>
      <div className="bg-ink text-white">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between gap-4 px-4 py-1.5 text-[0.8125rem] sm:px-6">
          <p className="flex min-w-0 items-center gap-3 text-white/80">
            <span suppressHydrationWarning className="truncate">{formatToday(lang)}</span>
            <span aria-hidden className="hidden h-3 w-px bg-white/25 sm:block" />
            <span className="hidden sm:inline">
              <LiveClock lang={lang} />
            </span>
          </p>
          <div className="flex items-center gap-4">
            <Link href={`/${lang}/newsroom`} className="inline-flex items-center gap-1.5 font-semibold text-mustard hover:text-white">
              <PenLine className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">{getNewsroomStrings(lang).navLink}</span>
              <span className="sr-only sm:hidden">{getNewsroomStrings(lang).navLink}</span>
            </Link>
            <LanguageSwitcher lang={lang} label={dict.ui.language} />
          </div>
        </div>
      </div>
      <header className="mx-auto flex max-w-[84rem] items-center justify-between gap-6 px-4 py-5 sm:px-6 sm:py-6">
        <Wordmark lang={lang} dict={dict} />
        <form action={`/${lang}/search`} role="search" className="hidden w-full max-w-xs md:block">
          <div className="flex items-center gap-2 border-b-2 border-ink py-1.5 focus-within:border-crimson">
            <input
              name="q"
              type="search"
              aria-label={dict.ui.search}
              placeholder={dict.ui.searchPlaceholder}
              className="w-full bg-transparent font-body text-base text-ink placeholder:text-slate/80 focus:outline-none"
            />
            <button type="submit" className="text-ink hover:text-crimson" aria-label={dict.ui.search}>
              <Search className="h-[1.1rem] w-[1.1rem]" />
            </button>
          </div>
        </form>
      </header>
      <NavBar
        lang={lang}
        labels={{
          home: dict.ui.home,
          menu: dict.ui.menu,
          close: dict.ui.close,
          search: dict.ui.search,
          searchPlaceholder: dict.ui.searchPlaceholder,
          language: dict.ui.language,
          categories,
        }}
      />
    </>
  );
}
