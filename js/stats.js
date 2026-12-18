/* ============================================================
   stats.js — آمار واقعی درس‌ها و کارت‌های محک
   - درصد محک درس = هایلایت‌های مرورشده ÷ کل هایلایت‌های درس
   - بج نوار پایین = تعداد کارت‌های سررسیدشده (nextReviewAt ≤ حالا)
   در پله ۱ هیچ کارتی سررسید ندارد، پس بج مخفی است (منطق واقعی،
   داده خالی → صفر — نه نمایش ساختگی).
   ============================================================ */

import { getAll, getAllByIndex } from './db.js';

/** درصد محک یک درس (۰–۱۰۰) */
export async function getLessonMahakPercent(lessonId) {
  const hls = await getAllByIndex('highlights', 'by_lesson', lessonId);
  if (!hls.length) return 0;
  const done = hls.filter(
    (h) => h.lastResult === 'known' || h.lastResult === 'forgot'
  ).length;
  return Math.round((done / hls.length) * 100);
}

/** مجموع درصد محک همه درس‌ها (برای نمای کلی) */
export async function getOverallMahakPercent() {
  const hls = await getAll('highlights');
  if (!hls.length) return 0;
  const done = hls.filter(
    (h) => h.lastResult === 'known' || h.lastResult === 'forgot'
  ).length;
  return Math.round((done / hls.length) * 100);
}

/** تعداد کارت‌های نیازمند مرور امروز/الان (بج نوار پایین) */
export async function getDueCardCount() {
  const hls = await getAll('highlights');
  const now = Date.now();
  return hls.filter((h) => typeof h.nextReviewAt === 'number' && h.nextReviewAt <= now)
    .length;
}
