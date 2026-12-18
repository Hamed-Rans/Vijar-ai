/* ============================================================
   header.js — هدر بالا (خلوت)
   راست: لوگوتایپ «ویژار» (فونت AvinyLogo) | چپ: جستجو + پروفایل/تنظیمات
   ============================================================ */

import { icon } from './icons.js';
import { navigate } from './router.js';

export function initHeader() {
  const header = document.getElementById('app-header');
  if (!header) return;

  header.innerHTML = '';

  const brand = document.createElement('a');
  brand.className = 'app-header__brand';
  brand.href = '#/notes';
  brand.textContent = 'ویژار'; // نام برند با فونت AvinyLogo (css/fonts.css)
  brand.setAttribute('aria-label', 'ویژار — خانه');

  const actions = document.createElement('div');
  actions.className = 'app-header__actions';

  const searchBtn = document.createElement('button');
  searchBtn.className = 'icon-btn';
  searchBtn.type = 'button';
  searchBtn.setAttribute('aria-label', 'جستجو');
  searchBtn.innerHTML = icon('search'); // آیکون استاتیک
  searchBtn.addEventListener('click', () => navigate('search'));

  const profileBtn = document.createElement('button');
  profileBtn.className = 'icon-btn';
  profileBtn.type = 'button';
  profileBtn.setAttribute('aria-label', 'پروفایل و تنظیمات');
  profileBtn.innerHTML = icon('user');
  profileBtn.addEventListener('click', () => navigate('settings'));

  actions.append(searchBtn, profileBtn);
  header.append(brand, actions);
}
