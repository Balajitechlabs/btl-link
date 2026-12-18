import type { EncryptedPayload } from './core/crypto';

/** Supported expiration duration keys (`once` deletes immediately on 1st open, max 24h TTL). */
export type ExpirationKey = 'once' | '24h' | '48h' | '7d';

/** Cloudflare Workers environment variables and encrypted secrets. */
export interface Env {
  UPSTASH_REDIS_REST_URL: string;
  UPSTASH_REDIS_REST_TOKEN: string;
  /** Optional 16+ char secret enabling AES-256-GCM encryption at rest even for non-passcode links. */
  DATA_ENCRYPTION_KEY?: string;
  BASE_DOMAIN?: string;
  APP_NAME?: string;
  APP_TAGLINE?: string;
  AUTHOR_NAME?: string;
  AUTHOR_URL?: string;
  REPO_URL?: string;
  THEME_ACCENT_LIGHT?: string;
  THEME_ACCENT_DARK?: string;
  COMPANION_URL?: string;
  COMPANION_REPO_URL?: string;
  COMPANION_TITLE?: string;
  COMPANION_SUBTITLE?: string;
  SUPPORT_URL?: string;
  LOCKDOWN_MODE?: string;
  DAILY_RATE_LIMIT?: string;
  MAX_URL_LENGTH?: string;
  MAX_SLUG_LENGTH?: string;
  DEFAULT_SLUG_LENGTH?: string;
  RESERVED_SLUGS?: string;
}

/** Link record persisted inside Redis under `link:<slug>`. */
export interface StoredLink {
  /** Empty string when encrypted at rest (`encrypted` field populated). */
  url: string;
  encrypted?: EncryptedPayload;
  expiration: ExpirationKey;
  createdAt: number;
  expiresAt: number;
  oneTime?: boolean;
  /** Legacy v1 SHA-256 digest retained only for backward compatibility. */
  passcodeHash?: string;
  /** Per-slug salted SHA-256 digest authorizing creator-only deletion via DELETE /api/links/:slug. */
  deleteTokenHash?: string;
}

/** Storage abstraction implemented by UpstashStore (prod) and InMemoryRedisStore (tests). */
export interface RedisStore {
  setLinkIfAbsent(key: string, value: StoredLink, ttlSeconds: number): Promise<boolean>;
  getLink(key: string): Promise<StoredLink | null>;
  consumeLink(key: string): Promise<StoredLink | null>;
  deleteKeys(...keys: string[]): Promise<void>;
  recordLinkCreated(slug: string): Promise<void>;
  incrementClicks(slug: string): Promise<void>;
  recordBurnedLink(slug: string): Promise<void>;
  getClicks(slug: string): Promise<number>;
  getHashStats(key: string): Promise<Record<string, number>>;
  incrementDailyCounter(key: string, ttlSeconds: number): Promise<number>;
  getCounter(key: string): Promise<number>;
  getString(key: string): Promise<string | null>;
}
