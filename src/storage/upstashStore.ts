import { Redis } from '@upstash/redis/cloudflare';
import type { Env, RedisStore, StoredLink } from '../types';

const DAILY_STATS_TTL_SECONDS = 8 * 86_400; // 8 days (covers max 7d link lifetime + 1d buffer)

/**
 * Upstash Redis REST storage adapter.
 *
 * Organized key namespaces:
 * - `link:<slug>`                  Encrypted link payload (`STRING` JSON with exact EX TTL)
 * - `stats:clicks`                 Organized `HASH` mapping active `<slug> -> click count`
 * - `stats:totals`                 Global summary `HASH` (`created`, `redirects`, `once_burned`)
 * - `stats:daily:<yyyy-mm-dd>`     Per-day analytics `HASH` (8-day TTL auto-cleanup)
 * - `rl:<ip>:<yyyy-mm-dd>`         Daily link creation limiter per IP (`STRING`, 24h TTL)
 * - `rl:global:<yyyy-mm-dd>`       Daily global creation circuit breaker (`STRING`, 24h TTL)
 * - `pf:<ip>:<slug>`               Failed passcode lockout counter per IP & slug (`STRING`, 15m TTL)
 * - `pf:slug:<slug>`               Global failed passcode lockout counter per slug (`STRING`, 15m TTL)
 * - `config:lockdown`              Optional runtime kill-switch flag ("true" / "1")
 */
export class UpstashStore implements RedisStore {
  private readonly redis: Redis;

  constructor(env: Env) {
    const restUrl = env.UPSTASH_REDIS_REST_URL?.trim();
    const restToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();

    if (!restUrl || !restToken) {
      throw new Error('Database credentials are not configured.');
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(restUrl);
    } catch {
      throw new Error('Database endpoint URL is invalid.');
    }

    if (parsedUrl.protocol !== 'https:') {
      throw new Error('Database endpoint must use HTTPS.');
    }

    this.redis = new Redis({
      url: parsedUrl.toString().replace(/\/+$/, ''),
      token: restToken,
    });
  }

  private todayKey(): string {
    return `stats:daily:${new Date().toISOString().slice(0, 10)}`;
  }

  private parseStoredLink(raw: StoredLink | string | null): StoredLink | null {
    if (!raw) return null;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as StoredLink;
      } catch {
        return null;
      }
    }
    return raw;
  }

  async setLinkIfAbsent(key: string, value: StoredLink, ttlSeconds: number): Promise<boolean> {
    const result = await this.redis.set(key, JSON.stringify(value), {
      ex: ttlSeconds,
      nx: true,
    });
    return result === 'OK';
  }

  async getLink(key: string): Promise<StoredLink | null> {
    const raw = await this.redis.get<StoredLink | string>(key);
    return this.parseStoredLink(raw);
  }

  async consumeLink(key: string): Promise<StoredLink | null> {
    const raw = await this.redis.getdel<StoredLink | string>(key);
    return this.parseStoredLink(raw);
  }

  async deleteKeys(...keys: string[]): Promise<void> {
    const nonEmpty = keys.filter(Boolean);
    if (nonEmpty.length > 0) {
      await this.redis.del(...nonEmpty);
    }
  }

  async recordLinkCreated(slug: string): Promise<void> {
    const dailyKey = this.todayKey();
    const pipeline = this.redis.pipeline();
    pipeline.hdel('stats:clicks', slug);
    pipeline.del(`clicks:${slug}`);
    pipeline.hincrby('stats:totals', 'created', 1);
    pipeline.hincrby(dailyKey, 'created', 1);
    pipeline.expire(dailyKey, DAILY_STATS_TTL_SECONDS);
    await pipeline.exec();
  }

  async incrementClicks(slug: string): Promise<void> {
    const dailyKey = this.todayKey();
    const pipeline = this.redis.pipeline();
    pipeline.hincrby('stats:clicks', slug, 1);
    pipeline.hincrby('stats:totals', 'redirects', 1);
    pipeline.hincrby(dailyKey, 'clicks', 1);
    pipeline.hincrby(dailyKey, `slug:${slug}`, 1);
    pipeline.expire(dailyKey, DAILY_STATS_TTL_SECONDS);
    await pipeline.exec();
  }

  async recordBurnedLink(slug: string): Promise<void> {
    const dailyKey = this.todayKey();
    const pipeline = this.redis.pipeline();
    pipeline.hdel('stats:clicks', slug);
    pipeline.del(`clicks:${slug}`);
    pipeline.hincrby('stats:totals', 'once_burned', 1);
    pipeline.hincrby('stats:totals', 'redirects', 1);
    pipeline.hincrby(dailyKey, 'clicks', 1);
    pipeline.hincrby(dailyKey, 'burned', 1);
    pipeline.expire(dailyKey, DAILY_STATS_TTL_SECONDS);
    await pipeline.exec();
  }

  async getClicks(slug: string): Promise<number> {
    const hashVal = await this.redis.hget<number | string>('stats:clicks', slug);
    if (hashVal !== null && hashVal !== undefined) {
      const parsed = Number(hashVal);
      if (Number.isFinite(parsed)) return parsed;
    }
    // Backward-compatible fallback for active links created before Hash analytics migration
    const legacyVal = await this.redis.get<number>(`clicks:${slug}`);
    return typeof legacyVal === 'number' ? legacyVal : 0;
  }

  async getHashStats(key: string): Promise<Record<string, number>> {
    const raw = await this.redis.hgetall<Record<string, number | string>>(key);
    if (!raw) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) {
      const n = Number(v);
      if (Number.isFinite(n)) out[k] = n;
    }
    return out;
  }

  async incrementDailyCounter(key: string, ttlSeconds: number): Promise<number> {
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, ttlSeconds);
    }
    return count;
  }

  async getCounter(key: string): Promise<number> {
    const val = await this.redis.get<number>(key);
    return typeof val === 'number' ? val : 0;
  }

  async getString(key: string): Promise<string | null> {
    const val = await this.redis.get<unknown>(key);
    if (val === null || val === undefined) return null;
    return String(val);
  }
}
