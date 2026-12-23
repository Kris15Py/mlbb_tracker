const { query } = require('../config/db');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// 1. Получить список избранного только текущего пользователя
async function getUserFavorites(userId) {
  const sql = `
    SELECT
      f.id,
      f.created_at,
      p.id AS player_db_id,
      p.player_id,
      p.server_id,
      p.nickname,
      p.avatar_url,
      p.current_rank,
      h.id AS hero_id,
      h.name AS hero_name,
      h.role AS hero_role,
      h.image_url AS hero_image_url
    FROM favorites f
    LEFT JOIN players p ON p.id = f.player_id
    LEFT JOIN heroes h ON h.id = f.hero_id
    WHERE f.user_id = $1
    ORDER BY f.created_at DESC, f.id DESC;
  `;

  const result = await query(sql, [userId]);

  return result.rows.map((row) => ({
    id: row.id,
    targetType: row.player_db_id ? 'player' : 'hero',
    createdAt: row.created_at,
    player: row.player_db_id
      ? {
          id: row.player_db_id,
          playerId: row.player_id,
          serverId: row.server_id,
          nickname: row.nickname,
          avatarUrl: row.avatar_url,
          currentRank: row.current_rank,
        }
      : null,
    hero: row.hero_id
      ? {
          id: row.hero_id,
          name: row.hero_name,
          role: row.hero_role,
          imageUrl: row.hero_image_url,
        }
      : null,
  }));
}

// 2. Добавить игрока или героя в избранное
async function addFavorite(userId, target) {
  if (target.targetType === 'hero') {
    const heroResult = await query(
      'SELECT id, name, role, image_url FROM heroes WHERE id = $1;',
      [target.heroId]
    );

    if (heroResult.rows.length === 0) {
      throw createHttpError(404, 'Hero not found');
    }

    const hero = heroResult.rows[0];

    try {
      const insertResult = await query(
        'INSERT INTO favorites (user_id, hero_id) VALUES ($1, $2) RETURNING id, created_at;',
        [userId, hero.id]
      );

      return {
        id: insertResult.rows[0].id,
        targetType: 'hero',
        createdAt: insertResult.rows[0].created_at,
        player: null,
        hero: {
          id: hero.id,
          name: hero.name,
          role: hero.role,
          imageUrl: hero.image_url,
        },
      };
    } catch (error) {
      if (error.code === '23505') {
        throw createHttpError(400, 'Hero is already in favorites');
      }
      throw error;
    }
  }

  // Поиск игрока (по внутреннему id или по паре player_id + server_id)
  const playerResult =
    target.targetType === 'player_external'
      ? await query(
          'SELECT id, player_id, server_id, nickname, avatar_url, current_rank FROM players WHERE player_id = $1 AND server_id = $2;',
          [target.playerId, target.serverId]
        )
      : await query(
          'SELECT id, player_id, server_id, nickname, avatar_url, current_rank FROM players WHERE id = $1;',
          [target.playerDbId]
        );

  if (playerResult.rows.length === 0) {
    throw createHttpError(404, 'Player not found');
  }

  const player = playerResult.rows[0];

  try {
    const insertResult = await query(
      'INSERT INTO favorites (user_id, player_id) VALUES ($1, $2) RETURNING id, created_at;',
      [userId, player.id]
    );

    return {
      id: insertResult.rows[0].id,
      targetType: 'player',
      createdAt: insertResult.rows[0].created_at,
      player: {
        id: player.id,
        playerId: player.player_id,
        serverId: player.server_id,
        nickname: player.nickname,
        avatarUrl: player.avatar_url,
        currentRank: player.current_rank,
      },
      hero: null,
    };
  } catch (error) {
    if (error.code === '23505') {
      throw createHttpError(400, 'Player is already in favorites');
    }
    throw error;
  }
}

// 3. Удалить запись из избранного (с проверкой владельца)
async function removeFavorite(userId, favoriteId) {
  const existing = await query(
    'SELECT id, user_id FROM favorites WHERE id = $1;',
    [favoriteId]
  );

  if (existing.rows.length === 0) {
    throw createHttpError(404, 'Favorite item not found');
  }

  // Если запись принадлежит другому пользователю — запрещаем доступ (403)
  if (existing.rows[0].user_id !== userId) {
    throw createHttpError(403, 'You do not have permission to delete this favorite');
  }

  await query('DELETE FROM favorites WHERE id = $1 AND user_id = $2;', [
    favoriteId,
    userId,
  ]);

  return { deletedId: favoriteId };
}

module.exports = {
  getUserFavorites,
  addFavorite,
  removeFavorite,
};