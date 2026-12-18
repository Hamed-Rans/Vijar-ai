/* ============================================================
   pages/notes.js — صفحه «جزوه‌ها»
   ۱) ردیف افقی درس‌ها (نام + تعداد جزوه + درصد محک)
   ۲) کارت «ادامه مطالعه» با میان‌بر «ورود به ژرفا»
   ۳) لیست کارت‌های جزوه (عنوان ۲خطی + متادیتا + نوار محک | تامبنیل چپ)
   همه داده‌ها واقعی و از IndexedDB.
   ============================================================ */

import { getAll, getAllByIndex } from '../db.js';
import { getLessonMahakPercent } from '../stats.js';
import { navigate } from '../router.js';
import { icon } from '../icons.js';
import { faNum, faPercent, faRelative, wordCount } from '../fmt.js';

const state = { lessonFilter: null };

export async function renderNotes(params, container) {
  // پارامتر #/lesson/<id> برای فیلتر اختیاری از ردیف درس‌ها
  state.lessonFilter = params[0] || null;

  const [lessons, notes] = await Promise.all([
    getAll('lessons'),
    getAll('notes'),
  ]);

  lessons.sort((a, b) => (a.order || 0) - (b.order || 0));
  notes.sort((a, b) => (b.lastOpenedAt || b.updatedAt || 0) - (a.lastOpenedAt || a.updatedAt || 0));

  const countsByLesson = {};
  const mahakByLesson = {};
  await Promise.all(
    lessons.map(async (l) => {
      countsByLesson[l.id] = (await getAllByIndex('notes', 'by_lesson', l.id)).length;
      mahakByLesson[l.id] = await getLessonMahakPercent(l.id);
    })
  );

  /* ---------- ۱) ردیف درس‌ها ---------- */
  const lessonsScroll = document.createElement('div');
  lessonsScroll.className = 'h-scroll';
  lessonsScroll.setAttribute('aria-label', 'درس‌ها');

  if (!lessons.length) {
    const hint = document.createElement('p');
    hint.className = 'search-meta';
    hint.textContent = 'هنوز درسی ثبت نشده است.';
    lessonsScroll.appendChild(hint);
  }

  for (const lesson of lessons) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'lesson-card';
    if (state.lessonFilter === lesson.id) card.style.borderColor = 'var(--accent)';

    const name = document.createElement('span');
    name.className = 'lesson-card__name line-clamp-2';
    name.textContent = lesson.name;

    const meta = document.createElement('span');
    meta.className = 'lesson-card__meta';
    const count = document.createElement('span');
    count.textContent = `${faNum(countsByLesson[lesson.id] || 0)} جزوه`;
    const mahak = document.createElement('span');
    mahak.className = 'lesson-card__mahak';
    mahak.textContent = faPercent(mahakByLesson[lesson.id] || 0);
    meta.append(count, mahak);

    card.append(name, meta);
    card.addEventListener('click', () => {
      navigate(state.lessonFilter === lesson.id ? 'notes' : `lesson/${lesson.id}`);
    });
    lessonsScroll.appendChild(card);
  }

  container.appendChild(lessonsScroll);

  /* ---------- ۲) کارت ادامه مطالعه ---------- */
  const continueNote =
    notes.find((n) => n.lastOpenedAt) ||
    notes[0] ||
    null;

  if (continueNote) {
    const lesson = lessons.find((l) => l.id === continueNote.lessonId);
    const card = document.createElement('article');
    card.className = 'continue-card';

    const kicker = document.createElement('div');
    kicker.className = 'continue-card__kicker';
    kicker.textContent = 'ادامه مطالعه';

    const title = document.createElement('h2');
    title.className = 'continue-card__title line-clamp-2';
    title.textContent = continueNote.title;

    const sub = document.createElement('div');
    sub.className = 'continue-card__sub';
    sub.textContent = [
      lesson ? lesson.name : '',
      continueNote.lastOpenedAt
        ? `آخرین بازدید ${faRelative(continueNote.lastOpenedAt)}`
        : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const foot = document.createElement('div');
    foot.className = 'continue-card__foot';

    const progressWrap = document.createElement('div');
    progressWrap.className = 'continue-card__progress';
    const progressLabel = document.createElement('div');
    progressLabel.className = 'note-card__meta';
    progressLabel.style.marginBottom = '4px';
    progressLabel.textContent = `${faPercent(continueNote.progress || 0)} خوانده‌شده`;
    const bar = buildProgress(continueNote.progress || 0);
    progressWrap.append(progressLabel, bar);

    const enterBtn = document.createElement('button');
    enterBtn.type = 'button';
    enterBtn.className = 'btn btn--primary';
    enterBtn.innerHTML = `${icon('enter')}<span>ورود به ژرفا</span>`;
    enterBtn.addEventListener('click', () => navigate(`note/${continueNote.id}`));

    foot.append(progressWrap, enterBtn);
    card.append(kicker, title, sub, foot);
    container.appendChild(card);
  }

  /* ---------- ۳) لیست کارت‌های جزوه ---------- */
  const head = document.createElement('div');
  head.className = 'section-title';
  const h2 = document.createElement('h2');
  h2.textContent = 'جزوه‌ها';
  const hint = document.createElement('span');
  hint.className = 'section-title__hint';
  const filtered = state.lessonFilter
    ? notes.filter((n) => n.lessonId === state.lessonFilter)
    : notes;
  hint.textContent = state.lessonFilter
    ? `${faNum(filtered.length)} جزوه در این درس`
    : `${faNum(filtered.length)} جزوه`;
  head.append(h2, hint);
  container.appendChild(head);

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const eh = document.createElement('h3');
    eh.textContent = 'جزوه‌ای نیست';
    const ep = document.createElement('p');
    ep.textContent = 'از دکمه «+» در نوار پایین جزوه اضافه کنید.';
    empty.append(eh, ep);
    container.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'note-list';

  const mahakCache = new Map(); // noteId → درصد محک همان جزوه

  for (const note of filtered) {
    const lesson = lessons.find((l) => l.id === note.lessonId);
    const hls = await getAllByIndex('highlights', 'by_note', note.id);
    const done = hls.filter(
      (h) => h.lastResult === 'known' || h.lastResult === 'forgot'
    ).length;
    const percent = hls.length ? Math.round((done / hls.length) * 100) : 0;
    mahakCache.set(note.id, percent);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'note-card';

    /* سمت راست: بدنه */
    const body = document.createElement('span');
    body.className = 'note-card__body';

    const title = document.createElement('span');
    title.className = 'note-card__title line-clamp-2';
    title.textContent = note.title;

    const meta = document.createElement('span');
    meta.className = 'note-card__meta';
    meta.append(
      metaPart(lesson ? lesson.name : 'بدون درس'),
      metaDot(),
      metaPart(note.kind === 'text' ? `${faNum(wordCountOf(note))} واژه` : 'تصویری'),
      metaDot(),
      metaPart(faRelative(note.updatedAt || note.createdAt))
    );

    const mahakRow = document.createElement('span');
    mahakRow.className = 'note-card__mahak';
    const mahakLabel = document.createElement('span');
    mahakLabel.className = 'note-card__mahak-label';
    mahakLabel.textContent = 'محک';
    mahakRow.append(mahakLabel, buildProgress(percent, true));

    body.append(title, meta, mahakRow);

    /* سمت چپ: تامبنیل عمودی ~60×76 */
    const thumb = document.createElement('span');
    thumb.className = 'note-card__thumb';
    if (note.thumbUrl) {
      const img = document.createElement('img');
      img.src = note.thumbUrl; // از IndexedDB/blob — نه URL بیرونی
      img.alt = '';
      thumb.appendChild(img);
    } else {
      const lines = document.createElement('span');
      lines.className = 'note-card__thumb-lines';
      lines.innerHTML = '<i></i><i></i><i></i><i></i><i></i>'; // ثابت
      thumb.appendChild(lines);
      const kind = document.createElement('span');
      kind.className = 'note-card__thumb-kind';
      kind.textContent = note.kind === 'text' ? 'متنی' : 'عکسی';
      thumb.appendChild(kind);
    }

    card.append(body, thumb);
    card.addEventListener('click', () => navigate(`note/${note.id}`));
    list.appendChild(card);
  }

  container.appendChild(list);
}

/* ---------- کمکی‌ها ---------- */

function buildProgress(percent, thin = false) {
  const wrap = document.createElement('span');
  wrap.className = thin ? 'progress progress--thin' : 'progress';
  const fill = document.createElement('span');
  fill.className = 'progress__fill';
  wrap.appendChild(fill);
  // scaleX پس از رندر تا انیمیشن دیده شود
  requestAnimationFrame(() => {
    fill.style.transform = `scaleX(${Math.min(100, Math.max(0, percent)) / 100})`;
  });
  return wrap;
}

function metaPart(text) {
  const s = document.createElement('span');
  s.textContent = text;
  return s;
}

function metaDot() {
  const d = document.createElement('span');
  d.className = 'dot';
  return d;
}

function wordCountOf(note) {
  if (!Array.isArray(note.blocks)) return 0;
  return note.blocks.reduce((sum, b) => sum + wordCount(b.text), 0);
}
