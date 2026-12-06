import "server-only";
import { cookies, headers } from "next/headers";
import {
  createSessionToken,
  MIN_PASSWORD_LENGTH,
  MIN_SECRET_LENGTH,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  sessionKey,
  verifySessionToken,
} from "./auth";

interface NewsroomConfig {
  password: string;
  key: string;
}

/** Publishing is on only when both secrets are set and long enough. */
export function newsroomConfig(): NewsroomConfig | null {
  const password = process.env.EDITOR_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  if (password.length < MIN_PASSWORD_LENGTH || secret.length < MIN_SECRET_LENGTH) return null;
  return { password, key: sessionKey(secret, password) };
}

export async function isEditor(): Promise<boolean> {
  const config = newsroomConfig();
  if (!config) return false;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return Boolean(token && verifySessionToken(token, config.key));
}

export async function startSession(config: NewsroomConfig): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(config.key), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Best-effort client address for rate limiting. The first X-Forwarded-For hop
 * is whatever the client typed, so use X-Real-IP (set by your proxy) or the
 * last hop, which the nearest proxy appended. The site-wide cap in the sign-in
 * action limits guessing even when these headers can't be trusted.
 */
export async function clientAddress(): Promise<string> {
  const list = await headers();
  const realIp = list.get("x-real-ip")?.trim();
  const lastHop = list.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return realIp || lastHop || "direct";
}
