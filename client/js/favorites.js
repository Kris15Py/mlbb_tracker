import { api, getToken, clearAuth } from './api.js';
import {
  initNavbar,
  escapeHtml,
  renderAvatar,
  getRoleColor,
  formatDate,
  showLoading,
  showError,
} from './ui.js';

const container = document.getElementById('favorites-container');
let favoriteItems = [];

function renderAuthRequired() {
  const redirect = encodeURIComponent('./favorites.html');
  container.innerHTML = `
    <div class="card" style="max-width: 520px; margin: 24px auto; text-align: center;">
      <h2 style="margin-top: 0;">Требуется авторизация</h2>
      <p class="text-muted">
        Список избранного привязан к вашему аккаунту. Войдите или зарегистрируйтесь, чтобы сохранять игроков и героев.
      </p>
      <div style="display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
        <a class="btn btn-primary" href="./auth.html?tab=login&redirect=${redirect}">Войти</a>
        <a class="btn btn-secondary" href="./auth.html?tab=register&redirect=${redirect}">Регистрация</a>
      </div>
    </div>
  `;
}

function renderFavoritesList() {
  if (favoriteItems.length === 0) {
    container.innerHTML = `
      <div class="state-box">
        <p style="margin-top:0;">Ваш список избранного пока пуст.</p>
        <p class="text-muted" style="font-size:0.9rem;">
          Откройте профиль любого игрока или страницу героя и нажмите «Добавить в избранное».
        </p>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap;">
          <a class="btn btn-primary btn-sm" href="./player.html?playerId=900000001&serverId=9001">Открыть демо-игрока</a>
          <a class="btn btn-secondary btn-sm" href="./heroes.html">Выбрать героя</a>
        </div>
      </div>
    `;
    return;
  }

  const players = favoriteItems.filter((f) => f.targetType === 'player' && f.player);
  const heroes = favoriteItems.filter((f) => f.targetType === 'hero' && f.hero);

  container.innerHTML = `
    <section style="margin-bottom: 28px;">
      <div class="section-header" style="margin-top: 0;">
        <h2 class="section-title">Избранные игроки (${players.length})</h2>
      </div>
      ${
        players.length > 0
          ? `
        <div class="grid-3">
          ${players
            .map(
              (f) => `
            <div class="card">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                ${renderAvatar(f.player.avatarUrl, f.player.nickname)}
                <div>
                  <div style="font-weight:700;font-size:1.05rem;">${escapeHtml(f.player.nickname)}</div>
                  <div class="text-muted" style="font-size:0.84rem;">
                    ID: ${escapeHtml(f.player.playerId)} (${escapeHtml(f.player.serverId)})
                  </div>
                  <span class="badge badge-gold" style="margin-top:4px;">${escapeHtml(f.player.currentRank)}</span>
                </div>
              </div>
              <div class="text-muted" style="font-size:0.78rem;margin-bottom:12px;">
                Добавлен: ${escapeHtml(formatDate(f.createdAt))}
              </div>
              <div style="display:flex;gap:8px;">
                <a class="btn btn-secondary btn-sm" style="flex:1;" href="./player.html?playerId=${encodeURIComponent(f.player.playerId)}&serverId=${encodeURIComponent(f.player.serverId)}">
                  Открыть профиль
                </a>
                <button class="btn btn-danger btn-sm remove-fav-btn" data-fav-id="${f.id}" type="button">
                  Удалить
                </button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : '<div class="state-box">В избранном пока нет игроков.</div>'
      }
    </section>

    <section>
      <div class="section-header">
        <h2 class="section-title">Избранные герои (${heroes.length})</h2>
      </div>
      ${
        heroes.length > 0
          ? `
        <div class="grid-3">
          ${heroes
            .map(
              (f) => `
            <div class="card">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                ${renderAvatar(f.hero.imageUrl, f.hero.name, { color: getRoleColor(f.hero.role) })}
                <div>
                  <div style="font-weight:700;font-size:1.05rem;">${escapeHtml(f.hero.name)}</div>
                  <span class="badge badge-accent" style="margin-top:4px;">${escapeHtml(f.hero.role)}</span>
                </div>
              </div>
              <div class="text-muted" style="font-size:0.78rem;margin-bottom:12px;">
                Добавлен: ${escapeHtml(formatDate(f.createdAt))}
              </div>
              <div style="display:flex;gap:8px;">
                <a class="btn btn-secondary btn-sm" style="flex:1;" href="./hero.html?id=${encodeURIComponent(f.hero.id)}">
                  Страница героя
                </a>
                <button class="btn btn-danger btn-sm remove-fav-btn" data-fav-id="${f.id}" type="button">
                  Удалить
                </button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : '<div class="state-box">В избранном пока нет героев.</div>'
      }
    </section>
  `;

  container.querySelectorAll('.remove-fav-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const favId = Number(btn.dataset.favId);
      btn.disabled = true;
      btn.textContent = '...';

      try {
        await api.removeFavorite(favId);
        favoriteItems = favoriteItems.filter((item) => item.id !== favId);
        renderFavoritesList();
      } catch (error) {
        showError(container, error.message);
      }
    });
  });
}

async function loadFavorites() {
  if (!getToken()) {
    renderAuthRequired();
    return;
  }

  showLoading(container, 'Загружаем избранное...');

  try {
    favoriteItems = await api.getFavorites();
    renderFavoritesList();
  } catch (error) {
    if (error.status === 401) {
      clearAuth();
      renderAuthRequired();
      return;
    }
    showError(container, error.message);
  }
}

initNavbar('favorites');
loadFavorites();