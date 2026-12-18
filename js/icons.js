/* ============================================================
   icons.js — آیکون‌های SVG درون‌خطی (استاتیک، بدون داده پویا)
   همه با currentColor و بدون وابستگی به شبکه.
   ============================================================ */

const svg = (body, opts = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${opts}>${body}</svg>`;

export const icons = {
  search: svg(
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>'
  ),

  user: svg(
    '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.6-3.2 4-4.8 7-4.8s5.4 1.6 7 4.8"/>'
  ),

  plus: svg('<path d="M12 5v14M5 12h14" stroke-width="2.4"/>'),

  notes: svg(
    '<path d="M6.5 4.5h9a2 2 0 0 1 2 2v13l-3-2-3 2-3-2-3 2v-11a2 2 0 0 1 2-2Z"/>' +
      '<path d="M9 9h5M9 12.5h5"/>'
  ),

  /** محک: مرور پراکنده/تکرار — دو کارت با فلش */
  mahak: svg(
    '<rect x="3.5" y="6.5" width="11" height="14" rx="2"/>' +
      '<path d="M8.5 3.5h9a2 2 0 0 1 2 2v11"/>' +
      '<path d="M6.5 11h5M6.5 14.5h5"/>'
  ),

  chevronRight: svg('<path d="m9 6 6 6-6 6"/>'),
  chevronLeft: svg('<path d="m15 6-6 6 6 6"/>'),

  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),

  scan: svg(
    '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/>' +
      '<path d="M7 12h10"/>'
  ),

  pdf: svg(
    '<path d="M7 3.5h7l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5v-15A1.5 1.5 0 0 1 7.5 4"/>' +
      '<path d="M14 3.5V8h4.5"/><path d="M9 13.5h1.5a1.2 1.2 0 0 1 0 2.4H9v-2.4Zm0 2.4V17"/>'
  ),

  image: svg(
    '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/>' +
      '<path d="m5.5 17 4.2-4.2a1.5 1.5 0 0 1 2.1 0L18.5 19"/>'
  ),

  text: svg(
    '<path d="M6 6h12M6 10h12M6 14h8M6 18h5"/>'
  ),

  paste: svg(
    '<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9.5 5V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1"/>' +
      '<path d="M9 11h6M9 15h4"/>'
  ),

  enter: svg('<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4"/><path d="m11 8 3 4-3 4M14 12H4"/>'),

  bookmark: svg(
    '<path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.4L6 20V5.5a1 1 0 0 1 1-1Z"/>'
  ),

  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5" stroke-width="2.2"/>'),

  lock: svg(
    '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
  ),

  download: svg('<path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M5 19.5h14"/>'),

  upload: svg('<path d="M12 15V4m0 0 4 4m-4-4-4 4"/><path d="M5 19.5h14"/>'),

  palette: svg(
    '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.8 0-1.4-1.3-1.9-1.3-3 0-1 .9-1.7 2-1.7h1.6c2.4 0 4.2-1.7 4.2-4.2C20.5 6.5 16.7 3.5 12 3.5Z"/>' +
      '<circle cx="7.8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="11" cy="7.4" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="15" cy="8.2" r="1.1" fill="currentColor" stroke="none"/>'
  ),

  cloud: svg(
    '<path d="M7.5 18.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18.8 11a3.8 3.8 0 0 1-.8 7.5H7.5Z"/>'
  ),

  sparkle: svg(
    '<path d="M12 4.5 13.6 9 18 10.6 13.6 12.3 12 16.8 10.4 12.3 6 10.6 10.4 9 12 4.5Z"/>' +
      '<path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>'
  ),

  layers: svg(
    '<path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z"/><path d="m4.5 12.5 7.5 4.2 7.5-4.2"/><path d="m4.5 16.5 7.5 4.2 7.5-4.2"/>'
  ),

  file: svg(
    '<path d="M7 3.5h7l4 4v13A1.5 1.5 0 0 1 16.5 22h-9A1.5 1.5 0 0 1 6 20.5v-15A1.5 1.5 0 0 1 7.5 4"/>' +
      '<path d="M14 3.5V8h4.5"/>'
  ),

  info: svg(
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.5" fill="currentColor"/>'
  ),
};

/** درج امن آیکون استاتیک داخل گره (رشته‌های بالا فقط از کد ثابت ساخته می‌شوند) */
export function icon(name) {
  const markup = icons[name];
  if (!markup) return '';
  return markup;
}
