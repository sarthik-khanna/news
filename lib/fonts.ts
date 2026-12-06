import { Anek_Devanagari, Anek_Gurmukhi, Anek_Latin, Newsreader, Tiro_Devanagari_Hindi, Tiro_Gurmukhi } from "next/font/google";
import type { Locale } from "./i18n";

// Anek is one variable-width family drawn for Latin, Devanagari and Gurmukhi,
// so headlines keep the same voice in all three editions. Its width axis gives
// the condensed, broadcast-style headline cut. Body copy uses a reading serif
// per script: Newsreader for English, Tiro for Hindi and Punjabi.
const anekLatin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek-latin", display: "swap" });
const anekDeva = Anek_Devanagari({
  subsets: ["devanagari", "latin"],
  axes: ["wdth"],
  variable: "--font-anek-deva",
  display: "swap",
  preload: false,
});
const anekGuru = Anek_Gurmukhi({
  subsets: ["gurmukhi", "latin"],
  axes: ["wdth"],
  variable: "--font-anek-guru",
  display: "swap",
  preload: false,
});
const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});
const tiroDeva = Tiro_Devanagari_Hindi({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--font-tiro-deva",
  display: "swap",
  preload: false,
});
const tiroGuru = Tiro_Gurmukhi({
  weight: "400",
  subsets: ["gurmukhi", "latin"],
  variable: "--font-tiro-guru",
  display: "swap",
  preload: false,
});

const BY_LOCALE: Record<Locale, string[]> = {
  en: [anekLatin.variable, newsreader.variable],
  hi: [anekLatin.variable, anekDeva.variable, newsreader.variable, tiroDeva.variable],
  pa: [anekLatin.variable, anekGuru.variable, newsreader.variable, tiroGuru.variable],
};

export function fontVariables(lang: Locale): string {
  return BY_LOCALE[lang].join(" ");
}
