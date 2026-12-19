/* بخش تنظیمات جمع‌وجور و چندصفحه‌ای (Hub + Drill-Down RTL) متصل به کل برنامه */
import { $, toFa, esc, showToast, openSheet, closeSheet } from './utils.js';
import { COURSES, NOTES, state } from './state.js';
import { applyTheme, applyFont, syncSimUI } from './sheets.js';
import { renderCourses, renderNotes } from './home.js';
import { switchTab } from './reader.js';

const STORE_KEY = 'vijar_settings_v2';
const AVATAR_COLORS = [
    'linear-gradient(135deg,#38bdf8,#2563eb)',
    'linear-gradient(135deg,#34d399,#059669)',
    'linear-gradient(135deg,#a78bfa,#6d28d9)',
    'linear-gradient(135deg,#fb923c,#c2410c)',
    'linear-gradient(135deg,#f472b6,#be185d)'
];
const THEME_META = {
    'lapis-dark': { label: 'لاجوردی', dot: '#172b59' },
    'lapis-light': { label: 'روشن', dot: '#e6eefb' },
    'paper': { label: 'کتابخانه', dot: '#efe2c7' },
    'carbon': { label: 'کربن', dot: '#1e2128' }
};

function defaultPrefs() {
    return {
        name: 'حامد',
        major: 'زبان و ادبیات عربی',
        avatarIdx: 0,
        fontSize: 'md',
        inkFilter: 'ink',
        wakeLock: true,
        haptics: true,
        backupDaysAgo: 0,
        vinaTone: 'exam',
        anonMajorShare: true
    };
}

let prefs = (() => {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return { ...defaultPrefs(), ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return defaultPrefs();
})();

let activeSub = null;
let _restoreInput = null;

function savePrefs() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
}

function haptic() {
    if (!prefs.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* ignore */ }
}

const ICO = {
    chev: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>`,
    back: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M9 18l6-6-6-6"/></svg>`,
    crown: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 18h18l-1.5-10-4.5 4L12 5l-3 7-4.5-4L3 18z"/></svg>`,
    palette: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1 0 1.7-.7 1.7-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-5-4.5-8.6-10-8.6z"/></svg>`,
    shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    sparkle: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`,
    info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
    msg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
};

function ensureRestoreInput() {
    if (_restoreInput) return _restoreInput;
    _restoreInput = document.createElement('input');
    _restoreInput.type = 'file';
    _restoreInput.accept = '.vijar,.json';
    _restoreInput.className = 'hidden';
    _restoreInput.onchange = e => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result));
                openRestoreChoiceSheet(f.name, parsed);
            } catch {
                showToast('فایل پشتیبان نامعتبر است');
            }
        };
        reader.readAsText(f);
        _restoreInput.value = '';
    };
    document.body.appendChild(_restoreInput);
    return _restoreInput;
}

export function openSettings() {
    activeSub = null;
    const el = $('screenSettings');
    if (!el) return;
    const activeScr = state.activeTab === 'mahak' ? $('screenMahak') : $('screenNotes');
    el.classList.remove('hidden', 'settings-open');
    renderShell();
    void el.offsetHeight;
    activeScr.classList.add('tab-off-right');
    el.classList.add('settings-open');
}

export function closeSettings() {
    const el = $('screenSettings');
    if (!el) return;
    const activeScr = state.activeTab === 'mahak' ? $('screenMahak') : $('screenNotes');
    el.classList.remove('settings-open');
    activeScr.classList.remove('tab-off-right');
    switchTab(state.activeTab);
    setTimeout(() => {
        if (!el.classList.contains('settings-open')) el.classList.add('hidden');
    }, 380);
}

function updateHeader() {
    const titleEl = $('stHeaderTitle');
    const badgeEl = $('stHeaderBadge');
    if (!titleEl || !badgeEl) return;
    if (!activeSub) {
        titleEl.textContent = 'تنظیمات';
        badgeEl.className = 'st-h-badge';
        badgeEl.innerHTML = `<span class="st-offline-dot"></span>آفلاین‌محور`;
    } else if (activeSub === 'appearance') {
        titleEl.textContent = 'ظاهر و مطالعه';
        badgeEl.className = 'st-h-badge accent';
        badgeEl.textContent = THEME_META[state.theme]?.label || 'لاجوردی';
    } else if (activeSub === 'backup') {
        titleEl.textContent = 'بکاپ و حافظه';
        badgeEl.className = 'st-h-badge';
        badgeEl.textContent = `${toFa(NOTES.length)} جزوه`;
    } else if (activeSub === 'vina') {
        titleEl.textContent = 'وینا و حریم خصوصی';
        badgeEl.className = 'st-h-badge accent';
        badgeEl.textContent = state.isPlus ? 'نامحدود' : `${toFa(state.aiQuota)}/۵`;
    } else if (activeSub === 'about') {
        titleEl.textContent = 'پشتیبانی و درباره';
        badgeEl.className = 'st-h-badge neutral';
        badgeEl.textContent = '۱.۰.۰';
    }
}

function renderShell() {
    const el = $('screenSettings');
    el.innerHTML = `
        <header class="st-header">
            <div class="st-h-right">
                <button type="button" class="icon-btn" id="stBackBtn" style="width:36px;height:36px;" aria-label="بازگشت">${ICO.back}</button>
                <span class="st-h-title" id="stHeaderTitle">تنظیمات</span>
            </div>
            <span class="st-h-badge" id="stHeaderBadge"><span class="st-offline-dot"></span>آفلاین‌محور</span>
        </header>
        <div class="st-viewport">
            <main class="st-page st-page-root" id="stPageRoot"></main>
            <section class="st-page st-page-sub" id="stPageSub"></section>
        </div>`;
    $('stBackBtn').onclick = () => {
        haptic();
        if (activeSub) {
            activeSub = null;
            renderRoot();
            updateHeader();
            $('stPageRoot').classList.remove('pushed');
            $('stPageSub').classList.remove('active');
        } else {
            closeSettings();
        }
    };
    renderRoot();
    updateHeader();
}

function openSub(subId) {
    haptic();
    activeSub = subId;
    renderSub();
    updateHeader();
    $('stPageSub').scrollTop = 0;
    $('stPageRoot').classList.add('pushed');
    $('stPageSub').classList.add('active');
}

function renderRoot() {
    const tInfo = THEME_META[state.theme] || THEME_META['lapis-dark'];
    const initial = prefs.name.trim()[0] || 'و';
    const root = $('stPageRoot');
    root.innerHTML = `
        <section class="st-hero ${state.isPlus ? 'is-plus' : ''}">
            <div class="st-profile-row">
                <div class="st-avatar" id="stEditProf" style="background:${AVATAR_COLORS[prefs.avatarIdx % AVATAR_COLORS.length]}">
                    <span>${esc(initial)}</span>
                    <span class="st-avatar-edit">✎</span>
                </div>
                <div class="st-pmeta">
                    <div class="st-pname">${esc(prefs.name)} ${state.isPlus ? `<span style="font-size:9px;padding:1px 6px;border-radius:999px;background:var(--st-plus-soft);color:var(--st-plus);border:1px solid var(--st-plus-border);">پلاس</span>` : ''}</div>
                    <button type="button" class="st-major-btn" id="stPickMajor">${esc(prefs.major || 'انتخاب رشته تحصیلی')} ▾</button>
                </div>
            </div>
            <button type="button" class="st-plus-strip" id="stOpenPlus">
                <div class="st-plus-left">
                    <span class="st-crown-box">${ICO.crown}</span>
                    <div>
                        <div style="font-size:12px;font-weight:800;color:var(--st-plus);">ویژار پلاس</div>
                        <div style="font-size:10px;color:var(--text-muted);">${state.isPlus ? 'دسترسی کامل شب امتحان فعال' : `سهمیه وینا: ${toFa(state.aiQuota)} از ۵ امروز`}</div>
                    </div>
                </div>
                <span class="st-plus-cta">${state.isPlus ? 'مدیریت' : 'مشاهده'}</span>
            </button>
        </section>

        <div class="st-group-lbl">بخش‌های تنظیمات</div>
        <section class="st-group">
            <button type="button" class="st-nav-row" data-sub="appearance">
                <div class="st-lead"><span class="st-ico sky">${ICO.palette}</span><div class="st-txt"><div class="st-title">ظاهر و مطالعه</div><div class="st-sub">پوسته، فونت، فیلتر جوهر شفاف</div></div></div>
                <div class="st-end"><span class="st-val-pill"><span class="st-dot" style="background:${tInfo.dot}"></span>${tInfo.label}</span>${ICO.chev}</div>
            </button>
            <button type="button" class="st-nav-row" data-sub="backup">
                <div class="st-lead"><span class="st-ico emerald">${ICO.shield}</span><div class="st-txt"><div class="st-title">بکاپ و حافظه آفلاین</div><div class="st-sub">پشتیبان‌گیری و بازیابی (.vijar)</div></div></div>
                <div class="st-end"><span class="st-val-pill">${toFa(NOTES.length)} جزوه</span>${ICO.chev}</div>
            </button>
            <button type="button" class="st-nav-row" data-sub="vina">
                <div class="st-lead"><span class="st-ico indigo">${ICO.sparkle}</span><div class="st-txt"><div class="st-title">وینا و حریم خصوصی</div><div class="st-sub">لحن پاسخ‌ها و سهمیه روزانه</div></div></div>
                <div class="st-end"><span class="st-val-pill">${prefs.vinaTone === 'exam' ? 'شب‌امتحانی' : 'با مثال'}</span>${ICO.chev}</div>
            </button>
        </section>

        <div class="st-group-lbl">پشتیبانی و سیستم</div>
        <section class="st-group">
            <button type="button" class="st-nav-row" data-sub="about">
                <div class="st-lead"><span class="st-ico teal">${ICO.info}</span><div class="st-txt"><div class="st-title">پشتیبانی و درباره ویژار</div><div class="st-sub">نسخه اپ، بازخورد و پاک‌سازی داده‌ها</div></div></div>
                <div class="st-end"><span class="st-val-pill">۱.۰.۰</span>${ICO.chev}</div>
            </button>
        </section>

        <footer class="st-footer">
            <div class="st-footer-logo">ویژار</div>
            <div class="st-footer-copy">استودیو داهپت • ساخته‌شده برای شب امتحان</div>
        </footer>`;

    $('stEditProf').onclick = openEditProfileSheet;
    $('stPickMajor').onclick = openMajorSheet;
    $('stOpenPlus').onclick = openPlusSheet;
    root.querySelectorAll('[data-sub]').forEach(b => { b.onclick = () => openSub(b.dataset.sub); });
}

function renderSub() {
    const host = $('stPageSub');
    if (activeSub === 'appearance') {
        const fontPx = prefs.fontSize === 'sm' ? '12.5px' : prefs.fontSize === 'lg' ? '16px' : '14px';
        host.innerHTML = `
            <div class="st-group-lbl">پوسته و رنگ مطالعه</div>
            <section class="st-group"><div class="st-row col">
                <div class="st-themes">
                    <button type="button" class="st-tbtn ${state.theme === 'lapis-dark' ? 'active' : ''}" data-st-th="lapis-dark"><span class="st-torb" style="background:linear-gradient(135deg,#172b59,#060d1c)"></span><span>لاجوردی</span></button>
                    <button type="button" class="st-tbtn ${state.theme === 'lapis-light' ? 'active' : ''}" data-st-th="lapis-light"><span class="st-torb" style="background:linear-gradient(135deg,#fff,#d4e2f7)"></span><span>روشن</span></button>
                    <button type="button" class="st-tbtn ${state.theme === 'paper' ? 'active' : ''}" data-st-th="paper"><span class="st-torb" style="background:linear-gradient(135deg,#fcf7ec,#dfd0b2)"></span><span>کتابخانه</span></button>
                    <button type="button" class="st-tbtn ${state.theme === 'carbon' ? 'active' : ''}" data-st-th="carbon"><span class="st-torb" style="background:linear-gradient(135deg,#2a2d36,#0c0e12)"></span><span>کربن</span></button>
                </div>
            </div></section>
            <div class="st-group-lbl">فونت و اندازه</div>
            <section class="st-group"><div class="st-row col">
                <div class="st-seg">
                    <button type="button" class="st-seg-btn ${state.font === 'estedad' ? 'active' : ''}" data-st-fn="estedad">استعداد</button>
                    <button type="button" class="st-seg-btn ${state.font === 'dastkhat' ? 'active' : ''}" data-st-fn="dastkhat">دستخط</button>
                    <button type="button" class="st-seg-btn ${state.font === 'vazirmatn' ? 'active' : ''}" data-st-fn="vazirmatn">وزیر</button>
                </div>
                <div class="st-seg">
                    <button type="button" class="st-seg-btn ${prefs.fontSize === 'sm' ? 'active' : ''}" data-st-fs="sm">ریز</button>
                    <button type="button" class="st-seg-btn ${prefs.fontSize === 'md' ? 'active' : ''}" data-st-fs="md">معمولی</button>
                    <button type="button" class="st-seg-btn ${prefs.fontSize === 'lg' ? 'active' : ''}" data-st-fs="lg">درشت</button>
                </div>
                <div class="st-font-prev" style="font-size:${fontPx};">نمونه متن جزوه: هرگاه واو یا یاء متحرک و ماقبل مفتوح باشد، قلب به الف می‌شود.</div>
            </div></section>
            <div class="st-group-lbl">فیلتر پیش‌فرض عکس دست‌نویس</div>
            <section class="st-group"><div class="st-row col">
                <div class="st-ink-grid">
                    <button type="button" class="st-ink-opt ${prefs.inkFilter === 'ink' ? 'active' : ''}" data-st-if="ink">جوهر شفاف</button>
                    <button type="button" class="st-ink-opt ${prefs.inkFilter === 'clean' ? 'active' : ''}" data-st-if="clean">اسکن تمیز</button>
                    <button type="button" class="st-ink-opt ${prefs.inkFilter === 'orig' ? 'active' : ''}" data-st-if="orig">عکس اصلی</button>
                </div>
            </div></section>
            <div class="st-group-lbl">تجربه مطالعه</div>
            <section class="st-group">
                <div class="st-row"><div class="st-txt"><div class="st-title">صفحه روشن بماند</div><div class="st-sub">در حالت ژرفا صفحه خاموش نشود</div></div><button type="button" class="st-sw ${prefs.wakeLock ? 'on' : ''}" id="stSwWake"></button></div>
                <div class="st-row"><div class="st-txt"><div class="st-title">ویبره لمسی ریز</div><div class="st-sub">بازخورد لمسی در منوها و محک</div></div><button type="button" class="st-sw ${prefs.haptics ? 'on' : ''}" id="stSwHap"></button></div>
            </section>`;
        host.querySelectorAll('[data-st-th]').forEach(b => b.onclick = () => { haptic(); applyTheme(b.dataset.stTh); updateHeader(); renderSub(); });
        host.querySelectorAll('[data-st-fn]').forEach(b => b.onclick = () => { haptic(); applyFont(b.dataset.stFn); renderSub(); showToast('فونت برنامه تغییر کرد'); });
        host.querySelectorAll('[data-st-fs]').forEach(b => b.onclick = () => { haptic(); prefs.fontSize = b.dataset.stFs; savePrefs(); renderSub(); });
        host.querySelectorAll('[data-st-if]').forEach(b => b.onclick = () => { haptic(); prefs.inkFilter = b.dataset.stIf; savePrefs(); renderSub(); showToast('فیلتر پیش‌فرض ذخیره شد'); });
        $('stSwWake').onclick = () => { haptic(); prefs.wakeLock = !prefs.wakeLock; savePrefs(); renderSub(); };
        $('stSwHap').onclick = () => { prefs.haptics = !prefs.haptics; if (prefs.haptics) haptic(); savePrefs(); renderSub(); };
        return;
    }

    if (activeSub === 'backup') {
        const sizeEst = (JSON.stringify({ COURSES, NOTES }).length / 1024).toFixed(1);
        host.innerHTML = `
            <div class="st-group-lbl">پشتیبان‌گیری آفلاین (.vijar)</div>
            <section class="st-group"><div class="st-row col">
                <div class="st-backup-box">
                    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
                        <span>${toFa(NOTES.length)} جزوه و ${toFa(COURSES.length)} دسته‌بندی</span>
                        <span style="color:var(--st-good);">حجم: ${toFa(sizeEst)} KB</span>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);line-height:1.6;">تمام متن‌ها، دسته‌بندی‌ها و تنظیمات شما در یک فایل قابل انتقال ذخیره می‌شوند.</div>
                    <div class="btn-row-2">
                        <button type="button" class="btn btn-primary" id="stExportBtn">دانلود بکاپ</button>
                        <button type="button" class="btn" id="stImportBtn">بازیابی فایل</button>
                    </div>
                </div>
            </div></section>`;
        $('stExportBtn').onclick = () => {
            haptic();
            const payload = { app: 'Vijar', version: 1, exportedAt: new Date().toISOString(), courses: COURSES, notes: NOTES, prefs };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `vijar-backup-${new Date().toISOString().slice(0, 10)}.vijar`;
            a.click();
            prefs.backupDaysAgo = 0; savePrefs();
            showToast('فایل بکاپ دانلود شد');
        };
        $('stImportBtn').onclick = () => ensureRestoreInput().click();
        return;
    }

    if (activeSub === 'vina') {
        host.innerHTML = `
            <div class="st-group-lbl">سهمیه و لحن دستیار وینا</div>
            <section class="st-group">
                <div class="st-row col">
                    <div class="st-title">لحن پیش‌فرض پاسخ‌ها</div>
                    <div class="st-seg">
                        <button type="button" class="st-seg-btn ${prefs.vinaTone === 'exam' ? 'active' : ''}" data-st-vt="exam">خلاصه و شب‌امتحانی</button>
                        <button type="button" class="st-seg-btn ${prefs.vinaTone === 'detailed' ? 'active' : ''}" data-st-vt="detailed">توضیحی با مثال</button>
                    </div>
                </div>
                <div class="st-row clickable" id="stSubMajor"><div class="st-txt"><div class="st-title">رشته تحصیلی</div><div class="st-sub">${esc(prefs.major || 'ثبت نشده')}</div></div>${ICO.chev}</div>
                <div class="st-row"><div class="st-txt"><div class="st-title">ارسال ناشناس رشته</div><div class="st-sub">هیچ جزوه یا عکسی ارسال نمی‌شود</div></div><button type="button" class="st-sw ${prefs.anonMajorShare ? 'on' : ''}" id="stSwAnon"></button></div>
            </section>`;
        host.querySelectorAll('[data-st-vt]').forEach(b => b.onclick = () => { haptic(); prefs.vinaTone = b.dataset.stVt; savePrefs(); renderSub(); showToast('لحن وینا ذخیره شد'); });
        $('stSubMajor').onclick = openMajorSheet;
        $('stSwAnon').onclick = () => { haptic(); prefs.anonMajorShare = !prefs.anonMajorShare; savePrefs(); renderSub(); };
        return;
    }

    if (activeSub === 'about') {
        host.innerHTML = `
            <div class="st-about-card">
                <div class="st-footer-logo">ویژار</div>
                <div style="font-size:11px;color:var(--text-muted);font-weight:700;">نسخه ۱.۰.۰ • آفلاین-اول</div>
                <div style="font-size:11.5px;line-height:1.8;max-width:270px;">دستیار آفلاین مطالعه، تمیزسازی جزوه دست‌نویس و سبک‌سازی حجم شب امتحان.</div>
            </div>
            <div class="st-group-lbl">پشتیبانی</div>
            <section class="st-group">
                <div class="st-row clickable" id="stFeedbackBtn"><div class="st-lead"><span class="st-ico teal">${ICO.msg}</span><div class="st-txt"><div class="st-title">گزارش مشکل یا پیشنهاد</div><div class="st-sub">ارسال بازخورد به تیم ویژار</div></div></div>${ICO.chev}</div>
            </section>
            <div class="st-group-lbl" style="color:var(--st-danger);">منطقه خطر</div>
            <section class="st-group">
                <div class="st-row clickable" id="stWipeBtn"><div class="st-lead"><span class="st-ico rose">${ICO.trash}</span><div class="st-txt"><div class="st-title" style="color:var(--st-danger);">پاک‌سازی همه داده‌ها</div><div class="st-sub">نیازمند تایید دومرحله‌ای</div></div></div>${ICO.chev}</div>
            </section>`;
        $('stFeedbackBtn').onclick = () => {
            openSheet(`
                <h3 style="margin:0;font-size:15px;">گزارش مشکل یا پیشنهاد</h3>
                <textarea class="field" id="stFbTxt" rows="3" placeholder="ایده یا مشکل را بنویسید..."></textarea>
                <button type="button" class="btn btn-primary" id="stFbSend">ثبت پیام</button>`);
            $('stFbSend').onclick = () => { if (!$('stFbTxt').value.trim()) return; closeSheet(); showToast('پیام شما ثبت شد'); };
        };
        $('stWipeBtn').onclick = () => {
            openSheet(`
                <h3 style="margin:0;font-size:15px;color:var(--rose);">پاک‌سازی کامل داده‌ها</h3>
                <p style="margin:0;font-size:12px;color:var(--text-muted);line-height:1.8;">تمام جزوه‌ها و دسته‌بندی‌های غیرپیش‌فرض پاک می‌شوند.</p>
                <label style="display:flex;align-items:center;gap:8px;font-size:12px;"><input type="checkbox" id="stWipeChk"> مطمئن هستم</label>
                <button type="button" class="btn-danger-solid" id="stWipeExec" disabled>پاک کردن همه‌چیز</button>`);
            $('stWipeChk').onchange = e => { $('stWipeExec').disabled = !e.target.checked; };
            $('stWipeExec').onclick = () => {
                NOTES.splice(0, NOTES.length);
                COURSES.splice(1, COURSES.length - 1);
                localStorage.removeItem(STORE_KEY);
                prefs = defaultPrefs();
                closeSheet(); renderCourses(); renderNotes(); renderShell();
                showToast('داده‌ها پاک‌سازی شدند');
            };
        };
    }
}

function openEditProfileSheet() {
    let picked = prefs.avatarIdx;
    openSheet(`
        <h3 style="margin:0;font-size:15px;">ویرایش پروفایل آفلاین</h3>
        <div class="st-color-dots">${AVATAR_COLORS.map((g, i) => `<button type="button" class="st-cdot ${i === picked ? 'active' : ''}" data-av="${i}" style="background:${g}"></button>`).join('')}</div>
        <input type="text" class="field" id="stNameInp" value="${esc(prefs.name)}" placeholder="نام کوتاه">
        <button type="button" class="btn btn-primary" id="stSaveProf">ذخیره</button>`);
    $('sheetPanel').querySelectorAll('[data-av]').forEach(b => b.onclick = () => {
        picked = Number(b.dataset.av);
        $('sheetPanel').querySelectorAll('[data-av]').forEach(x => x.classList.toggle('active', x === b));
    });
    $('stSaveProf').onclick = () => { prefs.name = $('stNameInp').value.trim() || 'دانشجو'; prefs.avatarIdx = picked; savePrefs(); closeSheet(); renderRoot(); showToast('پروفایل به‌روز شد'); };
}

function openMajorSheet() {
    const majors = ['زبان و ادبیات عربی', 'علوم انسانی', 'فنی و مهندسی', 'پزشکی و پیراپزشکی', 'حقوق و اقتصاد', 'علوم پایه', 'سایر'];
    let picked = prefs.major;
    openSheet(`
        <h3 style="margin:0;font-size:15px;">انتخاب رشته تحصیلی</h3>
        <div class="st-major-grid">${majors.map(m => `<button type="button" class="st-mpill ${picked === m ? 'selected' : ''}" data-mj="${esc(m)}">${esc(m)}</button>`).join('')}</div>
        <button type="button" class="btn btn-primary" id="stSaveMajor">ثبت</button>`);
    $('sheetPanel').querySelectorAll('[data-mj]').forEach(b => b.onclick = () => {
        picked = b.dataset.mj;
        $('sheetPanel').querySelectorAll('[data-mj]').forEach(x => x.classList.toggle('selected', x === b));
    });
    $('stSaveMajor').onclick = () => { prefs.major = picked; savePrefs(); closeSheet(); renderRoot(); if (activeSub) renderSub(); showToast('رشته ثبت شد'); };
}

function openPlusSheet() {
    let plan = 'exam';
    const draw = () => {
        openSheet(`
            <h3 style="margin:0;font-size:16px;color:var(--amber);">ویژار پلاس</h3>
            <div class="st-plan-grid">
                <button type="button" class="st-plan-card ${plan === 'exam' ? 'active' : ''}" data-pl="exam"><strong style="font-size:13px;">بسته شب امتحان</strong><span style="font-size:11px;color:var(--text-muted);">۳۰ روزه</span></button>
                <button type="button" class="st-plan-card ${plan === 'term' ? 'active' : ''}" data-pl="term"><strong style="font-size:13px;">بسته یک ترم</strong><span style="font-size:11px;color:var(--text-muted);">۴ ماهه</span></button>
            </div>
            <button type="button" class="btn btn-primary" id="stTogglePlus">${state.isPlus ? 'بازگشت به حالت رایگان' : 'فعال‌سازی تستی پلاس'}</button>`);
        $('sheetPanel').querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { plan = b.dataset.pl; draw(); });
        $('stTogglePlus').onclick = () => { state.isPlus = !state.isPlus; syncSimUI(); closeSheet(); renderRoot(); updateHeader(); showToast(state.isPlus ? 'ویژار پلاس فعال شد' : 'حالت رایگان فعال شد'); };
    };
    draw();
}

function openRestoreChoiceSheet(fileName, parsed) {
    openSheet(`
        <h3 style="margin:0;font-size:15px;">بازیابی ${esc(fileName)}</h3>
        <button type="button" class="btn btn-primary" id="stMergeBtn">افزودن به جزوه‌های فعلی</button>
        <button type="button" class="btn" id="stReplaceBtn">جایگزینی کامل</button>`);
    $('stMergeBtn').onclick = () => {
        if (Array.isArray(parsed.courses)) parsed.courses.forEach(c => { if (!COURSES.some(x => x.id === c.id)) COURSES.push(c); });
        if (Array.isArray(parsed.notes)) parsed.notes.forEach(n => { if (!NOTES.some(x => x.id === n.id)) NOTES.unshift(n); });
        closeSheet(); renderCourses(); renderNotes(); renderSub(); showToast('فایل بکاپ ادغام شد');
    };
    $('stReplaceBtn').onclick = () => {
        if (Array.isArray(parsed.courses) && parsed.courses.length) { COURSES.splice(0, COURSES.length, ...parsed.courses); }
        if (Array.isArray(parsed.notes)) { NOTES.splice(0, NOTES.length, ...parsed.notes); }
        closeSheet(); renderCourses(); renderNotes(); renderSub(); showToast('بازیابی کامل انجام شد');
    };
}
