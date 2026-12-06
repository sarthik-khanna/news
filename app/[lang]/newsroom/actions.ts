"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { articlePath } from "@/lib/format";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n";
import { postToArticle } from "@/lib/newsroom/article";
import { AttemptLimiter, passwordMatches } from "@/lib/newsroom/auth";
import type { PublishState, SignInState } from "@/lib/newsroom/form-state";
import { detectImageType, MAX_IMAGE_BYTES, parsePostInput, type PostField } from "@/lib/newsroom/schema";
import { clientAddress, endSession, isEditor, newsroomConfig, startSession } from "@/lib/newsroom/session";
import { createPost, deletePost, MEDIA_PREFIX, removeUpload, saveUpload } from "@/lib/newsroom/store";

const SIGN_IN_WINDOW_MS = 15 * 60 * 1000;
/** Five wrong passwords per address, then a 15-minute wait. */
const perAddress = new AttemptLimiter(5, SIGN_IN_WINDOW_MS);
/** Site-wide cap, so changing addresses doesn't buy unlimited guesses. */
const siteWide = new AttemptLimiter(30, SIGN_IN_WINDOW_MS);
const SITE_KEY = "*";

function interfaceLang(value: FormDataEntryValue | null): Locale {
  return typeof value === "string" && isLocale(value) ? value : DEFAULT_LOCALE;
}

function text(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const lang = interfaceLang(formData.get("ui"));
  const config = newsroomConfig();
  if (!config) return { error: "notConfigured" };

  const address = await clientAddress();
  const waitMs = Math.max(perAddress.retryAfterMs(address), siteWide.retryAfterMs(SITE_KEY));
  if (waitMs > 0) return { error: "tooManyAttempts", minutes: Math.max(1, Math.ceil(waitMs / 60_000)) };

  if (!passwordMatches(text(formData, "password") ?? "", config.password)) {
    perAddress.fail(address);
    siteWide.fail(SITE_KEY);
    return { error: "wrongPassword" };
  }

  perAddress.reset(address);
  await startSession(config);
  redirect(`/${lang}/newsroom`);
}

export async function signOut(formData: FormData): Promise<void> {
  await endSession();
  redirect(`/${interfaceLang(formData.get("ui"))}/newsroom`);
}

/** Read the optional photo upload. Returns its bytes, null when none was chosen, or "invalid". */
async function readPhoto(formData: FormData): Promise<Uint8Array | null | "invalid"> {
  const file = formData.get("imageFile");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) return "invalid";
  const bytes = new Uint8Array(await file.arrayBuffer());
  return detectImageType(bytes) ? bytes : "invalid";
}

export async function publishStory(prev: PublishState, formData: FormData): Promise<PublishState> {
  const version = prev.version;
  if (!(await isEditor())) return { status: "error", version, message: "signedOut", fields: {} };

  const parsed = parsePostInput({
    lang: text(formData, "lang"),
    category: text(formData, "category"),
    title: text(formData, "title"),
    summary: text(formData, "summary"),
    body: text(formData, "body"),
    author: text(formData, "author"),
    imageUrl: text(formData, "imageUrl") ?? "",
  });
  const photo = await readPhoto(formData);

  const fields: Partial<Record<PostField, true>> = {};
  if (!parsed.ok) for (const key of Object.keys(parsed.errors) as PostField[]) fields[key] = true;
  if (photo === "invalid") fields.imageFile = true;
  if (!parsed.ok || photo === "invalid") return { status: "error", version, message: "invalid", fields };

  let image: string | null = null;
  try {
    image = photo ? await saveUpload(photo) : parsed.data.imageUrl || null;
    const post = await createPost(parsed.data, image);
    // The new story belongs on every page of its edition: front page, section, ticker, search and feeds.
    revalidatePath(`/${post.lang}`, "layout");
    return { status: "success", version: version + 1, title: post.title, href: articlePath(post.lang, postToArticle(post).slug) };
  } catch (error: unknown) {
    console.error("[newsroom] publish failed", error);
    if (photo && image?.startsWith(MEDIA_PREFIX)) await removeUpload(image.slice(MEDIA_PREFIX.length)).catch(() => undefined);
    return { status: "error", version, message: "saveFailed", fields: {} };
  }
}

export async function deleteStory(formData: FormData): Promise<void> {
  const lang = interfaceLang(formData.get("ui"));
  const id = text(formData, "id");
  if (!(await isEditor()) || !id || !/^[0-9a-f]{10}$/.test(id)) redirect(`/${lang}/newsroom`);

  try {
    const removed = await deletePost(id);
    if (removed) revalidatePath(`/${removed.lang}`, "layout");
  } catch (error: unknown) {
    console.error("[newsroom] delete failed", error);
  }
  revalidatePath(`/${lang}/newsroom`);
}
