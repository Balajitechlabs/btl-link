import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'btl-shortener',
    compatibilityDate: '2026-12-08',
    entrypoint: './src/worker.ts',
    // Replace with your own custom domain before deploying
    domains: ['btl.dpdns.org'],
    observability: {
      enabled: true,
    },
    env: {
      // "auto" derives origin dynamically from request.url (works both locally and in production)
      BASE_DOMAIN: bindings.text('auto'),
      LOCKDOWN_MODE: bindings.text('false'),
      DAILY_RATE_LIMIT: bindings.text('50'),
      UPSTASH_REDIS_REST_URL: bindings.secret(),
      UPSTASH_REDIS_REST_TOKEN: bindings.secret(),
      DATA_ENCRYPTION_KEY: bindings.secret(),
    },
  },
});
