import type { Locale } from "./i18n";

/** Which language a text is written in, judged by its script: Gurmukhi is Punjabi, Devanagari is Hindi. */

const DEVANAGARI = /[ऀ-ॿ]/g;
const GURMUKHI = /[਀-੿]/g;
const INDIC = /[ऀ-ॿ਀-੿]/g;

/** More than half of the letters are in `script`. */
function isMostly(text: string, script: RegExp): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return (text.match(script)?.length ?? 0) > letters / 2;
}

export const isMostlyIndic = (text: string): boolean => isMostly(text, INDIC);

/** True when `text` is already in `lang`'s script and needs no translating into it. */
export function isWrittenIn(lang: Locale, text: string): boolean {
  if (lang === "hi") return isMostly(text, DEVANAGARI);
  if (lang === "pa") return isMostly(text, GURMUKHI);
  return !isMostlyIndic(text);
}

/** "pa" or "hi" when the text is mostly in that script, otherwise null (Latin text can't tell English apart reliably). */
export function scriptLanguage(text: string): Locale | null {
  if (isMostly(text, GURMUKHI)) return "pa";
  if (isMostly(text, DEVANAGARI)) return "hi";
  return null;
}
