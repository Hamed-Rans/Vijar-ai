/* ============================================================
   pages/search.js — صفحه جستجو
   جستجوی زنده روی عنوان و متن جزوه‌ها + نام درس‌ها.
   رندر امن: اسنیپت با گره‌های DOM ساخته می‌شود (نه innerHTML).
   ============================================================ */

import { getAll } from '../db.js';
import { icon } from '../icons.js';
import { faNum } from '../fmt.js';

export async function renderSearch(params, container) {
  const [lessons, notes] = await Promise.all([getAll('lessons'), getAll('notes')]);
  const lessonName = (id) => lessons.find((l) => l.id === id)?.name || '';

  const head = document.createElement('div');
  head.className = 'search-bar';

  const field = document.createElement('label');
  field.className = 'search-field';
  field.innerHTML = icon('search'); // آیکون استاتیک

  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'جستجو در جزوه‌ها و درس‌ها…';
  input.setAttribute('aria-label', 'جستجو');
  input.value = params.join('/');
  field.appendChild(input);

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'icon-btn';
  clearBtn.setAttribute('aria-label', 'پاک کردن جستجو');
  clearBtn.innerHTML = icon('close');
  clearBtn.hidden = true;
  clearBtn.addEventListener('click', () => {
    input.value = '';
    input.focus();
    run('');
  });

  head.append(field, clearBtn);

  const meta = document.createElement('div');
  meta.className = 'search-meta';

  const results = document.createElement('div');
  results.className = 'result-list';

  container.append(head, meta, results);

  /* ---------- موتور جستجو ---------- */

  function run(rawQuery) {
    const q = rawQuery.trim().toLocaleLowerCase('fa');
    clearBtn.hidden = !q;
    results.innerHTML = '';
    meta.textContent = '';
    if (q.length < 2) {
      meta.textContent = q ? 'حداقل ۲ حرف بنویسید.' : 'عنوان جزوه، متن داخل آن یا نام درس را بنویسید.';
      return;
    }

    const hits = [];

    for (const note of notes) {
      const bodyText = Array.isArray(note.blocks)
        ? note.blocks.map((b) => b.text).join(' ')
        : '';
      const inTitle = note.title.toLocaleLowerCase('fa').includes(q);
      const idx = bodyText.toLocaleLowerCase('fa').indexOf(q);
      if (inTitle || idx >= 0) {
        hits.push({
          kind: 'جزوه',
          title: note.title,
          sub: lessonName(note.lessonId),
          snippetSource: bodyText,
          snippetIndex: idx,
          route: `note/${note.id}`,
        });
      }
    }

    for (const lesson of lessons) {
      if (lesson.name.toLocaleLowerCase('fa').includes(q)) {
        hits.push({
          kind: 'درس',
          title: lesson.name,
          sub: `${faNum(notes.filter((n) => n.lessonId === lesson.id).length)} جزوه`,
          snippetSource: '',
          snippetIndex: -1,
          route: `lesson/${lesson.id}`,
        });
      }
    }

    meta.textContent = hits.length
      ? `${faNum(hits.length)} نتیجه`
      : 'نتیجه‌ای پیدا نشد.';

    for (const hit of hits) results.appendChild(buildResult(hit, q));
  }

  input.addEventListener('input', () => run(input.value));
  run(input.value);
  requestAnimationFrame(() => input.focus());

  return { run };
}

/** ساخت ردیف نتیجه — اسنیپت با DOM امن و <mark> روی تطابق */
function buildResult(hit, q) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'result-item';

  const kind = document.createElement('span');
  kind.className = 'result-item__kind';
  kind.textContent = hit.sub ? `${hit.kind} · ${hit.sub}` : hit.kind;

  const title = document.createElement('span');
  title.className = 'result-item__title';
  title.textContent = hit.title;

  item.append(kind, title);

  if (hit.snippetSource && hit.snippetIndex >= 0) {
    const snippet = document.createElement('span');
    snippet.className = 'result-item__snippet';
    buildHighlightedSnippet(snippet, hit.snippetSource, hit.snippetIndex, q.length);
    item.appendChild(snippet);
  } else if (hit.snippetSource) {
    const snippet = document.createElement('span');
    snippet.className = 'result-item__snippet';
    snippet.textContent = hit.snippetSource.slice(0, 120); // textContent امن
    item.appendChild(snippet);
  }

  item.addEventListener('click', () => {
    location.hash = `#/${hit.route}`;
  });

  return item;
}

/** متن ← (متن سالم + بخش هایلایت‌شده) بدون innerHTML برای داده پویا */
function buildHighlightedSnippet(host, source, index, matchLen) {
  const start = Math.max(0, index - 40);
  const end = Math.min(source.length, index + matchLen + 70);

  if (start > 0) host.appendChild(document.createTextNode('…'));

  if (start < index) {
    host.appendChild(document.createTextNode(source.slice(start, index)));
  }

  const mark = document.createElement('mark');
  mark.textContent = source.slice(index, index + matchLen);
  host.appendChild(mark);

  if (index + matchLen < end) {
    host.appendChild(document.createTextNode(source.slice(index + matchLen, end)));
  }

  if (end < source.length) host.appendChild(document.createTextNode('…'));
}
