import type { Category } from "./i18n";
import type { Article } from "./types";

const STOPWORDS = new Set(
  [
    // English
    "the", "and", "for", "with", "from", "that", "this", "after", "over", "into", "what", "will", "says", "said",
    "amid", "about", "have", "has", "are", "was", "were", "who", "how", "why", "new", "more", "his", "her", "its",
    "their", "not", "but", "all", "out", "can", "may", "now", "been", "than", "they", "you", "your", "our", "live",
    "updates", "news", "today", "first", "year", "years", "day", "set", "get", "gets", "one", "two",
    // Hindi
    "में", "है", "और", "से", "को", "पर", "ने", "एक", "यह", "भी", "हैं", "लिए", "साथ", "बाद", "तक", "कहा", "किया",
    "गया", "गई", "नहीं", "क्या", "जानें", "बड़ा", "बड़ी", "हुआ", "हुई", "करने", "होगा", "रहा", "रही", "वाले", "दिया",
    "लेकर", "कैसे", "किसी", "सकते", "अपने", "उनके",
    // Punjabi
    "ਦੇ", "ਦੀ", "ਦਾ", "ਨੇ", "ਵਿੱਚ", "ਅਤੇ", "ਨੂੰ", "ਤੋਂ", "ਹੈ", "ਹਨ", "ਨਾਲ", "ਲਈ", "ਇਹ", "ਉਹ", "ਵੀ", "ਗਿਆ",
    "ਗਈ", "ਕੀਤਾ", "ਹੋਇਆ", "ਬਾਅਦ", "ਜਾਣੋ", "ਵੱਡੀ", "ਵੱਡਾ", "ਕਰਨ", "ਨਹੀਂ", "ਦੀਆਂ", "ਹੋਈ", "ਰਹੀ", "ਰਿਹਾ",
    "ਵਾਲੇ", "ਕਿਹਾ", "ਹੋਵੇਗਾ", "ਆਪਣੇ",
  ],
);

/** Significant lowercase words of a headline, script-agnostic. */
export function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .normalize("NFC")
      .split(/[^\p{L}\p{M}\p{N}]+/u)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w)),
  );
}

function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const w of a) if (b.has(w)) n += 1;
  return n;
}

const TRENDING_WINDOW_MS = 36 * 60 * 60 * 1000;

/**
 * "Trending" = stories that several newsrooms are covering at once: each
 * story scores by how many other stories (and distinct publishers) share
 * at least two headline keywords with it. Picks avoid repeating one event.
 */
export function pickTrending(articles: Article[], count = 5, now = Date.now()): Article[] {
  const recent = articles.filter((a) => now - Date.parse(a.publishedAt) < TRENDING_WINDOW_MS);
  const pool = recent.length >= count ? recent : articles;
  const words = pool.map((a) => keywords(a.title));

  const scored = pool.map((article, i) => {
    const sources = new Set<string>();
    let related = 0;
    for (let j = 0; j < pool.length; j += 1) {
      if (i === j || overlap(words[i], words[j]) < 2) continue;
      related += 1;
      sources.add(pool[j].source);
    }
    const ageHours = (now - Date.parse(article.publishedAt)) / 3_600_000;
    return { article, words: words[i], score: related + sources.size * 2 - ageHours * 0.05 + (article.image ? 0.5 : 0) };
  });

  scored.sort((a, b) => b.score - a.score);
  const picked: typeof scored = [];
  for (const candidate of scored) {
    if (picked.some((p) => overlap(p.words, candidate.words) >= 2)) continue;
    picked.push(candidate);
    if (picked.length === count) break;
  }
  return picked.map((p) => p.article);
}

/** Every query word must appear in the headline or summary; headline hits rank higher. */
export function searchArticles(articles: Article[], query: string, category?: Category | null): Article[] {
  const terms = query
    .toLowerCase()
    .normalize("NFC")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);
  if (!terms.length) return [];

  return articles
    .filter((a) => !category || a.category === category)
    .map((a) => {
      const title = a.title.toLowerCase().normalize("NFC");
      const body = `${title} ${a.summary.toLowerCase().normalize("NFC")} ${a.source.toLowerCase()}`;
      if (!terms.every((t) => body.includes(t))) return null;
      const titleHits = terms.filter((t) => title.includes(t)).length;
      return { a, score: titleHits * 3 + Date.parse(a.publishedAt) / 3_600_000_000 };
    })
    .filter((x): x is { a: Article; score: number } => x !== null)
    .sort((x, y) => y.score - x.score)
    .map((x) => x.a);
}

/** Stories sharing the most keywords with `article`, excluding itself. */
export function relatedTo(article: Article, pool: Article[], count = 4): Article[] {
  const own = keywords(article.title);
  return pool
    .filter((a) => a.id !== article.id)
    .map((a) => ({ a, score: overlap(own, keywords(a.title)) * 2 + (a.category === article.category ? 1 : 0) }))
    .sort((x, y) => y.score - x.score || y.a.publishedAt.localeCompare(x.a.publishedAt))
    .slice(0, count)
    .map((x) => x.a);
}
