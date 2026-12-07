"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiverMark } from "@/components/news/primitives";
import { localePath, DEFAULT_LOCALE, getDictionary, isLocale } from "@/lib/i18n";

export default function NotFound() {
  const segment = (usePathname() ?? "").split("/")[1] ?? "";
  const lang = isLocale(segment) ? segment : DEFAULT_LOCALE;
  const dict = getDictionary(lang);
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <RiverMark className="h-16 [&>span]:w-[5px]" />
      <h1 className="headline-tight mt-6 text-5xl">{dict.ui.notFoundTitle}</h1>
      <p className="mx-auto mt-4 max-w-md font-body text-lg text-ink/75">{dict.ui.notFoundBody}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={localePath(lang)} className="bg-ink px-5 py-3 font-semibold text-white hover:bg-crimson">
          {dict.ui.backHome}
        </Link>
        <Link href={localePath(lang, "/search")} className="border-2 border-ink px-5 py-2.5 font-semibold text-ink hover:bg-ink hover:text-white">
          {dict.ui.search}
        </Link>
      </div>
    </div>
  );
}
