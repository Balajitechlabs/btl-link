export const STUDIO_JS = `(function initEsLinkStudio() {
  const bootEl = document.getElementById('es-boot');
  if (!bootEl) return;
  let boot = {};
  try { boot = JSON.parse(bootEl.textContent || '{}'); } catch { boot = {}; }

  const RESERVED = new Set(boot.reserved || []);
  const TRACKING = new Set(boot.tracking || []);
  const MAX_SLUG = boot.maxSlugLength || 32;
  const DEFAULT_SLUG_LEN = boot.defaultSlugLength || 6;
  const HISTORY_KEY = 'eslink_history_v1';
  const LEGACY_HISTORY_KEY = 'essentials_shortener_history_v1';

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function writeStorage(key, val) {
    try { localStorage.setItem(key, val); } catch { /* Ignore restricted storage */ }
  }
  function deleteStorage(key) {
    try { localStorage.removeItem(key); } catch { /* Ignore restricted storage */ }
  }

  let selectedTtl = boot.defaultTtl || '24h';
  let latestShortUrl = '';

  const urlInput = document.getElementById('url-input');
  const slugInput = document.getElementById('slug-input');
  const passInput = document.getElementById('pass-input');
  const stripInput = document.getElementById('strip-input');
  const previewWrap = document.getElementById('live-preview-wrap');
  const previewSlug = document.getElementById('preview-slug');
  const trackerPill = document.getElementById('tracker-pill');
  const trackerPillText = document.getElementById('tracker-pill-text');
  const aliasHint = document.getElementById('alias-hint');
  const aliasCount = document.getElementById('alias-count');
  const errBox = document.getElementById('err-box');
  const resBox = document.getElementById('res-box');
  const resUrl = document.getElementById('res-url');
  const resBadge = document.getElementById('res-badge');
  const submitBtn = document.getElementById('submit-btn');
  const submitLabel = document.getElementById('submit-label');
  const submitTtlBadge = document.getElementById('submit-ttl-badge');
  const expMetaNote = document.getElementById('exp-meta-note');
  const splitToggle = document.getElementById('split-toggle');
  const splitMenu = document.getElementById('split-menu');

  function updateLivePreview() {
    const rawUrl = urlInput.value.trim();
    const slug = slugInput.value.trim();
    previewSlug.textContent = slug || '<auto-' + DEFAULT_SLUG_LEN + '>';
    previewWrap.classList.toggle('hidden', !rawUrl && !slug);

    if (!rawUrl || !stripInput.checked) {
      trackerPill.classList.add('hidden');
      return;
    }
    try {
      const normalized = /^https?:\\/\\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
      const parsed = new URL(normalized);
      let strippedCount = 0;
      for (const k of parsed.searchParams.keys()) {
        if (TRACKING.has(k.toLowerCase())) strippedCount++;
      }
      if (strippedCount > 0) {
        trackerPillText.textContent = strippedCount + ' tracking param' + (strippedCount > 1 ? 's' : '') + ' will be stripped';
        trackerPill.classList.remove('hidden');
      } else {
        trackerPill.classList.add('hidden');
      }
    } catch {
      trackerPill.classList.add('hidden');
    }
  }

  urlInput.addEventListener('input', () => { errBox.classList.add('hidden'); updateLivePreview(); });
  stripInput.addEventListener('change', updateLivePreview);

  let aliasCheckTimer = null;
  let latestAliasCheckId = 0;

  function setAliasHint(text, tone) {
    aliasHint.textContent = text;
    aliasHint.classList.remove('is-accent', 'is-danger');
    if (tone === 'accent') aliasHint.classList.add('is-accent');
    if (tone === 'danger') aliasHint.classList.add('is-danger');
  }

  async function checkCustomAliasAvailability(slug) {
    if (!slug) {
      setAliasHint('Letters, numbers, - and _');
      return;
    }
    if (RESERVED.has(slug.toLowerCase())) {
      setAliasHint('Reserved alias. Please choose another.', 'danger');
      return;
    }
    const reqId = ++latestAliasCheckId;
    setAliasHint('Checking availability...');
    try {
      const res = await fetch('/api/alias/' + encodeURIComponent(slug));
      const data = await res.json().catch(() => null);
      if (reqId !== latestAliasCheckId || !data) return;
      if (data.available) {
        setAliasHint('Available and ready to claim', 'accent');
      } else if (data.reason === 'taken') {
        setAliasHint('Already in use. Active aliases cannot be overwritten.', 'danger');
      } else {
        setAliasHint(data.error || 'Alias unavailable', 'danger');
      }
    } catch {
      if (reqId === latestAliasCheckId) {
        setAliasHint('Letters, numbers, - and _');
      }
    }
  }

  slugInput.addEventListener('input', () => {
    errBox.classList.add('hidden');
    const clean = slugInput.value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_SLUG);
    if (clean !== slugInput.value) slugInput.value = clean;
    aliasCount.textContent = clean.length + ' / ' + MAX_SLUG;
    clearTimeout(aliasCheckTimer);
    if (!clean) {
      checkCustomAliasAvailability('');
    } else if (RESERVED.has(clean.toLowerCase())) {
      checkCustomAliasAvailability(clean);
    } else {
      setAliasHint('Checking availability...');
      aliasCheckTimer = setTimeout(() => checkCustomAliasAvailability(clean), 260);
    }
    updateLivePreview();
  });

  function applyTtlSelection(ttl) {
    selectedTtl = ttl;
    document.querySelectorAll('[data-ttl]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.ttl === ttl);
    });
    submitTtlBadge.textContent = ttl === 'once' ? '1-View' : ttl;
    if (expMetaNote) {
      expMetaNote.textContent = ttl === 'once' ? 'Burns after 1st view · max 24h' : 'No permanent links';
    }
  }

  document.querySelectorAll('[data-ttl]').forEach((btn) => {
    btn.addEventListener('click', () => applyTtlSelection(btn.dataset.ttl));
  });

  function toggleAccordion(id, forceOpen) {
    const el = document.getElementById(id);
    const btn = el.querySelector('.es-accordion-head');
    const next = forceOpen !== undefined ? forceOpen : !el.classList.contains('is-open');
    el.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', String(next));
  }
  document.getElementById('acc-alias-btn').addEventListener('click', () => toggleAccordion('acc-alias'));
  document.getElementById('acc-pass-btn').addEventListener('click', () => toggleAccordion('acc-pass'));

  // Prefill ?url=, ?ttl=, and ?alias= when opened from Essentials, share sheets, or expired links.
  const queryParams = new URLSearchParams(window.location.search);
  const queryUrl = queryParams.get('url');
  if (queryUrl) {
    urlInput.value = queryUrl.trim();
    updateLivePreview();
  }
  const queryTtl = queryParams.get('ttl');
  if (queryTtl && ['24h', '48h', '7d', 'once'].includes(queryTtl.toLowerCase())) {
    applyTtlSelection(queryTtl.toLowerCase());
  }
  const queryAlias = queryParams.get('alias');
  if (queryAlias) {
    const cleaned = queryAlias.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_SLUG);
    if (cleaned) {
      slugInput.value = cleaned;
      aliasCount.textContent = cleaned.length + ' / ' + MAX_SLUG;
      toggleAccordion('acc-alias', true);
      updateLivePreview();
      checkCustomAliasAvailability(cleaned);
    }
  }

  document.getElementById('toggle-pass-vis').addEventListener('click', () => {
    const isPwd = passInput.type === 'password';
    passInput.type = isPwd ? 'text' : 'password';
    const useEl = document.querySelector('#toggle-pass-vis use');
    if (useEl) useEl.setAttribute('href', '#es-ico-' + (isPwd ? 'visibility_off' : 'visibility'));
  });

  async function pasteClipboard() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        urlInput.value = text;
        updateLivePreview();
        window.esShowToast('Pasted from clipboard');
      }
    } catch {
      window.esShowToast('Clipboard permission denied');
    }
  }
  document.getElementById('paste-btn').addEventListener('click', pasteClipboard);

  function closeSplitMenu() {
    splitMenu.classList.remove('is-open');
    splitToggle.classList.remove('is-open');
    splitToggle.setAttribute('aria-expanded', 'false');
  }
  splitToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !splitMenu.classList.contains('is-open');
    splitMenu.classList.toggle('is-open', open);
    splitToggle.classList.toggle('is-open', open);
    splitToggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', closeSplitMenu);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSplitMenu(); });

  splitMenu.querySelectorAll('.es-menu-item').forEach((item) => {
    item.addEventListener('click', () => {
      const action = item.dataset.action;
      closeSplitMenu();
      if (action === 'alias') toggleAccordion('acc-alias');
      if (action === 'pass') toggleAccordion('acc-pass');
      if (action === 'paste') pasteClipboard();
      if (action === 'reset') {
        document.getElementById('shorten-form').reset();
        slugInput.value = '';
        passInput.value = '';
        aliasCount.textContent = '0 / ' + MAX_SLUG;
        applyTtlSelection(boot.defaultTtl || '24h');
        errBox.classList.add('hidden');
        resBox.classList.add('hidden');
        updateLivePreview();
        window.esShowToast('Studio reset');
      }
    });
  });

  function loadRecentLinks() {
    try {
      const raw = readStorage(HISTORY_KEY) || readStorage(LEGACY_HISTORY_KEY);
      return JSON.parse(raw || '[]');
    } catch {
      return [];
    }
  }
  function saveRecentLinks(items) {
    writeStorage(HISTORY_KEY, JSON.stringify(items.slice(0, 25)));
  }

  function makeSegAction(icon, label, tag, extra) {
    const el = document.createElement(tag);
    el.className = 'es-btn-group-item es-history-action';
    if (tag === 'button') el.type = 'button';
    if (extra) Object.assign(el, extra);
    const ic = window.esIcon(icon, 18);
    const tx = document.createElement('span');
    tx.textContent = label;
    el.append(ic, tx);
    return el;
  }

  function renderRecentLinks() {
    const items = loadRecentLinks();
    const wrap = document.getElementById('history-wrap');
    const list = document.getElementById('history-list');
    const count = document.getElementById('history-count');
    count.textContent = 'Recent Links (' + items.length + ')';
    wrap.classList.toggle('hidden', items.length === 0);
    list.innerHTML = '';

    items.forEach((item) => {
      if (!item || typeof item.shortUrl !== 'string' || !/^https?:\\/\\//i.test(item.shortUrl)) return;
      const expired = Boolean(item.serverExpired) || item.expiresAt <= Date.now();
      const card = document.createElement('div');
      card.className = 'es-history-card' + (expired ? ' is-expired' : '');

      const top = document.createElement('div');
      top.className = 'es-history-top';
      const badges = document.createElement('div');
      badges.className = 'es-history-badges';

      const timerChip = document.createElement('span');
      timerChip.className = 'es-chip' + (expired ? ' expired' : '');
      if (expired) {
        timerChip.textContent = 'Expired';
      } else {
        timerChip.dataset.expiresAt = String(item.expiresAt);
        timerChip.textContent = window.esFormatDiff(item.expiresAt);
      }
      badges.appendChild(timerChip);

      if (item.oneTime) {
        const burnChip = document.createElement('span');
        burnChip.className = 'es-chip';
        burnChip.textContent = '1-View';
        badges.appendChild(burnChip);
      }

      if (item.isPasswordProtected) {
        const lockChip = document.createElement('span');
        lockChip.className = 'es-chip';
        lockChip.textContent = 'PIN';
        badges.appendChild(lockChip);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'es-icon-btn es-history-del';
      delBtn.setAttribute('aria-label', 'Remove from recent links');
      delBtn.appendChild(window.esIcon('close', 16));
      delBtn.onclick = () => {
        saveRecentLinks(loadRecentLinks().filter((x) => x.shortUrl !== item.shortUrl));
        renderRecentLinks();
      };
      top.append(badges, delBtn);

      const oUrl = document.createElement('div');
      oUrl.className = 'es-history-orig';
      oUrl.textContent = item.originalUrl;

      if (expired) {
        const unlinked = document.createElement('div');
        unlinked.className = 'es-history-unlinked';
        unlinked.textContent = 'Short link expired and unlinked';
        card.append(top, unlinked, oUrl);
      } else {
        const sUrl = document.createElement('div');
        sUrl.className = 'es-result-url es-history-url';
        sUrl.textContent = item.shortUrl;

        const acts = document.createElement('div');
        acts.className = 'es-btn-group';
        const cBtn = makeSegAction('content_copy', 'Copy', 'button');
        cBtn.onclick = () => window.esCopyText(item.shortUrl, 'Copied!');

        const iLink = makeSegAction('visibility', 'Inspect', 'a', {
          href: item.shortUrl + '+',
          target: '_blank',
          rel: 'noopener',
        });

        const qBtn = makeSegAction('qr_code_2', 'QR', 'button');
        qBtn.onclick = () => openQrModal(item.shortUrl);

        acts.append(cBtn, iLink, qBtn);
        card.append(top, sUrl, oUrl, acts);
      }
      list.appendChild(card);
    });
  }

  async function syncHistoryStatuses() {
    const items = loadRecentLinks();
    const candidates = items.filter((item) => item && !item.serverExpired && item.expiresAt > Date.now() && typeof item.shortUrl === 'string');
    if (!candidates.length) return;

    const slugToUrl = new Map();
    candidates.forEach((item) => {
      try {
        const slug = new URL(item.shortUrl).pathname.split('/').filter(Boolean)[0] || '';
        if (slug) slugToUrl.set(slug, item.shortUrl);
      } catch {
        // Ignore malformed local history URL
      }
    });
    if (!slugToUrl.size) return;

    try {
      const res = await fetch('/api/links/status', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slugs: [...slugToUrl.keys()].slice(0, 25) }),
      });
      if (!res.ok) return;
      const data = await res.json();
      const statuses = (data && data.statuses) || {};
      let changed = false;
      const updated = loadRecentLinks().map((item) => {
        try {
          const slug = new URL(item.shortUrl).pathname.split('/').filter(Boolean)[0] || '';
          const st = slug ? statuses[slug] : null;
          if (st && st.active === false && !item.serverExpired) {
            changed = true;
            return Object.assign({}, item, { serverExpired: true });
          }
        } catch {
          // Ignore invalid URL
        }
        return item;
      });
      if (changed) {
        saveRecentLinks(updated);
        renderRecentLinks();
      }
    } catch {
      // Ignore offline status probe failure
    }
  }

  setInterval(() => {
    let needsRerender = false;
    document.querySelectorAll('[data-expires-at]').forEach((el) => {
      const label = window.esFormatDiff(Number(el.dataset.expiresAt));
      el.textContent = label;
      if (label === 'Expired') needsRerender = true;
    });
    if (needsRerender) renderRecentLinks();
  }, 1000);

  document.getElementById('clear-history-btn').addEventListener('click', () => {
    deleteStorage(HISTORY_KEY);
    deleteStorage(LEGACY_HISTORY_KEY);
    renderRecentLinks();
    window.esShowToast('History cleared');
  });
  renderRecentLinks();
  syncHistoryStatuses();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncHistoryStatuses();
  });

  // Render SVG QR codes through local /api/qr with no external CDN requests.
  const openQrModal = window.esBindQrModal();

  // Submit the form with Cmd/Ctrl + Enter.
  document.getElementById('shorten-form').addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      submitBtn.click();
    }
  });

  // Copy the created short URL when clicking it directly.
  resUrl.classList.add('es-res-url-click');
  resUrl.title = 'Click to copy';
  resUrl.addEventListener('click', () => {
    if (latestShortUrl) window.esCopyText(latestShortUrl, 'Copied to clipboard!');
  });

  document.getElementById('shorten-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('hidden');
    resBox.classList.add('hidden');
    submitBtn.disabled = true;
    submitLabel.textContent = 'Shortening...';

    try {
      const payload = {
        url: urlInput.value.trim(),
        expiration: selectedTtl,
        stripTracking: stripInput.checked,
      };
      const slug = slugInput.value.trim();
      const pass = passInput.value.trim();
      if (slug) payload.customSlug = slug;
      if (pass) payload.passcode = pass;

      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not shorten URL (' + res.status + ').');

      latestShortUrl = data.shortUrl;
      resUrl.textContent = data.shortUrl;
      resBadge.textContent = (data.oneTime ? '1-View' : data.expiration) + (data.isPasswordProtected ? ' · PIN' : '');
      document.getElementById('open-btn').href = data.shortUrl;
      document.getElementById('inspect-btn').href = data.shortUrl + '+';
      resBox.classList.remove('hidden');

      const hist = loadRecentLinks().filter((x) => x.shortUrl !== data.shortUrl);
      hist.unshift({
        shortUrl: data.shortUrl,
        originalUrl: payload.url,
        expiresAt: data.expiresAt,
        oneTime: Boolean(data.oneTime),
        isPasswordProtected: Boolean(data.isPasswordProtected),
      });
      saveRecentLinks(hist);
      renderRecentLinks();
      window.esShowToast('Short link ready!');
    } catch (err) {
      errBox.textContent = err.message || 'Something went wrong.';
      errBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitLabel.textContent = 'Shorten URL';
    }
  });

  document.getElementById('copy-btn').addEventListener('click', () => {
    if (latestShortUrl) window.esCopyText(latestShortUrl, 'Copied to clipboard!');
  });
  document.getElementById('qr-btn').addEventListener('click', () => {
    if (latestShortUrl) openQrModal(latestShortUrl);
  });
})();`;
