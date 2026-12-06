import Link from "next/link";
import { CATEGORIES, LANGUAGE_NAMES, LOCALES, type Dictionary, type Locale } from "@/lib/i18n";
import { publishersFor } from "@/lib/feeds";
import { Wordmark } from "./header";
import { getNewsroomStrings } from "@/lib/newsroom/strings";

export function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 bg-ink text-white">
      <div aria-hidden className="flex h-1.5">
        {["bg-crimson", "bg-mustard", "bg-river", "bg-mustard", "bg-crimson"].map((c, i) => (
          <span key={i} className={`flex-1 ${c}`} />
        ))}
      </div>
      <div className="mx-auto grid max-w-[84rem] gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Wordmark lang={lang} dict={dict} tone="dark" />
          <h2 className="sr-only">{dict.ui.aboutTitle}</h2>
          <p className="mt-6 max-w-md font-body text-[1.02rem] leading-relaxed text-white/75">{dict.ui.about}</p>
        </div>
        <nav aria-labelledby="footer-sections">
          <h2 id="footer-sections" className="headline text-lg text-mustard">{dict.ui.sections}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 md:grid-cols-1">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={`/${lang}/${c}`} className="story-link text-white/85 hover:text-white">
                  {dict.categories[c].label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-languages">
          <h2 id="footer-languages" className="headline text-lg text-mustard">{dict.ui.languages}</h2>
          <ul className="mt-4 space-y-2.5">
            {LOCALES.map((code) => (
              <li key={code}>
                <Link href={`/${code}`} hrefLang={code} lang={code} className="story-link text-white/85 hover:text-white">
                  {LANGUAGE_NAMES[code].native}
                </Link>
              </li>
            ))}
            <li>
              <Link href={`/${lang}/search`} className="story-link text-white/85 hover:text-white">
                {dict.ui.search}
              </Link>
            </li>
            <li>
              <Link href={`/${lang}/newsroom`} className="story-link text-white/85 hover:text-white">
                {getNewsroomStrings(lang).navLink}
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="headline text-lg text-mustard">{dict.ui.sourcesTitle}</h2>
          <p className="mt-4 text-sm text-white/65">{dict.ui.sourcesNote}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {publishersFor(lang).map((name) => (
              <li key={name} className="border border-white/20 px-2.5 py-1 text-[0.8125rem] text-white/85">
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-3 px-4 py-5 text-[0.8125rem] text-white/55 sm:px-6">
          <p>
            © {year} {dict.site.name}. {dict.ui.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
