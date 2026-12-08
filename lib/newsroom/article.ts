import { articlePath, siteUrl } from "@/lib/format";
import { getDictionary, type Locale } from "@/lib/i18n";
import { slugify } from "@/lib/parse";
import { scriptLanguage } from "@/lib/script";
import type { Article } from "@/lib/types";
import type { NewsroomPost } from "./schema";

/**
 * The language a post is really in. Before the dashboard asked, every post was
 * saved as English, even ones typed in Punjabi or Hindi; the script of the
 * headline tells them apart.
 */
function writtenIn(post: NewsroomPost): Locale {
  return scriptLanguage(post.title) ?? post.lang;
}

/** Present a newsroom story in the same shape as feed stories, credited to the site itself. */
export function postToArticle(post: NewsroomPost): Article {
  const slug = slugify(post.title, post.id);
  const lang = writtenIn(post);
  return {
    id: post.id,
    slug,
    lang,
    category: post.category,
    title: post.title,
    summary: post.summary,
    link: `${siteUrl()}${articlePath(lang, slug)}`,
    image: post.image,
    source: getDictionary(lang).site.name,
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
