-- ============================================================================
-- MLBB Tracker — Database Schema (PostgreSQL)
--
-- Примечание по запуску:
-- Команда \c mlbb_tracker специфична для консольного клиента psql.
--   * В psql выполните: psql -U postgres -f database/schema.sql
--   * В GUI-клиентах (pgAdmin, DBeaver) сначала выполните только CREATE DATABASE,
--     переключите подключение на базу mlbb_tracker, а затем выполните скрипт
--     начиная с блока создания таблиц (ниже строки \c mlbb_tracker).
-- ============================================================================

CREATE DATABASE mlbb_tracker
    WITH ENCODING = 'UTF8';

\c mlbb_tracker

-- ============================================================================
-- 1. Пользователи веб-приложения
-- ============================================================================
CREATE TABLE users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_users_username_len CHECK (LENGTH(TRIM(username)) >= 3),
    CONSTRAINT chk_users_email_format CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    CONSTRAINT chk_users_password_hash_nonempty CHECK (LENGTH(TRIM(password_hash)) > 0)
);

-- ============================================================================
-- 2. Игровые аккаунты MLBB
-- ============================================================================
CREATE TABLE players (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    player_id    VARCHAR(32) NOT NULL,
    server_id    VARCHAR(16) NOT NULL,
    nickname     VARCHAR(64) NOT NULL,
    avatar_url   TEXT,
    level        INTEGER     NOT NULL DEFAULT 1,
    current_rank VARCHAR(64) NOT NULL DEFAULT 'Warrior',
    highest_rank VARCHAR(64) NOT NULL DEFAULT 'Warrior',
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_players_player_server UNIQUE (player_id, server_id),
    CONSTRAINT chk_players_player_id_nonempty CHECK (LENGTH(TRIM(player_id)) > 0),
    CONSTRAINT chk_players_server_id_nonempty CHECK (LENGTH(TRIM(server_id)) > 0),
    CONSTRAINT chk_players_nickname_nonempty CHECK (LENGTH(TRIM(nickname)) > 0),
    CONSTRAINT chk_players_level_positive CHECK (level >= 1)
);

-- ============================================================================
-- 3. Справочник героев
-- ============================================================================
CREATE TABLE heroes (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_id VARCHAR(64)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL UNIQUE,
    role        VARCHAR(20)  NOT NULL,
    image_url   TEXT,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_heroes_role_valid CHECK (
        role IN ('Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support')
    )
);

-- ============================================================================
-- 4. Матчи
-- ============================================================================
CREATE TABLE matches (
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_id      VARCHAR(100) NOT NULL UNIQUE,
    played_at        TIMESTAMPTZ  NOT NULL,
    duration_seconds INTEGER      NOT NULL,
    mode             VARCHAR(50)  NOT NULL,
    season           INTEGER      NOT NULL,

    CONSTRAINT chk_matches_duration_positive CHECK (duration_seconds > 0),
    CONSTRAINT chk_matches_season_positive CHECK (season >= 1)
);

-- ============================================================================
-- 5. Участники матчей (связь matches <-> players <-> heroes)
-- ============================================================================
CREATE TABLE match_players (
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id  INTEGER     NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    player_id INTEGER     NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    hero_id   INTEGER     NOT NULL REFERENCES heroes(id)  ON DELETE RESTRICT,
    kills     INTEGER     NOT NULL DEFAULT 0,
    deaths    INTEGER     NOT NULL DEFAULT 0,
    assists   INTEGER     NOT NULL DEFAULT 0,
    won       BOOLEAN     NOT NULL,
    mvp       BOOLEAN     NOT NULL DEFAULT FALSE,
    team      VARCHAR(16) NOT NULL,

    CONSTRAINT uq_match_players_match_player UNIQUE (match_id, player_id),
    CONSTRAINT chk_match_players_kills_nonneg CHECK (kills >= 0),
    CONSTRAINT chk_match_players_deaths_nonneg CHECK (deaths >= 0),
    CONSTRAINT chk_match_players_assists_nonneg CHECK (assists >= 0),
    CONSTRAINT chk_match_players_team_valid CHECK (team IN ('Blue', 'Red'))
);

-- ============================================================================
-- 6. Агрегированная статистика конкретного игрока на конкретном герое
-- ============================================================================
CREATE TABLE player_hero_stats (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    player_id   INTEGER      NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    hero_id     INTEGER      NOT NULL REFERENCES heroes(id)  ON DELETE CASCADE,
    matches     INTEGER      NOT NULL DEFAULT 0,
    wins        INTEGER      NOT NULL DEFAULT 0,
    win_rate    NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    avg_kills   NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    avg_deaths  NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    avg_assists NUMERIC(6,2) NOT NULL DEFAULT 0.00,

    CONSTRAINT uq_player_hero_stats_player_hero UNIQUE (player_id, hero_id),
    CONSTRAINT chk_phs_matches_nonneg CHECK (matches >= 0),
    CONSTRAINT chk_phs_wins_range CHECK (wins >= 0 AND wins <= matches),
    CONSTRAINT chk_phs_win_rate_range CHECK (win_rate >= 0 AND win_rate <= 100),
    CONSTRAINT chk_phs_avg_kills_nonneg CHECK (avg_kills >= 0),
    CONSTRAINT chk_phs_avg_deaths_nonneg CHECK (avg_deaths >= 0),
    CONSTRAINT chk_phs_avg_assists_nonneg CHECK (avg_assists >= 0)
);

-- ============================================================================
-- 7. История общей статистики героев (снимки во времени, без перезаписи)
-- ============================================================================
CREATE TABLE hero_stat_snapshots (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hero_id     INTEGER      NOT NULL REFERENCES heroes(id) ON DELETE CASCADE,
    rank_tier   VARCHAR(32)  NOT NULL,
    lane        VARCHAR(32)  NOT NULL,
    win_rate    NUMERIC(5,2) NOT NULL,
    pick_rate   NUMERIC(5,2) NOT NULL,
    ban_rate    NUMERIC(5,2) NOT NULL,
    captured_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_hero_stat_snapshots_point UNIQUE (hero_id, rank_tier, lane, captured_at),
    CONSTRAINT chk_hss_win_rate_range CHECK (win_rate >= 0 AND win_rate <= 100),
    CONSTRAINT chk_hss_pick_rate_range CHECK (pick_rate >= 0 AND pick_rate <= 100),
    CONSTRAINT chk_hss_ban_rate_range CHECK (ban_rate >= 0 AND ban_rate <= 100)
);

-- ============================================================================
-- 8. Сборки героев
-- ============================================================================
CREATE TABLE hero_builds (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hero_id      INTEGER      NOT NULL REFERENCES heroes(id) ON DELETE CASCADE,
    lane         VARCHAR(32)  NOT NULL,
    items        JSONB        NOT NULL,
    emblems      JSONB        NOT NULL,
    battle_spell VARCHAR(50)  NOT NULL,
    source       VARCHAR(100) NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_hero_builds_items_array CHECK (jsonb_typeof(items) = 'array'),
    CONSTRAINT chk_hero_builds_emblems_object CHECK (jsonb_typeof(emblems) = 'object')
);

-- ============================================================================
-- 9. Избранное пользователей (строго либо player_id, либо hero_id)
-- ============================================================================
CREATE TABLE favorites (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    player_id  INTEGER              REFERENCES players(id) ON DELETE CASCADE,
    hero_id    INTEGER              REFERENCES heroes(id)  ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_favorites_exactly_one_target CHECK (
        (player_id IS NOT NULL AND hero_id IS NULL)
        OR
        (player_id IS NULL AND hero_id IS NOT NULL)
    )
);

-- ============================================================================
-- 10. Внешние источники данных
-- ============================================================================
CREATE TABLE data_sources (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(100) NOT NULL UNIQUE,
    status       VARCHAR(32)  NOT NULL DEFAULT 'active',
    last_sync_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_data_sources_status_valid CHECK (
        status IN ('active', 'paused', 'error', 'disabled')
    )
);

-- ============================================================================
-- 11. Логи синхронизаций
-- ============================================================================
CREATE TABLE sync_logs (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_id         INTEGER     NOT NULL REFERENCES data_sources(id) ON DELETE CASCADE,
    status            VARCHAR(32) NOT NULL,
    records_processed INTEGER     NOT NULL DEFAULT 0,
    error_message     TEXT,
    started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at       TIMESTAMPTZ,

    CONSTRAINT chk_sync_logs_status_valid CHECK (
        status IN ('running', 'success', 'partial', 'failed')
    ),
    CONSTRAINT chk_sync_logs_records_nonneg CHECK (records_processed >= 0),
    CONSTRAINT chk_sync_logs_finished_after_start CHECK (
        finished_at IS NULL OR finished_at >= started_at
    )
);

-- ============================================================================
-- Триггеры автоматического обновления updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_players_updated_at
    BEFORE UPDATE ON players
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_heroes_updated_at
    BEFORE UPDATE ON heroes
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_hero_builds_updated_at
    BEFORE UPDATE ON hero_builds
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at();

-- ============================================================================
-- Индексы для ускорения частых запросов
-- ============================================================================

-- Быстрый поиск игроков по никнейму (поиск по player_id + server_id покрыт UNIQUE-индексом)
CREATE INDEX idx_players_nickname ON players (nickname);

-- Фильтрация героев по роли
CREATE INDEX idx_heroes_role ON heroes (role);

-- Сортировка матчей по дате и фильтрация по режиму/сезону
CREATE INDEX idx_matches_played_at_desc ON matches (played_at DESC);
CREATE INDEX idx_matches_mode_season ON matches (mode, season);

-- Быстрая выборка истории матчей игрока и статистики по героям в match_players
CREATE INDEX idx_match_players_player_id ON match_players (player_id);
CREATE INDEX idx_match_players_hero_id ON match_players (hero_id);

-- Быстрая сортировка топ-героев игрока
CREATE INDEX idx_player_hero_stats_player_matches ON player_hero_stats (player_id, matches DESC, win_rate DESC);

-- Временные ряды и выборка последнего снимка статистики героев
CREATE INDEX idx_hero_stat_snapshots_hero_time ON hero_stat_snapshots (hero_id, captured_at DESC);
CREATE INDEX idx_hero_stat_snapshots_tier_lane_time ON hero_stat_snapshots (rank_tier, lane, captured_at DESC);

-- Быстрая выборка сборок по герою и линии
CREATE INDEX idx_hero_builds_hero_lane ON hero_builds (hero_id, lane);

-- Избранное пользователя + защита от дубликатов одной и той же сущности в избранном
CREATE INDEX idx_favorites_user_id ON favorites (user_id);
CREATE UNIQUE INDEX uq_favorites_user_player ON favorites (user_id, player_id) WHERE player_id IS NOT NULL;
CREATE UNIQUE INDEX uq_favorites_user_hero ON favorites (user_id, hero_id) WHERE hero_id IS NOT NULL;

-- История синхронизаций по источнику и по статусу (например, для отладки ошибок)
CREATE INDEX idx_sync_logs_source_started_desc ON sync_logs (source_id, started_at DESC);
CREATE INDEX idx_sync_logs_status_started_desc ON sync_logs (status, started_at DESC);