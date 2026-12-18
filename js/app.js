/* ============================================================
   app.js — راه‌انداز اپلیکیشن ویژار (پله ۱)
   ترتیب: باز کردن IndexedDB → داده نمونه → تم → هدر/نوار → صفحات
   ============================================================ */

import { openDb } from './db.js';
import { ensureSeeded } from './seed.js';
import { initTheme } from './themes.js';
import { initHeader } from './header.js';
import { initTabbar, refreshBadge } from './tabbar.js';
import {
  startRouter,
  register,
  setNotFound,
  onRouteChange,
} from './router.js';
import { renderNotes } from './pages/notes.js';
import { renderSearch } from './pages/search.js';
import { renderSettings } from './pages/settings.js';
import { renderPlus } from './pages/plus.js';
import { renderMahak } from './pages/mahak.js';

/** صفحه‌های پله‌های بعدی — تا آن زمان جای‌نگهدار صادقانه، نه شبیه‌سازی */
function renderPending(name) {
  const PENDING = {
    note: 'نمایش و ویرایش جزوه در پله ۲ ساخته می‌شود.',
    'new-note': 'ساخت جزوه در پله ویرایشگر اضافه می‌شود.',
  };
  return (params, container) => {
    const box = document.createElement('div');
    box.className = 'empty-state';
    const h = document.createElement('h3');
    h.textContent = 'هنوز ساخته نشده';
    const p = document.createElement('p');
    p.textContent = PENDING[name] || 'این بخش در پله بعدی پروژه ساخته می‌شود.';
    box.append(h, p);

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn btn--ghost';
    back.style.marginTop = '12px';
    back.textContent = 'بازگشت به جزوه‌ها';
    back.addEventListener('click', () => {
      location.hash = '#/notes';
    });
    box.appendChild(back);

    container.appendChild(box);
    void params;
  };
}

async function main() {
  // ۱) پایگاه داده آفلاین
  await openDb();

  // ۲) اجرای اول: جزوه نمونه واقعی با هایلایت‌های آماده محک
  await ensureSeeded();

  // ۳) تم ذخیره‌شده (پیش‌فرض: لاجوردی تیره)
  await initTheme();

  // ۴) پوسته ثابت: هدر خلوت + نوار قوس‌دار پایین
  initHeader();
  initTabbar();

  // ۵) صفحات
  register('notes', renderNotes);
  register('lesson', renderNotes); // #/lesson/<id> → همان صفحه با فیلتر درس
  register('search', renderSearch);
  register('settings', renderSettings);
  register('plus', renderPlus);
  register('mahak', renderMahak);

  setNotFound((name, params, page) => renderPending(name)(params, page));

  // ۶) مسیریابی + به‌روزرسانی بج «محک» بعد از هر ناوبری
  onRouteChange(() => refreshBadge());
  startRouter(document.getElementById('view'));
}

main().catch((err) => {
  console.error('خطا در راه‌اندازی ویژار:', err);
  const view = document.getElementById('view');
  if (view) {
    const box = document.createElement('div');
    box.className = 'empty-state';
    box.textContent = 'در راه‌اندازی پایگاه داده مشکلی پیش آمد.';
    view.appendChild(box);
  }
});
