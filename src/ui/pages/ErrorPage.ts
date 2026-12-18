import type { AppConfig } from '../../config/appConfig';
import { renderActionCard } from '../components/ActionCard';
import { renderInteractiveBrandLogo } from '../components/BrandLogo';
import { renderIcon } from '../components/Icons';
import { renderPageShell } from '../components/PageShell';
import { escapeHtml } from '../html';

export function renderErrorPage(params: {
  config: AppConfig;
  heading: string;
  pillText: string;
  message: string;
}): string {
  const { config, heading, pillText, message } = params;
  const cleanHost = config.baseDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');

  return renderPageShell(
    `${heading} · ${config.appName}`,
    config,
    `<section class="es-hero is-compact">
      ${renderInteractiveBrandLogo('error')}
      <h1 class="es-hero-title is-sub">${escapeHtml(heading)}</h1>
      <span class="es-author-pill">
        ${renderIcon('shield', '', 16)}
        <span>${escapeHtml(pillText)}</span>
      </span>
      <p class="es-hero-tagline">${escapeHtml(message)}</p>
    </section>

    <div class="es-cards-stack">
      ${renderActionCard({
        href: '/',
        title: `Return to ${config.appName}`,
        subtitle: `Back to ${cleanHost}`,
        media: { kind: 'icon', name: 'restart_alt' },
      })}
    </div>`,
  );
}
