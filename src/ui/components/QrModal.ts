import { renderIcon } from './Icons';

export function renderQrModal(): string {
  return `<div id="qr-modal" class="es-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title">
  <div class="es-modal">
    <div class="es-flex-between">
      <span id="qr-modal-title" class="es-modal-title">QR Code</span>
      <button type="button" id="qr-close-btn" class="es-icon-btn es-modal-close" aria-label="Close QR modal">
        ${renderIcon('close', '', 18)}
      </button>
    </div>
    <div id="qr-frame" class="es-qr-frame">Loading QR…</div>
    <div id="qr-caption" class="es-qr-caption"></div>
    <div class="es-btn-group cols-2">
      <button type="button" id="qr-copy-btn" class="es-btn-group-item">
        ${renderIcon('content_copy', '', 18)}<span>Copy URL</span>
      </button>
      <button type="button" id="qr-dl-btn" class="es-btn-group-item">
        ${renderIcon('download', '', 18)}<span>Save SVG</span>
      </button>
    </div>
  </div>
</div>`;
}
