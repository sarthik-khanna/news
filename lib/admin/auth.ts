import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "pd_admin";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const MIN_SECRET_LENGTH = 32;

/**
 * Signing key for one admin's sessions. It folds in their password hash, so
 * changing the password signs out every session that admin had open.
 */
export function sessionKey(secret: string, passwordHash: string): string {
  return `${secret}:${passwordHash}`;
}

function sign(key: string, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export interface SessionClaims {
  adminId: number;
  expires: number;
}

/** Session token: `<admin id>.<expiry ms>.<HMAC of both>`. */
export function createSessionToken(key: string, adminId: number, now = Date.now()): string {
  const payload = `${adminId}.${now + SESSION_TTL_MS}`;
  return `${payload}.${sign(key, payload)}`;
}

/** Read the claims from a token without trusting them (the signature is checked by `verifySessionToken`). */
export function readSessionToken(token: string): SessionClaims | null {
  const [id, expires, signature, ...rest] = token.split(".");
  if (rest.length || !signature || !/^\d{1,9}$/.test(id ?? "") || !/^\d{1,16}$/.test(expires ?? "")) return null;
  return { adminId: Number(id), expires: Number(expires) };
}

export function verifySessionToken(token: string, key: string, now = Date.now()): boolean {
  const claims = readSessionToken(token);
  if (!claims || claims.expires <= now) return false;
  const payload = `${claims.adminId}.${claims.expires}`;
  const expected = Buffer.from(sign(key, payload));
  const given = Buffer.from(token.slice(payload.length + 1));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Fixed-window counter of failed sign-ins, kept in memory per server process.
 * The number of tracked keys is capped (oldest dropped first), so a flood of
 * made-up addresses can't grow it without limit.
 */
export class AttemptLimiter {
  private readonly failures = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000,
  ) {}

  /** 0 when the key may try again, otherwise how long it must wait. */
  retryAfterMs(key: string, now = Date.now()): number {
    const entry = this.failures.get(key);
    if (!entry || entry.resetAt <= now || entry.count < this.max) return 0;
    return entry.resetAt - now;
  }

  fail(key: string, now = Date.now()): void {
    const entry = this.failures.get(key);
    const next = !entry || entry.resetAt <= now ? { count: 1, resetAt: now + this.windowMs } : { count: entry.count + 1, resetAt: entry.resetAt };
    this.failures.delete(key);
    this.failures.set(key, next);
    if (this.failures.size > this.maxKeys) this.trim(now);
  }

  reset(key: string): void {
    this.failures.delete(key);
  }

  private trim(now: number) {
    for (const [key, entry] of this.failures) if (entry.resetAt <= now) this.failures.delete(key);
    for (const key of this.failures.keys()) {
      if (this.failures.size <= this.maxKeys) break;
      this.failures.delete(key);
    }
  }
}
