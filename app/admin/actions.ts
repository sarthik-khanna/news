"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AttemptLimiter } from "@/lib/admin/auth";
import { LOGIN_PAGE } from "@/lib/admin/guard";
import { decoyHash, verifyPassword } from "@/lib/admin/password";
import { findAdminByEmail } from "@/lib/admin/repository";
import { adminConfigured, clientAddress, currentAdmin, endSession, startSession } from "@/lib/admin/session";
import { articlePath } from "@/lib/format";
import { DEFAULT_LOCALE } from "@/lib/i18n";
import { postToArticle } from "@/lib/newsroom/article";
import type { PublishState, SignInState } from "@/lib/newsroom/form-state";
import { detectImageType, MAX_IMAGE_BYTES, parsePostInput, type PostField } from "@/lib/newsroom/schema";
import { createPost, deletePost, MEDIA_PREFIX, POSTS_TAG, removeUpload, saveUpload } from "@/lib/newsroom/store";

const ADMIN_HOME = "/admin";

const SIGN_IN_WINDOW_MS = 15 * 60 * 1000;
/** Five wrong attempts per address, then a 15-minute wait. */
const perAddress = new AttemptLimiter(5, SIGN_IN_WINDOW_MS);
/** Site-wide cap, so changing addresses doesn't buy unlimited guesses. */
const siteWide = new AttemptLimiter(30, SIGN_IN_WINDOW_MS);
const SITE_KEY = "*";

const credentialsSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(200),
});

function text(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  if (!adminConfigured()) return { error: "notConfigured" };

  const address = await clientAddress();
  const waitMs = Math.max(perAddress.retryAfterMs(address), siteWide.retryAfterMs(SITE_KEY));
  if (waitMs > 0) return { error: "tooManyAttempts", minutes: Math.max(1, Math.ceil(waitMs / 60_000)) };

  const parsed = credentialsSchema.safeParse({ email: text(formData, "email"), password: text(formData, "password") });
  let admin;
  try {
    admin = parsed.success ? await findAdminByEmail(parsed.data.email) : null;
    // Always run one password check, so an unknown email takes as long as a wrong password.
    const matches = await verifyPassword(parsed.success ? parsed.data.password : "", admin?.passwordHash ?? (await decoyHash()));
    if (!admin || !matches) admin = null;
  } catch (error: unknown) {
    console.error("[admin] sign-in failed", error);
    return { error: "unavailable" };
  }

  if (!admin) {
    perAddress.fail(address);
    siteWide.fail(SITE_KEY);
    return { error: "wrongCredentials" };
  }

  perAddress.reset(address);
  await startSession(admin);
  redirect(ADMIN_HOME);
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect(LOGIN_PAGE);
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
  if (!(await currentAdmin())) return { status: "error", version, message: "signedOut", fields: {} };

  const parsed = parsePostInput({
    // Stories are written in English; the Hindi and Punjabi editions translate them.
    lang: DEFAULT_LOCALE,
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
    refreshAfterChange();
    return { status: "success", version: version + 1, title: post.title, href: articlePath(post.lang, postToArticle(post).slug) };
  } catch (error: unknown) {
    console.error("[admin] publish failed", error);
    if (photo && image?.startsWith(MEDIA_PREFIX)) await removeUpload(image.slice(MEDIA_PREFIX.length)).catch(() => undefined);
    return { status: "error", version, message: "saveFailed", fields: {} };
  }
}

/**
 * After a story is published or deleted, make the change show at once:
 * - expire the cached story list (the database query sits in Next's data cache);
 * - drop every cached reader page (front pages, sections, story pages, RSS).
 *   The reader routes live under app/[lang], and revalidatePath with "layout"
 *   matches route files, so it takes the pattern "/[lang]". A literal "/en" names
 *   no route file and silently refreshes nothing. That covers all three
 *   editions; publishing is rare, so rebuilding the other two costs little.
 */
function refreshAfterChange(): void {
  updateTag(POSTS_TAG);
  revalidatePath("/[lang]", "layout");
  // Every dashboard page (overview, stories, publish) shows counts or lists of stories.
  revalidatePath(ADMIN_HOME, "layout");
}

export interface DeleteResult {
  ok: boolean;
}

const POST_ID = /^[0-9a-f]{10}$/;

export async function deleteStory(id: unknown): Promise<DeleteResult> {
  if (!(await currentAdmin())) redirect(LOGIN_PAGE);
  if (typeof id !== "string" || !POST_ID.test(id)) return { ok: false };

  try {
    await deletePost(id);
    refreshAfterChange();
    return { ok: true };
  } catch (error: unknown) {
    console.error("[admin] delete failed", error);
    return { ok: false };
  }
}
