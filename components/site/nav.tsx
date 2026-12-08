"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, Search, X } from "lucide-react";
import { CATEGORIES, LANGUAGE_NAMES, LOCALES, localePath, splitLocalePath, type Category, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface NavLabels {
  home: string;
  menu: string;
  close: string;
  search: string;
  searchPlaceholder: string;
  language: string;
  categories: Record<Category, string>;
}

/** Path for the same page in another language. Stories keep their slug, so this is the same story, translated. */
export function switchLocalePath(pathname: string, target: Locale): string {
  return localePath(target, splitLocalePath(pathname).rest);
}

/**
 * The same page as seen from either side of the proxy rewrite: the server
 * renders English pages as "/en/…" while the browser shows "/…", so compare
 * paths only after normalising them.
 */
function publicPath(pathname: string): string {
  const { lang, rest } = splitLocalePath(pathname);
  return localePath(lang, rest);
}

/** Saved so the bare home page "/" keeps opening the reader's chosen edition. */
function rememberLocale(lang: Locale) {
  document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * A link to this page in another language that also remembers the choice.
 * Not prefetched: that would translate every page whether or not anyone asks.
 */
export function LanguageLink({ code, className }: { code: Locale; className?: string }) {
  const pathname = usePathname() ?? "";
  return (
    <Link href={switchLocalePath(pathname, code)} prefetch={false} hrefLang={code} lang={code} onClick={() => rememberLocale(code)} className={className}>
      {LANGUAGE_NAMES[code].native}
    </Link>
  );
}

export function LanguageSwitcher({ lang, label, tone = "dark" }: { lang: Locale; label: string; tone?: "dark" | "light" }) {
  const pathname = usePathname() ?? localePath(lang);
  return (
    <nav aria-label={label} className="flex items-center">
      {LOCALES.map((code) => {
        const active = code === lang;
        return (
          <Link
            key={code}
            href={switchLocalePath(pathname, code)}
            prefetch={false}
            hrefLang={code}
            lang={code}
            aria-current={active ? "true" : undefined}
            onClick={() => rememberLocale(code)}
            className={cn(
              "px-2.5 py-1 text-[0.8125rem] font-semibold transition-colors",
              tone === "dark"
                ? active
                  ? "bg-mustard text-ink"
                  : "text-white/80 hover:text-white"
                : active
                  ? "bg-ink text-white"
                  : "text-ink hover:text-crimson",
            )}
          >
            {LANGUAGE_NAMES[code].native}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavBar({ lang, labels }: { lang: Locale; labels: NavLabels }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const items = [{ href: localePath(lang), label: labels.home, key: "home" }, ...CATEGORIES.map((c) => ({ href: localePath(lang, `/${c}`), label: labels.categories[c], key: c }))];

  // Modal behaviour: focus inside, Tab wraps, Escape closes, page behind is inert, focus returns on close.
  useEffect(() => {
    if (!open) return;
    const menuButton = menuButtonRef.current;
    const dialog = dialogRef.current;
    closeRef.current?.focus();

    const background = [...document.body.children].filter((el) => el !== dialog?.parentElement && el !== dialog);
    background.forEach((el) => el.setAttribute("inert", ""));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>("a[href], button:not([tabindex='-1']), input")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      background.forEach((el) => el.removeAttribute("inert"));
      menuButton?.focus();
    };
  }, [open]);

  const current = publicPath(pathname);
  const isActive = (href: string, key: string) =>
    key === "home" ? current === localePath(lang) : current === href || current.startsWith(`${href}/`);

  return (
    <div className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex max-w-[84rem] items-center gap-2 px-4 sm:px-6">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          className="-ml-2 inline-flex h-11 w-11 items-center justify-center text-ink lg:hidden"
          aria-label={labels.menu}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? "mobile-menu" : undefined}
        >
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label={labels.menu} className="scrollbar-none -mb-px flex flex-1 overflow-x-auto">
          {items.map((item) => {
            const active = isActive(item.href, item.key);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative shrink-0 whitespace-nowrap px-3 py-3.5 text-[0.95rem] font-semibold transition-colors",
                  "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:origin-left after:bg-crimson after:transition-transform after:duration-300",
                  active ? "text-crimson after:scale-x-100" : "text-ink after:scale-x-0 hover:text-crimson hover:after:scale-x-100",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link
          href={localePath(lang, "/search")}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-ink hover:text-crimson"
          aria-label={labels.search}
        >
          <Search className="h-5 w-5" />
        </Link>
      </div>

      {open
        ? createPortal(
        <div ref={dialogRef} id="mobile-menu" role="dialog" aria-modal="true" aria-label={labels.menu} className="fixed inset-0 z-50 lg:hidden">
          <button type="button" tabIndex={-1} aria-hidden className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-ink text-white shadow-2xl motion-safe:animate-[slide-in_240ms_ease-out]">
            <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
              <LanguageSwitcher lang={lang} label={labels.language} />
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="inline-flex h-10 w-10 items-center justify-center" aria-label={labels.close}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form action={localePath(lang, "/search")} className="border-b border-white/15 px-5 py-4" role="search" onSubmit={() => setOpen(false)}>
              <div className="flex items-center gap-2 border-b border-white/40 pb-2">
                <Search className="h-4 w-4 text-white/60" aria-hidden />
                <input name="q" type="search" aria-label={labels.search} placeholder={labels.searchPlaceholder} className="w-full bg-transparent text-base text-white placeholder:text-white/50 focus:outline-none" />
              </div>
            </form>
            <nav className="flex flex-col py-2">
              {items.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn("headline px-5 py-2.5 text-2xl", isActive(item.href, item.key) ? "text-mustard" : "text-white hover:text-mustard")}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>,
            document.body,
          )
        : null}
    </div>
  );
}
