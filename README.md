# MLBB Tracker

## 1. Описание проекта

**MLBB Tracker** — это веб-приложение для просмотра игровой статистики по **Mobile Legends: Bang Bang**. Оно решает задачу удобной аналитики в одном интерфейсе: позволяет искать игроков, изучать их профиль, историю матчей по режимам, общую мету и сборки героев, вести личный список избранного, а также отдельно отслеживать соревновательную статистику FACEIT через платформу **Sky Facet** (`skymlbb.ru`).

---

## 2. Архитектура и стек технологий

Приложение построено по клиент-серверной архитектуре (слоистый REST API Backend + статический модульный Frontend, раздаваемый Express).

- **Бэкенд:** Node.js + Express 5 (`express`, `pg`, `dotenv`, `cors`, `bcrypt`, `jsonwebtoken`, `nodemon`). ORM не используется — все SQL-запросы написаны вручную с параметризацией (`$1`, `$2`), настроены JWT-авторизация, централизованная обработка ошибок и Rate Limiting.
- **Фронтенд:** HTML5 + CSS3 + модульный Vanilla JavaScript (ES Modules) + Fetch API + Chart.js (через CDN). Все обращения к данным выполняются строго через REST API бэкенда.
- **База данных:** PostgreSQL (`mlbb_tracker`) — 11 основных таблиц (внутриигровая статистика, герои, пользователи, избранное, логи) + 3 изолированные таблицы для кеша Sky Facet (`skyfacet_*`).
- **Внешние источники данных:**
  - `https://skymlbb.ru/api/...` — публичные данные FACEIT (профиль, ELO, стиль игры, история матчей) с кешированием в PostgreSQL (TTL 10 минут) и резервной отдачей кеша при недоступности источника;
  - `https://mlbbdex.com/api/v1/...` — открытый каталог героев, актуальные Win/Pick/Ban Rate, сборки и иконки (синхронизируется скриптом `scripts/sync-mlbbdex.js`).

---

## 3. Схема базы данных (основные сущности)

В базе данных `mlbb_tracker` 14 таблиц. Внутриигровая статистика и данные Sky Facet хранятся **раздельно** и не смешиваются.

**Таблица `users`** (пользователи веб-сайта):
- `id` — уникальный идентификатор (`PRIMARY KEY`);
- `username` — имя пользователя (`UNIQUE`);
- `email` — электронная почта (`UNIQUE`);
- `password_hash` — bcrypt-хеш пароля;
- `created_at` — дата регистрации.

**Таблица `players`** (внутриигровые профили MLBB):
- `id` — уникальный идентификатор;
- `player_id`, `server_id` — игровой ID и Server ID (уникальная пара);
- `nickname`, `avatar_url`, `level`, `current_rank`, `highest_rank`, `updated_at`.

**Таблица `heroes`** (справочник героев):
- `id`, `external_id` (`UNIQUE`), `name` (`UNIQUE`), `role` (`Tank`, `Fighter`, `Assassin`, `Mage`, `Marksman`, `Support`), `image_url`, `updated_at`.

**Таблица `matches` и `match_players`** (внутриигровые матчи и участники):
- `matches`: `id`, `external_id`, `played_at`, `duration_seconds`, `mode` (`Ranked`, `Classic`, `Brawl`, `MRO`), `season`;
- `match_players`: `id`, `match_id` (FK → `matches`), `player_id` (FK → `players`), `hero_id` (FK → `heroes`), `kills`, `deaths`, `assists`, `won` (`boolean`), `mvp` (`boolean`), `team` (`Blue`/`Red`).

**Таблица `player_hero_stats`** (статистика игрока на конкретном герое):
- `id`, `player_id`, `hero_id`, `matches`, `wins`, `win_rate`, `avg_kills`, `avg_deaths`, `avg_assists`.

**Таблица `hero_stat_snapshots` и `hero_builds`** (мета-снимки и сборки героев):
- `hero_stat_snapshots`: `id`, `hero_id`, `rank_tier`, `lane`, `win_rate`, `pick_rate`, `ban_rate`, `captured_at` (история сохраняется без перезаписи для графиков);
- `hero_builds`: `id`, `hero_id`, `lane`, `items` (`JSONB`), `emblems` (`JSONB`), `battle_spell`, `source`, `updated_at`.

**Таблица `favorites`** (избранное пользователей):
- `id`, `user_id` (FK → `users`), `player_id` (FK → `players`, nullable), `hero_id` (FK → `heroes`, nullable), `created_at` (ограничение `CHECK`: заполнено ровно одно из полей `player_id` или `hero_id`).

**Изолированные таблицы Sky Facet (`skyfacet_players`, `skyfacet_matches`, `skyfacet_match_players`):**
- Хранят профиль SKY (`sky_user_id`, `nickname`, `elo`, `skill_level`, `matches_played`, `wins`, `losses`, `winrate`, `kda`, `playstyle_data` `JSONB`, `last_synced_at`), историю FACEIT-матчей и статистику всех 10 участников каждого матча.

**Служебные таблицы (`data_sources`, `sync_logs`):**
- Отслеживают состояние источников данных и историю синхронизаций.

---

## 4. API Endpoints (Точки доступа)

### Сервер и здоровье
| Метод | Адрес (URL) | Что делает? |
|---|---|---|
| GET | `/api/health` | Проверяет доступность сервера и подключение к PostgreSQL |

### Игроки (внутриигровая статистика MLBB)
| Метод | Адрес (URL) | Что делает? |
|---|---|---|
| GET | `/api/players/search?q=` | Ищет игроков в БД по никнейму |
| GET | `/api/players/:playerId/:serverId` | Возвращает профиль игрока, матчи, победы, поражения, Win Rate и KDA |
| GET | `/api/players/:playerId/:serverId/matches` | Возвращает историю матчей (поддерживает фильтр `?mode=Ranked\|Classic\|Brawl\|MRO`) |
| GET | `/api/players/:playerId/:serverId/heroes` | Возвращает статистику игрока по героям |

### Матчи и Герои
| Метод | Адрес (URL) | Что делает? |
|---|---|---|
| GET | `/api/matches/:id` | Возвращает подробную информацию о матче и всех участниках |
| GET | `/api/heroes` | Возвращает список всех героев (фильтр `?role=`) |
| GET | `/api/heroes/top` | Возвращает топ героев по Win/Pick/Ban Rate (фильтры `?role=`, `?lane=`, `?rankTier=`) |
| GET | `/api/heroes/:id` | Возвращает информацию о конкретном герое |
| GET | `/api/heroes/:id/stats` | Возвращает актуальные метрики и историю снимков героя для графика |
| GET | `/api/heroes/:id/builds` | Возвращает сборки героя (предметы, эмблемы, боевое заклинание) |

### Sky Facet (FACEIT)
| Метод | Адрес (URL) | Что делает? |
|---|---|---|
| GET | `/api/skyfacet/status` | Показывает статус источника Sky Facet и последние логи синхронизации |
| GET | `/api/skyfacet/players/:nickname/stats` | Возвращает профиль и сезонную статистику игрока из Sky Facet (с кешем в БД) |
| GET | `/api/skyfacet/players/:nickname/matches` | Возвращает историю FACEIT-матчей с пагинацией (`?page=&perPage=`) |
| GET | `/api/skyfacet/matches/:matchId` | Возвращает детали FACEIT-матча и всех 10 участников |

### Авторизация и Избранное (JWT)
| Метод | Адрес (URL) | Что делает? |
|---|---|---|
| POST | `/api/auth/register` | Регистрирует нового пользователя (хеш `bcrypt`) и выдаёт JWT |
| POST | `/api/auth/login` | Авторизует пользователя по email и паролю, выдаёт JWT |
| GET | `/api/auth/me` | Возвращает данные текущего авторизованного пользователя по JWT |
| GET | `/api/favorites` | Возвращает избранных игроков и героев текущего пользователя |
| POST | `/api/favorites` | Добавляет игрока или героя в избранное текущего пользователя |
| DELETE | `/api/favorites/:id` | Удаляет запись из избранного (только свою; чужая → `403 Forbidden`) |

---

## 5. Инструкция по запуску

Перед запуском убедитесь, что на компьютере установлены **Node.js** (рекомендуется v18+) и **PostgreSQL** (порт по умолчанию `5432`).

1. **Установить зависимости проекта.** Откройте терминал, перейдите в корневую папку проекта `mlbb-tracker` и выполните:
   ```bash
   npm install
   ```

2. **Настроить переменные окружения.** Создайте файл `.env` на основе `.env.example` (в Windows `copy .env.example .env`, на macOS/Linux `cp .env.example .env`) и укажите свой пароль от PostgreSQL и секретный ключ для JWT:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=mlbb_tracker
   DB_USER=postgres
   DB_PASSWORD=ваш_пароль_от_postgres
   JWT_SECRET=любая_длинная_случайная_строка
   SKYFACET_BASE_URL=https://skymlbb.ru
   ```

3. **Инициализировать базу данных PostgreSQL.** Выполните по очереди создание схемы, загрузку тестовых данных и миграцию для Sky Facet:
   ```bash
   psql -U postgres -f database/schema.sql
   psql -U postgres -d mlbb_tracker -f database/seed.sql
   psql -U postgres -d mlbb_tracker -f database/skyfacet_migration.sql
   ```
   *(На Windows, если `psql` не добавлен в `PATH`, откройте **SQL Shell (psql)** из меню «Пуск», войдите под `postgres` и выполните `\encoding UTF8`, затем `\i путь/к/проекту/database/schema.sql`, `seed.sql` и `skyfacet_migration.sql`.)*

4. **(Опционально) Загрузить актуальный каталог 130+ героев, рейтинги и сборки с MLBBDex API:**
   ```bash
   node scripts/sync-mlbbdex.js
   ```
   *(Проект работает и без этого шага на демонстрационных данных из `seed.sql`, но этот скрипт загрузит актуальную мету и иконки.)*

5. **Запустить сервер (Backend + Frontend работают на одном порту `3000`):**
   ```bash
   npm run dev
   ```
   *(Для обычного запуска без `nodemon` используйте `npm start`. В терминале должно появиться сообщение `PostgreSQL подключён успешно` и `Сервер запущен: http://localhost:3000`.)*

6. **Открыть приложение.** Перейдите в браузере по адресу:
   **`http://localhost:3000/`**

7. **(Дополнительно) Запустить автотесты API.** При работающем сервере в новом окне терминала можно выполнить:
   ```bash
   node tests/backend.test.js
   ```

---

## 6. Контрольный пример работы

1. **Просмотр внутриигровой статистики игрока:**
   На главной странице `http://localhost:3000/` пользователь вводит во вкладке «По Player ID и Server ID» значения **`900000001`** и **`9001`** (или выбирает быстрый пример `Demo_ShadowBlade`) и нажимает **«Найти»**. Открывается страница `player.html`, где отображаются ранг, 11 матчей, 7 побед, 4 поражения, Win Rate `63.64%`, KDA `4.15`, графики Chart.js, статистика по героям и история матчей с переключением режимов (`Ranked`, `Classic`, `Brawl`, `MRO`). При нажатии **«Подробнее»** у любого матча открывается окно со всеми участниками и MVP.
2. **Просмотр FACEIT-статистики (Sky Facet):**
   Вверху страницы `player.html` (или на главной) пользователь переключается на вкладку **«Sky Facet (FACEIT)»**, вводит никнейм **`Kris15Py`** и нажимает **«Найти в Sky Facet»**. Приложение загружает реальный профиль, ELO, радар стиля игры, историю FACEIT-матчей и при нажатии **«Подробнее»** показывает составы из 10 игроков с уроном, золотом и изменением ELO.
3. **Изучение героя, регистрация и добавление в избранное:**
   Пользователь переходит в раздел **«Герои»** (`heroes.html`), фильтрует по роли `Assassin`, открывает **Hayabusa**, изучает график изменения Win/Pick/Ban Rate и сборку (орбиту эмблемы с 3 талантами, предметы и заклинание). Затем на странице **«Регистрация / Вход»** (`auth.html`) создаёт аккаунт, возвращается на страницу героя, нажимает **«Добавить в избранное»** и открывает раздел **«Избранное»** (`favorites.html`), где видит сохранённого героя и может удалить его.