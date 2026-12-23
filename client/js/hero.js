import { api, getToken } from './api.js';
import {
  initNavbar,
  escapeHtml,
  renderAvatar,
  getRoleColor,
  formatDate,
  showLoading,
  showError,
} from './ui.js';
import {
  renderItemColumn,
  renderSpellColumn,
  renderEmblemOrbital,
} from './mlbbAssets.js';

const container = document.getElementById('hero-page-container');
const params = new URLSearchParams(window.location.search);
const heroIdParam = params.get('id');

let statsChart = null;
let favoriteEntryId = null;

function renderChart(snapshots) {
  const canvas = document.getElementById('hero-stats-chart');
  const chartNote = document.getElementById('chart-note');
  if (!canvas || typeof window.Chart === 'undefined') return;

  if (statsChart) {
    statsChart.destroy();
    statsChart = null;
  }

  if (!snapshots || snapshots.length === 0) {
    if (chartNote) {
      chartNote.textContent = 'Снимки статистики для выбранного среза отсутствуют.';
    }
    return;
  }

  if (chartNote) {
    chartNote.textContent =
      snapshots.length === 1
        ? 'Доступен 1 снимок (для полноценного тренда появится больше точек после новых обновлений).'
        : `Точек на графике: ${snapshots.length}`;
  }

  const labels = snapshots.map((s) =>
    new Date(s.capturedAt).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
  );

  statsChart = new window.Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Win Rate (%)',
          data: snapshots.map((s) => s.winRate),
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34, 197, 94, 0.15)',
          tension: 0.25,
          fill: false,
        },
        {
          label: 'Pick Rate (%)',
          data: snapshots.map((s) => s.pickRate),
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.15)',
          tension: 0.25,
          fill: false,
        },
        {
          label: 'Ban Rate (%)',
          data: snapshots.map((s) => s.banRate),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.15)',
          tension: 0.25,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#f1f5f9' },
        },
      },
      scales: {
        x: {
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(37, 50, 74, 0.5)' },
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(37, 50, 74, 0.5)' },
        },
      },
    },
  });
}

function renderBuildsHtml(builds) {
  if (!builds || builds.length === 0) {
    return `<div class="state-box">Сборки для этого героя пока не добавлены.</div>`;
  }

  return `
    <div class="builds-stack">
      ${builds
        .map((b) => {
          const items = Array.isArray(b.items) ? b.items : [];
          const itemsTitle =
            items.length <= 3
              ? `Ключевые предметы (${items.length})`
              : `Предметы (${items.length})`;

          return `
            <div class="build-card-mlbb">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-accent">Линия: ${escapeHtml(b.lane)}</span>
                <span class="text-muted" style="font-size:0.8rem;">
                  Источник: ${escapeHtml(b.source)} · Обновлено: ${escapeHtml(formatDate(b.updatedAt))}
                </span>
              </div>

              <div class="build-3col">
                <div class="build-panel">
                  <div class="build-panel-title">Эмблема и таланты</div>
                  ${renderEmblemOrbital(b.emblems)}
                </div>

                <div class="build-panel">
                  <div class="build-panel-title">${itemsTitle}</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:10px;margin:auto 0;align-items:start;">
                    ${
                      items.length > 0
                        ? items.map((item) => renderItemColumn(item)).join('')
                        : '<span class="text-muted">Нет данных</span>'
                    }
                  </div>
                </div>

                <div class="build-panel">
                  <div class="build-panel-title">Заклинание</div>
                  ${renderSpellColumn(b.battleSpell)}
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

async function setupFavoriteButton(heroId) {
  const favBtn = document.getElementById('hero-fav-btn');
  const favFeedback = document.getElementById('hero-fav-feedback');
  if (!favBtn) return;

  if (!getToken()) {
    favBtn.textContent = 'Войдите для избранного';
    favBtn.addEventListener('click', () => {
      const redirect = encodeURIComponent(`./hero.html?id=${heroId}`);
      window.location.href = `./auth.html?tab=login&redirect=${redirect}`;
    });
    return;
  }

  try {
    const favorites = await api.getFavorites();
    const match = favorites.find((f) => f.hero && f.hero.id === heroId);
    if (match) {
      favoriteEntryId = match.id;
      favBtn.textContent = 'Убрать из избранного';
      favBtn.classList.remove('btn-primary');
      favBtn.classList.add('btn-danger');
    } else {
      favBtn.textContent = 'Добавить в избранное';
    }
  } catch {
    favBtn.textContent = 'Добавить в избранное';
  }

  favBtn.addEventListener('click', async () => {
    favBtn.disabled = true;
    favFeedback.textContent = '';

    try {
      if (favoriteEntryId) {
        await api.removeFavorite(favoriteEntryId);
        favoriteEntryId = null;
        favBtn.textContent = 'Добавить в избранное';
        favBtn.classList.remove('btn-danger');
        favBtn.classList.add('btn-primary');
      } else {
        const created = await api.addFavorite({ heroId });
        favoriteEntryId = created.id;
        favBtn.textContent = 'Убрать из избранного';
        favBtn.classList.remove('btn-primary');
        favBtn.classList.add('btn-danger');
      }
    } catch (error) {
      favFeedback.textContent = error.message;
    } finally {
      favBtn.disabled = false;
    }
  });
}

async function loadHeroPage() {
  if (!heroIdParam || !/^[1-9]\d*$/.test(heroIdParam)) {
    showError(container, 'Некорректный ID героя. Выберите героя из каталога.');
    return;
  }

  showLoading(container, 'Загружаем информацию о герое...');

  try {
    const heroId = Number(heroIdParam);
    const [hero, statsData, buildsData] = await Promise.all([
      api.getHeroById(heroId),
      api.getHeroStats(heroId),
      api.getHeroBuilds(heroId),
    ]);

    const allSnapshots = statsData.history || [];
    const sliceKeys = Array.from(
      new Set(allSnapshots.map((s) => `${s.rankTier} | ${s.lane}`))
    );
    let activeSlice = statsData.latest
      ? `${statsData.latest.rankTier} | ${statsData.latest.lane}`
      : sliceKeys[0] || null;

    const getSliceSnapshots = (sliceKey) =>
      sliceKey
        ? allSnapshots.filter((s) => `${s.rankTier} | ${s.lane}` === sliceKey)
        : [];

    const initialSliceSnapshots = getSliceSnapshots(activeSlice);
    const latestSnapshot =
      initialSliceSnapshots[initialSliceSnapshots.length - 1] || statsData.latest;

    container.innerHTML = `
      <section class="card" style="margin-bottom: 20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:16px;">
            ${renderAvatar(hero.imageUrl, hero.name, { color: getRoleColor(hero.role), size: 'lg' })}
            <div>
              <h1 style="margin:0 0 6px;font-size:1.8rem;">${escapeHtml(hero.name)}</h1>
              <span class="badge badge-accent">${escapeHtml(hero.role)}</span>
            </div>
          </div>
          <div style="text-align:right;">
            <button id="hero-fav-btn" class="btn btn-primary" type="button">Загрузка...</button>
            <div id="hero-fav-feedback" class="text-loss" style="font-size:0.82rem;margin-top:6px;"></div>
          </div>
        </div>

        <div class="grid-3" style="margin-top: 20px;" id="hero-kpi-cards">
          <div class="stat-card">
            <div class="stat-label">Win Rate</div>
            <div class="stat-value text-win">${latestSnapshot ? `${latestSnapshot.winRate}%` : 'Нет данных'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Pick Rate</div>
            <div class="stat-value text-accent">${latestSnapshot ? `${latestSnapshot.pickRate}%` : 'Нет данных'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Ban Rate</div>
            <div class="stat-value text-gold">${latestSnapshot ? `${latestSnapshot.banRate}%` : 'Нет данных'}</div>
          </div>
        </div>
      </section>

      <section class="card" style="margin-bottom: 20px;">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Динамика показателей (Win / Pick / Ban Rate)</h2>
          <div id="slice-tabs" class="tabs" style="margin-bottom:0;">
            ${
              sliceKeys.length > 0
                ? sliceKeys
                    .map(
                      (key) => `
                  <button class="tab-btn ${key === activeSlice ? 'active' : ''}" data-slice="${escapeHtml(key)}" type="button">
                    ${escapeHtml(key)}
                  </button>
                `
                    )
                    .join('')
                : ''
            }
          </div>
        </div>

        ${
          allSnapshots.length > 0
            ? `
              <div style="height: 290px; position: relative;">
                <canvas id="hero-stats-chart"></canvas>
              </div>
              <p id="chart-note" class="text-muted" style="margin: 10px 0 0; font-size: 0.86rem;"></p>
            `
            : `<div class="state-box">Снимки мета-статистики для этого героя пока не загружены в БД.</div>`
        }
      </section>

      <section>
        <div class="section-header">
          <h2 class="section-title">Сборки героя</h2>
        </div>
        ${renderBuildsHtml(buildsData.builds)}
      </section>
    `;

    setupFavoriteButton(hero.id);

    if (allSnapshots.length > 0) {
      renderChart(initialSliceSnapshots);

      const sliceTabs = document.getElementById('slice-tabs');
      if (sliceTabs) {
        sliceTabs.addEventListener('click', (event) => {
          const btn = event.target.closest('.tab-btn');
          if (!btn) return;
          activeSlice = btn.dataset.slice;

          sliceTabs.querySelectorAll('.tab-btn').forEach((b) => {
            b.classList.toggle('active', b === btn);
          });

          const sliceSnaps = getSliceSnapshots(activeSlice);
          const last = sliceSnaps[sliceSnaps.length - 1];
          const kpiCards = document.getElementById('hero-kpi-cards');
          if (kpiCards && last) {
            kpiCards.innerHTML = `
              <div class="stat-card">
                <div class="stat-label">Win Rate (${escapeHtml(activeSlice)})</div>
                <div class="stat-value text-win">${last.winRate}%</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Pick Rate</div>
                <div class="stat-value text-accent">${last.pickRate}%</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Ban Rate</div>
                <div class="stat-value text-gold">${last.banRate}%</div>
              </div>
            `;
          }

          renderChart(sliceSnaps);
        });
      }
    }
  } catch (error) {
    showError(container, error.message);
  }
}

initNavbar('heroes');
loadHeroPage();