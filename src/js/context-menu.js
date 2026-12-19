/* منوی هولد (Long Press) برای جزوه‌ها و دسته‌بندی‌ها با انیمیشن مورف و ساب‌منوی تلگرامی */
import { $, esc, showToast, openSheet, closeSheet } from './utils.js';
import { COURSES, NOTES, state } from './state.js';

let _bd = null;
let _menu = null;
let _coverInp = null;
let _coverTargetId = null;

function ensureElements() {
    if (_menu) return;
    const shell = $('appShell');
    _bd = document.createElement('div');
    _bd.className = 'ctx-backdrop';
    _bd.onclick = closeContextMenu;

    _menu = document.createElement('div');
    _menu.className = 'ctx-menu';
    _menu.setAttribute('role', 'menu');

    shell.appendChild(_bd);
    shell.appendChild(_menu);

    _coverInp = document.createElement('input');
    _coverInp.type = 'file';
    _coverInp.accept = 'image/*';
    _coverInp.className = 'hidden';
    _coverInp.onchange = e => {
        const f = e.target.files?.[0];
        if (!f || !_coverTargetId) return;
        const note = NOTES.find(n => n.id === _coverTargetId);
        if (!note) return;
        const reader = new FileReader();
        reader.onload = () => {
            note.coverUrl = String(reader.result);
            if (typeof window._vjRefreshHome === 'function') window._vjRefreshHome();
            showToast('تصویر جلد جزوه تنظیم شد');
        };
        reader.readAsDataURL(f);
        _coverInp.value = '';
    };
    document.body.appendChild(_coverInp);
}

export function closeContextMenu() {
    if (!_menu) return;
    _menu.classList.remove('open', 'show-sub');
    _menu.style.height = '';
    _bd.classList.remove('open');
}

function animateMenuPanel(showSub) {
    const main = _menu.querySelector('.ctx-panel.main');
    const sub = _menu.querySelector('.ctx-panel.sub');
    if (!main || !sub) return;
    const fromH = (showSub ? main : sub).offsetHeight;
    const toH = (showSub ? sub : main).offsetHeight;
    _menu.style.height = `${fromH}px`;
    void _menu.offsetHeight;
    _menu.classList.toggle('show-sub', showSub);
    _menu.style.height = `${toH}px`;
}

function positionMenu(anchorEl, point, opts = {}) {
    const shellRect = $('appShell').getBoundingClientRect();
    const menuW = 196;
    const estH = opts.estH || 228;
    let px, py;

    if (point && typeof point.x === 'number' && typeof point.y === 'number') {
        px = point.x - shellRect.left;
        py = point.y - shellRect.top;
    } else {
        const r = anchorEl.getBoundingClientRect();
        px = (r.left + r.right) / 2 - shellRect.left;
        py = (r.top + r.bottom) / 2 - shellRect.top;
    }

    const openLeft = opts.alignRight ? false : (px > shellRect.width / 2);
    const openUp = opts.forceDown ? false : (py + estH > shellRect.height - 64);

    let left = opts.alignRight ? (px - menuW) : (openLeft ? px - menuW : px);
    let top = openUp ? py - estH : py;

    left = Math.max(10, Math.min(left, shellRect.width - menuW - 10));
    top = Math.max(60, Math.min(top, shellRect.height - estH - 16));

    const ox = Math.max(0, Math.min(100, ((px - left) / menuW) * 100));
    const oy = Math.max(0, Math.min(100, ((py - top) / estH) * 100));
    _menu.style.left = `${left}px`;
    _menu.style.top = `${top}px`;
    _menu.style.transformOrigin = `${ox}% ${oy}%`;
}

export function openConfirmDelete(title, message, onConfirm) {
    openSheet(`
        <h3 style="margin:0;font-size:15px;">${esc(title)}</h3>
        <p style="margin:0;font-size:12.5px;color:var(--text-muted);line-height:1.8;">${esc(message)}</p>
        <div class="confirm-actions">
            <button type="button" class="btn" id="cfCancelBtn">انصراف</button>
            <button type="button" class="btn-danger-solid" id="cfOkBtn">بله، حذف شود</button>
        </div>
    `);
    $('cfCancelBtn').onclick = closeSheet;
    $('cfOkBtn').onclick = () => {
        closeSheet();
        onConfirm();
    };
}

export function openNewCategorySheet(onRefresh) {
    const palette = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#fb7185'];
    let picked = palette[Math.floor(Math.random() * palette.length)];
    openSheet(`
        <h3 style="margin:0;font-size:15px;">دسته‌بندی جدید</h3>
        <input type="text" class="field" id="newCatInp" placeholder="مثلاً: ریاضی ۱، ادبیات، جزوه ترم...">
        <div style="display:flex;gap:8px;align-items:center;">
            ${palette.map(col => `<button type="button" class="cat-dot-btn ${col === picked ? 'active' : ''}" data-cc="${col}" style="width:28px;height:28px;border-radius:50%;border:2px solid ${col === picked ? '#fff' : 'transparent'};background:${col};cursor:pointer;"></button>`).join('')}
        </div>
        <button type="button" class="btn btn-primary" id="saveNewCatBtn">ایجاد دسته‌بندی</button>
    `);
    $('sheetPanel').querySelectorAll('[data-cc]').forEach(b => {
        b.onclick = () => {
            picked = b.dataset.cc;
            $('sheetPanel').querySelectorAll('[data-cc]').forEach(x => {
                x.style.borderColor = x === b ? '#fff' : 'transparent';
            });
        };
    });
    const save = () => {
        const name = $('newCatInp').value.trim();
        if (!name) { showToast('نام دسته‌بندی را بنویسید'); return; }
        COURSES.push({
            id: `c_${Date.now()}`,
            name,
            color: picked,
            soft: `${picked}29`,
            readiness: 0,
            locked: false
        });
        closeSheet();
        onRefresh();
        showToast(`دسته‌بندی «${name}» ساخته شد`);
    };
    $('saveNewCatBtn').onclick = save;
    $('newCatInp').onkeydown = e => { if (e.key === 'Enter') save(); };
    setTimeout(() => $('newCatInp').focus(), 80);
}

function startInlineEdit(targetEl, currentValue, onSave) {
    if (!targetEl) return;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'inline-rename-inp';
    inp.value = currentValue;
    targetEl.textContent = '';
    targetEl.appendChild(inp);
    inp.focus();
    inp.select();

    let done = false;
    const finish = save => {
        if (done) return;
        done = true;
        const val = inp.value.trim();
        if (save && val) onSave(val);
        else if (typeof window._vjRefreshHome === 'function') window._vjRefreshHome();
    };
    inp.onclick = e => e.stopPropagation();
    inp.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        if (e.key === 'Escape') finish(false);
    };
    inp.onblur = () => finish(true);
}

export function openReorderCategoriesSheet(onRefresh) {
    const draw = () => {
        openSheet(`
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <h3 style="margin:0;font-size:15px;">چیدمان دسته‌بندی‌ها</h3>
                <span style="font-size:10.5px;color:var(--text-muted);">هولد و جابه‌جایی</span>
            </div>
            <div class="reorder-list" id="reorderList">
                ${COURSES.map((c, idx) => `
                    <div class="reorder-row" data-rid="${esc(c.id)}" data-idx="${idx}">
                        <span class="reorder-handle">⋮⋮</span>
                        <span class="reorder-name">${esc(c.name)}</span>
                        <div class="reorder-arrows">
                            <button type="button" class="reorder-arr" data-mv="-1" data-mi="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                            <button type="button" class="reorder-arr" data-mv="1" data-mi="${idx}" ${idx === COURSES.length - 1 ? 'disabled' : ''}>↓</button>
                        </div>
                    </div>
                `).join('')}
            </div>
            <button type="button" class="btn btn-primary" id="reorderDoneBtn">تایید چیدمان</button>
        `);
        $('reorderDoneBtn').onclick = () => { closeSheet(); onRefresh(); showToast('چیدمان دسته‌بندی‌ها ذخیره شد'); };
        $('sheetPanel').querySelectorAll('[data-mv]').forEach(btn => {
            btn.onclick = () => {
                const i = Number(btn.dataset.mi);
                const j = i + Number(btn.dataset.mv);
                if (j < 0 || j >= COURSES.length) return;
                const [moved] = COURSES.splice(i, 1);
                COURSES.splice(j, 0, moved);
                onRefresh();
                draw();
            };
        });

        // هولد و درگ واقعی (کارت به انگشت می‌چسبد بدون بازسازی DOM)
        const listEl = $('reorderList');
        let dragRow = null;
        let startY = 0;

        listEl.querySelectorAll('.reorder-row').forEach(row => {
            row.addEventListener('pointerdown', e => {
                if (e.target.closest('.reorder-arr')) return;
                dragRow = row;
                startY = e.clientY;
                row.style.transition = 'none';
                row.classList.add('dragging');
                row.setPointerCapture(e.pointerId);
            });
            row.addEventListener('pointermove', e => {
                if (dragRow !== row) return;
                const dy = e.clientY - startY;
                row.style.transform = `translateY(${dy}px) scale(1.02)`;

                const rows = Array.from(listEl.querySelectorAll('.reorder-row'));
                const rRect = row.getBoundingClientRect();
                const midY = rRect.top + rRect.height / 2;
                for (const other of rows) {
                    if (other === row) continue;
                    const oRect = other.getBoundingClientRect();
                    const oMid = oRect.top + oRect.height / 2;
                    if (midY < oMid && row.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING) {
                        listEl.insertBefore(row, other);
                        startY -= oRect.height + 7;
                        row.style.transform = `translateY(${e.clientY - startY}px) scale(1.02)`;
                        break;
                    } else if (midY > oMid && row.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) {
                        listEl.insertBefore(row, other.nextSibling);
                        startY += oRect.height + 7;
                        row.style.transform = `translateY(${e.clientY - startY}px) scale(1.02)`;
                        break;
                    }
                }
            });
            const finishDrag = () => {
                if (dragRow !== row) return;
                row.classList.remove('dragging');
                row.style.transition = '';
                row.style.transform = '';
                const newIds = Array.from(listEl.querySelectorAll('.reorder-row')).map(r => r.dataset.rid);
                const reordered = newIds.map(id => COURSES.find(c => c.id === id)).filter(Boolean);
                COURSES.splice(0, COURSES.length, ...reordered);
                dragRow = null;
                onRefresh();
            };
            row.addEventListener('pointerup', finishDrag);
            row.addEventListener('pointercancel', finishDrag);
        });
    };
    draw();
}

export function openNoteContextMenu(noteId, anchorEl, onRefresh, point = null) {
    ensureElements();
    const note = NOTES.find(n => n.id === noteId);
    if (!note) return;

    const catItems = COURSES.filter(c => !c.locked).map(c => `
        <button type="button" class="ctx-item ${note.courseId === c.id ? 'active' : ''}" data-setcat="${esc(c.id)}">
            <span class="ctx-item-lead"><span>${esc(c.name)}</span></span>
            ${note.courseId === c.id ? '✓' : ''}
        </button>
    `).join('');

    _menu.innerHTML = `
        <div class="ctx-track">
            <div class="ctx-panel main">
                <button type="button" class="ctx-item" data-act="pin">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg><span>${note.pinned ? 'برداشتن سنجاق' : 'سنجاق به بالا'}</span></span>
                </button>
                <button type="button" class="ctx-item" data-act="rename">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span>ویرایش عنوان</span></span>
                </button>
                <button type="button" class="ctx-item" data-act="copy">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>تکثیر جزوه</span></span>
                </button>
                <button type="button" class="ctx-item" data-act="cover">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><path d="M21 15l-5-5L5 19"/></svg><span>تصویر جلد</span></span>
                </button>
                <button type="button" class="ctx-item" data-act="cat">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg><span>تغییر دسته‌بندی</span></span>
                    <span>‹</span>
                </button>
                <div class="ctx-sep"></div>
                <button type="button" class="ctx-item danger" data-act="delete">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg><span>حذف جزوه</span></span>
                </button>
            </div>
            <div class="ctx-panel sub">
                <div class="ctx-sub-head">
                    <button type="button" class="ctx-back-btn" id="ctxBackBtn">›</button>
                    <span>انتخاب دسته‌بندی</span>
                </div>
                ${catItems}
                <div class="ctx-sep"></div>
                <button type="button" class="ctx-item danger" data-setcat="all">
                    <span class="ctx-item-lead"><span>حذف از دسته‌بندی</span></span>
                </button>
            </div>
        </div>`;

    positionMenu(anchorEl, point);
    _menu.classList.remove('show-sub');
    _bd.classList.add('open');
    requestAnimationFrame(() => _menu.classList.add('open'));

    _menu.querySelector('[data-act="pin"]').onclick = () => {
        note.pinned = !note.pinned;
        closeContextMenu();
        onRefresh();
        showToast(note.pinned ? 'جزوه سنجاق شد' : 'سنجاق برداشته شد');
    };
    _menu.querySelector('[data-act="copy"]').onclick = () => {
        const clone = { ...JSON.parse(JSON.stringify(note)), id: `n_cp_${Date.now()}`, title: `${note.title} (کپی)`, pinned: false };
        NOTES.unshift(clone);
        closeContextMenu();
        onRefresh();
        showToast('یک نسخه کپی از جزوه ساخته شد');
    };
    _menu.querySelector('[data-act="rename"]').onclick = () => {
        closeContextMenu();
        startInlineEdit(anchorEl.querySelector('.note-title'), note.title, val => {
            note.title = val;
            onRefresh();
            showToast('عنوان جزوه ویرایش شد');
        });
    };
    _menu.querySelector('[data-act="cover"]').onclick = () => {
        closeContextMenu();
        _coverTargetId = note.id;
        _coverInp.click();
    };
    _menu.querySelector('[data-act="cat"]').onclick = () => animateMenuPanel(true);
    _menu.querySelector('#ctxBackBtn').onclick = () => animateMenuPanel(false);
    _menu.querySelectorAll('[data-setcat]').forEach(b => {
        b.onclick = () => {
            const cid = b.dataset.setcat;
            const c = COURSES.find(x => x.id === cid);
            note.courseId = cid;
            note.courseName = c ? c.name : 'همه جزوه‌ها';
            closeContextMenu();
            onRefresh();
            showToast(cid === 'all' ? 'از دسته‌بندی خارج شد' : `منتقل شد به «${note.courseName}»`);
        };
    });
    _menu.querySelector('[data-act="delete"]').onclick = () => {
        closeContextMenu();
        openConfirmDelete('حذف جزوه', `آیا از حذف «${note.title}» مطمئن هستید؟`, () => {
            const idx = NOTES.findIndex(n => n.id === note.id);
            if (idx !== -1) NOTES.splice(idx, 1);
            onRefresh();
            showToast('جزوه حذف شد');
        });
    };
}

export function openCategoryScheduleSheet(course, onRefresh) {
    const sched = course.schedule || {};
    const days = [
        { k: 6, l: 'ش' },
        { k: 0, l: 'ی' },
        { k: 1, l: 'د' },
        { k: 2, l: 'س' },
        { k: 3, l: 'چ' },
        { k: 4, l: 'پ' },
        { k: 5, l: 'ج' }
    ];
    const pickedDays = new Set(Array.isArray(sched.classDays) ? sched.classDays : []);

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let examDays = null;
    if (sched.examDate) {
        const parsed = new Date(`${sched.examDate}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) {
            const diff = Math.round((parsed.getTime() - todayStart.getTime()) / 86400000);
            if (diff >= 0) examDays = diff;
        }
    }

    let remHour = 21;
    let remMin = 0;
    let hasTime = Boolean(sched.reminderTime);
    if (sched.reminderTime && sched.reminderTime.includes(':')) {
        const [h, m] = sched.reminderTime.split(':').map(Number);
        if (!Number.isNaN(h)) remHour = Math.max(0, Math.min(23, h));
        if (!Number.isNaN(m)) remMin = Math.max(0, Math.min(59, m));
    }

    const fmtDateFa = dOffset => {
        const d = new Date(todayStart.getTime() + dOffset * 86400000);
        try {
            return new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long' }).format(d);
        } catch {
            return `${dOffset} روز دیگه`;
        }
    };
    const fmtDateIso = dOffset => {
        const d = new Date(todayStart.getTime() + dOffset * 86400000);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };
    const pad2 = n => String(n).padStart(2, '0');
    const toFaNum = s => String(s).replace(/\d/g, ch => '۰۱۲۳۴۵۶۷۸۹'[ch]);

    const dayPresets = [
        { d: 1, l: 'فردا' },
        { d: 3, l: '۳ روز' },
        { d: 7, l: 'هفته بعد' },
        { d: 14, l: '۲ هفته' },
        { d: 30, l: '۱ ماه' }
    ];
    const timePresets = [
        { h: 18, m: 0, l: '۱۸:۰۰' },
        { h: 20, m: 0, l: '۲۰:۰۰' },
        { h: 21, m: 0, l: '۲۱:۰۰' },
        { h: 22, m: 30, l: '۲۲:۳۰' }
    ];

    openSheet(`
        <h3 style="margin:0;font-size:15px;">برنامه‌ریزی «${esc(course.name)}»</h3>

        <div class="sched-row">
            <div class="sched-head-line">
                <span class="sched-label">تاریخ امتحان</span>
                <span class="sched-val-badge" id="schedExamBadge"></span>
            </div>
            <div class="sched-presets" id="schedExamPresets">
                ${dayPresets.map(p => `<button type="button" class="sched-preset-pill" data-ed="${p.d}">${p.l}</button>`).join('')}
            </div>
            <div class="sched-stepper">
                <button type="button" class="sched-step-btn" id="schedDayMinus">−</button>
                <span class="sched-step-val" id="schedExamText"></span>
                <button type="button" class="sched-step-btn" id="schedDayPlus">+</button>
            </div>
        </div>

        <div class="sched-row">
            <span class="sched-label">روزهای کلاس</span>
            <div class="sched-days" id="schedDaysRow">
                ${days.map(d => `<button type="button" class="sched-day-pill ${pickedDays.has(d.k) ? 'active' : ''}" data-sday="${d.k}">${d.l}</button>`).join('')}
            </div>
        </div>

        <div class="sched-row">
            <div class="sched-head-line">
                <span class="sched-label">یادآور تکمیل جزوه</span>
                <span class="sched-val-badge" id="schedTimeBadge"></span>
            </div>
            <div class="sched-presets" id="schedTimePresets">
                ${timePresets.map(p => `<button type="button" class="sched-preset-pill" data-th="${p.h}" data-tm="${p.m}">${p.l}</button>`).join('')}
            </div>
            <div class="sched-time-grid">
                <div class="sched-stepper">
                    <button type="button" class="sched-step-btn" id="schedMinMinus">−</button>
                    <span class="sched-step-val" id="schedMinVal"></span>
                    <button type="button" class="sched-step-btn" id="schedMinPlus">+</button>
                </div>
                <span class="sched-time-sep">:</span>
                <div class="sched-stepper">
                    <button type="button" class="sched-step-btn" id="schedHourMinus">−</button>
                    <span class="sched-step-val" id="schedHourVal"></span>
                    <button type="button" class="sched-step-btn" id="schedHourPlus">+</button>
                </div>
            </div>
        </div>

        <div class="btn-row-2">
            <button type="button" class="btn" id="schedClearBtn">پاک کردن</button>
            <button type="button" class="btn btn-primary" id="schedSaveBtn">ذخیره برنامه</button>
        </div>
    `);

    const syncExamUI = () => {
        const badge = $('schedExamBadge');
        const txt = $('schedExamText');
        if (examDays === null) {
            badge.textContent = 'تنظیم نشده';
            txt.textContent = 'بدون تاریخ امتحان';
        } else {
            badge.textContent = examDays === 0 ? 'امروز' : `${toFaNum(examDays)} روز مانده`;
            txt.textContent = fmtDateFa(examDays);
        }
        $('schedExamPresets').querySelectorAll('[data-ed]').forEach(b => {
            b.classList.toggle('active', Number(b.dataset.ed) === examDays);
        });
    };

    const syncTimeUI = () => {
        const badge = $('schedTimeBadge');
        badge.textContent = hasTime ? `${toFaNum(pad2(remHour))}:${toFaNum(pad2(remMin))}` : 'خاموش';
        $('schedHourVal').textContent = toFaNum(pad2(remHour));
        $('schedMinVal').textContent = toFaNum(pad2(remMin));
        $('schedTimePresets').querySelectorAll('[data-th]').forEach(b => {
            b.classList.toggle('active', hasTime && Number(b.dataset.th) === remHour && Number(b.dataset.tm) === remMin);
        });
    };

    syncExamUI();
    syncTimeUI();

    $('schedExamPresets').querySelectorAll('[data-ed]').forEach(b => {
        b.onclick = () => {
            examDays = Number(b.dataset.ed);
            syncExamUI();
        };
    });
    $('schedDayMinus').onclick = () => {
        examDays = examDays === null ? 0 : Math.max(0, examDays - 1);
        syncExamUI();
    };
    $('schedDayPlus').onclick = () => {
        examDays = examDays === null ? 1 : Math.min(365, examDays + 1);
        syncExamUI();
    };

    $('schedTimePresets').querySelectorAll('[data-th]').forEach(b => {
        b.onclick = () => {
            remHour = Number(b.dataset.th);
            remMin = Number(b.dataset.tm);
            hasTime = true;
            syncTimeUI();
        };
    });
    $('schedHourMinus').onclick = () => { remHour = (remHour + 23) % 24; hasTime = true; syncTimeUI(); };
    $('schedHourPlus').onclick = () => { remHour = (remHour + 1) % 24; hasTime = true; syncTimeUI(); };
    $('schedMinMinus').onclick = () => { remMin = (remMin + 45) % 60; hasTime = true; syncTimeUI(); };
    $('schedMinPlus').onclick = () => { remMin = (remMin + 15) % 60; hasTime = true; syncTimeUI(); };

    $('schedDaysRow').querySelectorAll('[data-sday]').forEach(btn => {
        btn.onclick = () => {
            const k = Number(btn.dataset.sday);
            if (pickedDays.has(k)) pickedDays.delete(k);
            else pickedDays.add(k);
            btn.classList.toggle('active', pickedDays.has(k));
        };
    });

    $('schedClearBtn').onclick = () => {
        delete course.schedule;
        closeSheet();
        onRefresh();
        showToast('برنامه‌ریزی این درس پاک شد');
    };

    $('schedSaveBtn').onclick = () => {
        const examDate = examDays === null ? '' : fmtDateIso(examDays);
        const reminderTime = hasTime ? `${pad2(remHour)}:${pad2(remMin)}` : '';
        const classDays = Array.from(pickedDays);
        if (!examDate && !reminderTime && !classDays.length) {
            delete course.schedule;
        } else {
            course.schedule = { examDate, classDays, reminderTime };
        }
        closeSheet();
        onRefresh();
        showToast('برنامه‌ریزی درس ذخیره شد');
    };
}

export function openCategoryContextMenu(courseId, anchorEl, onRefresh, point = null) {
    ensureElements();
    const course = COURSES.find(c => c.id === courseId);
    if (!course) return;
    const palette = [
        { name: 'آبی لاجوردی', val: '#38bdf8' },
        { name: 'سبز زمردی', val: '#34d399' },
        { name: 'کهربایی', val: '#fbbf24' },
        { name: 'بنفش', val: '#a78bfa' },
        { name: 'صورتی', val: '#fb7185' }
    ];

    _menu.innerHTML = `
        <div class="ctx-track">
            <div class="ctx-panel main">
                ${!course.locked ? `
                    <button type="button" class="ctx-item" data-cact="pin">
                        <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg><span>${course.pinned ? 'برداشتن سنجاق' : 'سنجاق به ابتدا'}</span></span>
                    </button>` : ''}
                <button type="button" class="ctx-item" data-cact="rename">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span>ویرایش عنوان</span></span>
                </button>
                <button type="button" class="ctx-item" data-cact="color">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="${course.noColor ? 'none' : esc(course.color)}"/></svg><span>تغییر رنگ پوشه</span></span>
                    <span>‹</span>
                </button>
                <button type="button" class="ctx-item" data-cact="reorder">
                    <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg><span>چیدمان دسته‌بندی‌ها</span></span>
                </button>
                ${!course.locked ? `
                    <button type="button" class="ctx-item" data-cact="schedule">
                        <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>برنامه‌ریزی و یادآور</span></span>
                    </button>` : ''}
                ${!course.locked ? `
                    <div class="ctx-sep"></div>
                    <button type="button" class="ctx-item danger" data-cact="delete">
                        <span class="ctx-item-lead"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg><span>حذف دسته‌بندی</span></span>
                    </button>` : ''}
            </div>
            <div class="ctx-panel sub">
                <div class="ctx-sub-head">
                    <button type="button" class="ctx-back-btn" id="ctxColBackBtn">›</button>
                    <span>رنگ پوشه</span>
                </div>
                <div class="ctx-color-row">
                    ${palette.map(p => `<button type="button" class="ctx-color-dot ${!course.noColor && course.color === p.val ? 'active' : ''}" data-ccol="${p.val}" style="background:${p.val};" title="${p.name}"></button>`).join('')}
                </div>
                <div class="ctx-sep"></div>
                <button type="button" class="ctx-item ${course.noColor ? 'active' : ''}" data-ccol="none">
                    <span class="ctx-item-lead"><span>بدون رنگ</span></span>
                    ${course.noColor ? '✓' : ''}
                </button>
            </div>
        </div>`;

    positionMenu(anchorEl, point);
    _menu.style.height = '';
    _menu.classList.remove('show-sub');
    _bd.classList.add('open');
    requestAnimationFrame(() => _menu.classList.add('open'));

    const pinBtn = _menu.querySelector('[data-cact="pin"]');
    if (pinBtn) {
        pinBtn.onclick = () => {
            course.pinned = !course.pinned;
            closeContextMenu();
            onRefresh();
            showToast(course.pinned ? 'دسته‌بندی سنجاق شد' : 'سنجاق برداشته شد');
        };
    }
    _menu.querySelector('[data-cact="color"]').onclick = () => animateMenuPanel(true);
    _menu.querySelector('#ctxColBackBtn').onclick = () => animateMenuPanel(false);
    _menu.querySelectorAll('[data-ccol]').forEach(b => {
        b.onclick = () => {
            if (b.dataset.ccol === 'none') {
                course.noColor = true;
            } else {
                course.noColor = false;
                course.color = b.dataset.ccol;
                course.soft = `${course.color}29`;
            }
            closeContextMenu();
            onRefresh();
            showToast(b.dataset.ccol === 'none' ? 'رنگ پوشه برداشته شد' : 'رنگ دسته‌بندی تغییر کرد');
        };
    });
    _menu.querySelector('[data-cact="rename"]').onclick = () => {
        closeContextMenu();
        startInlineEdit(anchorEl.querySelector('.folder-name'), course.name, val => {
            course.name = val;
            NOTES.forEach(n => { if (n.courseId === course.id) n.courseName = val; });
            onRefresh();
            showToast('نام دسته‌بندی ویرایش شد');
        });
    };
    _menu.querySelector('[data-cact="reorder"]').onclick = () => {
        closeContextMenu();
        openReorderCategoriesSheet(onRefresh);
    };
    const schedBtn = _menu.querySelector('[data-cact="schedule"]');
    if (schedBtn) {
        schedBtn.onclick = () => {
            closeContextMenu();
            openCategoryScheduleSheet(course, onRefresh);
        };
    }
    const delBtn = _menu.querySelector('[data-cact="delete"]');
    if (delBtn) {
        delBtn.onclick = () => {
            closeContextMenu();
            openConfirmDelete('حذف دسته‌بندی', `دسته‌بندی «${course.name}» حذف شود؟ جزوه‌های داخلش در «همه جزوه‌ها» می‌مانند.`, () => {
                const idx = COURSES.findIndex(c => c.id === course.id);
                if (idx !== -1 && !COURSES[idx].locked) COURSES.splice(idx, 1);
                NOTES.forEach(n => {
                    if (n.courseId === course.id) { n.courseId = 'all'; n.courseName = 'همه جزوه‌ها'; }
                });
                if (state.filterCourse === course.id) state.filterCourse = 'all';
                onRefresh();
                showToast('دسته‌بندی حذف شد');
            });
        };
    }
}

export function openSortContextMenu(anchorEl, onRefresh) {
    ensureElements();
    const opts = [
        { id: 'catOrder', label: 'اولویت دسته' },
        { id: 'recent', label: 'آخرین بازدید' },
        { id: 'alpha', label: 'حروف الفبا' }
    ];
    _menu.innerHTML = `
        <div class="ctx-track">
            <div class="ctx-panel main">
                ${opts.map(o => `
                    <button type="button" class="ctx-item ${state.notesSort === o.id ? 'active' : ''}" data-sortpick="${o.id}">
                        <span class="ctx-item-lead"><span>${esc(o.label)}</span></span>
                        ${state.notesSort === o.id ? '✓' : ''}
                    </button>`).join('')}
            </div>
        </div>`;
    const r = anchorEl.getBoundingClientRect();
    positionMenu(anchorEl, { x: r.left, y: r.bottom + 6 }, { estH: 140, forceDown: true });
    _menu.style.height = '';
    _menu.classList.remove('show-sub');
    _bd.classList.add('open');
    requestAnimationFrame(() => _menu.classList.add('open'));

    _menu.querySelectorAll('[data-sortpick]').forEach(b => {
        b.onclick = () => {
            state.notesSort = b.dataset.sortpick;
            closeContextMenu();
            onRefresh();
        };
    });
}

export function attachLongPress(el, onHold) {
    let timer = null;
    let fired = false;
    let sx = 0, sy = 0;

    const clear = () => { clearTimeout(timer); timer = null; };
    el.addEventListener('pointerdown', e => {
        if (e.button === 2) return;
        fired = false;
        sx = e.clientX; sy = e.clientY;
        clear();
        timer = setTimeout(() => {
            fired = true;
            el.dataset.lpFired = '1';
            if (navigator.vibrate) navigator.vibrate(14);
            onHold({ x: sx, y: sy });
        }, 420);
    });
    el.addEventListener('pointermove', e => {
        if (!timer) return;
        if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clear();
    });
    el.addEventListener('pointerup', clear);
    el.addEventListener('pointercancel', clear);
    el.addEventListener('contextmenu', e => {
        e.preventDefault();
        clear();
        el.dataset.lpFired = '1';
        onHold({ x: e.clientX, y: e.clientY });
    });
    el.addEventListener('click', e => {
        if (el.dataset.lpFired === '1' || fired) {
            e.preventDefault();
            e.stopPropagation();
            delete el.dataset.lpFired;
            fired = false;
        }
    }, true);
}
