import { api } from './api.js';
import {
  initNavbar,
  escapeHtml,
  renderAvatar,
  getRoleColor,
  formatDate,
  showLoading,
  showError,
  showEmpty,
} from './ui.js';

let currentSearchMode = 'id';

const tabsContainer = document.getElementById('search-mode-tabs');
const searchForm = document.getElementById('home-search-form');
const inputPlayerId = document.getElementById('input-player-id');
const inputServerId = document.getElementById('input-server-id');
const inputNickname = document.getElementById('input-nickname');
const inputSkyNickname = document.getElementById('input-sky-nickname');
const searchFeedback = document.getElementById('search-feedback');
const topHeroesContainer = document.getElementById('top-heroes-container');
const systemStatusContainer = document.getElementById('system-status-container');

function switchSearchMode(mode) {
  currentSearchMode = mode;
  searchFeedback.innerHTML = '';

  tabsContainer.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.searchMode === mode);
  });

  inputPlayerId.style.display = mode === 'id' ? 'block' : 'none';
  inputServerId.style.display = mode === 'id' ? 'block' : 'none';
  inputNickname.style.display = mode === 'nickname' ? 'block' : 'none';
  inputSkyNickname.style.display = mode === 'skyfacet' ? 'block' : 'none';
}

tabsContainer.addEventListener('click', (event) => {
  const btn = event.target.closest('.tab-btn');
  if (!btn) return;
  switchSearchMode(btn.dataset.searchMode);
});

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  searchFeedback.innerHTML = '';

  if (currentSearchMode === 'id') {
    const playerId = inputPlayerId.value.trim();
    const serverId = inputServerId.value.trim();

    if (!/^\d{1,32}$/.test(playerId) || !/^\d{1,16}$/.test(serverId)) {
      showError(searchFeedback, 'Введите корректные цифровые Player ID и Server ID.');
      return;
    }

    window.location.href = `./player.html?playerId=${encodeURIComponent(playerId)}&serverId=${encodeURIComponent(serverId)}`;
    return;
  }

  if (currentSearchMode === 'skyfacet') {
    const skyNick = inputSkyNickname.value.trim();
    if (!skyNick) {
      showError(searchFeedback, 'Введите никнейм игрока на Sky Facet.');
      return;
    }

    window.location.href = `./player.html?source=skyfacet&skyNickname=${encodeURIComponent(skyNick)}`;
    return;
  }

  // Поиск по никнейму (MLBB)
  const queryText = inputNickname.value.trim();
  if (!queryText) {
    showError(searchFeedback, 'Введите хотя бы часть никнейма для поиска.');
    return;
  }

  showLoading(searchFeedback, 'Ищем игроков...');
  try {
    const players = await api.searchPlayers(queryText);
    if (players.length === 0) {
      showEmpty(searchFeedback, `Игроки с никнеймом «${queryText}» не найдены.`);
      return;
    }

    searchFeedback.innerHTML = `
      <div class="grid-3">
        ${players
          .map(
            (p) => `
          <a class="card card-hover" href="./player.html?playerId=${encodeURIComponent(p.playerId)}&serverId=${encodeURIComponent(p.serverId)}" style="display:flex;align-items:center;gap:12px;padding:14px;">
            ${renderAvatar(p.avatarUrl, p.nickname)}
            <div>
              <div style="font-weight:700;">${escapeHtml(p.nickname)}</div>
              <div class="text-muted" style="font-size:0.84rem;">ID: ${escapeHtml(p.playerId)} (${escapeHtml(p.serverId)})</div>
              <div style="margin-top:4px;"><span class="badge badge-accent">${escapeHtml(p.currentRank)}</span></div>
            </div>
          </a>
        `
          )
          .join('')}
      </div>
    `;
  } catch (error) {
    showError(searchFeedback, error.message);
  }
});

async function loadTopHeroes() {
  showLoading(topHeroesContainer, 'Загружаем топ героев...');
  try {
    const heroes = await api.getTopHeroes({ limit: 6 });
    if (heroes.length === 0) {
      showEmpty(topHeroesContainer, 'Данные по топу героев пока отсутствуют.');
      return;
    }

    topHeroesContainer.innerHTML = heroes
      .map(
        (h) => `
      <a class="card card-hover" href="./hero.html?id=${encodeURIComponent(h.heroId)}">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          ${renderAvatar(h.imageUrl, h.name, { color: getRoleColor(h.role) })}
          <div>
            <div style="font-weight:700;font-size:1.05rem;">${escapeHtml(h.name)}</div>
            <span class="badge">${escapeHtml(h.role)}</span>
          </div>
        </div>
        <div class="grid-3" style="gap:8px;">
          <div class="stat-card" style="padding:8px 10px;">
            <div class="stat-label">Win Rate</div>
            <div class="stat-value text-win" style="font-size:1.05rem;">${h.winRate}%</div>
          </div>
          <div class="stat-card" style="padding:8px 10px;">
            <div class="stat-label">Pick Rate</div>
            <div class="stat-value text-accent" style="font-size:1.05rem;">${h.pickRate}%</div>
          </div>
          <div class="stat-card" style="padding:8px 10px;">
            <div class="stat-label">Ban Rate</div>
            <div class="stat-value text-gold" style="font-size:1.05rem;">${h.banRate}%</div>
          </div>
        </div>
      </a>
    `
      )
      .join('');
  } catch (error) {
    showError(topHeroesContainer, error.message);
  }
}

async function loadSystemStatus() {
  showLoading(systemStatusContainer, 'Проверяем состояние API...');
  try {
    const [health, skyStatus] = await Promise.all([
      api.getHealth(),
      api.getSkyFacetStatus(),
    ]);

    systemStatusContainer.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>PostgreSQL и Backend API</strong>
          <span class="badge badge-win">${escapeHtml(health.status.toUpperCase())}</span>
        </div>
        <div class="text-muted" style="font-size:0.88rem;">
          Время сервера БД: ${escapeHtml(formatDate(health.dbTime))}
        </div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Источник Sky Facet (FACEIT)</strong>
          <span class="badge ${skyStatus.status === 'active' ? 'badge-win' : 'badge-loss'}">${escapeHtml(skyStatus.status)}</span>
        </div>
        <div class="text-muted" style="font-size:0.88rem;">
          Последняя синхронизация: ${escapeHtml(formatDate(skyStatus.lastSyncAt))}
        </div>
      </div>
    `;
  } catch (error) {
    showError(systemStatusContainer, error.message);
  }
}

initNavbar('home');
loadTopHeroes();
loadSystemStatus();