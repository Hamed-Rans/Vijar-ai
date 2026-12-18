/* ============================================================
   add-sheet.js — شیت افزودن «+»
   آیتم‌ها: اسکن کاغذ / PDF / عکس / متن خالی / پیست
   پله ۱: فقط ساختار و رابط شیت. عملکرد هر آیتم در پله خودش
   (اسکن/عکس/PDF/ویرایشگر) اضافه می‌شود — تا آن زمان غیرفعال‌اند
   و هیچ کد ساختگی جایگزین قابلیت واقعی نمی‌شود.
   ============================================================ */

import { openSheet } from './ui/sheet.js';
import { icon } from './icons.js';

const ITEMS = [
  { id: 'scan', icon: 'scan', title: 'اسکن کاغذ', sub: 'عکس‌برداری هوشمند از صفحه با مرزبندی خودکار', enabled: false, soon: 'پله اسکن' },
  { id: 'pdf', icon: 'pdf', title: 'PDF', sub: 'ورود فایل PDF و تبدیل به صفحات جزوه', enabled: false, soon: 'پله PDF' },
  { id: 'photo', icon: 'image', title: 'عکس', sub: 'انتخاب عکس از گالری یا دوربین', enabled: false, soon: 'پله عکس' },
  { id: 'blank', icon: 'text', title: 'متن خالی', sub: 'ساخت جزوه متنی تازه', enabled: false, soon: 'پله ویرایشگر' },
  { id: 'paste', icon: 'paste', title: 'پیست', sub: 'چسباندن متن کپی‌شده با پاک‌سازی قالب', enabled: false, soon: 'پله ویرایشگر' },
];

export function openAddSheet() {
  const list = document.createElement('div');
  list.className = 'sheet-list';

  for (const item of ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sheet-item';
    btn.disabled = !item.enabled;

    const ic = document.createElement('span');
    ic.className = 'sheet-item__icon';
    ic.innerHTML = icon(item.icon); // آیکون استاتیک

    const text = document.createElement('span');
    text.className = 'sheet-item__text';
    const t = document.createElement('span');
    t.className = 'sheet-item__title';
    t.textContent = item.title;
    const s = document.createElement('span');
    s.className = 'sheet-item__sub';
    s.textContent = item.sub;
    text.append(t, s);

    btn.append(ic, text);

    if (!item.enabled) {
      const soon = document.createElement('span');
      soon.className = 'sheet-item__soon';
      soon.textContent = item.soon;
      btn.appendChild(soon);
      btn.setAttribute('aria-disabled', 'true');
    }

    list.appendChild(btn);
  }

  const hint = document.createElement('p');
  hint.className = 'settings-note';
  hint.style.padding = '12px 4px 4px';
  hint.textContent = `در پله‌های بعدی فعال می‌شود — پله ۱ فقط شیت و ساختار را می‌سازد.`;

  const wrap = document.createElement('div');
  wrap.append(list, hint);

  openSheet({ title: 'افزودن جزوه', content: wrap });
}
