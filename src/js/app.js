/* نقطه ورود برنامه و اتصال رویدادهای سراسری */
import { $, toFa, esc, showToast, openSheet, closeSheet } from './utils.js';
import { COURSES, NOTES, state } from './state.js';
import { renderCourses, renderNotes, renderFolderCardHtml } from './home.js';
import { openNewCategorySheet, openSortContextMenu } from './context-menu.js';
import { openReader, switchTab } from './reader.js';
import { renderMahak } from './mahak.js';
import { syncSimUI, applyTheme, openInkStudio, openSearchSheet } from './sheets.js';
import { openSettings } from './settings.js';

function toggleAddPopover(force) {
    const box = $('addMorphBox');
    const bd = $('addPopoverBackdrop');
    const next = typeof force === 'boolean' ? force : !box.classList.contains('open');
    box.classList.toggle('open', next);
    bd.classList.toggle('open', next);
}

document.addEventListener('DOMContentLoaded', () => {
    const lowCores = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 3;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lowCores || lowMem || reduceMotion) {
        document.documentElement.classList.add('low-perf');
    }

    $('sheetOverlay').addEventListener('click', e => {
        if (e.target === $('sheetOverlay')) closeSheet();
    });

    $('addPopoverBackdrop').onclick = () => toggleAddPopover(false);
    $('popInkBtn').onclick = () => { toggleAddPopover(false); openInkStudio(); };
    $('popPdfBtn').onclick = () => {
        toggleAddPopover(false);
        const id = 'n_pdf_' + Date.now();
        NOTES.unshift({ id, courseId: 'c2', courseName: 'ادبیات عرب', type: 'pdf', title: 'جزوه PDF جدید استاد', pages: 6, kind: 'PDF', ready: 0, currentPage: 0, bookmarks: [], paragraphs: [{ id: 'p_new', text: 'متن استخراج‌شده از فایل PDF تایپی.', excerpt: false, marks: [] }] });
        renderNotes(); openReader(id, false);
    };
    $('popTextBtn').onclick = () => {
        toggleAddPopover(false);
        const id = 'n_txt_' + Date.now();
        NOTES.unshift({ id, courseId: 'c3', courseName: 'فقه و اصول', type: 'text', title: 'یادداشت متنی جدید', pages: 1, kind: 'متنی', ready: 0, currentPage: 0, bookmarks: [], paragraphs: [{ id: 'pt_new', text: 'متن جزوه را اینجا بنویسید و سپس وارد ژرفا شوید.', excerpt: false, marks: [] }] });
        renderNotes(); openReader(id, false);
    };
    $('popCatBtn').onclick = () => {
        toggleAddPopover(false);
        openNewCategorySheet(() => { renderCourses(); renderNotes(); });
    };

    document.querySelectorAll('.nav-tab').forEach(b => b.onclick = () => { toggleAddPopover(false); switchTab(b.dataset.nav); });
    $('openAddBtn').onclick = () => toggleAddPopover();
    $('openSearchBtn').onclick = openSearchSheet;
    $('openProfileBtn').onclick = openSettings;
    $('brandBtn').onclick = () => { state.filterCourse = 'all'; renderCourses(); renderNotes(); };
    $('clearCourseBtn').onclick = () => { state.filterCourse = 'all'; renderCourses(); renderNotes(); };
    if ($('notesSortBtn')) {
        $('notesSortBtn').onclick = () => openSortContextMenu($('notesSortBtn'), () => renderNotes());
    }
    $('heroZharfaBtn').onclick = () => openReader('n_guide', true);

    $('allCoursesBtn').onclick = () => {
        openSheet(`
            <h3 style="margin:0; font-size:15px;">همه دسته‌بندی‌ها (${toFa(COURSES.length)})</h3>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-top:8px;">
                ${COURSES.map(c => renderFolderCardHtml(c, state.filterCourse === c.id, true)).join('')}
            </div>
        `);
        $('sheetPanel').querySelectorAll('[data-ac]').forEach(b => b.onclick = () => {
            state.filterCourse = b.dataset.ac; closeSheet(); renderCourses(); renderNotes();
        });
    };

    syncSimUI();
    renderCourses();
    renderNotes();
    renderMahak();
});
