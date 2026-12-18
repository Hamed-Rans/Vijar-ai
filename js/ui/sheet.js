/* ============================================================
   ui/sheet.js — شیت کشویی پایین (Bottom Sheet)
   استفاده اصلی پله ۱: شیت افزودن «+»
   بعداً: شیت توضیح AI، خلاصه، پرش سریع صفحات و لیست نشانک‌ها
   بلور فقط روی بدنه ثابت شیت — مجاز (قانون ۴)
   ============================================================ */

const root = () => document.getElementById('sheet-root');

let current = null; // { backdrop, sheet, onClose }

/**
 * باز کردن شیت
 * @param {{title?: string, content: Node, onClose?: () => void, labelledBy?: string}} opts
 * @returns {{ close: () => void }}
 */
export function openSheet({ title = '', content, onClose = null }) {
  closeSheet(true); // شیت قبلی را ببند

  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';

  const sheet = document.createElement('section');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  if (title) sheet.setAttribute('aria-label', title);

  const grab = document.createElement('div');
  grab.className = 'sheet__grab';
  sheet.appendChild(grab);

  if (title) {
    const head = document.createElement('div');
    head.className = 'sheet__head';
    const h = document.createElement('h2');
    h.className = 'sheet__title';
    h.textContent = title; // متن پویا → textContent (ضد XSS)
    head.appendChild(h);
    sheet.appendChild(head);
  }

  const body = document.createElement('div');
  body.className = 'sheet__body';
  if (content) body.appendChild(content);
  sheet.appendChild(body);

  const r = root();
  r.appendChild(backdrop);
  r.appendChild(sheet);

  // انیمیتن ورود در همین فریم بعد از اتصال به DOM
  requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
  });

  const close = () => closeSheet();
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', onEsc);

  current = { backdrop, sheet, onClose };

  return { close };
}

function onEsc(e) {
  if (e.key === 'Escape') closeSheet();
}

/** بستن شیت فعلی */
export function closeSheet(immediate = false) {
  if (!current) return;
  const { backdrop, sheet, onClose } = current;
  current = null;

  document.removeEventListener('keydown', onEsc);
  backdrop.classList.remove('is-open');
  sheet.classList.remove('is-open');

  const remove = () => {
    backdrop.remove();
    sheet.remove();
  };

  if (immediate) remove();
  else setTimeout(remove, 260); // هم‌طول transition

  if (typeof onClose === 'function') onClose();
}

export function isSheetOpen() {
  return Boolean(current);
}
