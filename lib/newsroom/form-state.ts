import type { PostField } from "./schema";

export interface SignInState {
  error: "wrongCredentials" | "tooManyAttempts" | "notConfigured" | "unavailable" | null;
  minutes?: number;
}

/** `version` goes up after each successful publish so the form can start fresh. */
export type PublishState =
  | { status: "idle"; version: number }
  | { status: "error"; version: number; message: "invalid" | "saveFailed" | "signedOut"; fields: Partial<Record<PostField, true>> }
  | { status: "success"; version: number; title: string; href: string };

export const INITIAL_PUBLISH_STATE: PublishState = { status: "idle", version: 0 };
export const INITIAL_SIGN_IN_STATE: SignInState = { error: null };
