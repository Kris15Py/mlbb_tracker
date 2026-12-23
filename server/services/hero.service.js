const { query } = require('../config/db');

const SORT_COLUMNS = {
  win_rate: 'win_rate',
  pick_rate: 'pick_rate',
  ban_rate: 'ban_rate',
};

// 1. Получить список всех героев (с необязательной фильтрацией по роли)
async function getAllHeroes(role = null) {
  const params = [];
  let whereSql = '';

  if (role) {
    params.push(role);
    whereSql = 'WHERE role = $1';
  }

  const sql = `
    SELECT
      id,
      external_id,
      name,
      role,
      image_url,
      updated_at
    FROM heroes
    ${whereSql}
    ORDER BY id ASC;
  `;

  const result = await query(sql, params);

  return result.rows.map((row) => ({
    id: row.id,
    externalId: row.external_id,
    name: row.name,
    role: row.role,
    imageUrl: row.image_url,
    updatedAt: row.updated_at,
  }));
}

// 2. Получить топ героев по последнему снимку статистики
async function getTopHeroes({
  role = null,
  lane = 'All',
  rankTier = 'Mythic',
  sortBy = 'win_rate',
  limit = 10,
}) {
  const orderColumn = SORT_COLUMNS[sortBy] || 'win_rate';
  const params = [rankTier, lane];
  let roleFilterSql = '';

  if (role) {
    params.push(role);
    roleFilterSql = `AND h.role = $${params.length}`;
  }

  params.push(limit);
  const limitParamIndex = params.length;

  const sql = `
    WITH latest_snapshots AS (
      SELECT DISTINCT ON (h.id)
        h.id AS hero_id,
        h.external_id,
        h.name,
        h.role,
        h.image_url,
        hss.rank_tier,
        hss.lane,
        hss.win_rate,
        hss.pick_rate,
        hss.ban_rate,
        hss.captured_at
      FROM hero_stat_snapshots hss
      JOIN heroes h ON h.id = hss.hero_id
      WHERE hss.rank_tier = $1
        AND hss.lane = $2
        ${roleFilterSql}
      ORDER BY h.id, hss.captured_at DESC
    )
    SELECT
      hero_id,
      external_id,
      name,
      role,
      image_url,
      rank_tier,
      lane,
      win_rate,
      pick_rate,
      ban_rate,
      captured_at
    FROM latest_snapshots
    ORDER BY ${orderColumn} DESC, pick_rate DESC, name ASC
    LIMIT $${limitParamIndex};
  `;

  const result = await query(sql, params);

  return result.rows.map((row) => ({
    heroId: row.hero_id,
    externalId: row.external_id,
    name: row.name,
    role: row.role,
    imageUrl: row.image_url,
    rankTier: row.rank_tier,
    lane: row.lane,
    winRate: Number(row.win_rate),
    pickRate: Number(row.pick_rate),
    banRate: Number(row.ban_rate),
    capturedAt: row.captured_at,
  }));
}

// 3. Получить информацию о конкретном герое
async function getHeroById(heroId) {
  const sql = `
    SELECT
      id,
      external_id,
      name,
      role,
      image_url,
      updated_at
    FROM heroes
    WHERE id = $1;
  `;

  const result = await query(sql, [heroId]);
  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];
  return {
    id: row.id,
    externalId: row.external_id,
    name: row.name,
    role: row.role,
    imageUrl: row.image_url,
    updatedAt: row.updated_at,
  };
}

// 4. Получить общую статистику героя и её историю изменений во времени
async function getHeroStats(heroId, { rankTier = null, lane = null } = {}) {
  const hero = await getHeroById(heroId);
  if (!hero) {
    return null;
  }

  const params = [hero.id];
  const conditions = ['hero_id = $1'];

  if (rankTier) {
    params.push(rankTier);
    conditions.push(`rank_tier = $${params.length}`);
  }

  if (lane) {
    params.push(lane);
    conditions.push(`lane = $${params.length}`);
  }

  const sql = `
    SELECT
      id,
      rank_tier,
      lane,
      win_rate,
      pick_rate,
      ban_rate,
      captured_at
    FROM hero_stat_snapshots
    WHERE ${conditions.join(' AND ')}
    ORDER BY captured_at ASC;
  `;

  const result = await query(sql, params);

  const history = result.rows.map((row) => ({
    snapshotId: row.id,
    rankTier: row.rank_tier,
    lane: row.lane,
    winRate: Number(row.win_rate),
    pickRate: Number(row.pick_rate),
    banRate: Number(row.ban_rate),
    capturedAt: row.captured_at,
  }));

  return {
    hero: {
      id: hero.id,
      name: hero.name,
      role: hero.role,
      imageUrl: hero.imageUrl,
    },
    filters: {
      rankTier,
      lane,
    },
    latest: history.length > 0 ? history[history.length - 1] : null,
    history,
  };
}

// 5. Получить сборки конкретного героя (с необязательной фильтрацией по линии)
async function getHeroBuilds(heroId, { lane = null } = {}) {
  const hero = await getHeroById(heroId);
  if (!hero) {
    return null;
  }

  const params = [hero.id];
  let laneSql = '';

  if (lane) {
    params.push(lane);
    laneSql = `AND lane = $${params.length}`;
  }

  const sql = `
    SELECT
      id,
      lane,
      items,
      emblems,
      battle_spell,
      source,
      updated_at
    FROM hero_builds
    WHERE hero_id = $1
      ${laneSql}
    ORDER BY updated_at DESC, id ASC;
  `;

  const result = await query(sql, params);

  return {
    hero: {
      id: hero.id,
      name: hero.name,
      role: hero.role,
      imageUrl: hero.imageUrl,
    },
    builds: result.rows.map((row) => ({
      id: row.id,
      lane: row.lane,
      items: row.items,
      emblems: row.emblems,
      battleSpell: row.battle_spell,
      source: row.source,
      updatedAt: row.updated_at,
    })),
  };
}

module.exports = {
  getAllHeroes,
  getTopHeroes,
  getHeroById,
  getHeroStats,
  getHeroBuilds,
};