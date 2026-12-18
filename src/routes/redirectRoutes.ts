import type { Context, Hono } from 'hono';
import { resolveAppConfig } from '../config/appConfig';
import { isPreviewBot } from '../core/botGuard';
import {
  decryptUrlWithPasscode,
  isLinkPasscodeProtected,
  resolveNonPasscodeUrl,
} from '../core/crypto';
import { isPasscodeLocked, recordPasscodeFailure, verifyPasscode } from '../core/passcode';
import { getClientIp, MAX_JSON_BODY_BYTES } from '../middleware/securityHeaders';
import type { Env, RedisStore, StoredLink } from '../types';
import { renderErrorPage } from '../ui/pages/ErrorPage';
import { renderInspectPage } from '../ui/pages/InspectPage';
import { renderNotFoundPage } from '../ui/pages/NotFoundPage';
import { renderOneTimePreviewPage } from '../ui/pages/OneTimePreviewPage';
import { renderPasscodePage } from '../ui/pages/PasscodePage';
import type { StoreFactory } from './shortenRoutes';

function runInBackground(c: Context<{ Bindings: Env }>, task: Promise<unknown>): Promise<unknown> | void {
  try {
    c.executionCtx.waitUntil(task);
  } catch {
    return task;
  }
}

function trackClickAsync(c: Context<{ Bindings: Env }>, store: RedisStore, slug: string) {
  return runInBackground(c, store.incrementClicks(slug).catch(() => {}));
}

function recordBurnedLinkAsync(c: Context<{ Bindings: Env }>, store: RedisStore, slug: string) {
  return runInBackground(c, store.recordBurnedLink(slug).catch(() => {}));
}

async function finalizeRedirectTarget(
  c: Context<{ Bindings: Env }>,
  store: RedisStore,
  slug: string,
  data: StoredLink,
  resolvedUrl: string,
  now: number,
): Promise<boolean> {
  if (data.oneTime) {
    const consumed = await store.consumeLink(`link:${slug}`);
    if (!consumed || consumed.expiresAt <= now) return false;
    c.header('X-Robots-Tag', 'noindex, nofollow');
    const burnTask = recordBurnedLinkAsync(c, store, slug);
    if (burnTask) await burnTask;
    return true;
  }

  void resolvedUrl;
  const maybeAwait = trackClickAsync(c, store, slug);
  if (maybeAwait) await maybeAwait;
  return true;
}

/**
 * Registers public redirect resolution (`GET /:slug`), burn-after-read handling,
 * link metadata inspection (`GET /:slug+`), and AES-256-GCM / passcode unlock (`POST /:slug`).
 */
export function registerRedirectRoutes(
  app: Hono<{ Bindings: Env }>,
  storeFactory: StoreFactory,
) {
  app.get('/:slug', async (c) => {
    const rawParam = c.req.param('slug');
    if (rawParam === 'robots.txt') return c.text('User-agent: *\nDisallow: /api/\n');

    const config = resolveAppConfig(c.env, c.req.url);
    const isInspect = rawParam.endsWith('+') && rawParam.length > 1;
    const slug = isInspect ? rawParam.slice(0, -1) : rawParam;

    let store: RedisStore;
    let data: StoredLink | null;
    try {
      store = storeFactory(c.env);
      data = await store.getLink(`link:${slug}`);
    } catch {
      return c.html(
        renderErrorPage({
          config,
          heading: 'STORAGE UNAVAILABLE',
          pillText: '503 · Database Fallback',
          message: 'Temporary storage is recovering. Existing links are safe, so refresh in a moment.',
        }),
        503,
      );
    }

    const now = Date.now();
    if (!data || data.expiresAt <= now) {
      c.header('Cache-Control', 'no-store');
      return c.html(renderNotFoundPage(slug, config), 404);
    }

    if (isInspect) {
      const clicks = await store.getClicks(slug).catch(() => 0);
      const resolvedUrl =
        isLinkPasscodeProtected(data) || data.oneTime
          ? null
          : await resolveNonPasscodeUrl(data, c.env, slug);
      c.header('Cache-Control', 'no-store');
      return c.html(renderInspectPage({ slug, data, clicks, config, resolvedUrl }));
    }

    if (data.oneTime && (c.req.method === 'HEAD' || isPreviewBot(c.req.header('user-agent')))) {
      c.header('Cache-Control', 'no-store');
      c.header('X-Robots-Tag', 'noindex, nofollow');
      if (c.req.method === 'HEAD') return c.body(null, 200);
      return c.html(renderOneTimePreviewPage(slug, config));
    }

    if (isLinkPasscodeProtected(data)) {
      c.header('Cache-Control', 'no-store');
      return c.html(renderPasscodePage(slug, config, undefined, data.oneTime));
    }

    const targetUrl = await resolveNonPasscodeUrl(data, c.env, slug);
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return c.html(
        renderErrorPage({
          config,
          heading: 'DECRYPTION ERROR',
          pillText: '503 · Unavailable',
          message: 'This encrypted link cannot be decrypted right now.',
        }),
        503,
      );
    }

    let okToRedirect = false;
    try {
      okToRedirect = await finalizeRedirectTarget(c, store, slug, data, targetUrl, now);
    } catch {
      return c.html(
        renderErrorPage({
          config,
          heading: 'STORAGE UNAVAILABLE',
          pillText: '503 · Database Fallback',
          message: 'Temporary storage is recovering. Please try again in a moment.',
        }),
        503,
      );
    }

    if (!okToRedirect) {
      c.header('Cache-Control', 'no-store');
      return c.html(renderNotFoundPage(slug, config), 404);
    }

    c.header('Cache-Control', 'no-store');
    return c.redirect(targetUrl, 302);
  });

  app.post('/:slug', async (c) => {
    const slug = c.req.param('slug');
    const config = resolveAppConfig(c.env, c.req.url);
    const wantsJson = c.req.header('accept')?.includes('application/json') ?? false;

    const declaredLength = Number.parseInt(c.req.header('content-length') ?? '0', 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
      if (wantsJson) return c.json({ error: 'Request payload is too large.' }, 413);
      return c.html(renderPasscodePage(slug, config, 'Request payload is too large.'), 413);
    }

    const contentType = c.req.header('content-type') ?? '';
    let passcode = '';
    if (contentType.includes('multipart/form-data')) {
      const form = (await c.req.parseBody().catch(() => ({}))) as Record<string, unknown>;
      passcode = typeof form.passcode === 'string' ? form.passcode.trim() : '';
    } else {
      const rawBody = await c.req.text().catch(() => '');
      if (rawBody.length > MAX_JSON_BODY_BYTES) {
        if (wantsJson) return c.json({ error: 'Request payload is too large.' }, 413);
        return c.html(renderPasscodePage(slug, config, 'Request payload is too large.'), 413);
      }
      if (contentType.includes('application/json')) {
        try {
          const json = JSON.parse(rawBody) as { passcode?: unknown };
          passcode = typeof json.passcode === 'string' ? json.passcode.trim() : '';
        } catch {
          passcode = '';
        }
      } else {
        passcode = new URLSearchParams(rawBody).get('passcode')?.trim() ?? '';
      }
    }

    let store: RedisStore;
    let data: StoredLink | null;
    try {
      store = storeFactory(c.env);
      data = await store.getLink(`link:${slug}`);
    } catch {
      if (wantsJson) return c.json({ error: 'Shortener database is temporarily unavailable.' }, 503);
      return c.html(
        renderErrorPage({
          config,
          heading: 'STORAGE UNAVAILABLE',
          pillText: '503 · Database Fallback',
          message: 'Temporary storage is recovering. Please try again shortly.',
        }),
        503,
      );
    }

    const now = Date.now();
    if (!data || data.expiresAt <= now) {
      if (wantsJson) return c.json({ error: 'Short link not found or expired.' }, 404);
      return c.html(renderNotFoundPage(slug, config), 404);
    }

    const clientIp = getClientIp((name) => c.req.header(name));
    let targetUrl: string | null = null;

    if (isLinkPasscodeProtected(data)) {
      const locked = await isPasscodeLocked(store, clientIp, slug).catch(() => false);
      if (locked) {
        const msg = 'Too many incorrect passcode attempts. Please try again in 15 minutes.';
        if (wantsJson) return c.json({ error: msg }, 429);
        return c.html(renderPasscodePage(slug, config, msg, data.oneTime), 429);
      }

      if (data.encrypted?.alg === 'AES-256-GCM+PBKDF2-SHA256') {
        targetUrl = await decryptUrlWithPasscode(data.encrypted, passcode, slug);
      } else if (data.passcodeHash) {
        const valid = await verifyPasscode(passcode, slug, data.passcodeHash);
        if (valid) {
          targetUrl = await resolveNonPasscodeUrl(data, c.env, slug);
        }
      }

      if (!targetUrl) {
        await recordPasscodeFailure(store, clientIp, slug).catch(() => 0);
        if (wantsJson) return c.json({ error: 'Incorrect passcode.' }, 401);
        return c.html(
          renderPasscodePage(slug, config, 'Incorrect passcode. Please try again.', data.oneTime),
          401,
        );
      }

      const clearFailures = runInBackground(
        c,
        store.deleteKeys(`pf:${clientIp}:${slug}`, `pf:slug:${slug}`).catch(() => {}),
      );
      if (clearFailures) await clearFailures;
    } else {
      targetUrl = await resolveNonPasscodeUrl(data, c.env, slug);
      if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        if (wantsJson) return c.json({ error: 'Unable to decrypt link destination.' }, 503);
        return c.html(
          renderErrorPage({
            config,
            heading: 'DECRYPTION ERROR',
            pillText: '503 · Unavailable',
            message: 'This encrypted link cannot be decrypted right now.',
          }),
          503,
        );
      }
    }

    let okToRedirect = false;
    try {
      okToRedirect = await finalizeRedirectTarget(c, store, slug, data, targetUrl, now);
    } catch {
      if (wantsJson) return c.json({ error: 'Shortener database is temporarily unavailable.' }, 503);
      return c.html(
        renderErrorPage({
          config,
          heading: 'STORAGE UNAVAILABLE',
          pillText: '503 · Database Fallback',
          message: 'Temporary storage is recovering. Please try again shortly.',
        }),
        503,
      );
    }

    if (!okToRedirect) {
      if (wantsJson) return c.json({ error: 'Short link not found or expired.' }, 404);
      return c.html(renderNotFoundPage(slug, config), 404);
    }

    if (wantsJson) return c.json({ url: targetUrl });
    c.header('Cache-Control', 'no-store');
    return c.redirect(targetUrl, 302);
  });
}
