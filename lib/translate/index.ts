import { createHash } from "node:crypto";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";
import { isMostlyIndic, isWrittenIn } from "@/lib/script";
import { requestTranslations, TranslateError } from "./google";
import { toBatches, toSegments } from "./segments";
import { readTranslations, writeTranslations } from "./store";

/**
 * Translate story text into English, Hindi or Punjabi. Each piece of text is
 * looked up in memory, then in the database, and only then sent to the
 * translator. If the translator fails, the original text is returned and
 * nothing is saved, so a later visit tries again.
 */

const MEMORY_LIMIT = 20_000;
const QUERY_MEMORY_LIMIT = 500;
const PARALLEL_REQUESTS = 3;
const ATTEMPTS = 2;
/** After a failure, leave the translator alone for a while instead of piling on. */
const PAUSE_MS = 60_000;
const RATE_LIMIT_PAUSE_MS = 5 * 60_000;
/** Visitors choose search words, so their requests are capped (per server process). */
const QUERIES_PER_MINUTE = 30;
const MINUTE_MS = 60_000;

const memory = new Map<string, string>();
const queryMemory = new Map<string, string>();
/** Pieces being translated right now, so concurrent renders share one request. */
const inFlight = new Map<string, Promise<string | undefined>>();
let pausedUntil = 0;
let queryWindow = { start: 0, sent: 0 };

function remember(map: Map<string, string>, limit: number, key: string, value: string): void {
  map.set(key, value);
  if (map.size <= limit) return;
  const oldest = map.keys().next().value;
  if (oldest !== undefined) map.delete(oldest);
}

const hashOf = (text: string) => createHash("sha1").update(text).digest("hex");
const keyOf = (lang: Locale, text: string) => `${lang}:${text}`;

/** One request with a retry. Returns null when the translator can't be used right now. */
async function send(texts: string[], from: "en" | "auto", to: Locale): Promise<string[] | null> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    if (Date.now() < pausedUntil) return null;
    try {
      return await requestTranslations(texts, from, to);
    } catch (error: unknown) {
      const limited = error instanceof TranslateError && error.status === 429;
      if (!limited && attempt < ATTEMPTS) continue;
      // Never shorten a longer pause that another request has just set.
      pausedUntil = Math.max(pausedUntil, Date.now() + (limited ? RATE_LIMIT_PAUSE_MS : PAUSE_MS));
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[translate] ${to} failed, showing the original for now: ${reason}`);
    }
  }
  return null;
}

/*
 * Hindi and Punjabi text is sent with its language left to the translator, so
 * a post typed in one language but saved under another still reads right. A
 * piece already in the target language's script is never sent (an English line
 * in a Punjabi post on the English page, say).
 */

/** Translate pieces in batches, a few requests at a time. Failed pieces are left out. */
async function translateFresh(lang: Locale, texts: string[]): Promise<Map<string, string>> {
  const done = new Map<string, string>();
  const queue = [
    ...toBatches(texts.filter((t) => !isMostlyIndic(t))).map((batch) => ({ from: "en" as const, batch })),
    ...toBatches(texts.filter(isMostlyIndic)).map((batch) => ({ from: "auto" as const, batch })),
  ];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { from, batch } = job;
      const out = await send(batch, from, lang);
      if (!out) continue;
      batch.forEach((text, i) => done.set(text, out[i]));
      // Saved per batch, so work already done survives a later failure.
      await writeTranslations(lang, batch.map((text, i) => ({ hash: hashOf(text), text: out[i] })));
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker));
  return done;
}

/** Pieces not in memory: from the database if saved there, otherwise translated now. */
async function fetchMissing(lang: Locale, texts: string[]): Promise<Map<string, string>> {
  const saved = await readTranslations(lang, texts.map(hashOf));
  const found = new Map<string, string>();
  const missing: string[] = [];
  for (const text of texts) {
    const value = saved.get(hashOf(text));
    if (value === undefined) missing.push(text);
    else found.set(text, value);
  }
  for (const [text, value] of await translateFresh(lang, missing)) found.set(text, value);
  for (const [text, value] of found) remember(memory, MEMORY_LIMIT, keyOf(lang, text), value);
  return found;
}

async function lookup(lang: Locale, pieces: readonly string[]): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  const waiting: Promise<void>[] = [];
  const mine: string[] = [];

  for (const text of new Set(pieces)) {
    if (isWrittenIn(lang, text)) {
      found.set(text, text);
      continue;
    }
    const hit = memory.get(keyOf(lang, text));
    if (hit !== undefined) {
      found.set(text, hit);
      continue;
    }
    const running = inFlight.get(keyOf(lang, text));
    if (running) waiting.push(running.then((value) => void (value !== undefined && found.set(text, value))));
    else mine.push(text);
  }

  if (mine.length) {
    const job = fetchMissing(lang, mine);
    for (const text of mine) {
      const key = keyOf(lang, text);
      inFlight.set(
        key,
        job.then((result) => result.get(text)).finally(() => inFlight.delete(key)),
      );
    }
    waiting.push(job.then((result) => result.forEach((value, text) => found.set(text, value))));
  }

  await Promise.all(waiting);
  return found;
}

/**
 * Translate each text into `lang`, in the same order, keeping line breaks.
 * Pieces already in `lang` are kept as written. A text comes back whole and
 * untranslated if any part of it failed.
 */
export async function translateTexts(texts: readonly string[], lang: Locale): Promise<string[]> {
  const plans = texts.map(toSegments);
  const found = await lookup(lang, plans.flat(2));
  return texts.map((original, i) => {
    const lines = plans[i];
    if (!lines.every((chunks) => chunks.every((c) => found.has(c)))) return original;
    return lines.map((chunks) => chunks.map((c) => found.get(c) ?? c).join(" ")).join("\n");
  });
}

function takeQuerySlot(now: number): boolean {
  if (now - queryWindow.start >= MINUTE_MS) queryWindow = { start: now, sent: 0 };
  if (queryWindow.sent >= QUERIES_PER_MINUTE) return false;
  queryWindow = { ...queryWindow, sent: queryWindow.sent + 1 };
  return true;
}

/**
 * A reader's Hindi or Punjabi search words in English, so they can be matched
 * against the English stories. Kept in memory only, never saved.
 *
 * A search waits out a pause but never starts one, so a flood of searches can't
 * switch off the translation of stories.
 */
export async function translateQuery(query: string): Promise<string | null> {
  const hit = queryMemory.get(query);
  if (hit !== undefined) return hit;
  const now = Date.now();
  if (now < pausedUntil || !takeQuerySlot(now)) return null;
  try {
    const [english] = await requestTranslations([query], "auto", DEFAULT_LOCALE);
    remember(queryMemory, QUERY_MEMORY_LIMIT, query, english);
    return english;
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[translate] search words could not be translated: ${reason}`);
    return null;
  }
}
