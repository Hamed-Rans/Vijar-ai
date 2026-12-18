/* ============================================================
   pages/mahak.js — تب «محک» (اسکلت پله ۱)
   آمار واقعی داده‌ها را نشان می‌دهد؛ کارت‌های محک، دکمه‌های
   «بلدم/یادم رفت» و قفل پلاس در پله مخصوص محک ساخته می‌شوند.
   ============================================================ */

import { getAll } from '../db.js';
import { getDueCardCount } from '../stats.js';
import { faNum } from '../fmt.js';

export async function renderMahak(params, container) {
  const [lessons, highlights] = await Promise.all([
    getAll('lessons'),
    getAll('highlights'),
  ]);
  const due = await getDueCardCount();

  /* آمار واقعی */
  const stats = document.createElement('div');
  stats.className = 'mahak-stats';

  const items = [
    { value: faNum(highlights.length), label: 'هایلایت آماده محک' },
    { value: faNum(due), label: 'کارت سررسید امروز' },
    { value: faNum(lessons.length), label: 'درس' },
  ];

  for (const item of items) {
    const cell = document.createElement('div');
    cell.className = 'mahak-stat';
    const v = document.createElement('div');
    v.className = 'mahak-stat__value';
    v.textContent = item.value;
    const l = document.createElement('div');
    l.className = 'mahak-stat__label';
    l.textContent = item.label;
    cell.append(v, l);
    stats.appendChild(cell);
  }

  const empty = document.createElement('div');
  empty.className = 'empty-state';
  const h = document.createElement('h3');
  h.textContent = 'کارت‌های محک هنوز ساخته نشده‌اند';
  const p = document.createElement('p');
  p.textContent = highlights.length
    ? `${faNum(highlights.length)} هایلایت آماده‌اند؛ دکمه‌های «بلدم/یادم رفت» و مرور کارت‌ها در پله «محک» فعال می‌شود.`
    : 'هایلایت بگذارید تا کارت محک ساخته شود.';
  empty.append(h, p);

  container.append(stats, empty);
}
