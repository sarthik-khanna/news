import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, localePath, splitLocalePath, type Locale } from "@/lib/i18n";

/** Pick hi/pa/en from a saved choice, then the browser's Accept-Language. */
function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get("NEXT_LOCALE")?.value;
  if (saved && isLocale(saved)) return saved;

  const header = request.headers.get("accept-language") ?? "";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.split(";").map((s) => s.trim());
      const qParam = params.find((p) => p.startsWith("q="));
      const q = qParam ? Number(qParam.slice(2)) : 1;
      return { lang: tag.toLowerCase().slice(0, 2), q: Number.isFinite(q) ? q : 0 };
    })
    .filter((r) => r.q > 0)
    .sort((a, b) => b.q - a.q);
  return (ranked.find((r) => isLocale(r.lang))?.lang as Locale | undefined) ?? DEFAULT_LOCALE;
}

/**
 * English is served without a language prefix: "/" and "/sports" are rewritten
 * to the /en routes (the address bar keeps the short URL), and old /en/… links
 * redirect to the short form. Hindi and Punjabi keep /hi and /pa.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  const { rest } = splitLocalePath(pathname);

  if (first === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = localePath(DEFAULT_LOCALE, rest);
    return NextResponse.redirect(url, 308);
  }
  if (isLocale(first)) return NextResponse.next();

  // The bare home page still sends Hindi and Punjabi readers to their edition.
  if (pathname === "/") {
    const preferred = preferredLocale(request);
    if (preferred !== DEFAULT_LOCALE) {
      const url = request.nextUrl.clone();
      url.pathname = localePath(preferred);
      return NextResponse.redirect(url);
    }
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${rest}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, the admin area, uploaded photos, Next internals, metadata
  // files and anything with a file extension.
  matcher: ["/((?!api(?:/|$)|admin(?:/|$)|media(?:/|$)|_next/static|_next/image|.*\\..*).*)"],
};
