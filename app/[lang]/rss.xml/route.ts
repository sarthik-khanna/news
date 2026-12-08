import { articlePath, siteUrl } from "@/lib/format";
import { localePath, getDictionary, INTL_LOCALE, isLocale, LOCALES } from "@/lib/i18n";
import { getAllArticles } from "@/lib/news";
import { localizeStories } from "@/lib/translate/articles";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] ?? c);
}

/** Our own feed per edition, so readers can follow the aggregated front page. */
export async function GET(_request: Request, { params }: RouteContext<"/[lang]/rss.xml">) {
  const { lang } = await params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  const dict = getDictionary(lang);
  const base = siteUrl();
  const items = await localizeStories((await getAllArticles()).slice(0, 50), lang);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeXml(dict.site.name)}</title>
<link>${base}${localePath(lang)}</link>
<description>${escapeXml(dict.site.description)}</description>
<language>${INTL_LOCALE[lang]}</language>
<atom:link href="${base}/${lang}/rss.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (a) => `<item>
<title>${escapeXml(a.title)}</title>
<link>${base}${articlePath(lang, a.slug)}</link>
<guid isPermaLink="false">${a.id}</guid>
<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
<category>${escapeXml(dict.categories[a.category].label)}</category>
<source url="${escapeXml(a.link)}">${escapeXml(a.source)}</source>
${a.summary ? `<description>${escapeXml(a.summary.slice(0, 300))}</description>` : ""}
</item>`,
  )
  .join("\n")}
</channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
