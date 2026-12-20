/* سرویس ماژولار «سُها»، «محک» و OCR — بدون کلید API در کلاینت
   متصل به Cloudflare Worker امن با چرخش ۳ کلید و محدودیت مصرف */
const WORKER_ENDPOINT = ''; // پس از deploy کلادفلر، آدرس را اینجا قرار دهید

function getDeviceId() {
    const key = 'vijar_device_id_v1';
    try {
        let id = localStorage.getItem(key);
        if (!id) {
            id = `vj_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
            localStorage.setItem(key, id);
        }
        return id;
    } catch {
        return 'vj_ephemeral';
    }
}

function saveQuota(scope, quota) {
    if (!quota) return;
    try {
        const key = 'vijar_quota_v1';
        const cur = JSON.parse(localStorage.getItem(key) || '{}');
        cur[scope] = { remaining: quota.remaining, limit: quota.limit, windowHours: quota.windowHours || 6 };
        localStorage.setItem(key, JSON.stringify(cur));
    } catch { /* ignore */ }
}

async function postWorker(path, body) {
    const res = await fetch(`${WORKER_ENDPOINT}${path}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Device-Id': getDeviceId()
        },
        body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(json.message || json.error || 'worker_error');
        err.status = res.status;
        err.retryAfterSec = json.retryAfterSec;
        throw err;
    }
    if (json.quota) saveQuota(path.replace('/', ''), json.quota);
    return json;
}

let _uidSeq = 0;

export function vinaSVG(size = 22, thinking = false) {
    const uid = `vn_${++_uidSeq}`;
    return `
        <svg class="vina-svg ${thinking ? 'vina-thinking' : ''}" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="${uid}" x1="12" y1="8" x2="36" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#7dd3fc"/>
                    <stop offset="50%" stop-color="#38bdf8"/>
                    <stop offset="100%" stop-color="#14b8a6"/>
                </linearGradient>
            </defs>
            <circle class="vina-ring" cx="24" cy="27" r="15" stroke="#38bdf8" stroke-width="2"/>
            <g class="vina-drop-body">
                <path d="M24 6C24 6 11 20.5 11 29.2C11 36.3 16.8 42 24 42C31.2 42 37 36.3 37 29.2C37 20.5 24 6 24 6Z" fill="url(#${uid})"/>
                <path d="M18.5 17.5C16.2 21 15.2 24.4 15.2 27.5" stroke="rgba(255,255,255,0.65)" stroke-width="2.3" stroke-linecap="round"/>
                <circle class="vina-eye" cx="19.5" cy="29.5" r="2.1" fill="#062033"/>
                <circle class="vina-eye" cx="28.5" cy="29.5" r="2.1" fill="#062033"/>
            </g>
        </svg>`;
}

export async function askSohaService({ prompt, contextText = '', mode = 'zharfa', imageDataUrl = null }) {
    if (WORKER_ENDPOINT) {
        const json = await postWorker('/soha', { prompt, contextText, mode, imageDataUrl });
        return String(json.reply || '');
    }

    await new Promise(r => setTimeout(r, 550));

    if (prompt.includes('مثال')) {
        return 'مثال ساده: اگر عبارتی را بتوان با «درست است یا نادرست» سنجید، نکته خبری/تعریفی است. برای تسلط سریع، یک مثال از تجربه روزانه خودت کنارش بنویس.';
    }
    if (prompt.includes('امتحان')) {
        return 'نکته امتحانی: طراح معمولاً روی قیود، استثناها و تفاوت دو تعریف مشابه سؤال می‌دهد. بخش طلایی را قبل از جلسه مرور برق‌آسا کن.';
    }
    if (prompt.includes('خلاصه') || prompt.includes('چکیده')) {
        const preview = contextText ? contextText.slice(0, 72) : 'این بخش';
        return `خلاصه سریع سُها: محور اصلی «${preview}${contextText.length > 72 ? '...' : ''}» روی تفکیک تعریف و کاربرد امتحانی است.`;
    }
    if (imageDataUrl) {
        return 'بر اساس برش انتخاب‌شده از دست‌نویس، این قسمت یک قاعده کلیدی است. پیشنهاد می‌کنم با ابزار «محک» آن را به صف مرور آفلاین اضافه کنی.';
    }
    return `توضیح سُها برای «${prompt}»: تمرکز اصلی این بخش روی فهم ساختار و مثال‌های کلیدی همین پاراگراف است تا برای مرور شب امتحان سبک‌تر شود.`;
}

export const askVinaService = askSohaService;

export async function generateMahakQuestionService({ text = '', imageDataUrl = null }) {
    if (WORKER_ENDPOINT) {
        return postWorker('/mahak', { text, imageDataUrl });
    }

    await new Promise(r => setTimeout(r, 520));
    const snippet = text ? text.slice(0, 46) : 'این نکته';
    return {
        question: `نکته اصلی بخش «${snippet}${text.length > 46 ? '...' : ''}» را به زبان خودت توضیح بده.`,
        highlight: snippet,
        hint: 'روی تعریف و تفاوت کلیدی این بخش تمرکز کن.'
    };
}

export async function runOcrService(imageDataUrl) {
    if (WORKER_ENDPOINT) {
        return postWorker('/ocr', { imageDataUrl });
    }

    await new Promise(r => setTimeout(r, 520));
    return {
        text: 'ملاک اصلی یادگیری عمیق، [?تفکیک?] مفاهیم کلیدی و [?مرور?] فعال با فاصله زمانی [?مناسب?] است.'
    };
}
