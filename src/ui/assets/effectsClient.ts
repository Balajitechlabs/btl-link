export const EFFECTS_JS = `(function initEsLinkEffects() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const THEME_MODE_KEY = 'eslink_theme_mode';
  let shapeVelocityKick = 0;

  // Smooth compositor-aligned dual-wave liquid ripple engine (amplitude=32, freq=10, decay=3.2, speed=920).
  const RIPPLE_AMP = 32;
  const RIPPLE_FREQ = 10;
  const RIPPLE_DECAY = 3.2;
  const RIPPLE_SPEED = 920;

  // Evaluate CSS cubic-bezier(0.25, 0.8, 0.25, 1) at normalized progress t in [0, 1]
  // so the subtle liquid meniscus stays locked onto the ViewTransition clipPath edge.
  function sampleEaseOutCubic(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 4; i++) {
      const m = 1 - u;
      const x = 3 * m * m * u * 0.25 + 3 * m * u * u * 0.25 + u * u * u;
      const dx = 3 * m * m * 0.25 + 6 * m * u * (0.25 - 0.25) + 3 * u * u * (1 - 0.25);
      if (Math.abs(dx) < 1e-5) break;
      u = Math.max(0, Math.min(1, u - (x - t) / dx));
    }
    const m = 1 - u;
    return 3 * m * m * u * 0.8 + 3 * m * u * u * 1.0 + u * u * u;
  }

  function parseColorToUnitRgb(val) {
    const s = (val || '').trim();
    if (s.indexOf('rgb') === 0 && s.indexOf('(') > 0 && s.indexOf(')') > 0) {
      const parts = s.slice(s.indexOf('(') + 1, s.indexOf(')')).split(',');
      if (parts.length >= 3) {
        return [
          Math.max(0, Math.min(1, parseFloat(parts[0]) / 255 || 0)),
          Math.max(0, Math.min(1, parseFloat(parts[1]) / 255 || 0)),
          Math.max(0, Math.min(1, parseFloat(parts[2]) / 255 || 0)),
        ];
      }
    }
    const clean = s.replace('#', '');
    if (clean.length === 6) {
      const n = parseInt(clean, 16);
      if (!Number.isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    return [0.28, 0.996, 0.74];
  }

  let liquidRenderer = null;

  function createLiquidCanvasShader(canvas) {
    if (liquidRenderer) return liquidRenderer;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false });
    if (gl) {
      const vsrc = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
      const fsrc = [
        'precision highp float;',
        'uniform vec2 uRes;',
        'uniform float uDpr;',
        'uniform vec2 uOrigin;',
        'uniform float uTime;',
        'uniform float uFrontR;',
        'uniform float uAmp;',
        'uniform float uFreq;',
        'uniform float uDecay;',
        'uniform float uSpeed;',
        'uniform float uStrength;',
        'uniform vec3 uAccent;',
        'uniform float uMono;',
        'float evalW(float lag){',
        '  if (lag <= 0.0) return 0.0;',
        '  float w1 = uAmp * sin(uFreq * lag) * exp(-uDecay * lag);',
        '  float st = max(0.0, lag - 0.22);',
        '  float w2 = (uAmp * 0.55) * sin(uFreq * 1.15 * st) * exp(-(uDecay * 0.8) * st);',
        '  return w1 + w2;',
        '}',
        'void main(){',
        '  vec2 pos = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;',
        '  vec2 delta = pos - uOrigin;',
        '  float rawDist = length(delta);',
        '  float ang = rawDist > 0.5 ? atan(delta.y, delta.x) : 0.0;',
        '  float wScale = 14.0 * smoothstep(20.0, 160.0, rawDist);',
        '  float wob = wScale * (0.55 * sin(5.0 * ang + 3.6 * uTime) + 0.30 * cos(9.0 * ang - 5.1 * uTime));',
        '  float lag = max(0.0, (uFrontR - rawDist) / uSpeed);',
        '  float lagOut = max(0.0, (uFrontR - (rawDist + 5.0)) / uSpeed);',
        '  float lagIn = max(0.0, (uFrontR - max(0.0, rawDist - 5.0)) / uSpeed);',
        '  float wC = evalW(lag);',
        '  float slope = (evalW(lagIn) - evalW(lagOut)) * 0.22;',
        '  float nrm = clamp(wC / max(1.0, uAmp), -1.1, 1.1);',
        '  float crest = clamp(max(0.0, nrm) * 0.72 + max(0.0, slope) * 0.85, 0.0, 1.0);',
        '  float rim = pow(clamp(abs(slope) * 1.1, 0.0, 1.0), 1.4);',
        '  float ringDist = abs((rawDist + wob * 0.45) - uFrontR);',
        '  float edgeGlow = exp(-pow(ringDist / 44.0, 2.0)) * exp(-uTime * 0.7);',
        '  vec3 tint = mix(uAccent, vec3(0.75, 0.85, 0.82), uMono * 0.25);',
        '  vec3 surface = mix(tint, vec3(1.0), clamp(rim * 0.35 + crest * 0.25, 0.0, 1.0));',
        '  float fadeTail = clamp(1.0 - max(0.0, uTime - 0.85) * 1.35, 0.0, 1.0);',
        '  float alpha = clamp((crest * 0.14 + rim * 0.12 + edgeGlow * 0.18) * uStrength * fadeTail, 0.0, 0.24);',
        '  gl_FragColor = vec4(max(vec3(0.0), surface) * alpha, alpha);',
        '}',
      ].join('\\n');

      function compileShader(type, src) {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      }
      const vs = compileShader(gl.VERTEX_SHADER, vsrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsrc);
      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          const locPos = gl.getAttribLocation(prog, 'aPos');
          const u = {
            res: gl.getUniformLocation(prog, 'uRes'),
            dpr: gl.getUniformLocation(prog, 'uDpr'),
            origin: gl.getUniformLocation(prog, 'uOrigin'),
            time: gl.getUniformLocation(prog, 'uTime'),
            frontR: gl.getUniformLocation(prog, 'uFrontR'),
            amp: gl.getUniformLocation(prog, 'uAmp'),
            freq: gl.getUniformLocation(prog, 'uFreq'),
            decay: gl.getUniformLocation(prog, 'uDecay'),
            speed: gl.getUniformLocation(prog, 'uSpeed'),
            strength: gl.getUniformLocation(prog, 'uStrength'),
            accent: gl.getUniformLocation(prog, 'uAccent'),
            mono: gl.getUniformLocation(prog, 'uMono'),
          };
          liquidRenderer = {
            render(vw, vh, dpr, ox, oy, elapsed, frontR, strength, accentRgb, isMono) {
              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.useProgram(prog);
              gl.bindBuffer(gl.ARRAY_BUFFER, buf);
              gl.enableVertexAttribArray(locPos);
              gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);
              gl.uniform2f(u.res, canvas.width, canvas.height);
              gl.uniform1f(u.dpr, dpr);
              gl.uniform2f(u.origin, ox, oy);
              gl.uniform1f(u.time, elapsed);
              gl.uniform1f(u.frontR, frontR);
              gl.uniform1f(u.amp, RIPPLE_AMP);
              gl.uniform1f(u.freq, RIPPLE_FREQ);
              gl.uniform1f(u.decay, RIPPLE_DECAY);
              gl.uniform1f(u.speed, RIPPLE_SPEED);
              gl.uniform1f(u.strength, strength);
              gl.uniform3f(u.accent, accentRgb[0], accentRgb[1], accentRgb[2]);
              gl.uniform1f(u.mono, isMono ? 1 : 0);
              gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            },
            clear() {
              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
            },
          };
          return liquidRenderer;
        }
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    liquidRenderer = {
      render(vw, vh, dpr, ox, oy, elapsed, frontR, strength, accentRgb) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        const col = 'rgb(' + Math.round(accentRgb[0] * 255) + ',' + Math.round(accentRgb[1] * 255) + ',' + Math.round(accentRgb[2] * 255) + ')';
        const r = Math.max(8, frontR);
        const a = Math.exp(-elapsed * 1.45) * strength * 0.24;
        const g = ctx.createRadialGradient(ox, oy, Math.max(0, r - 64), ox, oy, r + 32);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.55, col);
        g.addColorStop(0.82, '#ffffff');
        g.addColorStop(1, 'transparent');
        ctx.save();
        ctx.globalAlpha = Math.min(0.24, a);
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.lineWidth = 48;
        ctx.strokeStyle = g;
        ctx.stroke();
        ctx.restore();
      },
      clear() {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
    };
    return liquidRenderer;
  }

  let rippleRaf = 0;

  function syncRippleCanvasSize() {
    const canvas = document.getElementById('es-ripple-canvas');
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetW = Math.round(vw * dpr);
    const targetH = Math.round(vh * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { canvas, vw, vh, dpr };
  }
  syncRippleCanvasSize();
  window.addEventListener('resize', syncRippleCanvasSize, { passive: true });

  function playLiquidRipple(originX, originY, strength, maxRadius, sweepMs) {
    if (reducedMotion) return;
    const sized = syncRippleCanvasSize();
    if (!sized) return;
    const renderer = createLiquidCanvasShader(sized.canvas);
    if (!renderer) return;

    if (rippleRaf) cancelAnimationFrame(rippleRaf);

    const { vw, vh, dpr } = sized;

    const ampScale = strength || 1;
    const reach = maxRadius || (Math.hypot(Math.max(originX, vw - originX), Math.max(originY, vh - originY)) + 120);
    const sweepSec = Math.max(1.0, (sweepMs || 1450) / 1000);
    const totalDurationSec = Math.max(sweepSec + 0.55, 1.95);

    const isMono = document.documentElement.classList.contains('es-mono');
    const accentProbe = document.querySelector('.es-block-title, .es-section-label, .es-footer a');
    const resolvedAccent = accentProbe ? getComputedStyle(accentProbe).color : '';
    const accentRgb = parseColorToUnitRgb(resolvedAccent);

    shapeVelocityKick += 56 * ampScale;
    const t0 = performance.now();

    function frame(now) {
      const elapsed = (now - t0) / 1000;
      if (elapsed >= totalDurationSec) {
        renderer.clear();
        rippleRaf = 0;
        return;
      }
      const p = Math.min(1, elapsed / sweepSec);
      const frontR = sampleEaseOutCubic(p) * reach + Math.max(0, elapsed - sweepSec) * RIPPLE_SPEED * 0.45;
      renderer.render(vw, vh, dpr, originX, originY, elapsed, frontR, ampScale, accentRgb, isMono);
      rippleRaf = requestAnimationFrame(frame);
    }

    rippleRaf = requestAnimationFrame(frame);
  }

  function setMonochromeTheme(enabled, silent) {
    document.documentElement.classList.toggle('es-mono', enabled);
    document.querySelectorAll('[data-mono-toggle]').forEach((el) => {
      el.setAttribute('aria-pressed', String(enabled));
    });
    if (!silent && typeof window.esShowToast === 'function') {
      window.esShowToast(enabled ? 'Monochrome B&W mode' : 'Mint accent mode');
    }
  }
  // Monochrome B&W is the default theme; switch to Mint only if saved by user toggle.
  try {
    const savedMode = localStorage.getItem(THEME_MODE_KEY);
    if (savedMode === 'accent') {
      setMonochromeTheme(false, true);
    } else {
      setMonochromeTheme(true, true);
    }
  } catch { /* Ignore restricted storage */ }

  // Intro splash: show only the BTL-link logo centered when at top of page,
  // glide it smoothly into its hero slot, and cascade the page behind it.
  function runIntroSplashFlight() {
    const pageEl = document.querySelector('.es-page');
    const splashEl = document.getElementById('es-splash');
    const splashBg = document.getElementById('es-splash-bg');
    const splashLogo = document.getElementById('es-splash-logo');
    const heroLogoWrap = document.querySelector('[data-mono-toggle]');
    let revealed = false;

    function revealPage() {
      if (revealed) return;
      revealed = true;
      document.documentElement.classList.remove('es-splash-lock');
      if (pageEl) {
        pageEl.classList.remove('es-splash-pending');
        pageEl.classList.add('es-splash-ready');
      }
      if (heroLogoWrap) heroLogoWrap.style.opacity = '1';
      if (splashEl) splashEl.style.display = 'none';
    }

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) revealPage();
    });
    window.addEventListener('error', revealPage, { once: true });

    if (!splashEl || !splashBg || !splashLogo || !heroLogoWrap || reducedMotion || window.scrollY > 120 || document.hidden) {
      revealPage();
      return;
    }

    document.documentElement.classList.add('es-splash-lock');
    setTimeout(revealPage, 1650);

    setTimeout(() => {
      if (revealed || window.scrollY > 120 || document.hidden) {
        revealPage();
        return;
      }
      const fromRect = splashLogo.getBoundingClientRect();
      const toSvg = heroLogoWrap.querySelector('.es-hero-logo') || heroLogoWrap;
      const toRect = toSvg.getBoundingClientRect();
      if (!fromRect.width || !toRect.width || toRect.bottom < 0) {
        revealPage();
        return;
      }
      const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      const sc = toRect.width / fromRect.width;

      if (heroLogoWrap) heroLogoWrap.style.opacity = '0';
      splashLogo.style.animation = 'none';
      splashLogo.style.transition = 'transform .72s cubic-bezier(.22, 1, .36, 1), opacity .18s ease';
      requestAnimationFrame(() => {
        splashLogo.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        setTimeout(() => {
          splashBg.style.opacity = '0';
          if (pageEl) {
            pageEl.classList.remove('es-splash-pending');
            pageEl.classList.add('es-splash-ready');
          }
        }, 320);
      });

      setTimeout(() => {
        revealPage();
        splashLogo.style.opacity = '0';
        const r = heroLogoWrap.getBoundingClientRect();
        playLiquidRipple(r.left + r.width / 2, r.top + r.height / 2, 0.52, Math.hypot(window.innerWidth, window.innerHeight) * 0.85, 1180);
      }, 740);
    }, 340);
  }
  runIntroSplashFlight();

  let activeVt = null;
  document.querySelectorAll('[data-mono-toggle]').forEach((el) => {
    const handleLogoToggle = (ev) => {
      const next = !document.documentElement.classList.contains('es-mono');
      try { localStorage.setItem(THEME_MODE_KEY, next ? 'mono' : 'accent'); } catch { /* Ignore */ }

      const rect = el.getBoundingClientRect();
      const ox = (ev && typeof ev.clientX === 'number' && ev.clientX > 0) ? ev.clientX : rect.left + rect.width / 2;
      const oy = (ev && typeof ev.clientY === 'number' && ev.clientY > 0) ? ev.clientY : rect.top + rect.height / 2;

      if (!reducedMotion && typeof document.startViewTransition === 'function') {
        if (activeVt && typeof activeVt.skipTransition === 'function') {
          try { activeVt.skipTransition(); } catch { /* Ignore */ }
        }
        const maxRadius = Math.hypot(
          Math.max(ox, window.innerWidth - ox),
          Math.max(oy, window.innerHeight - oy),
        ) + 40;
        const sweepMs = Math.max(880, Math.min(1180, Math.round((maxRadius / RIPPLE_SPEED) * 1000 * 0.78)));
        const vt = document.startViewTransition(() => setMonochromeTheme(next, true));
        activeVt = vt;

        if (!reducedMotion && typeof el.animate === 'function') {
          el.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(0.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }],
            { duration: 420, easing: 'cubic-bezier(.25, .8, .25, 1)' },
          );
        }

        vt.ready.then(() => {
          if (activeVt !== vt) return;
          document.documentElement.animate(
            { clipPath: ['circle(0px at ' + ox + 'px ' + oy + 'px)', 'circle(' + maxRadius + 'px at ' + ox + 'px ' + oy + 'px)'] },
            { duration: sweepMs, easing: 'cubic-bezier(.25, .8, .25, 1)', pseudoElement: '::view-transition-new(root)' },
          );
          playLiquidRipple(ox, oy, 0.82, maxRadius, sweepMs);
        }).catch(() => {
          playLiquidRipple(ox, oy, 0.82, maxRadius, sweepMs);
        });
        vt.finished.finally(() => {
          if (activeVt === vt) {
            activeVt = null;
            if (typeof window.esShowToast === 'function') {
              window.esShowToast(next ? 'Monochrome B&W mode' : 'Mint accent mode');
            }
          }
        });
      } else {
        setMonochromeTheme(next, false);
        playLiquidRipple(ox, oy, 0.82, Math.hypot(window.innerWidth, window.innerHeight), 980);
      }
    };
    el.addEventListener('click', handleLogoToggle);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleLogoToggle(null);
      }
    });
  });

  const flowerEl = document.querySelector('#es-shape-flower');
  const cookieEl = document.querySelector('#es-shape-cookie');
  const burstEl = document.querySelector('#es-shape-burst');

  const COOKIE_D = "M178.73 6.2068C238.87 -19.9132 299.91 41.1269 273.79 101.267L269.47 111.207C261.5 129.577 261.5 150.417 269.47 168.787L273.79 178.727C299.91 238.867 238.87 299.907 178.73 273.787L168.79 269.467C150.42 261.497 129.58 261.497 111.21 269.467L101.27 273.787C41.1281 299.907 -19.9139 238.867 6.20706 178.727L10.5261 168.787C18.5011 150.417 18.5011 129.577 10.5261 111.207L6.20706 101.267C-19.9139 41.1269 41.1281 -19.9132 101.27 6.2068L111.21 10.5269C129.58 18.4969 150.42 18.4969 168.79 10.5269L178.73 6.2068Z";
  const BURST_D = "M273.13 46.8625C261.25 34.988 234.19 40.8597 201.55 59.6813C191.77 23.2855 176.79 2.9362e-06 160 0C143.2 -2.9362e-06 128.22 23.2841 118.45 59.6779C85.7999 40.8581 58.75 34.9874 46.87 46.8614C35 58.7367 40.8699 85.7963 59.6899 118.446C23.2899 128.222 0 143.204 0 160C0 176.793 23.2801 191.773 59.6801 201.549C40.8501 234.2 34.98 261.261 46.85 273.137C58.73 285.013 85.7899 279.138 118.44 260.31C128.22 296.711 143.2 320 160 320C176.79 320 191.77 296.709 201.55 260.307C234.21 279.136 261.27 285.012 273.15 273.136C285.02 261.26 279.15 234.2 260.32 201.549C296.72 191.773 320 176.793 320 160C320 143.204 296.71 128.222 260.3 118.446C279.13 85.7966 285 58.7376 273.13 46.8625Z";

  function applyShapePath(svgEl, pathData) {
    if (!svgEl) return;
    svgEl.querySelectorAll('path').forEach((p) => p.setAttribute('d', pathData));
  }

  function createShapeMorpher(svgEl, d, size) {
    if (!svgEl || !svgEl.querySelector('path')) return () => {};
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    probe.setAttribute('d', d);
    const totalLen = probe.getTotalLength();
    const center = size / 2;
    const samples = [];
    let maxR = 0;
    for (let i = 0; i < 360; i++) {
      const pt = probe.getPointAtLength((i / 360) * totalLen);
      const r = Math.hypot(pt.x - center, pt.y - center);
      if (r > maxR) maxR = r;
      samples.push({ a: Math.atan2(pt.y - center, pt.x - center), r });
    }
    let lastDepth = -1;
    return (depth) => {
      if (Math.abs(depth - lastDepth) < 0.002) return;
      lastDepth = depth;
      const pts = samples.map(({ a, r }) => {
        const rr = (100 / maxR) * (maxR - (maxR - r) * depth);
        return (100 + rr * Math.cos(a)).toFixed(2) + ' ' + (100 + rr * Math.sin(a)).toFixed(2);
      });
      applyShapePath(svgEl, 'M' + pts.join(' L') + 'Z');
    };
  }

  function createFlowerMorpher(svgEl) {
    let lastDepth = -1;
    return (depth) => {
      if (!svgEl || Math.abs(depth - lastDepth) < 0.0005) return;
      lastDepth = depth;
      const pts = [];
      for (let i = 0; i < 360; i++) {
        const a = (i / 360) * Math.PI * 2;
        const r = 100 * (1 - 2 * depth * ((1 - Math.cos(12 * a)) / 2));
        pts.push((100 + r * Math.cos(a)).toFixed(2) + ' ' + (100 + r * Math.sin(a)).toFixed(2));
      }
      applyShapePath(svgEl, 'M' + pts.join(' L') + 'Z');
    };
  }

  const morphFlower = createFlowerMorpher(flowerEl);
  const morphCookie = createShapeMorpher(cookieEl, COOKIE_D, 280);
  const morphBurst = createShapeMorpher(burstEl, BURST_D, 320);

  morphFlower(0.09);
  morphCookie(1);
  morphBurst(1);

  if (!reducedMotion && flowerEl) {
    let angle = 0;
    let velocity = 0;
    let dir = 1;
    let lastScroll = window.scrollY || 0;
    let lastTime = performance.now();

    window.addEventListener('scroll', () => {
      const current = window.scrollY || 0;
      const delta = current - lastScroll;
      lastScroll = current;
      velocity = Math.max(-120, Math.min(120, velocity + 0.25 * delta));
      if (delta !== 0) dir = Math.sign(delta);
    }, { passive: true });

    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (shapeVelocityKick > 0.05) {
        velocity += shapeVelocityKick * dt;
        shapeVelocityKick *= Math.exp(-3.2 * dt);
      }
      velocity *= Math.exp(-1.6 * dt);
      angle = (angle + ((360 * dir) / 140 + velocity) * dt) % 360;
      const morphStrength = 1 - 0.75 * Math.min(1, Math.abs(velocity) / 80);

      flowerEl.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
      if (burstEl) burstEl.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
      if (cookieEl) cookieEl.style.transform = 'rotate(' + (-angle).toFixed(2) + 'deg)';

      morphFlower(0.09 * morphStrength);
      morphCookie(morphStrength);
      morphBurst(morphStrength);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Smooth trailing custom desktop cursor
  const cursor = document.getElementById('es-cursor');
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let targetX = -100, targetY = -100, curX = -100, curY = -100, active = false;
    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        curX = targetX;
        curY = targetY;
        active = true;
        cursor.classList.add('active');
      }
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      active = false;
      cursor.classList.remove('active');
    });
    document.addEventListener('mouseover', (e) => {
      const hit = e.target && e.target.closest && e.target.closest('a,button,input,label,.es-back-card,.es-history-card');
      cursor.classList.toggle('hover', Boolean(hit));
    });
    (function follow() {
      if (active) {
        curX += (targetX - curX) * 0.25;
        curY += (targetY - curY) * 0.25;
        cursor.style.left = curX.toFixed(1) + 'px';
        cursor.style.top = curY.toFixed(1) + 'px';
      }
      requestAnimationFrame(follow);
    })();
  }

  window.esFormatDiff = function (expiresAtMs) {
    const diff = Math.floor((expiresAtMs - Date.now()) / 1000);
    if (diff <= 0) return 'Expired';
    const d = Math.floor(diff / 86400);
    const h = Math.floor((diff % 86400) / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    if (d > 0) return d + 'd ' + h + 'h ' + m + 'm';
    if (h > 0) return h + 'h ' + m + 'm ' + s + 's';
    if (m > 0) return m + 'm ' + s + 's';
    return s + 's';
  };

  window.esBindQrModal = function () {
    const modal = document.getElementById('qr-modal');
    const frame = document.getElementById('qr-frame');
    const caption = document.getElementById('qr-caption');
    const closeBtn = document.getElementById('qr-close-btn');
    const copyBtn = document.getElementById('qr-copy-btn');
    const dlBtn = document.getElementById('qr-dl-btn');
    if (!modal || !frame || !caption) return () => {};

    let activeUrl = '';
    let activeSvg = '';

    async function open(url) {
      activeUrl = url;
      caption.textContent = url;
      frame.textContent = 'Generating QR…';
      modal.classList.remove('hidden');
      try {
        const res = await fetch('/api/qr?text=' + encodeURIComponent(url));
        if (!res.ok) throw new Error('QR error');
        const svg = await res.text();
        activeSvg = svg;
        frame.innerHTML = svg;
      } catch {
        frame.textContent = 'Could not generate QR.';
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.classList.add('hidden'); });
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (activeUrl) window.esCopyText(activeUrl, 'Copied!');
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        if (!activeSvg) return;
        const blob = new Blob([activeSvg], { type: 'image/svg+xml' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const safeHost = (window.location.hostname || 'shortlink').replace(/[^a-z0-9.-]/gi, '_');
        a.href = blobUrl;
        a.download = safeHost + '-qr.svg';
        a.click();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      });
    }
    return open;
  };

  window.esCopyText = async function (text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        window.esShowToast(successMsg || 'Copied!');
        return true;
      }
    } catch {
      // Fallback below when Clipboard API is restricted by permissions.
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.className = 'es-copy-scratch';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(area);
      window.esShowToast(copied ? (successMsg || 'Copied!') : 'Copy failed. Copy the link manually.');
      return copied;
    } catch {
      window.esShowToast('Copy failed. Copy the link manually.');
      return false;
    }
  };

  window.esIcon = function (name, size) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', size ? 'es-ico es-ico-' + size : 'es-ico');
    svg.setAttribute('aria-hidden', 'true');
    if (size) {
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(size));
    }
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#es-ico-' + name);
    svg.appendChild(use);
    return svg;
  };

  window.esShowToast = function (msg) {
    const toast = document.getElementById('es-toast');
    const msgEl = document.getElementById('es-toast-msg');
    if (!toast || !msgEl) return;
    msgEl.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(window.__esToastTimer);
    window.__esToastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2000);
  };

  // Link Inspector live countdown and QR handlers.
  const inspectCountdown = document.getElementById('inspect-countdown');
  if (inspectCountdown) {
    const exp = Number(inspectCountdown.dataset.exp);
    const isOneTime = inspectCountdown.dataset.onetime === '1';
    setInterval(() => {
      const label = window.esFormatDiff(exp);
      if (label === 'Expired') {
        inspectCountdown.textContent = 'Expired';
      } else {
        inspectCountdown.textContent = isOneTime ? '1-View · ' + label + ' max' : label + ' left';
      }
    }, 1000);
  }
  const inspectActions = document.getElementById('inspect-actions');
  if (inspectActions) {
    const shortUrl = inspectActions.dataset.shortUrl || '';
    const openQr = window.esBindQrModal();
    document.getElementById('inspect-copy-btn')?.addEventListener('click', () => {
      if (shortUrl) window.esCopyText(shortUrl, 'Copied!');
    });
    document.getElementById('inspect-qr-btn')?.addEventListener('click', () => {
      if (shortUrl) openQr(shortUrl);
    });
  }
})();`;
