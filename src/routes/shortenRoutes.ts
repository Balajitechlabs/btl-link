import type { Hono } from 'hono';
import { EXPIRATION_SPECS, resolveAppConfig, type AppConfig } from '../config/appConfig';
import { encryptUrlWithMasterKey, encryptUrlWithPasscode } from '../core/crypto';
import { hashPasscode, isPasscodeLocked, recordPasscodeFailure, verifyPasscode } from '../core/passcode';
import { isRateLimited } from '../core/rateLimit';
import { generateRandomSlug, validateCustomSlug } from '../core/slugRules';
import {
  getExpirationSeconds,
  normalizeAndValidateUrl,
  parseExpiration,
} from '../core/urlSecurity';
import { getClientIp, MAX_JSON_BODY_BYTES } from '../middleware/securityHeaders';
import type { Env, ExpirationKey, RedisStore, StoredLink } from '../types';
import { renderHomePage } from '../ui/pages/HomePage';

export type StoreFactory = (env: Env) => RedisStore;

async function readServiceState(
  config: AppConfig,
  storeFactory: StoreFactory,
  env: Env,
): Promise<{ lockdown: boolean; dbUnavailable: boolean }> {
  try {
    const store = storeFactory(env);
    const val = await store.getString('config:lockdown');
    return {
      lockdown: config.lockdownEnv || val === 'true' || val === '1',
      dbUnavailable: false,
    };
  } catch {
    return { lockdown: config.lockdownEnv, dbUnavailable: true };
  }
}

async function buildStoredLinkPayload(params: {
  url: string;
  expiration: ExpirationKey;
  slug: string;
  rawPasscode: string;
  oneTime: boolean;
  deleteTokenHash: string;
  masterKey: string;
  createdAt: number;
  expiresAt: number;
}): Promise<StoredLink> {
  const { url, expiration, slug, rawPasscode, oneTime, deleteTokenHash, masterKey, createdAt, expiresAt } = params;

  if (rawPasscode) {
    const encrypted = await encryptUrlWithPasscode(url, rawPasscode, slug);
    return {
      url: '',
      encrypted,
      expiration,
      createdAt,
      expiresAt,
      deleteTokenHash,
      ...(oneTime ? { oneTime: true } : {}),
    };
  }

  if (masterKey.length >= 16) {
    const encrypted = await encryptUrlWithMasterKey(url, masterKey, slug);
    return {
      url: '',
      encrypted,
      expiration,
      createdAt,
      expiresAt,
      deleteTokenHash,
      ...(oneTime ? { oneTime: true } : {}),
    };
  }

  return {
    url,
    expiration,
    createdAt,
    expiresAt,
    deleteTokenHash,
    ...(oneTime ? { oneTime: true } : {}),
  };
}

function generateDeleteToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/** Registers homepage, service health probe, and `POST /api/shorten` creation endpoint. */
export function registerShortenRoutes(
  app: Hono<{ Bindings: Env }>,
  storeFactory: StoreFactory,
) {
  app.get('/api/health', async (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    const { lockdown, dbUnavailable } = await readServiceState(config, storeFactory, c.env);
    return c.json(
      {
        ok: !dbUnavailable,
        database: dbUnavailable ? 'unavailable' : 'connected',
        encryption: 'AES-256-GCM+PBKDF2-SHA256',
        lockdown,
        domain: config.baseDomain,
        expirations: EXPIRATION_SPECS.map((s) => s.key),
        limits: {
          maxUrlLength: config.maxUrlLength,
          maxSlugLength: config.maxSlugLength,
          maxPasscodeLength: 32,
        },
      },
      dbUnavailable ? 503 : 200,
    );
  });

  app.get('/', async (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    const { lockdown, dbUnavailable } = await readServiceState(config, storeFactory, c.env);
    return c.html(renderHomePage(config, lockdown, dbUnavailable));
  });

  app.get('/api/alias/:slug', async (c) => {
    const rawSlug = c.req.param('slug');
    const config = resolveAppConfig(c.env, c.req.url);
    const slugCheck = validateCustomSlug(rawSlug, config.reservedAliases, config.maxSlugLength);
    if (!slugCheck.ok) {
      return c.json(
        {
          available: false,
          reason: slugCheck.status === 403 ? 'reserved' : 'invalid',
          error: slugCheck.error,
        },
        200,
      );
    }

    try {
      const store = storeFactory(c.env);
      const existing = await store.getLink(`link:${slugCheck.slug}`);
      if (existing && existing.expiresAt > Date.now()) {
        return c.json({
          available: false,
          reason: 'taken',
          expiresAt: existing.expiresAt,
          error: `Custom alias '${slugCheck.slug}' is already in use and cannot be overwritten.`,
        });
      }
      return c.json({ available: true, slug: slugCheck.slug });
    } catch {
      return c.json({ available: false, reason: 'unavailable', error: 'Database unavailable.' }, 503);
    }
  });

  app.post('/api/shorten', async (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    let store: RedisStore;
    try {
      store = storeFactory(c.env);
    } catch {
      return c.json({ error: 'Shortener database is temporarily unavailable.' }, 503);
    }

    if (config.lockdownEnv) {
      return c.json(
        { error: 'Shortener service is currently in lockdown mode. Cannot create URL right now.' },
        503,
      );
    }

    const declaredLength = Number.parseInt(c.req.header('content-length') ?? '0', 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
      return c.json({ error: 'Request payload is too large.' }, 413);
    }

    let body: Record<string, unknown>;
    try {
      const rawText = await c.req.text();
      if (rawText.length > MAX_JSON_BODY_BYTES) {
        return c.json({ error: 'Request payload is too large.' }, 413);
      }
      body = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return c.json({ error: 'Invalid JSON request body.' }, 400);
    }

    const stripTracking = body.stripTracking !== false;
    const urlCheck = normalizeAndValidateUrl(
      body.url,
      config.baseDomain,
      stripTracking,
      config.maxUrlLength,
    );
    if (!urlCheck.ok) {
      return c.json({ error: urlCheck.error }, 400);
    }

    const expiration = parseExpiration(body.expiration);
    if (!expiration) {
      return c.json(
        {
          error:
            'Invalid expiration. Allowed values: once, 24h, 48h, 7d (permanent links are disabled).',
        },
        400,
      );
    }
    const oneTime = expiration === 'once' || body.oneTime === true;

    const rawPasscode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (rawPasscode.length > 32) {
      return c.json({ error: 'Passcode must be 32 characters or fewer.' }, 400);
    }

    let customSlug: string | null = null;
    if (typeof body.customSlug === 'string' && body.customSlug.trim().length > 0) {
      const slugCheck = validateCustomSlug(
        body.customSlug,
        config.reservedAliases,
        config.maxSlugLength,
      );
      if (!slugCheck.ok) {
        return c.json({ error: slugCheck.error }, slugCheck.status);
      }
      customSlug = slugCheck.slug;
    }

    const clientIp = getClientIp((name) => c.req.header(name));
    const masterKey = c.env?.DATA_ENCRYPTION_KEY?.trim() ?? '';

    try {
      const [dynamicLockdown, limited] = await Promise.all([
        store
          .getString('config:lockdown')
          .then((v) => v === 'true' || v === '1')
          .catch(() => false),
        isRateLimited(store, clientIp, config.dailyRateLimit),
      ]);

      if (dynamicLockdown) {
        return c.json(
          { error: 'Shortener service is currently in lockdown mode. Cannot create URL right now.' },
          503,
        );
      }
      if (limited) {
        return c.json({ error: 'Daily creation limit reached. Please try again tomorrow.' }, 429);
      }

      const ttlSeconds = getExpirationSeconds(expiration);
      const now = Date.now();
      const expiresAt = now + ttlSeconds * 1000;
      const deleteToken = generateDeleteToken();
      let chosenSlug: string | null = null;

      if (customSlug) {
        const deleteTokenHash = await hashPasscode(deleteToken, customSlug);
        const payload = await buildStoredLinkPayload({
          url: urlCheck.url,
          expiration,
          slug: customSlug,
          rawPasscode,
          oneTime,
          deleteTokenHash,
          masterKey,
          createdAt: now,
          expiresAt,
        });
        const created = await store.setLinkIfAbsent(`link:${customSlug}`, payload, ttlSeconds);
        if (!created) {
          return c.json(
            {
              error: `Custom alias '${customSlug}' is already in use and cannot be overwritten until it expires.`,
            },
            409,
          );
        }
        chosenSlug = customSlug;
      } else {
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateRandomSlug(config.defaultSlugLength);
          if (config.reservedAliases.has(candidate.toLowerCase())) continue;

          const deleteTokenHash = await hashPasscode(deleteToken, candidate);
          const payload = await buildStoredLinkPayload({
            url: urlCheck.url,
            expiration,
            slug: candidate,
            rawPasscode,
            oneTime,
            deleteTokenHash,
            masterKey,
            createdAt: now,
            expiresAt,
          });
          const created = await store.setLinkIfAbsent(`link:${candidate}`, payload, ttlSeconds);
          if (created) {
            chosenSlug = candidate;
            break;
          }
        }
      }
      if (!chosenSlug) {
        return c.json({ error: 'Could not allocate a short code. Please try again.' }, 503);
      }

      const recordTask = store.recordLinkCreated(chosenSlug).catch(() => {});
      try {
        c.executionCtx.waitUntil(recordTask);
      } catch {
        await recordTask;
      }

      return c.json(
        {
          shortUrl: `${config.baseDomain}/${chosenSlug}`,
          slug: chosenSlug,
          expiration,
          expiresAt,
          oneTime,
          encrypted: Boolean(rawPasscode || masterKey.length >= 16),
          isPasswordProtected: Boolean(rawPasscode),
          deleteToken,
        },
        201,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/max.*data|oom|memory|quota/i.test(msg)) {
        return c.json(
          { error: 'Shortener storage is temporarily full. Please try again later.' },
          503,
        );
      }
      return c.json({ error: 'Failed to create short link.' }, 500);
    }
  });

  app.delete('/api/links/:slug', async (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    const rawSlug = c.req.param('slug');
    const slugCheck = validateCustomSlug(rawSlug, config.reservedAliases, config.maxSlugLength);
    if (!slugCheck.ok) {
      return c.json({ error: slugCheck.error }, slugCheck.status);
    }

    let token = c.req.header('x-delete-token')?.trim() ?? '';
    if (!token) {
      try {
        const rawText = await c.req.text();
        if (rawText && rawText.length <= 256) {
          const parsed = JSON.parse(rawText) as { deleteToken?: unknown };
          if (typeof parsed.deleteToken === 'string') token = parsed.deleteToken.trim();
        }
      } catch {
        // Ignore empty or non-JSON DELETE body
      }
    }
    if (!token) {
      return c.json({ error: 'Delete token is required.' }, 403);
    }

    let store: RedisStore;
    try {
      store = storeFactory(c.env);
    } catch {
      return c.json({ error: 'Shortener database is temporarily unavailable.' }, 503);
    }

    const clientIp = getClientIp((name) => c.req.header(name));
    const slug = slugCheck.slug;

    try {
      if (await isPasscodeLocked(store, clientIp, `del:${slug}`)) {
        return c.json({ error: 'Too many invalid delete attempts. Try again later.' }, 429);
      }

      const existing = await store.getLink(`link:${slug}`);
      if (!existing || existing.expiresAt <= Date.now()) {
        return c.json({ deleted: false, error: 'Short link not found or already expired.' }, 404);
      }

      if (
        !existing.deleteTokenHash ||
        !(await verifyPasscode(token, slug, existing.deleteTokenHash))
      ) {
        await recordPasscodeFailure(store, clientIp, `del:${slug}`);
        return c.json({ error: 'Invalid delete token.' }, 403);
      }

      await store.deleteKeys(`link:${slug}`);
      return c.json({ deleted: true, slug });
    } catch {
      return c.json({ error: 'Failed to delete short link from database.' }, 500);
    }
  });

  app.post('/api/links/status', async (c) => {
    const config = resolveAppConfig(c.env, c.req.url);
    let body: { slugs?: unknown };
    try {
      const rawText = await c.req.text();
      if (rawText.length > 4096) {
        return c.json({ error: 'Request payload is too large.' }, 413);
      }
      body = JSON.parse(rawText) as { slugs?: unknown };
    } catch {
      return c.json({ error: 'Invalid JSON request body.' }, 400);
    }

    const rawSlugs = Array.isArray(body.slugs) ? body.slugs : [];
    const validSlugs: string[] = [];
    const seen = new Set<string>();
    for (const candidate of rawSlugs) {
      if (typeof candidate !== 'string') continue;
      const check = validateCustomSlug(candidate, config.reservedAliases, config.maxSlugLength);
      if (check.ok && !seen.has(check.slug)) {
        seen.add(check.slug);
        validSlugs.push(check.slug);
        if (validSlugs.length >= 25) break;
      }
    }

    if (validSlugs.length === 0) {
      return c.json({ statuses: {} });
    }

    let store: RedisStore;
    try {
      store = storeFactory(c.env);
    } catch {
      return c.json({ error: 'Shortener database is temporarily unavailable.' }, 503);
    }

    try {
      const now = Date.now();
      const entries = await Promise.all(
        validSlugs.map(async (slug) => {
          const item = await store.getLink(`link:${slug}`);
          const active = Boolean(item && item.expiresAt > now);
          return [
            slug,
            {
              active,
              ...(item && active ? { expiresAt: item.expiresAt, oneTime: Boolean(item.oneTime) } : {}),
            },
          ] as const;
        }),
      );
      return c.json({ statuses: Object.fromEntries(entries) });
    } catch {
      return c.json({ error: 'Failed to check link statuses.' }, 500);
    }
  });
}
