import type { NewsroomPost } from "@/lib/newsroom/schema";
import { listPosts } from "@/lib/newsroom/store";

export interface LoadedStories {
  posts: NewsroomPost[];
  /** When the list was read; "2 hours ago" and the weekly chart are measured from here. */
  now: number;
}

/** Every published story for a dashboard page, or null when the database can't be reached. */
export async function loadStories(): Promise<LoadedStories | null> {
  try {
    const posts = await listPosts();
    return { posts, now: Date.now() };
  } catch (error: unknown) {
    console.error("[admin] could not list stories", error);
    return null;
  }
}
