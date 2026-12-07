import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryMetadata, CategoryView } from "@/components/news/category-view";
import { isLocale } from "@/lib/i18n";

// The News section front. It lives here rather than in [category] because
// story pages are served from /[lang]/news/[slug].
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/news">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return categoryMetadata({ lang, category: "news" });
}

export default async function NewsSectionPage({ params }: PageProps<"/[lang]/news">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <CategoryView lang={lang} category="news" />;
}
