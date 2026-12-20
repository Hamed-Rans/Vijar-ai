/* شیت‌های پایین: افزودن جزوه، استودیو جوهر شفاف، جستجو و پروفایل */
import { $, toFa, showToast, openSheet, closeSheet } from './utils.js';
import { COURSES, NOTES, state } from './state.js';
import { rawCanvases, applyInkFilter } from './ink.js';
import { renderNotes } from './home.js';
import { openReader, renderReader } from './reader.js';
import { renderMahak } from './mahak.js';

export function syncSimUI() {
    if ($('simPlanBtn')) {
        $('simPlanBtn').textContent = state.isPlus ? 'پلاس ✦' : 'رایگان';
        $('simPlanBtn').classList.toggle('active', state.isPlus);
    }
    if ($('simQuotaBtn')) {
        $('simQuotaBtn').textContent = state.isPlus ? 'AI نامحدود' : `ریست AI (${toFa(state.aiQuota)}/۵)`;
    }
}

export function applyFont(f) {
    state.font = f;
    document.documentElement.setAttribute('data-font', f);
    const map = {
        estedad: "'Estedad Variable', 'Estedad', 'Vazirmatn', system-ui, sans-serif",
        dastkhat: "'Dastkhat', 'Estedad', 'Vazirmatn', system-ui, sans-serif",
        vazirmatn: "'Vazirmatn', system-ui, -apple-system, Tahoma, sans-serif"
    };
    if (map[f]) document.documentElement.style.setProperty('--font-app', map[f]);
    try { localStorage.setItem('vijar_font_v1', f); } catch { /* ignore */ }
}

export function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    const themeColors = {
        'lapis-dark': '#091020',
        'lapis-light': '#eef2f9',
        'paper': '#f4eee3',
        'carbon': '#121318'
    };
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && themeColors[t]) meta.setAttribute('content', themeColors[t]);
    document.querySelectorAll('[data-theme]').forEach(b => {
        if (b.classList.contains('sim-btn')) b.classList.toggle('active', b.dataset.theme === t);
    });
    if (!$('screenReader').classList.contains('hidden')) renderReader();
    if (state.activeTab === 'mahak') renderMahak();
}

export function openAddSheet() {
    openSheet(`
        <h3 style="margin:0; font-size:15px;">افزودن جزوه جدید</h3>
        <button type="button" class="btn btn-primary" id="addInkBtn">اسکن جزوه کاغذی (جوهر شفاف)</button>
        <button type="button" class="btn" id="addPdfBtn">وارد کردن فایل PDF</button>
        <button type="button" class="btn" id="addTextBtn">جزوه متنی جدید</button>
    `);
    $('addInkBtn').onclick = openInkStudio;
    $('addPdfBtn').onclick = () => {
        const id = 'n_pdf_' + Date.now();
        NOTES.unshift({ id, courseId: 'all', courseName: 'همه جزوه‌ها', type: 'pdf', title: 'جزوه جدید', pages: 1, kind: 'PDF', ready: 0, currentPage: 0, bookmarks: [], paragraphs: [{ id: 'p_new', text: '', excerpt: false, marks: [] }] });
        closeSheet(); renderNotes(); openReader(id, false);
    };
    $('addTextBtn').onclick = () => {
        const id = 'n_txt_' + Date.now();
        NOTES.unshift({ id, courseId: 'all', courseName: 'همه جزوه‌ها', type: 'text', title: 'جزوه جدید', pages: 1, kind: 'متنی', ready: 0, currentPage: 0, bookmarks: [], paragraphs: [{ id: 'pt_new', text: 'متن جزوه را اینجا بنویسید و سپس وارد ژرفا شوید.', excerpt: false, marks: [] }] });
        closeSheet(); renderNotes(); openReader(id, false);
    };
}

export function openInkStudio() {
    let mode = 'ink', thresh = 176, srcImg = rawCanvases.hw1;
    openSheet(`
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0; font-size:15px;">استودیو جوهر شفاف (آفلاین)</h3>
            <span style="font-size:11px; color:var(--emerald); font-weight:800;">Canvas واقعی</span>
        </div>
        <label class="btn" style="cursor:pointer; height:38px;">
            آپلود عکس واقعی از گوشی / سیستم
            <input type="file" accept="image/*" id="inkFileInp" style="display:none;">
        </label>
        <div style="border-radius:14px; overflow:hidden; border:1px solid var(--border-strong); background:var(--bg-base); max-height:220px; display:flex; justify-content:center; position:relative;">
            <canvas id="studioCanvas" style="max-width:100%; max-height:220px; object-fit:contain;"></canvas>
            <canvas id="studioCropOverlay" style="position:absolute; inset:0; width:100%; height:100%; touch-action:none;"></canvas>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:10.5px;color:var(--text-muted);">
            <span>۴ گوشه قاب آبی را بکش تا دقیق کراپ شود</span>
            <button type="button" class="link-btn" id="studioCropApplyBtn">اعمال کراپ</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">
            <button type="button" class="btn btn-primary" data-im="ink" style="height:36px; font-size:11px;">جوهر شفاف</button>
            <button type="button" class="btn" data-im="clean" style="height:36px; font-size:11px;">اسکن تمیز</button>
            <button type="button" class="btn" data-im="original" style="height:36px; font-size:11px;">عکس اصلی</button>
        </div>
        <div>
            <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;"><span>شفافیت جوهر</span><span id="thVal">${toFa(thresh)}</span></div>
            <input type="range" id="thSlider" min="110" max="225" value="${thresh}" style="width:100%; accent-color:var(--accent);">
        </div>
        <button type="button" class="btn btn-primary" id="saveInkBtn">ذخیره در جزوه‌ها</button>
    `);
    const draw = () => applyInkFilter($('studioCanvas'), srcImg, mode, thresh, state.theme);
    draw();

    // ابزار کراپ ۴ گوشه قابل کشیدن
    const ov = $('studioCropOverlay');
    const pts = [
        { x: 0.08, y: 0.08 },
        { x: 0.92, y: 0.08 },
        { x: 0.92, y: 0.92 },
        { x: 0.08, y: 0.92 }
    ];
    let dragIdx = -1;
    const drawCrop = () => {
        if (!ov) return;
        const r = ov.getBoundingClientRect();
        ov.width = Math.max(1, Math.round(r.width));
        ov.height = Math.max(1, Math.round(r.height));
        const ctx = ov.getContext('2d');
        ctx.clearRect(0, 0, ov.width, ov.height);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach((p, i) => {
            const px = p.x * ov.width, py = p.y * ov.height;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fill();
        ctx.stroke();
        pts.forEach(p => {
            const px = p.x * ov.width, py = p.y * ov.height;
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#fff';
            ctx.stroke();
        });
    };
    requestAnimationFrame(drawCrop);
    ov.onpointerdown = e => {
        const r = ov.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        dragIdx = pts.findIndex(p => Math.hypot(p.x - nx, p.y - ny) < 0.12);
        if (dragIdx >= 0) ov.setPointerCapture(e.pointerId);
    };
    ov.onpointermove = e => {
        if (dragIdx < 0) return;
        const r = ov.getBoundingClientRect();
        pts[dragIdx].x = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
        pts[dragIdx].y = Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / r.height));
        drawCrop();
    };
    ov.onpointerup = () => { dragIdx = -1; };
    $('studioCropApplyBtn').onclick = () => {
        const sw = srcImg.width || 640, sh = srcImg.height || 800;
        const minX = Math.max(0, Math.floor(Math.min(...pts.map(p => p.x)) * sw));
        const minY = Math.max(0, Math.floor(Math.min(...pts.map(p => p.y)) * sh));
        const maxX = Math.min(sw, Math.ceil(Math.max(...pts.map(p => p.x)) * sw));
        const maxY = Math.min(sh, Math.ceil(Math.max(...pts.map(p => p.y)) * sh));
        const cw = Math.max(40, maxX - minX), ch = Math.max(40, maxY - minY);
        const cropped = document.createElement('canvas');
        cropped.width = cw; cropped.height = ch;
        cropped.getContext('2d').drawImage(srcImg, minX, minY, cw, ch, 0, 0, cw, ch);
        srcImg = cropped;
        pts[0] = { x: 0.04, y: 0.04 }; pts[1] = { x: 0.96, y: 0.04 };
        pts[2] = { x: 0.96, y: 0.96 }; pts[3] = { x: 0.04, y: 0.96 };
        draw(); drawCrop();
        showToast('برش ۴ گوشه اعمال شد');
    };

    $('inkFileInp').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        const img = new Image();
        img.onload = () => { srcImg = img; draw(); showToast('عکس با فیلتر پردازش شد'); };
        img.src = URL.createObjectURL(f);
    };
    $('sheetPanel').querySelectorAll('[data-im]').forEach(b => {
        b.onclick = () => {
            mode = b.dataset.im;
            $('sheetPanel').querySelectorAll('[data-im]').forEach(x => x.classList.toggle('btn-primary', x === b));
            draw();
        };
    });
    $('thSlider').oninput = e => { thresh = Number(e.target.value); $('thVal').textContent = toFa(thresh); draw(); };
    $('saveInkBtn').onclick = () => {
        const k = 'hw_' + Date.now();
        rawCanvases[k] = srcImg;
        const id = 'n_hw_' + Date.now();
        NOTES.unshift({ id, courseId: 'all', courseName: 'همه جزوه‌ها', type: 'handwritten', title: 'جزوه جدید', pages: 1, kind: 'دست‌نویس', ready: 0, inkMode: mode, inkThreshold: thresh, currentPage: 0, bookmarks: [], pageKeys: [k], occlusions: [] });
        closeSheet(); renderNotes(); openReader(id, true);
        showToast('جزوه کاغذی ذخیره شد');
    };
}

export function openSearchSheet() {
    openSheet(`
        <h3 style="margin:0; font-size:15px;">جستجو در جزوه‌ها</h3>
        <input type="text" class="field" id="searchInp" placeholder="مثلاً: اعلال، بلاغت، شرط...">
        <div id="searchRes" style="display:flex; flex-direction:column; gap:8px; min-height:110px;"></div>
    `);
    const run = q => {
        const box = $('searchRes');
        box.textContent = '';
        const term = q.trim().toLowerCase();
        if (!term) { box.textContent = 'عبارت مورد نظر را تایپ کنید...'; box.style.color = 'var(--text-muted)'; box.style.fontSize = '12px'; return; }
        const hits = NOTES.filter(n => n.title.toLowerCase().includes(term) || n.courseName.toLowerCase().includes(term));
        if (!hits.length) { box.textContent = 'نتیجه‌ای یافت نشد.'; return; }
        hits.forEach(n => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'btn'; b.style.justifyContent = 'space-between';
            const sp1 = document.createElement('span'); sp1.textContent = n.title;
            const sp2 = document.createElement('span'); sp2.textContent = n.courseName; sp2.style.fontSize = '11px'; sp2.style.color = 'var(--text-muted)';
            b.appendChild(sp1); b.appendChild(sp2);
            b.onclick = () => { closeSheet(); openReader(n.id, false); };
            box.appendChild(b);
        });
    };
    $('searchInp').oninput = e => run(e.target.value);
    run('');
    setTimeout(() => $('searchInp').focus(), 100);
}

export function openProfileSheet() {
    openSheet(`
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <div style="font-size:15px; font-weight:800;">پروفایل و تنظیمات</div>
                <div style="font-size:11px; color:var(--text-muted);">${state.isPlus ? 'ویژار پلاس فعال ✦' : 'نسخه رایگان • آفلاین‌محور'}</div>
            </div>
            <span style="font-size:11px; color:var(--accent); font-weight:800;">AI: ${state.isPlus ? 'نامحدود' : toFa(state.aiQuota) + '/۵'}</span>
        </div>
        <div style="padding:13px; border-radius:18px; background:var(--amber-soft); border:1px solid rgba(245,158,11,0.35); display:flex; flex-direction:column; gap:8px;">
            <strong style="font-size:13.5px; color:var(--amber);">ویژار پلاس (بسته دانشجویی)</strong>
            <div class="btn-row-2" style="margin-top:0; font-size:11px;">
                <div style="padding:8px; border-radius:12px; background:rgba(0,0,0,0.16);"><strong>پکیج شب امتحان</strong><div style="color:var(--text-muted);">۳۰ روزه</div></div>
                <div style="padding:8px; border-radius:12px; background:rgba(0,0,0,0.16);"><strong>پکیج یک ترم</strong><div style="color:var(--text-muted);">۴ ماهه</div></div>
            </div>
            <button type="button" class="btn btn-primary" id="profPlanBtn">${state.isPlus ? 'تغییر به حالت رایگان' : 'فعال‌سازی تست پلاس'}</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:5px;">
            <button type="button" class="btn" data-pt="lapis-dark" style="height:34px; font-size:10.5px;">لاجوردی</button>
            <button type="button" class="btn" data-pt="lapis-light" style="height:34px; font-size:10.5px;">روشن</button>
            <button type="button" class="btn" data-pt="paper" style="height:34px; font-size:10.5px;">کاغذ</button>
            <button type="button" class="btn" data-pt="carbon" style="height:34px; font-size:10.5px;">کربن</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px;">
            <button type="button" class="btn ${state.font === 'dastkhat' ? 'btn-primary' : ''}" data-pf="dastkhat" style="height:34px; font-size:11px;">دستخط</button>
            <button type="button" class="btn ${state.font === 'estedad' ? 'btn-primary' : ''}" data-pf="estedad" style="height:34px; font-size:11px;">استعداد</button>
            <button type="button" class="btn ${state.font === 'vazirmatn' ? 'btn-primary' : ''}" data-pf="vazirmatn" style="height:34px; font-size:11px;">وزیر</button>
        </div>
        <button type="button" class="btn" id="backupVijarBtn">دانلود پشتیبان یک‌تپه (.vijar)</button>
    `);
    $('profPlanBtn').onclick = () => { state.isPlus = !state.isPlus; syncSimUI(); openProfileSheet(); showToast(state.isPlus ? 'پلاس فعال شد' : 'حالت رایگان'); };
    $('sheetPanel').querySelectorAll('[data-pt]').forEach(b => b.onclick = () => applyTheme(b.dataset.pt));
    $('sheetPanel').querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { applyFont(b.dataset.pf); openProfileSheet(); showToast('فونت تغییر کرد'); });
    $('backupVijarBtn').onclick = () => {
        const blob = new Blob([JSON.stringify({ app: 'Vijar', notes: NOTES, courses: COURSES }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'vijar-backup.vijar'; a.click();
        showToast('فایل vijar-backup.vijar دانلود شد');
    };
}
