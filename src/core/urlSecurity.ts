import { EXPIRATION_MAP, TRACKING_PARAMS } from '../config/appConfig';
import type { ExpirationKey } from '../types';

const TRACKING_SET = new Set<string>(TRACKING_PARAMS);

/** Parses client expiration strings into supported keys (`once`, `24h`, `48h`, `7d`). */
export function parseExpiration(raw: unknown): ExpirationKey | null {
  if (raw === undefined || raw === null || raw === '') return '24h';
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'once' || normalized === '1x' || normalized === '1-view' || normalized === 'burn') {
    return 'once';
  }
  if (normalized === '24h' || normalized === '48h' || normalized === '7d') {
    return normalized;
  }
  return null;
}

/** Returns the maximum Redis TTL in seconds for an expiration tier. */
export function getExpirationSeconds(key: ExpirationKey): number {
  return EXPIRATION_MAP[key].seconds;
}

/** Detects localhost, private LAN subnets, link-local metadata IPs, and reserved ranges (SSRF protection). */
export function isPrivateOrReservedHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  if (host.includes(':')) {
    const normalized = host.split('%')[0];
    if (
      normalized === '::1' ||
      normalized === '::' ||
      normalized === '0:0:0:0:0:0:0:1' ||
      normalized.startsWith('fe80:') ||
      /^fe[89ab][0-9a-f]:/.test(normalized) ||
      normalized.startsWith('ff') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('::ffff:')
    ) {
      return true;
    }
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => Number.parseInt(n, 10));
    if (octets.some((n) => n < 0 || n > 255)) return true;
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }

  return false;
}

/** Validates, normalizes, blocks unsafe/self-referential targets, and optionally strips tracking parameters. */
export function normalizeAndValidateUrl(
  rawUrl: unknown,
  baseDomain: string,
  stripTracking: boolean,
  maxUrlLength: number,
): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof rawUrl !== 'string') {
    return { ok: false, error: 'Please enter a valid URL.' };
  }

  let candidate = rawUrl.trim();
  if (!candidate || candidate.length > maxUrlLength) {
    return { ok: false, error: `URL must be between 1 and ${maxUrlLength} characters.` };
  }

  if (!/^https?:\/\//i.test(candidate)) {
    if (!candidate.includes('.') || /\s/.test(candidate)) {
      return { ok: false, error: 'Please enter a valid http:// or https:// URL.' };
    }
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Please enter a valid URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }

  if (!parsed.hostname || !parsed.hostname.includes('.') || isPrivateOrReservedHost(parsed.hostname)) {
    return { ok: false, error: 'Please enter a public domain name in your URL.' };
  }

  try {
    const baseHost = new URL(baseDomain).hostname.toLowerCase();
    if (parsed.hostname.toLowerCase() === baseHost) {
      return { ok: false, error: 'You cannot shorten a link that already points to this shortener.' };
    }
  } catch {
    // Ignore malformed BASE_DOMAIN overrides during host comparison.
  }

  if (stripTracking) {
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_SET.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
  }

  return { ok: true, url: parsed.toString() };
}
