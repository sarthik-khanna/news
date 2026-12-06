import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "pd_editor";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 10;
export const MIN_SECRET_LENGTH = 32;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Constant-time password check (both sides are hashed first so lengths always match). */
export function passwordMatches(input: string, expected: string): boolean {
  if (!expected) return false;
  return timingSafeEqual(sha256(input), sha256(expected));
}

/**
 * Signing key for editor sessions. It folds in the password, so changing
 * EDITOR_PASSWORD signs every editor out.
 */
export function sessionKey(secret: string, password: string): string {
  return `${secret}:${sha256(password).toString("hex")}`;
}

function sign(key: string, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

/** Session token: `<expiry ms>.<HMAC of expiry>`. */
export function createSessionToken(key: string, now = Date.now()): string {
  const expires = String(now + SESSION_TTL_MS);
  return `${expires}.${sign(key, expires)}`;
}

export function verifySessionToken(token: string, key: string, now = Date.now()): boolean {
  const [expires, signature, ...rest] = token.split(".");
  if (rest.length || !expires || !signature || !/^\d{1,16}$/.test(expires)) return false;
  if (Number(expires) <= now) return false;
  const expected = Buffer.from(sign(key, expires));
  const given = Buffer.from(signature);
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
