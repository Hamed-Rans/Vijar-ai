# Vijar-ai — ویژار
نرم‌افزار ویرایش و مطالعه جزوه — MVP آفلاین-اول اندروید (HTML/CSS/JS + Capacitor)
محصول استودیو داهپت

## اجرای پله ۱

چون از ES Module استفاده می‌شود، فایل‌ها باید روی HTTP سرو شوند:

```bash
python3 -m http.server 8080 --bind 0.0.0.0
# سپس http://localhost:8080
```

## ساختار پروژه

```
index.html               پوسته اپ (هدر ثابت + #view + نوار پایین + ریشه شیت‌ها)
fonts/
  EstedadUI/             فونت محلی کل UI (متغیر، OFL)
  AvinyLogo/             فونت نام برند «ویژار» (فقط لوگوتایپ)
css/
  fonts.css              اعلان @font-face فونت‌های محلی
  tokens.css             توکن‌ها + ۴ تم (لاجوردی تیره/روشن، کاغذ کتابخانه، کربن استودیو)
  base.css               ریست، تایپوگرافی، ابزارهای عمومی
  layout.css             پوسته: هدر خلوت + ناحیه اسکرول + عناوین صفحه
  tabbar.css             نوار پایین قوس‌دار (mask-image: radial-gradient)
  sheet.css              شیت کشویی پایین
  pages/*.css            CSS هر صفحه
js/
  app.js                 راه‌انداز (bootstrap)
  db.js                  لایه IndexedDB (درس/جزوه/هایلایت/تنظیمات)
  seed.js                اجرای اول: جزوه نمونه واقعی + هایلایت‌های آماده محک
  router.js              مسیریابی هش‌محور
  themes.js              ۴ تم + ماندگاری
  settings.js            خواندن/نوشتن تنظیمات در IndexedDB
  stats.js               درصد محک درس + شمارش کارت‌های سررسید
  sanitize.js            ضد XSS: escapeHtml / textNode / safeHtml
  fmt.js                 ارقام و تاریخ فارسی
  icons.js               آیکون‌های SVG درون‌خطی
  header.js              هدر بالا (لوگوتایپ + جستجو + پروفایل)
  tabbar.js              نوار پایین + بج واقعی محک
  add-sheet.js           شیت افزودن «+»
  backup.js              بکاپ یک‌تپه .vijar (خروجی/بازیابی)
  ui/sheet.js            primitives شیت کشویی
  pages/notes.js         صفحه جزوه‌ها
  pages/search.js        جستجو
  pages/settings.js      تنظیمات (تم‌ها/پلاس/بکاپ)
  pages/plus.js          ویژار پلاس
  pages/mahak.js         تب محک (اسکلت با آمار واقعی)
```

## قوانین ثابت پروژه

- رابط ۱۰۰٪ فارسی و RTL، موبایل‌فرست (۳۶۰–۴۳۰px)
- `backdrop-filter` فقط روی عناصر ثابت (هدر، نوار پایین، شیت)
- هیچ کلید API در کلاینت؛ خروجی AI/OCR و متن‌های کاربری قبل از رندر Escape می‌شوند
- ذخیره جزوه‌ها و عکس‌ها فقط در IndexedDB (نه localStorage)
- کد ماژولار: هر قابلیت در فایل جدا؛ بدون فایل غول‌پیکر
