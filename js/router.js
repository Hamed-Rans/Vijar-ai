/* ============================================================
   router.js — مسیریابی هش‌محور (سازگار با WebView کپاتور، بدون سرور)
   قالب: #/notes | #/search | #/settings | #/plus | #/mahak | #/note/<id>
   هر صفحه خودش را با register() ثبت می‌کند؛ app.js فقط راه‌اندازی است.
   ============================================================ */

const routes = new Map(); // 'notes' → handler(params, container)
const listeners = new Set();

let containerEl = null;
let notFoundHandler = null;

/** ثبت یک صفحه */
export function register(name, handler) {
  routes.set(name, handler);
}

/** شنونده تغییر مسیر (نوار پایین برای هایلایت تب استفاده می‌کند) */
export function onRouteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** پارس کنونی: { name: 'note', params: ['id123'] } */
export function parseHash(hash = location.hash) {
  const raw = (hash || '').replace(/^#\/?/, '').trim();
  const [name = '', ...params] = raw.split('/').filter(Boolean);
  return { name: name || 'notes', params };
}

export function navigate(path) {
  const clean = String(path).replace(/^#?\/?/, '');
  location.hash = `#/${clean}`;
}

/** نمایش صفحه پیش‌فرض برای مسیرهای ثبت‌نشده */
export function setNotFound(handler) {
  notFoundHandler = handler;
}

async function render() {
  if (!containerEl) return;
  const { name, params } = parseHash();
  const handler = routes.get(name);

  containerEl.innerHTML = '';
  const page = document.createElement('div');
  page.className = 'page';
  page.dataset.route = name;
  containerEl.appendChild(page);

  try {
    if (handler) {
      await handler(params, page);
    } else if (notFoundHandler) {
      await notFoundHandler(name, params, page);
    }
  } catch (err) {
    console.error(`خطا در رندر صفحه «${name}»:`, err);
    const box = document.createElement('div');
    box.className = 'empty-state';
    box.textContent = 'در نمایش این صفحه مشکلی پیش آمد.';
    page.appendChild(box);
  }

  // اسکرول به بالا با هر جابه‌جایی صفحه
  window.scrollTo(0, 0);

  listeners.forEach((fn) => {
    try {
      fn(name, params);
    } catch (e) {
      console.error(e);
    }
  });
}

/** شروع مسیریابی */
export function startRouter(container) {
  containerEl = container;
  window.addEventListener('hashchange', render);
  if (!location.hash) history.replaceState(null, '', '#/notes');
  render();
}
