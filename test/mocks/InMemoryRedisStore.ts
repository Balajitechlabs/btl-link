import type { RedisStore, StoredLink } from '../../src/types';

const DAILY_STATS_TTL_SECONDS = 8 * 86_400;

/**
 * Deterministic in-memory implementation of `RedisStore` supporting exact-second TTL expiration,
 * atomic `consumeLink` (`GETDEL`), and organized Redis Hash analytics (`stats:clicks`, `stats:totals`,
 * `stats:daily:<day>`).
 */
export class InMemoryRedisStore implements RedisStore {
  nowMs = 1_700_000_000_000;
  private links = new Map<string, { value: StoredLink; expiresAtMs: number }>();
  private strings = new Map<string, { value: string; expiresAtMs: number }>();
  private counters = new Map<string, { value: number; expiresAtMs: number }>();
  private hashes = new Map<string, { fields: Map<string, number>; expiresAtMs: number }>();

  private todayKey(): string {
    return `stats:daily:${new Date(this.nowMs).toISOString().slice(0, 10)}`;
  }

  private incrHash(key: string, field: string, delta: number, ttlSeconds = 0) {
    let entry = this.hashes.get(key);
    if (!entry || (entry.expiresAtMs > 0 && entry.expiresAtMs <= this.nowMs)) {
      entry = {
        fields: new Map(),
        expiresAtMs: ttlSeconds > 0 ? this.nowMs + ttlSeconds * 1000 : 0,
      };
      this.hashes.set(key, entry);
    } else if (ttlSeconds > 0) {
      entry.expiresAtMs = this.nowMs + ttlSeconds * 1000;
    }
    entry.fields.set(field, (entry.fields.get(field) ?? 0) + delta);
  }

  private delHashField(key: string, field: string) {
    const entry = this.hashes.get(key);
    if (entry) entry.fields.delete(field);
  }

  advanceSeconds(sec: number) {
    this.nowMs += sec * 1000;
    for (const [k, v] of this.links) {
      if (v.expiresAtMs <= this.nowMs) this.links.delete(k);
    }
    for (const [k, v] of this.counters) {
      if (v.expiresAtMs <= this.nowMs) this.counters.delete(k);
    }
    for (const [k, v] of this.strings) {
      if (v.expiresAtMs > 0 && v.expiresAtMs <= this.nowMs) this.strings.delete(k);
    }
    for (const [k, v] of this.hashes) {
      if (v.expiresAtMs > 0 && v.expiresAtMs <= this.nowMs) this.hashes.delete(k);
    }
  }

  setString(key: string, value: string, ttlSeconds = 0) {
    this.strings.set(key, {
      value,
      expiresAtMs: ttlSeconds > 0 ? this.nowMs + ttlSeconds * 1000 : 0,
    });
  }

  async setLinkIfAbsent(key: string, value: StoredLink, ttlSeconds: number): Promise<boolean> {
    const existing = this.links.get(key);
    if (existing && existing.expiresAtMs > this.nowMs) {
      return false;
    }
    this.links.set(key, { value, expiresAtMs: this.nowMs + ttlSeconds * 1000 });
    return true;
  }

  async getLink(key: string): Promise<StoredLink | null> {
    const entry = this.links.get(key);
    if (!entry || entry.expiresAtMs <= this.nowMs) {
      this.links.delete(key);
      return null;
    }
    return entry.value;
  }

  async consumeLink(key: string): Promise<StoredLink | null> {
    const value = await this.getLink(key);
    if (value) this.links.delete(key);
    return value;
  }

  async deleteKeys(...keys: string[]): Promise<void> {
    for (const k of keys) {
      this.links.delete(k);
      this.counters.delete(k);
      this.strings.delete(k);
      this.hashes.delete(k);
    }
  }

  async recordLinkCreated(slug: string): Promise<void> {
    this.delHashField('stats:clicks', slug);
    this.counters.delete(`clicks:${slug}`);
    this.incrHash('stats:totals', 'created', 1);
    this.incrHash(this.todayKey(), 'created', 1, DAILY_STATS_TTL_SECONDS);
  }

  async incrementClicks(slug: string): Promise<void> {
    const dailyKey = this.todayKey();
    this.incrHash('stats:clicks', slug, 1);
    this.incrHash('stats:totals', 'redirects', 1);
    this.incrHash(dailyKey, 'clicks', 1, DAILY_STATS_TTL_SECONDS);
    this.incrHash(dailyKey, `slug:${slug}`, 1, DAILY_STATS_TTL_SECONDS);
  }

  async recordBurnedLink(slug: string): Promise<void> {
    const dailyKey = this.todayKey();
    this.delHashField('stats:clicks', slug);
    this.counters.delete(`clicks:${slug}`);
    this.incrHash('stats:totals', 'once_burned', 1);
    this.incrHash('stats:totals', 'redirects', 1);
    this.incrHash(dailyKey, 'clicks', 1, DAILY_STATS_TTL_SECONDS);
    this.incrHash(dailyKey, 'burned', 1, DAILY_STATS_TTL_SECONDS);
  }

  async getClicks(slug: string): Promise<number> {
    const entry = this.hashes.get('stats:clicks');
    if (entry && entry.fields.has(slug)) {
      return entry.fields.get(slug) ?? 0;
    }
    return this.getCounter(`clicks:${slug}`);
  }

  async getHashStats(key: string): Promise<Record<string, number>> {
    const entry = this.hashes.get(key);
    if (!entry || (entry.expiresAtMs > 0 && entry.expiresAtMs <= this.nowMs)) {
      return {};
    }
    return Object.fromEntries(entry.fields.entries());
  }

  async incrementDailyCounter(key: string, ttlSeconds: number): Promise<number> {
    const entry = this.counters.get(key);
    if (!entry || entry.expiresAtMs <= this.nowMs) {
      this.counters.set(key, { value: 1, expiresAtMs: this.nowMs + ttlSeconds * 1000 });
      return 1;
    }
    entry.value += 1;
    return entry.value;
  }

  async getCounter(key: string): Promise<number> {
    const entry = this.counters.get(key);
    if (!entry || entry.expiresAtMs <= this.nowMs) return 0;
    return entry.value;
  }

  async getString(key: string): Promise<string | null> {
    const entry = this.strings.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs > 0 && entry.expiresAtMs <= this.nowMs) {
      this.strings.delete(key);
      return null;
    }
    return entry.value;
  }
}
