/* تب مستقل محک: نبض سبک‌شدن جزوه‌ها، صف AI، درس‌ها و جلسه مرور هوشمند */
import { $, toFa, esc, showToast } from './utils.js';
import { COURSES, NOTES } from './state.js';
import { listMahakQueue } from './storage.js';

function calcExamDays(course) {
    const raw = course?.schedule?.examDate;
    if (!raw) return null;
    const parsed = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return null;
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const diff = Math.round((parsed.getTime() - todayStart) / 86400000);
    return diff >= 0 ? diff : null;
}

function syncMahakFromAppState() {
    const realCourses = COURSES.filter(c => !c.locked);
    mData.courses = realCourses.map(c => {
        const color = (!c.noColor && c.color) ? c.color : '#38bdf8';
        return {
            id: c.id,
            name: c.name,
            examDays: calcExamDays(c),
            color,
            soft: `${color}28`,
            icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`
        };
    });
    mData.notes = NOTES.map(n => ({
        id: n.id,
        courseId: n.courseId,
        title: n.title,
        kind: n.kind || (n.type === 'handwritten' ? 'دست‌نویس' : n.type === 'pdf' ? 'PDF' : 'متنی')
    }));
}

function buildMahakData() {
    return {
        courses: [
            {
                id: 'c1', name: 'صرف و نحو', examDays: 11, color: '#38bdf8', soft: 'rgba(56,189,248,0.16)',
                icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`
            },
            {
                id: 'c2', name: 'بلاغت و معانی', examDays: 18, color: '#a78bfa', soft: 'rgba(167,139,250,0.16)',
                icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/></svg>`
            },
            {
                id: 'c3', name: 'ترجمه متون', examDays: null, color: '#34d399', soft: 'rgba(52,211,153,0.16)',
                icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>`
            }
        ],
        notes: [
            { id: 'n1', courseId: 'c1', title: 'قواعد اعلال و ابدال (جلسه ۳)', kind: 'دست‌نویس' },
            { id: 'n2', courseId: 'c1', title: 'مبحث معرب و مبنی (جلسه ۵)', kind: 'متنی' },
            { id: 'n3', courseId: 'c2', title: 'تفاوت خبر و انشا در معانی', kind: 'متنی' },
            { id: 'n4', courseId: 'c3', title: 'دسته‌بندی فرهنگی نیومارک', kind: 'دست‌نویس' }
        ],
        cards: [
            {
                id: 'k1', courseId: 'c1', noteId: 'n1', kind: 'text',
                question: 'در چه شرایطی واو یا یاء پس از فتحه به الف تبدیل می‌شود و یک مثال بزن.',
                sourceText: 'هرگاه واو یا یاء متحرک باشد و حرف پیش از آن فتحه داشته باشد، به الف تبدیل می‌شود تا تلفظ آسان‌تر گردد. ',
                sourceHighlight: 'مثال: قَوَلَ ← قالَ و بَیَعَ ← باعَ (اعلال به قلب).',
                hint: 'به شرط «متحرک بودن حرف عله» و «فتحه ماقبل» دقت کن.',
                status: 'forgot'
            },
            {
                id: 'k2', courseId: 'c1', noteId: 'n1', kind: 'image', svgId: 'elal_table',
                question: 'فرق بین اعلال به قلب و اعلال به اسکان را از روی جدول دست‌نویس توضیح بده.',
                sourceText: 'جدول مقایسه‌ای اعلال به قلب (تغییر خود حرف عله) و اعلال به اسکان (حذف یا نقل حرکت حرف عله).',
                sourceHighlight: 'مثال‌ها: قالَ / یَقُولُ',
                hint: 'در اسکان خود حرف عله باقی می‌ماند و فقط حرکتش جابه‌جا یا حذف می‌شود.',
                status: 'unsure'
            },
            {
                id: 'k3', courseId: 'c1', noteId: 'n1', kind: 'text',
                question: 'چرا در کلمه «عَوَرَ» اعلال به قلب رخ نمی‌دهد؟',
                sourceText: 'در افعالی که بر عیب ظاهری یا رنگ دلالت دارند و صفت مشبهه از آن ساخته می‌شود، ',
                sourceHighlight: 'اعلال به قلب صورت نمی‌گیرد تا معنا با دیگر افعال خلط نشود (مثل عَوَرَ و سَوِدَ).',
                hint: 'استثنای معانی رنگ و عیب.',
                status: 'mastered'
            },
            {
                id: 'k4', courseId: 'c1', noteId: 'n2', kind: 'text',
                question: 'سه ویژگی اصلی اسم مبنی را نام ببر و بگو اعراب آن چگونه بررسی می‌شود؟',
                sourceText: 'اسم مبنی حرکت آخرش با تغییر نقش در جمله عوض نمی‌شود، شبیه حروف است و ',
                sourceHighlight: 'اعراب آن همیشه به‌صورت «محلی» (فی محل رفع/نصب/جر) بررسی می‌شود.',
                hint: 'به ثابت بودن آخر و نوع اعراب محلی فکر کن.',
                status: 'new'
            },
            {
                id: 'k5', courseId: 'c2', noteId: 'n3', kind: 'text',
                question: 'ملاک اصلی برای تشخیص جمله خبری از انشایی چیست و چه زمانی انشای غیرطلبی به کار می‌رود؟',
                sourceText: 'ملاک اصلی «امکان نسبت دادن صدق و کذب» به خودِ کلام است؛ جمله خبری احتمال صدق و کذب دارد. ',
                sourceHighlight: 'انشای غیرطلبی برای مدح، ذم، تعجب، سوگند و امید به کار می‌رود.',
                hint: 'تست صدق و کذب را روی خود جمله بزن.',
                status: 'forgot'
            },
            {
                id: 'k6', courseId: 'c2', noteId: 'n3', kind: 'text',
                question: 'چرا جمله امری از نظر بلاغت در دسته انشای طلبی قرار می‌گیرد؟',
                sourceText: 'چون در جمله امری، گوینده وقوع کاری را از مخاطب می‌طلبد که پیش از گفتن سخن محقق نشده است. ',
                sourceHighlight: 'پنج رکن انشای طلبی: امر، نهی، استفهام، تمنّی و ندا.',
                hint: 'مطلوب در لحظه بیان کلام هنوز اتفاق نیفتاده.',
                status: 'mastered'
            },
            {
                id: 'k7', courseId: 'c3', noteId: 'n4', kind: 'image', svgId: 'newmark_map',
                question: 'تفاوت ترجمه معنایی و ارتباطی نیومارک در برخورد با اصطلاحات فرهنگی چیست؟',
                sourceText: 'ترجمه معنایی وفادار به متن و ساختار نویسنده است؛ ',
                sourceHighlight: 'ترجمه ارتباطی اثرِ هم‌ارز را روی خواننده مقصد اولویت می‌دهد.',
                hint: 'کدام‌یک خواننده‌محور است و کدام‌یک نویسنده‌محور؟',
                status: 'new'
            }
        ],
        aiQueue: [
            {
                id: 'q1', courseId: 'c1', noteId: 'n2',
                rawText: 'اسماء اشاره (به‌جز تثنیه) و موصولات خاص (به‌جز تثنیه) همگی جزو مبنیات اصلی در نحو عربی به شمار می‌روند.',
                generatedQuestion: 'چرا تثنیه‌ی اسماء اشاره و موصولات از قاعده مبنی بودن مستثنا شده‌اند؟',
                generatedHighlight: 'تثنیه به دلیل اعراب‌پذیری با الف و یاء، معرب محسوب می‌شود.',
                hint: 'به شکل اعراب تثنیه (انِ / ینِ) دقت کن.'
            },
            {
                id: 'q2', courseId: 'c3', noteId: 'n4',
                rawText: 'نیومارک برای انتقال عناصر فرهنگی در «الفرج بعد الشدة» روش‌هایی مثل معادل فرهنگی، ترجمه توضیحی و وام‌واژه را پیشنهاد می‌دهد.',
                generatedQuestion: 'وقتی اصطلاح فرهنگی عربی معادل دقیقی در فارسی ندارد، نیومارک کدام دو راهکار را پیشنهاد می‌دهد؟',
                generatedHighlight: 'ترجمه توضیحی و وام‌واژه (همراه با توضیح کوتاه در متن یا پاورقی).',
                hint: 'راهکارهایی که مفهوم را برای خواننده فارسی روشن می‌کنند.'
            }
        ]
    };
}

let mData = buildMahakData();
const mState = {
    filter: 'all',
    selectedCourseId: null,
    generatingAI: false,
    inkViewMode: 'ink',
    sessionQueue: [],
    sessionIdx: 0,
    sessionRevealed: false,
    sessionHintOpen: false,
    sessionUserAnswer: '',
    sessionStats: { know: 0, unsure: 0, forgot: 0, newlyMastered: 0 }
};

const isMastered = card => card.status === 'mastered';
const getDue = () => mData.cards.filter(c => !isMastered(c));
const getFilteredDue = () => {
    const due = getDue();
    if (mState.filter === 'forgot') return due.filter(c => c.status === 'forgot');
    if (mState.filter === 'image') return due.filter(c => c.kind === 'image');
    return due;
};

function syncBadge() {
    const badge = $('mahakBadge');
    if (!badge) return;
    const dueCnt = getDue().length;
    badge.textContent = toFa(dueCnt);
    badge.style.display = dueCnt > 0 ? 'flex' : 'none';
}

function ringSVG(pct, color) {
    const r = 18, c = 2 * Math.PI * r;
    const off = c - (c * Math.max(0, Math.min(100, pct)) / 100);
    return `
        <div class="ring-box">
            <svg width="46" height="46" viewBox="0 0 46 46">
                <circle cx="23" cy="23" r="${r}" fill="none" stroke="rgba(148,163,184,0.2)" stroke-width="3.6"/>
                <circle cx="23" cy="23" r="${r}" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round"
                    stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 23 23)"/>
            </svg>
            <span>${toFa(pct)}٪</span>
        </div>`;
}

function handwrittenSVG(svgId, mode) {
    const bg = mode === 'orig' ? '#efe2c4' : mode === 'clean' ? '#fbfcfe' : 'var(--m-ink-bg)';
    const line = mode === 'orig' ? 'rgba(95,75,45,0.22)' : mode === 'clean' ? 'rgba(100,116,139,0.2)' : 'var(--m-ink-line)';
    const fg = mode === 'orig' ? '#2c2217' : mode === 'clean' ? '#0f172a' : 'var(--m-ink-fg)';
    const blue = mode === 'orig' ? '#1e3a8a' : mode === 'clean' ? '#0369a1' : 'var(--m-ink-blue)';
    const accent = mode === 'orig' ? '#b45309' : mode === 'clean' ? '#d97706' : 'var(--m-ink-accent)';
    const shadow = mode === 'orig'
        ? `<defs><radialGradient id="mSh" cx="0.14" cy="0.88" r="0.65"><stop offset="0%" stop-color="rgba(50,35,18,0.3)"/><stop offset="100%" stop-color="rgba(50,35,18,0)"/></radialGradient></defs><rect width="340" height="164" fill="url(#mSh)"/>`
        : '';

    if (svgId === 'newmark_map') {
        return `
            <svg viewBox="0 0 340 164" width="100%" style="display:block;">
                <rect width="340" height="164" fill="${bg}"/>
                <line x1="12" y1="32" x2="328" y2="32" stroke="${line}" stroke-width="1"/>
                <line x1="12" y1="74" x2="328" y2="74" stroke="${line}" stroke-width="1"/>
                <line x1="12" y1="116" x2="328" y2="116" stroke="${line}" stroke-width="1"/>
                <text x="322" y="24" text-anchor="end" font-size="12" font-weight="800" fill="${blue}">نمودار دست‌نویس: رویکرد نیومارک</text>
                <rect x="182" y="46" width="142" height="58" rx="10" fill="none" stroke="${blue}" stroke-width="1.6"/>
                <text x="253" y="68" text-anchor="middle" font-size="11.5" font-weight="800" fill="${blue}">ترجمه معنایی</text>
                <text x="253" y="88" text-anchor="middle" font-size="10.5" fill="${fg}">وفادار به متن نویسنده</text>
                <rect x="16" y="46" width="142" height="58" rx="10" fill="none" stroke="${accent}" stroke-width="1.6"/>
                <text x="87" y="68" text-anchor="middle" font-size="11.5" font-weight="800" fill="${accent}">ترجمه ارتباطی</text>
                <text x="87" y="88" text-anchor="middle" font-size="10.5" fill="${fg}">اثر هم‌ارز روی خواننده</text>
                <path d="M180 75 L160 75" stroke="${fg}" stroke-width="1.5" stroke-dasharray="3 2"/>
                <text x="322" y="140" text-anchor="end" font-size="10.5" font-weight="700" fill="${fg}">فرهنگ‌واژه‌ها: توضیح کوتاه یا وام‌واژه</text>
                ${shadow}
            </svg>`;
    }
    return `
        <svg viewBox="0 0 340 164" width="100%" style="display:block;">
            <rect width="340" height="164" fill="${bg}"/>
            <line x1="12" y1="32" x2="328" y2="32" stroke="${line}" stroke-width="1"/>
            <line x1="12" y1="68" x2="328" y2="68" stroke="${line}" stroke-width="1"/>
            <line x1="12" y1="104" x2="328" y2="104" stroke="${line}" stroke-width="1"/>
            <line x1="12" y1="140" x2="328" y2="140" stroke="${line}" stroke-width="1"/>
            <text x="322" y="24" text-anchor="end" font-size="12" font-weight="800" fill="${blue}">جدول مقایسه: اعلال به قلب و اسکان</text>
            <rect x="16" y="42" width="308" height="84" rx="8" fill="none" stroke="${blue}" stroke-width="1.5"/>
            <line x1="170" y1="42" x2="170" y2="126" stroke="${blue}" stroke-width="1.2"/>
            <line x1="16" y1="70" x2="324" y2="70" stroke="${blue}" stroke-width="1.2"/>
            <text x="247" y="61" text-anchor="middle" font-size="11.5" font-weight="800" fill="${blue}">اعلال به قلب</text>
            <text x="93" y="61" text-anchor="middle" font-size="11.5" font-weight="800" fill="${accent}">اعلال به اسکان</text>
            <text x="247" y="92" text-anchor="middle" font-size="10.5" fill="${fg}">تبدیل خودِ حرف عله</text>
            <text x="93" y="92" text-anchor="middle" font-size="10.5" fill="${fg}">نقل یا حذف حرکت</text>
            <text x="247" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="${blue}">قَوَلَ ← قالَ</text>
            <text x="93" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="${accent}">یَقْوُلُ ← یَقُولُ</text>
            <text x="322" y="150" text-anchor="end" font-size="9.5" fill="${fg}" opacity="0.78">نکته استاد: حرکت ماقبل را همیشه چک کن</text>
            ${shadow}
        </svg>`;
}

function runBatchAIGeneration() {
    if (mState.generatingAI || !mData.aiQueue.length) return;
    mState.generatingAI = true;
    renderMahak();
    setTimeout(() => {
        const count = mData.aiQueue.length;
        mData.aiQueue.forEach((q, idx) => {
            mData.cards.unshift({
                id: 'ai_' + Date.now() + '_' + idx,
                courseId: q.courseId,
                noteId: q.noteId,
                kind: 'text',
                question: q.generatedQuestion || `مفهوم اصلی این نکته را با زبان خودت توضیح بده: «${q.rawText.slice(0, 42)}...»`,
                sourceText: q.rawText + ' ',
                sourceHighlight: q.generatedHighlight || 'نکته کلیدی هایلایت‌شده در جزوه خودت.',
                hint: q.hint || 'از روی اصل پاراگراف مرور کن.',
                status: 'new'
            });
        });
        mData.aiQueue = [];
        mState.generatingAI = false;
        renderMahak();
        showToast(`${toFa(count)} سؤال مفهومی ساخته و آفلاین ذخیره شد!`);
    }, 950);
}

function renderCourseDetail(root) {
    const c = mData.courses.find(x => x.id === mState.selectedCourseId);
    if (!c) { mState.selectedCourseId = null; renderMahak(); return; }
    const notes = mData.notes.filter(n => n.courseId === c.id);
    const cc = mData.cards.filter(k => k.courseId === c.id);
    const cDone = cc.filter(isMastered).length;

    root.classList.remove('m-root-enter', 'm-course-enter');
    void root.offsetWidth;
    root.classList.add('m-course-enter');
    root.innerHTML = `
        <div class="m-back-row">
            <button type="button" class="icon-btn" style="width:34px;height:34px;" id="mBackCourseBtn" aria-label="برگشت">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
            <strong style="font-size:15px;">${esc(c.name)}</strong>
            ${c.examDays ? `<span class="m-tag-chip accent" style="margin-right:auto;">${toFa(c.examDays)} روز مانده</span>` : ''}
        </div>
        <div class="hero-mahak" style="padding:13px 14px;margin-bottom:12px;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:13px;font-weight:800;">خلاصه سبک شدن درس</span>
                <span class="m-tag-chip good">${toFa(cDone)} از ${toFa(cc.length)} تصفیه شد</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);">
                ${toFa(cc.length - cDone)} نکته باقی‌مانده در ${toFa(notes.length)} جزوه
            </div>
        </div>
        ${notes.map(n => {
            const cards = mData.cards.filter(k => k.noteId === n.id);
            const done = cards.filter(isMastered).length;
            const left = cards.length - done;
            return `
                <div class="note-detail-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                        <div>
                            <h3 class="nd-title">${esc(n.title)}</h3>
                            <div class="nd-stats">
                                <span>کل: ${toFa(cards.length)}</span><span>•</span>
                                <span style="color:var(--m-good);font-weight:700;">تصفیه: ${toFa(done)}</span><span>•</span>
                                <span style="color:${left ? 'var(--m-warn)' : 'var(--text-muted)'};font-weight:700;">مانده: ${toFa(left)}</span>
                            </div>
                        </div>
                        <span class="m-tag-chip">${esc(n.kind)}</span>
                    </div>
                    <button type="button" class="m-soft-btn accent" data-mrun="${n.id}" ${left === 0 ? 'disabled' : ''}>محکِ این جزوه</button>
                </div>`;
        }).join('')}`;

    $('mBackCourseBtn').onclick = () => {
        mState.selectedCourseId = null;
        renderMahak();
        const r = $('mahakRoot');
        if (r) {
            r.classList.remove('m-course-enter', 'm-root-enter');
            void r.offsetWidth;
            r.classList.add('m-root-enter');
        }
    };
    root.querySelectorAll('[data-mrun]').forEach(b => b.onclick = () => {
        const due = mData.cards.filter(k => k.noteId === b.dataset.mrun && !isMastered(k));
        startSession(due);
    });
}

function startSession(cards) {
    if (!cards.length) { showToast('نکته مونده‌ای نیست!'); return; }
    mState.sessionQueue = cards.map(c => c.id);
    mState.sessionIdx = 0;
    mState.sessionRevealed = false;
    mState.sessionHintOpen = false;
    mState.sessionUserAnswer = '';
    mState.sessionStats = { know: 0, unsure: 0, forgot: 0, newlyMastered: 0 };
    const sessionEl = $('screenMahakSession');
    const mahakEl = $('screenMahak');
    $('mainHeader').classList.add('hidden');
    $('bottomNav').classList.add('hidden');
    sessionEl.classList.remove('hidden', 'mahak-open');
    renderSession();
    void sessionEl.offsetHeight;
    mahakEl.classList.add('reader-under');
    sessionEl.classList.add('mahak-open');
}

function closeSession() {
    const sessionEl = $('screenMahakSession');
    const mahakEl = $('screenMahak');
    sessionEl.classList.remove('mahak-open');
    mahakEl.classList.remove('reader-under');
    $('mainHeader').classList.remove('hidden');
    $('bottomNav').classList.remove('hidden');
    renderMahak();
    setTimeout(() => {
        if (!sessionEl.classList.contains('mahak-open')) sessionEl.classList.add('hidden');
    }, 380);
}

function rateCard(choice) {
    const cid = mState.sessionQueue[mState.sessionIdx];
    const card = mData.cards.find(c => c.id === cid);
    if (choice === 'forgot') {
        card.status = 'forgot';
        mState.sessionStats.forgot++;
        mState.sessionQueue.splice(Math.min(mState.sessionQueue.length, mState.sessionIdx + 3), 0, cid);
        showToast('۲ کارت جلوتر دوباره می‌آید');
    } else if (choice === 'unsure') {
        card.status = 'unsure';
        mState.sessionStats.unsure++;
        showToast('برای مرور فردا ثبت شد');
    } else {
        if (!isMastered(card)) mState.sessionStats.newlyMastered++;
        card.status = 'mastered';
        mState.sessionStats.know++;
        showToast('✓ تصفیه شد!');
    }
    mState.sessionIdx++;
    mState.sessionRevealed = false;
    mState.sessionHintOpen = false;
    mState.sessionUserAnswer = '';
    syncBadge();
    renderSession();
}

function renderSession() {
    const el = $('screenMahakSession');
    if (mState.sessionIdx >= mState.sessionQueue.length) {
        const st = mState.sessionStats;
        el.innerHTML = `
            <div class="done-card">
                <div style="width:52px;height:52px;margin:0 auto;border-radius:50%;background:var(--m-good-soft);border:1px solid var(--m-good-border);color:var(--m-good);display:grid;place-items:center;font-size:22px;font-weight:900;">✓</div>
                <h2 style="margin:0;font-size:17px;">دمت گرم، جزوه‌ت سبک‌تر شد!</h2>
                <p style="margin:0;font-size:12px;color:var(--text-muted);line-height:1.8;">
                    ${st.newlyMastered ? `${toFa(st.newlyMastered)} نکته تصفیه شد تا شب امتحان وقتت هدر نره.` : 'نکات فراموش‌شده برای تکرار دوباره ثبت شدند.'}
                </p>
                <div class="done-grid">
                    <div class="done-stat"><strong style="color:var(--m-good)">${toFa(st.know)}</strong><span>عالی</span></div>
                    <div class="done-stat"><strong style="color:var(--m-unsure)">${toFa(st.unsure)}</strong><span>شک</span></div>
                    <div class="done-stat"><strong style="color:var(--m-warn)">${toFa(st.forgot)}</strong><span>تکرار</span></div>
                </div>
                <button type="button" class="m-primary-btn" id="mDoneBackBtn">برگشت به محک</button>
            </div>`;
        $('mDoneBackBtn').onclick = closeSession;
        return;
    }

    const cid = mState.sessionQueue[mState.sessionIdx];
    const card = mData.cards.find(c => c.id === cid);
    const course = mData.courses.find(c => c.id === card.courseId);
    const note = mData.notes.find(n => n.id === card.noteId);
    const progPct = Math.round((mState.sessionIdx / Math.max(1, mState.sessionQueue.length)) * 100);

    let compareHtml = '';
    if (mState.sessionRevealed) {
        const userAnsBox = mState.sessionUserAnswer.trim() ? `
            <div class="cmp-box">
                <div class="cmp-head"><span>پاسخ تو</span></div>
                <div class="cmp-user-text">${esc(mState.sessionUserAnswer)}</div>
            </div>` : '';
        const sourceBody = card.kind === 'image' ? `
            <div class="ink-switcher">
                <button type="button" class="ink-btn ${mState.inkViewMode === 'ink' ? 'active' : ''}" data-im="ink">جوهر شفاف</button>
                <button type="button" class="ink-btn ${mState.inkViewMode === 'clean' ? 'active' : ''}" data-im="clean">اسکن تمیز</button>
                <button type="button" class="ink-btn ${mState.inkViewMode === 'orig' ? 'active' : ''}" data-im="orig">عکس اصلی</button>
            </div>
            <div class="hw-svg-box">${handwrittenSVG(card.svgId, mState.inkViewMode)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:7px;">${esc(card.sourceText)}</div>
        ` : `<div class="cmp-source-text">${esc(card.sourceText)}<span class="key-hl">${esc(card.sourceHighlight)}</span></div>`;

        compareHtml = `
            <div class="compare-wrap">
                ${userAnsBox}
                <div class="cmp-box source">
                    <div class="cmp-head">
                        <span>اصل جزوه (برای مطابقت)</span>
                        <span class="no-ai-badge">بدون AI</span>
                    </div>
                    ${sourceBody}
                </div>
            </div>`;
    }

    el.innerHTML = `
        <div class="sess-head">
            <button type="button" class="icon-btn" style="width:35px;height:35px;" id="mCloseSessBtn" aria-label="بستن">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
            <div class="sess-meta">
                <div class="sess-count">${toFa(mState.sessionIdx + 1)} از ${toFa(mState.sessionQueue.length)}</div>
                <div class="sess-sub">${esc(course.name)} • ${esc(note.title)}</div>
            </div>
            <div style="width:35px;"></div>
        </div>
        <div class="sess-prog"><div style="width:${progPct}%"></div></div>
        <div class="swipe-wrap">
            <span class="swipe-badge know" id="mSwKnow">عالی، تصفیه شد</span>
            <span class="swipe-badge forgot" id="mSwForgot">یادم رفت</span>
            <div class="m-recall-card ${mState.sessionRevealed ? 'draggable' : ''}" id="mRecallCard">
                <div class="rc-top">
                    <span class="m-tag-chip accent">سؤال مفهومی AI • آفلاین</span>
                </div>
                <div class="ai-question-text">${esc(card.question)}</div>
                ${!mState.sessionRevealed ? `
                    ${card.hint ? `
                        <button type="button" class="hint-pill" id="mHintBtn">${mState.sessionHintOpen ? 'بستن سرنخ' : 'یه سرنخ از یادداشت خودم'}</button>
                        ${mState.sessionHintOpen ? `<div class="hint-box">${esc(card.hint)}</div>` : ''}
                    ` : ''}
                    <textarea class="user-answer-input" id="mUserAns" placeholder="پاسخت را کوتاه بنویس (اختیاری)">${esc(mState.sessionUserAnswer)}</textarea>
                    <button type="button" class="m-primary-btn" id="mRevealBtn">دیدن اصل جزوه و مقایسه</button>
                ` : compareHtml}
            </div>
        </div>
        ${mState.sessionRevealed ? `
            <div class="rate-row">
                <button type="button" class="rate-btn forgot" data-rate="forgot">یادم رفت<small>۲ کارت بعد</small></button>
                <button type="button" class="rate-btn unsure" data-rate="unsure">شک داشتم<small>فردا</small></button>
                <button type="button" class="rate-btn know" data-rate="know">عالی، بلدم<small>تصفیه فوری ✓</small></button>
            </div>
            <div class="swipe-tip">می‌تونی کارت رو به راست (بلدم) یا چپ (یادم رفت) سوایپ کنی</div>
        ` : ''}`;

    $('mCloseSessBtn').onclick = closeSession;
    if (!mState.sessionRevealed) {
        if ($('mHintBtn')) $('mHintBtn').onclick = () => { mState.sessionHintOpen = !mState.sessionHintOpen; renderSession(); };
        $('mUserAns').oninput = e => { mState.sessionUserAnswer = e.target.value; };
        $('mRevealBtn').onclick = () => { mState.sessionRevealed = true; renderSession(); };
    } else {
        el.querySelectorAll('[data-im]').forEach(b => b.onclick = () => { mState.inkViewMode = b.dataset.im; renderSession(); });
        el.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => rateCard(b.dataset.rate));

        const rc = $('mRecallCard');
        let startX = 0, dx = 0, dragging = false;
        rc.addEventListener('pointerdown', e => {
            if (e.target.closest('button')) return;
            dragging = true; startX = e.clientX; dx = 0;
            rc.style.transition = 'none';
            rc.setPointerCapture(e.pointerId);
        });
        rc.addEventListener('pointermove', e => {
            if (!dragging) return;
            dx = e.clientX - startX;
            rc.style.transform = `translateX(${dx}px) rotate(${dx * 0.024}deg)`;
            $('mSwKnow').style.opacity = dx > 18 ? Math.min(1, dx / 85) : 0;
            $('mSwForgot').style.opacity = dx < -18 ? Math.min(1, -dx / 85) : 0;
        });
        rc.addEventListener('pointerup', () => {
            if (!dragging) return;
            dragging = false; rc.style.transition = '';
            $('mSwKnow').style.opacity = 0; $('mSwForgot').style.opacity = 0;
            if (dx > 85) { rateCard('know'); return; }
            if (dx < -85) { rateCard('forgot'); return; }
            rc.style.transform = '';
        });
    }
}

export function renderMahak() {
    syncMahakFromAppState();
    listMahakQueue().then(items => {
        if (!Array.isArray(items)) return;
        items.forEach(it => {
            if (!it?.id || mData.aiQueue.some(q => q.id === it.id)) return;
            const n = NOTES.find(x => x.id === it.noteId);
            mData.aiQueue.unshift({
                id: it.id,
                courseId: n?.courseId || 'all',
                noteId: it.noteId || 'all',
                rawText: it.text || 'برش تصویری از جزوه',
                generatedQuestion: null,
                generatedHighlight: null,
                hint: null
            });
        });
    }).catch(() => {});
    syncBadge();
    const root = $('mahakRoot');
    if (!root) return;

    if (mState.selectedCourseId) {
        renderCourseDetail(root);
        return;
    }

    const allDue = getDue();
    const filtered = getFilteredDue();
    const totalCnt = mData.cards.length;
    const masteredCnt = mData.cards.filter(isMastered).length;
    const pctLight = totalCnt ? Math.round((masteredCnt / totalCnt) * 100) : 0;
    const estMin = Math.max(1, Math.round(filtered.length * 0.7));

    if (!totalCnt) {
        root.innerHTML = `
            <div class="m-empty-card">
                <div class="m-empty-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg></div>
                <h3 style="margin:0;font-size:15px;">هنوز نکته‌ای در محک نداری</h3>
                <p style="margin:0;font-size:12px;color:var(--text-muted);line-height:1.8;">وسط خواندن جزوه هر جا مهم بود را خط بکش تا تبدیل به کارت مرور فعال شود.</p>
            </div>`;
        return;
    }

    const queueHtml = mData.aiQueue.length > 0 ? `
        <section class="ai-queue-card">
            <div class="aq-info">
                <div class="aq-title"><span style="width:7px;height:7px;border-radius:50%;background:var(--accent);"></span>${toFa(mData.aiQueue.length)} هایلایت تازه منتظر ساخت سؤال</div>
                <div class="aq-sub">تبدیل یک‌باره به سؤال مفهومی • ذخیره دائمی آفلاین</div>
            </div>
            <button type="button" class="aq-btn" id="mGenAiBtn" ${mState.generatingAI ? 'disabled' : ''}>
                ${mState.generatingAI ? `<span class="m-spinner"></span> در حال طراحی...` : `طراحی با سُها`}
            </button>
        </section>` : '';

    const coursesSorted = mData.courses.map(c => {
        const cc = mData.cards.filter(k => k.courseId === c.id);
        const done = cc.filter(isMastered).length;
        const forgot = cc.filter(k => k.status === 'forgot').length;
        const due = cc.length - done;
        return { ...c, total: cc.length, done, forgot, due, pct: cc.length ? Math.round((done / cc.length) * 100) : 0 };
    }).sort((a, b) => (b.forgot * 3 + b.due) - (a.forgot * 3 + a.due));

    root.innerHTML = `
        <section class="hero-mahak">
            <div class="hero-top">
                <div>
                    <div class="hero-eyebrow"><span class="pulse-dot"></span>نبض سبک شدن جزوه‌ها</div>
                    <div class="hero-big">${toFa(masteredCnt)} نکته از ${toFa(totalCnt)} تا تصفیه شد</div>
                    <div class="hero-sub">${filtered.length ? `${toFa(filtered.length)} نکته آماده مرور • حدود ${toFa(estMin)} دقیقه` : 'همه نکات این فیلتر سبک و تصفیه شده‌اند!'}</div>
                </div>
                <div class="pct-badge">
                    <strong>${toFa(pctLight)}٪</strong>
                    <span>سبک‌تر</span>
                </div>
            </div>
            <div class="liquid-bar-wrap">
                <div class="liquid-bar"><div style="width:${pctLight}%"></div></div>
                <div class="liquid-foot">
                    <span>سؤال‌ها آفلاین‌اند • تطبیق با اصل جزوه</span>
                    <span style="color:var(--m-good);">${toFa(totalCnt - masteredCnt)} مونده</span>
                </div>
            </div>
            <button type="button" class="m-primary-btn" id="mStartReviewBtn" ${filtered.length === 0 ? 'disabled' : ''}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                شروع مرور
            </button>
            <div class="m-pill-row">
                <button type="button" class="m-filter-pill ${mState.filter === 'all' ? 'active' : ''}" data-mf="all">همه (${toFa(allDue.length)})</button>
                <button type="button" class="m-filter-pill ${mState.filter === 'forgot' ? 'active' : ''}" data-mf="forgot">فراموش‌شده‌ها (${toFa(allDue.filter(c => c.status === 'forgot').length)})</button>
                <button type="button" class="m-filter-pill ${mState.filter === 'image' ? 'active' : ''}" data-mf="image">دست‌نویس (${toFa(allDue.filter(c => c.kind === 'image').length)})</button>
            </div>
        </section>
        ${queueHtml}
        <div class="sec-head" style="margin-top:14px;">
            <h2>آمادگی درس‌ها</h2>
            <span class="m-tag-chip">${toFa(coursesSorted.length)} درس</span>
        </div>
        <div class="m-course-list">
            ${coursesSorted.map(c => `
                <button type="button" class="cm-card" data-mcid="${c.id}">
                    <div class="cm-right">
                        <div class="cm-title-row">
                            <span class="cm-icon" style="background:${c.soft};color:${c.color};">${c.icon}</span>
                            <span class="cm-name">${esc(c.name)}</span>
                            ${c.examDays ? `<span class="m-tag-chip">${toFa(c.examDays)} روز مانده</span>` : ''}
                        </div>
                        <div class="cm-meta">${toFa(c.done)} تصفیه شده از ${toFa(c.total)} نکته • ${toFa(c.due)} مونده</div>
                        ${c.forgot ? `<div class="cm-tags"><span class="m-tag-chip warn">${toFa(c.forgot)} یادم رفت</span></div>` : ''}
                    </div>
                    ${ringSVG(c.pct, c.color)}
                </button>`).join('')}
        </div>`;

    $('mStartReviewBtn').onclick = () => startSession(filtered);
    root.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => { mState.filter = b.dataset.mf; renderMahak(); });
    root.querySelectorAll('[data-mcid]').forEach(b => b.onclick = () => { mState.selectedCourseId = b.dataset.mcid; renderMahak(); });
    if ($('mGenAiBtn')) $('mGenAiBtn').onclick = runBatchAIGeneration;
}
