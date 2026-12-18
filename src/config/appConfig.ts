import type { Env, ExpirationKey } from '../types';

export interface ExpirationSpec {
  key: ExpirationKey;
  label: string;
  title: string;
  seconds: number;
  icon: string;
}

/** Supported expiration presets; permanent links are disabled. */
export const EXPIRATION_SPECS: readonly ExpirationSpec[] = [
  { key: '24h', label: '24h', title: '24 Hours', seconds: 86_400, icon: 'today' },
  { key: '48h', label: '48h', title: '48 Hours', seconds: 172_800, icon: 'date_range' },
  { key: '7d', label: '7d', title: '7 Days', seconds: 604_800, icon: 'event_upcoming' },
  {
    key: 'once',
    label: 'Once',
    title: 'One-Time View (expires after 1 open · max 24h)',
    seconds: 86_400,
    icon: 'local_fire_department',
  },
];

export const EXPIRATION_MAP: Record<ExpirationKey, ExpirationSpec> = {
  '24h': EXPIRATION_SPECS[0],
  '48h': EXPIRATION_SPECS[1],
  '7d': EXPIRATION_SPECS[2],
  once: EXPIRATION_SPECS[3],
};

/** Aliases reserved to protect system routes and admin paths. */
export const DEFAULT_RESERVATIONS = [
  'api',
  'admin',
  'administrator',
  'health',
  'status',
  'docs',
  'login',
  'logout',
  'signup',
  'register',
  'dashboard',
  'settings',
  'privacy',
  'terms',
  'about',
  'contact',
  'robots.txt',
  'favicon.ico',
  'sitemap.xml',
  'manifest.json',
  '.well-known',
  '_next',
  'static',
  'assets',
  'shorten',
  'unlock',
  'root',
  'system',
  'null',
  'undefined',
] as const;

/** Common analytics query parameters stripped when tracking-cleaner is enabled. */
export const TRACKING_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'dclid',
  'igshid',
  'si',
  'ref',
  'ref_src',
  'feature',
  '_ga',
  '_gl',
  'mc_cid',
  'mc_eid',
  'yclid',
  'mkt_tok',
  'trk',
] as const;

export interface AppConfig {
  baseDomain: string;
  appName: string;
  appTagline: string;
  authorName: string;
  authorUrl: string;
  repoUrl: string;
  themeAccentLight: string;
  themeAccentDark: string;
  companionUrl: string;
  companionRepoUrl: string;
  companionTitle: string;
  companionSubtitle: string;
  supportUrl: string;
  lockdownEnv: boolean;
  dailyRateLimit: number;
  maxUrlLength: number;
  maxSlugLength: number;
  defaultSlugLength: number;
  reservedAliases: Set<string>;
}

function parsePositiveInt(raw: string | undefined, fallback: number, min = 0): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return parsed;
}

function sanitizeCssColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

/** Converts Worker environment bindings and request URL into a normalized AppConfig. */
export function resolveAppConfig(env: Partial<Env> | undefined, requestUrl: string): AppConfig {
  const safeEnv = env ?? {};
  const requestOrigin = new URL(requestUrl).origin;
  const configuredDomain = safeEnv.BASE_DOMAIN?.trim().replace(/\/+$/, '');
  const baseDomain =
    configuredDomain && configuredDomain.toLowerCase() !== 'auto'
      ? configuredDomain
      : requestOrigin;

  const reservedAliases = new Set<string>(DEFAULT_RESERVATIONS);
  if (safeEnv.RESERVED_SLUGS) {
    for (const part of safeEnv.RESERVED_SLUGS.split(',')) {
      const clean = part.trim().toLowerCase();
      if (clean) reservedAliases.add(clean);
    }
  }

  const appName = safeEnv.APP_NAME?.trim() || 'BTL-link';

  return {
    baseDomain,
    appName,
    appTagline:
      safeEnv.APP_TAGLINE?.trim() ||
      `Auto-expiring short links for ${appName}. Pick Once (1-view), 24h, 48h, or 7d; expired aliases unlock to the exact second.`,
    authorName: safeEnv.AUTHOR_NAME?.trim() || 'balajitechlabs',
    authorUrl: safeEnv.AUTHOR_URL?.trim() || 'https://github.com/balajitechlabs',
    repoUrl: safeEnv.REPO_URL?.trim() || 'https://github.com/balajitechlabs/btl-link',
    themeAccentLight: sanitizeCssColor(safeEnv.THEME_ACCENT_LIGHT, '#226655'),
    themeAccentDark: sanitizeCssColor(safeEnv.THEME_ACCENT_DARK, '#48febd'),
    companionUrl: safeEnv.COMPANION_URL?.trim() || 'https://sameerasw.com/essentials',
    companionRepoUrl: safeEnv.COMPANION_REPO_URL?.trim() || 'https://github.com/sameerasw/essentials',
    companionTitle: safeEnv.COMPANION_TITLE?.trim() || 'Essentials for Android',
    companionSubtitle:
      safeEnv.COMPANION_SUBTITLE?.trim() ||
      'Shorten URLs straight from the Quick Settings tile & link sheet',
    supportUrl: safeEnv.SUPPORT_URL?.trim() || 'https://rzp.io/rzp/btl-donation',
    lockdownEnv: safeEnv.LOCKDOWN_MODE?.trim().toLowerCase() === 'true',
    dailyRateLimit: parsePositiveInt(safeEnv.DAILY_RATE_LIMIT, 50, 0),
    maxUrlLength: parsePositiveInt(safeEnv.MAX_URL_LENGTH, 2048, 64),
    maxSlugLength: parsePositiveInt(safeEnv.MAX_SLUG_LENGTH, 32, 4),
    defaultSlugLength: parsePositiveInt(safeEnv.DEFAULT_SLUG_LENGTH, 6, 4),
    reservedAliases,
  };
}
