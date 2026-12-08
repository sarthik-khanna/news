import { db, isDatabaseConfigured } from "@/lib/db";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n";
import type { MetaOverride, MetaOverrides } from "./meta";
import { POSTS_TAG } from "./store";

/**
 * The admin's own search and share text per edition (the `post_meta` table in
 * db/schema.sql). Cached with the story list, so saving shows at once.
 */

interface MetaRow {
  lang: string;
  title: string | null;
  description: string | null;
}

/** Custom text for one story. Throws if the database can't be read. */
export async function readMetaOverrides(postId: string): Promise<MetaOverrides> {
  const rows = (await db().query("SELECT lang, title, description FROM post_meta WHERE post_id = $1", [postId], {
    fetchOptions: { next: { tags: [POSTS_TAG] } },
  })) as MetaRow[];
  const out: MetaOverrides = {};
  for (const row of rows) if (isLocale(row.lang)) out[row.lang] = { title: row.title, description: row.description };
  return out;
}

/**
 * For reader pages: custom text, or none when there is no database or it can't
 * be read (say `pnpm db:setup` hasn't added the table yet). The page then uses
 * the automatic text instead of failing.
 */
export async function metaOverridesFor(postId: string): Promise<MetaOverrides> {
  if (!isDatabaseConfigured()) return {};
  try {
    return await readMetaOverrides(postId);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[newsroom] custom meta unavailable for ${postId}, using automatic text: ${reason}`);
    return {};
  }
}

/**
 * Save every edition's custom text in one statement, so a save never half
 * applies: editions with text are written, editions left empty go back to automatic.
 */
export async function saveMetaOverrides(postId: string, overrides: Record<Locale, MetaOverride>): Promise<void> {
  await db().query(
    `WITH input AS (
       SELECT * FROM unnest($2::text[], $3::text[], $4::text[]) AS t(lang, title, description)
     ), cleared AS (
       DELETE FROM post_meta
       WHERE post_id = $1 AND lang IN (SELECT lang FROM input WHERE title IS NULL AND description IS NULL)
     )
     INSERT INTO post_meta (post_id, lang, title, description)
     SELECT $1, lang, title, description FROM input WHERE title IS NOT NULL OR description IS NOT NULL
     ON CONFLICT (post_id, lang) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, updated_at = now()`,
    [postId, [...LOCALES], LOCALES.map((l) => overrides[l].title), LOCALES.map((l) => overrides[l].description)],
  );
}
