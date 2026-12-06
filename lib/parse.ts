import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import type { Category, Locale } from "./i18n";
import type { Article } from "./types";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  rupee: "₹",
};

/** Characters that are illegal in XML 1.0 or useless in text (C0 controls except tab/newline, BOM-likes, lone surrogates). */
const ILLEGAL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

export function decodeEntities(input: string): string {
  return input
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === "#") {
        const num = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(num) && num > 0 && num < 0x110000 ? String.fromCodePoint(num) : match;
      }
      return NAMED_ENTITIES[code.toLowerCase()] ?? match;
    })
    .replace(ILLEGAL_CHARS, "");
}

/** Turn an HTML fragment (possibly entity-escaped) into readable plain text. */
export function htmlToText(input: string): string {
  const decoded = decodeEntities(input);
  const withoutTags = decoded
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(withoutTags)
    .split("\n")
    .map((line) => line.replace(/[\s ]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

const SUMMARY_MAX = 700;

/**
 * Keep summaries short: some feeds ship most of the article in <description>.
 * Cut at the last sentence end (., ।, ?, !) before the limit.
 */
export function clipSummary(text: string, max = SUMMARY_MAX): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const lastStop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("।"), head.lastIndexOf("? "), head.lastIndexOf("! "), head.lastIndexOf("\n"));
  return lastStop > max * 0.4 ? head.slice(0, lastStop + 1).trim() : `${head.slice(0, head.lastIndexOf(" ")).trim()}…`;
}

export function articleId(link: string): string {
  return createHash("sha1").update(link).digest("hex").slice(0, 10);
}

/** Readable URL slug from a title (keeps Devanagari/Gurmukhi letters). */
export function slugify(title: string, id: string): string {
  const words = title
    .toLowerCase()
    .normalize("NFC")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 8);
  return words.length ? `${words.join("-")}-${id}` : id;
}

export function idFromSlug(slug: string): string | null {
  const decoded = safeDecode(slug);
  const id = decoded.split("-").pop() ?? "";
  return /^[0-9a-f]{10}$/.test(id) ? id : null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Whole words that, as a URL section segment (or a hyphen-separated part of one), mark a story's section. */
const CATEGORY_HINTS: [Category, Set<string>][] = [
  ["sports", new Set(["sport", "sports", "cricket", "ipl", "football", "hockey", "kabaddi", "tennis", "khel"])],
  ["entertainment", new Set(["entertainment", "bollywood", "pollywood", "cinema", "movies", "movie", "music", "ott", "celebrities", "television", "tv", "web-series"])],
  ["technology", new Set(["tech", "technology", "gadgets", "gadget", "science", "mobile", "smartphones"])],
  ["business", new Set(["business", "economy", "markets", "market", "money", "finance", "auto", "stocks", "budget"])],
  ["world", new Set(["world", "world-news", "international", "global", "abroad", "videsh"])],
  ["politics", new Set(["politics", "political", "elections", "election", "vidhan-sabha", "lok-sabha"])],
  ["punjab", new Set(["punjab", "chandigarh", "amritsar", "ludhiana", "jalandhar", "patiala", "mohali", "bathinda"])],
];

/**
 * Guess a section for stories from mixed "top stories" feeds. Only the
 * section segments of the URL are checked — never the title slug at the
 * end — and only whole words, so "transport" is not "sport".
 */
export function inferCategory(link: string): Category {
  let path: string;
  try {
    path = new URL(link).pathname.toLowerCase();
  } catch {
    path = link.toLowerCase();
  }
  const segments = path.split("/").filter(Boolean).slice(0, -1);
  const words = new Set(segments.flatMap((s) => [s, ...s.split(/[-_.]/)]));
  return CATEGORY_HINTS.find(([, hints]) => [...words].some((w) => hints.has(w)))?.[0] ?? "india";
}

type XmlValue = string | number | boolean | XmlNode | XmlValue[] | undefined | null;
interface XmlNode {
  [key: string]: XmlValue;
}

function text(value: XmlValue): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return text(value[0]);
  return text(value["#text"]);
}

function attr(value: XmlValue, name: string): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  return text(value[`@_${name}`]);
}

function asArray(value: XmlValue): XmlValue[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i;

/** Normalise image URLs: force https and ask BBC's CDN for a larger rendition. */
export function upgradeImageUrl(url: string): string {
  let out = url.trim();
  if (out.startsWith("//")) out = `https:${out}`;
  if (out.startsWith("http://")) out = `https://${out.slice(7)}`;
  return out.replace(/\/ace\/(ws|standard)\/\d+\//, "/ace/$1/800/");
}

function extractImage(item: XmlNode, html: string): string | null {
  const candidates: { url: string; width: number }[] = [];
  for (const media of asArray(item["media:content"])) {
    const url = attr(media, "url");
    const medium = attr(media, "medium");
    const type = attr(media, "type");
    if (!url) continue;
    if (medium && medium !== "image") continue;
    if (type && !type.startsWith("image")) continue;
    candidates.push({ url, width: Number(attr(media, "width")) || 0 });
  }
  candidates.sort((a, b) => b.width - a.width);
  const fromThumb = asArray(item["media:thumbnail"]).map((t) => attr(t, "url")).find(Boolean);
  const fromEnclosure = asArray(item.enclosure)
    .filter((e) => attr(e, "type").startsWith("image") || IMAGE_EXT.test(attr(e, "url")))
    .map((e) => attr(e, "url"))
    .find(Boolean);
  const imageNode = item.image;
  const fromImageTag = typeof imageNode === "object" && imageNode && !Array.isArray(imageNode) ? text(imageNode.url) : text(imageNode);
  const fromHtml = decodeEntities(html).match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];

  const url = candidates[0]?.url || fromThumb || fromEnclosure || fromImageTag || fromHtml;
  return url && /^(https?:)?\/\//.test(url) ? upgradeImageUrl(url) : null;
}

function cleanAuthor(raw: string): string | null {
  const name = htmlToText(raw).replace(/^by\s+/i, "").trim();
  if (!name || name.length > 60 || name.includes("@")) return null;
  return name;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
});

export interface ParseOptions {
  lang: Locale;
  /** Section the feed belongs to; `null` means infer it from each URL. */
  category: Category | null;
  source: string;
  limit?: number;
}

export function parseFeed(xml: string, options: ParseOptions): Article[] {
  const doc = parser.parse(xml) as XmlNode;
  const rss = doc.rss as XmlNode | undefined;
  const channel = (rss?.channel ?? (doc["rdf:RDF"] as XmlNode | undefined)) as XmlNode | undefined;
  const items = asArray(channel?.item ?? (doc.feed as XmlNode | undefined)?.entry) as XmlNode[];

  const out: Article[] = [];
  for (const item of items.slice(0, options.limit ?? 40)) {
    const link = (text(item.link) || attr(asArray(item.link)[0], "href") || text(item.guid)).trim();
    let title = htmlToText(text(item.title)).replace(/\n/g, " ");
    if (!link || !title || !/^https?:\/\//.test(link)) continue;

    const sourceName = text(item.source).trim();
    const source = options.source === "Google News" && sourceName ? sourceName : options.source;
    if (sourceName && title.endsWith(` - ${sourceName}`)) {
      title = title.slice(0, -(sourceName.length + 3)).trim();
    }

    const html = text(item["content:encoded"]) || text(item.description) || text(item.summary);
    let summary = htmlToText(text(item.description) || text(item.summary) || text(item["content:encoded"]));
    if (summary.startsWith(title) || summary.length < 20) summary = "";
    summary = clipSummary(summary);

    const published = Date.parse(text(item.pubDate) || text(item["dc:date"]) || text(item.published) || text(item.updated));
    // Undated items would otherwise look "newest" on every refresh.
    if (!Number.isFinite(published)) continue;
    const id = articleId(link);
    out.push({
      id,
      slug: slugify(title, id),
      lang: options.lang,
      category: options.category ?? inferCategory(link),
      title,
      summary,
      link,
      image: extractImage(item, html),
      source,
      author: cleanAuthor(text(item["dc:creator"]) || text(item.author)),
      publishedAt: new Date(published).toISOString(),
    });
  }
  return out;
}

function titleKey(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 60);
}

/** Merge lists, dropping repeats by id or near-identical title; newest first. */
export function mergeArticles(lists: Article[][], cap = 80): Article[] {
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: Article[] = [];
  for (const article of lists.flat()) {
    const key = titleKey(article.title);
    if (seenIds.has(article.id) || seenTitles.has(key)) continue;
    seenIds.add(article.id);
    seenTitles.add(key);
    merged.push(article);
  }
  return merged
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, cap);
}
