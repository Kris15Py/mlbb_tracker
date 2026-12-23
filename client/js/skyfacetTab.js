import { api } from './api.js';
import {
  escapeHtml,
  renderAvatar,
  getRoleColor,
  formatDuration,
  formatDate,
  showLoading,
  showError,
  showEmpty,
} from './ui.js';
import { getHeroNameById } from './mlbbAssets.js';

const MATCHES_PER_PAGE = 10;
const SKY_CDN = 'https://skymlbb.ru';
let radarChart = null;
let heroCatalogCache = null;

function valOrDash(value, suffix = '') {
  if (value === null || value === undefined) return '—';
  return `${value}${suffix}`;
}

function formatEloDelta(delta) {
  if (delta === null || delta === undefined) return '—';
  if (delta > 0) return `<span class="text-win">+${delta}</span>`;
  if (delta < 0) return `<span class="text-loss">${delta}</span>`;
  return '0';
}

function resolveSkyMediaUrl(fileOrUrl) {
  if (!fileOrUrl || typeof fileOrUrl !== 'string') return null;
  if (fileOrUrl.startsWith('http://') || fileOrUrl.startsWith('https://')) {
    return fileOrUrl;
  }
  return `${SKY_CDN}/api/media/${encodeURIComponent(fileOrUrl)}`;
}

function renderRoleBadgeWithIcon(role) {
  if (!role) return '<span class="badge">—</span>';
  const cleanRole = String(role).trim().toLowerCase();
  const iconUrl = `${SKY_CDN}/roles/${encodeURIComponent(cleanRole)}.svg`;

  return `
    <span class="badge" style="gap:6px;">
      <img
        src="${escapeHtml(iconUrl)}"
        alt="${escapeHtml(role)}"
        width="14"
        height="14"
        referrerpolicy="no-referrer"
        onerror="this.style.display='none';"
      >
      <span>${escapeHtml(role)}</span>
    </span>
  `;
}

function renderSkyLevelBadge(level) {
  if (level === null || level === undefined) {
    return '<span class="badge badge-accent">Уровень SKY: —</span>';
  }
  const levelIcon = `${SKY_CDN}/ranks/levels/${encodeURIComponent(level)}.png`;

  return `
    <span class="badge badge-accent" style="gap:6px;">
      <img
        src="${escapeHtml(levelIcon)}"
        alt="Уровень ${escapeHtml(level)}"
        width="18"
        height="18"
        referrerpolicy="no-referrer"
        onerror="this.style.display='none';"
      >
      <span>Уровень SKY: ${escapeHtml(level)}</span>
    </span>
  `;
}

function renderMatchItemsStrip(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return '<span class="text-muted">—</span>';
  }

  return `
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:nowrap;">
      ${items
        .map((itemId) => {
          const url = `${SKY_CDN}/items/${encodeURIComponent(itemId)}.png`;
          return `
            <img
              src="${escapeHtml(url)}"
              alt="Item ${escapeHtml(itemId)}"
              title="Предмет #${escapeHtml(itemId)}"
              width="24"
              height="24"
              referrerpolicy="no-referrer"
              style="border-radius:50%;border:1px solid #475569;background:#0f172a;object-fit:cover;"
              onerror="this.style.display='none';"
            >
          `;
        })
        .join('')}
    </div>
  `;
}

async function getHeroMetaByNameMap() {
  if (heroCatalogCache) return heroCatalogCache;
  const map = new Map();
  try {
    const heroes = await api.getHeroes();
    heroes.forEach((h) => {
      map.set(h.name.toLowerCase(), h);
    });
  } catch {
    // Если локальный каталог недоступен — Sky Facet продолжает работать независимо
  }
  heroCatalogCache = map;
  return map;
}

function renderSkyHeroCell(skyHeroId, heroMap) {
  if (skyHeroId === null || skyHeroId === undefined) {
    return '<span class="text-muted">—</span>';
  }

  const realName = getHeroNameById(skyHeroId);
  const label = realName || `Герой #${skyHeroId}`;
  const dbHero = realName ? heroMap.get(realName.toLowerCase()) : null;
  const skyHeroImg = `${SKY_CDN}/heroes/${encodeURIComponent(skyHeroId)}.png`;
  const color = dbHero ? getRoleColor(dbHero.role) : '#38bdf8';

  const content = `
    <div style="display:flex;align-items:center;gap:10px;">
      ${renderAvatar(skyHeroImg, label, { color })}
      <div>
        <div style="font-weight:700;">${escapeHtml(label)}</div>
        <div class="text-muted" style="font-size:0.75rem;">ID #${escapeHtml(skyHeroId)}</div>
      </div>
    </div>
  `;

  if (dbHero) {
    return `<a href="./hero.html?id=${encodeURIComponent(dbHero.id)}">${content}</a>`;
  }
  return content;
}

function renderPlaystyleChart(axes) {
  const canvas = document.getElementById('skyfacet-radar-chart');
  if (!canvas || typeof window.Chart === 'undefined' || !axes) return;

  if (radarChart) {
    radarChart.destroy();
    radarChart = null;
  }

  radarChart = new window.Chart(canvas, {
    type: 'radar',
    data: {
      labels: ['Push', 'KDA', 'Survive', 'Fight', 'Farm', 'Damage'],
      datasets: [
        {
          label: 'Стиль игры',
          data: [
            axes.push ?? 0,
            axes.kda ?? 0,
            axes.survive ?? 0,
            axes.fight ?? 0,
            axes.farm ?? 0,
            axes.damage ?? 0,
          ],
          backgroundColor: 'rgba(245, 158, 11, 0.2)',
          borderColor: '#f59e0b',
          pointBackgroundColor: '#f59e0b',
          borderWidth: 2,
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
        r: {
          beginAtZero: true,
          max: 100,
          ticks: { display: false },
          grid: { color: 'rgba(148, 163, 184, 0.22)' },
          angleLines: { color: 'rgba(148, 163, 184, 0.22)' },
          pointLabels: { color: '#f1f5f9', font: { size: 12 } },
        },
      },
    },
  });
}

async function openSkyMatchDetails(externalMatchId, heroMap, { openModal, setModalContent }) {
  openModal(
    `FACEIT-матч ${externalMatchId}`,
    '<div class="state-box"><div class="spinner"></div><div>Загрузка состава матча...</div></div>'
  );

  try {
    const match = await api.getSkyFacetMatchDetails(externalMatchId);
    const participants = match.participants || [];

    setModalContent(
      `Sky Facet #${match.matchNumber ?? match.id} — ${match.mode || 'NORMAL'}`,
      `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <span class="badge badge-accent">Дата: ${escapeHtml(formatDate(match.finishedAt))}</span>
          <span class="badge">Длительность: ${escapeHtml(formatDuration(match.durationSeconds))}</span>
          ${
            match.winnerTeam
              ? `<span class="badge ${match.winnerTeam === 'BLUE' ? 'badge-accent' : 'badge-loss'}">Победила команда: ${escapeHtml(match.winnerTeam)}</span>`
              : ''
          }
          ${match.invalid || match.dodged ? '<span class="badge badge-loss">Матч отменён / dodge</span>' : ''}
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Команда</th>
                <th>Игрок</th>
                <th>Позиция</th>
                <th>Герой</th>
                <th>K / D / A</th>
                <th>KDA</th>
                <th>Предметы</th>
                <th>Урон</th>
                <th>Золото</th>
                <th>ELO</th>
                <th>Итог</th>
              </tr>
            </thead>
            <tbody>
              ${participants
                .map((p) => {
                  const playerAvatar = resolveSkyMediaUrl(p.avatarUrl);
                  return `
                    <tr>
                      <td><span class="badge ${p.team === 'BLUE' ? 'badge-accent' : 'badge-loss'}">${escapeHtml(p.team || '—')}</span></td>
                      <td>
                        <a href="./player.html?source=skyfacet&skyNickname=${encodeURIComponent(p.nickname)}" style="display:flex;align-items:center;gap:8px;">
                          ${renderAvatar(playerAvatar, p.nickname, { color: p.avatarColor || '#38bdf8' })}
                          <div>
                            <div style="font-weight:700;">${escapeHtml(p.nickname)}</div>
                            ${
                              p.gameNickname
                                ? `<div class="text-muted" style="font-size:0.75rem;">${escapeHtml(p.gameNickname)}</div>`
                                : ''
                            }
                          </div>
                        </a>
                      </td>
                      <td>${renderRoleBadgeWithIcon(p.position)}</td>
                      <td>${renderSkyHeroCell(p.skyHeroId, heroMap)}</td>
                      <td>${valOrDash(p.kills)} / ${valOrDash(p.deaths)} / ${valOrDash(p.assists)}</td>
                      <td><strong>${valOrDash(p.kda)}</strong></td>
                      <td>${renderMatchItemsStrip(p.items)}</td>
                      <td>${p.damage !== null && p.damage !== undefined ? p.damage.toLocaleString('ru-RU') : '—'}</td>
                      <td>${p.gold !== null && p.gold !== undefined ? p.gold.toLocaleString('ru-RU') : '—'}</td>
                      <td>${formatEloDelta(p.eloChange)}</td>
                      <td>
                        ${
                          p.won === true
                            ? '<span class="badge badge-win">Победа</span>'
                            : p.won === false
                            ? '<span class="badge badge-loss">Поражение</span>'
                            : '<span class="badge">—</span>'
                        }
                        ${p.isMvp ? '<span class="badge badge-gold" style="margin-left:4px;">MVP</span>' : ''}
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `
    );
  } catch (error) {
    setModalContent('Ошибка загрузки матча', `<div class="state-box state-error">${escapeHtml(error.message)}</div>`);
  }
}

export async function loadSkyFacetProfile({
  container,
  nickname,
  nicknameInput,
  openModal,
  setModalContent,
}) {
  if (!nickname) {
    showEmpty(
      container,
      'Введите никнейм игрока Sky Facet сверху (например, Kris15Py) или нажмите «Пример: Kris15Py».'
    );
    return;
  }

  if (nicknameInput) {
    nicknameInput.value = nickname;
  }

  let currentPage = 1;
  let currentSeason = '';

  async function renderAll(forceRefresh = false) {
    showLoading(container, `Загружаем статистику Sky Facet для ${nickname}...`);

    try {
      const [statsRes, matchesRes, heroMap] = await Promise.all([
        api.getSkyFacetStats(nickname, forceRefresh),
        api.getSkyFacetMatches(nickname, {
          page: currentPage,
          perPage: MATCHES_PER_PAGE,
          season: currentSeason,
          refresh: forceRefresh,
        }),
        getHeroMetaByNameMap(),
      ]);

      const p = statsRes.profile;
      const meta = statsRes.meta || matchesRes.meta || {};
      const playstyle = p.playstyle || {};
      const byRole = Array.isArray(playstyle.byRole) ? playstyle.byRole : [];
      const byHero = Array.isArray(playstyle.byHero) ? playstyle.byHero : [];
      const matches = matchesRes.matches || [];
      const pagination = matchesRes.pagination || { page: currentPage, perPage: MATCHES_PER_PAGE, total: matches.length };
      const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.perPage || MATCHES_PER_PAGE)));
      const profileAvatarUrl = resolveSkyMediaUrl(p.avatarUrl || p.gameAvatar);

      const staleBanner =
        meta.isStale || meta.sourceAvailable === false
          ? `
            <div class="state-box state-warn">
              <strong>Источник Sky Facet временно недоступен.</strong>
              Показаны сохранённые в БД данные от ${escapeHtml(formatDate(meta.lastSyncedAt))}.
            </div>
          `
          : '';

      container.innerHTML = `
        ${staleBanner}

        <section class="card" style="margin-bottom: 20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:16px;">
              ${renderAvatar(profileAvatarUrl, p.nickname, { color: p.avatarColor || '#f59e0b', size: 'lg' })}
              <div>
                <h1 style="margin:0 0 6px;font-size:1.75rem;">${escapeHtml(p.nickname)}</h1>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${p.gameNickname ? `<span class="badge">В игре: ${escapeHtml(p.gameNickname)}</span>` : ''}
                  <span class="badge badge-gold">ELO: ${valOrDash(p.elo)}</span>
                  ${renderSkyLevelBadge(p.level)}
                  ${
                    p.achievementsSummary?.unlockedCount !== undefined
                      ? `<span class="badge">Достижения: ${p.achievementsSummary.unlockedCount}/${p.achievementsSummary.total}</span>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <div style="text-align:right;">
              <button id="skyfacet-refresh-btn" class="btn btn-secondary btn-sm" type="button">
                ↻ Обновить с Sky Facet
              </button>
              <div class="text-muted" style="font-size:0.78rem;margin-top:6px;">
                ${meta.fromCache ? 'Из кеша' : 'Свежие данные'} · ${escapeHtml(formatDate(meta.lastSyncedAt))}
              </div>
            </div>
          </div>

          <div class="grid-4" style="margin-top: 20px;">
            <div class="stat-card">
              <div class="stat-label">FACEIT матчи</div>
              <div class="stat-value">${valOrDash(p.matchesPlayed)}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Победы / Поражения</div>
              <div class="stat-value">
                <span class="text-win">${valOrDash(p.wins)}</span>
                <span class="text-muted"> / </span>
                <span class="text-loss">${valOrDash(p.losses)}</span>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Win Rate</div>
              <div class="stat-value text-win">${valOrDash(p.winRate, '%')}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">KDA</div>
              <div class="stat-value text-gold">${valOrDash(p.kda)}</div>
            </div>
          </div>

          <div class="grid-4" style="margin-top: 12px;">
            <div class="stat-card">
              <div class="stat-label">Средние K / D / A</div>
              <div class="stat-value" style="font-size:1.1rem;">
                ${valOrDash(p.avgKills)} / ${valOrDash(p.avgDeaths)} / ${valOrDash(p.avgAssists)}
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Средний урон (DPM)</div>
              <div class="stat-value" style="font-size:1.1rem;">
                ${p.avgDamage !== null && p.avgDamage !== undefined ? p.avgDamage.toLocaleString('ru-RU') : '—'}
                <span class="text-muted" style="font-size:0.82rem;">(${valOrDash(p.dpm)}/мин)</span>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Среднее золото (GPM)</div>
              <div class="stat-value" style="font-size:1.1rem;">
                ${p.avgGold !== null && p.avgGold !== undefined ? p.avgGold.toLocaleString('ru-RU') : '—'}
                <span class="text-muted" style="font-size:0.82rem;">(${valOrDash(p.gpm)}/мин)</span>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-label">MVP за сезон</div>
              <div class="stat-value text-gold" style="font-size:1.1rem;">${valOrDash(p.mvpCount)}</div>
            </div>
          </div>
        </section>

        <section class="grid-2" style="margin-bottom: 20px;">
          <div class="card">
            <h3 style="margin-top:0;">Радар стиля игры (Сезон ${valOrDash(p.currentSeason)})</h3>
            ${
              playstyle.axes
                ? '<div style="height:260px;position:relative;"><canvas id="skyfacet-radar-chart"></canvas></div>'
                : '<div class="state-box">Данные стиля игры отсутствуют.</div>'
            }
          </div>

          <div class="card">
            <h3 style="margin-top:0;">Статистика по позициям</h3>
            ${
              byRole.length > 0
                ? `
                  <div class="table-wrap">
                    <table style="min-width: 100%;">
                      <thead>
                        <tr>
                          <th>Позиция</th>
                          <th>Игры</th>
                          <th>Победы</th>
                          <th>Win Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${byRole
                          .map((r) => {
                            const wr = r.games > 0 ? Math.round((r.wins / r.games) * 100) : 0;
                            return `
                              <tr>
                                <td>${renderRoleBadgeWithIcon(r.role)}</td>
                                <td>${r.games}</td>
                                <td class="text-win">${r.wins}</td>
                                <td><strong>${r.games > 0 ? `${wr}%` : '—'}</strong></td>
                              </tr>
                            `;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>
                `
                : '<div class="state-box">Данные по позициям отсутствуют.</div>'
            }
          </div>
        </section>

        ${
          byHero.length > 0
            ? `
          <section class="card" style="margin-bottom: 20px;">
            <h2 class="section-title" style="margin-bottom:14px;">Герои в Sky Facet</h2>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Герой</th>
                    <th>Матчи</th>
                    <th>Победы</th>
                    <th>Win Rate</th>
                    <th>MVP</th>
                    <th>Средние K / D / A</th>
                    <th>KDA</th>
                    <th>Ср. урон</th>
                  </tr>
                </thead>
                <tbody>
                  ${byHero
                    .map(
                      (h) => `
                    <tr>
                      <td>${renderSkyHeroCell(h.heroId, heroMap)}</td>
                      <td>${valOrDash(h.games)}</td>
                      <td class="text-win">${valOrDash(h.wins)}</td>
                      <td><strong>${valOrDash(h.winrate, '%')}</strong></td>
                      <td>${valOrDash(h.mvp)}</td>
                      <td>${valOrDash(h.kills)} / ${valOrDash(h.deaths)} / ${valOrDash(h.assists)}</td>
                      <td><strong>${valOrDash(h.kda)}</strong></td>
                      <td>${h.damage !== null && h.damage !== undefined ? h.damage.toLocaleString('ru-RU') : '—'}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </section>
        `
            : ''
        }

        <section class="card">
          <div class="section-header" style="margin-top:0;">
            <h2 class="section-title">История FACEIT-матчей (Sky Facet)</h2>
            <span class="badge">Всего матчей: ${pagination.total ?? matches.length}</span>
          </div>

          ${
            matches.length > 0
              ? `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Матч</th>
                    <th>Позиция</th>
                    <th>Герой</th>
                    <th>Результат</th>
                    <th>K / D / A</th>
                    <th>KDA</th>
                    <th>ELO</th>
                    <th>Длительность</th>
                    <th>Дата</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${matches
                    .map((m) => {
                      const resultBadge =
                        m.invalid || m.dodged
                          ? '<span class="badge">Отменён</span>'
                          : m.won === true
                          ? '<span class="badge badge-win">Победа</span>'
                          : m.won === false
                          ? '<span class="badge badge-loss">Поражение</span>'
                          : '<span class="badge">—</span>';

                      return `
                        <tr>
                          <td>
                            <strong>#${valOrDash(m.matchNumber)}</strong>
                            <div class="text-muted" style="font-size:0.76rem;">${escapeHtml(m.mode || '—')}</div>
                          </td>
                          <td>${renderRoleBadgeWithIcon(m.position)}</td>
                          <td>${renderSkyHeroCell(m.skyHeroId, heroMap)}</td>
                          <td>
                            ${resultBadge}
                            ${m.isMvp ? '<span class="badge badge-gold" style="margin-left:4px;">MVP</span>' : ''}
                          </td>
                          <td>${valOrDash(m.kills)} / ${valOrDash(m.deaths)} / ${valOrDash(m.assists)}</td>
                          <td><strong>${valOrDash(m.kda)}</strong></td>
                          <td>${formatEloDelta(m.eloChange)}</td>
                          <td>${escapeHtml(formatDuration(m.durationSeconds))}</td>
                          <td class="text-muted">${escapeHtml(formatDate(m.finishedAt))}</td>
                          <td>
                            <button class="btn btn-secondary btn-sm view-sky-match-btn" data-sky-match-id="${escapeHtml(m.externalMatchId)}" type="button">
                              Подробнее
                            </button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">
              <span class="text-muted" style="font-size:0.86rem;">
                Страница ${currentPage} из ${totalPages}
              </span>
              <div style="display:flex;gap:8px;">
                <button id="sky-prev-page" class="btn btn-secondary btn-sm" type="button" ${currentPage <= 1 ? 'disabled' : ''}>
                  ← Назад
                </button>
                <button id="sky-next-page" class="btn btn-secondary btn-sm" type="button" ${currentPage >= totalPages ? 'disabled' : ''}>
                  Вперёд →
                </button>
              </div>
            </div>
          `
              : '<div class="state-box">История FACEIT-матчей пуста.</div>'
          }
        </section>
      `;

      renderPlaystyleChart(playstyle.axes);

      const refreshBtn = document.getElementById('skyfacet-refresh-btn');
      if (refreshBtn) {
        refreshBtn.addEventListener('click', () => renderAll(true));
      }

      const prevBtn = document.getElementById('sky-prev-page');
      const nextBtn = document.getElementById('sky-next-page');
      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          if (currentPage > 1) {
            currentPage -= 1;
            renderAll(false);
          }
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          if (currentPage < totalPages) {
            currentPage += 1;
            renderAll(false);
          }
        });
      }

      container.querySelectorAll('.view-sky-match-btn').forEach((btn) => {
        btn.addEventListener('click', () =>
          openSkyMatchDetails(btn.dataset.skyMatchId, heroMap, { openModal, setModalContent })
        );
      });
    } catch (error) {
      showError(container, error.message);
    }
  }

  await renderAll(false);
}