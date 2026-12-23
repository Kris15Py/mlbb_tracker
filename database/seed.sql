-- ============================================================================
-- MLBB Tracker — Демонстрационные (тестовые) данные
-- ВАЖНО: Все игровые ID, профили, матчи и показатели Win Rate / Pick Rate /
-- Ban Rate / KDA в этом файле являются полностью демонстрационными!
-- Пароли не хранятся в открытом виде: использованы демонстрационные
-- placeholder-хеши формата bcrypt (инструкция по генерации — в README.md).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Пользователи сайта (демонстрационные хеши, не настоящие пароли)
-- ----------------------------------------------------------------------------
INSERT INTO users (username, email, password_hash) VALUES
    ('demo_analyst',    'analyst@example.com', '$2b$10$DEMOPLACEHOLDERHASH0000000000000000000000000000000001'),
    ('demo_player_one', 'player1@example.com', '$2b$10$DEMOPLACEHOLDERHASH0000000000000000000000000000000002'),
    ('demo_coach',      'coach@example.com',   '$2b$10$DEMOPLACEHOLDERHASH0000000000000000000000000000000003');

-- ----------------------------------------------------------------------------
-- 2. Справочник героев MLBB (24 реальных героя, по 4 на каждую из 6 ролей)
-- ----------------------------------------------------------------------------
INSERT INTO heroes (external_id, name, role, image_url) VALUES
    ('demo_hero_001', 'Tigreal',  'Tank',     'https://example.com/demo/heroes/tigreal.png'),
    ('demo_hero_002', 'Akai',     'Tank',     'https://example.com/demo/heroes/akai.png'),
    ('demo_hero_003', 'Atlas',    'Tank',     'https://example.com/demo/heroes/atlas.png'),
    ('demo_hero_004', 'Baxia',    'Tank',     'https://example.com/demo/heroes/baxia.png'),

    ('demo_hero_005', 'Balmond',  'Fighter',  'https://example.com/demo/heroes/balmond.png'),
    ('demo_hero_006', 'Aldous',   'Fighter',  'https://example.com/demo/heroes/aldous.png'),
    ('demo_hero_007', 'Alpha',    'Fighter',  'https://example.com/demo/heroes/alpha.png'),
    ('demo_hero_008', 'Chou',     'Fighter',  'https://example.com/demo/heroes/chou.png'),

    ('demo_hero_009', 'Saber',    'Assassin', 'https://example.com/demo/heroes/saber.png'),
    ('demo_hero_010', 'Fanny',    'Assassin', 'https://example.com/demo/heroes/fanny.png'),
    ('demo_hero_011', 'Hayabusa', 'Assassin', 'https://example.com/demo/heroes/hayabusa.png'),
    ('demo_hero_012', 'Gusion',   'Assassin', 'https://example.com/demo/heroes/gusion.png'),

    ('demo_hero_013', 'Nana',     'Mage',     'https://example.com/demo/heroes/nana.png'),
    ('demo_hero_014', 'Eudora',   'Mage',     'https://example.com/demo/heroes/eudora.png'),
    ('demo_hero_015', 'Kagura',   'Mage',     'https://example.com/demo/heroes/kagura.png'),
    ('demo_hero_016', 'Aurora',   'Mage',     'https://example.com/demo/heroes/aurora.png'),

    ('demo_hero_017', 'Miya',     'Marksman', 'https://example.com/demo/heroes/miya.png'),
    ('demo_hero_018', 'Layla',    'Marksman', 'https://example.com/demo/heroes/layla.png'),
    ('demo_hero_019', 'Beatrix',  'Marksman', 'https://example.com/demo/heroes/beatrix.png'),
    ('demo_hero_020', 'Brody',    'Marksman', 'https://example.com/demo/heroes/brody.png'),

    ('demo_hero_021', 'Angela',   'Support',  'https://example.com/demo/heroes/angela.png'),
    ('demo_hero_022', 'Floryn',   'Support',  'https://example.com/demo/heroes/floryn.png'),
    ('demo_hero_023', 'Rafaela',  'Support',  'https://example.com/demo/heroes/rafaela.png'),
    ('demo_hero_024', 'Estes',    'Support',  'https://example.com/demo/heroes/estes.png');

-- ----------------------------------------------------------------------------
-- 3. Демонстрационные профили игроков
-- ----------------------------------------------------------------------------
INSERT INTO players (player_id, server_id, nickname, avatar_url, level, current_rank, highest_rank) VALUES
    ('900000001', '9001', 'Demo_ShadowBlade', 'https://example.com/demo/avatars/p1.png', 58, 'Mythic',          'Mythical Honor'),
    ('900000002', '9001', 'Demo_GoldLanePro', 'https://example.com/demo/avatars/p2.png', 47, 'Legend II',       'Mythic'),
    ('900000003', '9002', 'Demo_RoamGuard',   'https://example.com/demo/avatars/p3.png', 64, 'Mythical Glory',  'Mythical Immortal'),
    ('900000004', '9002', 'Demo_MidBurst',    'https://example.com/demo/avatars/p4.png', 39, 'Epic I',          'Legend IV'),
    ('900000005', '9003', 'Demo_ExpDuelist',  'https://example.com/demo/avatars/p5.png', 52, 'Legend I',        'Mythic'),
    ('900000006', '9003', 'Demo_SupportMain', 'https://example.com/demo/avatars/p6.png', 45, 'Mythic',          'Mythic');

-- ----------------------------------------------------------------------------
-- 4. Демонстрационные матчи (12 матчей)
-- ----------------------------------------------------------------------------
INSERT INTO matches (external_id, played_at, duration_seconds, mode, season) VALUES
    ('demo_match_0001', NOW() - INTERVAL '12 days',  940,  'Ranked',  35),
    ('demo_match_0002', NOW() - INTERVAL '11 days',  1120, 'Ranked',  35),
    ('demo_match_0003', NOW() - INTERVAL '10 days',  865,  'Classic', 35),
    ('demo_match_0004', NOW() - INTERVAL '9 days',   1340, 'Ranked',  35),
    ('demo_match_0005', NOW() - INTERVAL '8 days',   1015, 'Ranked',  35),
    ('demo_match_0006', NOW() - INTERVAL '7 days',   1480, 'Ranked',  35),
    ('demo_match_0007', NOW() - INTERVAL '6 days',   790,  'Classic', 35),
    ('demo_match_0008', NOW() - INTERVAL '5 days',   1210, 'Ranked',  35),
    ('demo_match_0009', NOW() - INTERVAL '4 days',   1095, 'Ranked',  35),
    ('demo_match_0010', NOW() - INTERVAL '3 days',   1560, 'Ranked',  35),
    ('demo_match_0011', NOW() - INTERVAL '2 days',   980,  'Ranked',  35),
    ('demo_match_0012', NOW() - INTERVAL '1 day',    1175, 'Ranked',  35);

-- ----------------------------------------------------------------------------
-- 5. Участники матчей (match_players)
-- ----------------------------------------------------------------------------
INSERT INTO match_players (match_id, player_id, hero_id, kills, deaths, assists, won, mvp, team) VALUES
    -- Match 1 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0001'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Hayabusa'), 11, 2, 6, TRUE, TRUE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0001'),
     (SELECT id FROM players WHERE player_id = '900000003' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Tigreal'), 1, 3, 14, TRUE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0001'),
     (SELECT id FROM players WHERE player_id = '900000002' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Brody'), 4, 6, 3, FALSE, FALSE, 'Red'),

    -- Match 2 (Red won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0002'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Gusion'), 7, 5, 4, FALSE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0002'),
     (SELECT id FROM players WHERE player_id = '900000004' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Kagura'), 9, 2, 8, TRUE, TRUE, 'Red'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0002'),
     (SELECT id FROM players WHERE player_id = '900000006' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Angela'), 2, 1, 15, TRUE, FALSE, 'Red'),

    -- Match 3 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0003'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Fanny'), 14, 3, 5, TRUE, TRUE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0003'),
     (SELECT id FROM players WHERE player_id = '900000005' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Chou'), 3, 4, 9, TRUE, FALSE, 'Blue'),

    -- Match 4 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0004'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Hayabusa'), 9, 4, 7, TRUE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0004'),
     (SELECT id FROM players WHERE player_id = '900000002' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Beatrix'), 10, 2, 6, TRUE, TRUE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0004'),
     (SELECT id FROM players WHERE player_id = '900000003' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Atlas'), 2, 5, 10, FALSE, FALSE, 'Red'),

    -- Match 5 (Red won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0005'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Saber'), 5, 6, 3, FALSE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0005'),
     (SELECT id FROM players WHERE player_id = '900000005' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Alpha'), 8, 2, 7, TRUE, TRUE, 'Red'),

    -- Match 6 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0006'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Chou'), 6, 3, 11, TRUE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0006'),
     (SELECT id FROM players WHERE player_id = '900000006' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Floryn'), 1, 1, 18, TRUE, TRUE, 'Blue'),

    -- Match 7 (Red won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0007'),
     (SELECT id FROM players WHERE player_id = '900000002' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Miya'), 12, 3, 4, TRUE, TRUE, 'Red'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0007'),
     (SELECT id FROM players WHERE player_id = '900000004' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Nana'), 4, 5, 6, FALSE, FALSE, 'Blue'),

    -- Match 8 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0008'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Hayabusa'), 13, 1, 8, TRUE, TRUE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0008'),
     (SELECT id FROM players WHERE player_id = '900000003' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Tigreal'), 0, 2, 16, TRUE, FALSE, 'Blue'),

    -- Match 9 (Red won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0009'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Gusion'), 8, 6, 5, FALSE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0009'),
     (SELECT id FROM players WHERE player_id = '900000002' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Beatrix'), 9, 2, 7, TRUE, TRUE, 'Red'),

    -- Match 10 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0010'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Alpha'), 10, 4, 9, TRUE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0010'),
     (SELECT id FROM players WHERE player_id = '900000004' AND server_id = '9002'),
     (SELECT id FROM heroes WHERE name = 'Eudora'), 11, 3, 7, TRUE, TRUE, 'Blue'),

    -- Match 11 (Blue won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0011'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Fanny'), 12, 2, 6, TRUE, TRUE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0011'),
     (SELECT id FROM players WHERE player_id = '900000006' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Estes'), 0, 1, 17, TRUE, FALSE, 'Blue'),

    -- Match 12 (Red won)
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0012'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     (SELECT id FROM heroes WHERE name = 'Hayabusa'), 7, 5, 4, FALSE, FALSE, 'Blue'),
    ((SELECT id FROM matches WHERE external_id = 'demo_match_0012'),
     (SELECT id FROM players WHERE player_id = '900000005' AND server_id = '9003'),
     (SELECT id FROM heroes WHERE name = 'Aldous'), 9, 3, 6, TRUE, TRUE, 'Red');

-- ----------------------------------------------------------------------------
-- 6. Статистика игроков на героях (согласована с таблицей match_players)
-- ----------------------------------------------------------------------------
INSERT INTO player_hero_stats (
    player_id, hero_id, matches, wins, win_rate, avg_kills, avg_deaths, avg_assists
)
SELECT
    mp.player_id,
    mp.hero_id,
    COUNT(*)                                                             AS matches,
    SUM(CASE WHEN mp.won THEN 1 ELSE 0 END)                              AS wins,
    ROUND(SUM(CASE WHEN mp.won THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS win_rate,
    ROUND(AVG(mp.kills), 2)                                              AS avg_kills,
    ROUND(AVG(mp.deaths), 2)                                             AS avg_deaths,
    ROUND(AVG(mp.assists), 2)                                            AS avg_assists
FROM match_players mp
GROUP BY mp.player_id, mp.hero_id;

-- ----------------------------------------------------------------------------
-- 7. Снимки общей статистики героев (история во времени для графиков и топа)
-- Демонстрационные вымышленные показатели.
-- ----------------------------------------------------------------------------
INSERT INTO hero_stat_snapshots (hero_id, rank_tier, lane, win_rate, pick_rate, ban_rate, captured_at) VALUES
    ((SELECT id FROM heroes WHERE name = 'Hayabusa'), 'Mythic', 'Jungle', 51.40, 2.85, 18.20, NOW() - INTERVAL '14 days'),
    ((SELECT id FROM heroes WHERE name = 'Hayabusa'), 'Mythic', 'Jungle', 52.10, 3.10, 21.50, NOW() - INTERVAL '7 days'),
    ((SELECT id FROM heroes WHERE name = 'Hayabusa'), 'Mythic', 'Jungle', 53.25, 3.45, 24.80, NOW() - INTERVAL '1 day'),

    ((SELECT id FROM heroes WHERE name = 'Tigreal'),  'Mythic', 'Roam',   52.00, 4.10, 12.40, NOW() - INTERVAL '14 days'),
    ((SELECT id FROM heroes WHERE name = 'Tigreal'),  'Mythic', 'Roam',   51.65, 3.95, 11.80, NOW() - INTERVAL '7 days'),
    ((SELECT id FROM heroes WHERE name = 'Tigreal'),  'Mythic', 'Roam',   52.40, 4.20, 13.10, NOW() - INTERVAL '1 day'),

    ((SELECT id FROM heroes WHERE name = 'Floryn'),   'Mythic', 'All',    54.80, 1.95, 14.20, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Fanny'),    'Mythic', 'All',    54.15, 2.30, 38.60, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Hayabusa'), 'Mythic', 'All',    53.40, 3.50, 25.10, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Alpha'),    'Mythic', 'All',    53.10, 3.80, 16.40, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Tigreal'),  'Mythic', 'All',    52.60, 4.25, 13.00, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Beatrix'),  'Mythic', 'All',    52.20, 3.60, 4.50,  NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Angela'),   'Mythic', 'All',    51.90, 3.10, 19.70, NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Kagura'),   'Mythic', 'All',    51.55, 2.75, 3.20,  NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Brody'),    'Mythic', 'All',    51.10, 3.20, 2.80,  NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Atlas'),    'Mythic', 'All',    50.85, 2.15, 7.90,  NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Chou'),     'Mythic', 'All',    50.25, 4.90, 6.10,  NOW() - INTERVAL '1 day'),
    ((SELECT id FROM heroes WHERE name = 'Layla'),    'Mythic', 'All',    47.80, 3.40, 0.90,  NOW() - INTERVAL '1 day');

-- ----------------------------------------------------------------------------
-- 8. Демонстрационные сборки героев (JSONB)
-- ----------------------------------------------------------------------------
INSERT INTO hero_builds (hero_id, lane, items, emblems, battle_spell, source) VALUES
    ((SELECT id FROM heroes WHERE name = 'Hayabusa'), 'Jungle',
     '["Tough Boots", "Hunter Strike", "Endless Battle", "Malefic Roar", "Blade of Despair", "Immortality"]'::jsonb,
     '{"set": "Assassin", "talents": ["Thrill", "Seasoned Hunter", "Lethal Ignition"]}'::jsonb,
     'Retribution', 'Demo Community Seed'),

    ((SELECT id FROM heroes WHERE name = 'Tigreal'), 'Roam',
     '["Tough Boots", "Dominance Ice", "Athena Shield", "Antique Cuirass", "Immortality", "Guardian Helmet"]'::jsonb,
     '{"set": "Tank", "talents": ["Vitality", "Pull Yourself Together", "Concussive Blast"]}'::jsonb,
     'Flicker', 'Demo Community Seed'),

    ((SELECT id FROM heroes WHERE name = 'Beatrix'), 'Gold Lane',
     '["Swift Boots", "Blade of Despair", "Haas Claws", "Malefic Roar", "Wind of Nature", "Immortality"]'::jsonb,
     '{"set": "Assassin", "talents": ["Fatal", "Weapons Master", "Quantum Charge"]}'::jsonb,
     'Flicker', 'Demo Community Seed'),

    ((SELECT id FROM heroes WHERE name = 'Kagura'), 'Mid Lane',
     '["Arcane Boots", "Clock of Destiny", "Lightning Truncheon", "Genius Wand", "Holy Crystal", "Divine Glaive"]'::jsonb,
     '{"set": "Mage", "talents": ["Rupture", "Bargain Hunter", "Lethal Ignition"]}'::jsonb,
     'Flicker', 'Demo Community Seed'),

    ((SELECT id FROM heroes WHERE name = 'Angela'), 'Roam',
     '["Demon Shoes", "Flask of the Oasis", "Fleeting Time", "Ice Queen Wand", "Necklace of Durance", "Immortality"]'::jsonb,
     '{"set": "Support", "talents": ["Agility", "Pull Yourself Together", "Focusing Mark"]}'::jsonb,
     'Flicker', 'Demo Community Seed');

-- ----------------------------------------------------------------------------
-- 9. Избранное пользователей (часть — игроки, часть — герои)
-- ----------------------------------------------------------------------------
INSERT INTO favorites (user_id, player_id, hero_id) VALUES
    ((SELECT id FROM users WHERE username = 'demo_analyst'),
     (SELECT id FROM players WHERE player_id = '900000001' AND server_id = '9001'),
     NULL),
    ((SELECT id FROM users WHERE username = 'demo_analyst'),
     NULL,
     (SELECT id FROM heroes WHERE name = 'Hayabusa')),
    ((SELECT id FROM users WHERE username = 'demo_analyst'),
     NULL,
     (SELECT id FROM heroes WHERE name = 'Tigreal')),
    ((SELECT id FROM users WHERE username = 'demo_player_one'),
     (SELECT id FROM players WHERE player_id = '900000003' AND server_id = '9002'),
     NULL),
    ((SELECT id FROM users WHERE username = 'demo_coach'),
     NULL,
     (SELECT id FROM heroes WHERE name = 'Beatrix'));

-- ----------------------------------------------------------------------------
-- 10. Внешние источники данных и логи синхронизации
-- ----------------------------------------------------------------------------
INSERT INTO data_sources (name, status, last_sync_at) VALUES
    ('Demo Hero Meta Feed',      'active', NOW() - INTERVAL '1 day'),
    ('Demo Player Match Mirror', 'active', NOW() - INTERVAL '1 day'),
    ('Demo Legacy Stats Archive','paused', NOW() - INTERVAL '14 days');

INSERT INTO sync_logs (source_id, status, records_processed, error_message, started_at, finished_at) VALUES
    ((SELECT id FROM data_sources WHERE name = 'Demo Hero Meta Feed'),
     'success', 24, NULL, NOW() - INTERVAL '1 day' - INTERVAL '15 seconds', NOW() - INTERVAL '1 day'),
    ((SELECT id FROM data_sources WHERE name = 'Demo Player Match Mirror'),
     'success', 12, NULL, NOW() - INTERVAL '1 day' - INTERVAL '10 seconds', NOW() - INTERVAL '1 day'),
    ((SELECT id FROM data_sources WHERE name = 'Demo Legacy Stats Archive'),
     'failed', 0, 'Demo timeout while reading archived snapshot endpoint', NOW() - INTERVAL '14 days' - INTERVAL '30 seconds', NOW() - INTERVAL '14 days');

COMMIT;