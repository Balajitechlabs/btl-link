import { EXPIRATION_SPECS, TRACKING_PARAMS, type AppConfig } from '../../config/appConfig';
import { renderActionCard } from '../components/ActionCard';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { ASSET_VERSION, renderPageShell } from '../components/PageShell';
import { renderQrModal } from '../components/QrModal';
import { escapeHtml, safeJsonForScript } from '../html';

export function renderHomePage(
  config: AppConfig,
  isLockdown: boolean,
  dbUnavailable = false,
): string {
  const cleanHost = config.baseDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const statusNotice = isLockdown
    ? `<div class="alert">Shortener service is currently in lockdown mode. Existing links still redirect, while creating new ones is paused.</div>`
    : dbUnavailable
      ? `<div class="alert">Database connection is temporarily unavailable. Creating new links is paused until storage recovers.</div>`
      : '';
  const formDisabled = isLockdown || dbUnavailable;

  const ttlButtons = EXPIRATION_SPECS.map(
    (spec, idx) => `<button type="button" class="es-btn-group-item${idx === 0 ? ' is-selected' : ''}" data-ttl="${escapeHtml(spec.key)}" title="${escapeHtml(spec.title)}">
      ${renderIcon(spec.icon, '', 18)}<span>${escapeHtml(spec.label)}</span>
    </button>`,
  ).join('');

  const bootPayload = {
    reserved: [...config.reservedAliases],
    tracking: [...TRACKING_PARAMS],
    maxSlugLength: config.maxSlugLength,
    defaultSlugLength: config.defaultSlugLength,
    defaultTtl: EXPIRATION_SPECS[0].key,
  };

  const capabilities: ReadonlyArray<{ icon: string; text: string }> = [
    { icon: 'schedule', text: 'Once / 24h / 48h / 7d Expiry' },
    { icon: 'autorenew', text: 'Instant Alias Reuse' },
    { icon: 'cleaning_services', text: 'Tracking Param Cleaner' },
    { icon: 'lock', text: 'AES-256-GCM Encryption' },
    { icon: 'qr_code_2', text: 'Local SVG QR Codes' },
    { icon: 'visibility', text: 'Link Inspector (/+)' },
    { icon: 'bolt', text: 'Edge Speed (&lt;10ms)' },
    { icon: 'android', text: 'Quick Settings Tile Sync' },
  ];

  const renderChip = (c: { icon: string; text: string }) =>
    `<span class="es-feature-chip"><span class="es-feature-chip-ico">${renderIcon(c.icon, '', 15)}</span><span>${c.text}</span></span>`;
  const rowOneChips = capabilities.slice(0, 4).map(renderChip).join('\n        ');
  const rowTwoChips = capabilities.slice(4).map(renderChip).join('\n        ');

  return renderPageShell(
    `${config.appName} · Expiring Shortener (${cleanHost})`,
    config,
    `<section class="es-hero">
      ${renderInteractiveBrandLogo('hero')}
      <h1 class="es-hero-title">${escapeHtml(config.appName)}</h1>
      <a class="es-author-pill" href="${escapeHtml(config.companionUrl)}" target="_blank" rel="noopener">
        <span class="es-live-dot"></span>
        <span>${escapeHtml(cleanHost)} · ${escapeHtml(config.appName)} Studio</span>
      </a>
      <p class="es-hero-tagline">${escapeHtml(config.appTagline)}</p>
    </section>

    <main class="es-studio">
      ${statusNotice}
      <form id="shorten-form" class="es-form-stack">
        <div class="es-block">
          <div class="es-block-head">
            <span class="es-block-title">${renderIcon('link', '', 18)}Destination URL</span>
            <span class="es-block-meta">http / https</span>
          </div>
          <div class="es-input-row">
            <input id="url-input" name="url" type="text" inputmode="url" autocomplete="url" aria-label="Destination URL" placeholder="https://example.com/very/long/url" required />
            <button type="button" id="paste-btn" class="es-icon-btn" title="Paste from clipboard" aria-label="Paste from clipboard">
              ${renderIcon('content_paste', '', 18)}
            </button>
          </div>
          <div id="live-preview-wrap" class="hidden">
            <div class="es-open-path">
              <span>${escapeHtml(cleanHost)}/</span><span id="preview-slug" class="slug-hi"></span>
            </div>
          </div>
          <div id="tracker-pill" class="es-tracker-badge hidden">
            ${renderIcon('cleaning_services', '', 15)}
            <span id="tracker-pill-text"></span>
          </div>
        </div>

        <div class="es-block">
          <div class="es-block-head">
            <span class="es-block-title">${renderIcon('schedule', '', 18)}Expiration Timer</span>
            <span id="exp-meta-note" class="es-block-meta">No permanent links</span>
          </div>
          <div class="es-btn-group cols-4" role="group" aria-label="Expiration duration">
            ${ttlButtons}
          </div>
        </div>

        <div class="es-block es-accordion" id="acc-alias">
          <button type="button" class="es-accordion-head" id="acc-alias-btn" aria-expanded="false">
            <span class="es-block-title">${renderIcon('edit', '', 18)}Custom Alias (optional)</span>
            ${renderIcon('keyboard_arrow_down', 'es-accordion-chevron', 20)}
          </button>
          <div class="es-accordion-body">
            <div class="es-accordion-inner">
              <div class="prefix-wrap">
                <span>${escapeHtml(cleanHost)}/</span>
                <input id="slug-input" name="customSlug" type="text" autocomplete="off" aria-label="Custom alias" maxlength="${config.maxSlugLength}" placeholder="my-alias" />
              </div>
              <div class="es-alias-meta">
                <span id="alias-hint" class="es-alias-status">Letters, numbers, - and _</span>
                <span id="alias-count">0 / ${config.maxSlugLength}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="es-block es-accordion" id="acc-pass">
          <button type="button" class="es-accordion-head" id="acc-pass-btn" aria-expanded="false">
            <span class="es-block-title">${renderIcon('lock', '', 18)}Passcode Lock (optional)</span>
            ${renderIcon('keyboard_arrow_down', 'es-accordion-chevron', 20)}
          </button>
          <div class="es-accordion-body">
            <div class="es-accordion-inner">
              <div class="es-input-row">
                <input id="pass-input" name="passcode" type="password" autocomplete="new-password" aria-label="Passcode lock" maxlength="32" placeholder="Enter passcode to protect link" />
                <button type="button" id="toggle-pass-vis" class="es-icon-btn" title="Show/hide passcode" aria-label="Show or hide passcode">
                  ${renderIcon('visibility', '', 18)}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="es-block">
          <label class="es-toggle-row">
            <div>
              <div class="es-block-title is-compact">${renderIcon('shield', '', 18)}Strip Tracking Parameters</div>
              <div class="es-block-meta">Removes utm_*, fbclid, gclid, igshid, si automatically</div>
            </div>
            <span class="es-switch">
              <input id="strip-input" name="stripTracking" type="checkbox" checked />
              <span class="es-switch-track"></span>
            </span>
          </label>
        </div>

        <div class="es-split-wrap">
          <div class="es-split">
            <button id="submit-btn" class="es-split-main" type="submit" ${formDisabled ? 'disabled' : ''}>
              ${renderIcon('bolt', '', 20)}
              <span id="submit-label">Shorten URL</span>
              <span id="submit-ttl-badge" class="es-split-version">${escapeHtml(EXPIRATION_SPECS[0].label)}</span>
            </button>
            <button id="split-toggle" class="es-split-toggle" type="button" aria-label="More options" aria-expanded="false">
              ${renderIcon('keyboard_arrow_down', '', 20)}
            </button>
          </div>
          <div id="split-menu" class="es-menu" role="menu">
            <button type="button" class="es-menu-item" data-action="alias">
              ${renderIcon('edit', '', 19)}<span>Toggle Custom Alias</span>
            </button>
            <button type="button" class="es-menu-item" data-action="pass">
              ${renderIcon('lock', '', 19)}<span>Toggle Passcode Lock</span>
            </button>
            <button type="button" class="es-menu-item" data-action="paste">
              ${renderIcon('content_paste', '', 19)}<span>Paste URL from Clipboard</span>
            </button>
            <button type="button" class="es-menu-item" data-action="reset">
              ${renderIcon('restart_alt', '', 19)}<span>Reset Studio Form</span>
            </button>
          </div>
        </div>
      </form>

      <div id="err-box" class="alert hidden"></div>

      <div id="res-box" class="es-result-box hidden">
        <div class="es-flex-between">
          <span class="meta-key">Shortened Link Ready</span>
          <span id="res-badge" class="es-chip">${escapeHtml(EXPIRATION_SPECS[0].label)}</span>
        </div>
        <div id="res-url" class="es-result-url"></div>
        <div class="es-btn-group cols-4">
          <button id="copy-btn" type="button" class="es-btn-group-item">
            ${renderIcon('content_copy', '', 18)}<span>Copy</span>
          </button>
          <a id="open-btn" class="es-btn-group-item" target="_blank" rel="noopener">
            ${renderIcon('open_in_new', '', 18)}<span>Open</span>
          </a>
          <a id="inspect-btn" class="es-btn-group-item" target="_blank" rel="noopener">
            ${renderIcon('visibility', '', 18)}<span>Inspect</span>
          </a>
          <button id="qr-btn" type="button" class="es-btn-group-item">
            ${renderIcon('qr_code_2', '', 18)}<span>QR</span>
          </button>
        </div>
      </div>
    </main>

    <section id="history-wrap" class="es-history-wrap hidden">
      <div class="es-history-head">
        <span class="es-history-title" id="history-count">Recent Links (0)</span>
        <button type="button" id="clear-history-btn" class="es-btn-group-item es-btn-chip-sm">
          ${renderIcon('delete_sweep', '', 16)}<span>Clear</span>
        </button>
      </div>
      <div id="history-list" class="es-history-list"></div>
    </section>

    <section class="es-features-section" aria-label="Built-in Capabilities">
      <span class="es-section-label">
        ${renderIcon('auto_awesome', '', 16)}
        <span>Capabilities</span>
      </span>
      <div class="es-marquee-wrap">
        <div class="es-marquee-lane">
          <div class="es-marquee-track is-ltr">
            <div class="es-marquee-group">${rowOneChips}</div>
            <div class="es-marquee-group es-marquee-clone" aria-hidden="true">${rowOneChips}</div>
          </div>
        </div>
        <div class="es-marquee-lane">
          <div class="es-marquee-track is-rtl">
            <div class="es-marquee-group">${rowTwoChips}</div>
            <div class="es-marquee-group es-marquee-clone" aria-hidden="true">${rowTwoChips}</div>
          </div>
        </div>
      </div>
    </section>

    <div class="es-shape-divider" aria-hidden="true">
      <span class="es-divider-line"></span>
      <span class="es-divider-pill">
        <svg class="es-divider-emblem" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 1.5c1.6 0 2.6 2.1 3.9 2.6 1.3.5 3.4-.3 4.5.8 1.1 1.1.3 3.2.8 4.5.5 1.3 2.6 2.3 2.6 3.9s-2.1 2.6-2.6 3.9c-.5 1.3.3 3.4-.8 4.5-1.1 1.1-3.2.3-4.5.8-1.3.5-2.3 2.6-3.9 2.6s-2.6-2.1-3.9-2.6c-1.3-.5-3.4.3-4.5-.8-1.1-1.1-.3-3.2-.8-4.5-.5-1.3-2.6-2.3-2.6-3.9s2.1-2.6 2.6-3.9c.5-1.3-.3-3.4.8-4.5 1.1-1.1 3.2-.3 4.5-.8 1.3-.5 2.3-2.6 3.9-2.6Z"/>
        </svg>
      </span>
      <span class="es-divider-line is-right"></span>
    </div>

    <div class="es-cards-stack">
      ${renderActionCard({
        href: config.authorUrl,
        title: `Built by ${config.authorName}`,
        subtitle: 'Explore open-source apps, tools, and projects on GitHub',
        external: true,
        media: { kind: 'image', src: '/assets/avatar.jpg', alt: config.authorName },
      })}
      <div class="es-card-bridge" aria-hidden="true">
        <span class="es-bridge-dot"></span>
        <span class="es-bridge-pill"></span>
        <span class="es-bridge-dot"></span>
      </div>
      <a class="es-app-pill-card" href="${escapeHtml(config.companionUrl)}" target="_blank" rel="noopener">
        <span class="es-app-pill-badge">
          <img src="/assets/essentials.svg" alt="${escapeHtml(config.companionTitle)}" width="26" height="26" loading="lazy" />
        </span>
        <span class="es-app-pill-text">
          <span class="es-app-pill-title">${escapeHtml(config.companionTitle)}</span>
          <span class="es-app-pill-sub">${escapeHtml(config.companionSubtitle)}</span>
        </span>
        <span class="es-app-pill-cta">
          ${renderIcon('arrow_forward', '', 18)}
        </span>
      </a>
    </div>

    ${renderQrModal()}

    <script id="es-boot" type="application/json">${safeJsonForScript(bootPayload)}</script>`,
    { scripts: [`/assets/studio.js?v=${ASSET_VERSION}`], enableSplash: true },
  );
}
