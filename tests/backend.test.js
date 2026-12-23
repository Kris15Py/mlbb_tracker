const assert = require('node:assert/strict');

const BASE_URL = 'http://localhost:3000';
const results = [];

async function apiRequest(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const text = await response.text();
  let json = null;

  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }

  return { status: response.status, headers: response.headers, json };
}

async function runTest(name, expected, fn) {
  try {
    const actual = await fn();
    results.push({ name, expected, actual, status: 'PASS' });
  } catch (error) {
    results.push({
      name,
      expected,
      actual: error.message,
      status: 'FAIL',
    });
  }
}

async function main() {
  console.log('Запуск полного тестирования Backend MLBB Tracker...\n');

  // ==========================================================================
  // Блок 15.2: Внутриигровая статистика MLBB
  // ==========================================================================
  await runTest(
    'Подключение к PostgreSQL (/api/health)',
    '200 OK, status=ok',
    async () => {
      const res = await apiRequest('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.equal(res.json.data.status, 'ok');
      assert.ok(res.json.data.dbTime);
      return `200 OK, status=${res.json.data.status}`;
    }
  );

  await runTest(
    'Профиль игрока + Win Rate и KDA (900000001/9001)',
    '200 OK, 11 матчей, WR=63.64, KDA=4.15',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001');
      assert.equal(res.status, 200);
      const d = res.json.data;
      assert.equal(d.matches, 11);
      assert.equal(d.wins, 7);
      assert.equal(d.losses, 4);
      assert.equal(d.wins + d.losses, d.matches);
      assert.equal(d.winRate, 63.64);
      assert.equal(d.kda, 4.15);
      return `200 OK, matches=${d.matches}, WR=${d.winRate}, KDA=${d.kda}`;
    }
  );

  await runTest(
    'Поиск игрока по нику (?q=Shadow)',
    '200 OK, найден Demo_ShadowBlade',
    async () => {
      const res = await apiRequest('/api/players/search?q=Shadow');
      assert.equal(res.status, 200);
      assert.ok(res.json.data.some((p) => p.nickname === 'Demo_ShadowBlade'));
      return `200 OK, найдено=${res.json.data.length}`;
    }
  );

  await runTest(
    'История матчей без дубликатов',
    '200 OK, 11 уникальных матчей',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/matches');
      assert.equal(res.status, 200);
      const matches = res.json.data.matches;
      assert.equal(matches.length, 11);
      const uniqueIds = new Set(matches.map((m) => m.matchId));
      assert.equal(uniqueIds.size, 11);
      return `200 OK, всего=${matches.length}, уникальных=${uniqueIds.size}`;
    }
  );

  await runTest(
    'Фильтрация Ranked',
    '200 OK, 10 матчей режима Ranked',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/matches?mode=Ranked');
      assert.equal(res.status, 200);
      const matches = res.json.data.matches;
      assert.equal(matches.length, 10);
      assert.ok(matches.every((m) => m.mode === 'Ranked'));
      return `200 OK, матчей=${matches.length}`;
    }
  );

  await runTest(
    'Фильтрация Classic',
    '200 OK, 1 матч режима Classic',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/matches?mode=Classic');
      assert.equal(res.status, 200);
      const matches = res.json.data.matches;
      assert.equal(matches.length, 1);
      assert.equal(matches[0].mode, 'Classic');
      return `200 OK, матчей=${matches.length}`;
    }
  );

  await runTest(
    'Фильтрация Brawl (пустая история)',
    '200 OK, пустой массив []',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/matches?mode=Brawl');
      assert.equal(res.status, 200);
      assert.equal(res.json.data.matches.length, 0);
      return `200 OK, матчей=0`;
    }
  );

  await runTest(
    'Фильтрация MRO (пустая история)',
    '200 OK, пустой массив []',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/matches?mode=MRO');
      assert.equal(res.status, 200);
      assert.equal(res.json.data.matches.length, 0);
      return `200 OK, матчей=0`;
    }
  );

  await runTest(
    'Статистика игрока по героям (без деления на 0)',
    '200 OK, 6 героев, wins+losses=matches',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001/heroes');
      assert.equal(res.status, 200);
      const heroes = res.json.data.heroes;
      assert.equal(heroes.length, 6);
      assert.ok(heroes.every((h) => h.wins + h.losses === h.matches && Number.isFinite(h.winRate)));
      return `200 OK, героев=${heroes.length}`;
    }
  );

  await runTest(
    'Подробности матча (/api/matches/1)',
    '200 OK, 3 участника с героями и MVP',
    async () => {
      const res = await apiRequest('/api/matches/1');
      assert.equal(res.status, 200);
      assert.equal(res.json.data.participants.length, 3);
      return `200 OK, участников=${res.json.data.participants.length}`;
    }
  );

  await runTest(
    'Каталог героев и фильтр по роли',
    '200 OK: 24 всего, 4 Assassin',
    async () => {
      const all = await apiRequest('/api/heroes');
      const ass = await apiRequest('/api/heroes?role=Assassin');
      assert.equal(all.status, 200);
      assert.equal(ass.status, 200);
      assert.equal(all.json.data.length, 24);
      assert.equal(ass.json.data.length, 4);
      assert.ok(ass.json.data.every((h) => h.role === 'Assassin'));
      return `200 OK, всего=${all.json.data.length}, Assassin=${ass.json.data.length}`;
    }
  );

  await runTest(
    'Топ героев, снимки статистики и сборки',
    '200 OK: топ-10, 3 снимка истории, сборки JSONB',
    async () => {
      const top = await apiRequest('/api/heroes/top');
      const stats = await apiRequest('/api/heroes/11/stats?lane=Jungle&rankTier=Mythic');
      const builds = await apiRequest('/api/heroes/11/builds');
      assert.equal(top.status, 200);
      assert.equal(top.json.data.length, 10);
      assert.equal(stats.status, 200);
      assert.equal(stats.json.data.history.length, 3);
      assert.equal(builds.status, 200);
      assert.ok(Array.isArray(builds.json.data.builds[0].items));
      return `200 OK: top=${top.json.data.length}, snapshots=${stats.json.data.history.length}, builds=${builds.json.data.builds.length}`;
    }
  );

  // ==========================================================================
  // Блок 15.3: Sky Facet (FACEIT) и изоляция источников
  // ==========================================================================
  await runTest(
    'Статистика игрока Sky Facet (Kris15Py)',
    '200 OK, профиль с ELO и KDA',
    async () => {
      const res = await apiRequest('/api/skyfacet/players/Kris15Py/stats');
      assert.equal(res.status, 200);
      const p = res.json.data.profile;
      assert.equal(p.nickname, 'Kris15Py');
      assert.equal(typeof p.elo, 'number');
      assert.equal(typeof p.kda, 'number');
      return `200 OK, ELO=${p.elo}, KDA=${p.kda}, fromCache=${res.json.data.meta.fromCache}`;
    }
  );

  let firstSkyMatchId = null;

  await runTest(
    'Список FACEIT-матчей и пагинация (perPage=5)',
    '200 OK, 5 матчей в ответе',
    async () => {
      const res = await apiRequest('/api/skyfacet/players/Kris15Py/matches?page=1&perPage=5');
      assert.equal(res.status, 200);
      assert.equal(res.json.data.matches.length, 5);
      assert.equal(res.json.data.pagination.perPage, 5);
      firstSkyMatchId = res.json.data.matches[0].externalMatchId;
      return `200 OK, матчей=${res.json.data.matches.length}, total=${res.json.data.pagination.total}`;
    }
  );

  await runTest(
    'Подробности FACEIT-матча (10 участников)',
    '200 OK, 10 участников',
    async () => {
      assert.ok(firstSkyMatchId, 'Не получен ID матча из предыдущего шага');
      const res = await apiRequest(`/api/skyfacet/matches/${firstSkyMatchId}`);
      assert.equal(res.status, 200);
      assert.equal(res.json.data.participants.length, 10);
      return `200 OK, участников=${res.json.data.participants.length}`;
    }
  );

  await runTest(
    'Отсутствие смешивания FACEIT и внутриигровой статистики',
    'Внутриигровой профиль всё ещё имеет ровно 11 матчей',
    async () => {
      const res = await apiRequest('/api/players/900000001/9001');
      assert.equal(res.status, 200);
      assert.equal(res.json.data.matches, 11);
      return `200 OK, in-game matches=${res.json.data.matches}`;
    }
  );

  // ==========================================================================
  // Блок 15.4: Авторизация, избранное и безопасность
  // ==========================================================================
  const uniqueSuffix = Date.now().toString().slice(-6);
  const testUsername = `autotest_${uniqueSuffix}`;
  const testEmail = `autotest_${uniqueSuffix}@example.com`;
  const testPassword = 'TestPassword123';
  let authToken = null;
  let createdFavoriteId = null;

  await runTest(
    'Регистрация нового пользователя',
    '201 Created, токен выдан, password_hash скрыт',
    async () => {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: testUsername,
          email: testEmail,
          password: testPassword,
        }),
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.data.user.password_hash, undefined);
      assert.ok(res.json.data.token);
      return `201 Created, id=${res.json.data.user.id}`;
    }
  );

  await runTest(
    'Вход с правильным паролем',
    '200 OK, получен JWT',
    async () => {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword }),
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.data.token);
      authToken = res.json.data.token;
      return `200 OK, token получен`;
    }
  );

  await runTest(
    'Вход с неправильным паролем',
    '401 Unauthorized',
    async () => {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: 'WrongPassword!' }),
      });
      assert.equal(res.status, 401);
      return `${res.status} ${res.json.message}`;
    }
  );

  await runTest(
    'Доступ к /api/auth/me без токена и с неверным JWT',
    '401 Unauthorized в обоих случаях',
    async () => {
      const noToken = await apiRequest('/api/auth/me');
      const badToken = await apiRequest('/api/auth/me', {
        headers: { Authorization: 'Bearer fake.invalid.token' },
      });
      assert.equal(noToken.status, 401);
      assert.equal(badToken.status, 401);
      return `noToken=${noToken.status}, badToken=${badToken.status}`;
    }
  );

  await runTest(
    'Получение профиля авторизованного пользователя (/api/auth/me)',
    '200 OK, username совпадает',
    async () => {
      const res = await apiRequest('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.data.username, testUsername);
      return `200 OK, user=${res.json.data.username}`;
    }
  );

  await runTest(
    'Добавление в избранное и просмотр списка',
    '201 Created, запись появляется в GET /api/favorites',
    async () => {
      const addRes = await apiRequest('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ heroId: 11 }),
      });
      assert.equal(addRes.status, 201);
      createdFavoriteId = addRes.json.data.id;

      const listRes = await apiRequest('/api/favorites', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      assert.equal(listRes.status, 200);
      assert.ok(listRes.json.data.some((f) => f.id === createdFavoriteId));
      return `201 Created, favoriteId=${createdFavoriteId}`;
    }
  );

  await runTest(
    'Попытка удалить чужую запись избранного (id=1)',
    '403 Forbidden',
    async () => {
      const res = await apiRequest('/api/favorites/1', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      assert.equal(res.status, 403);
      return `403 ${res.json.message}`;
    }
  );

  await runTest(
    'Удаление своей записи избранного',
    '200 OK',
    async () => {
      const res = await apiRequest(`/api/favorites/${createdFavoriteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.data.deletedId, createdFavoriteId);
      return `200 OK, deletedId=${res.json.data.deletedId}`;
    }
  );

  await runTest(
    'Защита от SQL-инъекции и некорректных параметров',
    'Поиск возвращает [], невалидный ID -> 400, неизвестный роут -> 404',
    async () => {
      const sqli = await apiRequest(`/api/players/search?q=${encodeURIComponent("' OR '1'='1")}`);
      const badId = await apiRequest('/api/matches/abc');
      const notFound = await apiRequest('/api/nonexistent-endpoint');
      assert.equal(sqli.status, 200);
      assert.equal(sqli.json.data.length, 0);
      assert.equal(badId.status, 400);
      assert.equal(notFound.status, 404);
      return `sqli=200([]), badId=${badId.status}, notFound=${notFound.status}`;
    }
  );

  await runTest(
    'Защита от слишком частых запросов (Rate Limit на /api/auth)',
    '429 Too Many Requests после превышения 20 запросов/мин',
    async () => {
      let hit429 = false;
      for (let i = 0; i < 22; i += 1) {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: testEmail, password: 'wrong' }),
        });
        if (res.status === 429) {
          hit429 = true;
          break;
        }
      }
      assert.equal(hit429, true);
      return '429 Too Many Requests сработал корректно';
    }
  );

  // Печать таблицы результатов
  console.log('| Проверка | Ожидаемый результат | Фактический результат | Статус |');
  console.log('|---|---|---|---|');
  for (const r of results) {
    console.log(`| ${r.name} | ${r.expected} | ${r.actual} | ${r.status} |`);
  }

  const passed = results.filter((r) => r.status === 'PASS').length;
  console.log(`\nИтого: ${passed} / ${results.length} проверок пройдено.`);

  if (passed !== results.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Критическая ошибка автотеста:', err);
  process.exit(1);
});