import type { MiddlewareHandler } from 'hono';

export const MAX_JSON_BODY_BYTES = 16_384;

export const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
].join('; ');

/** Applies strict HTTP hardening headers across every HTML, API, and static response. */
export const securityHeadersMiddleware: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Frame-Options', 'DENY');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  c.header('Content-Security-Policy', CSP_POLICY);
  if (c.req.url.startsWith('https://')) {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
};

/** Extracts caller IP cleanly from Cloudflare edge headers with safe fallback. */
export function getClientIp(headerFn: (name: string) => string | undefined): string {
  return (
    headerFn('cf-connecting-ip') ??
    headerFn('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}
