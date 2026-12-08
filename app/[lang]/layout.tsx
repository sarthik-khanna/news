import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Ticker } from "@/components/site/ticker";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/format";
import { localePath, getDictionary, INTL_LOCALE, isLocale, LOCALES } from "@/lib/i18n";
import { getBreaking } from "@/lib/news";
import { localizeHeadlines } from "@/lib/translate/articles";

export const revalidate = 300;
// No `dynamicParams = false` here: child segments inherit it, and it would turn
// every story page (/news/[slug], never known at build time) into a 404.
// Unknown languages are still refused: the proxy only lets en/hi/pa through,
// and this layout calls notFound() for anything else.

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#161B33",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${dict.site.name} — ${dict.site.tagline}`, template: `%s | ${dict.site.name}` },
    description: dict.site.description,
    applicationName: dict.site.name,
    alternates: {
      canonical: localePath(lang),
      languages: Object.fromEntries(LOCALES.map((l) => [INTL_LOCALE[l], localePath(l)])),
      types: { "application/rss+xml": `/${lang}/rss.xml` },
    },
    openGraph: {
      type: "website",
      siteName: dict.site.name,
      locale: INTL_LOCALE[lang].replace("-", "_"),
      title: dict.site.name,
      description: dict.site.description,
    },
    twitter: { card: "summary_large_image", title: dict.site.name, description: dict.site.description },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    formatDetection: { telephone: false },
  };
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const breaking = await localizeHeadlines(await getBreaking(12), lang);
  const tickerItems = breaking.map(({ id, slug, title, source, publishedAt, category }) => ({ id, slug, title, source, publishedAt, category }));

  return (
    <html lang={lang} className={`${fontVariables(lang)} antialiased`}>
      <body className="min-h-dvh bg-paper text-ink">
        <Header lang={lang} dict={dict} />
        <Ticker lang={lang} label={dict.ui.breaking} pauseLabel={dict.ui.pauseTicker} playLabel={dict.ui.playTicker} initial={tickerItems} />
        <main id="main" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
        <Footer lang={lang} dict={dict} />
      </body>
    </html>
  );
}
