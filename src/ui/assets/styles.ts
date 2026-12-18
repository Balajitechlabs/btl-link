export const APP_CSS = `@font-face {
  font-family: "Google Sans Flex";
  font-style: normal;
  font-weight: 1 1000;
  font-stretch: 100% 150%;
  font-display: swap;
  src: url("/assets/fonts/google-sans-flex.woff2?v=45") format("woff2");
}

::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
::view-transition-new(root) {
  z-index: 2;
}
::view-transition-old(root) {
  z-index: 1;
}

html.es-mono {
  --es-accent-l: #111111;
  --es-accent-d: #ffffff;
  --es-accent-glow: light-dark(rgba(0, 0, 0, 0.16), rgba(255, 255, 255, 0.2));
  --es-accent-subtle: light-dark(rgba(0, 0, 0, 0.07), rgba(255, 255, 255, 0.1));
  --es-border: light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.14));
  --es-border-accent: light-dark(rgba(0, 0, 0, 0.38), rgba(255, 255, 255, 0.42));
  --es-bg: light-dark(#f5f5f5, #080808);
  --es-card-bg: light-dark(rgba(255, 255, 255, 0.9), rgba(18, 18, 18, 0.9));
  --es-card-2: light-dark(#e6e6e6, #1d1d1d);
  --es-card-inner: light-dark(#ffffff, #0f0f0f);
  --es-menu-bg: light-dark(#ececec, #191919);
  --es-hero-grad: radial-gradient(
    ellipse 80% 60% at 50% -10%,
    light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)) 0%,
    transparent 70%
  );
  --es-on-accent: light-dark(#ffffff, #080808);
  --es-danger: light-dark(#1a1a1a, #efefef);
  --es-danger-bg: light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.09));
  --es-danger-border: light-dark(rgba(0, 0, 0, 0.28), rgba(255, 255, 255, 0.3));
}

html.es-mono .es-back-avatar,
html.es-mono .es-footer-avatar,
html.es-mono img {
  filter: grayscale(1) contrast(1.06);
}

:root {
  color-scheme: light dark;
  --es-accent-l: #226655;
  --es-accent-d: #48febd;
  --es-accent: light-dark(var(--es-accent-l), var(--es-accent-d));
  --es-accent-glow: color-mix(in oklab, var(--es-accent) 24%, transparent);
  --es-accent-subtle: color-mix(in oklab, var(--es-accent) 10%, transparent);
  --es-surface: light-dark(rgba(255, 255, 255, 0.72), rgba(10, 10, 10, 0.72));
  --es-surface-raised: light-dark(rgba(248, 248, 248, 0.9), rgba(22, 22, 22, 0.9));
  --es-border: light-dark(rgba(0, 0, 0, 0.09), rgba(255, 255, 255, 0.09));
  --es-border-accent: color-mix(in oklab, var(--es-accent) 34%, transparent);
  --es-text: light-dark(#0d0d0d, #f0f0f0);
  --es-text-soft: light-dark(#555555, #aaaaaa);
  --es-bg: light-dark(
    color-mix(in oklab, var(--es-accent-l) 7%, #fafdfb),
    color-mix(in oklab, var(--es-accent-d) 7%, #0b100e)
  );
  --es-card-bg: light-dark(
    color-mix(in oklab, var(--es-accent-l) 8%, #eef3ef),
    color-mix(in oklab, var(--es-accent-d) 5%, #161c18)
  );
  --es-card-2: light-dark(
    color-mix(in oklab, var(--es-accent-l) 12%, #dfe7e1),
    color-mix(in oklab, var(--es-accent-d) 8%, #202723)
  );
  --es-card-inner: light-dark(
    color-mix(in oklab, var(--es-accent-l) 3%, #ffffff),
    color-mix(in oklab, var(--es-accent-d) 4%, #0f1512)
  );
  --es-menu-bg: light-dark(
    color-mix(in oklab, var(--es-accent-l) 10%, #edf2ee),
    color-mix(in oklab, var(--es-accent-d) 9%, #1d2520)
  );
  --es-hero-grad: radial-gradient(
    ellipse 80% 60% at 50% -10%,
    color-mix(in oklab, var(--es-accent) 16%, transparent) 0%,
    transparent 70%
  );
  --es-on-accent: light-dark(#ffffff, #0a0a0a);
  --es-danger: light-dark(#b3261e, #ffb4ab);
  --es-danger-bg: color-mix(in oklab, var(--es-danger) 14%, transparent);
  --es-danger-border: color-mix(in oklab, var(--es-danger) 35%, transparent);
  --radius: 20px;
  --radius-sm: 12px;
  --radius-pill: 100px;
  --blur: 20px;
  --transition: .38s cubic-bezier(.25,.46,.45,.94);
  --spring: cubic-bezier(.34,1.56,.64,1);
}

* {
  box-sizing: border-box;
}

::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--es-accent); border-radius: 999px; }

html, body {
  margin: 0;
  min-height: 100dvh;
  background-color: var(--es-bg);
  color: var(--es-text);
  font-family: "Google Sans Flex", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  overflow-x: hidden;
}

button, input, textarea, select {
  font-family: inherit;
}

a, button, label {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.es-page {
  position: relative;
  min-height: 100dvh;
  width: 100%;
  background-color: var(--es-bg);
  background-image: var(--es-hero-grad);
  padding: 3.5rem 1.25rem calc(4.25rem + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow-x: hidden;
}

/* Ambient Expressive Shapes with dotted wave meshes clipped strictly inside */
.es-bg-flower {
  position: fixed;
  bottom: 0;
  right: 0;
  width: min(70vw, 760px);
  aspect-ratio: 1;
  translate: 38% 38%;
  color: var(--es-accent);
  opacity: 1;
  pointer-events: none;
  z-index: 0;
  overflow: visible;
  animation: 3s cubic-bezier(.16,1,.3,1) .4s both es-flower-in;
  will-change: transform, opacity;
}
.es-shape-outline {
  stroke-opacity: .16;
}
.es-shape-dots {
  color: var(--es-text);
  opacity: .68;
}
.es-dot-band {
  transform-origin: 100px 100px;
  animation: es-dot-wave 3.4s ease-in-out infinite;
  will-change: opacity, transform;
}
.es-dot-band.is-accent {
  color: var(--es-accent);
}
.es-dot-band.is-b0 { animation-delay: 0s; }
.es-dot-band.is-b1 { animation-delay: -.425s; }
.es-dot-band.is-b2 { animation-delay: -.85s; }
.es-dot-band.is-b3 { animation-delay: -1.275s; }
.es-dot-band.is-b4 { animation-delay: -1.7s; }
.es-dot-band.is-b5 { animation-delay: -2.125s; }
.es-dot-band.is-b6 { animation-delay: -2.55s; }
.es-dot-band.is-b7 { animation-delay: -2.975s; }
@keyframes es-dot-wave {
  0%, 100% {
    opacity: .22;
    transform: scale(.982);
  }
  50% {
    opacity: 1;
    transform: scale(1.028);
  }
}
.es-bg-cookie {
  bottom: auto;
  right: auto;
  top: 0;
  left: 0;
  width: min(48vw, 500px);
  translate: -38% -38%;
  animation-delay: .55s;
}
.es-bg-cookie .es-shape-outline {
  stroke-opacity: .13;
}
.es-bg-cookie .es-shape-dots {
  opacity: .62;
}
.es-bg-burst {
  bottom: auto;
  top: 0;
  right: 0;
  width: min(24vw, 260px);
  translate: 20% -20%;
  animation-delay: .7s;
}
.es-bg-burst .es-shape-outline {
  stroke-opacity: .22;
}
.es-bg-burst .es-shape-dots {
  opacity: .48;
}

/* Top-right scalloped GitHub icon emblem */
.es-top-github {
  position: fixed;
  top: max(18px, env(safe-area-inset-top, 0px));
  right: max(20px, env(safe-area-inset-right, 0px));
  z-index: 25;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  color: var(--es-text);
  text-decoration: none;
  filter: drop-shadow(0 8px 20px color-mix(in oklab, #000000 22%, transparent));
  transition: transform var(--transition), filter var(--transition), color var(--transition);
  animation: .65s .25s both es-fade-up;
}
.es-top-github-shape {
  width: 44px;
  height: 44px;
  display: block;
  fill: var(--es-card-bg);
  stroke: var(--es-border-accent);
  stroke-width: 1.3;
  transition: transform .55s var(--spring), fill .28s ease, stroke .28s ease;
}
.es-top-github-ico {
  position: absolute;
  transition: transform .35s var(--spring), color .25s ease;
}
.es-top-github:hover,
.es-top-github:focus-visible {
  color: var(--es-on-accent);
  transform: translateY(-2px);
  filter: drop-shadow(0 10px 24px var(--es-accent-glow));
  outline: none;
}
.es-top-github:hover .es-top-github-shape,
.es-top-github:focus-visible .es-top-github-shape {
  fill: var(--es-accent);
  stroke: var(--es-accent);
  transform: rotate(24deg) scale(1.08);
}
.es-top-github:hover .es-top-github-ico,
.es-top-github:focus-visible .es-top-github-ico {
  transform: scale(1.06);
}
@keyframes es-flower-in {
  0% { opacity: 0; rotate: -160deg; scale: .4; }
}
@keyframes es-fade-up {
  0% { opacity: 0; transform: translateY(32px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes es-fade-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes es-splash-in {
  0% { opacity: 0; transform: scale(.6) rotate(-18deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}

html.es-splash-lock,
html.es-splash-lock body {
  overflow: hidden;
  overscroll-behavior: none;
}

/* Hide content behind splash until the logo finishes flying into the hero slot */
.es-page.es-splash-pending .es-bg-flower,
.es-page.es-splash-pending .es-top-github,
.es-page.es-splash-pending .es-hero-logo-wrap,
.es-page.es-splash-pending .es-hero-title,
.es-page.es-splash-pending .es-author-pill,
.es-page.es-splash-pending .es-hero-tagline,
.es-page.es-splash-pending .es-studio,
.es-page.es-splash-pending .es-history-wrap,
.es-page.es-splash-pending .es-features-section,
.es-page.es-splash-pending .es-shape-divider,
.es-page.es-splash-pending .es-cards-stack,
.es-page.es-splash-pending .es-footer {
  opacity: 0;
  animation: none !important;
}

/* Structured entrance cascade once the splash logo lands */
.es-page.es-splash-ready .es-hero-logo-wrap { animation: none; opacity: 1; }
.es-page.es-splash-ready .es-bg-flower { animation: 2.6s cubic-bezier(.16,1,.3,1) .06s both es-flower-in; }
.es-page.es-splash-ready .es-bg-cookie { animation-delay: .16s; }
.es-page.es-splash-ready .es-bg-burst { animation-delay: .24s; }
.es-page.es-splash-ready .es-top-github { animation: .72s .12s both es-fade-up; }
.es-page.es-splash-ready .es-hero-title { animation: .72s .06s both es-fade-up; }
.es-page.es-splash-ready .es-author-pill { animation: .72s .15s both es-fade-up; }
.es-page.es-splash-ready .es-hero-tagline { animation: .72s .24s both es-fade-up; }
.es-page.es-splash-ready .es-studio { animation: .78s .34s both es-fade-up; }
.es-page.es-splash-ready .es-features-section { animation: .78s .46s both es-fade-up; }
.es-page.es-splash-ready .es-shape-divider { animation: .78s .52s both es-fade-up; }
.es-page.es-splash-ready .es-cards-stack { animation: .78s .58s both es-fade-up; }
.es-page.es-splash-ready .es-footer { animation: .78s .66s both es-fade-up; }

/* Center-to-Hero Intro Splash */
.es-splash {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.es-splash-bg {
  position: absolute;
  inset: 0;
  background-color: var(--es-bg);
  opacity: 1;
  transition: opacity .82s cubic-bezier(.22, 1, .36, 1);
}
.es-splash-logo {
  position: relative;
  width: 210px;
  height: 210px;
  transform-origin: center center;
  will-change: transform, opacity;
  filter: drop-shadow(0 18px 46px var(--es-accent-glow));
  animation: es-splash-in .58s var(--spring) both;
}
.es-splash-logo .es-hero-logo {
  width: 100%;
  height: 100%;
  scale: 1;
}

/* Fullscreen Liquid Ripple Shader Overlay */
.es-ripple-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  pointer-events: none;
  z-index: 9990;
  view-transition-name: es-ripple-layer;
}
::view-transition-group(es-ripple-layer) {
  z-index: 10;
  animation: none;
}
::view-transition-old(es-ripple-layer) {
  display: none;
}
::view-transition-new(es-ripple-layer) {
  animation: none;
  mix-blend-mode: normal;
}

/* Custom Desktop Ring Cursor */
.cursor {
  position: fixed;
  top: 0;
  left: 0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1.5px dashed var(--es-accent);
  pointer-events: none;
  z-index: 9998;
  opacity: 0;
  transform: translate(-50%, -50%);
  transition: width .24s var(--spring), height .24s var(--spring), border-style .2s, background .2s, opacity .2s;
}
.cursor.active { opacity: .68; }
.cursor.hover {
  width: 50px;
  height: 50px;
  border-style: solid;
  background: var(--es-accent-subtle);
}
@media (hover: none), (pointer: coarse) {
  .cursor { display: none !important; }
}

.es-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 660px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Hero */
.es-hero {
  width: 100%;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 0 2.6rem;
}

.es-hero-logo-wrap {
  position: relative;
  display: inline-block;
  margin-bottom: 2rem;
  cursor: pointer;
  user-select: none;
  outline: none;
  animation: .7s .1s both es-fade-up;
}
.es-hero-logo-wrap:active .es-hero-logo {
  transform: scale(.94);
}
.es-hero-logo-wrap:focus-visible .es-hero-logo {
  filter: drop-shadow(0 0 0 var(--es-accent)) drop-shadow(0 12px 34px var(--es-accent-glow));
}

.es-hero-logo {
  position: relative;
  z-index: 2;
  width: 120px;
  height: 120px;
  display: block;
  scale: 1.3;
  overflow: visible;
  filter: drop-shadow(0 10px 30px var(--es-accent-glow));
  transition: transform .45s var(--spring), filter .35s ease;
}
.es-hero-logo .logo-path { fill: var(--es-accent); transition: fill .3s ease; }
.es-hero-logo .es-petal { transform-box: view-box; transform-origin: 96px 96px; transition: transform .7s var(--spring); animation: es-hero-petal-pulse 2.8s ease-in-out infinite; }
.es-hero-logo .es-petal-1 { animation-delay: -1.4s; }
.es-hero-logo .es-petal-2 { animation-delay: -1.05s; }
.es-hero-logo .es-petal-3 { animation-delay: -0.7s; }
.es-hero-logo .es-petal-4 { animation-delay: -0.35s; }
.es-hero-logo .es-petal-5 { animation-delay: 0s; }
.es-hero-logo .es-logo-frame { transform-box: view-box; transform-origin: 96px 96px; animation: es-hero-frame-sway 5.2s ease-in-out infinite; }
.es-hero-logo .es-logo-glyph { transform-box: view-box; transform-origin: 98.5px 93.8px; animation: es-hero-b-pop 2.6s cubic-bezier(.22,1,.36,1) infinite; }
.es-hero-logo-wrap:hover .es-hero-logo {
  transform: scale(1.06);
  filter: drop-shadow(0 14px 36px var(--es-accent-glow));
}
.es-hero-logo-wrap:hover .es-petal-1 { transform: rotate(10deg); }
.es-hero-logo-wrap:hover .es-petal-2 { transform: rotate(7deg); }
.es-hero-logo-wrap:hover .es-petal-3 { transform: rotate(4deg); }

@keyframes es-hero-petal-pulse {
  0%, 100% { transform: scale(.98); opacity: .75; }
  50% { transform: scale(1.06); opacity: 1; }
}
@keyframes es-hero-frame-sway {
  0%, 100% { transform: rotate(-3deg) scale(1); }
  50% { transform: rotate(3deg) scale(1.03); }
}
@keyframes es-hero-b-pop {
  0%, 100% { transform: translateY(0) scale(1); }
  20% { transform: translateY(1.8px) scale(.90); }
  48% { transform: translateY(-2px) scale(1.09); }
  75% { transform: translateY(0) scale(.98); }
}

.es-hero-title {
  margin: 0 0 .85rem;
  font-size: clamp(2.4rem, 9.5vw, 5.4rem);
  font-weight: 600;
  line-height: .95;
  letter-spacing: -.04em;
  font-variation-settings: "wdth" 150, "ROND" 100;
  color: var(--es-text);
  animation: .7s .2s both es-fade-up;
}

.es-author-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 15px 6px 11px;
  border-radius: var(--radius-pill);
  background: var(--es-accent);
  color: var(--es-on-accent);
  font-size: .86rem;
  font-weight: 700;
  text-decoration: none;
  box-shadow: 0 6px 24px var(--es-accent-glow);
  transition: transform var(--transition), box-shadow var(--transition);
  animation: .7s .3s both es-fade-up;
}
.es-author-pill:hover {
  transform: translateY(-2px) scale(1.03);
  box-shadow: 0 10px 30px var(--es-accent-glow);
}

.es-live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--es-on-accent);
  position: relative;
}
.es-live-dot::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 1.5px solid var(--es-on-accent);
  animation: es-pulse 2s infinite;
}
@keyframes es-pulse {
  0% { transform: scale(.8); opacity: .8; }
  100% { transform: scale(1.9); opacity: 0; }
}

.es-hero-tagline {
  margin: 1.15rem auto 0;
  max-width: 540px;
  color: var(--es-text-soft);
  font-size: clamp(.98rem, 2.2vw, 1.15rem);
  font-weight: 400;
  line-height: 1.55;
  animation: .7s .4s both es-fade-up;
}

/* Studio Surface Card */
.es-studio {
  position: relative;
  z-index: 30;
  width: 100%;
  background: var(--es-card-bg);
  -webkit-backdrop-filter: blur(var(--blur));
  backdrop-filter: blur(var(--blur));
  border: 1.5px solid var(--es-border);
  border-radius: 28px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 24px 60px color-mix(in oklab, #000000 28%, transparent);
  animation: .7s .48s both es-fade-up;
}

.es-block {
  background: var(--es-card-inner);
  border: 1px solid var(--es-border);
  border-radius: 18px;
  padding: 14px 15px;
  transition: border-color .2s ease;
}
.es-block:focus-within { border-color: var(--es-border-accent); }

.es-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.es-block-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: .84rem;
  font-weight: 700;
  color: var(--es-accent);
  letter-spacing: .01em;
}
.es-block-meta {
  font-size: .76rem;
  color: var(--es-text-soft);
  font-weight: 500;
}

.es-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

input[type="text"], input[type="url"], input[type="password"] {
  width: 100%;
  min-width: 0;
  background: var(--es-bg);
  color: var(--es-text);
  border: 1.5px solid var(--es-border);
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 1rem;
  outline: none;
  transition: border-color .2s ease, box-shadow .2s ease;
}
input:focus {
  border-color: var(--es-accent);
  box-shadow: 0 0 0 3px var(--es-accent-subtle);
}

.es-icon-btn {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  border: 1.5px solid var(--es-border);
  background: var(--es-card-2);
  color: var(--es-text);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: border-radius .35s var(--spring), background .2s, border-color .2s, color .2s;
}
.es-icon-btn:hover {
  border-radius: 22px;
  border-color: var(--es-border-accent);
  color: var(--es-accent);
  background: var(--es-accent-subtle);
}

/* Live Path Preview Pill */
.es-open-path {
  background: var(--es-card-2);
  color: var(--es-text);
  border: 1px solid var(--es-border);
  border-radius: 999px;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .3rem;
  padding: .42rem .9rem;
  margin-top: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .8rem;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.es-open-path .slug-hi { color: var(--es-accent); font-weight: 700; }

.es-tracker-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--es-accent-subtle);
  border: 1px solid var(--es-border-accent);
  color: var(--es-accent);
  font-size: .75rem;
  font-weight: 600;
}

/* Connected Expressive Button Group */
.es-btn-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
  width: 100%;
}
.es-btn-group.cols-4 { grid-template-columns: repeat(4, 1fr); }

.es-btn-group-item {
  height: 46px;
  color: var(--es-text);
  background: var(--es-card-2);
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  padding: 0 .85rem;
  font-size: .88rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  border-radius: 8px;
  transition: border-radius .35s var(--spring), background .2s, color .2s, transform .25s var(--spring);
}
.es-btn-group-item:first-child { border-radius: 24px 8px 8px 24px; }
.es-btn-group-item:last-child { border-radius: 8px 24px 24px 8px; }
.es-btn-group-item:hover {
  background: color-mix(in oklab, var(--es-accent) 16%, var(--es-card-2));
  border-radius: 24px;
}
.es-btn-group-item.is-selected {
  background: var(--es-accent);
  color: var(--es-on-accent);
  border-radius: 24px;
  box-shadow: 0 4px 16px var(--es-accent-glow);
}
.es-btn-group-item .es-ico { color: var(--es-accent); width: 1.15em; height: 1.15em; }
.es-btn-group-item.is-selected .es-ico { color: var(--es-on-accent); }

/* Smooth Grid-Row Accordions */
.es-accordion-head {
  width: 100%;
  background: none;
  border: 0;
  padding: 0;
  color: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  text-align: left;
}
.es-accordion-chevron {
  color: var(--es-accent);
  transition: transform .35s var(--spring);
}
.es-accordion.is-open .es-accordion-chevron { transform: rotate(180deg); }
.es-accordion-body {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  margin-top: 0;
  transition: grid-template-rows .36s cubic-bezier(.2,0,0,1), opacity .25s ease, margin-top .28s ease;
}
.es-accordion-inner { overflow: hidden; }
.es-accordion.is-open .es-accordion-body {
  grid-template-rows: 1fr;
  opacity: 1;
  margin-top: 12px;
}

.prefix-wrap {
  display: flex;
  align-items: center;
  background: var(--es-bg);
  border: 1.5px solid var(--es-border);
  border-radius: 14px;
  overflow: hidden;
  transition: border-color .2s ease, box-shadow .2s ease;
}
.prefix-wrap:focus-within {
  border-color: var(--es-accent);
  box-shadow: 0 0 0 3px var(--es-accent-subtle);
}
.prefix-wrap span {
  padding: 12px 11px 12px 14px;
  color: var(--es-accent);
  font-size: .86rem;
  font-weight: 700;
  background: var(--es-accent-subtle);
  border-right: 1px solid var(--es-border);
  white-space: nowrap;
  font-family: ui-monospace, monospace;
}
.prefix-wrap input { border: 0; border-radius: 0; background: transparent; box-shadow: none !important; }

/* Toggle switch */
.es-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
}
.es-switch {
  position: relative;
  width: 48px;
  height: 28px;
  flex-shrink: 0;
}
.es-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
.es-switch-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--es-card-2);
  border: 1.5px solid var(--es-border);
  transition: background .25s ease, border-color .25s ease;
}
.es-switch-track::after {
  content: "";
  position: absolute;
  top: 4px;
  left: 4px;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: var(--es-text-soft);
  transition: transform .3s var(--spring), background .2s ease;
}
.es-switch input:checked + .es-switch-track {
  background: var(--es-accent);
  border-color: var(--es-accent);
}
.es-switch input:checked + .es-switch-track::after {
  transform: translateX(20px);
  background: var(--es-on-accent);
}

/* Expressive Split Primary Button */
.es-split-wrap {
  position: relative;
  width: 100%;
  margin-top: 4px;
}
.es-split {
  display: flex;
  gap: 3px;
  width: 100%;
}
.es-split-main, .es-split-toggle {
  background: var(--es-accent);
  color: var(--es-on-accent);
  cursor: pointer;
  height: 60px;
  font: inherit;
  border: none;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  text-decoration: none;
  box-shadow: 0 4px 20px var(--es-accent-glow);
  transition: border-radius .35s var(--spring), filter .2s, transform .35s var(--spring);
}
.es-split-main {
  flex: 1;
  border-radius: 32px 8px 8px 32px;
  gap: .65rem;
  padding: 0 1.4rem;
  font-size: 1.08rem;
  font-weight: 700;
}
.es-split-version {
  background: color-mix(in oklab, var(--es-on-accent) 16%, transparent);
  border-radius: 100px;
  padding: .2rem .6rem;
  font-size: .78rem;
  font-weight: 800;
}
.es-split-toggle {
  width: 56px;
  flex-shrink: 0;
  border-radius: 8px 32px 32px 8px;
}
.es-split-toggle .es-ico {
  transition: transform .35s var(--spring);
}
.es-split-main:hover, .es-split-toggle:hover { filter: brightness(1.08); }
.es-split-main:hover { border-radius: 32px 16px 16px 32px; }
.es-split-main:active { border-radius: 20px 8px 8px 20px; transform: scale(.99); }
.es-split-toggle.is-open { border-radius: 32px; }
.es-split-toggle.is-open .es-ico { transform: rotate(180deg); }
.es-split-main:disabled { opacity: .6; cursor: not-allowed; }

/* Split dropdown menu opening downward above sibling cards */
.es-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 150;
  min-width: 235px;
  padding: 0;
  background: none;
  border: none;
  box-shadow: none;
  filter: drop-shadow(0 12px 24px color-mix(in oklab, #000000 45%, transparent));
  display: flex;
  flex-direction: column;
  gap: 3px;
  opacity: 0;
  pointer-events: none;
  transform-origin: 100% 0;
  transform: scale(.85) translateY(-6px);
  transition: opacity .18s ease, transform .35s var(--spring);
}
.es-menu.is-open {
  opacity: 1;
  pointer-events: auto;
  transform: none;
}
.es-menu-item {
  color: var(--es-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: var(--es-card-2);
  border: none;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: .8rem;
  padding: .95rem 1.1rem;
  font-size: .95rem;
  font-weight: 500;
  text-decoration: none;
  transition: background .2s ease, border-radius .25s ease;
}
.es-menu-item:first-child { border-radius: 20px 20px 6px 6px; }
.es-menu-item:last-child { border-radius: 6px 6px 20px 20px; }
.es-menu-item:hover, .es-menu-item:focus-visible {
  background: color-mix(in oklab, var(--es-accent) 16%, var(--es-card-2));
  border-radius: 20px;
  outline: none;
}
.es-menu-item .es-ico { color: var(--es-accent); width: 1.25em; height: 1.25em; }

/* Alerts & Result Card */
.alert {
  padding: 12px 15px;
  border-radius: 16px;
  font-size: .86rem;
  border: 1px solid var(--es-danger-border);
  background: var(--es-danger-bg);
  color: var(--es-danger);
  text-align: center;
  animation: .28s both es-fade-up;
}

.es-result-box {
  background: var(--es-card-inner);
  border: 1.5px solid var(--es-border-accent);
  border-radius: 22px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 12px 32px var(--es-accent-glow);
  animation: .35s both es-fade-up;
}
.es-result-url {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 1.06rem;
  font-weight: 700;
  color: var(--es-accent);
  word-break: break-all;
}

/* History Section */
.es-history-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  margin-top: 1.4rem;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: .7s .55s both es-fade-up;
}
.es-history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px;
}
.es-history-title {
  font-size: .85rem;
  font-weight: 700;
  color: var(--es-text-soft);
  text-transform: uppercase;
  letter-spacing: .06em;
}
.es-history-card {
  background: var(--es-card-bg);
  border: 1.5px solid var(--es-border);
  border-radius: 22px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color var(--transition), transform var(--transition);
}
.es-history-card:hover {
  border-color: var(--es-border-accent);
  transform: translateY(-2px);
}
.es-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: .74rem;
  font-weight: 700;
  background: var(--es-accent-subtle);
  color: var(--es-accent);
  border: 1px solid var(--es-border-accent);
}
.es-chip.expired {
  background: var(--es-danger-bg);
  color: var(--es-danger);
  border-color: var(--es-danger-border);
}

/* Feature capability pills marquee */
.es-features-section {
  position: relative;
  z-index: 1;
  width: 100%;
  margin-top: 2.4rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.1rem;
  animation: .7s .58s both es-fade-up;
}
.es-section-label {
  display: inline-flex;
  align-items: center;
  gap: .6rem;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: var(--es-accent);
  font-size: 1.35rem;
  font-weight: 700;
}
.es-marquee-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  padding: 4px 0;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
}
.es-marquee-lane {
  width: 100%;
  overflow: hidden;
}
.es-marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
}
.es-marquee-track.is-ltr {
  animation: es-marquee-ltr 24s linear infinite;
}
.es-marquee-track.is-rtl {
  animation: es-marquee-rtl 28s linear infinite;
}
.es-marquee-wrap:hover .es-marquee-track {
  animation-play-state: paused;
}
.es-marquee-group {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-right: 10px;
}
@keyframes es-marquee-ltr {
  0% { transform: translate3d(-50%, 0, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes es-marquee-rtl {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
.es-feature-chip {
  height: 42px;
  flex-shrink: 0;
  white-space: nowrap;
  color: var(--es-text);
  background: color-mix(in oklab, var(--es-card-2) 86%, var(--es-accent) 4%);
  border: 1px solid var(--es-border);
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 1.05rem 0 .45rem;
  font-size: .86rem;
  font-weight: 600;
  transition: transform .35s var(--spring), background .2s, border-color .2s, box-shadow .25s;
}
.es-feature-chip:hover {
  transform: translateY(-2px) scale(1.03);
  border-color: var(--es-border-accent);
  background: color-mix(in oklab, var(--es-accent) 14%, var(--es-card-2));
  box-shadow: 0 8px 20px var(--es-accent-glow);
}
.es-feature-chip-ico {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: var(--es-accent-subtle);
  border: 1px solid var(--es-border-accent);
  color: var(--es-accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.es-feature-chip .es-ico {
  width: 15px;
  height: 15px;
  color: var(--es-accent);
}

/* Expressive shape separator between Capabilities and Ecosystem links */
.es-shape-divider {
  position: relative;
  z-index: 1;
  width: 100%;
  margin-top: 2rem;
  display: flex;
  align-items: center;
  gap: 14px;
  animation: .7s .61s both es-fade-up;
}
.es-divider-line {
  flex: 1;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, var(--es-border-accent));
  border-radius: 999px;
}
.es-divider-line.is-right {
  background: linear-gradient(90deg, var(--es-border-accent), transparent);
}
.es-divider-pill {
  width: 42px;
  height: 42px;
  border-radius: 15px;
  background: var(--es-accent-subtle);
  border: 1.5px solid var(--es-border-accent);
  color: var(--es-accent);
  display: grid;
  place-items: center;
  box-shadow: 0 8px 24px var(--es-accent-glow);
  transform: rotate(12deg);
}
.es-divider-emblem {
  width: 20px;
  height: 20px;
  animation: es-divider-spin 18s linear infinite;
}
@keyframes es-divider-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Companion & Action Cards */
.es-cards-stack {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 1.45rem;
}
.es-card-bridge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 2px 0;
}
.es-bridge-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--es-border-accent);
}
.es-bridge-pill {
  width: 28px;
  height: 6px;
  border-radius: 999px;
  background: var(--es-accent);
  opacity: .55;
}
.es-app-pill-card {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px 10px 10px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--es-accent) 10%, var(--es-card-bg));
  -webkit-backdrop-filter: blur(var(--blur));
  backdrop-filter: blur(var(--blur));
  border: 1.5px solid var(--es-border-accent);
  text-decoration: none;
  transition: transform var(--transition), box-shadow var(--transition), background var(--transition);
  animation: .7s .66s both es-fade-up;
}
.es-app-pill-card:hover {
  transform: translateY(-3px) scale(1.01);
  background: color-mix(in oklab, var(--es-accent) 16%, var(--es-card-bg));
  box-shadow: 0 18px 38px var(--es-accent-glow);
}
.es-app-pill-badge {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  background: var(--es-accent-subtle);
  border: 1.5px solid var(--es-border-accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.es-app-pill-text {
  flex: 1;
  min-width: 0;
}
.es-app-pill-title {
  display: block;
  color: var(--es-text);
  font-size: .98rem;
  font-weight: 700;
}
.es-app-pill-sub {
  display: block;
  color: var(--es-text-soft);
  font-size: .82rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.es-app-pill-cta {
  width: 42px;
  height: 42px;
  border-radius: 999px;
  background: var(--es-accent);
  color: var(--es-on-accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: transform var(--spring) .35s;
}
.es-app-pill-card:hover .es-app-pill-cta {
  transform: translateX(3px) scale(1.06);
}
.es-back-card {
  position: relative;
  z-index: 1;
  width: 100%;
  background: var(--es-card-bg);
  -webkit-backdrop-filter: blur(var(--blur));
  backdrop-filter: blur(var(--blur));
  border: 1.5px solid var(--es-border);
  border-radius: var(--radius);
  transition: all var(--transition);
  display: flex;
  align-items: center;
  gap: 1.25rem;
  margin-top: 0;
  padding: 1.2rem 1.4rem;
  text-decoration: none;
  animation: .7s .64s both es-fade-up;
}
.es-back-card:hover {
  border-color: var(--es-border-accent);
  box-shadow: 0 20px 40px var(--es-accent-glow);
  transform: translateY(-4px);
}
.es-back-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--es-accent-subtle);
  color: var(--es-accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.es-back-avatar {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--es-border);
  background: #ffffff;
}
.es-back-avatar.es-back-logo {
  padding: 6px;
  object-fit: contain;
  background: var(--es-accent-subtle);
  border-color: var(--es-border-accent);
}
.es-back-content { flex: 1; min-width: 0; }
.es-back-title { color: var(--es-text); margin-bottom: .15rem; font-size: 1rem; font-weight: 700; display: block; }
.es-back-subtitle { color: var(--es-text-soft); font-size: .86rem; display: block; }
.es-back-arrow { color: var(--es-accent); transition: transform var(--transition); width: 22px; height: 22px; }
.es-back-card:hover .es-back-arrow { transform: translateX(4px); }

/* QR Modal */
.es-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: var(--es-surface);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  display: grid;
  place-items: center;
  padding: 20px;
  animation: .2s both es-fade-in;
}
.es-modal {
  width: 100%;
  max-width: 360px;
  background: var(--es-card-bg);
  border: 1.5px solid var(--es-border-accent);
  border-radius: 28px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  box-shadow: 0 24px 64px color-mix(in oklab, #000000 50%, transparent);
  animation: .35s var(--spring) both es-fade-up;
}
.es-qr-frame {
  width: 240px;
  height: 240px;
  background: #ffffff;
  border-radius: 22px;
  padding: 16px;
  display: grid;
  place-items: center;
}
.es-qr-frame svg { width: 100%; height: 100%; display: block; }

/* Toast Pill */
.es-toast {
  position: fixed;
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translate(-50%, 100px);
  z-index: 950;
  background: var(--es-accent);
  color: var(--es-on-accent);
  padding: 10px 18px;
  border-radius: 999px;
  font-size: .88rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow: 0 10px 30px var(--es-accent-glow);
  transition: transform .38s var(--spring), opacity .25s ease;
  opacity: 0;
  pointer-events: none;
}
.es-toast.is-visible { transform: translate(-50%, 0); opacity: 1; }

.meta-grid { display: grid; gap: 6px; }
.meta-item {
  background: var(--es-card-inner);
  border: 1px solid var(--es-border);
  border-radius: 16px;
  padding: 12px 14px;
}
.meta-key { font-size: .74rem; color: var(--es-text-soft); text-transform: uppercase; letter-spacing: .05em; }
.meta-val { margin-top: 4px; font-size: .94rem; color: var(--es-text); word-break: break-all; font-weight: 600; }

.es-btn {
  border-radius: var(--radius-pill);
  transition: all var(--transition);
  cursor: pointer;
  white-space: normal;
  text-align: center;
  border: none;
  align-items: center;
  justify-content: center;
  gap: .6rem;
  padding: .9rem 1.4rem;
  min-height: 52px;
  font-size: 1rem;
  font-weight: 700;
  text-decoration: none;
  display: inline-flex;
  width: 100%;
}
.es-btn-primary {
  background: var(--es-accent);
  color: var(--es-on-accent);
  box-shadow: 0 4px 20px var(--es-accent-glow);
}
.es-btn-primary:hover {
  box-shadow: 0 8px 32px var(--es-accent-glow);
  transform: translateY(-2px) scale(1.015);
}

.es-footer {
  position: relative;
  z-index: 1;
  width: 100%;
  margin-top: 2rem;
  padding-top: 1.2rem;
  border-top: 1px solid var(--es-border);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: .85rem;
  color: var(--es-text-soft);
  animation: .7s .68s both es-fade-up;
}
.es-footer-author {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--es-text);
}
.es-footer-avatar {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  object-fit: cover;
  border: 1px solid var(--es-border-accent);
  background: #ffffff;
  flex-shrink: 0;
}
.es-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.es-footer-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--es-card-2);
  border: 1px solid var(--es-border);
  color: var(--es-text-soft);
  font-size: .82rem;
  font-weight: 600;
  transition: transform var(--transition), border-color .2s, color .2s, background .2s;
}
.es-footer-pill:hover {
  color: var(--es-accent);
  border-color: var(--es-border-accent);
  transform: translateY(-1px);
}
.es-footer-pill.is-support {
  background: var(--es-accent-subtle);
  border-color: var(--es-border-accent);
  color: var(--es-accent);
}
.es-footer-pill.is-support:hover {
  background: var(--es-accent);
  color: var(--es-on-accent);
}
.es-footer-ico-img {
  width: 16px;
  height: 16px;
  object-fit: contain;
  flex-shrink: 0;
}
.es-footer a { text-decoration: none; }
.es-footer-author:hover { color: var(--es-accent); }

.hidden { display: none !important; }
.es-ico-sprite {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}
.es-ico {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}
.es-ico-14 { width: 14px; height: 14px; }
.es-ico-15 { width: 15px; height: 15px; }
.es-ico-16 { width: 16px; height: 16px; }
.es-ico-18 { width: 18px; height: 18px; }
.es-ico-19 { width: 19px; height: 19px; }
.es-ico-20 { width: 20px; height: 20px; }
.es-ico-22 { width: 22px; height: 22px; }

.es-hero.is-compact { padding-bottom: 1.5rem; }
.es-hero-title.is-sub { font-size: clamp(1.8rem, 6vw, 3.1rem); }
.es-form-stack { display: flex; flex-direction: column; gap: 10px; }
.es-form-stack-lg { display: flex; flex-direction: column; gap: 12px; }
.es-flex-between { display: flex; width: 100%; justify-content: space-between; align-items: center; }
.es-block-title.is-compact { margin-bottom: 2px; }
.es-alias-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
  font-size: .75rem;
  color: var(--es-text-soft);
}
.es-alias-status { color: var(--es-text-soft); }
.es-alias-status.is-accent { color: var(--es-accent); }
.es-alias-status.is-danger { color: var(--es-danger); }
.es-btn-group.cols-2 { grid-template-columns: 1fr 1fr; }
.es-btn-chip-sm { height: 32px; border-radius: 999px; font-size: .78rem; padding: 0 12px; }
.es-history-list { display: flex; flex-direction: column; gap: 8px; }
.es-history-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.es-history-badges { display: flex; gap: 6px; align-items: center; }
.es-history-del { width: 30px; height: 30px; border-radius: 10px; }
.es-history-url { font-size: .94rem; }
.es-history-unlinked {
  font-size: .84rem;
  font-weight: 500;
  color: var(--es-err-ink);
}
.es-history-orig {
  font-size: .78rem;
  color: var(--es-text-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.es-history-action { height: 38px; }
.es-res-url-click { cursor: pointer; }
.es-modal-title { font-weight: 700; font-size: 1rem; }
.es-modal-close { width: 36px; height: 36px; border-radius: 50%; }
.es-qr-caption {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: .82rem;
  color: var(--es-accent);
  word-break: break-all;
  text-align: center;
}
.meta-val.is-short { color: var(--es-accent); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.es-copy-scratch { position: fixed; left: -9999px; opacity: 0; }

@media (max-width: 560px) {
  .es-page {
    padding: 2.35rem .85rem calc(3.25rem + env(safe-area-inset-bottom, 0px));
  }
  .es-top-github,
  .es-top-github-shape {
    width: 38px;
    height: 38px;
  }
  .es-top-github {
    top: max(12px, env(safe-area-inset-top, 0px));
    right: max(12px, env(safe-area-inset-right, 0px));
  }
  .es-top-github-ico {
    width: 17px;
    height: 17px;
  }
  .es-shape-outline { stroke-opacity: .11; }
  .es-bg-cookie .es-shape-outline { stroke-opacity: .09; }
  .es-bg-burst .es-shape-outline { stroke-opacity: .15; }
  .es-shape-dots { opacity: .42; }
  .es-bg-cookie .es-shape-dots { opacity: .38; }
  .es-bg-burst .es-shape-dots { opacity: .28; }
  .es-hero { padding: .35rem 0 1.65rem; }
  .es-hero-logo-wrap { margin-bottom: 1.25rem; }
  .es-hero-logo { width: 92px; height: 92px; scale: 1.12; }
  .es-hero-title { font-size: clamp(2.15rem, 11vw, 3.1rem); margin-bottom: .7rem; }
  .es-author-pill { font-size: .78rem; padding: 5px 12px 5px 9px; max-width: 100%; }
  .es-hero-tagline { font-size: .94rem; margin-top: .85rem; }

  .es-studio { border-radius: 22px; padding: 13px; gap: 9px; }
  .es-block { border-radius: 15px; padding: 12px; }
  .es-block-head { margin-bottom: 8px; }
  .es-block-title { font-size: .82rem; gap: 5px; }
  .es-block-meta { font-size: .72rem; }
  .es-icon-btn { width: 46px; height: 46px; }

  .es-btn-group.cols-4 { grid-template-columns: repeat(2, 1fr); gap: 4px; }
  .es-btn-group.cols-4 .es-btn-group-item { border-radius: 14px; }
  .es-history-card .es-btn-group-item { padding: 0 .45rem; font-size: .78rem; gap: .3rem; }

  .prefix-wrap span {
    padding: 11px 8px 11px 10px;
    font-size: .76rem;
    max-width: 48%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .prefix-wrap input { padding: 11px 10px; }

  .es-split-main, .es-split-toggle { height: 54px; font-size: 1rem; }
  .es-split-toggle { width: 52px; }
  .es-menu { min-width: min(235px, calc(100vw - 44px)); }

  .es-features-section { margin-top: 1.85rem; gap: .85rem; }
  .es-section-label { font-size: 1.05rem; }
  .es-marquee-wrap { gap: 8px; }
  .es-feature-chip { height: 38px; padding: 0 .85rem 0 .4rem; font-size: .78rem; gap: 6px; }
  .es-feature-chip-ico { width: 24px; height: 24px; }
  .es-shape-divider { margin-top: 1.5rem; gap: 10px; }
  .es-divider-pill { width: 36px; height: 36px; border-radius: 12px; }

  .es-cards-stack { margin-top: 1.15rem; gap: 9px; }
  .es-app-pill-card { padding: 8px 10px 8px 8px; gap: 10px; }
  .es-app-pill-badge { width: 42px; height: 42px; }
  .es-app-pill-title { font-size: .92rem; }
  .es-app-pill-sub { font-size: .76rem; }
  .es-app-pill-cta { width: 36px; height: 36px; }
  .es-back-card { padding: .95rem 1rem; gap: .85rem; border-radius: 18px; }
  .es-back-avatar, .es-back-icon { width: 42px; height: 42px; border-radius: 12px; }
  .es-back-title { font-size: .94rem; }
  .es-back-subtitle { font-size: .8rem; }

  .es-modal { padding: 18px; border-radius: 24px; }
  .es-qr-frame { width: min(220px, 64vw); height: min(220px, 64vw); padding: 12px; border-radius: 18px; }
  .es-footer { flex-wrap: wrap; justify-content: center; text-align: center; gap: 10px 18px; font-size: .8rem; margin-top: 1.65rem; }
}

@media (prefers-reduced-motion: reduce) {
  .es-bg-flower, .es-dot-band, .es-top-github, .es-hero-logo-wrap, .es-hero-logo .es-petal, .es-hero-logo .es-logo-frame, .es-hero-logo .es-logo-glyph, .es-hero-title, .es-author-pill, .es-hero-tagline, .es-studio, .es-history-wrap, .es-marquee-track, .es-divider-emblem, .es-app-pill-card, .es-back-card, .es-footer, .es-splash-logo {
    animation: none !important;
  }
  .es-marquee-clone { display: none; }
  .es-marquee-track { width: 100%; justify-content: center; }
  .es-marquee-group { flex-wrap: wrap; justify-content: center; padding-right: 0; }
  .es-page.es-splash-pending .es-bg-flower,
  .es-page.es-splash-pending .es-top-github,
  .es-page.es-splash-pending .es-hero-logo-wrap,
  .es-page.es-splash-pending .es-hero-title,
  .es-page.es-splash-pending .es-author-pill,
  .es-page.es-splash-pending .es-hero-tagline,
  .es-page.es-splash-pending .es-studio,
  .es-page.es-splash-pending .es-history-wrap,
  .es-page.es-splash-pending .es-features-section,
  .es-page.es-splash-pending .es-shape-divider,
  .es-page.es-splash-pending .es-cards-stack,
  .es-page.es-splash-pending .es-footer {
    opacity: 1 !important;
  }
  .es-splash { display: none !important; }
}
`;
