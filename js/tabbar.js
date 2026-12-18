/* ============================================================
   tabbar.js — نوار پایین قوس‌دار و متقارن
   راست: تب «جزوه‌ها» | وسط: دکمه + (بدون متن) | چپ: تب «محک»
   بج عددی محک فقط وقتی کارت سررسیدشده وجود دارد نمایش داده می‌شود.
   ============================================================ */

import { icon } from './icons.js';
import { navigate, onRouteChange, parseHash } from './router.js';
import { getDueCardCount } from './stats.js';
import { openAddSheet } from './add-sheet.js';

const TABS = [
  { route: 'notes', label: 'جزوه‌ها', icon: 'notes' },
  { route: 'mahak', label: 'محک', icon: 'mahak', badge: true },
];

let badgeEl = null;

export function initTabbar() {
  const nav = document.getElementById('tabbar');
  if (!nav) return;
  nav.innerHTML = '';

  // لایه سطح (برش مقعر با mask در tabbar.css)
  const surface = document.createElement('div');
  surface.className = 'tabbar__surface';
  surface.setAttribute('aria-hidden', 'true');

  const row = document.createElement('div');
  row.className = 'tabbar__row';

  // در RTL اولین فرزند سمت راست است → «جزوه‌ها» راست
  for (const tab of TABS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab';
    btn.dataset.route = tab.route;
    btn.setAttribute('aria-label', tab.label);

    btn.innerHTML = `${icon(tab.icon)}<span class="tab__label"></span>`;
    btn.querySelector('.tab__label').textContent = tab.label;

    if (tab.badge) {
      const badge = document.createElement('span');
      badge.className = 'tab__badge';
      badge.hidden = true;
      badge.textContent = '۰';
      btn.appendChild(badge);
      badgeEl = badge;
    }

    btn.addEventListener('click', () => navigate(tab.route));
    row.appendChild(btn);
  }

  // جای دکمه وسط: ستون میانی گرید (۱فیکس | فاب | ۱فیکس)
  const slot = document.createElement('div');
  slot.className = 'tabbar__fab-slot';
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'fab-add';
  fab.setAttribute('aria-label', 'افزودن جزوه');
  fab.innerHTML = icon('plus');
  fab.addEventListener('click', () => openAddSheet());
  slot.appendChild(fab);

  // جابه‌جایی ستون‌ها: می‌خواهیم وسط باشد → جای slot را بعد از تب راست می‌گذاریم
  row.insertBefore(slot, row.children[1]);

  nav.append(surface, row);

  // وضعیت فعال + بج، با هر تغییر مسیر
  const NOTE_ROUTES = new Set(['notes', 'lesson', 'note']);
  const sync = () => {
    const { name } = parseHash();
    nav.querySelectorAll('.tab').forEach((el) => {
      const active =
        el.dataset.route === name ||
        (el.dataset.route === 'notes' && NOTE_ROUTES.has(name));
      el.classList.toggle('is-active', active);
    });
  };
  onRouteChange(sync);
  sync();

  refreshBadge();
}

/** به‌روزرسانی بج «محک» از داده واقعی (۰ → مخفی) */
export async function refreshBadge() {
  if (!badgeEl) return;
  try {
    const due = await getDueCardCount();
    badgeEl.textContent = String(due);
    badgeEl.hidden = due <= 0;
  } catch (err) {
    console.error('خطا در محاسبه بج محک:', err);
    badgeEl.hidden = true;
  }
}
