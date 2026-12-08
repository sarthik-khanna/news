import { db, isDatabaseConfigured } from "@/lib/db";
import type { Locale } from "@/lib/i18n";

/**
 * Saved translations (the `translations` table in db/schema.sql), keyed by the
 * target language and a hash of the original text. The database is only a cache here: if it is missing
 * or unreachable, pages still translate and the failure is logged.
 */

function warn(action: string, error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error);
  console.warn(`[translate] could not ${action} saved translations: ${reason}`);
}

export async function readTranslations(lang: Locale, hashes: readonly string[]): Promise<Map<string, string>> {
  if (!isDatabaseConfigured() || !hashes.length) return new Map();
  try {
    const rows = (await db().query("SELECT source_hash, text FROM translations WHERE lang = $1 AND source_hash = ANY($2)", [
      lang,
      hashes,
    ])) as { source_hash: string; text: string }[];
    return new Map(rows.map((r) => [r.source_hash, r.text]));
  } catch (error: unknown) {
    warn("read", error);
    return new Map();
  }
}

export async function writeTranslations(lang: Locale, entries: readonly { hash: string; text: string }[]): Promise<void> {
  if (!isDatabaseConfigured() || !entries.length) return;
  try {
    await db().query(
      `INSERT INTO translations (lang, source_hash, text)
       SELECT $1, * FROM unnest($2::text[], $3::text[])
       ON CONFLICT (lang, source_hash) DO NOTHING`,
      [lang, entries.map((e) => e.hash), entries.map((e) => e.text)],
    );
  } catch (error: unknown) {
    warn("write", error);
  }
}
