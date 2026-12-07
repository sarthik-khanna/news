import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryMetadata, CategoryView } from "@/components/news/category-view";
import { CATEGORIES, isCategory, isLocale } from "@/lib/i18n";

export const revalidate = 300;
export const dynamicParams = false;

// "news" has its own folder (app/[lang]/news) because story pages live under it.
export function generateStaticParams() {
  return CATEGORIES.filter((category) => category !== "news").map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { lang, category } = await params;
  if (!isLocale(lang) || !isCategory(category)) return {};
  return categoryMetadata({ lang, category });
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  const { lang, category } = await params;
  if (!isLocale(lang) || !isCategory(category) || category === "news") notFound();
  return <CategoryView lang={lang} category={category} />;
}
