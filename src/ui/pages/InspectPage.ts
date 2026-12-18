import type { AppConfig } from '../../config/appConfig';
import { isLinkPasscodeProtected } from '../../core/crypto';
import { formatRemainingTime } from '../../core/slugRules';
import type { StoredLink } from '../../types';
import { renderActionCard } from '../components/ActionCard';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { renderPageShell } from '../components/PageShell';
import { renderQrModal } from '../components/QrModal';
import { escapeHtml } from '../html';

export function renderInspectPage(params: {
  slug: string;
  data: StoredLink;
  clicks: number;
  config: AppConfig;
  resolvedUrl?: string | null;
}): string {
  const { slug, data, clicks, config, resolvedUrl } = params;
  const cleanBase = config.baseDomain.replace(/\/+$/, '');
  const shortUrl = `${cleanBase}/${slug}`;
  const remaining = formatRemainingTime(data.expiresAt);
  const expiresIso = new Date(data.expiresAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const protectedWithPin = isLinkPasscodeProtected(data);

  const destinationDisplay = protectedWithPin
    ? 'Encrypted (AES-256-GCM · passcode required)'
    : data.oneTime
      ? 'Hidden (expires permanently on 1st view)'
      : escapeHtml(resolvedUrl || data.url || 'Encrypted destination');
  const pillLabel = data.oneTime
    ? `1-View · ${escapeHtml(remaining)} max`
    : `${escapeHtml(remaining)} left`;
  const expiresLabel = data.oneTime
    ? `After 1st open (max ${escapeHtml(expiresIso)})`
    : `${escapeHtml(expiresIso)} (${escapeHtml(data.expiration)})`;

  return renderPageShell(
    `Inspect /${slug} · ${config.appName}`,
    config,
    `<section class="es-hero is-compact">
      ${renderInteractiveBrandLogo('inspect')}
      <h1 class="es-hero-title is-sub">LINK INSPECTOR</h1>
      <span class="es-author-pill">
        <span class="es-live-dot"></span>
        <span id="inspect-countdown" data-exp="${data.expiresAt}" data-onetime="${data.oneTime ? '1' : '0'}">${pillLabel}</span>
      </span>
    </section>

    <main class="es-studio">
      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-key">Short Link</div>
          <div class="meta-val is-short">${escapeHtml(shortUrl)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-key">Destination</div>
          <div class="meta-val">${destinationDisplay}</div>
        </div>
        <div class="meta-item">
          <div class="meta-key">Expires At</div>
          <div class="meta-val">${expiresLabel}</div>
        </div>
        <div class="meta-item">
          <div class="meta-key">Total Clicks</div>
          <div class="meta-val">${clicks}</div>
        </div>
      </div>

      <a class="es-btn es-btn-primary" href="/${encodeURIComponent(slug)}">
        ${renderIcon(protectedWithPin ? 'lock_open' : 'open_in_new', '', 20)}
        <span>${protectedWithPin ? 'Unlock Protected Link' : 'Continue to Destination'}</span>
      </a>

      <div id="inspect-actions" data-short-url="${escapeHtml(shortUrl)}" class="es-btn-group cols-2">
        <button type="button" id="inspect-copy-btn" class="es-btn-group-item">
          ${renderIcon('content_copy', '', 18)}<span>Copy Short Link</span>
        </button>
        <button type="button" id="inspect-qr-btn" class="es-btn-group-item">
          ${renderIcon('qr_code_2', '', 18)}<span>QR Code</span>
        </button>
      </div>
    </main>

    ${renderQrModal()}

    <div class="es-cards-stack">
      ${renderActionCard({
        href: '/',
        title: 'Create another temporary link',
        subtitle: `Back to ${cleanBase.replace(/^https?:\/\//i, '')}`,
        media: { kind: 'icon', name: 'add_link' },
      })}
    </div>`,
  );
}
