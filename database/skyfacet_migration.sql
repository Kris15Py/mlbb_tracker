-- ============================================================================
-- MLBB Tracker — Миграция для интеграции Sky Facet (FACEIT)
-- Добавляет изолированные таблицы для данных skymlbb.ru.
-- Существующие 11 таблиц внутриигровой статистики не изменяются.
-- ============================================================================

BEGIN;

-- 1. Профили и сезонная статистика игроков Sky Facet
CREATE TABLE IF NOT EXISTS skyfacet_players (
    id                   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sky_user_id          VARCHAR(64)  NOT NULL UNIQUE,
    nickname             VARCHAR(100) NOT NULL,
    game_nickname        VARCHAR(100),
    avatar_color         VARCHAR(16),
    avatar_url           TEXT,
    game_avatar          TEXT,
    elo                  INTEGER,
    calibrating          BOOLEAN,
    skill_level          INTEGER CHECK (skill_level IS NULL OR (skill_level >= 1 AND skill_level <= 10)),
    game_level           INTEGER CHECK (game_level IS NULL OR game_level >= 1),
    rank_level           INTEGER,
    rank_level_peak      INTEGER,
    matches_played       INTEGER CHECK (matches_played IS NULL OR matches_played >= 0),
    wins                 INTEGER CHECK (wins IS NULL OR wins >= 0),
    losses               INTEGER CHECK (losses IS NULL OR losses >= 0),
    winrate              NUMERIC(5,2) CHECK (winrate IS NULL OR (winrate >= 0 AND winrate <= 100)),
    avg_kills            NUMERIC(6,2) CHECK (avg_kills IS NULL OR avg_kills >= 0),
    avg_deaths           NUMERIC(6,2) CHECK (avg_deaths IS NULL OR avg_deaths >= 0),
    avg_assists          NUMERIC(6,2) CHECK (avg_assists IS NULL OR avg_assists >= 0),
    kda                  NUMERIC(6,2) CHECK (kda IS NULL OR kda >= 0),
    avg_damage           INTEGER CHECK (avg_damage IS NULL OR avg_damage >= 0),
    avg_gold             INTEGER CHECK (avg_gold IS NULL OR avg_gold >= 0),
    avg_tower_damage     INTEGER CHECK (avg_tower_damage IS NULL OR avg_tower_damage >= 0),
    gpm                  INTEGER CHECK (gpm IS NULL OR gpm >= 0),
    dpm                  INTEGER CHECK (dpm IS NULL OR dpm >= 0),
    mvp_count            INTEGER CHECK (mvp_count IS NULL OR mvp_count >= 0),
    current_season       INTEGER CHECK (current_season IS NULL OR current_season >= 1),
    preferred_roles      JSONB,
    playstyle_data       JSONB,
    achievements_summary JSONB,
    sky_created_at       TIMESTAMPTZ,
    last_synced_at       TIMESTAMPTZ,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Регистронезависимый индекс для быстрого поиска по никнейму SKY
CREATE INDEX IF NOT EXISTS idx_skyfacet_players_nickname_lower
    ON skyfacet_players (LOWER(nickname));

-- Триггер автообновления updated_at (использует уже существующую функцию touch_updated_at)
DROP TRIGGER IF EXISTS trg_skyfacet_players_updated_at ON skyfacet_players;
CREATE TRIGGER trg_skyfacet_players_updated_at
    BEFORE UPDATE ON skyfacet_players
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at();

-- 2. История матчей Sky Facet
CREATE TABLE IF NOT EXISTS skyfacet_matches (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_match_id VARCHAR(64) NOT NULL UNIQUE,
    match_number      INTEGER,
    season            INTEGER CHECK (season IS NULL OR season >= 1),
    mode              VARCHAR(32),
    status            VARCHAR(32),
    winner_team       VARCHAR(16),
    duration_sec      INTEGER CHECK (duration_sec IS NULL OR duration_sec >= 0),
    finished_at       TIMESTAMPTZ,
    invalid           BOOLEAN NOT NULL DEFAULT FALSE,
    dodged            BOOLEAN NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skyfacet_matches_finished_at_desc
    ON skyfacet_matches (finished_at DESC);

-- 3. Участники матчей Sky Facet (10 игроков в матче)
CREATE TABLE IF NOT EXISTS skyfacet_match_players (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id         INTEGER      NOT NULL REFERENCES skyfacet_matches(id) ON DELETE CASCADE,
    sky_user_id      VARCHAR(64)  NOT NULL,
    nickname         VARCHAR(100) NOT NULL,
    game_nickname    VARCHAR(100),
    avatar_color     VARCHAR(16),
    avatar_url       TEXT,
    team             VARCHAR(16),
    position         VARCHAR(16),
    sky_hero_id      INTEGER,
    hero_level       INTEGER CHECK (hero_level IS NULL OR hero_level >= 1),
    kills            INTEGER CHECK (kills IS NULL OR kills >= 0),
    deaths           INTEGER CHECK (deaths IS NULL OR deaths >= 0),
    assists          INTEGER CHECK (assists IS NULL OR assists >= 0),
    damage           INTEGER CHECK (damage IS NULL OR damage >= 0),
    taken_damage     INTEGER CHECK (taken_damage IS NULL OR taken_damage >= 0),
    tower_damage     INTEGER CHECK (tower_damage IS NULL OR tower_damage >= 0),
    gold             INTEGER CHECK (gold IS NULL OR gold >= 0),
    elo_before       INTEGER,
    elo_change       INTEGER,
    elo_after        INTEGER,
    performance      NUMERIC(6,2),
    rating           INTEGER,
    is_mvp           BOOLEAN NOT NULL DEFAULT FALSE,
    won              BOOLEAN,
    items            JSONB,

    CONSTRAINT uq_skyfacet_match_players_match_user UNIQUE (match_id, sky_user_id)
);

CREATE INDEX IF NOT EXISTS idx_skyfacet_match_players_sky_user_id
    ON skyfacet_match_players (sky_user_id);

-- 4. Регистрируем Sky Facet в существующем справочнике источников данных
INSERT INTO data_sources (name, status)
VALUES ('Sky Facet', 'active')
ON CONFLICT (name) DO NOTHING;

COMMIT;