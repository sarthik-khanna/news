import { articlePath, siteUrl } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { slugify } from "@/lib/parse";
import type { Article } from "@/lib/types";
import type { NewsroomPost } from "./schema";

/** Present a newsroom story in the same shape as feed stories, credited to the site itself. */
export function postToArticle(post: NewsroomPost): Article {
  const slug = slugify(post.title, post.id);
  return {
    id: post.id,
    slug,
    lang: post.lang,
    category: post.category,
    title: post.title,
    summary: post.summary,
    link: `${siteUrl()}${articlePath(post.lang, slug)}`,
    image: post.image,
    source: getDictionary(post.lang).site.name,
    author: post.author,
    publishedAt: post.publishedAt,
    origin: "newsroom",
    body: post.body,
  };
}

/** Make a site-relative photo path (an upload) absolute for feeds, JSON-LD and social cards. */
export function absoluteImage(image: string | null): string | null {
  if (!image) return null;
  return image.startsWith("/") ? `${siteUrl()}${image}` : image;
}
