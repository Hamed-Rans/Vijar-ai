/* ============================================================
   fmt.js — قالب‌بندی فارسی: ارقام فارسی، درصد، تاریخ
   ============================================================ */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** تبدیل هر رقم لاتین داخل رشته به رقم فارسی */
export function faDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** عدد صحیح → متن فارسی */
export function faNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '۰';
  return faDigits(Math.round(num));
}

/** درصد (۰–۱۰۰) → «۴۲٪» با رقم فارسی */
export function faPercent(value) {
  return `${faNum(value)}٪`;
}

/** نام فارسی روزهای هفته و تاریخ شمسی با fallback */
export function faDate(ts) {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(ts));
    } catch {
      return faDigits(new Date(ts).toLocaleDateString('en-GB'));
    }
  }
}

/** «۳ دقیقه پیش» / «دیروز» / تاریخ */
export function faRelative(ts) {
  const diff = Date.now() - Number(ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'همین حالا';
  if (min < 60) return `${faNum(min)} دقیقه پیش`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${faNum(hr)} ساعت پیش`;
  const day = Math.floor(hr / 24);
  if (day === 1) return 'دیروز';
  if (day < 7) return `${faNum(day)} روز پیش`;
  return faDate(ts);
}

/** تعداد واژه برای متادیتای جزوه متنی */
export function wordCount(text) {
  const t = String(text || '').trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}
