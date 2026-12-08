import type { MetadataRoute } from "next";
import { articlePath, siteUrl } from "@/lib/format";
import { localePath, CATEGORIES, INTL_LOCALE, LOCALES } from "@/lib/i18n";
import { getAllArticles } from "@/lib/news";
import { absoluteImage } from "@/lib/newsroom/article";

export const revalidate = 900;

const STORIES_PER_LANGUAGE = 150;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const languages = (path: string) =>
    Object.fromEntries(
      LOCALES.map((l) => [INTL_LOCALE[l], `${base}/${l}${path}`]),
    );

  const sections: MetadataRoute.Sitemap = LOCALES.flatMap((lang) => [
    {
      url: `${base}${localePath(lang)}`,
      lastModified: now,
      changeFrequency: "always",
      priority: 1,
      alternates: { languages: languages("") },
    },
    ...CATEGORIES.map((c) => ({
      url: `${base}${localePath(lang, `/${c}`)}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.8,
      alternates: { languages: languages(`/${c}`) },
    })),
  ]);

  // The same stories, at the same slugs, in every language, so nothing needs translating here.
  const latest = (await getAllArticles()).slice(0, STORIES_PER_LANGUAGE);
  const stories = LOCALES.flatMap((lang) =>
    latest.map((a) => {
      const image = absoluteImage(a.image);
      return {
        url: `${base}${articlePath(lang, a.slug)}`,
        lastModified: new Date(a.publishedAt),
        changeFrequency: "daily" as const,
        priority: 0.6,
        images: image ? [image] : undefined,
      };
    }),
  );

  return [...sections, ...stories];
}
