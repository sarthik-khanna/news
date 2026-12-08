import { articlePath } from "@/lib/format";
import { INTL_LOCALE, LOCALES, type Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";
import { cleanLine } from "./schema";

/** Search engines cut descriptions at about this length. */
const DESCRIPTION_MAX = 180;

/** Longest custom text the admin can save (the form shows the count). */
export const META_LIMITS = { title: 120, description: 300 } as const;

/** What a story page puts in its <head>, in the language it is shown in. */
export interface StoryMeta {
  lang: Locale;
  title: string;
  description: string;
  /** Site-relative path of this edition's page. */
  path: string;
  /** Open Graph locale, e.g. "pa_IN". */
  locale: string;
  /** hreflang → path of the same story in every edition, plus x-default (English). */
  alternates: Record<string, string>;
  /** True when the admin wrote the title or description for this edition. */
  custom: boolean;
}

/** The admin's own title and description for one edition; null keeps the automatic one. */
export interface MetaOverride {
  title: string | null;
  description: string | null;
}

export type MetaOverrides = Partial<Record<Locale, MetaOverride>>;

export function metaDescription(article: Pick<Article, "summary" | "title">): string {
  const text = article.summary || article.title;
  return text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 3).trimEnd()}…` : text;
}

export const ogLocale = (lang: Locale): string => INTL_LOCALE[lang].replace("-", "_");

/** Meta for `article` as shown in its `lang` (pass the already-translated article), with the admin's text where given. */
export function storyMeta(article: Article, override?: MetaOverride): StoryMeta {
  const editions = Object.fromEntries(LOCALES.map((l) => [INTL_LOCALE[l], articlePath(l, article.slug)]));
  return {
    lang: article.lang,
    title: override?.title || article.title,
    description: override?.description || metaDescription(article),
    path: articlePath(article.lang, article.slug),
    locale: ogLocale(article.lang),
    alternates: { ...editions, "x-default": articlePath("en", article.slug) },
    custom: Boolean(override?.title || override?.description),
  };
}

/** Form field names: "title_en", "description_pa", … */
export type MetaField = `${"title" | "description"}_${Locale}`;
export const metaField = (kind: "title" | "description", lang: Locale): MetaField => `${kind}_${lang}`;

export type MetaFormResult =
  | { ok: true; overrides: Record<Locale, MetaOverride> }
  | { ok: false; fields: Partial<Record<MetaField, true>> };

/** One line of text, empty meaning automatic, within `max` characters. */
function readLine(value: unknown, max: number): string | null | "invalid" {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return "invalid";
  const line = cleanLine(value);
  if (!line) return null;
  return line.length > max ? "invalid" : line;
}

/** Check the meta form: every edition's title and description, each optional. */
export function parseMetaForm(raw: Record<string, unknown>): MetaFormResult {
  const fields: Partial<Record<MetaField, true>> = {};
  const overrides = {} as Record<Locale, MetaOverride>;
  for (const lang of LOCALES) {
    const title = readLine(raw[metaField("title", lang)], META_LIMITS.title);
    const description = readLine(raw[metaField("description", lang)], META_LIMITS.description);
    if (title === "invalid") fields[metaField("title", lang)] = true;
    if (description === "invalid") fields[metaField("description", lang)] = true;
    overrides[lang] = { title: title === "invalid" ? null : title, description: description === "invalid" ? null : description };
  }
  return Object.keys(fields).length ? { ok: false, fields } : { ok: true, overrides };
}
