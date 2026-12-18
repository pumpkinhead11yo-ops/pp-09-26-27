const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const ICONS = {
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  star: '<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9Z"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 3.5-6 8-6s7.2 2 8 6"/>',
  pin: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>'
};

function icon(name, className = '') {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function formatPrice(value) {
  return `${new Intl.NumberFormat('ru-RU').format(Number(value || 0))} ₽`;
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

function yandexReviewUrl(id) {
  return `https://yandex.ru/maps/org/175755841866/reviews/?reviews%5B0%5D=${encodeURIComponent(id)}`;
}

function formatReviewDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function reviewSourceLabel(source) {
  return source === 'yandex' ? 'Яндекс Карты' : 'Сайт студии';
}

function reviewSourceUrl(review) {
  if (!review) return '';
  if (review.url) return review.url;
  if (review.source === 'yandex' && review.id) return yandexReviewUrl(review.id);
  return '';
}

function plural(count, one, few, many) {
  const n = Math.abs(Number(count)) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

function statusLabel(status) {
  return {
    new: 'Новая',
    confirmed: 'Подтверждена',
    done: 'Выполнена',
    cancelled: 'Отменена'
  }[status] || status;
}

function getToken() {
  return localStorage.getItem('mbr_token') || '';
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('mbr_user'));
  } catch {
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem('mbr_token', token);
  localStorage.setItem('mbr_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('mbr_token');
  localStorage.removeItem('mbr_user');
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(path, { ...options, headers });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    if (response.status === 401) clearSession();
    throw new Error(data?.error || 'Что-то пошло не так');
  }
  return data;
}

function toast(message, isError = false) {
  let box = $('.toast-box');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast-box';
    document.body.append(box);
  }
  const item = document.createElement('div');
  item.className = `toast${isError ? ' is-error' : ''}`;
  item.textContent = message;
  box.append(item);
  setTimeout(() => item.remove(), 3800);
}

function brandMarkup(className = 'brand-logo') {
  return `<img class="${className}" src="/images/logo-mark.png" alt="" aria-hidden="true" decoding="async">`;
}

function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) digits = `7${digits.slice(1)}`;
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits.startsWith('7')) return `+${digits}`;
  return '';
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

function initPhoneCopy() {
  $$('a[href^="tel:"]').forEach(link => {
    if (link.dataset.copyReady) return;
    link.dataset.copyReady = 'true';
    link.addEventListener('click', async event => {
      event.preventDefault();
      const phone = link.getAttribute('href').replace(/^tel:/i, '').trim();
      try {
        await copyText(phone);
        toast(`Телефон ${phone} скопирован`);
      } catch {
        toast('Не удалось скопировать телефон', true);
      }
    });
  });
}

function currentPage() {
  return location.pathname.split('/').pop() || 'index.html';
}

function navClass(page) {
  return currentPage() === page ? ' class="is-active"' : '';
}

function renderHeader() {
  const host = $('#site-header');
  if (!host) return;
  const user = getUser();
  const accountHref = user ? '/profile.html' : '/login.html';
  const accountTitle = user ? user.name : 'Войти';

  host.outerHTML = `<header class="site-head" id="site-header">
    <div class="head-in glass">
      <a class="brand" href="/" aria-label="My Body Room – на главную">
        ${brandMarkup()}
        <span class="brand-name">My Body Room</span>
      </a>
      <nav class="nav" aria-label="Основная навигация">
        <a href="/services.html"${navClass('services.html')}>Услуги</a>
        <a href="/about.html"${navClass('about.html')}>О студии</a>
        <a href="/reviews.html"${navClass('reviews.html')}>Отзывы</a>
        <a href="/contacts.html"${navClass('contacts.html')}>Контакты</a>
      </nav>
      <div class="head-acts">
        <a class="account-link" href="${accountHref}" title="${escapeHtml(accountTitle)}" aria-label="${escapeHtml(accountTitle)}">${icon('user')}</a>
        <a class="btn btn-terra" href="/services.html">Записаться</a>
        <button class="burger" type="button" aria-label="Открыть меню" aria-expanded="false"><span></span></button>
      </div>
    </div>
  </header>
  <div class="menu" id="menu" aria-hidden="true">
    <nav aria-label="Мобильная навигация">
      <a href="/"${currentPage() === 'index.html' ? ' class="is-active"' : ''}>Главная</a>
      <a href="/services.html"${navClass('services.html')}>Услуги</a>
      <a href="/about.html"${navClass('about.html')}>О студии</a>
      <a href="/reviews.html"${navClass('reviews.html')}>Отзывы</a>
      <a href="/contacts.html"${navClass('contacts.html')}>Контакты</a>
      <a href="${accountHref}">${user ? 'Кабинет' : 'Войти'}</a>
      ${user?.role === 'admin' ? '<a href="/admin.html">Админ-панель</a>' : ''}
    </nav>
    <div class="menu-foot">
      <span>Оренбург, Салмышская, 67/2</span>
      <a class="link-arrow" href="tel:+79228772977">+7 922 877-29-77 ${icon('arrow')}</a>
    </div>
  </div>`;
}

function renderFooter() {
  const host = $('#site-footer');
  if (!host) return;
  host.outerHTML = `<footer class="site-foot" id="site-footer">
    <div class="container">
      <div class="foot-top">
        <div class="foot-brand">
          <a class="foot-brand-link" href="/" aria-label="My Body Room – на главную">
            <img class="foot-logo" src="/images/logo-mark.png" alt="My Body Room" decoding="async">
          </a>
          <p class="foot-desc">Студия омоложения и моделирования фигуры в Оренбурге. Аппаратные методики, массаж и забота о теле.</p>
        </div>
        <div class="foot-col">
          <h4>Студия</h4>
          <a href="/about.html">О нас</a>
          <a href="/services.html">Услуги</a>
          <a href="/reviews.html">Отзывы</a>
          <a href="/contacts.html">Контакты</a>
        </div>
        <div class="foot-col">
          <h4>Связь</h4>
          <a href="tel:+79228772977">+7 922 877-29-77</a>
          <a href="https://wa.me/79228772977" target="_blank" rel="noopener">WhatsApp</a>
          <a href="https://vk.ru/mybodyroom" target="_blank" rel="noopener">VK</a>
        </div>
        <div class="foot-col">
          <h4>Адрес</h4>
          <p>Оренбург,<br>Салмышская, 67/2</p>
          <a href="https://yandex.ru/maps/org/175755841866" target="_blank" rel="noopener">Построить маршрут</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderTaskbar() {
  const host = $('#taskbar');
  if (!host) return;
  const page = currentPage();
  host.outerHTML = `<nav class="taskbar" id="taskbar" aria-label="Быстрая навигация">
    <a href="/"${page === 'index.html' || page === '' ? ' class="is-active"' : ''}>${icon('home')}<span>Главная</span></a>
    <a href="/services.html"${page === 'services.html' ? ' class="is-active"' : ''}>${icon('grid')}<span>Услуги</span></a>
    <a class="task-main" href="/services.html" aria-label="Записаться">${icon('calendar')}<span>Записаться</span></a>
    <a href="/profile.html"${page === 'profile.html' ? ' class="is-active"' : ''}>${icon('user')}<span>Кабинет</span></a>
    <a href="/contacts.html"${page === 'contacts.html' ? ' class="is-active"' : ''}>${icon('pin')}<span>Контакты</span></a>
  </nav>`;
}

function initHeader() {
  const header = $('.site-head');
  const burger = $('.burger');
  const menu = $('#menu');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const closeMenu = () => {
    if (!menu) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    burger?.classList.remove('is-open');
    burger?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
  };

  burger?.addEventListener('click', () => {
    if (!menu) return;
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('is-locked', open);
  });

  menu?.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
}

function initReveal() {
  const items = $$('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) {
    items.forEach(item => item.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px' });
  items.forEach(item => observer.observe(item));
}

function initLogout() {
  $$('[data-logout]').forEach(button => {
    button.addEventListener('click', async event => {
      event.preventDefault();
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch {}
      clearSession();
      location.href = '/';
    });
  });
}

function starRow(rating = 5) {
  const count = Math.round(Number(rating) || 5);
  return `<span class="stars" aria-label="Оценка ${count} из 5">${Array.from({ length: 5 }, (_, index) => icon('star', index < count ? '' : 'is-empty')).join('')}</span>`;
}

document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderFooter();
  renderTaskbar();
  initHeader();
  initPhoneCopy();
  initReveal();
  initLogout();
});
