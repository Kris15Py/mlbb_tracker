import { api, getToken, clearAuth, getStoredUser, setStoredUser } from './api.js';

const ROLE_COLORS = {
  Tank: '#38bdf8',
  Fighter: '#f97316',
  Assassin: '#a855f7',
  Mage: '#ec4899',
  Marksman: '#eab308',
  Support: '#22c55e',
};

// Обязательное экранирование текста для защиты от XSS-атак
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getInitials(name) {
  const clean = String(name || '?').trim();
  if (!clean) return '?';
  return clean.slice(0, 2).toUpperCase();
}

export function getRoleColor(role) {
  return ROLE_COLORS[role] || '#38bdf8';
}

// Безопасная отрисовка аватара или иконки героя:
// если реального URL нет или картинка не загрузилась, показывает инициалы без "битой" иконки
export function renderAvatar(imageUrl, label, { color = '#38bdf8', size = '' } = {}) {
  const initials = escapeHtml(getInitials(label));
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#38bdf8';
  const sizeClass = size === 'lg' ? 'lg' : '';

  const hasValidHttpUrl =
    typeof imageUrl === 'string' &&
    (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'));

  if (!hasValidHttpUrl) {
    return `
      <div class="avatar-box ${sizeClass}" style="background:${safeColor}">
        <span class="avatar-fallback" style="display:flex">${initials}</span>
      </div>
    `;
  }

  return `
    <div class="avatar-box ${sizeClass}" style="background:${safeColor}">
      <img
        src="${escapeHtml(imageUrl)}"
        alt="${escapeHtml(label)}"
        class="avatar-img"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
      >
      <span class="avatar-fallback" style="display:none">${initials}</span>
    </div>
  `;
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function showLoading(container, text = 'Загрузка данных...') {
  container.innerHTML = `
    <div class="state-box">
      <div class="spinner"></div>
      <div>${escapeHtml(text)}</div>
    </div>
  `;
}

export function showError(container, message) {
  container.innerHTML = `
    <div class="state-box state-error">
      <strong>Ошибка:</strong> ${escapeHtml(message)}
    </div>
  `;
}

export function showEmpty(container, message) {
  container.innerHTML = `
    <div class="state-box">${escapeHtml(message)}</div>
  `;
}

// Единая шапка для всех страниц (подсвечивает активный пункт и проверяет JWT)
export async function initNavbar(activePage) {
  const header = document.getElementById('navbar');
  if (!header) return;

  let user = getToken() ? getStoredUser() : null;

  const render = () => {
    const authBlock = user
      ? `
        <span class="nav-user-pill">Профиль: <strong>${escapeHtml(user.username)}</strong></span>
        <button id="logout-btn" class="btn btn-secondary btn-sm" type="button">Выйти</button>
      `
      : `
        <a class="btn btn-secondary btn-sm" href="./auth.html?tab=login">Вход</a>
        <a class="btn btn-primary btn-sm" href="./auth.html?tab=register">Регистрация</a>
      `;

    header.innerHTML = `
      <div class="container navbar-inner">
        <a class="brand" href="./index.html">
          <span class="brand-mark">ML</span>
          <span>MLBB Tracker</span>
        </a>
        <button id="menu-toggle-btn" class="menu-toggle" type="button">Меню</button>
        <nav class="nav-links">
          <a class="nav-link ${activePage === 'home' ? 'active' : ''}" href="./index.html">Главная</a>
          <a class="nav-link ${activePage === 'player' ? 'active' : ''}" href="./player.html">Игроки</a>
          <a class="nav-link ${activePage === 'heroes' ? 'active' : ''}" href="./heroes.html">Герои</a>
          <a class="nav-link ${activePage === 'favorites' ? 'active' : ''}" href="./favorites.html">Избранное</a>
        </nav>
        <div class="nav-auth">${authBlock}</div>
      </div>
    `;

    const toggleBtn = document.getElementById('menu-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        header.classList.toggle('open');
      });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        clearAuth();
        window.location.href = './index.html';
      });
    }
  };

  render();

  // Если есть токен — тихо сверяем его с сервером
  if (getToken()) {
    try {
      const freshUser = await api.getMe();
      user = freshUser;
      setStoredUser(freshUser);
      render();
    } catch (error) {
      if (error.status === 401) {
        clearAuth();
        user = null;
        render();
      }
    }
  }
}