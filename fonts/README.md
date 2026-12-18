# فونت‌های محلی ویژار

همه فونت‌های UI از همین پوشه و به‌صورت محلی (offline-first) لود می‌شوند؛
هیچ درخواستی به CDN یا سرویس بیرونی برای فونت ارسال نمی‌شود.

## EstedadUI — رابط کاربری (کل UI)

- فایل‌ها: `EstedadUI/estedad-{arabic,latin,latin-ext}-wght-normal.woff2`
- خانواده متغیر Estedad (وزن ۱۰۰ تا ۹۰۰)، مجوز SIL Open Font License 1.1
- منبع: بسته npm `@fontsource-variable/estedad` ← مخزن اصلی
  [aminabedi68/Estedad](https://github.com/aminabedi68/Estedad)
- اعلان `@font-face` با نام خانواده `EstedadUI` در `css/fonts.css` ثبت شده است.

## AvinyLogo — فقط برای نام برند «ویژار»

- مسیر مورد انتظار: `AvinyLogo/AvinyLogo.woff2` (و در صورت وجود، نسخه‌های
  `AvinyLogo.woff` / `AvinyLogo.ttf` هم خوانده می‌شوند)
- این فونت در منابع باز در دسترس نبود؛ اگر فایل را در همین پوشه بگذارید،
  به‌صورت خودکار جایگزین می‌شود. تا زمان آن، لوگوتایپ «ویژار» با EstedadUI
  نمایش داده می‌شود (پشته فونت در `css/fonts.css`).
- طبق قانون پروژه: `AvinyLogo` فقط و فقط برای نام برند است، نه متن UI.
