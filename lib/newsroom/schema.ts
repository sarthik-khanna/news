import { z } from "zod";
import { CATEGORIES, LOCALES } from "@/lib/i18n";

/** Character limits shared by the form (counters, maxLength) and the server check. */
export const LIMITS = {
  title: { min: 12, max: 160 },
  summary: { min: 40, max: 400 },
  body: { min: 150, max: 20_000 },
  author: { min: 2, max: 80 },
  imageUrl: { max: 600 },
} as const;

/** Uploaded photos: JPG, PNG or WebP up to 3 MB (checked by file signature, not by name). */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export type ImageType = "jpg" | "png" | "webp";
export const IMAGE_MIME: Record<ImageType, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Field names double as error keys, so the form can show a translated message per field. */
export type PostField = "lang" | "category" | "title" | "summary" | "body" | "author" | "imageUrl" | "imageFile";

// Control characters other than tab and newline never belong in a story.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** One line of text: no control characters, single spaces. */
export function cleanLine(value: string): string {
  return value.replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
}

/** Multi-line text: normalised newlines, no trailing spaces, at most one blank line in a row. */
export function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Upload file names are a random UUID plus the detected type. */
export const UPLOAD_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;
const UPLOAD_PATH = new RegExp(`^/media/${UPLOAD_NAME.source.slice(1)}`);

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const line = (key: PostField, min: number, max: number) =>
  z.string(key).transform(cleanLine).pipe(z.string().min(min, key).max(max, key));

export const postInputSchema = z.object({
  lang: z.enum(LOCALES, "lang"),
  category: z.enum(CATEGORIES, "category"),
  title: line("title", LIMITS.title.min, LIMITS.title.max),
  summary: line("summary", LIMITS.summary.min, LIMITS.summary.max),
  body: z.string("body").transform(cleanText).pipe(z.string().min(LIMITS.body.min, "body").max(LIMITS.body.max, "body")),
  author: line("author", LIMITS.author.min, LIMITS.author.max),
  imageUrl: z
    .string("imageUrl")
    .transform((v) => v.trim())
    .pipe(z.string().max(LIMITS.imageUrl.max, "imageUrl").refine((v) => v === "" || isHttpsUrl(v), "imageUrl")),
});

export type PostInput = z.infer<typeof postInputSchema>;

export type ParseResult = { ok: true; data: PostInput } | { ok: false; errors: Partial<Record<PostField, PostField>> };

/** Validate the text fields of the publish form. Each failing field maps to its own error key. */
export function parsePostInput(raw: Record<string, unknown>): ParseResult {
  const result = postInputSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const errors: Partial<Record<PostField, PostField>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && field in postInputSchema.shape) errors[field as PostField] = field as PostField;
  }
  return { ok: false, errors };
}

/** Identify an uploaded photo by its first bytes. Returns null for anything that isn't JPG, PNG or WebP. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/** A story as saved on disk. */
export const storedPostSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{10}$/),
  lang: z.enum(LOCALES),
  category: z.enum(CATEGORIES),
  title: z.string().min(1),
  summary: z.string(),
  body: z.string(),
  author: z.string(),
  // Checked on read too, so a hand-edited file can't slip a javascript: or data: URL into pages.
  image: z
    .string()
    .refine((v) => UPLOAD_PATH.test(v) || isHttpsUrl(v))
    .nullable(),
  publishedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v))),
});

export type NewsroomPost = z.infer<typeof storedPostSchema>;

export const storeFileSchema = z.object({
  version: z.literal(1),
  posts: z.array(storedPostSchema),
});
