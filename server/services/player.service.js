const { query } = require('../config/db');

// 1. Профиль игрока + общая внутриигровая статистика
async function getPlayerProfile(playerId, serverId) {
  const sql = `
    SELECT
      p.id,
      p.player_id,
      p.server_id,
      p.nickname,
      p.avatar_url,
      p.level,
      p.current_rank,
      p.highest_rank,
      p.updated_at,
      COUNT(mp.id)::INTEGER AS matches,
      COALESCE(SUM(CASE WHEN mp.won THEN 1 ELSE 0 END), 0)::INTEGER AS wins,
      COALESCE(
        ROUND(
          SUM(CASE WHEN mp.won THEN 1 ELSE 0 END) * 100.0
          / NULLIF(COUNT(mp.id), 0),
          2
        ),
        0
      ) AS win_rate,
      COALESCE(
        ROUND(
          (COALESCE(SUM(mp.kills), 0) + COALESCE(SUM(mp.assists), 0))::NUMERIC
          / NULLIF(COALESCE(SUM(mp.deaths), 0), 0),
          2
        ),
        COALESCE(SUM(mp.kills), 0) + COALESCE(SUM(mp.assists), 0)
      ) AS kda
    FROM players p
    LEFT JOIN match_players mp ON mp.player_id = p.id
    WHERE p.player_id = $1
      AND p.server_id = $2
    GROUP BY p.id;
  `;

  const result = await query(sql, [playerId, serverId]);
  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];
  const matches = row.matches;
  const wins = row.wins;

  return {
    id: row.id,
    playerId: row.player_id,
    serverId: row.server_id,
    nickname: row.nickname,
    avatarUrl: row.avatar_url,
    level: row.level,
    currentRank: row.current_rank,
    highestRank: row.highest_rank,
    updatedAt: row.updated_at,
    matches,
    wins,
    losses: matches - wins,
    winRate: Number(row.win_rate),
    kda: Number(row.kda),
  };
}

// 2. История внутриигровых матчей игрока (с фильтром по режиму)
async function getPlayerMatches(playerId, serverId, mode = null) {
  // Проверяем, существует ли игрок
  const playerCheck = await query(
    'SELECT id, player_id, server_id, nickname FROM players WHERE player_id = $1 AND server_id = $2;',
    [playerId, serverId]
  );

  if (playerCheck.rows.length === 0) {
    return null;
  }

  const player = playerCheck.rows[0];
  const params = [player.id];
  let modeFilterSql = '';

  if (mode) {
    params.push(mode);
    modeFilterSql = `AND m.mode = $${params.length}`;
  }

  const sql = `
    SELECT
      m.id AS match_id,
      m.external_id,
      m.played_at,
      m.duration_seconds,
      m.mode,
      m.season,
      h.id AS hero_id,
      h.name AS hero_name,
      h.role AS hero_role,
      h.image_url AS hero_image_url,
      mp.team,
      mp.kills,
      mp.deaths,
      mp.assists,
      COALESCE(
        ROUND(
          (mp.kills + mp.assists)::NUMERIC / NULLIF(mp.deaths, 0),
          2
        ),
        mp.kills + mp.assists
      ) AS kda,
      mp.won,
      mp.mvp
    FROM match_players mp
    JOIN matches m ON m.id = mp.match_id
    JOIN heroes h ON h.id = mp.hero_id
    WHERE mp.player_id = $1
      ${modeFilterSql}
    ORDER BY m.played_at DESC;
  `;

  const result = await query(sql, params);

  return {
    player: {
      playerId: player.player_id,
      serverId: player.server_id,
      nickname: player.nickname,
    },
    filter: {
      mode: mode || 'All',
    },
    matches: result.rows.map((row) => ({
      matchId: row.match_id,
      externalId: row.external_id,
      playedAt: row.played_at,
      durationSeconds: row.duration_seconds,
      mode: row.mode,
      season: row.season,
      hero: {
        id: row.hero_id,
        name: row.hero_name,
        role: row.hero_role,
        imageUrl: row.hero_image_url,
      },
      team: row.team,
      kills: row.kills,
      deaths: row.deaths,
      assists: row.assists,
      kda: Number(row.kda),
      won: row.won,
      mvp: row.mvp,
    })),
  };
}

// 3. Статистика игрока по героям
async function getPlayerHeroStats(playerId, serverId) {
  const playerCheck = await query(
    'SELECT id, player_id, server_id, nickname FROM players WHERE player_id = $1 AND server_id = $2;',
    [playerId, serverId]
  );

  if (playerCheck.rows.length === 0) {
    return null;
  }

  const player = playerCheck.rows[0];

  const sql = `
    SELECT
      h.id AS hero_id,
      h.name AS hero_name,
      h.role AS hero_role,
      h.image_url AS hero_image_url,
      phs.matches,
      phs.wins,
      phs.win_rate,
      phs.avg_kills,
      phs.avg_deaths,
      phs.avg_assists
    FROM player_hero_stats phs
    JOIN heroes h ON h.id = phs.hero_id
    WHERE phs.player_id = $1
    ORDER BY phs.matches DESC, phs.win_rate DESC, h.name ASC;
  `;

  const result = await query(sql, [player.id]);

  return {
    player: {
      playerId: player.player_id,
      serverId: player.server_id,
      nickname: player.nickname,
    },
    heroes: result.rows.map((row) => ({
      heroId: row.hero_id,
      name: row.hero_name,
      role: row.hero_role,
      imageUrl: row.hero_image_url,
      matches: row.matches,
      wins: row.wins,
      losses: row.matches - row.wins,
      winRate: Number(row.win_rate),
      avgKills: Number(row.avg_kills),
      avgDeaths: Number(row.avg_deaths),
      avgAssists: Number(row.avg_assists),
    })),
  };
}

// 4. Поиск игроков по никнейму (ILIKE — без учёта регистра)
async function searchPlayersByNickname(searchQuery) {
  const sql = `
    SELECT
      id,
      player_id,
      server_id,
      nickname,
      avatar_url,
      level,
      current_rank,
      highest_rank
    FROM players
    WHERE nickname ILIKE $1
    ORDER BY level DESC, nickname ASC
    LIMIT 20;
  `;

  const result = await query(sql, [`%${searchQuery}%`]);

  return result.rows.map((row) => ({
    id: row.id,
    playerId: row.player_id,
    serverId: row.server_id,
    nickname: row.nickname,
    avatarUrl: row.avatar_url,
    level: row.level,
    currentRank: row.current_rank,
    highestRank: row.highest_rank,
  }));
}

module.exports = {
  getPlayerProfile,
  getPlayerMatches,
  getPlayerHeroStats,
  searchPlayersByNickname,
};