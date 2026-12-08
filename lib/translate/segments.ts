/** Cutting text into pieces small enough to translate, and grouping them into requests. */

const MAX_SEGMENT_CHARS = 1500;
const MAX_BATCH_ITEMS = 50;
const MAX_BATCH_CHARS = 4000;

/** Join pieces with spaces into chunks no longer than `max` (a single longer piece stays whole). */
function pack(pieces: string[], max: number): string[] {
  const out: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const joined = current ? `${current} ${piece}` : piece;
    if (joined.length <= max) {
      current = joined;
      continue;
    }
    if (current) out.push(current);
    current = piece;
  }
  if (current) out.push(current);
  return out;
}

/** A long paragraph is cut at sentence ends, and a run-on sentence at spaces. */
function chunkLine(line: string): string[] {
  if (!line) return [];
  if (line.length <= MAX_SEGMENT_CHARS) return [line];
  const sentences = line.split(/(?<=[.!?।])\s+/);
  const pieces = sentences.flatMap((s) => (s.length <= MAX_SEGMENT_CHARS ? [s] : pack(s.split(/\s+/), MAX_SEGMENT_CHARS)));
  return pack(pieces, MAX_SEGMENT_CHARS);
}

/** One entry per line of `text`, each a list of translatable chunks (empty for a blank line). */
export function toSegments(text: string): string[][] {
  return text.split("\n").map((line) => chunkLine(line.trim()));
}

export function toBatches(texts: readonly string[]): string[][] {
  const batches: string[][] = [];
  let batch: string[] = [];
  let chars = 0;
  for (const text of texts) {
    if (batch.length && (batch.length === MAX_BATCH_ITEMS || chars + text.length > MAX_BATCH_CHARS)) {
      batches.push(batch);
      batch = [];
      chars = 0;
    }
    batch.push(text);
    chars += text.length;
  }
  if (batch.length) batches.push(batch);
  return batches;
}
