const { pool, query } = require('../config/db');
const provider = require('./skyfacet.provider');

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 минут
const SKYFACET_SOURCE_NAME = 'Sky Facet';

// Вспомогательные функции приведения типов без выдумывания отсутствующих данных
function toNullableInt(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Math.round(Number(value));
}

function toNullableNonNegInt(value) {
  const num = toNullableInt(value);
  return num !== null && num >= 0 ? num : null;
}

function toNullableNum(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Number(value);
}

function parseItemsJson(rawItems) {
  if (Array.isArray(rawItems)) {
    return rawItems;
  }
  if (typeof rawItems === 'string') {
    try {
      const parsed = JSON.parse(rawItems);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function isCacheFresh(lastSyncedAt) {
  if (!lastSyncedAt) {
    return false;
  }
  const diffMs = Date.now() - new Date(lastSyncedAt).getTime();
  return diffMs >= 0 && diffMs < CACHE_TTL_MS;
}

function computeParticipantKda(kills, deaths, assists) {
  if (kills === null || deaths === null || assists === null) {
    return null;
  }
  if (deaths === 0) {
    return kills + assists;
  }
  return Number(((kills + assists) / deaths).toFixed(2));
}

// Запись статуса и истории обращений к Sky Facet в data_sources и sync_logs
async function recordSyncLog({ status, recordsProcessed = 0, errorMessage = null, startedAt }) {
  try {
    const sourceRes = await query(
      'SELECT id FROM data_sources WHERE name = $1 LIMIT 1;',
      [SKYFACET_SOURCE_NAME]
    );
    if (sourceRes.rows.length === 0) {
      return;
    }

    const sourceId = sourceRes.rows[0].id;
    const finishedAt = new Date();

    await query(
      `INSERT INTO sync_logs (source_id, status, records_processed, error_message, started_at, finished_at)
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [sourceId, status, recordsProcessed, errorMessage, startedAt, finishedAt]
    );

    const sourceStatus = status === 'failed' ? 'error' : 'active';
    await query(
      `UPDATE data_sources
       SET status = $2::VARCHAR(32),
           last_sync_at = CASE WHEN $2::VARCHAR(32) = 'active' THEN NOW() ELSE last_sync_at END
       WHERE id = $1;`,
      [sourceId, sourceStatus]
    );
  } catch (logError) {
    console.error('Ошибка записи в sync_logs (Sky Facet):', logError.message);
  }
}

// Форматирование строки из skyfacet_players в единый JSON-формат
function formatPlayerRow(row) {
  return {
    id: row.id,
    skyUserId: row.sky_user_id,
    nickname: row.nickname,
    gameNickname: row.game_nickname,
    avatarColor: row.avatar_color,
    avatarUrl: row.avatar_url,
    gameAvatar: row.game_avatar,
    elo: row.elo,
    calibrating: row.calibrating,
    level: row.skill_level,
    gameLevel: row.game_level,
    rankLevel: row.rank_level,
    rankLevelPeak: row.rank_level_peak,
    matchesPlayed: row.matches_played,
    wins: row.wins,
    losses: row.losses,
    winRate: toNullableNum(row.winrate),
    avgKills: toNullableNum(row.avg_kills),
    avgDeaths: toNullableNum(row.avg_deaths),
    avgAssists: toNullableNum(row.avg_assists),
    kda: toNullableNum(row.kda),
    avgDamage: row.avg_damage,
    avgGold: row.avg_gold,
    avgTowerDamage: row.avg_tower_damage,
    gpm: row.gpm,
    dpm: row.dpm,
    mvpCount: row.mvp_count,
    currentSeason: row.current_season,
    preferredRoles: row.preferred_roles,
    playstyle: row.playstyle_data,
    achievementsSummary: row.achievements_summary,
    skyCreatedAt: row.sky_created_at,
    lastSyncedAt: row.last_synced_at,
  };
}

async function findCachedPlayerByNickname(nickname) {
  const result = await query(
    `SELECT * FROM skyfacet_players
     WHERE LOWER(nickname) = LOWER($1)
     LIMIT 1;`,
    [nickname]
  );
  return result.rows[0] || null;
}

// Скачивание профиля + playstyle + achievements и сохранение в БД
async function syncPlayerFromProvider(nickname) {
  const startedAt = new Date();

  try {
    const profile = await provider.fetchUserProfile(nickname);
    if (!profile) {
      await recordSyncLog({
        status: 'success',
        recordsProcessed: 0,
        startedAt,
      });
      return null;
    }

    let seasonNumber = 1;
    try {
      seasonNumber = await provider.fetchCurrentSeasonNumber();
    } catch {
      seasonNumber = 1;
    }

    const [playstyleResult, achievementsResult] = await Promise.allSettled([
      provider.fetchPlaystyle(profile.id, seasonNumber),
      provider.fetchAchievementsSummary(profile.id),
    ]);

    const playstyle = playstyleResult.status === 'fulfilled' ? playstyleResult.value : null;
    const achievements = achievementsResult.status === 'fulfilled' ? achievementsResult.value : null;
    const avg = playstyle?.avg || null;

    const rawLevel = toNullableInt(profile.level);
    const skillLevel = rawLevel !== null && rawLevel >= 1 && rawLevel <= 10 ? rawLevel : null;
    const rawGameLevel = toNullableInt(profile.gameLevel);
    const gameLevel = rawGameLevel !== null && rawGameLevel >= 1 ? rawGameLevel : null;
    const rawWinrate = toNullableNum(profile.winrate);
    const winrate = rawWinrate !== null && rawWinrate >= 0 && rawWinrate <= 100 ? rawWinrate : null;

    const playstyleJson = playstyle
      ? {
          games: playstyle.games ?? null,
          season: playstyle.season ?? null,
          byRole: playstyle.byRole ?? [],
          byHero: playstyle.byHero ?? [],
          axes: playstyle.axes ?? null,
        }
      : null;

    const upsertSql = `
      INSERT INTO skyfacet_players (
        sky_user_id, nickname, game_nickname, avatar_color, avatar_url, game_avatar,
        elo, calibrating, skill_level, game_level, rank_level, rank_level_peak,
        matches_played, wins, losses, winrate,
        avg_kills, avg_deaths, avg_assists, kda,
        avg_damage, avg_gold, avg_tower_damage, gpm, dpm, mvp_count,
        current_season, preferred_roles, playstyle_data, achievements_summary,
        sky_created_at, last_synced_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, $24, $25, $26,
        $27, $28::jsonb, $29::jsonb, $30::jsonb,
        $31, NOW()
      )
      ON CONFLICT (sky_user_id) DO UPDATE SET
        nickname = EXCLUDED.nickname,
        game_nickname = EXCLUDED.game_nickname,
        avatar_color = EXCLUDED.avatar_color,
        avatar_url = EXCLUDED.avatar_url,
        game_avatar = EXCLUDED.game_avatar,
        elo = EXCLUDED.elo,
        calibrating = EXCLUDED.calibrating,
        skill_level = EXCLUDED.skill_level,
        game_level = EXCLUDED.game_level,
        rank_level = EXCLUDED.rank_level,
        rank_level_peak = EXCLUDED.rank_level_peak,
        matches_played = EXCLUDED.matches_played,
        wins = EXCLUDED.wins,
        losses = EXCLUDED.losses,
        winrate = EXCLUDED.winrate,
        avg_kills = EXCLUDED.avg_kills,
        avg_deaths = EXCLUDED.avg_deaths,
        avg_assists = EXCLUDED.avg_assists,
        kda = EXCLUDED.kda,
        avg_damage = EXCLUDED.avg_damage,
        avg_gold = EXCLUDED.avg_gold,
        avg_tower_damage = EXCLUDED.avg_tower_damage,
        gpm = EXCLUDED.gpm,
        dpm = EXCLUDED.dpm,
        mvp_count = EXCLUDED.mvp_count,
        current_season = EXCLUDED.current_season,
        preferred_roles = EXCLUDED.preferred_roles,
        playstyle_data = EXCLUDED.playstyle_data,
        achievements_summary = EXCLUDED.achievements_summary,
        sky_created_at = EXCLUDED.sky_created_at,
        last_synced_at = NOW()
      RETURNING *;
    `;

    const params = [
      profile.id,
      profile.nickname,
      profile.gameNickname ?? null,
      profile.avatarColor ?? null,
      profile.avatarUrl ?? null,
      profile.gameAvatar ?? null,
      toNullableInt(profile.elo),
      typeof profile.calibrating === 'boolean' ? profile.calibrating : null,
      skillLevel,
      gameLevel,
      toNullableInt(profile.rankLevel),
      toNullableInt(profile.rankLevelPeak),
      toNullableNonNegInt(profile.matchesPlayed),
      toNullableNonNegInt(profile.wins),
      toNullableNonNegInt(profile.losses),
      winrate,
      toNullableNum(avg?.kills),
      toNullableNum(avg?.deaths),
      toNullableNum(avg?.assists),
      toNullableNum(avg?.kda),
      toNullableNonNegInt(avg?.damage),
      toNullableNonNegInt(avg?.gold),
      toNullableNonNegInt(avg?.towerDamage),
      toNullableNonNegInt(avg?.gpm),
      toNullableNonNegInt(avg?.dpm),
      toNullableNonNegInt(avg?.mvp),
      seasonNumber,
      profile.preferredRoles ? JSON.stringify(profile.preferredRoles) : null,
      playstyleJson ? JSON.stringify(playstyleJson) : null,
      achievements ? JSON.stringify(achievements) : null,
      profile.createdAt ?? null,
    ];

    const saved = await query(upsertSql, params);

    await recordSyncLog({
      status: 'success',
      recordsProcessed: 1,
      startedAt,
    });

    return saved.rows[0];
  } catch (error) {
    await recordSyncLog({
      status: 'failed',
      recordsProcessed: 0,
      errorMessage: error.message,
      startedAt,
    });
    throw error;
  }
}

// Сохранение списка матчей и их участников в PostgreSQL в одной транзакции
async function saveMatchesToCache(matches, season) {
  if (!Array.isArray(matches) || matches.length === 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const m of matches) {
      if (!m || !m.id) {
        continue;
      }

      const matchRes = await client.query(
        `INSERT INTO skyfacet_matches (
           external_match_id, match_number, season, mode, status,
           winner_team, duration_sec, finished_at, invalid, dodged
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (external_match_id) DO UPDATE SET
           match_number = EXCLUDED.match_number,
           season = EXCLUDED.season,
           mode = EXCLUDED.mode,
           status = EXCLUDED.status,
           winner_team = EXCLUDED.winner_team,
           duration_sec = EXCLUDED.duration_sec,
           finished_at = EXCLUDED.finished_at,
           invalid = EXCLUDED.invalid,
           dodged = EXCLUDED.dodged
         RETURNING id;`,
        [
          m.id,
          toNullableInt(m.number),
          season,
          m.mode ?? null,
          m.status ?? null,
          m.winnerTeam ?? null,
          toNullableNonNegInt(m.durationSec),
          m.finishedAt ?? null,
          Boolean(m.invalid),
          Boolean(m.dodged),
        ]
      );

      const matchDbId = matchRes.rows[0].id;
      const participants = Array.isArray(m.players) ? m.players : [];

      for (const p of participants) {
        if (!p || !p.userId) {
          continue;
        }

        const hasWinner = !m.invalid && !m.dodged && (m.winnerTeam === 'BLUE' || m.winnerTeam === 'RED');
        const won = hasWinner && p.team ? p.team === m.winnerTeam : null;
        const heroLevel = toNullableInt(p.heroLevel);

        await client.query(
          `INSERT INTO skyfacet_match_players (
             match_id, sky_user_id, nickname, game_nickname, avatar_color, avatar_url,
             team, position, sky_hero_id, hero_level,
             kills, deaths, assists, damage, taken_damage, tower_damage, gold,
             elo_before, elo_change, elo_after, performance, rating, is_mvp, won, items
           )
           VALUES (
             $1, $2, $3, $4, $5, $6,
             $7, $8, $9, $10,
             $11, $12, $13, $14, $15, $16, $17,
             $18, $19, $20, $21, $22, $23, $24, $25::jsonb
           )
           ON CONFLICT (match_id, sky_user_id) DO UPDATE SET
             nickname = EXCLUDED.nickname,
             game_nickname = EXCLUDED.game_nickname,
             avatar_color = EXCLUDED.avatar_color,
             avatar_url = EXCLUDED.avatar_url,
             team = EXCLUDED.team,
             position = EXCLUDED.position,
             sky_hero_id = EXCLUDED.sky_hero_id,
             hero_level = EXCLUDED.hero_level,
             kills = EXCLUDED.kills,
             deaths = EXCLUDED.deaths,
             assists = EXCLUDED.assists,
             damage = EXCLUDED.damage,
             taken_damage = EXCLUDED.taken_damage,
             tower_damage = EXCLUDED.tower_damage,
             gold = EXCLUDED.gold,
             elo_before = EXCLUDED.elo_before,
             elo_change = EXCLUDED.elo_change,
             elo_after = EXCLUDED.elo_after,
             performance = EXCLUDED.performance,
             rating = EXCLUDED.rating,
             is_mvp = EXCLUDED.is_mvp,
             won = EXCLUDED.won,
             items = EXCLUDED.items;`,
          [
            matchDbId,
            p.userId,
            p.nickname || 'Unknown',
            p.gameNickname ?? null,
            p.avatarColor ?? null,
            p.avatarUrl ?? null,
            p.team ?? null,
            p.position ?? null,
            toNullableInt(p.heroId),
            heroLevel !== null && heroLevel >= 1 ? heroLevel : null,
            toNullableNonNegInt(p.kills),
            toNullableNonNegInt(p.deaths),
            toNullableNonNegInt(p.assists),
            toNullableNonNegInt(p.damage),
            toNullableNonNegInt(p.takenDamage),
            toNullableNonNegInt(p.towerDamage),
            toNullableNonNegInt(p.gold),
            toNullableInt(p.eloBefore),
            toNullableInt(p.eloChange),
            toNullableInt(p.eloAfter),
            toNullableNum(p.performance),
            toNullableInt(p.rating),
            Boolean(p.isMVP),
            won,
            JSON.stringify(parseItemsJson(p.items)),
          ]
        );
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// 1. Получить статус источника Sky Facet
async function getSourceStatus() {
  const sourceRes = await query(
    'SELECT id, name, status, last_sync_at FROM data_sources WHERE name = $1 LIMIT 1;',
    [SKYFACET_SOURCE_NAME]
  );

  const source = sourceRes.rows[0] || null;
  let recentLogs = [];

  if (source) {
    const logsRes = await query(
      `SELECT id, status, records_processed, error_message, started_at, finished_at
       FROM sync_logs
       WHERE source_id = $1
       ORDER BY started_at DESC
       LIMIT 5;`,
      [source.id]
    );
    recentLogs = logsRes.rows;
  }

  return {
    sourceName: SKYFACET_SOURCE_NAME,
    baseUrl: process.env.SKYFACET_BASE_URL || 'https://skymlbb.ru',
    status: source ? source.status : 'unknown',
    lastSyncAt: source ? source.last_sync_at : null,
    cacheTtlMinutes: CACHE_TTL_MS / 60000,
    recentLogs,
  };
}

// 2. Статистика игрока Sky Facet (с кешем и fallback при недоступности источника)
async function getPlayerStats(nickname, { forceRefresh = false } = {}) {
  const cachedRow = await findCachedPlayerByNickname(nickname);

  if (cachedRow && !forceRefresh && isCacheFresh(cachedRow.last_synced_at)) {
    return {
      profile: formatPlayerRow(cachedRow),
      meta: {
        source: SKYFACET_SOURCE_NAME,
        sourceAvailable: true,
        fromCache: true,
        isStale: false,
        lastSyncedAt: cachedRow.last_synced_at,
      },
    };
  }

  try {
    const freshRow = await syncPlayerFromProvider(nickname);
    if (!freshRow) {
      return null;
    }

    return {
      profile: formatPlayerRow(freshRow),
      meta: {
        source: SKYFACET_SOURCE_NAME,
        sourceAvailable: true,
        fromCache: false,
        isStale: false,
        lastSyncedAt: freshRow.last_synced_at,
      },
    };
  } catch (error) {
    // Если источник недоступен, но есть старый кеш в БД — честно отдаём его с пометкой isStale
    if (cachedRow) {
      return {
        profile: formatPlayerRow(cachedRow),
        meta: {
          source: SKYFACET_SOURCE_NAME,
          sourceAvailable: false,
          fromCache: true,
          isStale: true,
          lastSyncedAt: cachedRow.last_synced_at,
          warning: 'Sky Facet source is temporarily unavailable; showing cached data',
        },
      };
    }
    throw error;
  }
}

// Чтение истории матчей игрока из локального кеша PostgreSQL
async function queryCachedMatches(skyUserId, { page, perPage, season }) {
  const offset = (page - 1) * perPage;

  const countRes = await query(
    `SELECT COUNT(*)::INTEGER AS total
     FROM skyfacet_match_players smp
     JOIN skyfacet_matches sm ON sm.id = smp.match_id
     WHERE smp.sky_user_id = $1
       AND ($2::INTEGER IS NULL OR sm.season = $2);`,
    [skyUserId, season]
  );

  const rowsRes = await query(
    `SELECT
       sm.id AS match_db_id,
       sm.external_match_id,
       sm.match_number,
       sm.season,
       sm.mode,
       sm.status,
       sm.winner_team,
       sm.duration_sec,
       sm.finished_at,
       sm.invalid,
       sm.dodged,
       smp.team,
       smp.position,
       smp.sky_hero_id,
       smp.hero_level,
       smp.kills,
       smp.deaths,
       smp.assists,
       smp.damage,
       smp.taken_damage,
       smp.tower_damage,
       smp.gold,
       smp.elo_before,
       smp.elo_change,
       smp.elo_after,
       smp.performance,
       smp.rating,
       smp.is_mvp,
       smp.won,
       smp.items
     FROM skyfacet_match_players smp
     JOIN skyfacet_matches sm ON sm.id = smp.match_id
     WHERE smp.sky_user_id = $1
       AND ($2::INTEGER IS NULL OR sm.season = $2)
     ORDER BY sm.finished_at DESC NULLS LAST, sm.id DESC
     LIMIT $3 OFFSET $4;`,
    [skyUserId, season, perPage, offset]
  );

  return {
    cachedTotal: countRes.rows[0].total,
    matches: rowsRes.rows.map((row) => ({
      id: row.match_db_id,
      externalMatchId: row.external_match_id,
      matchNumber: row.match_number,
      season: row.season,
      mode: row.mode,
      status: row.status,
      winnerTeam: row.winner_team,
      durationSeconds: row.duration_sec,
      finishedAt: row.finished_at,
      invalid: row.invalid,
      dodged: row.dodged,
      team: row.team,
      position: row.position,
      skyHeroId: row.sky_hero_id,
      heroLevel: row.hero_level,
      kills: row.kills,
      deaths: row.deaths,
      assists: row.assists,
      kda: computeParticipantKda(row.kills, row.deaths, row.assists),
      damage: row.damage,
      takenDamage: row.taken_damage,
      towerDamage: row.tower_damage,
      gold: row.gold,
      eloBefore: row.elo_before,
      eloChange: row.elo_change,
      eloAfter: row.elo_after,
      performance: toNullableNum(row.performance),
      rating: row.rating,
      isMvp: row.is_mvp,
      won: row.won,
      items: row.items,
    })),
  };
}

// 3. История FACEIT-матчей игрока (с пагинацией и кешем)
async function getPlayerMatches(
  nickname,
  { page = 1, perPage = 10, season = null, forceRefresh = false } = {}
) {
  let playerRow = await findCachedPlayerByNickname(nickname);
  let sourceAvailable = true;
  let warning = null;

  // Если игрока ещё нет в кеше или кеш устарел — пробуем синхронизировать профиль
  if (!playerRow || forceRefresh || !isCacheFresh(playerRow.last_synced_at)) {
    try {
      const synced = await syncPlayerFromProvider(nickname);
      if (!synced) {
        return null;
      }
      playerRow = synced;
    } catch (error) {
      if (!playerRow) {
        throw error;
      }
      sourceAvailable = false;
      warning = 'Sky Facet source is temporarily unavailable; showing cached matches';
    }
  }

  const targetSeason = season || playerRow.current_season || 1;
  const cachedPage = await queryCachedMatches(playerRow.sky_user_id, {
    page,
    perPage,
    season: targetSeason,
  });

  const offset = (page - 1) * perPage;
  const expectedTotal = playerRow.matches_played || 0;
  const expectedOnThisPage = Math.max(0, Math.min(perPage, expectedTotal - offset));
  const needFetchPage =
    forceRefresh ||
    !isCacheFresh(playerRow.last_synced_at) ||
    cachedPage.matches.length < expectedOnThisPage;

  let fromCache = true;
  let isStale = !sourceAvailable;
  let apiTotal = null;

  if (needFetchPage && sourceAvailable) {
    const startedAt = new Date();
    try {
      const history = await provider.fetchMatchHistory(playerRow.sky_user_id, {
        page,
        perPage,
        season: targetSeason,
      });

      await saveMatchesToCache(history.matches, targetSeason);
      apiTotal = history.total;
      fromCache = false;
      isStale = false;

      await recordSyncLog({
        status: 'success',
        recordsProcessed: history.matches.length,
        startedAt,
      });
    } catch (error) {
      await recordSyncLog({
        status: 'failed',
        recordsProcessed: 0,
        errorMessage: error.message,
        startedAt,
      });
      sourceAvailable = false;
      isStale = true;
      warning = 'Sky Facet source is temporarily unavailable; showing cached matches';
    }
  }

  const finalPage = await queryCachedMatches(playerRow.sky_user_id, {
    page,
    perPage,
    season: targetSeason,
  });

  return {
    player: {
      skyUserId: playerRow.sky_user_id,
      nickname: playerRow.nickname,
      gameNickname: playerRow.game_nickname,
      elo: playerRow.elo,
    },
    pagination: {
      page,
      perPage,
      season: targetSeason,
      total: apiTotal ?? Math.max(finalPage.cachedTotal, expectedTotal),
      cachedTotal: finalPage.cachedTotal,
    },
    matches: finalPage.matches,
    meta: {
      source: SKYFACET_SOURCE_NAME,
      sourceAvailable,
      fromCache,
      isStale,
      lastSyncedAt: playerRow.last_synced_at,
      ...(warning ? { warning } : {}),
    },
  };
}

// 4. Подробная информация о конкретном FACEIT-матче (по external_match_id или числовому id)
async function getMatchDetails(matchIdentifier) {
  const isNumericId = /^[1-9]\d*$/.test(String(matchIdentifier));
  const matchRes = isNumericId
    ? await query('SELECT * FROM skyfacet_matches WHERE id = $1 LIMIT 1;', [
        Number(matchIdentifier),
      ])
    : await query('SELECT * FROM skyfacet_matches WHERE external_match_id = $1 LIMIT 1;', [
        String(matchIdentifier),
      ]);

  if (matchRes.rows.length === 0) {
    return null;
  }

  const matchRow = matchRes.rows[0];
  const playersRes = await query(
    `SELECT *
     FROM skyfacet_match_players
     WHERE match_id = $1
     ORDER BY team ASC, is_mvp DESC, kills DESC NULLS LAST;`,
    [matchRow.id]
  );

  return {
    id: matchRow.id,
    externalMatchId: matchRow.external_match_id,
    matchNumber: matchRow.match_number,
    season: matchRow.season,
    mode: matchRow.mode,
    status: matchRow.status,
    winnerTeam: matchRow.winner_team,
    durationSeconds: matchRow.duration_sec,
    finishedAt: matchRow.finished_at,
    invalid: matchRow.invalid,
    dodged: matchRow.dodged,
    participants: playersRes.rows.map((row) => ({
      skyUserId: row.sky_user_id,
      nickname: row.nickname,
      gameNickname: row.game_nickname,
      avatarColor: row.avatar_color,
      avatarUrl: row.avatar_url,
      team: row.team,
      position: row.position,
      skyHeroId: row.sky_hero_id,
      heroLevel: row.hero_level,
      kills: row.kills,
      deaths: row.deaths,
      assists: row.assists,
      kda: computeParticipantKda(row.kills, row.deaths, row.assists),
      damage: row.damage,
      takenDamage: row.taken_damage,
      towerDamage: row.tower_damage,
      gold: row.gold,
      eloBefore: row.elo_before,
      eloChange: row.elo_change,
      eloAfter: row.elo_after,
      performance: toNullableNum(row.performance),
      rating: row.rating,
      isMvp: row.is_mvp,
      won: row.won,
      items: row.items,
    })),
  };
}

module.exports = {
  getSourceStatus,
  getPlayerStats,
  getPlayerMatches,
  getMatchDetails,
};