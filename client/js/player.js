import { api, getToken } from './api.js';
import {
  initNavbar,
  escapeHtml,
  renderAvatar,
  getRoleColor,
  formatDuration,
  formatDate,
  showLoading,
  showError,
  showEmpty,
} from './ui.js';
import { loadSkyFacetProfile } from './skyfacetTab.js';

const MATCHES_PER_PAGE = 5;

const params = new URLSearchParams(window.location.search);
let activeSource = params.get('source') === 'skyfacet' ? 'skyfacet' : 'ingame';

const sourceTabs = document.getElementById('source-tabs');
const ingameLookupForm = document.getElementById('ingame-lookup-form');
const ingamePlayerIdInput = document.getElementById('ingame-player-id');
const ingameServerIdInput = document.getElementById('ingame-server-id');
const skyfacetLookupForm = document.getElementById('skyfacet-lookup-form');
const skyfacetNicknameInput = document.getElementById('skyfacet-nickname-input');

const ingameSection = document.getElementById('ingame-section');
const skyfacetSection = document.getElementById('skyfacet-section');

const matchModal = document.getElementById('match-modal');
const matchModalTitle = document.getElementById('match-modal-title');
const matchModalBody = document.getElementById('match-modal-body');
const matchModalClose = document.getElementById('match-modal-close');

let winLossChart = null;
let heroesBarChart = null;

// Состояние внутриигровой истории для фильтрации и пагинации
let currentPlayerId = params.get('playerId') || '';
let currentServerId = params.get('serverId') || '';
let currentSkyNickname = params.get('skyNickname') || '';
let currentMode = '';
let loadedMatches = [];
let currentPage = 1;
let favoriteEntryId = null;
let ingameInitialized = false;
let skyfacetInitialized = false;

function openModal(title, htmlContent) {
  matchModalTitle.textContent = title;
  matchModalBody.innerHTML = htmlContent;
  matchModal.classList.add('open');
}

function setModalContent(title, htmlContent) {
  matchModalTitle.textContent = title;
  matchModalBody.innerHTML = htmlContent;
}

function closeModal() {
  matchModal.classList.remove('open');
}

matchModalClose.addEventListener('click', closeModal);
matchModal.addEventListener('click', (event) => {
  if (event.target === matchModal) closeModal();
});

function switchSourceTab(source) {
  activeSource = source;

  sourceTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.source === source);
  });

  ingameLookupForm.style.display = source === 'ingame' ? 'flex' : 'none';
  skyfacetLookupForm.style.display = source === 'skyfacet' ? 'flex' : 'none';
  ingameSection.style.display = source === 'ingame' ? 'block' : 'none';
  skyfacetSection.style.display = source === 'skyfacet' ? 'block' : 'none';

  if (source === 'ingame' && !ingameInitialized) {
    ingameInitialized = true;
    loadInGameProfile();
  }

  if (source === 'skyfacet' && !skyfacetInitialized) {
    skyfacetInitialized = true;
    loadSkyFacetProfile({
      container: skyfacetSection,
      nickname: currentSkyNickname,
      nicknameInput: skyfacetNicknameInput,
      openModal,
      setModalContent,
    });
  }
}

sourceTabs.addEventListener('click', (event) => {
  const btn = event.target.closest('.tab-btn');
  if (!btn) return;
  switchSourceTab(btn.dataset.source);
});

ingameLookupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const pid = ingamePlayerIdInput.value.trim();
  const sid = ingameServerIdInput.value.trim();

  if (!/^\d{1,32}$/.test(pid) || !/^\d{1,16}$/.test(sid)) {
    showError(ingameSection, 'Введите корректные цифровые Player ID и Server ID.');
    return;
  }

  window.location.href = `./player.html?playerId=${encodeURIComponent(pid)}&serverId=${encodeURIComponent(sid)}`;
});

skyfacetLookupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const nick = skyfacetNicknameInput.value.trim();
  if (!nick) {
    showError(skyfacetSection, 'Введите никнейм игрока на Sky Facet.');
    return;
  }
  window.location.href = `./player.html?source=skyfacet&skyNickname=${encodeURIComponent(nick)}`;
});

function renderPlayerCharts(profile, heroStats) {
  if (typeof window.Chart === 'undefined') return;

  if (winLossChart) {
    winLossChart.destroy();
    winLossChart = null;
  }
  if (heroesBarChart) {
    heroesBarChart.destroy();
    heroesBarChart = null;
  }

  const wlCanvas = document.getElementById('player-wl-chart');
  if (wlCanvas && profile.matches > 0) {
    winLossChart = new window.Chart(wlCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Победы', 'Поражения'],
        datasets: [
          {
            data: [profile.wins, profile.losses],
            backgroundColor: ['#22c55e', '#ef4444'],
            borderColor: '#141c2b',
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#f1f5f9' } },
        },
      },
    });
  }

  const heroesCanvas = document.getElementById('player-heroes-chart');
  const topHeroes = (heroStats.heroes || []).slice(0, 5);
  if (heroesCanvas && topHeroes.length > 0) {
    heroesBarChart = new window.Chart(heroesCanvas, {
      type: 'bar',
      data: {
        labels: topHeroes.map((h) => h.name),
        datasets: [
          {
            label: 'Матчи',
            data: topHeroes.map((h) => h.matches),
            backgroundColor: 'rgba(56, 189, 248, 0.7)',
            borderRadius: 6,
          },
          {
            label: 'Победы',
            data: topHeroes.map((h) => h.wins),
            backgroundColor: 'rgba(34, 197, 94, 0.75)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#f1f5f9' } },
        },
        scales: {
          x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#94a3b8' },
            grid: { color: 'rgba(37, 50, 74, 0.5)' },
          },
        },
      },
    });
  }
}

async function setupPlayerFavoriteButton(profile) {
  const btn = document.getElementById('player-fav-btn');
  const feedback = document.getElementById('player-fav-feedback');
  if (!btn) return;

  if (!getToken()) {
    btn.textContent = 'Войдите для избранного';
    btn.addEventListener('click', () => {
      const redirect = encodeURIComponent(
        `./player.html?playerId=${profile.playerId}&serverId=${profile.serverId}`
      );
      window.location.href = `./auth.html?tab=login&redirect=${redirect}`;
    });
    return;
  }

  try {
    const favs = await api.getFavorites();
    const existing = favs.find((f) => f.player && f.player.id === profile.id);
    if (existing) {
      favoriteEntryId = existing.id;
      btn.textContent = 'Убрать из избранного';
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-danger');
    } else {
      btn.textContent = 'Добавить в избранное';
    }
  } catch {
    btn.textContent = 'Добавить в избранное';
  }

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    feedback.textContent = '';

    try {
      if (favoriteEntryId) {
        await api.removeFavorite(favoriteEntryId);
        favoriteEntryId = null;
        btn.textContent = 'Добавить в избранное';
        btn.classList.remove('btn-danger');
        btn.classList.add('btn-primary');
      } else {
        const created = await api.addFavorite({
          playerId: profile.playerId,
          serverId: profile.serverId,
        });
        favoriteEntryId = created.id;
        btn.textContent = 'Убрать из избранного';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-danger');
      }
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      btn.disabled = false;
    }
  });
}

function renderMatchesTable() {
  const tableContainer = document.getElementById('ingame-matches-list');
  const heroFilterInput = document.getElementById('ingame-hero-filter');
  if (!tableContainer) return;

  const heroQuery = heroFilterInput ? heroFilterInput.value.trim().toLowerCase() : '';
  const filtered = heroQuery
    ? loadedMatches.filter((m) => m.hero.name.toLowerCase().includes(heroQuery))
    : loadedMatches;

  if (filtered.length === 0) {
    showEmpty(
      tableContainer,
      currentMode
        ? `Матчи в режиме ${currentMode} не найдены.`
        : 'История матчей пока пуста.'
    );
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / MATCHES_PER_PAGE));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * MATCHES_PER_PAGE;
  const pageItems = filtered.slice(start, start + MATCHES_PER_PAGE);

  tableContainer.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Герой</th>
            <th>Режим</th>
            <th>Результат</th>
            <th>K / D / A</th>
            <th>KDA</th>
            <th>Длительность</th>
            <th>Дата</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${pageItems
            .map(
              (m) => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:10px;">
                  ${renderAvatar(m.hero.imageUrl, m.hero.name, { color: getRoleColor(m.hero.role) })}
                  <div>
                    <a href="./hero.html?id=${encodeURIComponent(m.hero.id)}" style="font-weight:700;">
                      ${escapeHtml(m.hero.name)}
                    </a>
                    <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(m.hero.role)}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge">${escapeHtml(m.mode)}</span></td>
              <td>
                <span class="badge ${m.won ? 'badge-win' : 'badge-loss'}">
                  ${m.won ? 'Победа' : 'Поражение'}
                </span>
                ${m.mvp ? '<span class="badge badge-gold" style="margin-left:4px;">MVP</span>' : ''}
              </td>
              <td>${m.kills} / ${m.deaths} / ${m.assists}</td>
              <td><strong>${m.kda}</strong></td>
              <td>${escapeHtml(formatDuration(m.durationSeconds))}</td>
              <td class="text-muted">${escapeHtml(formatDate(m.playedAt))}</td>
              <td>
                <button class="btn btn-secondary btn-sm view-match-btn" data-match-id="${m.matchId}" type="button">
                  Подробнее
                </button>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">
      <span class="text-muted" style="font-size:0.86rem;">
        Страница ${currentPage} из ${totalPages} (всего матчей: ${filtered.length})
      </span>
      <div style="display:flex;gap:8px;">
        <button id="prev-matches-page" class="btn btn-secondary btn-sm" type="button" ${currentPage <= 1 ? 'disabled' : ''}>
          ← Назад
        </button>
        <button id="next-matches-page" class="btn btn-secondary btn-sm" type="button" ${currentPage >= totalPages ? 'disabled' : ''}>
          Вперёд →
        </button>
      </div>
    </div>
  `;

  const prevBtn = document.getElementById('prev-matches-page');
  const nextBtn = document.getElementById('next-matches-page');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage -= 1;
        renderMatchesTable();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (currentPage < totalPages) {
        currentPage += 1;
        renderMatchesTable();
      }
    });
  }

  tableContainer.querySelectorAll('.view-match-btn').forEach((btn) => {
    btn.addEventListener('click', () => openInGameMatchDetails(btn.dataset.matchId));
  });
}

async function openInGameMatchDetails(matchId) {
  openModal(`Матч #${matchId}`, '<div class="state-box"><div class="spinner"></div><div>Загрузка...</div></div>');
  try {
    const match = await api.getMatchById(matchId);
    setModalContent(
      `Матч #${match.id} — ${match.mode} (Сезон ${match.season})`,
      `
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <span class="badge badge-accent">Дата: ${escapeHtml(formatDate(match.playedAt))}</span>
        <span class="badge">Длительность: ${escapeHtml(formatDuration(match.durationSeconds))}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Команда</th>
              <th>Игрок</th>
              <th>Герой</th>
              <th>K / D / A</th>
              <th>KDA</th>
              <th>Итог</th>
            </tr>
          </thead>
          <tbody>
            ${match.participants
              .map(
                (p) => `
              <tr>
                <td><span class="badge ${p.team === 'Blue' ? 'badge-accent' : 'badge-loss'}">${escapeHtml(p.team)}</span></td>
                <td>
                  <a href="./player.html?playerId=${encodeURIComponent(p.player.playerId)}&serverId=${encodeURIComponent(p.player.serverId)}" style="font-weight:700;">
                    ${escapeHtml(p.player.nickname)}
                  </a>
                </td>
                <td>${escapeHtml(p.hero.name)} <span class="text-muted">(${escapeHtml(p.hero.role)})</span></td>
                <td>${p.kills} / ${p.deaths} / ${p.assists}</td>
                <td><strong>${p.kda}</strong></td>
                <td>
                  <span class="badge ${p.won ? 'badge-win' : 'badge-loss'}">${p.won ? 'Победа' : 'Поражение'}</span>
                  ${p.mvp ? '<span class="badge badge-gold" style="margin-left:4px;">MVP</span>' : ''}
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
    );
  } catch (error) {
    showError(matchModalBody, error.message);
  }
}

async function fetchMatchesForMode(mode) {
  currentMode = mode;
  currentPage = 1;
  const listEl = document.getElementById('ingame-matches-list');
  if (listEl) showLoading(listEl, 'Загружаем историю матчей...');

  try {
    const data = await api.getPlayerMatches(currentPlayerId, currentServerId, mode);
    loadedMatches = data.matches || [];
    renderMatchesTable();
  } catch (error) {
    if (listEl) showError(listEl, error.message);
  }
}

async function loadInGameProfile() {
  if (!currentPlayerId || !currentServerId) {
    showEmpty(
      ingameSection,
      'Введите Player ID и Server ID сверху (например, 900000001 и 9001) или нажмите «Демо-профиль».'
    );
    return;
  }

  ingamePlayerIdInput.value = currentPlayerId;
  ingameServerIdInput.value = currentServerId;
  showLoading(ingameSection, 'Загружаем внутриигровой профиль...');

  try {
    const [profile, heroStats, matchesData] = await Promise.all([
      api.getPlayerProfile(currentPlayerId, currentServerId),
      api.getPlayerHeroStats(currentPlayerId, currentServerId),
      api.getPlayerMatches(currentPlayerId, currentServerId, ''),
    ]);

    loadedMatches = matchesData.matches || [];
    currentMode = '';
    currentPage = 1;

    ingameSection.innerHTML = `
      <section class="card" style="margin-bottom: 20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:16px;">
            ${renderAvatar(profile.avatarUrl, profile.nickname, { size: 'lg' })}
            <div>
              <h1 style="margin:0 0 6px;font-size:1.75rem;">${escapeHtml(profile.nickname)}</h1>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <span class="badge">ID: ${escapeHtml(profile.playerId)} (${escapeHtml(profile.serverId)})</span>
                <span class="badge badge-accent">Уровень: ${profile.level}</span>
                <span class="badge badge-gold">Ранг: ${escapeHtml(profile.currentRank)}</span>
                <span class="badge">Макс. ранг: ${escapeHtml(profile.highestRank)}</span>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <button id="player-fav-btn" class="btn btn-primary" type="button">Загрузка...</button>
            <div id="player-fav-feedback" class="text-loss" style="font-size:0.82rem;margin-top:6px;"></div>
          </div>
        </div>

        <div class="grid-4" style="margin-top: 20px;">
          <div class="stat-card">
            <div class="stat-label">Всего матчей</div>
            <div class="stat-value">${profile.matches}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Победы / Поражения</div>
            <div class="stat-value">
              <span class="text-win">${profile.wins}</span>
              <span class="text-muted"> / </span>
              <span class="text-loss">${profile.losses}</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Win Rate</div>
            <div class="stat-value text-win">${profile.winRate}%</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Средний KDA</div>
            <div class="stat-value text-accent">${profile.kda}</div>
          </div>
        </div>
      </section>

      <section class="grid-2" style="margin-bottom: 20px;">
        <div class="card">
          <h3 style="margin-top:0;">Соотношение побед и поражений</h3>
          ${
            profile.matches > 0
              ? '<div style="height:240px;position:relative;"><canvas id="player-wl-chart"></canvas></div>'
              : '<div class="state-box">Недостаточно матчей для графика.</div>'
          }
        </div>
        <div class="card">
          <h3 style="margin-top:0;">Топ героев игрока</h3>
          ${
            (heroStats.heroes || []).length > 0
              ? '<div style="height:240px;position:relative;"><canvas id="player-heroes-chart"></canvas></div>'
              : '<div class="state-box">Нет статистики по героям.</div>'
          }
        </div>
      </section>

      <section class="card" style="margin-bottom: 20px;">
        <h2 class="section-title" style="margin-bottom:14px;">Статистика по героям</h2>
        ${
          (heroStats.heroes || []).length > 0
            ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Герой</th>
                  <th>Матчи</th>
                  <th>Победы / Поражения</th>
                  <th>Win Rate</th>
                  <th>Средние K / D / A</th>
                </tr>
              </thead>
              <tbody>
                ${heroStats.heroes
                  .map(
                    (h) => `
                  <tr>
                    <td>
                      <a href="./hero.html?id=${encodeURIComponent(h.heroId)}" style="display:flex;align-items:center;gap:10px;">
                        ${renderAvatar(h.imageUrl, h.name, { color: getRoleColor(h.role) })}
                        <div>
                          <div style="font-weight:700;">${escapeHtml(h.name)}</div>
                          <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(h.role)}</div>
                        </div>
                      </a>
                    </td>
                    <td>${h.matches}</td>
                    <td><span class="text-win">${h.wins}</span> / <span class="text-loss">${h.losses}</span></td>
                    <td><strong>${h.winRate}%</strong></td>
                    <td>${h.avgKills} / ${h.avgDeaths} / ${h.avgAssists}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<div class="state-box">Статистика по героям пока отсутствует.</div>'
        }
      </section>

      <section class="card">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Внутриигровая история матчей</h2>
          <input id="ingame-hero-filter" class="input" type="text" placeholder="Фильтр по герою..." style="max-width: 240px;">
        </div>

        <div class="tabs" id="mode-tabs">
          <button class="tab-btn active" data-mode="" type="button">Все режимы</button>
          <button class="tab-btn" data-mode="Ranked" type="button">Рейтинг (Ranked)</button>
          <button class="tab-btn" data-mode="Classic" type="button">Обычный (Classic)</button>
          <button class="tab-btn" data-mode="Brawl" type="button">Режим боя (Brawl)</button>
          <button class="tab-btn" data-mode="MRO" type="button">MRO</button>
        </div>

        <div id="ingame-matches-list"></div>
      </section>
    `;

    setupPlayerFavoriteButton(profile);
    renderPlayerCharts(profile, heroStats);
    renderMatchesTable();

    const modeTabs = document.getElementById('mode-tabs');
    modeTabs.addEventListener('click', (event) => {
      const btn = event.target.closest('.tab-btn');
      if (!btn) return;
      modeTabs.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      fetchMatchesForMode(btn.dataset.mode || '');
    });

    const heroFilter = document.getElementById('ingame-hero-filter');
    heroFilter.addEventListener('input', () => {
      currentPage = 1;
      renderMatchesTable();
    });
  } catch (error) {
    showError(ingameSection, error.message);
  }
}

initNavbar('player');
switchSourceTab(activeSource);