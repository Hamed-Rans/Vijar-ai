# راهنمای راه‌اندازی Worker کلادفلر ویژار (سُها / محک / OCR)

> **نکته امنیتی مهم:** کلیدهای Gemini API هرگز داخل کد کلاینت یا گیت قرار نمی‌گیرند. فقط از طریق `wrangler secret put` داخل کلادفلر ذخیره می‌شوند. (پیشنهاد می‌شود پس از انتقال کلیدها به کلادفلر، کلیدهایی که قبلاً در چت ارسال شده‌اند را در Google AI Studio rotate/جایگزین کنید.)

## ۱. نصب و ورود به Wrangler
```bash
npm install -g wrangler
wrangler login
```

## ۲. ساخت KV برای Rate Limit پایدار (توصیه‌شده)
```bash
cd worker
wrangler kv namespace create RATE_LIMIT_KV
```
سپس `id` برگشتی را در `wrangler.jsonc` از کامنت خارج کرده و جایگزین `YOUR_KV_NAMESPACE_ID` کنید.

## ۳. ثبت ۳ کلید Gemini به‌عنوان Secret امن
```bash
wrangler secret put GEMINI_API_KEY_1
wrangler secret put GEMINI_API_KEY_2
wrangler secret put GEMINI_API_KEY_3
```

## ۴. دیپلوی
```bash
wrangler deploy
```
بعد از دیپلوی، آدرس Worker (مثلاً `https://vijar-soha-api.<subdomain>.workers.dev`) را در متغیر `WORKER_ENDPOINT` فایل `src/js/vina-service.js` قرار دهید.
