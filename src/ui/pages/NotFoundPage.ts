import type { AppConfig } from '../../config/appConfig';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { renderPageShell } from '../components/PageShell';
import { escapeHtml } from '../html';

export function renderNotFoundPage(slug: string, config: AppConfig): string {
  return renderPageShell(
    `Link Expired · ${config.appName}`,
    config,
    `<section class="es-hero is-compact">
      ${renderInteractiveBrandLogo('notfound')}
      <h1 class="es-hero-title is-sub">LINK EXPIRED</h1>
      <span class="es-author-pill">
        ${renderIcon('link_off', '', 16)}
        <span>/${escapeHtml(slug)}</span>
      </span>
      <p class="es-hero-tagline">This short link does not exist or its timer has already expired. Expired custom aliases are immediately free to claim again.</p>
    </section>

    <main class="es-studio">
      <a class="es-btn es-btn-primary" href="/?alias=${encodeURIComponent(slug)}">
        ${renderIcon('add_link', '', 20)}
        <span>Claim /${escapeHtml(slug)} or Shorten Another URL</span>
      </a>
    </main>`,
  );
}
