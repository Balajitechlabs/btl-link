import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { UpstashStore } from '../src/storage/upstashStore';
import type { Env } from '../src/types';
import { InMemoryRedisStore } from './mocks/InMemoryRedisStore';

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
    UPSTASH_REDIS_REST_TOKEN: 'test-token',
    BASE_DOMAIN: 'https://btl.dpdns.org',
    LOCKDOWN_MODE: 'false',
    DAILY_RATE_LIMIT: '50',
    ...overrides,
  };
}

describe('btl-shortener API', () => {
  it('shortens URLs with 24h, 48h, 7d timers and rejects never', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();

    for (const expiration of ['24h', '48h', '7d']) {
      const res = await app.request(
        '/api/shorten',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            url: 'https://example.com/page?utm_source=test&id=42',
            expiration,
          }),
        },
        env,
      );
      expect(res.status).toBe(201);
      const data = (await res.json()) as { shortUrl: string; expiration: string };
      expect(data.shortUrl.startsWith('https://btl.dpdns.org/')).toBe(true);
      expect(data.expiration).toBe(expiration);

      const slug = data.shortUrl.split('/').pop()!;
      const redirectRes = await app.request(`/${slug}`, {}, env);
      expect(redirectRes.status).toBe(302);
      expect(redirectRes.headers.get('location')).toBe('https://example.com/page?id=42');
    }

    const neverRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com', expiration: 'never' }),
      },
      env,
    );
    expect(neverRes.status).toBe(400);
  });

  it('protects custom alias while active and frees it immediately after 7d expiry', async () => {
    const store = new InMemoryRedisStore();
    const realDateNow = Date.now;
    Date.now = () => store.nowMs;

    try {
      const app = createApp(() => store);
      const env = makeEnv();

      const first = await app.request(
        '/api/shorten',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            url: 'https://example.com/one',
            expiration: '7d',
            customSlug: 'promo',
          }),
        },
        env,
      );
      expect(first.status).toBe(201);

      // Conflict while still active
      const conflict = await app.request(
        '/api/shorten',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            url: 'https://example.com/two',
            expiration: '24h',
            customSlug: 'promo',
          }),
        },
        env,
      );
      expect(conflict.status).toBe(409);

      // Advance exactly 7 days (604,800 seconds)
      store.advanceSeconds(604_800);

      const expiredGet = await app.request('/promo', {}, env);
      expect(expiredGet.status).toBe(404);

      // Immediately reusable after 7d expiry
      const reused = await app.request(
        '/api/shorten',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            url: 'https://example.com/reused',
            expiration: '24h',
            customSlug: 'promo',
          }),
        },
        env,
      );
      expect(reused.status).toBe(201);

      const newRedirect = await app.request('/promo', {}, env);
      expect(newRedirect.status).toBe(302);
      expect(newRedirect.headers.get('location')).toBe('https://example.com/reused');
    } finally {
      Date.now = realDateNow;
    }
  });

  it('enforces reserved aliases (403) and lockdown mode (503)', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);

    const reservedRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com', customSlug: 'admin' }),
      },
      makeEnv(),
    );
    expect(reservedRes.status).toBe(403);

    // Existing link still works during lockdown
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/live', customSlug: 'live1' }),
      },
      makeEnv(),
    );

    const lockdownRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/new' }),
      },
      makeEnv({ LOCKDOWN_MODE: 'true' }),
    );
    expect(lockdownRes.status).toBe(503);

    const existingRedirect = await app.request('/live1', {}, makeEnv({ LOCKDOWN_MODE: 'true' }));
    expect(existingRedirect.status).toBe(302);
  });

  it('handles passcode protection and + inspect preview', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();

    const createRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://secret.example.com/doc',
          expiration: '48h',
          customSlug: 'secret',
          passcode: '1234',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { isPasswordProtected: boolean; encrypted: boolean };
    expect(created.isPasswordProtected).toBe(true);
    expect(created.encrypted).toBe(true);

    // Zero plaintext stored in Redis: destination is AES-256-GCM+PBKDF2 encrypted at rest
    const storedRaw = await store.getLink('link:secret');
    expect(storedRaw?.url).toBe('');
    expect(storedRaw?.encrypted?.alg).toBe('AES-256-GCM+PBKDF2-SHA256');
    expect(JSON.stringify(storedRaw)).not.toContain('secret.example.com');

    // GET renders passcode gate (not 302)
    const gateRes = await app.request('/secret', {}, env);
    expect(gateRes.status).toBe(200);
    expect(await gateRes.text()).toContain('PASSCODE LOCK');

    // Inspect (+) hides destination URL and includes Copy / QR actions
    const inspectRes = await app.request('/secret+', {}, env);
    expect(inspectRes.status).toBe(200);
    const inspectHtml = await inspectRes.text();
    expect(inspectHtml).toContain('Encrypted (AES-256-GCM · passcode required)');
    expect(inspectHtml).not.toContain('secret.example.com');
    expect(inspectHtml).toContain('inspect-copy-btn');
    expect(inspectHtml).toContain('inspect-qr-btn');

    // 404 offers one-click alias claim pre-fill
    const notFoundRes = await app.request('/free-alias', {}, env);
    expect(notFoundRes.status).toBe(404);
    expect(await notFoundRes.text()).toContain('/?alias=free-alias');

    // Wrong passcode fails 401
    const wrongRes = await app.request(
      '/secret',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'passcode=9999',
      },
      env,
    );
    expect(wrongRes.status).toBe(401);

    // Right passcode redirects 302
    const okRes = await app.request(
      '/secret',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'passcode=1234',
      },
      env,
    );
    expect(okRes.status).toBe(302);
    expect(okRes.headers.get('location')).toBe('https://secret.example.com/doc');
  });

  it('blocks self-shortening and enforces daily rate limit', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv({ DAILY_RATE_LIMIT: '2' });

    const selfRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://btl.dpdns.org/abc' }),
      },
      env,
    );
    expect(selfRes.status).toBe(400);

    const headers = { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' };
    expect(
      (
        await app.request(
          '/api/shorten',
          { method: 'POST', headers, body: JSON.stringify({ url: 'https://example.com/1' }) },
          env,
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await app.request(
          '/api/shorten',
          { method: 'POST', headers, body: JSON.stringify({ url: 'https://example.com/2' }) },
          env,
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await app.request(
          '/api/shorten',
          { method: 'POST', headers, body: JSON.stringify({ url: 'https://example.com/3' }) },
          env,
        )
      ).status,
    ).toBe(429);
  });

  it('serves cached local assets, local QR SVG, and auto-resolves base domain', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const autoEnv = makeEnv({ BASE_DOMAIN: 'auto' });

    const cssRes = await app.request('/assets/styles.css', {}, autoEnv);
    expect(cssRes.status).toBe(200);
    expect(cssRes.headers.get('content-type')).toContain('text/css');
    expect(cssRes.headers.get('cache-control')).toContain('max-age=3600');

    const effRes = await app.request('/assets/effects.js', {}, autoEnv);
    expect(effRes.status).toBe(200);
    expect(effRes.headers.get('content-type')).toContain('application/javascript');
    const effSrc = await effRes.text();
    expect(effSrc).toContain('playLiquidRipple');
    expect(effSrc).toContain('RIPPLE_SPEED = 920');
    expect(() => new Function(effSrc)).not.toThrow();

    const jsRes = await app.request('/assets/studio.js', {}, autoEnv);
    expect(jsRes.status).toBe(200);
    expect(jsRes.headers.get('content-type')).toContain('application/javascript');
    const stuSrc = await jsRes.text();
    expect(() => new Function(stuSrc)).not.toThrow();

    const qrRes = await app.request('/api/qr?text=https%3A%2F%2Fbtl.dpdns.org%2Fabc', {}, autoEnv);
    expect(qrRes.status).toBe(200);
    expect(qrRes.headers.get('content-type')).toContain('image/svg+xml');
    expect(await qrRes.text()).toContain('<svg');

    const localCreate = await app.request(
      'http://localhost:5173/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/local' }),
      },
      autoEnv,
    );
    expect(localCreate.status).toBe(201);
    const localJson = (await localCreate.json()) as { shortUrl: string };
    expect(localJson.shortUrl.startsWith('http://localhost:5173/')).toBe(true);

    const favDarkRes = await app.request('/favicon-dark.png', {}, autoEnv);
    expect(favDarkRes.status).toBe(200);
    expect(favDarkRes.headers.get('content-type')).toContain('image/png');

    const favLightRes = await app.request('/favicon-light.png', {}, autoEnv);
    expect(favLightRes.status).toBe(200);
    expect(favLightRes.headers.get('content-type')).toContain('image/png');

    const favIcoRes = await app.request('/favicon.ico', {}, autoEnv);
    expect(favIcoRes.status).toBe(200);
    expect(favIcoRes.headers.get('content-type')).toContain('image/png');

    const favRes = await app.request('/favicon.svg', {}, autoEnv);
    expect(favRes.status).toBe(200);
    expect(favRes.headers.get('content-type')).toContain('image/svg+xml');
    expect(await favRes.text()).toContain('Brand logo');

    const essRes = await app.request('/assets/essentials.svg', {}, autoEnv);
    expect(essRes.status).toBe(200);
    expect(essRes.headers.get('content-type')).toContain('image/svg+xml');
    expect(await essRes.text()).toContain('Essentials icon');

    const homeRes = await app.request('https://btl.dpdns.org/', {}, autoEnv);
    expect(homeRes.status).toBe(200);
    const homeHtml = await homeRes.text();
    expect(homeHtml).toMatch(/href="\/favicon\.svg\?v=\d+"/);
    expect(homeHtml).toMatch(/href="\/favicon-dark\.png\?v=\d+" media="\(prefers-color-scheme: dark\)"/);
    expect(homeHtml).toMatch(/href="\/favicon-light\.png\?v=\d+" media="\(prefers-color-scheme: light\)"/);
    expect(homeHtml).toMatch(/rel="apple-touch-icon" href="\/favicon-dark\.png\?v=\d+"/);
    expect(homeHtml).toContain('class="es-logo-glyph"');
    expect(homeHtml).toContain('property="og:title"');
    expect(homeHtml).toContain('Capabilities');
    expect(homeHtml).toContain('Built by balajitechlabs');
    expect(homeHtml).toContain('/assets/avatar.jpg');
    expect(homeHtml).toContain('/assets/banner.jpg');
    expect(homeHtml).toContain('name="twitter:card" content="summary_large_image"');
    expect(homeHtml).toContain('id="es-ico-content_paste"');
    expect(homeHtml).toMatch(/class="es-ico[\s"]/);
    expect(homeHtml).not.toContain('onload=');
    expect(homeHtml).not.toContain('media="print"');
    expect(homeHtml).not.toContain('Material+Symbols+Rounded');
    expect(homeHtml).not.toContain('fonts.googleapis.com');
    expect(homeHtml).toContain('/assets/fonts/google-sans-flex.woff2');
    expect(homeHtml).toContain('BTL-link');
    expect(homeHtml).toContain('data-mono-toggle="1"');
    expect(homeHtml).toContain('id="es-splash"');
    expect(homeHtml).toContain('class="es-page es-splash-pending"');
    expect(homeHtml).toContain('id="es-ripple-canvas"');
    expect(homeHtml).toContain('class="es-marquee-wrap"');
    expect(homeHtml).toContain('class="es-shape-divider"');
    expect(homeHtml).toContain('<html lang="en" class="es-mono">');
    expect(homeHtml).toContain('clipPath id="es-clip-flower"');
    expect(homeHtml).toContain('clipPath id="es-clip-cookie"');
    expect(homeHtml).toContain('clipPath id="es-clip-burst"');
    expect(homeHtml).toContain('class="es-shape-dots"');
    expect(homeHtml).toContain('class="es-dot-band is-b0 is-accent"');
    expect(homeHtml).toContain('class="es-top-github"');
    expect(homeHtml).toContain('https://github.com/balajitechlabs/btl-link');
    expect(homeHtml).toContain('id="es-ico-github"');
    expect(homeHtml).not.toContain('es-top-github-label');
    expect(homeHtml).toContain('class="es-app-pill-card"');
    expect(homeHtml).toContain('https://github.com/sameerasw/essentials');
    expect(homeHtml).toContain('https://rzp.io/rzp/btl-donation');
    expect(homeHtml).toContain('Support Me');
    expect(homeHtml.indexOf('Built by balajitechlabs')).toBeLessThan(homeHtml.indexOf('es-app-pill-card'));
    expect(homeHtml).not.toContain('id="es-liquid-filter"');
    expect(homeRes.headers.get('content-security-policy')).toContain("font-src 'self'");
    expect(homeRes.headers.get('content-security-policy')).toContain("style-src 'self'");
    expect(homeRes.headers.get('content-security-policy')).not.toContain("'unsafe-inline'");
    expect(homeHtml).not.toMatch(/\sstyle="/);
    const cssText = await cssRes.text();
    expect(cssText).toContain('html.es-mono');
    expect(cssText).toContain('es-marquee-ltr');
    expect(cssText).toContain('.es-splash-ready');
    expect(cssText).toContain('view-transition-name: es-ripple-layer');

    const fontRes = await app.request('/assets/fonts/google-sans-flex.woff2', {}, autoEnv);
    expect(fontRes.status).toBe(200);
    expect(fontRes.headers.get('content-type')).toContain('font/woff2');

    const avatarRes = await app.request('/assets/avatar.jpg', {}, autoEnv);
    expect(avatarRes.status).toBe(200);
    expect(avatarRes.headers.get('content-type')).toContain('image/jpeg');

    const bannerRes = await app.request('/assets/banner.jpg', {}, autoEnv);
    expect(bannerRes.status).toBe(200);
    expect(bannerRes.headers.get('content-type')).toContain('image/jpeg');
  });

  it('enforces security hardening: phishing URLs, private IPs, payload size, CSP, and passcode lockout', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv({ DAILY_RATE_LIMIT: '100' });

    // 1. Security headers + strict CSP on HTTPS
    const homeRes = await app.request('https://btl.dpdns.org/', {}, env);
    expect(homeRes.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(homeRes.headers.get('strict-transport-security')).toContain('max-age=31536000');
    expect(homeRes.headers.get('permissions-policy')).toContain('camera=()');

    // 2. Reject embedded credential phishing URLs and private/loopback/metadata IPs
    for (const badUrl of [
      'https://google.com@evil.example',
      'http://127.0.0.1/admin',
      'http://169.254.169.254/latest/meta-data',
      'http://192.168.1.1',
      'http://10.0.0.5',
      'http://[::1]:3000',
    ]) {
      const r = await app.request(
        '/api/shorten',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: badUrl }),
        },
        env,
      );
      expect(r.status).toBe(400);
    }

    // 3. Reject oversized payloads (>16KB)
    const hugeBody = JSON.stringify({ url: 'https://example.com/' + 'a'.repeat(20_000) });
    const hugeRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: hugeBody,
      },
      env,
    );
    expect(hugeRes.status).toBe(413);

    // 4. Passcode brute-force lockout after 10 wrong attempts
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/vault',
          customSlug: 'vault1',
          passcode: '9876',
        }),
      },
      env,
    );

    const ipHeader = {
      'content-type': 'application/x-www-form-urlencoded',
      'cf-connecting-ip': '9.9.9.9',
    };
    for (let i = 0; i < 10; i++) {
      const attempt = await app.request(
        '/vault1',
        { method: 'POST', headers: ipHeader, body: 'passcode=0000' },
        env,
      );
      expect(attempt.status).toBe(401);
    }
    const locked = await app.request(
      '/vault1',
      { method: 'POST', headers: ipHeader, body: 'passcode=9876' },
      env,
    );
    expect(locked.status).toBe(429);
  });

  it('expires once (one-time view) links immediately after first open while shielding preview bots & wrong PINs', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv({ DAILY_RATE_LIMIT: '100' });

    const createRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://secret.example.com/one-time-note',
          expiration: 'once',
          customSlug: 'burn1',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { expiration: string; oneTime: boolean };
    expect(created.expiration).toBe('once');
    expect(created.oneTime).toBe(true);

    // HEAD & preview bots (WhatsApp/Telegram) must NOT consume the one-time link
    const headRes = await app.request('/burn1', { method: 'HEAD' }, env);
    expect(headRes.status).toBe(200);
    const botRes = await app.request('/burn1', { headers: { 'user-agent': 'TelegramBot (like TwitterBot)' } }, env);
    expect(botRes.status).toBe(200);
    expect(await botRes.text()).toContain('ONE-TIME LINK');

    // Inspect (+) hides destination and does NOT burn it
    const inspRes = await app.request('/burn1+', {}, env);
    expect(inspRes.status).toBe(200);
    const inspHtml = await inspRes.text();
    expect(inspHtml).toContain('expires permanently on 1st view');
    expect(inspHtml).not.toContain('one-time-note');

    // 1st real view redirects 302
    const firstOpen = await app.request('/burn1', { headers: { 'user-agent': 'Mozilla/5.0' } }, env);
    expect(firstOpen.status).toBe(302);
    expect(firstOpen.headers.get('location')).toBe('https://secret.example.com/one-time-note');

    // 2nd open returns 404 (expired)
    const secondOpen = await app.request('/burn1', { headers: { 'user-agent': 'Mozilla/5.0' } }, env);
    expect(secondOpen.status).toBe(404);

    // Burned custom alias is immediately free to claim again
    const reclaimRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/reclaimed-after-burn',
          expiration: 'once',
          customSlug: 'burn1',
          passcode: '4321',
        }),
      },
      env,
    );
    expect(reclaimRes.status).toBe(201);

    // Wrong passcode does NOT consume one-time link
    const wrongPin = await app.request(
      '/burn1',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'passcode=0000',
      },
      env,
    );
    expect(wrongPin.status).toBe(401);

    // Correct passcode redirects 302 AND consumes link permanently
    const okPin = await app.request(
      '/burn1',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'passcode=4321',
      },
      env,
    );
    expect(okPin.status).toBe(302);
    expect(okPin.headers.get('location')).toBe('https://example.com/reclaimed-after-burn');

    const afterPin = await app.request('/burn1', {}, env);
    expect(afterPin.status).toBe(404);
  });

  it('enforces safe Upstash database configuration (HTTPS-only + non-empty credentials)', () => {
    expect(() => new UpstashStore(makeEnv({ UPSTASH_REDIS_REST_TOKEN: '' }))).toThrow(
      'Database credentials are not configured.',
    );
    expect(
      () => new UpstashStore(makeEnv({ UPSTASH_REDIS_REST_URL: 'http://insecure.upstash.io' })),
    ).toThrow('Database endpoint must use HTTPS.');
    expect(() => new UpstashStore(makeEnv({ UPSTASH_REDIS_REST_URL: 'not-a-url' }))).toThrow(
      'Database endpoint URL is invalid.',
    );
    expect(() => new UpstashStore(makeEnv())).not.toThrow();
  });

  it('respects dynamic APP_NAME, rejects .arpa SSRF, enforces POST /:slug payload limit, and handles DB failure gracefully', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const customEnv = makeEnv({ APP_NAME: 'CUSTOM DROP', BASE_DOMAIN: 'https://go.custom.dev' });

    const home = await app.request('https://go.custom.dev/', {}, customEnv);
    expect(home.status).toBe(200);
    const html = await home.text();
    expect(html).toContain('CUSTOM DROP · Expiring Shortener');
    expect(html).toContain('CUSTOM DROP Studio');
    expect(html).not.toContain('BTL-link');

    const arpaRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'http://localhost.arpa/internal' }),
      },
      customEnv,
    );
    expect(arpaRes.status).toBe(400);

    const bigUnlock = await app.request(
      '/any-slug',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ passcode: 'a'.repeat(20_000) }),
      },
      customEnv,
    );
    expect(bigUnlock.status).toBe(413);

    const brokenApp = createApp(() => {
      throw new Error('secret-token-should-never-leak');
    });
    const dbDownRes = await brokenApp.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com' }),
      },
      customEnv,
    );
    expect(dbDownRes.status).toBe(503);
    const dbDownBody = await dbDownRes.text();
    expect(dbDownBody).not.toContain('secret-token-should-never-leak');
  });

  it('encrypts non-passcode links with DATA_ENCRYPTION_KEY (HKDF), blocks AAD tampering, and provides themed error fallbacks', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const encEnv = makeEnv({ DATA_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef' });

    const createRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://private.example.com/report', customSlug: 'enc1' }),
      },
      encEnv,
    );
    expect(createRes.status).toBe(201);

    const stored = await store.getLink('link:enc1');
    expect(stored?.url).toBe('');
    expect(stored?.encrypted?.alg).toBe('AES-256-GCM+HKDF-SHA256');
    expect(JSON.stringify(stored)).not.toContain('private.example.com');

    // Normal open decrypts & redirects cleanly
    const okGet = await app.request('/enc1', {}, encEnv);
    expect(okGet.status).toBe(302);
    expect(okGet.headers.get('location')).toBe('https://private.example.com/report');

    // Copying ciphertext to another slug fails AAD check safely with 503 ErrorPage
    if (stored) {
      await store.setLinkIfAbsent('link:tampered', stored, 600);
    }
    const tamperedGet = await app.request('/tampered', {}, encEnv);
    expect(tamperedGet.status).toBe(503);
    expect(await tamperedGet.text()).toContain('DECRYPTION ERROR');

    // Missing DATA_ENCRYPTION_KEY fails safely with 503 ErrorPage
    const missingKeyGet = await app.request('/enc1', {}, makeEnv());
    expect(missingKeyGet.status).toBe(503);
    expect(await missingKeyGet.text()).toContain('DECRYPTION ERROR');

    // Unknown nested route returns themed 404 HTML page (not plain text)
    const nested404 = await app.request('/nested/unknown/path', {}, encEnv);
    expect(nested404.status).toBe(404);
    expect(await nested404.text()).toContain('PAGE NOT FOUND');

    // Broken DB still serves themed fallback homepage & 503 /api/health
    const brokenApp = createApp(() => {
      throw new Error('redis-down-internal-secret');
    });
    const fallbackHome = await brokenApp.request('https://btl.dpdns.org/', {}, encEnv);
    expect(fallbackHome.status).toBe(200);
    const fallbackHtml = await fallbackHome.text();
    expect(fallbackHtml).toContain('Database connection is temporarily unavailable');
    expect(fallbackHtml).not.toContain('redis-down-internal-secret');

    const healthDown = await brokenApp.request('https://btl.dpdns.org/api/health', {}, encEnv);
    expect(healthDown.status).toBe(503);
    const healthJson = (await healthDown.json()) as { ok: boolean; database: string };
    expect(healthJson.ok).toBe(false);
    expect(healthJson.database).toBe('unavailable');
  });

  it('validates custom aliases via GET /api/alias/:slug, never overwrites active aliases, and allows claim after expiry', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();

    // Available initially
    const freeRes = await app.request('/api/alias/mytag', {}, env);
    expect(freeRes.status).toBe(200);
    expect(await freeRes.json()).toEqual({ available: true, slug: 'mytag' });

    // Reserved alias rejected cleanly
    const resCheck = await app.request('/api/alias/admin', {}, env);
    expect(resCheck.status).toBe(200);
    const resJson = (await resCheck.json()) as { available: boolean; reason: string };
    expect(resJson.available).toBe(false);
    expect(resJson.reason).toBe('reserved');

    // Create active alias
    const create1 = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://first.example.com/keep-me',
          expiration: '24h',
          customSlug: 'mytag',
        }),
      },
      env,
    );
    expect(create1.status).toBe(201);

    // Live check reports taken while active
    const takenCheck = await app.request('/api/alias/mytag', {}, env);
    const takenJson = (await takenCheck.json()) as { available: boolean; reason: string; error: string };
    expect(takenJson.available).toBe(false);
    expect(takenJson.reason).toBe('taken');
    expect(takenJson.error).toContain('cannot be overwritten');

    // Duplicate creation fails 409 and MUST NOT overwrite the active URL
    const createDup = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://attacker.example.com/overwrite-attempt',
          expiration: '24h',
          customSlug: 'mytag',
        }),
      },
      env,
    );
    expect(createDup.status).toBe(409);

    const checkOriginal = await app.request('/mytag', {}, env);
    expect(checkOriginal.status).toBe(302);
    expect(checkOriginal.headers.get('location')).toBe('https://first.example.com/keep-me');

    // After expiration, alias becomes available again
    store.advanceSeconds(86_400);
    const freeAgain = await app.request('/api/alias/mytag', {}, env);
    expect(await freeAgain.json()).toEqual({ available: true, slug: 'mytag' });
  });

  it('tracks clicks inside organized Redis Hashes (stats:clicks, stats:totals, stats:daily) and resets on reclaim', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();
    const dayKey = `stats:daily:${new Date(store.nowMs).toISOString().slice(0, 10)}`;

    // Create normal + once link
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/tracked', expiration: '24h', customSlug: 'trk1' }),
      },
      env,
    );
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/once', expiration: 'once', customSlug: 'trk2' }),
      },
      env,
    );

    // Trigger 2 normal clicks + 1 once burn
    expect((await app.request('/trk1', {}, env)).status).toBe(302);
    expect((await app.request('/trk1', {}, env)).status).toBe(302);
    expect((await app.request('/trk2', {}, env)).status).toBe(302);

    expect(await store.getClicks('trk1')).toBe(2);
    expect(await store.getClicks('trk2')).toBe(0);
    expect(await store.getHashStats('stats:clicks')).toEqual({ trk1: 2 });
    expect(await store.getHashStats('stats:totals')).toEqual({
      created: 2,
      redirects: 3,
      once_burned: 1,
    });
    expect(await store.getHashStats(dayKey)).toEqual({
      created: 2,
      clicks: 3,
      'slug:trk1': 2,
      burned: 1,
    });

    // When trk1 expires and is reclaimed, stats:clicks resets to 0 cleanly
    store.advanceSeconds(86_400);
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/reborn', expiration: '24h', customSlug: 'trk1' }),
      },
      env,
    );
    expect(await store.getClicks('trk1')).toBe(0);

    // Daily stats bucket auto-cleans after 8 days
    store.advanceSeconds(8 * 86_400);
    expect(await store.getHashStats(dayKey)).toEqual({});
  });

  it('serves deterministic ETags (304 Not Modified), enforces global PIN lockouts, and rejects inline styles', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv({ DAILY_RATE_LIMIT: '100' });

    const cssFirst = await app.request('/assets/styles.css', {}, env);
    expect(cssFirst.status).toBe(200);
    const etag = cssFirst.headers.get('etag');
    expect(etag).toBeTruthy();

    const cssNotModified = await app.request(
      '/assets/styles.css',
      { headers: { 'if-none-match': etag! } },
      env,
    );
    expect(cssNotModified.status).toBe(304);

    // Distributed PIN brute-force protection locks slug globally across rotating IPs after 50 wrong guesses
    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/dist-vault',
          customSlug: 'dist1',
          passcode: 'secret42',
        }),
      },
      env,
    );

    for (let i = 0; i < 50; i++) {
      const attempt = await app.request(
        '/dist1',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            'cf-connecting-ip': `203.0.113.${i + 1}`,
          },
          body: 'passcode=wrong',
        },
        env,
      );
      expect(attempt.status).toBe(401);
    }

    const blockedEvenOnFreshIp = await app.request(
      '/dist1',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'cf-connecting-ip': '203.0.113.250',
        },
        body: 'passcode=secret42',
      },
      env,
    );
    expect(blockedEvenOnFreshIp.status).toBe(429);

    const notFoundHtml = await (await app.request('/missing-slug-check', {}, env)).text();
    expect(notFoundHtml).not.toMatch(/\sstyle="/);
  });

  it('supports creator-only database deletion via deleteToken and blocks unauthorized DELETE requests', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();

    const createRes = await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
        body: JSON.stringify({
          url: 'https://example.com/delete-me',
          expiration: '24h',
          customSlug: 'removable',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { slug: string; deleteToken: string };
    expect(typeof created.deleteToken).toBe('string');
    expect(created.deleteToken.length).toBeGreaterThan(16);

    const saved = await store.getLink('link:removable');
    expect(saved?.deleteTokenHash).toBeTruthy();
    expect(saved?.deleteTokenHash).not.toBe(created.deleteToken);

    const noTokenDel = await app.request(
      '/api/links/removable',
      { method: 'DELETE', headers: { 'cf-connecting-ip': '203.0.113.11' } },
      env,
    );
    expect(noTokenDel.status).toBe(403);

    const wrongTokenDel = await app.request(
      '/api/links/removable',
      {
        method: 'DELETE',
        headers: { 'x-delete-token': 'wrong-token', 'cf-connecting-ip': '203.0.113.12' },
      },
      env,
    );
    expect(wrongTokenDel.status).toBe(403);
    expect((await app.request('/removable', {}, env)).status).toBe(302);

    const validDel = await app.request(
      '/api/links/removable',
      {
        method: 'DELETE',
        headers: { 'x-delete-token': created.deleteToken, 'cf-connecting-ip': '203.0.113.10' },
      },
      env,
    );
    expect(validDel.status).toBe(200);
    expect(await store.getLink('link:removable')).toBeNull();
    expect((await app.request('/removable', {}, env)).status).toBe(404);

    const secondDel = await app.request(
      '/api/links/removable',
      {
        method: 'DELETE',
        headers: { 'x-delete-token': created.deleteToken, 'cf-connecting-ip': '203.0.113.10' },
      },
      env,
    );
    expect(secondDel.status).toBe(404);
  });

  it('reports active vs consumed once-link statuses via POST /api/links/status without burning active links', async () => {
    const store = new InMemoryRedisStore();
    const app = createApp(() => store);
    const env = makeEnv();

    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/once-live', expiration: 'once', customSlug: 'once-live' }),
      },
      env,
    );

    await app.request(
      '/api/shorten',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/once-used', expiration: 'once', customSlug: 'once-used' }),
      },
      env,
    );
    expect((await app.request('/once-used', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } }, env)).status).toBe(302);

    const statusRes = await app.request(
      '/api/links/status',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slugs: ['once-live', 'once-used', 'missing'] }),
      },
      env,
    );
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as { statuses: Record<string, { active: boolean }> };
    expect(statusJson.statuses['once-live']?.active).toBe(true);
    expect(statusJson.statuses['once-used']?.active).toBe(false);
    expect(statusJson.statuses.missing?.active).toBe(false);

    // Status probe must NOT consume the still-active one-time link
    expect((await app.request('/once-live', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } }, env)).status).toBe(302);
  });
});
