/* ============================================================
   pages/settings.js — تنظیمات
   - انتخابگر ۴ تم (ذخیره در IndexedDB)
   - ویژار پلاس → صفحه پلاس
   - بکاپ یک‌تپه: خروجی/ورود فایل .vijar + وضعیت ذخیره‌سازی
   ============================================================ */

import { getSetting } from '../settings.js';
import { THEMES, setTheme } from '../themes.js';
import { exportBackup, importBackup } from '../backup.js';
import { icon } from '../icons.js';
import { navigate } from '../router.js';
import { faNum, faDigits, faPercent } from '../fmt.js';

export async function renderSettings(params, container) {
  const head = document.createElement('div');
  head.className = 'page-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'icon-btn';
  back.setAttribute('aria-label', 'بازگشت');
  back.innerHTML = icon('chevronRight'); // در RTL فلش بازگشت به راست می‌چرخد
  back.addEventListener('click', () => navigate('notes'));
  const title = document.createElement('h1');
  title.className = 'page-head__title';
  title.textContent = 'تنظیمات';
  head.append(back, title);
  container.appendChild(head);

  /* ---------- ظاهر: ۴ تم ---------- */
  const appearance = section('ظاهر');
  const grid = document.createElement('div');
  grid.className = 'theme-grid';

  const currentTheme = await getSetting('theme');

  for (const theme of THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-option' + (theme.id === currentTheme ? ' is-active' : '');
    btn.dataset.themeId = theme.id;

    const swatch = document.createElement('span');
    swatch.className = 'theme-option__swatch';
    // رنگ‌های استاتیک از THEMES — بدون داده پویا
    const [bg, surface, accent] = theme.swatch;
    swatch.style.background = bg;
    for (const [w, c] of [['46%', surface], ['30%', accent]]) {
      const i = document.createElement('i');
      i.style.background = c;
      i.style.width = w;
      swatch.appendChild(i);
    }

    const name = document.createElement('span');
    name.className = 'theme-option__name';
    const label = document.createElement('span');
    label.textContent = theme.name;
    const check = document.createElement('span');
    check.className = 'theme-option__check';
    check.innerHTML = icon('check');
    name.append(label, check);

    btn.append(swatch, name);
    btn.addEventListener('click', async () => {
      await setTheme(theme.id);
      grid.querySelectorAll('.theme-option').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.themeId === theme.id);
      });
    });
    grid.appendChild(btn);
  }
  appearance.appendChild(grid);
  container.appendChild(appearance);

  /* ---------- ویژار پلاس ---------- */
  const plusGroup = section('حساب');
  const plusRow = row({
    iconName: 'sparkle',
    title: 'ویژار پلاس',
    sub: 'تکرار هوشمند نامحدود، درس‌های بیشتر، خروجی یک‌صفحه‌ای',
  });
  plusRow.addEventListener('click', () => navigate('plus'));
  plusGroup.appendChild(plusRow);
  container.appendChild(plusGroup);

  /* ---------- بکاپ یک‌تپه .vijar ---------- */
  const backupGroup = section('ذخیره‌سازی و بکاپ');

  const exportRow = row({
    iconName: 'download',
    title: 'خروجی بکاپ (.vijar)',
    sub: 'ذخیره همه جزوه‌ها و هایلایت‌ها در یک فایل',
  });
  exportRow.addEventListener('click', async () => {
    exportRow.disabled = true;
    try {
      const name = await exportBackup();
      flash(exportRow, `ساخته شد: ${name}`);
    } catch (err) {
      console.error(err);
      flash(exportRow, 'خطا در ساخت بکاپ', true);
    } finally {
      exportRow.disabled = false;
    }
  });

  const importRow = row({
    iconName: 'upload',
    title: 'بازیابی از بکاپ',
    sub: 'جایگزینی داده‌های فعلی با فایل .vijar',
  });
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.vijar,application/json';
  fileInput.hidden = true;
  importRow.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const res = await importBackup(file);
    flash(importRow, res.message, !res.ok);
    if (res.ok) setTimeout(() => location.reload(), 900);
    fileInput.value = '';
  });

  backupGroup.append(exportRow, importRow, fileInput);
  container.appendChild(backupGroup);

  const storage = document.createElement('div');
  storage.className = 'storage-meter';
  container.appendChild(storage);
  estimateStorage(storage);

  /* ---------- درباره ---------- */
  const about = document.createElement('div');
  about.className = 'about';
  const brand = document.createElement('strong');
  brand.textContent = 'ویژار';
  const line1 = document.createElement('div');
  line1.textContent = 'نسخه ۰.۱ — پله ۱ (اسکلت UI)';
  const line2 = document.createElement('div');
  line2.textContent = 'استودیو داهپت';
  about.append(brand, line1, line2);
  container.appendChild(about);
}

/* ---------- کمکی‌ها ---------- */

function section(labelText) {
  const wrap = document.createElement('div');
  wrap.className = 'settings-group';
  const label = document.createElement('div');
  label.className = 'settings-group__label';
  label.textContent = labelText;
  wrap.appendChild(label);
  return wrap;
}

function row({ iconName, title, sub }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'settings-row';

  const ic = document.createElement('span');
  ic.className = 'settings-row__icon';
  ic.innerHTML = icon(iconName); // آیکون استاتیک

  const text = document.createElement('span');
  text.className = 'settings-row__text';
  const t = document.createElement('span');
  t.className = 'settings-row__title';
  t.textContent = title;
  const s = document.createElement('span');
  s.className = 'settings-row__sub';
  s.textContent = sub;
  text.append(t, s);

  const chev = document.createElement('span');
  chev.className = 'settings-row__chev';
  chev.innerHTML = icon('chevronLeft');

  btn.append(ic, text, chev);
  return btn;
}

function flash(rowEl, message, isError = false) {
  let el = rowEl.parentElement.querySelector('.backup-status');
  if (!el) {
    el = document.createElement('div');
    el.className = 'backup-status';
    rowEl.parentElement.insertBefore(el, rowEl.nextSibling);
  }
  el.textContent = message;
  el.style.color = isError ? 'var(--danger)' : 'var(--ok)';
  setTimeout(() => {
    if (el.textContent === message) el.remove();
  }, 5000);
}

async function estimateStorage(host) {
  try {
    if (!navigator.storage || !navigator.storage.estimate) {
      host.textContent = 'برآورد فضای ذخیره‌سازی در این مرورگر در دسترس نیست.';
      return;
    }
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    const usedMb = usage / (1024 * 1024);
    const quotaMb = quota / (1024 * 1024);
    const pct = quota ? Math.min(100, Math.round((usage / quota) * 100)) : 0;

    host.textContent = `فضای مصرف‌شده ویژار: ${faDigits(usedMb.toFixed(1))} مگابایت از ${faNum(quotaMb.toFixed(0))} مگابایت (${faPercent(pct)})`;

    const bar = document.createElement('span');
    bar.className = 'progress';
    const fill = document.createElement('span');
    fill.className = 'progress__fill';
    bar.appendChild(fill);
    host.appendChild(bar);
    requestAnimationFrame(() => {
      fill.style.transform = `scaleX(${Math.max(0.02, pct / 100)})`;
    });
  } catch {
    host.textContent = 'برآورد فضای ذخیره‌سازی در دسترس نیست.';
  }
}
