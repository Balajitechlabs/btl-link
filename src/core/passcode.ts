import type { RedisStore } from '../types';

export const PASSCODE_MAX_ATTEMPTS = 10;
export const PASSCODE_SLUG_MAX_ATTEMPTS = 50;
export const PASSCODE_WINDOW_SECONDS = 900;

/** Computes a per-slug salted SHA-256 hex digest for passcode protection. */
export async function hashPasscode(passcode: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${passcode}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time digest comparison to avoid timing side channels during passcode checks. */
export async function verifyPasscode(
  passcode: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  const actual = await hashPasscode(passcode, salt);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Checks whether either the caller IP or the slug globally has reached the
 * wrong-passcode lockout threshold within the 15-minute sliding window.
 */
export async function isPasscodeLocked(
  store: RedisStore,
  ip: string,
  slug: string,
): Promise<boolean> {
  const [ipAttempts, slugAttempts] = await Promise.all([
    store.getCounter(`pf:${ip}:${slug}`),
    store.getCounter(`pf:slug:${slug}`),
  ]);
  return ipAttempts >= PASSCODE_MAX_ATTEMPTS || slugAttempts >= PASSCODE_SLUG_MAX_ATTEMPTS;
}

/** Records a failed passcode attempt per caller IP and globally per slug. */
export async function recordPasscodeFailure(
  store: RedisStore,
  ip: string,
  slug: string,
): Promise<number> {
  const [ipCount] = await Promise.all([
    store.incrementDailyCounter(`pf:${ip}:${slug}`, PASSCODE_WINDOW_SECONDS),
    store.incrementDailyCounter(`pf:slug:${slug}`, PASSCODE_WINDOW_SECONDS),
  ]);
  return ipCount;
}
