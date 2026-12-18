/* ============================================================
   pages/plus.js — صفحه «ویژار پلاس»
   معرفی مزایای پلاس؛ فعال‌سازی/پرداخت واقعی در پله‌های بعدی.
   ============================================================ */

import { icon } from '../icons.js';
import { navigate } from '../router.js';

const FEATURES = [
  {
    iconName: 'mahak',
    title: 'تکرار هوشمند نامحدود',
    sub: 'مرور پراکنده بی‌سقف برای همه هایلایت‌ها و کارت‌های محک',
  },
  {
    iconName: 'layers',
    title: 'درس‌های بیشتر',
    sub: 'برداشتن محدودیت تعداد درس در نسخه رایگان',
  },
  {
    iconName: 'file',
    title: 'خروجی یک‌صفحه‌ای',
    sub: 'فشرده‌سازی کل جزوه یا درس در یک صفحه برای چاپ و مرور',
  },
  {
    iconName: 'sparkle',
    title: 'برش و توضیح AI',
    sub: 'توضیح بخش‌های دشوار جزوه با هوش مصنوعی (پله AI)',
  },
];

export function renderPlus(params, container) {
  const head = document.createElement('div');
  head.className = 'page-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'icon-btn';
  back.setAttribute('aria-label', 'بازگشت');
  back.innerHTML = icon('chevronRight');
  back.addEventListener('click', () => navigate('settings'));
  const h1 = document.createElement('h1');
  h1.className = 'page-head__title';
  h1.textContent = 'ویژار پلاس';
  head.append(back, h1);

  const hero = document.createElement('div');
  hero.className = 'plus-hero';
  const badge = document.createElement('span');
  badge.className = 'plus-hero__badge';
  badge.innerHTML = `${icon('sparkle')}<span></span>`;
  badge.querySelector('span').textContent = 'نسخه ویژه';
  const heroTitle = document.createElement('h1');
  heroTitle.textContent = 'ویژار پلاس';
  const heroP = document.createElement('p');
  heroP.textContent =
    'هرچه بیشتر جزوه بخوانید، مرورها دقیق‌تر می‌شوند؛ پلاس سقف‌های نسخه رایگان را برمی‌دارد.';
  hero.append(badge, heroTitle, heroP);

  const list = document.createElement('div');
  list.className = 'plus-features';

  for (const f of FEATURES) {
    const item = document.createElement('div');
    item.className = 'plus-feature';

    const ic = document.createElement('span');
    ic.className = 'plus-feature__icon';
    ic.innerHTML = icon(f.iconName);

    const text = document.createElement('span');
    text.className = 'plus-feature__text';
    const t = document.createElement('span');
    t.className = 'plus-feature__title';
    t.textContent = f.title;
    const s = document.createElement('span');
    s.className = 'plus-feature__sub';
    s.textContent = f.sub;
    text.append(t, s);

    const lock = document.createElement('span');
    lock.className = 'plus-feature__lock';
    lock.setAttribute('aria-label', 'قفل');
    lock.innerHTML = icon('lock');

    item.append(ic, text, lock);
    list.appendChild(item);
  }

  const cta = document.createElement('div');
  cta.className = 'plus-cta';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--primary';
  btn.disabled = true;
  btn.textContent = 'فعال‌سازی پلاس';
  const hint = document.createElement('p');
  hint.className = 'plus-cta__hint';
  hint.textContent = 'پرداخت و فعال‌سازی، در پله‌های بعدی اضافه می‌شود.';
  cta.append(btn, hint);

  container.append(head, hero, list, cta);
}
