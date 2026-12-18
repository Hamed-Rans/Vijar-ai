/* ============================================================
   backup.js — بکاپ یک‌تپه با پسوند .vijar
   خروجی: فایل JSON حاوی همه داده‌های IndexedDB
   ورودی: بازخوانی فایل .vijار و جایگزینی امن داده‌ها
   هیچ کلید/اطلاعات حساسی در فایل نیست (ضد سرریز امنیتی).
   ============================================================ */

import { getAll, putMany, clear } from './db.js';

const FORMAT = 'vijar';
const VERSION = 1;
const STORES = ['lessons', 'notes', 'highlights', 'settings'];

function pad(n) {
  return String(n).padStart(2, '0');
}

function stamp(d = new Date()) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

/** ساخت محتوای فایل بکاپ */
export async function createBackupJson() {
  const data = {};
  for (const store of STORES) {
    data[store] = await getAll(store);
  }
  return JSON.stringify(
    {
      format: FORMAT,
      version: VERSION,
      app: 'vijar',
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2
  );
}

/** دانلود بکاپ به‌عنوان فایل .vijar */
export async function exportBackup() {
  const json = await createBackupJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vijar-backup-${stamp()}.vijar`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return a.download;
}

/**
 * بازیابی از فایل .vijar
 * اعتبارسنجی کامل قبل از نوشتن؛ در صورت خطا هیچ داده‌ای پاک نمی‌شود.
 * @returns {{ok: boolean, message: string, counts?: object}}
 */
export async function importBackup(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return { ok: false, message: 'فایل قابل خواندن نیست (JSON نامعتبر).' };
  }

  if (!parsed || parsed.format !== FORMAT) {
    return { ok: false, message: 'این فایل بکاپ ویژار نیست.' };
  }
  if (typeof parsed.version !== 'number' || parsed.version > VERSION) {
    return { ok: false, message: 'نسخه بکاپ جدیدتر از این نسخه اپ است.' };
  }

  const data = parsed.data || {};
  const counts = {};
  for (const store of STORES) {
    const rows = data[store];
    if (rows == null) continue;
    if (!Array.isArray(rows)) {
      return { ok: false, message: `ساختار بخش «${store}» نادرست است.` };
    }
    counts[store] = rows.length;
  }

  // همه‌چیز معتبر است → ابتدا پاک، سپس نوشتن
  for (const store of STORES) {
    if (counts[store] == null) continue;
    await clear(store);
    if (data[store].length) await putMany(store, data[store]);
  }

  // اطمینان از فلگ شروع
  await putMany('settings', [{ key: 'seeded', value: true }]);

  return {
    ok: true,
    message: 'بکاپ با موفقیت بازیابی شد.',
    counts,
  };
}
