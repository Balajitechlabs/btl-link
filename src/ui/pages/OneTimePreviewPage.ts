import type { AppConfig } from '../../config/appConfig';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { renderPageShell } from '../components/PageShell';
import { escapeHtml } from '../html';

/**
 * Renders a non-destructive preview for messaging crawlers so chat link previews
 * do not burn a One-Time View (`Once`) short link before the recipient opens it.
 */
export function renderOneTimePreviewPage(slug: string, config: AppConfig): string {
  return renderPageShell(
    `One-Time Link /${slug} · ${config.appName}`,
    config,
    `<section class="es-hero is-compact">
      ${renderInteractiveBrandLogo('onetime')}
      <h1 class="es-hero-title is-sub">ONE-TIME LINK</h1>
      <span class="es-author-pill">
        ${renderIcon('local_fire_department', '', 16)}
        <span>/${escapeHtml(slug)}</span>
      </span>
      <p class="es-hero-tagline">This temporary link expires permanently after 1 view. Open it directly in your browser to view the destination.</p>
    </section>`,
    { description: 'One-time link that expires permanently after its first open.' },
  );
}
