import { escapeHtml } from '../html';
import { renderIcon } from './Icons';

export interface ActionCardProps {
  href: string;
  title: string;
  subtitle: string;
  external?: boolean;
  media:
    | { kind: 'image'; src: string; alt: string; isLogo?: boolean }
    | { kind: 'icon'; name: string };
}

export function renderActionCard(props: ActionCardProps): string {
  const linkAttrs = props.external ? ' target="_blank" rel="noopener"' : '';
  const leadingVisual =
    props.media.kind === 'image'
      ? `<img class="es-back-avatar${props.media.isLogo ? ' es-back-logo' : ''}" src="${escapeHtml(props.media.src)}" alt="${escapeHtml(props.media.alt)}" width="48" height="48" loading="lazy" />`
      : `<div class="es-back-icon">${renderIcon(props.media.name, '', 22)}</div>`;

  return `<a class="es-back-card" href="${escapeHtml(props.href)}"${linkAttrs}>
  ${leadingVisual}
  <div class="es-back-content">
    <span class="es-back-title">${escapeHtml(props.title)}</span>
    <span class="es-back-subtitle">${escapeHtml(props.subtitle)}</span>
  </div>
  ${renderIcon('arrow_forward', 'es-back-arrow', 22)}
</a>`;
}
