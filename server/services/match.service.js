const { query } = require('../config/db');

// Получить подробную информацию о матче и всех его участниках
async function getMatchById(matchId) {
  const matchSql = `
    SELECT
      id,
      external_id,
      played_at,
      duration_seconds,
      mode,
      season
    FROM matches
    WHERE id = $1;
  `;

  const matchResult = await query(matchSql, [matchId]);
  if (matchResult.rows.length === 0) {
    return null;
  }

  const matchRow = matchResult.rows[0];

  const participantsSql = `
    SELECT
      mp.id AS participant_id,
      p.player_id,
      p.server_id,
      p.nickname,
      p.avatar_url,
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
    JOIN players p ON p.id = mp.player_id
    JOIN heroes h ON h.id = mp.hero_id
    WHERE mp.match_id = $1
    ORDER BY mp.team ASC, mp.mvp DESC, mp.kills DESC;
  `;

  const participantsResult = await query(participantsSql, [matchRow.id]);

  return {
    id: matchRow.id,
    externalId: matchRow.external_id,
    playedAt: matchRow.played_at,
    durationSeconds: matchRow.duration_seconds,
    mode: matchRow.mode,
    season: matchRow.season,
    participants: participantsResult.rows.map((row) => ({
      participantId: row.participant_id,
      player: {
        playerId: row.player_id,
        serverId: row.server_id,
        nickname: row.nickname,
        avatarUrl: row.avatar_url,
      },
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

module.exports = {
  getMatchById,
};