import type { MetaField, StoryMeta } from "./meta";
import type { PostField } from "./schema";

export interface SignInState {
  error: "wrongCredentials" | "tooManyAttempts" | "notConfigured" | "unavailable" | null;
  minutes?: number;
}

/** A story's search and share text in one edition. `translated` is false when the translator didn't answer and the edition shows the original for now. */
export interface EditionMeta extends StoryMeta {
  original: boolean;
  translated: boolean;
}

/** `version` goes up after each successful publish so the form can start fresh. */
export type PublishState =
  | { status: "idle"; version: number }
  | { status: "error"; version: number; message: "invalid" | "saveFailed" | "signedOut" | "missing"; fields: Partial<Record<PostField, true>> }
  | { status: "success"; version: number; title: string; href: string; metas: EditionMeta[]; /** Where the admin can change the search and share text. */ metaHref: string };

/** The custom search and share text form on the edit page. */
export type MetaState =
  | { status: "idle"; version: number }
  | { status: "error"; version: number; message: "invalid" | "saveFailed" | "signedOut" | "missing"; fields: Partial<Record<MetaField, true>> }
  | { status: "success"; version: number };

export const INITIAL_META_STATE: MetaState = { status: "idle", version: 0 };
export const INITIAL_PUBLISH_STATE: PublishState = { status: "idle", version: 0 };
export const INITIAL_SIGN_IN_STATE: SignInState = { error: null };
