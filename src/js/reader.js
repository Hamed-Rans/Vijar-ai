/* ویرایش جزوه، شیت آماده‌سازی ژرفا، اتاق مطالعه ژرفا، تایمر، قفل ۳ ثانیه‌ای و داک دو جزیره‌ای وینا */
import { $, toFa, esc, showToast, openSheet, closeSheet } from './utils.js';
import { NOTES, state } from './state.js';
import { rawCanvases, applyInkFilter } from './ink.js';
import { renderMahak } from './mahak.js';
import { saveNoteRecord, loadNoteRecord, addMahakQueueItem, listMahakQueue } from './storage.js';
import { askVinaService } from './vina-service.js';
import { getVijarPrefs } from './settings.js';

const PREFS_KEY = 'vijar_zharfa_prefs_v1';
let savedPrefs = { filter: 'all', minutes: 25, lock: true };
try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.minutes === undefined && parsed.timeMode !== undefined) {
            parsed.minutes = parsed.timeMode === 'none' ? 0 : (parsed.timeMode === 'custom' ? (parsed.customMin || 30) : Number(parsed.timeMode) || 25);
        }
        savedPrefs = { ...savedPrefs, ...parsed };
    }
} catch { /* ignore */ }

const ZR_ICONS = {
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    sparkle: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2 5.2L19 10l-5 1.8L12 17l-2-5.2L5 10l5-1.8L12 3z"/></svg>`,
    book: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    filter: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    bolt: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    lock: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    bold: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>`,
    underline: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" y1="20" x2="20" y2="20"/></svg>`,
    textColor: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".75" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".75" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".75" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".75" fill="currentColor"/></svg>`,
    list: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>`,
    callout: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="19" y1="5" x2="19" y2="19" stroke-width="3"/><rect x="4" y="6" width="11" height="12" rx="2.5"/></svg>`,
    camera: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    hand: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path class="duotone" d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8l-1.5-1.5a2 2 0 0 0-2.8 2.8L7 21h9a4 4 0 0 0 4-4v-6a2 2 0 0 0-4 0"/></svg>`,
    marker: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path class="duotone" d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/><path d="M12 20h9"/></svg>`,
    target: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle class="radar-ring" cx="12" cy="12" r="9"/><circle class="duotone" cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>`,
    summary: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect class="duotone" x="4" y="4" width="16" height="16" rx="3"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="15" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></svg>`
};

const SOFT_COLORS = [
    { hex: '#60a5fa', label: 'آبی ملایم' },
    { hex: '#34d399', label: 'سبز مریم‌گلی' },
    { hex: '#e5a95c', label: 'کهربایی نرم' },
    { hex: '#e08a7e', label: 'مرجانی ملایم' },
    { hex: '#b49ce8', label: 'یاسی ملایم' },
    { hex: '#94a3b8', label: 'خاکستری سنگی' }
];

const zr = {
    noteId: null,
    mode: 'edit',          // 'edit' | 'zharfa'
    noteType: 'text',      // 'text' | 'image'
    prepFilter: savedPrefs.filter,
    prepMinutes: Number.isFinite(savedPrefs.minutes) ? savedPrefs.minutes : 25,
    prepLock: savedPrefs.lock,
    filter: savedPrefs.filter,         // 'all' | 'unknown' | 'xray'
    zTool: 'browse',       // 'browse' | 'marker' | 'mahak' | 'summary'
    markerColor: 'gold',   // 'gold' | 'coral'
    fontSize: 14.5,
    noteFont: 'estedad',
    hwFilter: 'ink',
    mahakCount: 0,
    activeBlockId: null,
    activeEditFormats: new Set(),
    activeTextColor: null,
    colorPickerOpen: false,
    scrollPct: 10,
    hasTimer: false,
    totalSeconds: 0,
    remainingSeconds: 0,
    timerPaused: false,
    timerInterval: null,
    lockActive: false,
    sessionStats: { highlights: 0, mahak: 0, summaries: 0 },
    blocks: [],
    hwRegions: []
};

let _uploadInput = null;
let _displayCanvas = null;
let _rawPhoto = null;
let _holdRAF = null;
let _kbBound = false;

function syncKeyboardOffset() {
    const dock = document.querySelector('#screenReader .zr-dock-layer');
    const sc = $('zrScroll');
    if (!dock) return;
    const vv = window.visualViewport;
    let kb = 0;
    if (vv) {
        kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    }
    dock.style.setProperty('--kb-offset', `${kb}px`);
    if (sc) sc.style.paddingBottom = `${128 + kb}px`;
}

function hideAskSohaPill() {
    const existing = $('zrAskSohaPill');
    if (existing) existing.remove();
}

function maybeShowAskSohaPill() {
    hideAskSohaPill();
    if (zr.noteType !== 'text') return;
    if (zr.mode === 'zharfa' && zr.zTool !== 'browse') return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (text.length < 2) return;
    const range = sel.getRangeAt(0);
    const node = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
    const editable = node?.closest?.('#screenReader .zr-editable');
    if (!editable) return;
    const rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'zrAskSohaPill';
    btn.className = 'zr-ask-soha-pill';
    btn.innerHTML = `<img src="src/assets/soha-character.png" alt=""><span>پرسیدن از سُها</span>`;
    btn.style.left = `${Math.max(82, Math.min(window.innerWidth - 82, rect.left + rect.width / 2))}px`;
    btn.style.top = `${Math.max(58, rect.top - 10)}px`;
    btn.onpointerdown = e => e.preventDefault();
    btn.onclick = () => {
        const blkId = editable.dataset.ebid;
        hideAskSohaPill();
        openVinaSheet({ kind: 'text', text, blockId: blkId, autoPrompt: `این بخش را کوتاه و دقیق توضیح بده: «${text.slice(0, 120)}»` });
    };
    document.body.appendChild(btn);
}

function bindKeyboardSync() {
    if (_kbBound || !window.visualViewport) return;
    _kbBound = true;
    window.visualViewport.addEventListener('resize', syncKeyboardOffset);
    window.visualViewport.addEventListener('scroll', syncKeyboardOffset);
    document.addEventListener('selectionchange', () => {
        clearTimeout(window._vjSohaPillTimer);
        window._vjSohaPillTimer = setTimeout(maybeShowAskSohaPill, 180);
    });
}

function getEditorSelection() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    const node = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
    const editable = node?.closest?.('.zr-doc.is-edit .zr-editable');
    if (!editable) return null;
    const blk = zr.blocks.find(b => b.id === editable.dataset.ebid);
    return { sel, range, editable, blk };
}

function isCaretAtBlockStart(editable, range) {
    try {
        const pre = document.createRange();
        pre.selectNodeContents(editable);
        pre.setEnd(range.startContainer, range.startOffset);
        return pre.toString().length === 0;
    } catch {
        return false;
    }
}

function wrapRangeAnimated(range, editable, blk, className, styleColor = null) {
    if (range.collapsed) return false;
    const span = document.createElement('span');
    span.className = className;
    if (styleColor) span.style.color = styleColor;
    try {
        const frag = range.extractContents();
        span.appendChild(frag);
        range.insertNode(span);
        const sel = window.getSelection();
        if (sel) {
            const after = document.createRange();
            after.selectNodeContents(span);
            sel.removeAllRanges();
            sel.addRange(after);
        }
        if (blk) {
            blk.html = editable.innerHTML;
            blk.text = editable.textContent;
            persistNote();
        }
        return true;
    } catch {
        return false;
    }
}

function stripColorFromFragment(frag) {
    frag.querySelectorAll('.ed-color').forEach(el => {
        const parent = el.parentNode;
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
    });
    frag.querySelectorAll('[style]').forEach(el => {
        if (el.style?.color) el.style.color = '';
        if (el.style?.getPropertyValue('--bullet-color')) el.style.removeProperty('--bullet-color');
    });
}

function applyColorToRange(range, editable, blk, hex) {
    if (!range || range.collapsed) return false;
    try {
        // اگر انتخاب داخل یک .ed-color است، اول رنگ قدیمی روی آن ظرف را نیز خنثی کن
        const ancestor = range.commonAncestorContainer.nodeType === 1
            ? range.commonAncestorContainer
            : range.commonAncestorContainer.parentElement;
        const bulletAncestor = ancestor?.closest?.('.ed-line-bullet');
        if (bulletAncestor) {
            if (hex) bulletAncestor.style.setProperty('--bullet-color', hex);
            else bulletAncestor.style.removeProperty('--bullet-color');
        }
        const colorAncestor = ancestor?.closest?.('.ed-color');
        if (colorAncestor && !hex && colorAncestor.textContent.trim() === range.toString().trim()) {
            const parent = colorAncestor.parentNode;
            while (colorAncestor.firstChild) parent.insertBefore(colorAncestor.firstChild, colorAncestor);
            parent.removeChild(colorAncestor);
            if (blk) { blk.html = editable.innerHTML; blk.text = editable.textContent; persistNote(); }
            return true;
        }

        const frag = range.extractContents();
        stripColorFromFragment(frag);

        // اگر نقطه‌ی لیست داخل انتخاب است، رنگ نقطه را هم هماهنگ کن
        frag.querySelectorAll('.ed-line-bullet').forEach(b => {
            if (hex) b.style.setProperty('--bullet-color', hex);
            else b.style.removeProperty('--bullet-color');
        });

        let targetNode;
        if (hex) {
            const span = document.createElement('span');
            span.className = 'ed-color';
            span.style.color = hex;
            span.appendChild(frag);
            targetNode = span;
        } else {
            const tmp = document.createElement('span');
            tmp.appendChild(frag);
            targetNode = tmp;
        }
        range.insertNode(targetNode);

        if (!hex && targetNode.parentNode) {
            const first = targetNode.firstChild;
            const last = targetNode.lastChild;
            while (targetNode.firstChild) targetNode.parentNode.insertBefore(targetNode.firstChild, targetNode);
            targetNode.parentNode.removeChild(targetNode);
            const sel = window.getSelection();
            if (sel && first && last) {
                const after = document.createRange();
                after.setStartBefore(first);
                after.setEndAfter(last);
                sel.removeAllRanges();
                sel.addRange(after);
            }
        } else {
            const sel = window.getSelection();
            if (sel) {
                const after = document.createRange();
                after.selectNodeContents(targetNode);
                sel.removeAllRanges();
                sel.addRange(after);
            }
        }
        if (blk) {
            blk.html = editable.innerHTML;
            blk.text = editable.textContent;
            persistNote();
        }
        return true;
    } catch {
        return false;
    }
}

function applyArmedFormatsToSelection() {
    if (zr.mode !== 'edit') return;
    const hasBold = zr.activeEditFormats.has('bold');
    const hasUnderline = zr.activeEditFormats.has('underline');
    const hasColor = Boolean(zr.activeTextColor);
    if (!hasBold && !hasUnderline && !hasColor) return;
    const info = getEditorSelection();
    if (!info || info.range.collapsed) return;
    if (hasBold) wrapRangeAnimated(info.range, info.editable, info.blk, 'ed-bold');
    if (hasUnderline) {
        const fresh = getEditorSelection();
        if (fresh && !fresh.range.collapsed) wrapRangeAnimated(fresh.range, fresh.editable, fresh.blk, 'ed-underline');
    }
    if (hasColor) {
        const fresh = getEditorSelection();
        if (fresh && !fresh.range.collapsed) applyColorToRange(fresh.range, fresh.editable, fresh.blk, zr.activeTextColor);
    }
}

function persistPrefs() {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify({
            filter: zr.prepFilter,
            minutes: zr.prepMinutes,
            lock: zr.prepLock
        }));
    } catch { /* ignore */ }
}

function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${toFa(String(m).padStart(2, '0'))}:${toFa(String(s).padStart(2, '0'))}`;
}

function ensureUploadInput() {
    if (_uploadInput) return _uploadInput;
    _uploadInput = document.createElement('input');
    _uploadInput.type = 'file';
    _uploadInput.accept = 'image/*';
    _uploadInput.className = 'hidden';
    _uploadInput.onchange = e => {
        const f = e.target.files?.[0];
        if (!f) return;
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            const scale = Math.min(1, 680 / img.width);
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            _rawPhoto = c;
            zr.noteType = 'image';
            persistNote();
            renderReader();
            showToast('عکس با فیلتر جوهر شفاف پردازش شد');
        };
        img.src = URL.createObjectURL(f);
    };
    document.body.appendChild(_uploadInput);
    return _uploadInput;
}

export function switchTab(tab) {
    state.activeTab = tab;
    const notes = $('screenNotes');
    const mahak = $('screenMahak');
    notes.classList.remove('hidden');
    mahak.classList.remove('hidden');
    if (tab === 'mahak') {
        notes.classList.add('tab-off-right');
        notes.classList.remove('tab-off-left');
        mahak.classList.remove('tab-off-left', 'tab-off-right');
        renderMahak();
    } else {
        notes.classList.remove('tab-off-right', 'tab-off-left');
        mahak.classList.add('tab-off-left');
        mahak.classList.remove('tab-off-right');
    }
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.nav === tab));
}

function hydrateBlocks(note) {
    if (Array.isArray(note.blocks) && note.blocks.length) return note.blocks;
    if (Array.isArray(note.paragraphs) && note.paragraphs.length) {
        return note.paragraphs.map((p, idx) => ({
            id: p.id || `b_${idx}`,
            type: idx === 0 ? 'h2' : (p.excerpt ? 'callout' : 'p'),
            text: p.text || '',
            gold: Boolean(p.excerpt),
            coral: false,
            mastered: false,
            mahak: Boolean(p.marks && p.marks.length),
            pins: []
        }));
    }
    return [{ id: 'b_init', type: 'p', text: 'متن جزوه را اینجا بنویسید...', gold: false, coral: false, mastered: false, mahak: false, pins: [] }];
}

async function persistNote() {
    if (!zr.noteId) return;
    const p = getVijarPrefs();
    if (p && p.autoSave === false) return;
    await saveNoteRecord({ id: zr.noteId, noteType: zr.noteType, hwFilter: zr.hwFilter, blocks: zr.blocks, hwRegions: zr.hwRegions });
}

function updateNoteProgress() {
    const note = NOTES.find(n => n.id === zr.noteId);
    if (!note || !zr.blocks.length) return;
    const done = zr.blocks.filter(b => b.mastered || b.gold || b.coral || b.mahak).length;
    const pct = Math.min(100, Math.round((done / zr.blocks.length) * 100));
    note.ready = pct;
    zr.scrollPct = pct;
    const bar = $('zrHeaderProgFill');
    const lbl = $('zrScrollPct');
    if (bar && !zr.hasTimer) bar.style.width = `${pct}%`;
    if (lbl && !zr.hasTimer) lbl.textContent = `${toFa(pct)}٪ مطالعه`;
}

async function syncMahakCount() {
    const q = await listMahakQueue();
    zr.mahakCount = q.length;
    const badge = document.querySelector('.zr-tool-btn[data-ztool="mahak"] .zr-m-badge');
    if (badge) badge.textContent = toFa(zr.mahakCount);
}

export async function openReader(noteId, startZharfa = false) {
    const note = NOTES.find(n => n.id === noteId);
    if (!note) return;
    note.lastOpened = Date.now();
    state.activeNoteId = noteId;
    zr.noteId = noteId;
    const p = getVijarPrefs();
    if (p && p.fontSizePx) zr.fontSize = Number(p.fontSizePx);
    zr.noteType = note.type === 'handwritten' ? 'image' : (note.type === 'pdf' ? 'pdf' : 'text');
    zr.hwFilter = note.inkMode || 'ink';
    zr.mode = 'edit';
    zr.zTool = 'browse';
    zr.filter = zr.prepFilter;
    _rawPhoto = rawCanvases[(note.pageKeys && note.pageKeys[0]) || 'hw1'] || rawCanvases.hw1;

    const saved = await loadNoteRecord(noteId);
    if (saved) {
        zr.blocks = Array.isArray(saved.blocks) && saved.blocks.length ? saved.blocks : hydrateBlocks(note);
        zr.hwRegions = Array.isArray(saved.hwRegions) ? saved.hwRegions : [];
        if (saved.noteType) zr.noteType = saved.noteType;
        if (saved.hwFilter) zr.hwFilter = saved.hwFilter;
    } else {
        zr.blocks = hydrateBlocks(note);
        zr.hwRegions = [];
    }
    zr.activeBlockId = zr.blocks[0]?.id || null;
    await syncMahakCount();

    const readerEl = $('screenReader');
    const activeScr = state.activeTab === 'mahak' ? $('screenMahak') : $('screenNotes');
    readerEl.classList.remove('hidden', 'reader-open');
    renderReader();
    void readerEl.offsetHeight;
    activeScr.classList.add('reader-under');
    readerEl.classList.add('reader-open');

    if (startZharfa) {
        setTimeout(() => openPrepSheet(), 260);
    }
}

export function closeReader() {
    hideAskSohaPill();
    clearInterval(zr.timerInterval);
    zr.activeEditFormats.clear();
    _savedSelInfo = null;
    zr.mode = 'edit';
    zr.hasTimer = false;
    zr.lockActive = false;
    zr.colorPickerOpen = false;
    const readerEl = $('screenReader');
    const activeScr = state.activeTab === 'mahak' ? $('screenMahak') : $('screenNotes');
    readerEl.classList.remove('reader-open');
    activeScr.classList.remove('reader-under');
    $('mainHeader').classList.remove('hidden');
    $('bottomNav').classList.remove('hidden');
    switchTab(state.activeTab);
    setTimeout(() => {
        if (!readerEl.classList.contains('reader-open')) readerEl.classList.add('hidden');
    }, 380);
}

/* ============================================================
   شیت آماده‌سازی ژرفا (Pre-Zharfa Prep Sheet)
   ============================================================ */
function getDurationMood(mins) {
    if (mins === 0) return 'آزاد • بدون تایمر';
    if (mins <= 15) return 'مرور سریع';
    if (mins <= 30) return 'نشست استاندارد';
    if (mins <= 55) return 'تمرکز عمیق';
    return 'ماراتن شب امتحان';
}

function openPrepSheet() {
    const MIN_M = 0;
    const MAX_M = 90;
    const STEP_PX = 12;
    const PRESETS = [0, 15, 25, 45, 60];

    let ticksHtml = '';
    for (let m = MIN_M; m <= MAX_M; m++) {
        const isMajor = m % 10 === 0;
        const isMid = !isMajor && m % 5 === 0;
        const cls = isMajor ? 'major' : isMid ? 'mid' : '';
        const lbl = isMajor ? `<span class="r-tick-lbl">${m === 0 ? 'آزاد' : toFa(m)}</span>` : '';
        ticksHtml += `
            <div class="r-tick ${cls}" data-tm="${m}" style="left:${m * STEP_PX}px;">
                ${lbl}
                <span class="r-tick-line"></span>
            </div>`;
    }

    openSheet(`
        <div class="prep-shell">
            <div class="prep-ambient"></div>
            <div class="prep-head">
                <div class="prep-head-lead">
                    <div class="prep-orb-badge">${ZR_ICONS.sparkle}</div>
                    <div>
                        <div class="prep-title">آماده‌سازی اتاق ژرفا</div>
                        <div class="prep-subtitle">تنظیم سریع نشست قبل از شروع تمرکز</div>
                    </div>
                </div>
                <button type="button" class="zr-icon-btn" id="zrClosePrepBtn" aria-label="بستن">${ZR_ICONS.close}</button>
            </div>
            <div>
                <div class="prep-sec-head"><span class="prep-sec-title">چی بخونم؟</span></div>
                <div class="prep-filter-grid" id="zrPrepFilterGrid">
                    <button type="button" class="prep-pill-card ${zr.prepFilter === 'all' ? 'active' : ''}" data-pf="all">
                        <span class="pf-ico">${ZR_ICONS.book}</span><span>همه جزوه</span>
                    </button>
                    <button type="button" class="prep-pill-card ${zr.prepFilter === 'unknown' ? 'active' : ''}" data-pf="unknown">
                        <span class="pf-ico">${ZR_ICONS.filter}</span><span>فقط ناآشناها</span>
                    </button>
                    <button type="button" class="prep-pill-card xray-card ${zr.prepFilter === 'xray' ? 'active' : ''}" data-pf="xray">
                        <span class="pf-ico">${ZR_ICONS.bolt}</span><span>مرور برق‌آسا</span>
                    </button>
                </div>
            </div>
            <div>
                <div class="prep-sec-head">
                    <span class="prep-sec-title">زمان مطالعه</span>
                    <span style="font-size:10px;color:var(--text-soft);">خط‌کش را بکش</span>
                </div>
                <div class="ruler-bay">
                    <div class="ruler-readout-row">
                        <div class="ruler-big-wrap">
                            <span class="ruler-big-num" id="zrRulerBigNum"></span>
                            <span class="ruler-big-unit" id="zrRulerBigUnit">دقیقه</span>
                        </div>
                        <span class="ruler-mood-pill" id="zrRulerMoodPill"></span>
                    </div>
                    <div class="ruler-viewport" id="zrRulerViewport">
                        <div class="ruler-needle"></div>
                        <div class="ruler-track" id="zrRulerTrack">${ticksHtml}</div>
                    </div>
                    <div class="ruler-drag-hint">با کشیدن دست به چپ و راست، زمان دلخواه را دقیق تنظیم کن</div>
                    <div class="ruler-presets" id="zrRulerPresets">
                        ${PRESETS.map(p => `<button type="button" class="rp-chip" data-preset="${p}">${p === 0 ? 'آزاد' : `${toFa(p)}د`}</button>`).join('')}
                    </div>
                </div>
            </div>
            <div class="lock-card ${zr.prepLock ? 'on' : ''}" id="zrPrepLockCard">
                <div class="lock-lead">
                    <span class="lock-ico">${ZR_ICONS.lock}</span>
                    <div>
                        <div style="font-size:13px;font-weight:700;">قفل خروج ۳ ثانیه‌ای</div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:1px;">جلوگیری از خروج هیجانی وسط مطالعه</div>
                    </div>
                </div>
                <button type="button" class="ios-switch ${zr.prepLock ? 'on' : ''}" id="zrPrepLockBtn" aria-label="قفل تمرکز"></button>
            </div>
            <button type="button" class="prep-start-btn" id="zrStartBtn">
                ${ZR_ICONS.sparkle}
                <span>شروع ژرفا</span>
                <span class="prep-start-tag" id="zrPrepStartTag"></span>
            </button>
        </div>
    `);

    const track = $('zrRulerTrack');
    const viewport = $('zrRulerViewport');
    const bigNum = $('zrRulerBigNum');
    const bigUnit = $('zrRulerBigUnit');
    const moodPill = $('zrRulerMoodPill');
    const startTag = $('zrPrepStartTag');
    let currentOffset = -zr.prepMinutes * STEP_PX;
    let lastActiveTickEl = null;

    const updateRulerReadout = (mins, animateTrack = false) => {
        zr.prepMinutes = Math.max(MIN_M, Math.min(MAX_M, mins));
        if (animateTrack) {
            track.classList.add('snapping');
            currentOffset = -zr.prepMinutes * STEP_PX;
            track.style.transform = `translate3d(${currentOffset}px, 0, 0)`;
        }
        const isFree = zr.prepMinutes === 0;
        bigNum.textContent = isFree ? 'بدون تایمر' : toFa(zr.prepMinutes);
        bigNum.classList.toggle('is-free', isFree);
        bigUnit.style.display = isFree ? 'none' : 'inline';
        moodPill.textContent = getDurationMood(zr.prepMinutes);
        startTag.textContent = isFree ? 'آزاد' : `${toFa(zr.prepMinutes)} دقیقه`;
        if (lastActiveTickEl) lastActiveTickEl.classList.remove('active-tick');
        const tickEl = track.querySelector(`[data-tm="${zr.prepMinutes}"]`);
        if (tickEl) { tickEl.classList.add('active-tick'); lastActiveTickEl = tickEl; }
        $('zrRulerPresets').querySelectorAll('[data-preset]').forEach(btn => {
            btn.classList.toggle('active', Number(btn.dataset.preset) === zr.prepMinutes);
        });
    };

    track.style.transform = `translate3d(${currentOffset}px, 0, 0)`;
    updateRulerReadout(zr.prepMinutes, false);

    let dragging = false, startX = 0, startOffset = 0, lastTickVal = zr.prepMinutes;
    viewport.addEventListener('pointerdown', e => {
        dragging = true; startX = e.clientX; startOffset = currentOffset;
        track.classList.remove('snapping');
        viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove', e => {
        if (!dragging) return;
        const minOff = -MAX_M * STEP_PX;
        let rawOff = startOffset + (e.clientX - startX);
        if (rawOff > 0) rawOff = rawOff * 0.22;
        if (rawOff < minOff) rawOff = minOff + (rawOff - minOff) * 0.22;
        currentOffset = rawOff;
        track.style.transform = `translate3d(${currentOffset}px, 0, 0)`;
        const liveMins = Math.max(MIN_M, Math.min(MAX_M, Math.round(-currentOffset / STEP_PX)));
        if (liveMins !== lastTickVal) {
            lastTickVal = liveMins;
            updateRulerReadout(liveMins, false);
            try { if (navigator.vibrate) navigator.vibrate(5); } catch { /* ignore */ }
        }
    });
    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        updateRulerReadout(Math.max(MIN_M, Math.min(MAX_M, Math.round(-currentOffset / STEP_PX))), true);
        persistPrefs();
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('wheel', e => {
        e.preventDefault();
        const dir = (e.deltaY + e.deltaX) > 0 ? 1 : -1;
        updateRulerReadout(Math.max(MIN_M, Math.min(MAX_M, zr.prepMinutes + dir)), true);
        persistPrefs();
    }, { passive: false });

    $('zrRulerPresets').querySelectorAll('[data-preset]').forEach(btn => {
        btn.onclick = () => { updateRulerReadout(Number(btn.dataset.preset), true); persistPrefs(); };
    });
    $('zrPrepFilterGrid').querySelectorAll('[data-pf]').forEach(b => {
        b.onclick = () => {
            zr.prepFilter = b.dataset.pf;
            persistPrefs();
            $('zrPrepFilterGrid').querySelectorAll('[data-pf]').forEach(x => x.classList.toggle('active', x === b));
        };
    });
    $('zrPrepLockCard').onclick = () => {
        zr.prepLock = !zr.prepLock;
        persistPrefs();
        $('zrPrepLockCard').classList.toggle('on', zr.prepLock);
        $('zrPrepLockBtn').classList.toggle('on', zr.prepLock);
    };
    $('zrClosePrepBtn').onclick = closeSheet;
    $('zrStartBtn').onclick = () => { persistPrefs(); closeSheet(); enterZharfaSession(); };
}

function enterZharfaSession() {
    clearInterval(zr.timerInterval);
    zr.mode = 'zharfa';
    zr.filter = zr.prepFilter;
    zr.zTool = 'browse';
    zr.lockActive = zr.prepLock;
    zr.sessionStats = { highlights: 0, mahak: 0, summaries: 0 };

    if (zr.prepMinutes <= 0) {
        zr.hasTimer = false;
        zr.totalSeconds = 0;
        zr.remainingSeconds = 0;
    } else {
        zr.hasTimer = true;
        zr.totalSeconds = zr.prepMinutes * 60;
        zr.remainingSeconds = zr.prepMinutes * 60;
        zr.timerPaused = false;
        startTimer();
    }
    renderReader();
    showToast('اتاق مطالعه ژرفا فعال شد');
}

function startTimer() {
    clearInterval(zr.timerInterval);
    zr.timerInterval = setInterval(() => {
        if (zr.timerPaused || zr.mode !== 'zharfa') return;
        zr.remainingSeconds = Math.max(0, zr.remainingSeconds - 1);
        updateHeaderTimerUI();
        if (zr.remainingSeconds === 0) {
            clearInterval(zr.timerInterval);
            openDoneOverlay();
        }
    }, 1000);
}

function updateHeaderTimerUI() {
    const d = $('zrTimerDigits');
    const bar = $('zrHeaderProgFill');
    if (d) d.textContent = formatMMSS(zr.remainingSeconds);
    if (bar && zr.hasTimer && zr.totalSeconds > 0) {
        bar.style.width = `${Math.min(100, ((zr.totalSeconds - zr.remainingSeconds) / zr.totalSeconds) * 100)}%`;
    }
}

function exitZharfaToEdit() {
    clearInterval(zr.timerInterval);
    zr.mode = 'edit';
    zr.hasTimer = false;
    zr.lockActive = false;
    zr.colorPickerOpen = false;
    zr.filter = 'all';
    renderReader();
}

function positionLiquidCapsule() {
    const inner = $('zrPillInner');
    const bg = $('zrLiquidBg');
    if (!inner || !bg) return;
    const active = inner.querySelector('.zr-tool-btn.active');
    if (!active) return;
    bg.style.left = `${active.offsetLeft}px`;
    bg.style.width = `${active.offsetWidth}px`;
    bg.classList.toggle('gold-mode', zr.zTool === 'marker' && zr.markerColor === 'gold');
    bg.classList.toggle('coral-mode', zr.zTool === 'marker' && zr.markerColor === 'coral');
}

function openHoldOverlay() {
    const ov = $('zrHoldOverlay');
    if (!ov) return;
    const leftMin = Math.max(1, Math.ceil(zr.remainingSeconds / 60));
    $('zrHoldSub').textContent = zr.hasTimer
        ? `هنوز ${toFa(leftMin)} دقیقه مونده! برای خروج، دکمه پایین را ۳ ثانیه نگه دار.`
        : 'قفل تمرکز فعاله! برای خروج اضطراری، دکمه پایین را ۳ ثانیه نگه دار.';
    ov.classList.remove('hidden');
}

function openDoneOverlay() {
    const ov = $('zrDoneOverlay');
    if (!ov) return;
    $('zrDoneStats').innerHTML = `
        <div class="zr-done-box"><strong>${toFa(zr.sessionStats.highlights)}</strong><span>هایلایت</span></div>
        <div class="zr-done-box"><strong>${toFa(zr.sessionStats.mahak)}</strong><span>ارسال به محک</span></div>
        <div class="zr-done-box"><strong>${toFa(zr.sessionStats.summaries)}</strong><span>خلاصه سنجاق</span></div>`;
    ov.classList.remove('hidden');
}

/* ============================================================
   رندر اصلی Reader
   ============================================================ */
export function renderReader() {
    const note = NOTES.find(n => n.id === zr.noteId);
    if (!note) return;
    const screen = $('screenReader');
    const isEdit = zr.mode === 'edit';

    const progPct = zr.hasTimer && zr.totalSeconds > 0
        ? ((zr.totalSeconds - zr.remainingSeconds) / zr.totalSeconds) * 100
        : zr.scrollPct;

    const headerHtml = isEdit ? `
        <header class="zr-header is-split">
            <div class="zr-h-group">
                <button type="button" class="zr-icon-btn" style="width:34px;height:34px;" id="zrBackBtn" aria-label="بازگشت">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M9 18l6-6-6-6"/></svg>
                </button>
            </div>
            <button type="button" class="zharfa-btn zr-enter-btn" id="zrEnterBtn">ورود به ژرفا</button>
        </header>` : `
        <header class="zr-header">
            <button type="button" class="zr-icon-btn" id="zrExitBtn" aria-label="خروج از ژرفا">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M18 6L6 18M6 6l12 12"/></svg>
                ${zr.lockActive ? '<span class="zr-lock-dot"></span>' : ''}
            </button>
            ${zr.hasTimer
                ? `<button type="button" class="zr-center-status" id="zrCenterTimerBtn">
                     <span class="zr-timer-pulse ${zr.timerPaused ? 'paused' : ''}"></span>
                     <span class="zr-timer-digits" id="zrTimerDigits">${formatMMSS(zr.remainingSeconds)}</span>
                   </button>`
                : `<div class="zr-center-status" style="cursor:default;">
                     <span class="zr-scroll-pct" id="zrScrollPct">${toFa(zr.scrollPct)}٪ مطالعه</span>
                   </div>`}
            <button type="button" class="zr-icon-btn" id="zrAaBtn" style="font-size:11.5px;font-weight:800;">Aa</button>
            <div class="zr-h-prog-track"><div class="zr-h-prog-fill" id="zrHeaderProgFill" style="width:${Math.min(100, Math.max(0, progPct))}%"></div></div>
        </header>`;

    const subPillHtml = (!isEdit && zr.zTool === 'marker') ? `
        <div class="zr-marker-subpill" id="zrSubPill">
            <button type="button" class="mk-btn gold ${zr.markerColor === 'gold' ? 'active' : ''}" data-mk="gold"><span class="mk-dot" style="background:#f59e0b;"></span>طلایی • برق‌آسا</button>
            <button type="button" class="mk-btn coral ${zr.markerColor === 'coral' ? 'active' : ''}" data-mk="coral"><span class="mk-dot" style="background:#fb923c;"></span>نارنجی • گُنگ</button>
        </div>` : ((isEdit && zr.colorPickerOpen) ? `
        <div class="zr-color-subpill" id="zrSubPill">
            <button type="button" class="ec-reset ${!zr.activeTextColor ? 'active' : ''}" data-ecolor="">پیش‌فرض</button>
            ${SOFT_COLORS.map(c => `<button type="button" class="ec-btn ${zr.activeTextColor === c.hex ? 'active' : ''}" data-ecolor="${c.hex}" aria-label="${c.label}" title="${c.label}"><span class="ec-swatch" style="background:${c.hex};"></span></button>`).join('')}
        </div>` : '');

    const activeBlk = zr.blocks.find(b => b.id === zr.activeBlockId);
    const isEditToolOn = id => {
        if (id === 'bold' || id === 'underline') return zr.activeEditFormats.has(id);
        if (id === 'color') return zr.colorPickerOpen || Boolean(zr.activeTextColor);
        return Boolean(activeBlk && activeBlk.type === id);
    };
    const editTools = `
        <div class="edit-dock-inner">
            <div class="edit-cluster" style="flex:0.85;">
                <button type="button" class="zr-edit-btn ${isEditToolOn('bold') ? 'active' : ''}" data-etool="bold" title="بولد" aria-label="بولد">${ZR_ICONS.bold}</button>
                <button type="button" class="zr-edit-btn ${isEditToolOn('underline') ? 'active' : ''}" data-etool="underline" title="زیرخط" aria-label="زیرخط">${ZR_ICONS.underline}</button>
            </div>
            <span class="edit-divider"></span>
            <div class="edit-cluster" style="flex:1.25;">
                <button type="button" class="zr-edit-btn ${isEditToolOn('color') ? 'active' : ''}" data-etool="color" title="رنگ متن" aria-label="رنگ متن" style="${zr.activeTextColor ? `color:${zr.activeTextColor};` : ''}">${ZR_ICONS.textColor}</button>
                <button type="button" class="zr-edit-btn ${isEditToolOn('bullet') ? 'active' : ''}" data-etool="bullet" title="لیست" aria-label="لیست">${ZR_ICONS.list}</button>
                <button type="button" class="zr-edit-btn ${isEditToolOn('callout') ? 'active' : ''}" data-etool="callout" title="نقل‌قول" aria-label="نقل‌قول">${ZR_ICONS.callout}</button>
            </div>
            <span class="edit-divider"></span>
            <button type="button" class="zr-edit-btn media-cta" data-etool="camera" title="افزودن عکس" aria-label="افزودن عکس">${ZR_ICONS.camera}</button>
        </div>`;

    const zTools = `
        <div class="z-pill-inner" id="zrPillInner">
            <div class="z-liquid-bg" id="zrLiquidBg"></div>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'browse' ? 'active' : ''}" data-ztool="browse">
                ${ZR_ICONS.hand}
                <span class="z-lbl">پیمایش</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'marker' ? 'active' : ''} ${zr.markerColor}" data-ztool="marker">
                ${ZR_ICONS.marker}
                <span class="z-lbl">ماژیک</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'mahak' ? 'active' : ''}" data-ztool="mahak">
                ${zr.mahakCount > 0 ? `<span class="zr-m-badge">${toFa(zr.mahakCount)}</span>` : ''}
                ${ZR_ICONS.target}
                <span class="z-lbl">محک</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'summary' ? 'active' : ''}" data-ztool="summary">
                ${ZR_ICONS.summary}
                <span class="z-lbl">خلاصه</span>
            </button>
        </div>`;

    screen.innerHTML = `
        ${headerHtml}
        <div class="zr-timer-pop hidden" id="zrTimerPop">
            <button type="button" class="zr-tp-btn" id="zrPauseBtn">${zr.timerPaused ? 'ادامه' : 'مکث'}</button>
            <button type="button" class="zr-tp-btn accent" id="zrAdd5Btn">+۵ دقیقه</button>
        </div>
        <div class="zr-aa-pop hidden" id="zrAaPop">
            <div class="zr-aa-row"><span>اندازه متن</span><span id="zrFsVal">${toFa(zr.fontSize)}</span></div>
            <input type="range" id="zrFsSlider" min="13" max="18.5" step="0.5" value="${zr.fontSize}" style="width:100%;accent-color:var(--accent);">
            <div>
                <div class="zr-pop-label">فیلتر مطالعه</div>
                <div class="zr-pop-seg">
                    <button type="button" class="zr-pop-seg-btn ${zr.filter === 'all' ? 'active' : ''}" data-qf="all">همه</button>
                    <button type="button" class="zr-pop-seg-btn ${zr.filter === 'unknown' ? 'active' : ''}" data-qf="unknown">ناآشناها</button>
                    <button type="button" class="zr-pop-seg-btn ${zr.filter === 'xray' ? 'active' : ''}" data-qf="xray">برق‌آسا</button>
                </div>
            </div>
            <div class="zr-aa-row">
                <span>فونت داخل جزوه</span>
                <button type="button" class="btn" id="zrFontBtn" style="height:28px;font-size:10.5px;padding:0 10px;">${zr.noteFont === 'dastkhat' ? 'دستخط' : 'استعداد'}</button>
            </div>
        </div>
        <main class="zr-scroll ${!isEdit ? (zr.zTool === 'browse' ? 'browse-mode' : 'tool-cursor') : ''}" id="zrScroll">
            <div id="zrBody"></div>
        </main>
        <div class="zr-dock-layer" id="zrDockLayer">
            <div id="zrSubPillSlot">${subPillHtml}</div>
            <div class="zr-dock-row">
                <div class="zr-tool-pill">${isEdit ? editTools : zTools}</div>
                <button type="button" class="vina-orb" id="zrVinaOrb" aria-label="دستیار هوشمند سها">
                    <img src="src/assets/soha-character.png" alt="سها" class="soha-orb-img">
                </button>
            </div>
        </div>
        <div class="zr-modal-ov hidden" id="zrHoldOverlay">
            <div style="font-size:16.5px;font-weight:800;">قفل تمرکز فعاله</div>
            <div style="font-size:12px;color:var(--text-muted);max-width:260px;line-height:1.85;" id="zrHoldSub"></div>
            <button type="button" class="hold-ring-btn" id="zrHoldBtn">
                <svg class="hold-ring-svg" viewBox="0 0 134 134">
                    <circle cx="67" cy="67" r="60" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4"/>
                    <circle class="hold-ring-prog" id="zrHoldProg" cx="67" cy="67" r="60" fill="none" stroke="var(--amber)" stroke-width="4.5" stroke-linecap="round"/>
                </svg>
                <span style="font-size:11px;font-weight:700;" id="zrHoldTxt">نگه دار (۳ ثانیه)</span>
            </button>
            <button type="button" class="btn" id="zrHoldCancel" style="height:38px;">ادامه مطالعه</button>
        </div>
        <div class="zr-modal-ov hidden" id="zrDoneOverlay">
            <div class="zr-done-card">
                <div style="font-size:16px;font-weight:800;">دمت گرم! جلسه ژرفا کامل شد</div>
                <div class="zr-done-stats" id="zrDoneStats"></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <button type="button" class="btn" id="zrDoneAdd5" style="height:40px;font-size:12px;">+۵ دقیقه</button>
                    <button type="button" class="btn btn-primary" id="zrDoneExit" style="height:40px;font-size:12px;">پایان</button>
                </div>
            </div>
        </div>`;

    bindEvents(isEdit);
    bindKeyboardSync();
    syncKeyboardOffset();
    if (zr.noteType === 'pdf') renderPdfNote();
    else if (zr.noteType === 'text') renderTextNote();
    else renderImageNote();
    if (!isEdit) requestAnimationFrame(positionLiquidCapsule);
}

function syncSubPill() {
    const slot = $('zrSubPillSlot');
    if (!slot) return;
    const isEdit = zr.mode === 'edit';
    if (!isEdit && zr.zTool === 'marker') {
        slot.innerHTML = `
            <div class="zr-marker-subpill" id="zrSubPill">
                <button type="button" class="mk-btn gold ${zr.markerColor === 'gold' ? 'active' : ''}" data-mk="gold"><span class="mk-dot" style="background:#f59e0b;"></span>طلایی • برق‌آسا</button>
                <button type="button" class="mk-btn coral ${zr.markerColor === 'coral' ? 'active' : ''}" data-mk="coral"><span class="mk-dot" style="background:#fb923c;"></span>نارنجی • گُنگ</button>
            </div>`;
        slot.querySelectorAll('[data-mk]').forEach(b => {
            b.onclick = () => {
                zr.markerColor = b.dataset.mk;
                slot.querySelectorAll('[data-mk]').forEach(x => x.classList.toggle('active', x === b));
                const mBtn = document.querySelector('.zr-tool-btn[data-ztool="marker"]');
                if (mBtn) {
                    mBtn.classList.toggle('gold', zr.markerColor === 'gold');
                    mBtn.classList.toggle('coral', zr.markerColor === 'coral');
                }
                positionLiquidCapsule();
            };
        });
    } else if (isEdit && zr.colorPickerOpen) {
        slot.innerHTML = `
            <div class="zr-color-subpill" id="zrSubPill">
                <button type="button" class="ec-reset ${!zr.activeTextColor ? 'active' : ''}" data-ecolor="">پیش‌فرض</button>
                ${SOFT_COLORS.map(c => `<button type="button" class="ec-btn ${zr.activeTextColor === c.hex ? 'active' : ''}" data-ecolor="${c.hex}" aria-label="${c.label}" title="${c.label}"><span class="ec-swatch" style="background:${c.hex};"></span></button>`).join('')}
            </div>`;
        slot.querySelectorAll('[data-ecolor]').forEach(b => {
            b.onpointerdown = e => e.preventDefault();
            b.onclick = () => {
                const hex = b.dataset.ecolor || null;
                zr.activeTextColor = hex;
                const info = getEditorSelection() || _savedSelInfo;
                if (info && info.range && !info.range.collapsed) {
                    const sel = window.getSelection();
                    if (sel) { sel.removeAllRanges(); sel.addRange(info.range); }
                    applyColorToRange(info.range, info.editable, info.blk, hex);
                    showToast(hex ? 'رنگ متن اعمال شد' : 'رنگ متن پیش‌فرض شد');
                } else {
                    showToast(hex ? 'متن را انتخاب کن تا رنگ اعمال شود' : 'رنگ متن روی پیش‌فرض قرار گرفت');
                }
                const cBtn = document.querySelector('.zr-edit-btn[data-etool="color"]');
                if (cBtn) {
                    cBtn.style.color = hex || '';
                    cBtn.classList.toggle('active', Boolean(hex));
                }
                zr.colorPickerOpen = false;
                syncSubPill();
            };
        });
    } else {
        slot.innerHTML = '';
    }
}

let _savedSelInfo = null;
function captureSelectionInfo() {
    const info = getEditorSelection();
    if (info && !info.range.collapsed) {
        _savedSelInfo = {
            range: info.range.cloneRange(),
            editable: info.editable,
            blk: info.blk
        };
    }
}

function bindSubPillAndTools() {
    syncSubPill();
    $('screenReader').querySelectorAll('[data-etool]').forEach(b => {
        b.onpointerdown = e => {
            captureSelectionInfo();
            e.preventDefault();
        };
        b.onclick = () => handleEditTool(b.dataset.etool);
    });
    $('screenReader').querySelectorAll('[data-ztool]').forEach(b => {
        b.onclick = () => {
            zr.zTool = b.dataset.ztool;
            $('screenReader').querySelectorAll('[data-ztool]').forEach(x => x.classList.toggle('active', x === b));
            const sc = $('zrScroll');
            if (sc) {
                sc.classList.toggle('browse-mode', zr.zTool === 'browse');
                sc.classList.toggle('tool-cursor', zr.zTool !== 'browse');
            }
            syncSubPill();
            positionLiquidCapsule();
            if (zr.noteType === 'image') {
                renderImageNote();
                if (zr.zTool !== 'browse') showToast('دور بخش موردنظر دایره بکش');
            }
        };
    });
}

function bindEvents(isEdit) {
    if (isEdit) {
        $('zrBackBtn').onclick = closeReader;
        if ($('zrEnterBtn')) $('zrEnterBtn').onclick = openPrepSheet;
    } else {
        $('zrExitBtn').onclick = () => {
            if (zr.lockActive) openHoldOverlay();
            else exitZharfaToEdit();
        };
        if ($('zrCenterTimerBtn')) {
            $('zrCenterTimerBtn').onclick = e => {
                e.stopPropagation();
                $('zrAaPop').classList.add('hidden');
                $('zrTimerPop').classList.toggle('hidden');
            };
        }
        $('zrPauseBtn').onclick = () => { zr.timerPaused = !zr.timerPaused; $('zrTimerPop').classList.add('hidden'); renderReader(); };
        $('zrAdd5Btn').onclick = () => { zr.totalSeconds += 300; zr.remainingSeconds += 300; $('zrTimerPop').classList.add('hidden'); updateHeaderTimerUI(); showToast('۵ دقیقه اضافه شد'); };
        $('zrAaBtn').onclick = e => { e.stopPropagation(); $('zrTimerPop').classList.add('hidden'); $('zrAaPop').classList.toggle('hidden'); };
    }

    $('zrFsSlider').oninput = e => {
        zr.fontSize = Number(e.target.value);
        $('zrFsVal').textContent = toFa(zr.fontSize);
        const doc = $('zrBody')?.querySelector('.zr-doc');
        if (doc) doc.style.setProperty('--zr-fs', `${zr.fontSize}px`);
    };
    $('zrFontBtn').onclick = () => { zr.noteFont = zr.noteFont === 'dastkhat' ? 'estedad' : 'dastkhat'; renderReader(); };
    $('screenReader').querySelectorAll('[data-qf]').forEach(b => { b.onclick = () => { zr.filter = b.dataset.qf; renderReader(); }; });

    bindSubPillAndTools();

    $('zrVinaOrb').onclick = () => {
        const orb = $('zrVinaOrb');
        orb.classList.remove('bouncing');
        void orb.offsetWidth;
        orb.classList.add('bouncing');
        const blk = zr.blocks.find(x => x.id === zr.activeBlockId) || zr.blocks[0];
        openVinaSheet({ kind: 'text', text: blk?.text || '', blockId: blk?.id });
    };

    const sc = $('zrScroll');
    sc.addEventListener('click', () => { $('zrAaPop').classList.add('hidden'); $('zrTimerPop').classList.add('hidden'); });
    sc.onscroll = () => {
        const max = Math.max(1, sc.scrollHeight - sc.clientHeight);
        zr.scrollPct = Math.min(100, Math.max(5, Math.round((sc.scrollTop / max) * 100)));
        if (zr.mode === 'zharfa' && !zr.hasTimer) {
            const p = $('zrScrollPct'); const bar = $('zrHeaderProgFill');
            if (p) p.textContent = `${toFa(zr.scrollPct)}٪ مطالعه`;
            if (bar) bar.style.width = `${zr.scrollPct}%`;
        }
    };

    // قفل ۳ ثانیه‌ای
    const holdBtn = $('zrHoldBtn');
    const prog = $('zrHoldProg');
    const txt = $('zrHoldTxt');
    const resetHold = () => {
        cancelAnimationFrame(_holdRAF);
        holdBtn.classList.remove('holding');
        prog.style.strokeDashoffset = '377';
        txt.textContent = 'نگه دار (۳ ثانیه)';
    };
    holdBtn.onpointerdown = e => {
        e.preventDefault();
        const t0 = performance.now();
        holdBtn.classList.add('holding');
        const tick = now => {
            const pct = Math.min(1, (now - t0) / 3000);
            prog.style.strokeDashoffset = String(377 * (1 - pct));
            txt.textContent = pct < 1 ? `${toFa(Math.ceil((3000 - (now - t0)) / 1000))} ثانیه...` : 'باز شد';
            if (pct >= 1) { $('zrHoldOverlay').classList.add('hidden'); resetHold(); exitZharfaToEdit(); return; }
            _holdRAF = requestAnimationFrame(tick);
        };
        _holdRAF = requestAnimationFrame(tick);
    };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => holdBtn.addEventListener(ev, resetHold));
    $('zrHoldCancel').onclick = () => { resetHold(); $('zrHoldOverlay').classList.add('hidden'); };

    $('zrDoneAdd5').onclick = () => { $('zrDoneOverlay').classList.add('hidden'); zr.totalSeconds = 300; zr.remainingSeconds = 300; zr.timerPaused = false; startTimer(); renderReader(); };
    $('zrDoneExit').onclick = () => { $('zrDoneOverlay').classList.add('hidden'); exitZharfaToEdit(); };
}

function renderTextNote() {
    const body = $('zrBody');
    const isEdit = zr.mode === 'edit';
    const hideMastered = !isEdit && zr.filter === 'unknown';
    const masteredCnt = zr.blocks.filter(b => b.mastered).length;

    body.innerHTML = `<div class="zr-doc ${isEdit ? 'is-edit' : ''} ${zr.noteFont === 'dastkhat' ? 'font-dastkhat' : ''} ${!isEdit && zr.filter === 'xray' ? 'filter-xray' : ''}" style="--zr-fs:${zr.fontSize}px;">
        ${hideMastered && masteredCnt ? `<div class="zr-hidden-chip"><span>${toFa(masteredCnt)} بخش تصفیه‌شده پنهان شد</span><span>فقط ناآشناها</span></div>` : ''}
        ${zr.blocks.map(b => {
            if (hideMastered && b.mastered) return '';
            let html = b.html ? b.html : esc(b.text);
            if (!isEdit && !b.html) {
                if (b.gold) html = `<span class="hl-gold">${html}</span>`;
                else if (b.coral) html = `<span class="hl-coral">${html}</span>`;
                else if (b.mahak) html = `<span class="hl-mahak">${html}</span>`;
            }
            const chips = [];
            if (b.mastered) chips.push(`<span class="zr-chip good">✓ تصفیه‌شده</span>`);
            if (b.coral) chips.push(`<span class="zr-chip coral">گُنگ</span>`);
            if (b.mahak) chips.push(`<span class="zr-chip mahak">در صف محک</span>`);
            const pins = (b.pins || []).map(p => `<div class="zr-pin" data-pin="${esc(p.id)}"><div class="zr-pin-head"><span>${esc(p.title)}</span><span>▾</span></div><div class="zr-pin-body">${esc(p.body)}</div></div>`).join('');
            return `<article class="zr-block type-${esc(b.type)} ${b.mastered ? 'is-mastered' : ''} ${b.gold ? 'has-gold' : ''}" data-bid="${esc(b.id)}">
                ${chips.length ? `<div class="zr-badge-row">${chips.join('')}</div>` : ''}
                <div class="zr-editable" contenteditable="${isEdit ? 'true' : 'false'}" inputmode="${isEdit ? 'text' : 'none'}" data-ebid="${esc(b.id)}">${html}</div>
                ${pins}
            </article>`;
        }).join('')}
    </div>`;

    if (isEdit) {
        body.querySelectorAll('.zr-editable').forEach(el => {
            el.addEventListener('contextmenu', e => e.preventDefault());
            el.onfocus = () => {
                zr.activeBlockId = el.dataset.ebid;
                syncKeyboardOffset();
            };
            el.onblur = () => setTimeout(syncKeyboardOffset, 120);
            el.addEventListener('mouseup', () => {
                captureSelectionInfo();
                setTimeout(applyArmedFormatsToSelection, 0);
            });
            el.addEventListener('touchend', () => {
                captureSelectionInfo();
                setTimeout(applyArmedFormatsToSelection, 40);
            });
            el.oninput = () => {
                const blk = zr.blocks.find(x => x.id === el.dataset.ebid);
                if (blk) {
                    blk.text = el.textContent;
                    blk.html = el.innerHTML;
                    persistNote();
                }
            };
        });
    } else {
        const handleZharfaSelection = async () => {
            if (zr.zTool === 'browse') return;
            const sel = window.getSelection();
            if (!sel || !sel.rangeCount) return;
            const range = sel.getRangeAt(0);
            if (range.collapsed) return;
            const node = range.commonAncestorContainer.nodeType === 1
                ? range.commonAncestorContainer
                : range.commonAncestorContainer.parentElement;
            const editable = node?.closest?.('.zr-editable');
            if (!editable) return;
            const blk = zr.blocks.find(x => x.id === editable.dataset.ebid);
            const selectedText = range.toString().trim();
            if (!selectedText || !blk) return;

            if (zr.zTool === 'marker') {
                const cls = zr.markerColor === 'gold' ? 'hl-gold' : 'hl-coral';
                const anc = range.commonAncestorContainer.nodeType === 1
                    ? range.commonAncestorContainer
                    : range.commonAncestorContainer.parentElement;
                const existingHl = anc?.closest?.(`.${cls}`);
                if (existingHl) {
                    const parent = existingHl.parentNode;
                    while (existingHl.firstChild) parent.insertBefore(existingHl.firstChild, existingHl);
                    parent.removeChild(existingHl);
                    blk.html = editable.innerHTML;
                    blk.text = editable.textContent;
                    blk.gold = Boolean(editable.querySelector('.hl-gold'));
                    blk.coral = Boolean(editable.querySelector('.hl-coral'));
                    persistNote();
                    updateNoteProgress();
                    sel.removeAllRanges();
                    showToast('هایلایت برداشته شد');
                } else {
                    if (zr.markerColor === 'gold') blk.gold = true;
                    else blk.coral = true;
                    zr.sessionStats.highlights++;
                    wrapRangeAnimated(range, editable, blk, cls);
                    updateNoteProgress();
                    sel.removeAllRanges();
                    showToast(zr.markerColor === 'gold' ? 'هایلایت طلایی ثبت شد' : 'هایلایت گُنگ ثبت شد');
                }
            } else if (zr.zTool === 'mahak') {
                zr.sessionStats.mahak++;
                blk.mahak = true;
                wrapRangeAnimated(range, editable, blk, 'zr-glass-mahak');
                updateNoteProgress();
                sel.removeAllRanges();
                await addMahakQueueItem({ id: `mq_${Date.now()}`, noteId: zr.noteId, text: selectedText });
                await syncMahakCount();
                showToast('در کادر شیشه‌ای به محک اضافه شد');
            } else if (zr.zTool === 'summary') {
                zr.sessionStats.summaries++;
                wrapRangeAnimated(range, editable, blk, 'zr-glass-summary');
                sel.removeAllRanges();
                openVinaSheet({ kind: 'text', text: selectedText, blockId: blk.id, autoPrompt: 'خلاصه ۳ خطی' });
            }
        };
        body.querySelectorAll('.zr-editable').forEach(el => {
            el.addEventListener('mouseup', () => setTimeout(handleZharfaSelection, 10));
            el.addEventListener('touchend', () => setTimeout(handleZharfaSelection, 50));
            // سیگنال ۳: دبل‌تب برای تیک دستی «خوانده شد»
            el.addEventListener('dblclick', () => {
                if (zr.zTool !== 'browse') return;
                const blk = zr.blocks.find(x => x.id === el.dataset.ebid);
                if (!blk) return;
                blk.mastered = !blk.mastered;
                el.closest('.zr-block')?.classList.toggle('is-mastered', blk.mastered);
                updateNoteProgress();
                persistNote();
                showToast(blk.mastered ? 'بخش تیک خوانده‌شد گرفت' : 'تیک خوانده‌شد برداشته شد');
            });
        });
        // سیگنال ۲: تشخیص خودکار ماندن روی پاراگراف (dwell)
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(entries => {
                entries.forEach(en => {
                    if (!en.isIntersecting) return;
                    const blk = zr.blocks.find(x => x.id === en.target.dataset.bid);
                    if (!blk || blk.mastered) return;
                    setTimeout(() => {
                        if (en.target.isConnected && !blk.mastered) {
                            blk.seen = true;
                        }
                    }, 2200);
                });
            }, { threshold: 0.65 });
            body.querySelectorAll('.zr-block').forEach(el => io.observe(el));
        }
        // حالت اسلایدی ورق‌زدن چپ/راست
        const prefs = getVijarPrefs();
        if (prefs?.readingMode === 'slide' && zr.blocks.length > 1) {
            let slideIdx = Math.min(zr.slideIdx || 0, zr.blocks.length - 1);
            const allEls = [...body.querySelectorAll('.zr-block')];
            const showSlide = () => {
                allEls.forEach((el, i) => {
                    el.style.display = i === slideIdx ? '' : 'none';
                    if (i === slideIdx) el.style.animation = 'noteCardIn 0.26s ease both';
                });
                zr.slideIdx = slideIdx;
            };
            showSlide();
            let sx = 0;
            const scEl = $('zrScroll');
            scEl.ontouchstart = e => { sx = e.touches[0].clientX; };
            scEl.ontouchend = e => {
                const dx = e.changedTouches[0].clientX - sx;
                if (Math.abs(dx) < 55) return;
                if (dx > 0 && slideIdx < allEls.length - 1) { slideIdx++; showSlide(); }
                else if (dx < 0 && slideIdx > 0) { slideIdx--; showSlide(); }
            };
        }
    }
    body.querySelectorAll('[data-pin]').forEach(p => { p.onclick = e => { e.stopPropagation(); p.classList.toggle('collapsed'); }; });
}

async function applyZharfaTool(blk) {
    if (zr.zTool === 'marker') {
        if (zr.markerColor === 'gold') { blk.gold = !blk.gold; if (blk.gold) { blk.coral = false; zr.sessionStats.highlights++; } }
        else { blk.coral = !blk.coral; if (blk.coral) { blk.gold = false; zr.sessionStats.highlights++; } }
        await persistNote(); renderReader();
    } else if (zr.zTool === 'mahak') {
        blk.mahak = !blk.mahak;
        if (blk.mahak) { zr.sessionStats.mahak++; await addMahakQueueItem({ id: `mq_${Date.now()}`, noteId: zr.noteId, text: blk.text }); }
        await syncMahakCount(); await persistNote(); renderReader();
        showToast(blk.mahak ? 'به صف آفلاین محک اضافه شد' : 'از صف محک حذف شد');
    } else if (zr.zTool === 'summary') {
        zr.sessionStats.summaries++;
        openVinaSheet({ kind: 'text', text: blk.text, blockId: blk.id, autoPrompt: 'خلاصه ۳ خطی' });
    }
}

function renderPdfNote() {
    const body = $('zrBody');
    const note = NOTES.find(n => n.id === zr.noteId);
    const pdfUrl = note?.pdfUrl || '';
    body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:10px;">
            <label class="btn" style="height:38px;cursor:pointer;font-size:12px;">
                انتخاب فایل PDF از گوشی / سیستم
                <input type="file" accept="application/pdf" id="zrPdfFileInp" class="hidden">
            </label>
            ${pdfUrl
                ? `<iframe src="${esc(pdfUrl)}" style="width:100%;height:calc(100vh - 230px);min-height:460px;border:1px solid var(--border-strong);border-radius:16px;background:#fff;" title="PDF"></iframe>`
                : `<div style="padding:28px 18px;border:1px dashed var(--border-strong);border-radius:18px;text-align:center;color:var(--text-muted);font-size:12.5px;line-height:1.9;">فایل PDF را انتخاب کنید تا دقیقاً داخل همین نمایشگر باز شود.</div>`
            }
        </div>`;
    const inp = $('zrPdfFileInp');
    if (inp) {
        inp.onchange = e => {
            const f = e.target.files?.[0];
            if (!f || !note) return;
            note.pdfUrl = URL.createObjectURL(f);
            note.title = f.name.replace(/\.pdf$/i, '') || note.title;
            renderPdfNote();
            showToast('فایل PDF بارگذاری شد');
        };
    }
}

function renderImageNote() {
    const body = $('zrBody');
    const lassoOn = zr.mode === 'zharfa' && zr.zTool !== 'browse';
    body.innerHTML = `
        <div class="hw-top-bar">
            <div class="hw-pills">
                <button type="button" class="hw-pill ${zr.hwFilter === 'ink' ? 'active' : ''}" data-hwf="ink">جوهر شفاف</button>
                <button type="button" class="hw-pill ${zr.hwFilter === 'clean' ? 'active' : ''}" data-hwf="clean">اسکن تمیز</button>
                <button type="button" class="hw-pill ${zr.hwFilter === 'orig' ? 'active' : ''}" data-hwf="orig">عکس اصلی</button>
            </div>
            <button type="button" class="hw-upload-pill" id="zrUploadBtn">تست عکس واقعی</button>
        </div>
        <div class="canvas-stage">
            <canvas id="hwDisplayCanvas"></canvas>
            <canvas id="hwOverlayCanvas" class="${lassoOn ? 'lasso-on' : ''}"></canvas>
        </div>
        <div class="hw-hint">${lassoOn ? 'دور بخش موردنظر دایره بکش تا انتخاب شود' : 'برای انتخاب دایره‌ای، یکی از ابزارهای نوار پایین را بزن'}</div>`;
    _displayCanvas = $('hwDisplayCanvas');
    applyInkFilter(_displayCanvas, _rawPhoto || rawCanvases.hw1, zr.hwFilter === 'orig' ? 'original' : zr.hwFilter, 174, state.theme);
    body.querySelectorAll('[data-hwf]').forEach(b => { b.onclick = () => { zr.hwFilter = b.dataset.hwf; persistNote(); renderImageNote(); }; });
    $('zrUploadBtn').onclick = () => ensureUploadInput().click();
    drawOverlay();
    if (lassoOn) bindLasso();
}

function drawOverlay(pts = []) {
    const ov = $('hwOverlayCanvas');
    if (!ov || !_displayCanvas) return;
    ov.width = _displayCanvas.width; ov.height = _displayCanvas.height;
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, ov.width, ov.height);
    if (zr.mode === 'zharfa' && zr.filter === 'xray') { ctx.fillStyle = 'rgba(4,9,22,0.72)'; ctx.fillRect(0, 0, ov.width, ov.height); }
    zr.hwRegions.forEach(r => {
        ctx.save();
        const x = r.x * ov.width, y = r.y * ov.height, w = r.w * ov.width, h = r.h * ov.height;
        ctx.fillStyle = r.color === 'gold' ? 'rgba(245,158,11,0.24)' : r.color === 'coral' ? 'rgba(251,146,60,0.22)' : 'rgba(56,189,248,0.16)';
        ctx.strokeStyle = r.color === 'gold' ? '#f59e0b' : r.color === 'coral' ? '#fb923c' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h); ctx.fillRect(x, y, w, h);
        ctx.restore();
    });
    if (pts.length > 1) {
        ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y)); ctx.stroke(); ctx.restore();
    }
}

function bindLasso() {
    const ov = $('hwOverlayCanvas');
    let drawing = false, pts = [];
    const pt = e => { const r = ov.getBoundingClientRect(); return { x: (e.clientX - r.left) * (ov.width / r.width), y: (e.clientY - r.top) * (ov.height / r.height) }; };
    ov.onpointerdown = e => { drawing = true; pts = [pt(e)]; ov.setPointerCapture(e.pointerId); };
    ov.onpointermove = e => { if (!drawing) return; pts.push(pt(e)); drawOverlay(pts); };
    ov.onpointerup = async () => {
        if (!drawing) return; drawing = false;
        if (pts.length < 4) { drawOverlay(); return; }
        const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
        const minX = Math.max(0, Math.min(...xs) - 8), minY = Math.max(0, Math.min(...ys) - 8);
        const bw = Math.max(40, Math.min(ov.width, Math.max(...xs) + 8) - minX);
        const bh = Math.max(30, Math.min(ov.height, Math.max(...ys) + 8) - minY);
        const crop = document.createElement('canvas'); crop.width = bw; crop.height = bh;
        crop.getContext('2d').drawImage(_displayCanvas, minX, minY, bw, bh, 0, 0, bw, bh);
        const cropUrl = crop.toDataURL('image/png');
        zr.hwRegions.push({ x: minX / ov.width, y: minY / ov.height, w: bw / ov.width, h: bh / ov.height, color: zr.zTool === 'marker' ? zr.markerColor : 'accent' });
        if (zr.zTool === 'mahak') { zr.sessionStats.mahak++; await addMahakQueueItem({ id: `mq_${Date.now()}`, noteId: zr.noteId, cropUrl }); await syncMahakCount(); }
        if (zr.zTool === 'summary') { zr.sessionStats.summaries++; openVinaSheet({ kind: 'image', cropUrl, autoPrompt: 'خلاصه ۳ خطی' }); }
        await persistNote(); renderReader();
    };
}

function handleEditTool(t) {
    const liveInfo = getEditorSelection();
    const info = (liveInfo && !liveInfo.range.collapsed) ? liveInfo : (_savedSelInfo || liveInfo);
    const blk = info?.blk || zr.blocks.find(b => b.id === zr.activeBlockId) || zr.blocks[0];

    if (t === 'bold' || t === 'underline') {
        if (info && info.range && !info.range.collapsed) {
            const sel = window.getSelection();
            if (sel) { sel.removeAllRanges(); sel.addRange(info.range); }
            wrapRangeAnimated(info.range, info.editable, info.blk, t === 'bold' ? 'ed-bold' : 'ed-underline');
            _savedSelInfo = null;
            showToast(t === 'bold' ? 'بولد با انیمیشن اعمال شد' : 'زیرخط با انیمیشن کشیده شد');
        } else {
            if (zr.activeEditFormats.has(t)) zr.activeEditFormats.delete(t);
            else zr.activeEditFormats.add(t);
            showToast(zr.activeEditFormats.has(t)
                ? (t === 'bold' ? 'بولد آماده است • متن را انتخاب کن' : 'زیرخط آماده است • متن را انتخاب کن')
                : (t === 'bold' ? 'بولد غیرفعال شد' : 'زیرخط غیرفعال شد'));
        }
        $('screenReader').querySelectorAll('[data-etool]').forEach(b => {
            if (b.dataset.etool === 'bold' || b.dataset.etool === 'underline') {
                b.classList.toggle('active', zr.activeEditFormats.has(b.dataset.etool));
            }
        });
    } else if (t === 'color') {
        captureSelectionInfo();
        zr.colorPickerOpen = !zr.colorPickerOpen;
        const cBtn = document.querySelector('.zr-edit-btn[data-etool="color"]');
        if (cBtn) cBtn.classList.toggle('active', zr.colorPickerOpen || Boolean(zr.activeTextColor));
        syncSubPill();
    } else if ((t === 'bullet' || t === 'callout') && blk) {
        const hasSelection = Boolean(info && info.range && !info.range.collapsed);
        const atStart = Boolean(liveInfo && liveInfo.range.collapsed && isCaretAtBlockStart(liveInfo.editable, liveInfo.range));
        if (!hasSelection && !atStart) {
            showToast('برای لیست یا نقل‌قول، نشانگر را اول خط بگذار یا متن را انتخاب کن');
            return;
        }
        if (hasSelection) {
            const fullText = (info.editable?.textContent || '').trim();
            const selText = info.range.toString().trim();
            if (selText && selText.length < fullText.length) {
                const wrapper = document.createElement('div');
                wrapper.className = t === 'bullet' ? 'ed-line-bullet' : 'ed-line-quote';
                try {
                    const frag = info.range.extractContents();
                    wrapper.appendChild(frag);
                    info.range.insertNode(wrapper);
                    blk.html = info.editable.innerHTML;
                    blk.text = info.editable.textContent;
                    _savedSelInfo = null;
                    window.getSelection()?.removeAllRanges();
                    persistNote();
                    showToast(t === 'bullet' ? 'نقطه روی خط انتخاب‌شده قرار گرفت' : 'خط انتخاب‌شده نقل‌قول شد');
                    return;
                } catch { /* fallback below */ }
            }
        }
        blk.type = blk.type === t ? 'p' : t;
        const article = document.querySelector(`.zr-block[data-bid="${blk.id}"]`);
        if (article) {
            article.classList.toggle('type-bullet', blk.type === 'bullet');
            article.classList.toggle('type-callout', blk.type === 'callout');
        }
        if (info?.editable) {
            blk.html = info.editable.innerHTML;
            blk.text = info.editable.textContent;
        }
        $('screenReader').querySelectorAll('[data-etool="bullet"],[data-etool="callout"]').forEach(b => {
            b.classList.toggle('active', blk.type === b.dataset.etool);
        });
        persistNote();
    } else if (t === 'camera') {
        openSheet(`<h3 style="margin:0;font-size:15px;">تصویر دست‌نویس</h3><button type="button" class="btn btn-primary" id="zrUpBtn">انتخاب عکس واقعی</button><button type="button" class="btn" id="zrHwBtn">نمایش نمونه دست‌نویس</button>`);
        $('zrUpBtn').onclick = () => { closeSheet(); ensureUploadInput().click(); };
        $('zrHwBtn').onclick = () => { closeSheet(); zr.noteType = 'image'; renderReader(); };
        return;
    }
}

function openVinaSheet(ctx = {}) {
    const chips = zr.mode === 'edit' ? ['مرتب‌سازی و تیتربندی', 'خلاصه کوتاه'] : ['با مثال ساده توضیح بده', 'نکته امتحانی‌ش چیه؟'];
    openSheet(`
        <div class="soha-intro-row">
            <img src="src/assets/soha-character.png" alt="سُها" class="soha-sheet-img">
            <div class="soha-bubble">
                سلام، من سُهام! ✨<br>
                نامم از ستاره‌ای کم‌نور در دُبّ اکبر اومده که منجمان ایرانی اون رو در تاریخ نجوم ثبت و ماندگار کردن؛ ستاره‌ای ریز که محکِ تیزبینی بود. حالا همین دقت رو آوردم توی ویژار تا میان شلوغیِ جزوه‌ها و یادداشت‌هات، نکات طلایی رو برات شکار کنم.<br>
                <strong>از کدوم مبحث یا جزوه شروع کنیم؟</strong>
            </div>
        </div>
        ${ctx.cropUrl ? `<div class="ctx-preview"><img src="${ctx.cropUrl}" alt=""></div>` : (ctx.text ? `<div class="ctx-preview">${esc(ctx.text.slice(0, 140))}</div>` : '')}
        <div class="chips-wrap">${chips.map(c => `<button type="button" class="q-chip" data-qp="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="soha-ask-row">
            <input type="text" class="soha-ask-input" id="vnInp" placeholder="پیامت برای سُها...">
            <button type="button" class="soha-send-btn" id="vnSendBtn" aria-label="ارسال">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
        </div>
        <div id="vnReplySlot"></div>`);
    const send = async q => {
        if (!q.trim()) return;
        $('vnReplySlot').innerHTML = `<div class="vina-reply-box"><div id="vnStreamTxt" style="min-height:20px;"></div><button type="button" class="btn hidden" id="vnPinBtn" style="height:34px;font-size:11px;align-self:flex-start;">سنجاق به جزوه</button></div>`;
        const txtEl = $('vnStreamTxt');
        try {
            const reply = await askVinaService({
                prompt: q,
                contextText: ctx.text || '',
                mode: zr.mode,
                imageDataUrl: ctx.cropUrl || null,
                onChunk: partial => {
                    if (txtEl) txtEl.textContent = partial;
                }
            });
            const pinBtn = $('vnPinBtn');
            if (pinBtn) {
                pinBtn.classList.remove('hidden');
                pinBtn.onclick = async () => {
                    const target = zr.blocks.find(b => b.id === ctx.blockId) || zr.blocks[0];
                    if (target) { target.pins = target.pins || []; target.pins.push({ id: `pv_${Date.now()}`, title: 'یادداشت سُها', body: reply }); await persistNote(); }
                    closeSheet(); renderReader(); showToast('روی جزوه سنجاق شد');
                };
            }
        } catch (err) {
            if (txtEl) txtEl.textContent = err.message || 'خطا در ارتباط با سُها. دوباره تلاش کن.';
        }
    };
    $('sheetPanel').querySelectorAll('[data-qp]').forEach(b => b.onclick = () => send(b.dataset.qp));
    $('vnSendBtn').onclick = () => send($('vnInp').value);
    $('vnInp').onkeydown = e => { if (e.key === 'Enter') send($('vnInp').value); };
    if (ctx.autoPrompt) send(ctx.autoPrompt);
}

export function openAiSheet(note, topic) { openVinaSheet({ kind: 'text', text: `${note.title} — ${topic}` }); }
