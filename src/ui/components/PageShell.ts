import type { AppConfig } from '../../config/appConfig';
import { escapeHtml } from '../html';
import { renderEsLinkLogoSvg } from './BrandLogo';
import { renderShapeDotWave, type CornerShapeKind } from './DotWaves';
import { renderIcon, renderIconSprite } from './Icons';

export interface PageShellOptions {
  scripts?: string[];
  description?: string;
  canonicalUrl?: string;
  enableSplash?: boolean;
}

export const ASSET_VERSION = '45';

const CORNER_SHAPES: ReadonlyArray<{ kind: CornerShapeKind; className: string }> = [
  { kind: 'flower', className: 'es-bg-flower' },
  { kind: 'cookie', className: 'es-bg-flower es-bg-cookie' },
  { kind: 'burst', className: 'es-bg-flower es-bg-burst' },
];

function extractRepoLabel(repoUrl: string, fallbackName: string): string {
  try {
    const slug = new URL(repoUrl).pathname.replace(/^\/+|\/+$/g, '');
    return slug || fallbackName;
  } catch {
    return fallbackName;
  }
}

function renderCornerShapeSvg(kind: CornerShapeKind, className: string): string {
  return `<svg class="${className}" id="es-shape-${kind}" viewBox="-2 -2 204 204" fill="none" aria-hidden="true">
      <defs>
        <clipPath id="es-clip-${kind}"><path class="es-shape-clip-path"></path></clipPath>
      </defs>
      <g clip-path="url(#es-clip-${kind})" class="es-shape-dots" fill="currentColor">${renderShapeDotWave(kind)}</g>
      <path class="es-shape-outline" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"></path>
    </svg>`;
}

/**
 * Shared HTML document wrapper for all server-rendered BTL-link views.
 * Sets metadata, favicons, ripple canvas, ambient shapes, toast container, and scripts.
 */
export function renderPageShell(
  title: string,
  config: AppConfig,
  body: string,
  options: PageShellOptions = {},
): string {
  const scriptTags = [`/assets/effects.js?v=${ASSET_VERSION}`, ...(options.scripts ?? [])]
    .map((src) => `<script src="${escapeHtml(src)}" defer></script>`)
    .join('\n  ');
  const desc = options.description ?? config.appTagline;
  const canonical = options.canonicalUrl ?? config.baseDomain;
  const ogImage = `${config.baseDomain.replace(/\/+$/, '')}/assets/banner.jpg?v=${ASSET_VERSION}`;
  const repoLabel = extractRepoLabel(config.repoUrl, config.appName);
  const cornerShapesHtml = CORNER_SHAPES.map((s) => renderCornerShapeSvg(s.kind, s.className)).join('\n    ');

  return `<!doctype html>
<html lang="en" class="es-mono">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="${escapeHtml(config.themeAccentLight)}" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${escapeHtml(config.themeAccentDark)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1600" />
  <meta property="og:image:height" content="900" />
  <meta property="og:image:alt" content="${escapeHtml(config.appName)} link studio preview" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(desc)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=${ASSET_VERSION}" />
  <link rel="icon" type="image/png" href="/favicon-dark.png?v=${ASSET_VERSION}" media="(prefers-color-scheme: dark)" />
  <link rel="icon" type="image/png" href="/favicon-light.png?v=${ASSET_VERSION}" media="(prefers-color-scheme: light)" />
  <link rel="icon" type="image/png" href="/favicon-dark.png?v=${ASSET_VERSION}" />
  <link rel="apple-touch-icon" href="/favicon-dark.png?v=${ASSET_VERSION}" />
  <link rel="stylesheet" href="/assets/styles.css?v=${ASSET_VERSION}" />
  <link rel="preload" href="/assets/fonts/google-sans-flex.woff2?v=${ASSET_VERSION}" as="font" type="font/woff2" crossorigin="anonymous" />
</head>
<body>
  ${renderIconSprite()}
  ${options.enableSplash ? `<div class="es-splash" id="es-splash" aria-hidden="true"><div class="es-splash-bg" id="es-splash-bg"></div><div class="es-splash-logo" id="es-splash-logo">${renderEsLinkLogoSvg('splash')}</div></div>` : ''}
  <canvas id="es-ripple-canvas" class="es-ripple-canvas" aria-hidden="true"></canvas>
  <div class="cursor" id="es-cursor" aria-hidden="true"></div>

  <div class="es-page${options.enableSplash ? ' es-splash-pending' : ''}">
    ${cornerShapesHtml}

    <a class="es-top-github" href="${escapeHtml(config.repoUrl)}" target="_blank" rel="noopener" aria-label="Open ${escapeHtml(repoLabel)} on GitHub" title="${escapeHtml(repoLabel)} on GitHub">
      <svg class="es-top-github-shape" viewBox="0 0 40 40" aria-hidden="true">
        <path d="M39.15 20.00 L38.72 21.64 L37.60 23.10 L36.25 24.35 L35.17 25.52 L34.63 26.82 L34.57 28.41 L34.64 30.25 L34.39 32.08 L33.54 33.54 L32.08 34.39 L30.25 34.64 L28.41 34.57 L26.82 34.63 L25.52 35.17 L24.35 36.25 L23.10 37.60 L21.64 38.72 L20.00 39.15 L18.36 38.72 L16.90 37.60 L15.65 36.25 L14.48 35.17 L13.18 34.63 L11.59 34.57 L9.75 34.64 L7.92 34.39 L6.46 33.54 L5.61 32.08 L5.36 30.25 L5.43 28.41 L5.37 26.82 L4.83 25.52 L3.75 24.35 L2.40 23.10 L1.28 21.64 L0.85 20.00 L1.28 18.36 L2.40 16.90 L3.75 15.65 L4.83 14.48 L5.37 13.18 L5.43 11.59 L5.36 9.75 L5.61 7.92 L6.46 6.46 L7.92 5.61 L9.75 5.36 L11.59 5.43 L13.18 5.37 L14.48 4.83 L15.65 3.75 L16.90 2.40 L18.36 1.28 L20.00 0.85 L21.64 1.28 L23.10 2.40 L24.35 3.75 L25.52 4.83 L26.82 5.37 L28.41 5.43 L30.25 5.36 L32.08 5.61 L33.54 6.46 L34.39 7.92 L34.64 9.75 L34.57 11.59 L34.63 13.18 L35.17 14.48 L36.25 15.65 L37.60 16.90 L38.72 18.36Z"/>
      </svg>
      ${renderIcon('github', 'es-top-github-ico', 20)}
    </a>

    <div class="es-wrap">
      ${body}
      <footer class="es-footer">
        <a class="es-footer-author" href="${escapeHtml(config.authorUrl)}" target="_blank" rel="noopener">
          <img class="es-footer-avatar" src="/assets/avatar.jpg" alt="${escapeHtml(config.authorName)}" width="24" height="24" />
          <span>${escapeHtml(config.authorName)}</span>
        </a>
        <div class="es-footer-actions">
          <a class="es-footer-pill" href="${escapeHtml(config.companionRepoUrl)}" target="_blank" rel="noopener">
            <img class="es-footer-ico-img" src="/assets/essentials.svg" alt="" width="16" height="16" loading="lazy" />
            <span>Essentials Ecosystem</span>
          </a>
          <a class="es-footer-pill is-support" href="${escapeHtml(config.supportUrl)}" target="_blank" rel="noopener">
            ${renderIcon('favorite', '', 15)}
            <span>Support Me</span>
          </a>
        </div>
      </footer>
    </div>
  </div>

  <div id="es-toast" class="es-toast" role="status" aria-live="polite">
    ${renderIcon('check_circle', '', 18)}
    <span id="es-toast-msg">Copied</span>
  </div>

  ${scriptTags}
</body>
</html>`;
}
