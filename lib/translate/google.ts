import { z } from "zod";

/**
 * Google's free translate endpoint. It needs no key, but it is unofficial and
 * can rate-limit or change. To move to a paid translator, replace
 * `requestTranslations`; nothing else knows which service is used.
 */
const ENDPOINT = "https://translate.googleapis.com/translate_a/t";
const TIMEOUT_MS = 6000;

export class TranslateError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "TranslateError";
  }
}

const plainReply = z.array(z.string());
/** With `sl=auto` each entry also names the language Google detected. */
const detectedReply = z.array(z.tuple([z.string(), z.string()]));

/** One request: translates every text, returning them in the same order. */
export async function requestTranslations(texts: readonly string[], from: "en" | "auto", to: "en" | "hi" | "pa"): Promise<string[]> {
  const body = new URLSearchParams();
  for (const text of texts) body.append("q", text);

  const res = await fetch(`${ENDPOINT}?client=gtx&sl=${from}&tl=${to}`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new TranslateError(`Translator answered HTTP ${res.status}`, res.status);

  const json: unknown = await res.json();
  const out = from === "auto" ? detectedReply.parse(json).map(([text]) => text) : plainReply.parse(json);
  if (out.length !== texts.length) throw new TranslateError(`Translator returned ${out.length} of ${texts.length} texts`);
  return out;
}
