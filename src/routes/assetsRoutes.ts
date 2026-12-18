import { Hono, type Context } from 'hono';
import { getAvatarBytes } from '../assets/embedded/avatar';
import { getBannerBytes } from '../assets/embedded/banner';
import { getFaviconDarkBytes, getFaviconLightBytes } from '../assets/embedded/favicons';
import { getGoogleSansFlexWoff2Bytes } from '../assets/embedded/font';
import { generateQrSvg } from '../assets/qrGenerator';
import { resolveAppConfig } from '../config/appConfig';
import type { Env } from '../types';
import { EFFECTS_JS } from '../ui/assets/effectsClient';
import { STUDIO_JS } from '../ui/assets/studioClient';
import { APP_CSS } from '../ui/assets/styles';
import { renderEsLinkFaviconSvg, renderEssentialsCompanionSvg } from '../ui/components/BrandLogo';

const textEncoder = new TextEncoder();

function computeFastEtag(bytes: Uint8Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= bytes[i] ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `"btl-${bytes.length.toString(36)}-${h1.toString(36)}${h2.toString(36)}"`;
}

function etagMatches(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(',')
    .map((part) => part.trim())
    .some((tag) => tag === '*' || tag === etag || tag === `W/${etag}`);
}

function respondWithEtag(
  c: Context<{ Bindings: Env }>,
  payload: Uint8Array<ArrayBuffer> | string,
  contentType: string,
  maxAge = 86_400,
) {
  const bytes = typeof payload === 'string' ? textEncoder.encode(payload) : payload;
  const etag = computeFastEtag(bytes);
  const cacheHeader = `public, max-age=${maxAge}`;

  c.header('ETag', etag);
  c.header('Cache-Control', cacheHeader);

  if (etagMatches(c.req.header('if-none-match'), etag)) {
    return c.body(null, 304);
  }

  return c.body(bytes, 200, { 'Content-Type': contentType });
}

/**
 * Serves static UI styles, client scripts, embedded images, favicons,
 * and local SVG QR codes with deterministic ETag / 304 caching.
 */
export function registerAssetRoutes(app: Hono<{ Bindings: Env }>) {
  app.get('/favicon-dark.png', (c) => respondWithEtag(c, getFaviconDarkBytes(), 'image/png', 300));
  app.get('/favicon-light.png', (c) => respondWithEtag(c, getFaviconLightBytes(), 'image/png', 300));
  app.get('/favicon.ico', (c) => respondWithEtag(c, getFaviconDarkBytes(), 'image/png', 300));

  app.get('/favicon.svg', (c) => {
    const svg = renderEsLinkFaviconSvg('#111111', '#ffffff');
    return respondWithEtag(c, svg, 'image/svg+xml; charset=utf-8', 300);
  });

  app.get('/assets/essentials.svg', (c) => {
    const svg = renderEssentialsCompanionSvg('#111111', '#ffffff');
    return respondWithEtag(c, svg, 'image/svg+xml; charset=utf-8');
  });

  app.get('/assets/avatar.jpg', (c) => respondWithEtag(c, getAvatarBytes(), 'image/jpeg'));
  app.get('/assets/banner.jpg', (c) => respondWithEtag(c, getBannerBytes(), 'image/jpeg'));
  app.get('/assets/fonts/google-sans-flex.woff2', (c) =>
    respondWithEtag(c, getGoogleSansFlexWoff2Bytes(), 'font/woff2', 31_536_000),
  );

  app.get('/assets/styles.css', (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    const themeVars = `:root{--es-accent-l:${config.themeAccentLight};--es-accent-d:${config.themeAccentDark};}\n`;
    return respondWithEtag(c, themeVars + APP_CSS, 'text/css; charset=utf-8', 3600);
  });

  app.get('/assets/effects.js', (c) =>
    respondWithEtag(c, EFFECTS_JS, 'application/javascript; charset=utf-8', 3600),
  );

  app.get('/assets/studio.js', (c) =>
    respondWithEtag(c, STUDIO_JS, 'application/javascript; charset=utf-8', 3600),
  );

  app.get('/api/qr', (c) => {
    const text = c.req.query('text')?.trim() ?? '';
    if (!text || text.length > 2048) {
      return c.json({ error: 'Invalid QR text parameter.' }, 400);
    }
    const svg = generateQrSvg(text);
    return respondWithEtag(c, svg, 'image/svg+xml; charset=utf-8', 86_400);
  });
}
