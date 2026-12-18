export type IconName =
  | 'link'
  | 'content_paste'
  | 'cleaning_services'
  | 'schedule'
  | 'today'
  | 'date_range'
  | 'event_upcoming'
  | 'local_fire_department'
  | 'edit'
  | 'keyboard_arrow_down'
  | 'lock'
  | 'lock_open'
  | 'key'
  | 'visibility'
  | 'visibility_off'
  | 'shield'
  | 'bolt'
  | 'restart_alt'
  | 'content_copy'
  | 'open_in_new'
  | 'qr_code_2'
  | 'delete_sweep'
  | 'auto_awesome'
  | 'autorenew'
  | 'android'
  | 'arrow_forward'
  | 'add_link'
  | 'link_off'
  | 'download'
  | 'close'
  | 'check_circle'
  | 'favorite'
  | 'github';

const ICON_PATHS: Record<IconName, string> = {
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  content_paste: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  cleaning_services: '<path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
  schedule: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  today: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none"/>',
  date_range: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18M8 14h2M14 14h2M8 17.5h2"/>',
  event_upcoming: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18m-9.5 6 2 2 4-4"/>',
  local_fire_department: '<path d="M12 2.5c.8 3.2 4 4.8 4 8.5a4 4 0 0 1-8 0c0-1.4.5-2.7 1.3-3.7 0 1.4.9 2.2 1.8 2.2-.3-2.5.1-4.8.9-7Z"/><path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-4.2-3.4-7-5.1-10.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  keyboard_arrow_down: '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  lock_open: '<rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
  key: '<circle cx="7.5" cy="14.5" r="3.5"/><path d="m10.5 11.5 8.5-8.5M16 6l2.5 2.5M13.5 8.5l2.5 2.5"/>',
  visibility: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  visibility_off: '<path d="M9.9 5.3A10.7 10.7 0 0 1 12 5.1c6.2 0 10 6.9 10 6.9a17.5 17.5 0 0 1-3.3 4.1M6.6 6.6A17 17 0 0 0 2 12s3.8 6.9 10 6.9c1.5 0 2.9-.3 4.1-.9"/><path d="m3 3 18 18"/>',
  shield: '<path d="M12 3 4.5 6.2v5.4c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10V6.2Z"/><path d="m9.5 12.2 1.8 1.8 3.5-3.8"/>',
  bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5 9.5-11.5H13Z" fill="currentColor" stroke="none"/>',
  restart_alt: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  content_copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  open_in_new: '<path d="M14 4h6v6M10 14 20 4"/><path d="M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
  qr_code_2: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM19 14h2M14 20h3M19 18v3h2"/>',
  delete_sweep: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6"/>',
  auto_awesome: '<path d="M11 3 13 8.5 18.5 10.5 13 12.5 11 18 9 12.5 3.5 10.5 9 8.5Z"/><path d="M18.5 14 19.5 16.5 22 17.5 19.5 18.5 18.5 21 17.5 18.5 15 17.5 17.5 16.5Z"/>',
  autorenew: '<path d="M21 12a9 9 0 0 0-15.5-6.3L3 8m0-5v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.3L21 16m0 5v-5h-5"/>',
  android: '<path d="M5 17v-1.5a7 7 0 0 1 14 0V17H5Z"/><path d="M8.5 9 7 6.2M15.5 9 17 6.2"/><circle cx="9.2" cy="13.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="13.8" r="1" fill="currentColor" stroke="none"/>',
  arrow_forward: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  add_link: '<path d="M9 17H7A5 5 0 0 1 7 7h2m6 0h2a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-2M8 12h8"/>',
  link_off: '<path d="M9 17H7A5 5 0 0 1 7 7h2m6 0h2a5 5 0 0 1 4.2 7.7M3 3l18 18"/>',
  download: '<path d="M12 3v12m-5-4 5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check_circle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  favorite: '<path d="M12 20.4s-7-4.4-9.2-8.4C1.2 9.1 2.7 5.5 6.3 4.8c2.2-.4 4.3.7 5.7 2.4 1.4-1.7 3.5-2.8 5.7-2.4 3.6.7 5.1 4.3 3.5 7.2-2.2 4-9.2 8.4-9.2 8.4Z"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 2C6.475 2 2 6.475 2 12a9.99 9.99 0 0 0 6.838 9.488c.5.087.687-.213.687-.476 0-.237-.013-1.024-.013-1.862-2.512.463-3.162-.612-3.362-1.175-.113-.288-.6-1.175-1.025-1.413-.35-.187-.85-.65-.013-.662.788-.013 1.35.725 1.538 1.025.9 1.512 2.338 1.087 2.912.825.088-.65.35-1.087.638-1.337-2.225-.25-4.55-1.113-4.55-4.938 0-1.088.387-1.987 1.025-2.687-.1-.25-.45-1.275.1-2.65 0 0 .837-.263 2.75 1.024a9.28 9.28 0 0 1 2.5-.337c.85 0 1.7.112 2.5.337 1.913-1.3 2.75-1.024 2.75-1.024.55 1.375.2 2.4.1 2.65.637.7 1.025 1.587 1.025 2.687 0 3.838-2.337 4.688-4.562 4.938.362.312.675.912.675 1.85 0 1.337-.013 2.412-.013 2.75 0 .262.188.574.688.474A10.016 10.016 0 0 0 22 12c0-5.525-4.475-10-10-10Z"/>',
};

export function renderIconSprite(): string {
  const symbols = (Object.entries(ICON_PATHS) as Array<[IconName, string]>)
    .map(
      ([name, content]) =>
        `<symbol id="es-ico-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${content}</symbol>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="es-ico-sprite" aria-hidden="true">${symbols}</svg>`;
}

export function renderIcon(name: IconName | string, className = '', size?: number): string {
  const sizeClass = size ? ` es-ico-${size}` : '';
  const cls = className ? `es-ico${sizeClass} ${className}` : `es-ico${sizeClass}`;
  const sizeAttr = size ? ` width="${size}" height="${size}"` : '';
  return `<svg class="${cls}"${sizeAttr} aria-hidden="true"><use href="#es-ico-${name}"></use></svg>`;
}
