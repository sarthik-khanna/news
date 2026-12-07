import "server-only";
import { cookies, headers } from "next/headers";
import { isDatabaseConfigured } from "@/lib/db";
import { createSessionToken, MIN_SECRET_LENGTH, readSessionToken, SESSION_COOKIE, SESSION_TTL_MS, sessionKey, verifySessionToken } from "./auth";
import { findAdminById, type Admin } from "./repository";

function sessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET ?? "";
  return secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

/** The admin area works only with a database and a long enough session secret. */
export function adminConfigured(): boolean {
  return sessionSecret() !== null && isDatabaseConfigured();
}

/** The signed-in admin, or null. A bad, expired or stale cookie (password changed, admin removed) counts as signed out. */
export async function currentAdmin(): Promise<Admin | null> {
  const secret = sessionSecret();
  if (!secret || !isDatabaseConfigured()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const claims = token ? readSessionToken(token) : null;
  if (!token || !claims || claims.expires <= Date.now()) return null;

  const admin = await findAdminById(claims.adminId);
  if (!admin || !verifySessionToken(token, sessionKey(secret, admin.passwordHash))) return null;
  return admin;
}

export async function startSession(admin: Admin): Promise<void> {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET is not set");
  (await cookies()).set(SESSION_COOKIE, createSessionToken(sessionKey(secret, admin.passwordHash), admin.id), {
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
