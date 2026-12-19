/* ابزارهای کمکی عمومی */
export const $ = id => document.getElementById(id);

export const toFa = v => String(v).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

export const esc = s => String(s || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[m]));

export function showToast(msg) {
    const t = $('toastBox');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(window._tt);
    window._tt = setTimeout(() => t.classList.remove('show'), 2100);
}

export function openSheet(html) {
    $('sheetPanel').innerHTML = `<div class="sheet-handle"></div>${html}`;
    $('sheetOverlay').classList.add('open');
}

export function closeSheet() {
    $('sheetOverlay').classList.remove('open');
}
