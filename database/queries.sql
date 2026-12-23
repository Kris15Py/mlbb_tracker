-- ============================================================================
-- MLBB Tracker — Примеры SQL-запросов для проверки базы данных
-- ============================================================================

-- 1. Получение профиля игрока по Player ID и Server ID
SELECT
    id,
    player_id,
    server_id,
    nickname,
    avatar_url,
    level,
    current_rank,
    highest_rank,
    updated_at
FROM players
WHERE player_id = '900000001'
  AND server_id = '9001';

-- 2. Получение количества матчей и побед игрока
SELECT
    p.player_id,
    p.server_id,
    p.nickname,
    COUNT(mp.id)                                         AS total_matches,
    COALESCE(SUM(CASE WHEN mp.won THEN 1 ELSE 0 END), 0) AS total_wins
FROM players p
LEFT JOIN match_players mp ON mp.player_id = p.id
WHERE p.player_id = '900000001'
  AND p.server_id = '9001'
GROUP BY p.id;

-- 3. Расчёт Win Rate игрока (в процентах, защита от деления на 0)
SELECT
    p.player_id,
    p.server_id,
    p.nickname,
    COUNT(mp.id)                                         AS total_matches,
    COALESCE(SUM(CASE WHEN mp.won THEN 1 ELSE 0 END), 0) AS total_wins,
    COALESCE(
        ROUND(
            SUM(CASE WHEN mp.won THEN 1 ELSE 0 END) * 100.0
            / NULLIF(COUNT(mp.id), 0),
            2
        ),
        0.00
    ) AS win_rate_percent
FROM players p
LEFT JOIN match_players mp ON mp.player_id = p.id
WHERE p.player_id = '900000001'
  AND p.server_id = '9001'
GROUP BY p.id;

-- 4. Расчёт KDA игрока: (Kills + Assists) / GREATEST(Deaths, 1)
SELECT
    p.player_id,
    p.server_id,
    p.nickname,
    COALESCE(SUM(mp.kills), 0)   AS total_kills,
    COALESCE(SUM(mp.deaths), 0)  AS total_deaths,
    COALESCE(SUM(mp.assists), 0) AS total_assists,
    ROUND(
        (COALESCE(SUM(mp.kills), 0) + COALESCE(SUM(mp.assists), 0))::NUMERIC
        / GREATEST(COALESCE(SUM(mp.deaths), 0), 1),
        2
    ) AS kda_ratio
FROM players p
LEFT JOIN match_players mp ON mp.player_id = p.id
WHERE p.player_id = '900000001'
  AND p.server_id = '9001'
GROUP BY p.id;

-- 5. Получение последних 10 матчей игрока
SELECT
    m.external_id AS match_external_id,
    m.played_at,
    m.mode,
    m.season,
    m.duration_seconds,
    h.name        AS hero_name,
    h.role        AS hero_role,
    mp.team,
    mp.kills,
    mp.deaths,
    mp.assists,
    mp.won,
    mp.mvp
FROM match_players mp
JOIN players p ON p.id = mp.player_id
JOIN matches m ON m.id = mp.match_id
JOIN heroes  h ON h.id = mp.hero_id
WHERE p.player_id = '900000001'
  AND p.server_id = '9001'
ORDER BY m.played_at DESC
LIMIT 10;

-- 6. Получение пяти самых используемых героев игрока
SELECT
    h.name AS hero_name,
    h.role AS hero_role,
    phs.matches,
    phs.wins,
    phs.win_rate,
    phs.avg_kills,
    phs.avg_deaths,
    phs.avg_assists
FROM player_hero_stats phs
JOIN players p ON p.id = phs.player_id
JOIN heroes  h ON h.id = phs.hero_id
WHERE p.player_id = '900000001'
  AND p.server_id = '9001'
ORDER BY phs.matches DESC, phs.win_rate DESC, h.name ASC
LIMIT 5;

-- 7. Получение актуальной статистики конкретного героя (например, Hayabusa)
SELECT
    h.name,
    h.role,
    hss.rank_tier,
    hss.lane,
    hss.win_rate,
    hss.pick_rate,
    hss.ban_rate,
    hss.captured_at
FROM hero_stat_snapshots hss
JOIN heroes h ON h.id = hss.hero_id
WHERE h.name = 'Hayabusa'
  AND hss.rank_tier = 'Mythic'
  AND hss.lane = 'Jungle'
ORDER BY hss.captured_at DESC
LIMIT 1;

-- 8. Получение топ-10 героев по Win Rate (по последнему снимку для Mythic / All)
WITH latest_hero_stats AS (
    SELECT DISTINCT ON (h.id)
        h.id,
        h.name,
        h.role,
        hss.rank_tier,
        hss.lane,
        hss.win_rate,
        hss.pick_rate,
        hss.ban_rate,
        hss.captured_at
    FROM hero_stat_snapshots hss
    JOIN heroes h ON h.id = hss.hero_id
    WHERE hss.rank_tier = 'Mythic'
      AND hss.lane = 'All'
    ORDER BY h.id, hss.captured_at DESC
)
SELECT
    name,
    role,
    win_rate,
    pick_rate,
    ban_rate,
    captured_at
FROM latest_hero_stats
ORDER BY win_rate DESC, pick_rate DESC
LIMIT 10;

-- 9. Получение истории изменения Win Rate героя (для построения графика)
SELECT
    h.name AS hero_name,
    hss.rank_tier,
    hss.lane,
    hss.win_rate,
    hss.pick_rate,
    hss.ban_rate,
    hss.captured_at
FROM hero_stat_snapshots hss
JOIN heroes h ON h.id = hss.hero_id
WHERE h.name = 'Hayabusa'
  AND hss.rank_tier = 'Mythic'
  AND hss.lane = 'Jungle'
ORDER BY hss.captured_at ASC;

-- 10. Получение списка избранного пользователя
SELECT
    f.id AS favorite_id,
    u.username,
    CASE
        WHEN f.player_id IS NOT NULL THEN 'player'
        ELSE 'hero'
    END AS target_type,
    COALESCE(p.nickname || ' (' || p.player_id || '/' || p.server_id || ')', h.name) AS target_label,
    f.created_at
FROM favorites f
JOIN users u ON u.id = f.user_id
LEFT JOIN players p ON p.id = f.player_id
LEFT JOIN heroes  h ON h.id = f.hero_id
WHERE u.username = 'demo_analyst'
ORDER BY f.created_at DESC;