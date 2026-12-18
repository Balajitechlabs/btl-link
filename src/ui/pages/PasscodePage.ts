import type { AppConfig } from '../../config/appConfig';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { renderPageShell } from '../components/PageShell';
import { escapeHtml } from '../html';

export function renderPasscodePage(
  slug: string,
  config: AppConfig,
  errorMessage?: string,
  oneTime?: boolean,
): string {
  const errHtml = errorMessage ? `<div class="alert">${escapeHtml(errorMessage)}</div>` : '';
  const hint = oneTime
    ? 'This one-time link is protected with a passcode and expires permanently immediately after unlocking.'
    : 'This temporary link is protected with a passcode. Enter it below to unlock and redirect.';

  return renderPageShell(
    `Passcode Lock /${slug} · ${config.appName}`,
    config,
    `<section class="es-hero is-compact">
      ${renderInteractiveBrandLogo('passcode')}
      <h1 class="es-hero-title is-sub">PASSCODE LOCK</h1>
      <span class="es-author-pill">
        ${renderIcon('lock', '', 16)}
        <span>/${escapeHtml(slug)}${oneTime ? ' · 1-View' : ''}</span>
      </span>
      <p class="es-hero-tagline">${hint}</p>
    </section>

    <main class="es-studio">
      <form method="POST" action="/${encodeURIComponent(slug)}" class="es-form-stack-lg">
        <div class="es-block">
          <div class="es-block-head">
            <span class="es-block-title">${renderIcon('key', '', 18)}Passcode</span>
          </div>
          <input id="passcode" name="passcode" type="password" autocomplete="current-password" aria-label="Passcode" required autofocus placeholder="Enter passcode" />
        </div>
        <button class="es-btn es-btn-primary" type="submit">
          ${renderIcon('lock_open', '', 20)}
          <span>Unlock &amp; Redirect</span>
        </button>
      </form>
      ${errHtml}
    </main>`,
  );
}
