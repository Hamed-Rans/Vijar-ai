/* ============================================================
   settings.js — خواندن/نوشتن تنظیمات در IndexedDB
   (هیچ‌چیز در localStorage ذخیره نمی‌شود — قانون پروژه)
   ============================================================ */

import { get, put } from './db.js';

const DEFAULTS = {
  theme: 'lajvardi-dark',
  lastNoteId: null,
  seeded: false,
};

/** خواندن یک تنظیم با مقدار پیش‌فرض */
export async function getSetting(key) {
  const row = await get('settings', key);
  if (row && 'value' in row) return row.value;
  return DEFAULTS[key];
}

/** نوشتن یک تنظیم */
export async function setSetting(key, value) {
  await put('settings', { key, value });
  return value;
}

export { DEFAULTS };
