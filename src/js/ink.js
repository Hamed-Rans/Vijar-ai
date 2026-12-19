/* موتور آفلاین جوهر شفاف و تولید صفحه دست‌نویس شبیه‌سازی‌شده */
function buildSimulatedNotebookCanvas(title, lines, formula) {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 840;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 640, 840);
    bg.addColorStop(0, '#f6edd8');
    bg.addColorStop(0.6, '#ede0c2');
    bg.addColorStop(1, '#dccaa6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 840);

    ctx.strokeStyle = 'rgba(100, 130, 180, 0.25)';
    ctx.lineWidth = 1.4;
    for (let y = 100; y < 800; y += 50) {
        ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(616, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(210, 90, 90, 0.28)';
    ctx.beginPath(); ctx.moveTo(576, 16); ctx.lineTo(576, 824); ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#152b63';
    ctx.font = '800 28px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(title, 556, 82);

    ctx.font = '600 21px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = '#1e293b';
    lines.forEach((line, i) => ctx.fillText(line, 554, 152 + i * 50));

    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.8;
    ctx.strokeRect(86, 540, 468, 114);
    ctx.textAlign = 'center';
    ctx.font = '800 23px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = '#0f1f4d';
    ctx.fillText(formula, 320, 606);

    const sh = ctx.createRadialGradient(80, 790, 20, 80, 790, 280);
    sh.addColorStop(0, 'rgba(65, 50, 30, 0.24)');
    sh.addColorStop(1, 'rgba(65, 50, 30, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 500, 360, 340);
    return c;
}

export const rawCanvases = {
    hw1: buildSimulatedNotebookCanvas('قواعد اعلال و ابدال — جلسه ۳', [
        '۱. اعلال به قلب: تبدیل حرف عله به حرف عله دیگر.',
        'مثال مهم: قَوَلَ ← قالَ (واو متحرک ماقبل مفتوح)',
        '۲. اعلال به اسکان: حذف حرکت حرف عله برای سهولت.',
        '۳. اعلال به حذف: در حالت جزم و امر حاضر.',
        'نکته امتحانی: در معتل العین التقاء ساکنین رخ می‌دهد.'
    ], 'قاعده طلایی: واو/یاء متحرک + ماقبل مفتوح = الف'),
    hw2: buildSimulatedNotebookCanvas('مثال‌های پرتکرار امتحان صرف', [
        '• بَیَعَ ← باعَ (اعلال به قلب یاء به الف)',
        '• دَعَوَ ← دَعا (اعلال در لام‌الفعل ناقص)',
        '• یَرمِیُ ← یَرمِی (اعلال به اسکان)',
        'تذکر استاد: این سه فعل در سوال تشریحی می‌آیند.'
    ], 'ریشه «باع» ← بَیَعَ (اجوف یایی)')
};

export function applyInkFilter(targetCanvas, sourceImg, mode, threshold, theme) {
    const w = sourceImg.naturalWidth || sourceImg.width || 640;
    const h = sourceImg.naturalHeight || sourceImg.height || 840;
    const scale = Math.min(1, 640 / w);
    targetCanvas.width = Math.round(w * scale);
    targetCanvas.height = Math.round(h * scale);
    const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(sourceImg, 0, 0, targetCanvas.width, targetCanvas.height);
    if (mode === 'original') return;

    const imgData = ctx.getImageData(0, 0, targetCanvas.width, targetCanvas.height);
    const d = imgData.data;
    const isDark = theme === 'lapis-dark' || theme === 'carbon';
    const cut = Number(threshold) || 176;

    for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (mode === 'ink') {
            if (lum > cut) {
                d[i + 3] = 0;
            } else {
                const str = Math.min(1, (cut - lum) / Math.max(40, cut * 0.45));
                const isBlue = (b - r) > 16;
                if (isDark) {
                    d[i] = isBlue ? 125 : 241;
                    d[i + 1] = isBlue ? 211 : 245;
                    d[i + 2] = isBlue ? 252 : 249;
                } else {
                    d[i] = isBlue ? 29 : 15;
                    d[i + 1] = isBlue ? 78 : 23;
                    d[i + 2] = isBlue ? 216 : 42;
                }
                d[i + 3] = Math.round(str * 255);
            }
        } else if (mode === 'clean') {
            if (lum > cut) { d[i] = 252; d[i + 1] = 252; d[i + 2] = 250; d[i + 3] = 255; }
            else { d[i] = r * 0.65; d[i + 1] = g * 0.68; d[i + 2] = b * 0.82; d[i + 3] = 255; }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}
