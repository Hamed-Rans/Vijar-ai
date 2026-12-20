/**
 * ویژار — Cloudflare Worker امن برای «سُها»، «محک» و «OCR»
 *
 * امنیت:
 * - هیچ کلید API در کد قرار نمی‌گیرد. کلیدها فقط از طریق Secrets کلادفلر خوانده می‌شوند:
 *     GEMINI_API_KEY_1
 *     GEMINI_API_KEY_2
 *     GEMINI_API_KEY_3
 * - چرخش خودکار (Round-Robin) + Failover روی خطای 429/503 بین ۳ کلید
 * - محدودیت نرخ مصرف (Rate Limit) به ازای هر کاربر (IP + X-Device-Id) در بازه ۶ ساعته
 * - تفکیک کامل وظایف:
 *     POST /soha   -> فقط خلاصه‌سازی، توضیح کوتاه و پاسخ داخل جزوه
 *     POST /mahak  -> فقط طراحی ۱ سؤال مفهومی از متن داده‌شده (JSON)
 *     POST /ocr    -> فقط استخراج متن از برش کوچک دست‌نویس (با [?کلمه?] برای موارد نامطمئن)
 *     GET  /health -> بررسی سلامت سرویس
 */

const MAX_TEXT_CHARS = 1800;
const MAX_PROMPT_CHARS = 320;
const MAX_IMAGE_BASE64_CHARS = 2_000_000; // ~1.5MB

// حافظه موقت در سطح Isolate (وقتی KV متصل نباشد)
const memCounters = new Map();
let rrIndex = 0;

function corsHeaders(env, req) {
  const allowed = env.ALLOWED_ORIGIN || '*';
  const origin = req.headers.get('Origin') || '';
  const acao = allowed === '*' ? '*' : (origin === allowed ? origin : allowed);
  return {
    'Access-Control-Allow-Origin': acao,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Device-Id',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonResponse(data, status, env, req, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(env, req),
      ...extraHeaders
    }
  });
}

function getApiKeys(env) {
  return [env.GEMINI_API_KEY_1, env.GEMINI_API_KEY_2, env.GEMINI_API_KEY_3]
    .map(k => (k || '').trim())
    .filter(Boolean);
}

function getUserBucket(req) {
  const ip = req.headers.get('CF-Connecting-IP') || 'anon';
  const rawDev = (req.headers.get('X-Device-Id') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return rawDev ? `${ip}:${rawDev}` : ip;
}

async function checkAndConsumeLimit(env, bucket, scope, limit) {
  const windowHours = Math.max(1, Number(env.RATE_WINDOW_HOURS || 6));
  const windowSec = windowHours * 3600;
  const nowSec = Math.floor(Date.now() / 1000);
  const windowSlot = Math.floor(nowSec / windowSec);
  const key = `rl:${scope}:${bucket}:${windowSlot}`;
  const resetAt = (windowSlot + 1) * windowSec;
  const retryAfterSec = Math.max(1, resetAt - nowSec);

  let count = 0;
  if (env.RATE_LIMIT_KV) {
    const raw = await env.RATE_LIMIT_KV.get(key);
    count = raw ? Number(raw) : 0;
    if (count >= limit) {
      return { ok: false, remaining: 0, limit, retryAfterSec, windowHours };
    }
    await env.RATE_LIMIT_KV.put(key, String(count + 1), { expirationTtl: windowSec + 120 });
    return { ok: true, remaining: Math.max(0, limit - count - 1), limit, retryAfterSec, windowHours };
  }

  // Fallback در صورت نبود KV
  const entry = memCounters.get(key);
  count = entry ? entry.count : 0;
  if (count >= limit) {
    return { ok: false, remaining: 0, limit, retryAfterSec, windowHours };
  }
  memCounters.set(key, { count: count + 1, exp: resetAt });
  // پاک‌سازی سبک کلیدهای منقضی‌شده
  if (memCounters.size > 1500) {
    for (const [k, v] of memCounters) {
      if (v.exp < nowSec) memCounters.delete(k);
    }
  }
  return { ok: true, remaining: Math.max(0, limit - count - 1), limit, retryAfterSec, windowHours };
}

function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(5, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  if (!b64 || b64.length > MAX_IMAGE_BASE64_CHARS) return null;
  const mime = meta.split(';')[0] || 'image/png';
  if (!mime.startsWith('image/')) return null;
  return { mimeType: mime, data: b64 };
}

async function callGeminiWithRotation(env, body, ctxLog) {
  const keys = getApiKeys(env);
  if (!keys.length) {
    throw Object.assign(new Error('missing_keys'), { status: 500 });
  }
  const model = (env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const start = rrIndex % keys.length;
  rrIndex = (rrIndex + 1) % keys.length;

  let lastStatus = 502;
  let lastErrText = '';

  for (let i = 0; i < keys.length; i++) {
    const keyIdx = (start + i) % keys.length;
    const apiKey = keys[keyIdx];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      console.log(JSON.stringify({ event: 'gemini_ok', scope: ctxLog, keyIdx, model }));
      return { text: text.trim(), keyIdx };
    }

    lastStatus = res.status;
    lastErrText = await res.text().catch(() => '');
    console.warn(JSON.stringify({ event: 'gemini_retry', scope: ctxLog, keyIdx, status: res.status }));

    // فقط روی خطاهای سهمیه یا شلوغی موقت به کلید بعدی می‌رویم
    if (res.status !== 429 && res.status !== 503 && res.status !== 500) {
      break;
    }
  }

  throw Object.assign(new Error(`upstream_${lastStatus}`), { status: lastStatus === 429 ? 429 : 502, detail: lastErrText.slice(0, 200) });
}

function safeJsonParse(raw) {
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    return null;
  }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, req) });
    }

    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'GET' && path === '/health') {
      return jsonResponse({ ok: true, service: 'vijar-soha-api', keysLoaded: getApiKeys(env).length }, 200, env, req);
    }

    if (req.method !== 'POST') {
      return jsonResponse({ error: 'method_not_allowed' }, 405, env, req);
    }

    let payload;
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: 'invalid_json' }, 400, env, req);
    }

    const bucket = getUserBucket(req);

    try {
      // ۱) دستیار داخل جزوه: سُها (خلاصه‌سازی، توضیح کوتاه، پرسش سریع)
      if (path === '/soha' || path === '/vina') {
        const limit = Math.max(1, Number(env.LIMIT_SOHA || 12));
        const rl = await checkAndConsumeLimit(env, bucket, 'soha', limit);
        if (!rl.ok) {
          return jsonResponse({
            error: 'rate_limited',
            message: `سهمیه ${rl.windowHours} ساعته سُها تمام شده. کمی بعد دوباره امتحان کن.`,
            retryAfterSec: rl.retryAfterSec
          }, 429, env, req, { 'Retry-After': String(rl.retryAfterSec) });
        }

        const prompt = String(payload.prompt || '').trim().slice(0, MAX_PROMPT_CHARS);
        const contextText = String(payload.contextText || '').trim().slice(0, MAX_TEXT_CHARS);
        const imgPart = payload.imageDataUrl ? parseDataUrl(payload.imageDataUrl) : null;
        if (!prompt && !contextText && !imgPart) {
          return jsonResponse({ error: 'empty_input' }, 400, env, req);
        }

        const parts = [{
          text: [
            'تو «سُها» دستیار تحصیلی اپلیکیشن ویژار هستی.',
            'فقط بر اساس متن یا تصویر ارائه‌شده، خیلی کوتاه، دقیق، خودمونی و فارسی (حداکثر ۴ خط یا ۳ بولت) پاسخ بده.',
            'اگر کاربر خلاصه خواست، فقط نکات کلیدی امتحانی را بنویس. هیچ مقدمه یا تعارف اضافه ننویس.',
            contextText ? `\nمتن جزوه:\n${contextText}` : '',
            prompt ? `\nدرخواست دانشجو:\n${prompt}` : ''
          ].filter(Boolean).join('\n')
        }];
        if (imgPart) parts.push({ inline_data: imgPart });

        const result = await callGeminiWithRotation(env, {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 320
          }
        }, 'soha');

        return jsonResponse({
          reply: result.text,
          quota: { remaining: rl.remaining, limit: rl.limit, windowHours: rl.windowHours }
        }, 200, env, req);
      }

      // ۲) بخش محک: فقط طراحی ۱ سؤال مفهومی از بخش انتخاب‌شده
      if (path === '/mahak') {
        const limit = Math.max(1, Number(env.LIMIT_MAHAK || 10));
        const rl = await checkAndConsumeLimit(env, bucket, 'mahak', limit);
        if (!rl.ok) {
          return jsonResponse({
            error: 'rate_limited',
            message: `سهمیه ${rl.windowHours} ساعته طراحی سؤال محک تمام شده.`,
            retryAfterSec: rl.retryAfterSec
          }, 429, env, req, { 'Retry-After': String(rl.retryAfterSec) });
        }

        const rawText = String(payload.text || '').trim().slice(0, MAX_TEXT_CHARS);
        const imgPart = payload.imageDataUrl ? parseDataUrl(payload.imageDataUrl) : null;
        if (!rawText && !imgPart) {
          return jsonResponse({ error: 'empty_input' }, 400, env, req);
        }

        const parts = [{
          text: [
            'تو طراح سؤال امتحانی «محک» در اپلیکیشن ویژار هستی.',
            'وظیفه تو فقط طراحی دقیقاً یک سؤال مفهومی از روی این بخش است.',
            'خروجی باید فقط و فقط یک JSON معتبر با کلیدهای زیر باشد (بدون هیچ متن یا مارک‌داون اضافی):',
            '{"question":"...","highlight":"پاسخ کلیدی کوتاه","hint":"یک راهنمایی کوتاه بدون لو دادن کامل جواب"}',
            rawText ? `\nمتن منتخب:\n${rawText}` : ''
          ].filter(Boolean).join('\n')
        }];
        if (imgPart) parts.push({ inline_data: imgPart });

        const result = await callGeminiWithRotation(env, {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 260,
            responseMimeType: 'application/json'
          }
        }, 'mahak');

        const parsed = safeJsonParse(result.text);
        if (!parsed || !parsed.question) {
          return jsonResponse({ error: 'bad_model_output' }, 502, env, req);
        }

        return jsonResponse({
          question: String(parsed.question).trim(),
          highlight: String(parsed.highlight || '').trim(),
          hint: String(parsed.hint || '').trim(),
          quota: { remaining: rl.remaining, limit: rl.limit, windowHours: rl.windowHours }
        }, 200, env, req);
      }

      // ۳) تبدیل برش کوچک دست‌نویس به متن (OCR هوشمند با علامت‌گذاری کلمات مشکوک)
      if (path === '/ocr') {
        const limit = Math.max(1, Number(env.LIMIT_OCR || 6));
        const rl = await checkAndConsumeLimit(env, bucket, 'ocr', limit);
        if (!rl.ok) {
          return jsonResponse({
            error: 'rate_limited',
            message: `سهمیه ${rl.windowHours} ساعته OCR تمام شده.`,
            retryAfterSec: rl.retryAfterSec
          }, 429, env, req, { 'Retry-After': String(rl.retryAfterSec) });
        }

        const imgPart = parseDataUrl(payload.imageDataUrl);
        if (!imgPart) {
          return jsonResponse({ error: 'invalid_image' }, 400, env, req);
        }

        const result = await callGeminiWithRotation(env, {
          contents: [{
            role: 'user',
            parts: [
              {
                text: [
                  'متن فارسی یا عربی داخل این برش از جزوه دست‌نویس را با حداکثر دقت تایپ کن.',
                  'فقط خود متن را برگردان و هیچ توضیح اضافه‌ای ننویس.',
                  'اگر کلمه‌ای ناخوانا یا مشکوک است، حدس خودت را دقیقاً داخل این قالب بگذار: [?کلمه?]'
                ].join('\n')
              },
              { inline_data: imgPart }
            ]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 450
          }
        }, 'ocr');

        return jsonResponse({
          text: result.text,
          quota: { remaining: rl.remaining, limit: rl.limit, windowHours: rl.windowHours }
        }, 200, env, req);
      }

      return jsonResponse({ error: 'not_found' }, 404, env, req);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', path, message: err.message }));
      if (err.status === 429) {
        return jsonResponse({
          error: 'upstream_rate_limited',
          message: 'سرور هوش مصنوعی موقتاً شلوغ است. لطفاً چند دقیقه دیگر دوباره تلاش کن.'
        }, 429, env, req);
      }
      return jsonResponse({ error: err.message || 'internal_error' }, err.status || 500, env, req);
    }
  }
};
