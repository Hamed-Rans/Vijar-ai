/* رندر صفحه اصلی: دسته‌بندی‌های پوشه‌ای و جزوه‌های اخیر با پیش‌نمایش زنده */
import { $, toFa, esc, showToast } from './utils.js';
import { COURSES, NOTES, state } from './state.js';
import { rawCanvases, applyInkFilter } from './ink.js';
import { openReader } from './reader.js';
import { attachLongPress, openNoteContextMenu, openCategoryContextMenu } from './context-menu.js';

function refreshHome() {
    renderCourses();
    renderNotes();
}
window._vjRefreshHome = refreshHome;

export function getCourseNotes(courseId) {
    if (courseId === 'all') return NOTES;
    return NOTES.filter(n => n.courseId === courseId);
}

export function getCourseCount(courseId) {
    return getCourseNotes(courseId).length;
}

export function renderFolderCardHtml(c, isActive, inSheet = false) {
    const cNotes = getCourseNotes(c.id);
    const count = cNotes.length;
    const extra = Math.max(0, count - 3);
    const subText = c.locked
        ? 'نمای کلی تمام جزوه‌ها'
        : (count ? cNotes[0].title : 'هنوز جزوه‌ای نیست');

    const stackItems = c.locked
        ? COURSES.filter(x => !x.locked).map(x => x.name)
        : cNotes.map(n => n.title);
    const stackCount = c.locked ? stackItems.length : count;
    const stackExtra = Math.max(0, stackCount - 3);

    const stackCards = [];
    if (stackCount >= 3) stackCards.push(`<span class="stack-card stack-top"><b>${esc(stackItems[2] || '')}</b></span>`);
    if (stackCount >= 2) stackCards.push(`<span class="stack-card stack-back"><b>${esc(stackItems[1] || '')}</b></span>`);
    if (stackCount >= 1) stackCards.push(`<span class="stack-card stack-mid"><b>${esc(stackItems[0] || '')}</b></span>`);

    const hasColor = !c.noColor && Boolean(c.color);
    const accent = hasColor ? c.color : 'var(--text-muted)';
    const svgStroke = isActive ? 'var(--border-strong)' : 'var(--border-subtle)';
    const gradId = `fg_${c.id}_${inSheet ? 's' : 'h'}`;
    const topTint = hasColor ? `color-mix(in srgb, ${c.color} 18%, var(--folder-solid))` : 'var(--folder-solid)';

    return `
        <div class="folder-card ${isActive ? 'active' : ''} ${hasColor ? '' : 'no-color'}" style="--f-color:${esc(hasColor ? c.color : '#94a3b8')};" ${inSheet ? `data-ac="${c.id}"` : `data-cid="${c.id}"`} role="button" tabindex="0">
            <div class="folder-stack" aria-hidden="true">
                ${stackCards.join('')}
                ${stackExtra > 0 ? `<span class="folder-plus-badge">+${toFa(stackExtra)}</span>` : ''}
            </div>
            <div class="folder-body">
                <svg class="folder-svg" viewBox="0 0 148 82" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="${topTint}"/>
                            <stop offset="78%" stop-color="var(--folder-solid)"/>
                        </linearGradient>
                    </defs>
                    <path d="M147.25,14 A13,13 0 0 0 134.25,0.75 L108,0.75 C100,0.75 98,8 90,8 L15,8 A14.25,14.25 0 0 0 0.75,22.25 L0.75,67 A14.25,14.25 0 0 0 15,81.25 L133,81.25 A14.25,14.25 0 0 0 147.25,67 Z" fill="url(#${gradId})" stroke="${svgStroke}" stroke-width="${isActive ? '1.6' : '1.2'}"/>
                </svg>
                <div class="folder-front">
                    <div class="folder-top-row">
                        <div class="folder-title-grp">
                            <span class="folder-icon-box" style="color:${esc(accent)};">
                                ${c.locked
                                    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`
                                    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`
                                }
                            </span>
                            <div class="folder-name">${c.pinned ? `<span class="pin-mini-dot"></span> ` : ''}${esc(c.name)}</div>
                        </div>
                        <div class="folder-actions-left">
                            <span class="folder-count-pill">${toFa(count)}</span>
                        </div>
                    </div>
                    <div class="folder-sub-pill">${esc(subText)}</div>
                </div>
            </div>
        </div>
    `;
}

export function renderScheduleBanner() {
    const slot = $('scheduleBannerSlot');
    if (!slot) return;

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const todayDay = today.getDay();
    const candidates = [];

    COURSES.forEach(c => {
        if (c.locked || !c.schedule) return;
        const { examDate, classDays, reminderTime } = c.schedule;
        if (examDate) {
            const parsed = new Date(`${examDate}T00:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
                const daysLeft = Math.round((parsed.getTime() - todayStart) / 86400000);
                if (daysLeft >= 0) {
                    candidates.push({
                        priority: daysLeft === 0 ? 0 : daysLeft,
                        course: c,
                        text: `نزدیک‌ترین امتحان: ${c.name}`,
                        meta: daysLeft === 0 ? 'امروز' : `${toFa(daysLeft)} روز مانده`,
                        color: !c.noColor && c.color ? c.color : 'var(--accent)'
                    });
                }
            }
        }
        if (Array.isArray(classDays) && classDays.includes(todayDay)) {
            candidates.push({
                priority: -1,
                course: c,
                text: `امروز کلاس ${c.name} داشتی • جزوه ثبت شد؟`,
                meta: reminderTime ? `یادآور ${toFa(reminderTime)}` : 'امروز',
                color: !c.noColor && c.color ? c.color : 'var(--accent)'
            });
        }
    });

    if (!candidates.length) {
        slot.innerHTML = '';
        return;
    }

    candidates.sort((a, b) => a.priority - b.priority);
    const best = candidates[0];
    slot.innerHTML = `
        <div class="schedule-banner" id="scheduleBannerBtn" role="button" tabindex="0">
            <div class="schedule-banner-main">
                <span class="schedule-banner-dot" style="background:${esc(best.color)};box-shadow:0 0 8px ${esc(best.color)};"></span>
                <span class="schedule-banner-text">${esc(best.text)}</span>
            </div>
            <span class="schedule-banner-meta">${esc(best.meta)}</span>
        </div>
    `;
    const btn = $('scheduleBannerBtn');
    if (btn) {
        btn.onclick = () => {
            state.filterCourse = best.course.id;
            renderCourses();
            renderNotes();
        };
    }
}

export function renderCourses() {
    renderScheduleBanner();
    const row = $('coursesRow');
    const allBtn = $('allCoursesBtn');
    if (allBtn) allBtn.textContent = `همه (${toFa(COURSES.length)})`;

    const sortedCourses = [...COURSES].sort((a, b) => {
        if (a.locked) return -1;
        if (b.locked) return 1;
        return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    });
    row.innerHTML = sortedCourses.map(c => renderFolderCardHtml(c, state.filterCourse === c.id, false)).join('');

    row.querySelectorAll('.folder-card').forEach(card => {
        card.onclick = e => {
            if (e.target.closest('.folder-del-btn')) return;
            state.filterCourse = card.dataset.cid;
            renderCourses();
            renderNotes();
        };
        attachLongPress(card, pt => openCategoryContextMenu(card.dataset.cid, card, refreshHome, pt));
    });

    row.querySelectorAll('[data-del-cid]').forEach(btn => {
        btn.onclick = e => {
            e.stopPropagation();
            const cid = btn.dataset.delCid;
            const idx = COURSES.findIndex(c => c.id === cid);
            if (idx === -1 || COURSES[idx].locked) return;
            COURSES.splice(idx, 1);
            NOTES.forEach(n => {
                if (n.courseId === cid) {
                    n.courseId = 'all';
                    n.courseName = 'همه جزوه‌ها';
                }
            });
            if (state.filterCourse === cid) state.filterCourse = 'all';
            renderCourses();
            renderNotes();
            showToast('دسته‌بندی حذف شد');
        };
    });

    if (!row.dataset.wheelBound) {
        row.dataset.wheelBound = '1';
        row.addEventListener('wheel', e => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                row.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    }
}

function renderThumb(note) {
    if (note.coverUrl) {
        return `<div class="note-thumb has-cover"><img class="thumb-cover-img" src="${esc(note.coverUrl)}" alt=""></div>`;
    }
    if (note.type === 'handwritten') {
        return `<div class="note-thumb paper live-hw"><canvas class="thumb-canvas" data-thumb-nid="${note.id}"></canvas></div>`;
    }
    const snippet = (note.paragraphs || []).map(p => p.text).join(' ').slice(0, 120);
    const badge = note.type === 'pdf' ? `<span class="thumb-badge">PDF</span>` : '';
    return `
        <div class="note-thumb live-doc ${note.type === 'pdf' ? 'pdf' : 'text'}">
            ${badge}
            <div class="thumb-doc-title">${esc(note.title)}</div>
            <div class="thumb-doc-text">${esc(snippet || 'بدون متن...')}</div>
        </div>
    `;
}

function getSortedNotes(rawList) {
    const orderMap = new Map(COURSES.map((c, idx) => [c.id, idx]));
    return [...rawList].sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        if (state.notesSort === 'alpha') {
            return String(a.title).localeCompare(String(b.title), 'fa');
        }
        if (state.notesSort === 'recent') {
            return (b.lastOpened || 0) - (a.lastOpened || 0);
        }
        const ia = orderMap.has(a.courseId) ? orderMap.get(a.courseId) : 999;
        const ib = orderMap.has(b.courseId) ? orderMap.get(b.courseId) : 999;
        return ia - ib;
    });
}

export function renderNotes() {
    const isAll = !state.filterCourse || state.filterCourse === 'all';
    const list = getSortedNotes(isAll ? NOTES : NOTES.filter(n => n.courseId === state.filterCourse));
    const sortLabels = { catOrder: 'اولویت دسته', recent: 'آخرین بازدید', alpha: 'حروف الفبا' };
    if ($('notesSortLbl')) {
        $('notesSortLbl').textContent = sortLabels[state.notesSort] || 'اولویت دسته';
    }
    const activeC = COURSES.find(c => c.id === state.filterCourse);
    $('notesTitle').textContent = !isAll && activeC ? `جزوه‌های ${activeC.name}` : 'همه جزوه‌ها';
    $('clearCourseBtn').classList.toggle('hidden', isAll);

    const listEl = $('notesList');
    listEl.style.animation = 'none';
    void listEl.offsetHeight;
    listEl.innerHTML = list.map((n, idx) => `
        <article class="note-row-card" data-nid="${n.id}" style="animation-delay:${idx * 42}ms;">
            <div class="note-info">
                <h3 class="note-title">${n.pinned ? `<span class="pin-mini-dot"></span> ` : ''}${esc(n.title)}</h3>
                <div class="note-meta">${esc(n.courseName)} • ${toFa(n.pages)} صفحه • ${esc(n.kind)}</div>
                <div class="thin-ready-row">
                    <div class="thin-ready"><div style="width:${n.ready}%;"></div></div>
                    <span class="thin-ready-pct">${toFa(n.ready)}٪</span>
                </div>
            </div>
            ${renderThumb(n)}
        </article>
    `).join('') || `<div style="text-align:center; padding:24px; color:var(--text-muted); font-size:12.5px;">جزوه‌ای در این دسته‌بندی نیست.</div>`;

    $('notesList').querySelectorAll('[data-thumb-nid]').forEach(canvas => {
        const note = NOTES.find(x => x.id === canvas.dataset.thumbNid);
        if (!note || !note.pageKeys || !note.pageKeys.length) return;
        const src = rawCanvases[note.pageKeys[0]] || rawCanvases.hw1;
        applyInkFilter(canvas, src, note.inkMode || 'ink', note.inkThreshold || 176, state.theme);
    });

    $('notesList').querySelectorAll('[data-nid]').forEach(el => {
        el.onclick = () => openReader(el.dataset.nid, false);
        attachLongPress(el, pt => openNoteContextMenu(el.dataset.nid, el, refreshHome, pt));
    });
}
