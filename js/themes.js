/* ============================================================
   themes.js — ۴ تم پروژه + اعمال و ماندگاری آن‌ها
   لاجوردی تیره (پیش‌فرض) | لاجوردی روشن | کاغذ کتابخانه | کربن استودیو
   ============================================================ */

import { getSetting, setSetting } from './settings.js';

export const THEMES = [
  { id: 'lajvardi-dark', name: 'لاجوردی تیره', swatch: ['#0b1120', '#131d33', '#4f8cff'] },
  { id: 'lajvardi-light', name: 'لاجوردی روشن', swatch: ['#eef2fb', '#ffffff', '#2e6be6'] },
  { id: 'library-paper', name: 'کاغذ کتابخانه', swatch: ['#f3ecdd', '#fbf6ea', '#8a5a2b'] },
  { id: 'carbon-studio', name: 'کربن استودیو', swatch: ['#101113', '#1a1c1f', '#d8d3c7'] },
];

export const DEFAULT_THEME = 'lajvardi-dark';

/** اعمال تم روی <html> + همگام‌سازی رنگ نوار مرورگر */
export function applyTheme(themeId) {
  const id = THEMES.some((t) => t.id === themeId) ? themeId : DEFAULT_THEME;
  document.documentElement.setAttribute('data-theme', id);

  const meta = document.querySelector('meta[name="theme-color"]');
  const color = getComputedStyle(document.documentElement)
    .getPropertyValue('--theme-color')
    .trim();
  if (meta && color) meta.setAttribute('content', color);

  return id;
}

/** خواندن تم ذخیره‌شده و اعمال آن (در شروع اپ) */
export async function initTheme() {
  const stored = await getSetting('theme');
  return applyTheme(stored || DEFAULT_THEME);
}

/** تغییر تم (اعمال + ذخیره) */
export async function setTheme(themeId) {
  const id = applyTheme(themeId);
  await setSetting('theme', id);
  return id;
}
