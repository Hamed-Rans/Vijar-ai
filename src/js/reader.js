/* ویرایش جزوه، شیت آماده‌سازی ژرفا، اتاق مطالعه ژرفا، تایمر، قفل ۳ ثانیه‌ای و داک دو جزیره‌ای وینا */
import { $, toFa, esc, showToast, openSheet, closeSheet } from './utils.js';
import { NOTES, state } from './state.js';
import { rawCanvases, applyInkFilter } from './ink.js';
import { renderMahak } from './mahak.js';
import { saveNoteRecord, loadNoteRecord, addMahakQueueItem, listMahakQueue } from './storage.js';
import { vinaSVG, askVinaService } from './vina-service.js';

const PREFS_KEY = 'vijar_zharfa_prefs_v1';
let savedPrefs = { filter: 'all', timeMode: '25', customMin: 30, lock: true };
try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) savedPrefs = { ...savedPrefs, ...JSON.parse(raw) };
} catch { /* ignore */ }

const zr = {
    noteId: null,
    mode: 'edit',          // 'edit' | 'zharfa'
    noteType: 'text',      // 'text' | 'image'
    prepFilter: savedPrefs.filter,
    prepTimeMode: savedPrefs.timeMode, // 'none' | '15' | '25' | '45' | 'custom'
    prepCustomMin: savedPrefs.customMin,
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
let _armedSelectionRange = null;
let _lastReaderSelectionRange = null;
let _selectionToolPointerDown = false;
let _selectionApplyTimer = null;
let _selectionApplyRAF = null;
let _selectionGestureActive = false;
let _selectionHandlersBound = false;
let _keyboardDockBound = false;

function persistPrefs() {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify({
            filter: zr.prepFilter,
            timeMode: zr.prepTimeMode,
            customMin: zr.prepCustomMin,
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
    await saveNoteRecord({ id: zr.noteId, noteType: zr.noteType, hwFilter: zr.hwFilter, blocks: zr.blocks, hwRegions: zr.hwRegions });
}

function sanitizeEditorHtml(html) {
    const template = document.createElement('template');
    template.innerHTML = String(html || '');
    const allowed = new Set(['B', 'STRONG', 'U', 'BR', 'DIV', 'P']);
    const inlineClasses = new Set(['zr-inline-bullet', 'zr-inline-quote']);
    const clean = parent => {
        [...parent.childNodes].forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) return;
            if (node.nodeType !== Node.ELEMENT_NODE) { node.remove(); return; }
            clean(node);
            if (node.tagName === 'SPAN') {
                const className = [...node.classList].find(name => inlineClasses.has(name));
                if (!className) {
                    node.replaceWith(...node.childNodes);
                    return;
                }
                [...node.attributes].forEach(attr => node.removeAttribute(attr.name));
                node.className = className;
                return;
            }
            if (!allowed.has(node.tagName)) {
                node.replaceWith(...node.childNodes);
                return;
            }
            [...node.attributes].forEach(attr => node.removeAttribute(attr.name));
        });
    };
    clean(template.content);
    return template.innerHTML;
}

function saveEditableBlock(el) {
    const blk = zr.blocks.find(x => x.id === el.dataset.ebid);
    if (!blk) return;
    blk.html = sanitizeEditorHtml(el.innerHTML);
    blk.text = el.innerText || el.textContent || '';
    void persistNote();
}

function rangeEditors(range) {
    const body = $('zrBody');
    if (!body) return [];
    const editableAt = node => {
        const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        return element?.closest('.zr-editable');
    };
    const start = editableAt(range.startContainer);
    const end = editableAt(range.endContainer);
    const all = [...body.querySelectorAll('.zr-editable')];
    const startIndex = all.indexOf(start);
    const endIndex = all.indexOf(end);
    if (startIndex >= 0 && endIndex >= 0) return all.slice(Math.min(startIndex, endIndex), Math.max(startIndex, endIndex) + 1);
    return [];
}

function getCurrentOrSavedReaderRange() {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.rangeCount) {
        const current = selection.getRangeAt(0).cloneRange();
        if (rangeEditors(current).length) {
            _lastReaderSelectionRange = current.cloneRange();
            return current;
        }
    }
    if (_lastReaderSelectionRange && rangeEditors(_lastReaderSelectionRange).length) {
        return _lastReaderSelectionRange.cloneRange();
    }
    return null;
}

function selectedTextNodes(editor, range) {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.nodeValue?.length) continue;
        try { if (range.intersectsNode(node)) nodes.push(node); } catch { /* ignore stale nodes */ }
    }
    return nodes;
}

function applyInlineToolToSelection(format, range) {
    const selection = window.getSelection();
    if (!selection) return range;
    selection.removeAllRanges();
    selection.addRange(range.cloneRange());
    if (format === 'bold') {
        document.execCommand('bold', false, null);
        return selection.rangeCount ? selection.getRangeAt(0).cloneRange() : range;
    }

    // Underline is wrapped explicitly: some mobile engines leave execCommand's
    // collapsed-caret state on and fail to underline the later selected range.
    const editor = rangeEditors(range)[0];
    if (!editor) return range;
    const texts = selectedTextNodes(editor, range);
    const alreadyUnderlined = texts.length > 0 && texts.every(node => node.parentElement?.closest('u'));
    if (alreadyUnderlined) {
        document.execCommand('underline', false, null);
        return selection.rangeCount ? selection.getRangeAt(0).cloneRange() : range;
    }

    const activeRange = selection.getRangeAt(0);
    const contents = activeRange.extractContents();
    const underline = document.createElement('u');
    underline.append(contents);
    activeRange.insertNode(underline);
    const restoredRange = document.createRange();
    restoredRange.selectNodeContents(underline);
    selection.removeAllRanges();
    selection.addRange(restoredRange);
    return restoredRange.cloneRange();
}

function animateInlineFormat(el, range, format) {
    const selector = format === 'bold' ? 'b, strong' : 'u';
    const revealClass = format === 'bold' ? 'zr-bold-reveal' : 'zr-underline-reveal';
    const activeClass = format === 'bold' ? 'is-bold' : 'is-underlined';
    el.querySelectorAll(selector).forEach(node => {
        if (node.classList.contains(revealClass)) return;
        if (range) {
            try { if (!range.intersectsNode(node)) return; } catch { return; }
        }
        node.classList.add(revealClass);
        void node.offsetWidth;
        requestAnimationFrame(() => node.classList.add(activeClass));
    });
}

function rangeStartsAtSentenceStart(editor, range) {
    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(editor);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const prefix = beforeRange.toString();
    const lastBoundary = Math.max(
        prefix.lastIndexOf('.'), prefix.lastIndexOf('!'), prefix.lastIndexOf('?'),
        prefix.lastIndexOf('؟'), prefix.lastIndexOf('۔'),
        prefix.lastIndexOf('\n'), prefix.lastIndexOf('\r')
    );
    const textAfterBoundary = prefix.slice(lastBoundary + 1);
    return /^[\s"'“”‘’«»([{]*$/u.test(textAfterBoundary);
}

function removeSelectedBullet(editor, range) {
    const wrappers = [...new Set(selectedTextNodes(editor, range)
        .map(node => node.parentElement?.closest('span.zr-inline-bullet'))
        .filter(Boolean))];
    if (!wrappers.length) return false;
    wrappers.forEach(wrapper => wrapper.replaceWith(...wrapper.childNodes));
    saveEditableBlock(editor);
    return true;
}

function applySelectedSnippetTool(tool, range) {
    const editors = rangeEditors(range);
    if (editors.length !== 1) return null;
    const editor = editors[0];
    const className = tool === 'bullet' ? 'zr-inline-bullet' : 'zr-inline-quote';
    const textNodes = selectedTextNodes(editor, range);
    if (!textNodes.length) return null;

    // Do not nest duplicate decorations if the same selected fragment is clicked twice.
    const existing = textNodes.map(node => node.parentElement?.closest(`span.${className}`));
    if (existing.every(Boolean) && existing.every(node => node === existing[0])) {
        return { editor, range, alreadyApplied: true };
    }

    const selection = window.getSelection();
    if (!selection) return null;
    selection.removeAllRanges();
    selection.addRange(range.cloneRange());
    const activeRange = selection.getRangeAt(0);
    const selectedContents = activeRange.extractContents();
    const wrapper = document.createElement('span');
    wrapper.className = className;
    wrapper.append(selectedContents);
    activeRange.insertNode(wrapper);

    const appliedRange = document.createRange();
    appliedRange.selectNodeContents(wrapper);
    selection.removeAllRanges();
    selection.addRange(appliedRange);
    saveEditableBlock(editor);
    return { editor, range: appliedRange, alreadyApplied: false };
}

function hasArmedEditorTools() {
    return zr.activeEditFormats.has('bold') || zr.activeEditFormats.has('underline');
}

function updateEditToolButtons() {
    document.querySelectorAll('#screenReader [data-etool]').forEach(button => {
        const tool = button.dataset.etool;
        const active = zr.activeEditFormats.has(tool);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
}

function applyArmedEditorTools() {
    if (zr.mode !== 'edit' || !hasArmedEditorTools() || !_armedSelectionRange) return;
    const range = _armedSelectionRange.cloneRange();
    const editors = rangeEditors(range);
    const selection = window.getSelection();
    if (!selection) return;

    clearTimeout(_selectionApplyTimer);
    cancelAnimationFrame(_selectionApplyRAF);
    _selectionApplyTimer = null;
    _selectionApplyRAF = null;
    for (const format of ['bold', 'underline']) {
        if (!zr.activeEditFormats.has(format) || !editors.length) continue;
        const formattedRange = applyInlineToolToSelection(format, range);
        editors.forEach(editor => animateInlineFormat(editor, formattedRange, format));
        zr.activeEditFormats.delete(format);
    }
    editors.forEach(saveEditableBlock);
    _armedSelectionRange = null;
    updateEditToolButtons();
    showToast('قالب‌بندی اعمال شد');
}

function scheduleArmedEditorSelection() {
    clearTimeout(_selectionApplyTimer);
    cancelAnimationFrame(_selectionApplyRAF);
    _selectionApplyRAF = null;
    _selectionApplyTimer = setTimeout(applyArmedEditorTools, 55);
}

function bindSelectionBehavior() {
    if (_selectionHandlersBound) return;
    _selectionHandlersBound = true;
    document.addEventListener('selectionchange', () => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || !selection.rangeCount) {
            if (!_selectionToolPointerDown) _lastReaderSelectionRange = null;
            return;
        }
        const range = selection.getRangeAt(0);
        const editors = rangeEditors(range);
        if (!editors.length || zr.mode !== 'edit') return;
        _lastReaderSelectionRange = range.cloneRange();
        if (hasArmedEditorTools()) {
            _armedSelectionRange = range.cloneRange();
            if (!_selectionGestureActive) scheduleArmedEditorSelection();
        }
    });

    // Capture the selection before the toolbar can take focus or the browser collapses it.
    document.addEventListener('pointerdown', event => {
        const target = event.target instanceof Element ? event.target : event.target.parentElement;
        _selectionToolPointerDown = Boolean(target?.closest('[data-etool]'));
        const selection = window.getSelection();
        if (_selectionToolPointerDown && selection && !selection.isCollapsed && selection.rangeCount) {
            const range = selection.getRangeAt(0);
            if (rangeEditors(range).length) _lastReaderSelectionRange = range.cloneRange();
        } else if (!_selectionToolPointerDown && target?.closest('.zr-editable') && (!selection || selection.isCollapsed)) {
            _lastReaderSelectionRange = null;
        }
        if (zr.mode === 'edit' && hasArmedEditorTools()) _selectionGestureActive = true;
    }, true);
    const finishSelectionGesture = () => {
        if (!_selectionGestureActive) return;
        _selectionGestureActive = false;
        if (_armedSelectionRange) {
            clearTimeout(_selectionApplyTimer);
            _selectionApplyTimer = null;
            cancelAnimationFrame(_selectionApplyRAF);
            _selectionApplyRAF = requestAnimationFrame(applyArmedEditorTools);
        }
    };
    document.addEventListener('pointerup', finishSelectionGesture, true);
    document.addEventListener('pointercancel', finishSelectionGesture, true);
}

function bindKeyboardDock() {
    if (_keyboardDockBound) return;
    _keyboardDockBound = true;
    const update = () => {
        const reader = $('screenReader');
        if (!reader || reader.classList.contains('hidden')) return;
        const viewport = window.visualViewport;
        const active = document.activeElement;
        const typingFocus = active?.matches('input, textarea, [contenteditable="true"]');
        let inset = 0;
        if (viewport && typingFocus) {
            const visibleBottom = viewport.offsetTop + viewport.height;
            inset = Math.max(0, reader.getBoundingClientRect().bottom - visibleBottom);
        }
        reader.style.setProperty('--zr-keyboard-inset', `${Math.round(inset)}px`);
        reader.classList.toggle('zr-keyboard-open', inset > 0);
    };
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update, true);
    document.addEventListener('focusout', () => setTimeout(update, 80), true);
    update();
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
    zr.activeEditFormats.clear();
    _armedSelectionRange = null;
    _lastReaderSelectionRange = null;
    _selectionToolPointerDown = false;
    clearTimeout(_selectionApplyTimer);
    cancelAnimationFrame(_selectionApplyRAF);
    _selectionApplyTimer = null;
    _selectionApplyRAF = null;
    zr.noteType = note.type === 'handwritten' ? 'image' : 'text';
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
    clearInterval(zr.timerInterval);
    zr.activeEditFormats.clear();
    _armedSelectionRange = null;
    _lastReaderSelectionRange = null;
    _selectionToolPointerDown = false;
    clearTimeout(_selectionApplyTimer);
    cancelAnimationFrame(_selectionApplyRAF);
    _selectionApplyTimer = null;
    _selectionApplyRAF = null;
    zr.mode = 'edit';
    zr.hasTimer = false;
    zr.lockActive = false;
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
function openPrepSheet() {
    const draw = () => {
        const isCustom = zr.prepTimeMode === 'custom';
        openSheet(`
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <h3 style="margin:0;font-size:15.5px;">آماده‌سازی ژرفا</h3>
                <button type="button" class="zr-icon-btn" id="zrClosePrepBtn" aria-label="بستن">×</button>
            </div>
            <div>
                <div class="zr-pop-label">چی بخونم؟</div>
                <div class="prep-filter-grid">
                    <button type="button" class="prep-pill-card ${zr.prepFilter === 'all' ? 'active' : ''}" data-pf="all"><span>همه جزوه</span></button>
                    <button type="button" class="prep-pill-card ${zr.prepFilter === 'unknown' ? 'active' : ''}" data-pf="unknown"><span>فقط ناآشناها</span></button>
                    <button type="button" class="prep-pill-card ${zr.prepFilter === 'xray' ? 'active' : ''}" data-pf="xray"><span>مرور برق‌آسا</span></button>
                </div>
            </div>
            <div>
                <div class="zr-pop-label">زمان مطالعه</div>
                <div class="prep-time-row">
                    <button type="button" class="time-chip ${zr.prepTimeMode === 'none' ? 'active' : ''}" data-pt="none">بدون تایمر</button>
                    <button type="button" class="time-chip ${zr.prepTimeMode === '15' ? 'active' : ''}" data-pt="15">۱۵ دقیقه</button>
                    <button type="button" class="time-chip ${zr.prepTimeMode === '25' ? 'active' : ''}" data-pt="25">۲۵ دقیقه</button>
                    <button type="button" class="time-chip ${zr.prepTimeMode === '45' ? 'active' : ''}" data-pt="45">۴۵ دقیقه</button>
                    <button type="button" class="time-chip ${isCustom ? 'active' : ''}" data-pt="custom">دلخواه</button>
                </div>
                ${isCustom ? `
                    <div class="custom-slider-box">
                        <div class="custom-slider-val" id="zrCustomVal">${toFa(zr.prepCustomMin)} دقیقه</div>
                        <input type="range" id="zrCustomSlider" min="5" max="90" step="5" value="${zr.prepCustomMin}" style="width:100%;accent-color:var(--accent);">
                    </div>` : ''}
            </div>
            <div class="lock-card">
                <div>
                    <div style="font-size:13px;font-weight:700;">قفل خروج ۳ ثانیه‌ای</div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">جلوگیری از خروج هیجانی وسط مطالعه</div>
                </div>
                <button type="button" class="ios-switch ${zr.prepLock ? 'on' : ''}" id="zrPrepLockBtn" aria-label="قفل تمرکز"></button>
            </div>
            <button type="button" class="btn btn-primary" id="zrStartBtn" style="height:46px;font-size:13.5px;">شروع ژرفا</button>
        `);
        $('zrClosePrepBtn').onclick = closeSheet;
        $('sheetPanel').querySelectorAll('[data-pf]').forEach(b => { b.onclick = () => { zr.prepFilter = b.dataset.pf; persistPrefs(); draw(); }; });
        $('sheetPanel').querySelectorAll('[data-pt]').forEach(b => { b.onclick = () => { zr.prepTimeMode = b.dataset.pt; persistPrefs(); draw(); }; });
        if ($('zrCustomSlider')) {
            $('zrCustomSlider').oninput = e => {
                zr.prepCustomMin = Number(e.target.value);
                $('zrCustomVal').textContent = `${toFa(zr.prepCustomMin)} دقیقه`;
                persistPrefs();
            };
        }
        $('zrPrepLockBtn').onclick = () => { zr.prepLock = !zr.prepLock; persistPrefs(); draw(); };
        $('zrStartBtn').onclick = () => { closeSheet(); enterZharfaSession(); };
    };
    draw();
}

function enterZharfaSession() {
    clearInterval(zr.timerInterval);
    zr.mode = 'zharfa';
    zr.filter = zr.prepFilter;
    zr.zTool = 'browse';
    zr.lockActive = zr.prepLock;
    zr.sessionStats = { highlights: 0, mahak: 0, summaries: 0 };

    if (zr.prepTimeMode === 'none') {
        zr.hasTimer = false;
        zr.totalSeconds = 0;
        zr.remainingSeconds = 0;
    } else {
        const mins = zr.prepTimeMode === 'custom' ? zr.prepCustomMin : Number(zr.prepTimeMode);
        zr.hasTimer = true;
        zr.totalSeconds = mins * 60;
        zr.remainingSeconds = mins * 60;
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
        <header class="zr-header zr-header-edit">
            <div class="zr-header-island zr-header-island-enter">
                <button type="button" class="zr-enter-btn" id="zrEnterBtn">ورود به ژرفا</button>
            </div>
            <div class="zr-header-island zr-header-island-title" title="${esc(note.title)}">
                <div class="zr-h-title">${esc(note.title)}</div>
                <button type="button" class="zr-icon-btn" id="zrBackBtn" aria-label="بازگشت">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M9 18l6-6-6-6"/></svg>
                </button>
            </div>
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

    const subPill = (!isEdit && zr.zTool === 'marker') ? `
        <div class="zr-marker-subpill">
            <button type="button" class="mk-btn gold ${zr.markerColor === 'gold' ? 'active' : ''}" data-mk="gold"><span class="mk-dot" style="background:#f59e0b;"></span>طلایی • برق‌آسا</button>
            <button type="button" class="mk-btn coral ${zr.markerColor === 'coral' ? 'active' : ''}" data-mk="coral"><span class="mk-dot" style="background:#fb923c;"></span>نارنجی • گنگ!</button>
        </div>` : '';

    const editTools = `
        <button type="button" class="zr-edit-btn ${zr.activeEditFormats.has('bold') ? 'active' : ''}" data-etool="bold" title="بولد" aria-pressed="${zr.activeEditFormats.has('bold')}"><strong>B</strong></button>
        <button type="button" class="zr-edit-btn ${zr.activeEditFormats.has('underline') ? 'active' : ''}" data-etool="underline" title="زیرخط" aria-pressed="${zr.activeEditFormats.has('underline')}"><u>U</u></button>
        <button type="button" class="zr-edit-btn" data-etool="bullet" title="لیست" aria-pressed="false">•</button>
        <button type="button" class="zr-edit-btn" data-etool="callout" title="کادر نکته" aria-pressed="false">|</button>
        <button type="button" class="zr-edit-btn" data-etool="camera" title="افزودن عکس">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="6" width="18" height="13" rx="3"/><circle cx="12" cy="12.5" r="3"/></svg>
        </button>`;

    const zTools = `
        <div class="z-pill-inner" id="zrPillInner">
            <div class="z-liquid-bg" id="zrLiquidBg"></div>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'browse' ? 'active' : ''}" data-ztool="browse">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8l-1.5-1.5a2 2 0 0 0-2.8 2.8L7 21h9a4 4 0 0 0 4-4v-6a2 2 0 0 0-4 0"/></svg>
                <span class="z-lbl">پیمایش</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'marker' ? 'active' : ''} ${zr.markerColor}" data-ztool="marker">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                <span class="z-lbl">ماژیک</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'mahak' ? 'active' : ''}" data-ztool="mahak">
                ${zr.mahakCount > 0 ? `<span class="zr-m-badge">${toFa(zr.mahakCount)}</span>` : ''}
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>
                <span class="z-lbl">محک</span>
            </button>
            <button type="button" class="zr-tool-btn ${zr.zTool === 'summary' ? 'active' : ''}" data-ztool="summary">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9h8M8 13h6M8 17h4"/></svg>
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
        <main class="zr-scroll ${!isEdit && zr.zTool !== 'browse' ? 'tool-cursor' : ''}" id="zrScroll">
            <div id="zrBody"></div>
        </main>
        <div class="zr-dock-layer">
            ${subPill}
            <div class="zr-dock-row">
                <div class="zr-tool-pill">${isEdit ? editTools : zTools}</div>
                <button type="button" class="vina-orb" id="zrVinaOrb" aria-label="دستیار هوشمند وینا">${vinaSVG(28, false)}</button>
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
    bindSelectionBehavior();
    bindKeyboardDock();
    if (zr.noteType === 'text') renderTextNote();
    else renderImageNote();
    if (!isEdit) requestAnimationFrame(positionLiquidCapsule);
}

function bindEvents(isEdit) {
    if (isEdit) {
        $('zrBackBtn').onclick = closeReader;
        $('zrEnterBtn').onclick = openPrepSheet;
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

    $('screenReader').querySelectorAll('[data-mk]').forEach(b => { b.onclick = () => { zr.markerColor = b.dataset.mk; renderReader(); }; });
    $('screenReader').querySelectorAll('[data-etool]').forEach(b => {
        b.onpointerdown = e => e.preventDefault();
        b.onclick = () => handleEditTool(b.dataset.etool);
    });
    $('screenReader').querySelectorAll('[data-ztool]').forEach(b => {
        b.onclick = () => {
            zr.zTool = b.dataset.ztool;
            renderReader();
            if (zr.noteType === 'image' && zr.zTool !== 'browse') showToast('دور بخش موردنظر دایره بکش');
        };
    });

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
            let html = sanitizeEditorHtml(typeof b.html === 'string' ? b.html : esc(b.text));
            if (!isEdit) {
                if (b.gold) html = `<span class="hl-gold">${html}</span>`;
                else if (b.coral) html = `<span class="hl-coral">${html}</span>`;
                else if (b.mahak) html = `<span class="hl-mahak">${html}</span>`;
            }
            const chips = [];
            if (b.mastered) chips.push(`<span class="zr-chip good">✓ تصفیه‌شده</span>`);
            if (b.coral) chips.push(`<span class="zr-chip coral">گنگ!</span>`);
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
            el.onfocus = () => { zr.activeBlockId = el.dataset.ebid; };
            el.oninput = () => saveEditableBlock(el);
        });
    } else {
        body.querySelectorAll('.zr-block').forEach(el => {
            el.addEventListener('pointerdown', e => {
                if (e.target.closest('.zr-chip') || e.target.closest('.zr-pin') || zr.zTool === 'browse') return;
                e.preventDefault();
                const blk = zr.blocks.find(x => x.id === el.dataset.bid);
                if (blk) applyZharfaTool(blk);
            });
        });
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
    const inlineTool = t === 'bold' || t === 'underline';
    const blockTool = t === 'bullet' || t === 'callout';
    const selectedRange = getCurrentOrSavedReaderRange();
    const editors = selectedRange ? rangeEditors(selectedRange) : [];
    const canFormatSelection = selectedRange && editors.length > 0;

    if (inlineTool && canFormatSelection) {
        const formattedRange = applyInlineToolToSelection(t, selectedRange);
        editors.forEach(editor => {
            animateInlineFormat(editor, formattedRange, t);
            saveEditableBlock(editor);
        });
        zr.activeEditFormats.delete(t);
        showToast(t === 'bold' ? 'بولد اعمال شد' : 'زیرخط اعمال شد');
    } else if (blockTool && canFormatSelection) {
        const singleEditor = editors.length === 1 ? editors[0] : null;
        if (t === 'bullet' && singleEditor && removeSelectedBullet(singleEditor, selectedRange)) {
            showToast('نقطه از متن انتخاب‌شده برداشته شد');
        } else if (singleEditor && !rangeStartsAtSentenceStart(singleEditor, selectedRange)) {
            showToast('برای اعمال نقطه یا خط، انتخاب را از ابتدای جمله شروع کن');
        } else {
            const applied = applySelectedSnippetTool(t, selectedRange);
            if (applied) {
                showToast(applied.alreadyApplied ? 'این قسمت از قبل قالب‌بندی شده' : 'قالب‌بندی روی متن انتخاب‌شده اعمال شد');
            } else {
                showToast('لطفاً متنی از یک پاراگراف انتخاب کن');
            }
        }
    } else if (inlineTool) {
        if (zr.activeEditFormats.has(t)) zr.activeEditFormats.delete(t);
        else zr.activeEditFormats.add(t);
        showToast(zr.activeEditFormats.has(t)
            ? (t === 'bold' ? 'بولد فعاله؛ متن را انتخاب کن' : 'زیرخط فعاله؛ متن را انتخاب کن')
            : (t === 'bold' ? 'بولد غیرفعال شد' : 'زیرخط غیرفعال شد'));
    } else if (blockTool) {
        showToast('اول جمله را کامل انتخاب کن، بعد ابزار را بزن');
    } else if (t === 'camera') {
        openSheet(`<h3 style="margin:0;font-size:15px;">تصویر دست‌نویس</h3><button type="button" class="btn btn-primary" id="zrUpBtn">انتخاب عکس واقعی</button><button type="button" class="btn" id="zrHwBtn">نمایش نمونه دست‌نویس</button>`);
        $('zrUpBtn').onclick = () => { closeSheet(); ensureUploadInput().click(); };
        $('zrHwBtn').onclick = () => { closeSheet(); zr.noteType = 'image'; renderReader(); };
        return;
    }

    clearTimeout(_selectionApplyTimer);
    cancelAnimationFrame(_selectionApplyRAF);
    _selectionApplyTimer = null;
    _selectionApplyRAF = null;
    _armedSelectionRange = null;
    _lastReaderSelectionRange = null;
    _selectionToolPointerDown = false;
    _selectionGestureActive = false;
    updateEditToolButtons();
}

function openVinaSheet(ctx = {}) {
    const chips = zr.mode === 'edit' ? ['مرتب‌سازی و تیتربندی', 'خلاصه کوتاه'] : ['با مثال ساده توضیح بده', 'نکته امتحانی‌ش چیه؟'];
    openSheet(`
        <div style="display:flex;align-items:center;gap:9px;">
            <div style="width:40px;height:40px;border-radius:50%;background:var(--accent-soft);display:grid;place-items:center;">${vinaSVG(26, false)}</div>
            <div><div style="font-size:14.5px;font-weight:800;">وینا</div><div style="font-size:10.5px;color:var(--text-muted);">همراه هوشمند جزوه</div></div>
        </div>
        ${ctx.cropUrl ? `<div class="ctx-preview"><img src="${ctx.cropUrl}" alt=""></div>` : (ctx.text ? `<div class="ctx-preview">${esc(ctx.text.slice(0, 140))}</div>` : '')}
        <div class="chips-wrap">${chips.map(c => `<button type="button" class="q-chip" data-qp="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="ask-row"><input type="text" class="field" id="vnInp" placeholder="سؤالت را بنویس..."><button type="button" class="btn btn-primary" id="vnSendBtn" style="height:40px;">ارسال</button></div>
        <div id="vnReplySlot"></div>`);
    const send = async q => {
        if (!q.trim()) return;
        $('vnReplySlot').innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);">وینا در حال بررسی...</div>`;
        const reply = await askVinaService({ prompt: q, contextText: ctx.text || '', mode: zr.mode, imageDataUrl: ctx.cropUrl || null });
        $('vnReplySlot').innerHTML = `<div class="vina-reply-box"><div>${esc(reply)}</div><button type="button" class="btn" id="vnPinBtn" style="height:34px;font-size:11px;align-self:flex-start;">سنجاق به جزوه</button></div>`;
        $('vnPinBtn').onclick = async () => {
            const target = zr.blocks.find(b => b.id === ctx.blockId) || zr.blocks[0];
            if (target) { target.pins = target.pins || []; target.pins.push({ id: `pv_${Date.now()}`, title: 'یادداشت وینا', body: reply }); await persistNote(); }
            closeSheet(); renderReader(); showToast('روی جزوه سنجاق شد');
        };
    };
    $('sheetPanel').querySelectorAll('[data-qp]').forEach(b => b.onclick = () => send(b.dataset.qp));
    $('vnSendBtn').onclick = () => send($('vnInp').value);
    $('vnInp').onkeydown = e => { if (e.key === 'Enter') send($('vnInp').value); };
    if (ctx.autoPrompt) send(ctx.autoPrompt);
}

export function openAiSheet(note, topic) { openVinaSheet({ kind: 'text', text: `${note.title} — ${topic}` }); }
