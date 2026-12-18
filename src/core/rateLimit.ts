import type { RedisStore } from '../types';

export const GLOBAL_DAILY_MULTIPLIER = 100;
export const MIN_GLOBAL_DAILY_LIMIT = 2000;

/**
 * Enforces both per-IP and global daily link-creation quotas using UTC calendar-day
 * Redis counters so distributed IP floods cannot exhaust storage.
 */
export async function isRateLimited(
  store: RedisStore,
  ip: string,
  maxPerDay: number,
  maxGlobalPerDay = Math.max(MIN_GLOBAL_DAILY_LIMIT, maxPerDay * GLOBAL_DAILY_MULTIPLIER),
): Promise<boolean> {
  if (maxPerDay <= 0) return false;
  const utcDay = new Date().toISOString().slice(0, 10);
  const [ipCount, globalCount] = await Promise.all([
    store.incrementDailyCounter(`rl:${ip}:${utcDay}`, 86_400),
    store.incrementDailyCounter(`rl:global:${utcDay}`, 86_400),
  ]);
  return ipCount > maxPerDay || globalCount > maxGlobalPerDay;
}
