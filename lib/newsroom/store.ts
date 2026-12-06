import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { articleId } from "@/lib/parse";
import { detectImageType, IMAGE_MIME, storeFileSchema, UPLOAD_NAME, type ImageType, type NewsroomPost, type PostInput } from "./schema";

/**
 * Stories written in the newsroom, kept in a JSON file next to their photos.
 * This suits a single server (a VPS or `next start`). On serverless hosts the
 * disk is not shared or kept, so swap this module for a database there.
 */
function dataDir(): string {
  return process.env.NEWSROOM_DATA_DIR ?? path.join(process.cwd(), "data");
}
const postsFile = () => path.join(dataDir(), "newsroom.json");
const uploadsDir = () => path.join(dataDir(), "uploads");

/** Public path prefix the photo route is served under. */
export const MEDIA_PREFIX = "/media/";

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

let cache: { file: string; mtimeMs: number; size: number; posts: NewsroomPost[] } | null = null;

/** Every newsroom story, newest first. Throws if the file exists but can't be read, so a write never overwrites it. */
export async function listPosts(): Promise<NewsroomPost[]> {
  const file = postsFile();
  let info;
  try {
    info = await stat(file);
  } catch (error: unknown) {
    if (isMissing(error)) return [];
    throw error;
  }
  if (cache && cache.file === file && cache.mtimeMs === info.mtimeMs && cache.size === info.size) return cache.posts;

  const parsed = storeFileSchema.safeParse(JSON.parse(await readFile(file, "utf8")));
  if (!parsed.success) throw new Error(`Newsroom file ${file} is not valid: ${z.prettifyError(parsed.error)}`);
  const posts = [...parsed.data.posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  cache = { file, mtimeMs: info.mtimeMs, size: info.size, posts };
  return posts;
}

async function savePosts(posts: NewsroomPost[]): Promise<void> {
  const file = postsFile();
  await mkdir(path.dirname(file), { recursive: true });
  // Write a temp file and rename it over the old one, so readers never see half a file.
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify({ version: 1, posts }, null, 2), "utf8");
  await rename(temp, file);
  cache = null;
}

let queue: Promise<unknown> = Promise.resolve();

/** Run read-modify-write steps one at a time so two editors publishing at once don't lose a story. */
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function createPost(input: PostInput, image: string | null = null, now = new Date()): Promise<NewsroomPost> {
  return exclusive(async () => {
    const posts = await listPosts();
    const post: NewsroomPost = {
      id: articleId(`newsroom:${randomUUID()}`),
      lang: input.lang,
      category: input.category,
      title: input.title,
      summary: input.summary,
      body: input.body,
      author: input.author,
      image,
      publishedAt: now.toISOString(),
    };
    await savePosts([post, ...posts]);
    return post;
  });
}

/** Remove a story and its uploaded photo. Returns the removed story, or null if there was none. */
export function deletePost(id: string): Promise<NewsroomPost | null> {
  return exclusive(async () => {
    const posts = await listPosts();
    const target = posts.find((p) => p.id === id);
    if (!target) return null;
    await savePosts(posts.filter((p) => p.id !== id));
    if (target.image?.startsWith(MEDIA_PREFIX)) {
      // The story is already gone; a leftover photo file must not make the delete look failed.
      await removeUpload(target.image.slice(MEDIA_PREFIX.length)).catch((error: unknown) => {
        console.error("[newsroom] could not remove photo", error);
      });
    }
    return target;
  });
}

/** Save an uploaded photo after checking its signature. Returns its public path. */
export async function saveUpload(bytes: Uint8Array): Promise<string> {
  const type = detectImageType(bytes);
  if (!type) throw new Error("Unsupported image type");
  const name = `${randomUUID()}.${type}`;
  await mkdir(uploadsDir(), { recursive: true });
  await writeFile(path.join(uploadsDir(), name), bytes);
  return `${MEDIA_PREFIX}${name}`;
}

export async function removeUpload(name: string): Promise<void> {
  if (!UPLOAD_NAME.test(name)) return;
  try {
    await unlink(path.join(uploadsDir(), name));
  } catch (error: unknown) {
    if (!isMissing(error)) throw error;
  }
}

/** Read an uploaded photo by file name. Names are checked against a strict pattern, so paths can't escape the folder. */
export async function readUpload(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  const match = UPLOAD_NAME.exec(name);
  if (!match) return null;
  try {
    const bytes = await readFile(path.join(uploadsDir(), name));
    return { bytes, type: IMAGE_MIME[match[1] as ImageType] };
  } catch (error: unknown) {
    if (isMissing(error)) return null;
    throw error;
  }
}
