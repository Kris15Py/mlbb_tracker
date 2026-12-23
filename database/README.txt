# MLBB Tracker — База данных PostgreSQL

Реляционная база данных `mlbb_tracker` для учебного веб-приложения статистики **Mobile Legends: Bang Bang**. Спроектирована для последующего подключения к backend на **Node.js + Express.js** через библиотеку **`pg`**.

> **Важно:** В файле `seed.sql` используются **демонстрационные** игровые ID, никнеймы, матчи и вымышленные показатели Win Rate, Pick Rate, Ban Rate и KDA. Они не являются реальными игровыми данными MLBB.

---

## 1. Структура файлов

```text
database/
├── schema.sql   # Создание БД mlbb_tracker, всех таблиц, триггеров, ограничений и индексов
├── seed.sql     # Заполнение демонстрационными данными
├── queries.sql  # 10 проверочных SQL-запросов
└── README.md    # Документация и инструкция по запуску
```

---

## 2. Таблицы и их назначение

| Таблица | Назначение |
|---|---|
| `users` | Пользователи веб-сайта (логин, email, bcrypt-хеш пароля, дата регистрации). |
| `players` | Профили игроков MLBB. Уникальность аккаунта гарантируется парой `(player_id, server_id)`. |
| `heroes` | Справочник героев MLBB (`Tank`, `Fighter`, `Assassin`, `Mage`, `Marksman`, `Support`). |
| `matches` | Метаданные сыгранных матчей (внешний ID, дата/время, длительность в секундах, режим, сезон). |
| `match_players` | Участники матчей: связывает `matches`, `players` и `heroes`, хранит убийства/смерти/ассисты, победу, статус MVP и команду (`Blue`/`Red`). |
| `player_hero_stats` | Агрегированная статистика конкретного игрока на конкретном герое (матчи, победы, Win Rate, средние K/D/A). |
| `hero_stat_snapshots` | Временные снимки общей меты героев (`win_rate`, `pick_rate`, `ban_rate`). Новые данные всегда добавляются новой строкой без перезаписи старых записей для построения графиков. |
| `hero_builds` | Сборки героев: предметы хранятся в `JSONB`-массиве (`items`), эмблемы — в `JSONB`-объекте (`emblems`). |
| `favorites` | Избранное пользователей сайта. Строго либо игрок (`player_id`), либо герой (`hero_id`). |
| `data_sources` | Справочник внешних источников данных и время их последней синхронизации. |
| `sync_logs` | Журнал запусков синхронизации (статус, количество обработанных записей, текст ошибки, время начала и окончания). |

---

## 3. Связи, триггеры и ограничения целостности

### Внешние ключи и каскадное удаление
- `match_players` → `matches(id)` (`ON DELETE CASCADE`), `players(id)` (`ON DELETE CASCADE`), `heroes(id)` (`ON DELETE RESTRICT`). Пара `(match_id, player_id)` уникальна.
- `player_hero_stats` → `players(id)` (`ON DELETE CASCADE`), `heroes(id)` (`ON DELETE CASCADE`). Пара `(player_id, hero_id)` уникальна.
- `hero_stat_snapshots` → `heroes(id)` (`ON DELETE CASCADE`). Уникальная точка `(hero_id, rank_tier, lane, captured_at)` сохраняет историю по времени.
- `hero_builds` → `heroes(id)` (`ON DELETE CASCADE`).
- `favorites` → `users(id)` (`ON DELETE CASCADE`), `players(id)` (`ON DELETE CASCADE`), `heroes(id)` (`ON DELETE CASCADE`).
  - Ограничение `chk_favorites_exactly_one_target` запрещает заполнять оба поля (`player_id` и `hero_id`) или оставлять оба `NULL`.
  - Частичные уникальные индексы (`uq_favorites_user_player`, `uq_favorites_user_hero`) не позволяют добавить одного и того же игрока/героя в избранное дважды.
- `sync_logs` → `data_sources(id)` (`ON DELETE CASCADE`).

### Автообновление `updated_at` и бизнес-правила
- Для таблиц `players`, `heroes` и `hero_builds` настроены `BEFORE UPDATE`-триггеры (`touch_updated_at()`), автоматически обновляющие поле `updated_at`.
- Счётчики матчей, убийств, смертей, ассистов и `records_processed` не могут быть отрицательными (`>= 0`).
- Показатели `win_rate`, `pick_rate` и `ban_rate` ограничены диапазоном `0..100` (`NUMERIC(5,2)`).
- В `seed.sql` таблица `player_hero_stats` вычисляется напрямую из `match_players`. При последующей реализации backend на Node.js рекомендуется пересчитывать/обновлять `player_hero_stats` через `INSERT ... ON CONFLICT (player_id, hero_id) DO UPDATE` в одной транзакции с добавлением новых матчей (а также валидировать на уровне сервиса, чтобы `won` в `match_players` совпадало у всех участников одной команды в матче).

---

## 4. Установка PostgreSQL

### Windows
1. Скачайте установщик с официального сайта: https://www.postgresql.org/download/windows/
2. Установите PostgreSQL (запомните пароль суперпользователя `postgres` и порт `5432`).
3. Добавьте каталог `C:\Program Files\PostgreSQL\<версия>\bin` в системную переменную `PATH`, чтобы команда `psql` работала из командной строки.

### macOS (через Homebrew)
```bash
brew install postgresql@16
brew services start postgresql@16
```

### Ubuntu / Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl enable --now postgresql
```

---

## 5. Создание базы данных и запуск SQL-файлов

Выполняйте команды из корневой папки проекта (где находится каталог `database/`).

### Вариант A: Через консоль `psql` (рекомендуется)

1. **Создайте БД `mlbb_tracker`, все таблицы, триггеры, ограничения и индексы:**
   ```bash
   psql -U postgres -f database/schema.sql
   ```
   *(На Linux при необходимости используйте `sudo -u postgres psql -f database/schema.sql`.)*

2. **Заполните базу демонстрационными данными:**
   ```bash
   psql -U postgres -d mlbb_tracker -f database/seed.sql
   ```

3. **Выполните проверочные SQL-запросы:**
   ```bash
   psql -U postgres -d mlbb_tracker -f database/queries.sql
   ```

### Вариант B: Через pgAdmin или DBeaver
Команда `\c mlbb_tracker` внутри `schema.sql` поддерживается только консольным клиентом `psql`. В GUI-клиентах:
1. Выполните `CREATE DATABASE mlbb_tracker WITH ENCODING = 'UTF8';`.
2. Переключите активное подключение на базу `mlbb_tracker` и откройте Query Tool.
3. Выполните `schema.sql`, исключив первые две строки (`CREATE DATABASE ...` и `\c mlbb_tracker`).
4. Последовательно выполните `seed.sql` и `queries.sql`.

---

## 6. Проверка работоспособности базы

Подключитесь к базе через `psql`:
```bash
psql -U postgres -d mlbb_tracker
```

1. **Проверьте наличие всех 11 таблиц:**
   ```sql
   \dt
   ```

2. **Проверьте количество загруженных демо-записей:**
   ```sql
   SELECT 'users' AS tbl, COUNT(*) FROM users
   UNION ALL SELECT 'players', COUNT(*) FROM players
   UNION ALL SELECT 'heroes', COUNT(*) FROM heroes
   UNION ALL SELECT 'matches', COUNT(*) FROM matches
   UNION ALL SELECT 'match_players', COUNT(*) FROM match_players
   UNION ALL SELECT 'player_hero_stats', COUNT(*) FROM player_hero_stats
   UNION ALL SELECT 'hero_stat_snapshots', COUNT(*) FROM hero_stat_snapshots
   UNION ALL SELECT 'hero_builds', COUNT(*) FROM hero_builds
   UNION ALL SELECT 'favorites', COUNT(*) FROM favorites
   UNION ALL SELECT 'data_sources', COUNT(*) FROM data_sources
   UNION ALL SELECT 'sync_logs', COUNT(*) FROM sync_logs;
   ```

3. **Проверьте работу ограничений `CHECK` и `UNIQUE` (эти запросы обязаны завершиться ошибкой):**
   ```sql
   -- Ошибка: отрицательное количество убийств
   INSERT INTO match_players (match_id, player_id, hero_id, kills, deaths, assists, won, mvp, team)
   VALUES (1, 1, 1, -1, 0, 0, TRUE, FALSE, 'Blue');

   -- Ошибка: Win Rate больше 100
   INSERT INTO hero_stat_snapshots (hero_id, rank_tier, lane, win_rate, pick_rate, ban_rate)
   VALUES (1, 'Mythic', 'All', 105.00, 10.00, 5.00);

   -- Ошибка: в favorites заполнены оба поля (player_id и hero_id)
   INSERT INTO favorites (user_id, player_id, hero_id) VALUES (1, 1, 1);
   ```

4. **Проверьте автообновление `updated_at`:**
   ```sql
   UPDATE players SET current_rank = 'Mythical Honor'
   WHERE player_id = '900000001' AND server_id = '9001'
   RETURNING nickname, current_rank, updated_at;
   ```

---

## 7. Генерация безопасных паролей через `bcrypt` (для Node.js)

Не храните пароли в открытом виде. Перед сохранением пользователя в `users` сгенерируйте хеш в Node.js:

```bash
npm install bcrypt
```

```javascript
const bcrypt = require('bcrypt');

async function hashPassword(plainPassword) {
  const saltRounds = 10;
  return bcrypt.hash(plainPassword, saltRounds);
}

hashPassword('YourStrongPassword123!').then((hash) => {
  console.log('Generated bcrypt hash:', hash);
});
```