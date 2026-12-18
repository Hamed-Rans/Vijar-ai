/* ============================================================
   sanitize.js — ضد XSS
   هر متنی که از داده کاربر / ذخیره‌شده / خروجی AI می‌آید و قرار است
   وارد DOM شود، قبل از رندر باید از همین توابع عبور کند.
   ترجیح: رندر با textContent؛ escapeHtml فقط برای ساخت رشته.
   ============================================================ */

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** فرار از کاراکترهای HTML — برای درج داخل محتوای HTML */
export function escapeHtml(value) {
  if (value == null) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

/** فرار برای داخل ویژگی‌های HTML (attribute) */
export function escapeAttr(value) {
  return escapeHtml(value);
}

/**
 * ساخت گره DOM از متن خام — امن‌ترین روش رندر متن کاربر.
 * هیچ‌وقت متن ورودی به innerHTML داده نمی‌شود.
 */
export function textNode(value) {
  return document.createTextNode(value == null ? '' : String(value));
}

/**
 * رندر امن یک الگوی رشته‌ای با مقادیر پویا:
 * tagHtml باید فقط از بخش‌های ثابت کد ساخته شود؛ مقدارهای پویا
 * را با escapeHtml عبور دهید.
 */
export function safeHtml(strings, ...values) {
  return strings.reduce(
    (out, str, i) => out + str + (i < values.length ? escapeHtml(values[i]) : ''),
    ''
  );
}

/** حذف برچسب‌های HTML از رشته (برای جستجو/اسنیپت متنی) */
export function stripTags(value) {
  if (value == null) return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
