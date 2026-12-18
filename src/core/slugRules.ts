const SLUG_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const SLUG_CHARS_REGEX = /^[a-zA-Z0-9_-]+$/;

/** Validates a user-supplied custom alias against character rules and reserved admin slugs. */
export function validateCustomSlug(
  rawSlug: unknown,
  reservedAliases: Set<string>,
  maxSlugLength: number,
): { ok: true; slug: string } | { ok: false; status: 400 | 403; error: string } {
  if (typeof rawSlug !== 'string') {
    return { ok: false, status: 400, error: 'Custom alias must be text.' };
  }

  const slug = rawSlug.trim();
  if (slug.length < 1 || slug.length > maxSlugLength || !SLUG_CHARS_REGEX.test(slug)) {
    return {
      ok: false,
      status: 400,
      error: `Custom alias can only contain letters, numbers, hyphens, and underscores (1–${maxSlugLength} chars).`,
    };
  }

  if (reservedAliases.has(slug.toLowerCase())) {
    return {
      ok: false,
      status: 403,
      error: 'This alias is reserved for administrator use. Please choose a different custom alias.',
    };
  }

  return { ok: true, slug };
}

/** Generates a cryptographically random short slug without visually ambiguous characters (`0/O/I/l`). */
export function generateRandomSlug(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

/** Formats remaining link lifetime as a human-readable countdown label. */
export function formatRemainingTime(expiresAtMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
  if (diffSec === 0) return 'Expired';
  const days = Math.floor(diffSec / 86_400);
  const hours = Math.floor((diffSec % 86_400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}
