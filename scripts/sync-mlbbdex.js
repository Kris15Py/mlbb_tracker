require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { pool, query } = require('../server/config/db');

const MLBBDEX_BASE = 'https://mlbbdex.com/api/v1';
const VALID_ROLES = new Set(['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support']);

// Официальные числовые ID героев (1..132) для портретов с skymlbb.ru/heroes/{id}.png
const HERO_IDS_BY_NAME = {
  miya: 1, balmond: 2, saber: 3, alice: 4, nana: 5, tigreal: 6, alucard: 7, karina: 8,
  akai: 9, franco: 10, bane: 11, bruno: 12, clint: 13, rafaela: 14, eudora: 15, zilong: 16,
  fanny: 17, layla: 18, minotaur: 19, lolita: 20, hayabusa: 21, freya: 22, gord: 23, natalia: 24,
  kagura: 25, chou: 26, sun: 27, alpha: 28, ruby: 29, yisunshin: 30, moskov: 31, johnson: 32,
  cyclops: 33, estes: 34, hilda: 35, aurora: 36, lapulapu: 37, vexana: 38, roger: 39, karrie: 40,
  gatotkaca: 41, harley: 42, irithel: 43, grock: 44, argus: 45, odette: 46, lancelot: 47, diggie: 48,
  hylos: 49, zhask: 50, helcurt: 51, pharsa: 52, lesley: 53, jawhead: 54, angela: 55, gusion: 56,
  valir: 57, martis: 58, uranus: 59, hanabi: 60, change: 61, kaja: 62, selena: 63, aldous: 64,
  claude: 65, vale: 66, leomord: 67, lunox: 68, hanzo: 69, belerick: 70, kimmy: 71, thamuz: 72,
  harith: 73, minsitthar: 74, kadita: 75, faramis: 76, badang: 77, khufra: 78, granger: 79, guinevere: 80,
  esmeralda: 81, terizla: 82, xborg: 83, ling: 84, dyrroth: 85, lylia: 86, baxia: 87, masha: 88,
  wanwan: 89, silvanna: 90, cecilion: 91, carmilla: 92, atlas: 93, popolandkupa: 94, yuzhong: 95, luoyi: 96,
  benedetta: 97, khaleed: 98, barats: 99, brody: 100, yve: 101, mathilda: 102, paquito: 103, gloo: 104,
  beatrix: 105, phoveus: 106, natan: 107, aulus: 108, aamon: 109, valentina: 110, edith: 111, floryn: 112,
  yin: 113, melissa: 114, xavier: 115, julian: 116, fredrinn: 117, joy: 118, novaria: 119, arlott: 120,
  ixia: 121, nolan: 122, cici: 123, chip: 124, zhuxin: 125, suyou: 126, lukas: 127, kalea: 128,
  zetian: 129, obsidia: 130, sora: 131, marcel: 132,
};

function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function fetchJson(endpoint) {
  const res = await fetch(`${MLBBDEX_BASE}${endpoint}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${endpoint}`);
  }
  return res.json();
}

async function fetchTalentIconsMap() {
  const talentIcons = {};
  try {
    const res = await fetch('https://mlbbdex.com/en/emblems', {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return talentIcons;
    const html = await res.text();
    const matches = [...new Set(html.match(/visuels\/talents\/[a-zA-Z0-9_-]+\.webp/g) || [])];
    for (const relPath of matches) {
      const slug = relPath.replace('visuels/talents/', '').replace('.webp', '');
      const key = slug.replace(/-/g, ' ').toLowerCase();
      talentIcons[key] = `https://mlbbdex.com/${relPath}`;
    }
  } catch (err) {
    console.warn('Предупреждение при загрузке иконок талантов:', err.message);
  }
  return talentIcons;
}

function clampPercent(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Number(num.toFixed(2))));
}

async function main() {
  const startedAt = new Date();
  let totalProcessed = 0;

  console.log('1. Загрузка каталогов с mlbbdex.com/api/v1...');
  const [heroesPayload, rankingsPayload, itemsPayload, emblemsPayload, spellsPayload, talentIcons] =
    await Promise.all([
      fetchJson('/heroes'),
      fetchJson('/rankings'),
      fetchJson('/items'),
      fetchJson('/emblems'),
      fetchJson('/spells'),
      fetchTalentIconsMap(),
    ]);

  const remoteHeroes = Array.isArray(heroesPayload.data) ? heroesPayload.data : [];
  const rankingData = rankingsPayload.data || {};
  const remoteRankings = Array.isArray(rankingData.heroes) ? rankingData.heroes : [];
  const measuredAt = rankingData.measuredAt || new Date().toISOString();
  const remoteItems = Array.isArray(itemsPayload)
    ? itemsPayload
    : Array.isArray(itemsPayload.data)
    ? itemsPayload.data
    : [];
  const remoteEmblems = Array.isArray(emblemsPayload.data) ? emblemsPayload.data : [];
  const remoteSpells = Array.isArray(spellsPayload.data) ? spellsPayload.data : [];

  // 2. Генерируем client/js/mlbbExternalIcons.js со всеми реальными иконками
  const emblemIcons = {};
  for (const e of remoteEmblems) {
    if (e.role && e.image) emblemIcons[e.role] = e.image;
    if (e.name && e.image) emblemIcons[e.name] = e.image;
  }

  const spellIcons = {};
  for (const s of remoteSpells) {
    if (s.name && s.image) spellIcons[s.name] = s.image;
  }

  const itemIcons = {};
  for (const it of remoteItems) {
    if (it.name && it.slug) {
      itemIcons[it.name] = `https://mlbbdex.com/visuels/objets/${it.slug}.webp`;
    }
  }
  if (!itemIcons['Athena Shield'] && itemIcons["Athena's Shield"]) {
    itemIcons['Athena Shield'] = itemIcons["Athena's Shield"];
  }
  if (!itemIcons['Haas Claws'] && itemIcons["Haas's Claws"]) {
    itemIcons['Haas Claws'] = itemIcons["Haas's Claws"];
  }

  const iconsFilePath = path.join(__dirname, '../client/js/mlbbExternalIcons.js');
  const iconsFileContent = `// Сгенерировано автоматически из https://mlbbdex.com
export const EMBLEM_ICON_URLS = ${JSON.stringify(emblemIcons, null, 2)};

export const SPELL_ICON_URLS = ${JSON.stringify(spellIcons, null, 2)};

export const ITEM_ICON_URLS = ${JSON.stringify(itemIcons, null, 2)};

export const TALENT_ICON_URLS = ${JSON.stringify(talentIcons, null, 2)};
`;
  fs.writeFileSync(iconsFilePath, iconsFileContent, 'utf8');
  console.log(
    `   Сохранены иконки: ${Object.keys(emblemIcons).length} эмблем, ${Object.keys(spellIcons).length} заклинаний, ${Object.keys(itemIcons).length} предметов, ${Object.keys(talentIcons).length} талантов.`
  );

  // 3. Обновляем и добавляем всех реальных героев в таблицу heroes
  console.log(`2. Синхронизация ${remoteHeroes.length} героев в PostgreSQL...`);
  const heroDbBySlug = new Map();
  const heroDbByName = new Map();

  for (const h of remoteHeroes) {
    const validRole = (Array.isArray(h.roles) ? h.roles : []).find((r) => VALID_ROLES.has(r)) || 'Fighter';
    const numericId = HERO_IDS_BY_NAME[normalizeName(h.name)];
    const fallbackImageUrl = numericId
      ? `https://skymlbb.ru/heroes/${numericId}.png`
      : `https://mlbbdex.com/visuels/heros/${h.slug}/icone.webp`;

    const existing = await query(
      'SELECT id, image_url FROM heroes WHERE LOWER(name) = LOWER($1) LIMIT 1;',
      [h.name]
    );

    let dbHero;
    if (existing.rows.length > 0) {
      const upd = await query(
        `UPDATE heroes
         SET role = $2,
             image_url = COALESCE(NULLIF(image_url, ''), $3)
         WHERE id = $1
         RETURNING id, name;`,
        [existing.rows[0].id, validRole, fallbackImageUrl]
      );
      dbHero = upd.rows[0];
    } else {
      const ins = await query(
        `INSERT INTO heroes (external_id, name, role, image_url)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (external_id) DO UPDATE SET
           name = EXCLUDED.name,
           role = EXCLUDED.role,
           image_url = COALESCE(NULLIF(heroes.image_url, ''), EXCLUDED.image_url)
         RETURNING id, name;`,
        [h.slug, h.name, validRole, fallbackImageUrl]
      );
      dbHero = ins.rows[0];
    }

    heroDbBySlug.set(h.slug, dbHero.id);
    heroDbByName.set(h.name.toLowerCase(), dbHero.id);
    totalProcessed += 1;
  }

  // 4. Добавляем реальные снимки Win Rate / Pick Rate / Ban Rate
  console.log(`3. Сохранение ${remoteRankings.length} реальных снимков статистики...`);
  let snapshotsAdded = 0;

  for (const r of remoteRankings) {
    const heroId =
      heroDbBySlug.get(r.slug) || heroDbByName.get(String(r.name || '').toLowerCase());
    if (!heroId) continue;

    const insSnap = await query(
      `INSERT INTO hero_stat_snapshots (hero_id, rank_tier, lane, win_rate, pick_rate, ban_rate, captured_at)
       VALUES ($1, 'All', 'All', $2, $3, $4, $5)
       ON CONFLICT (hero_id, rank_tier, lane, captured_at) DO NOTHING;`,
      [
        heroId,
        clampPercent(r.winRate),
        clampPercent(r.pickRate),
        clampPercent(r.banRate),
        measuredAt,
      ]
    );

    if (insSnap.rowCount > 0) {
      snapshotsAdded += 1;
      totalProcessed += 1;
    }
  }
  console.log(`   Добавлено новых снимков: ${snapshotsAdded}.`);

  // 5. Загружаем реальные сборки пачками по 8 героев
  console.log('4. Загрузка сборок героев...');
  let buildsSaved = 0;
  const BATCH_SIZE = 8;

  for (let i = 0; i < remoteHeroes.length; i += BATCH_SIZE) {
    const batch = remoteHeroes.slice(i, i + BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(async (h) => {
        const payload = await fetchJson(`/heroes/${encodeURIComponent(h.slug)}/builds`);
        return { slug: h.slug, data: payload.data || {} };
      })
    );

    for (const item of settled) {
      if (item.status !== 'fulfilled') continue;
      const { slug, data } = item.value;
      const heroId = heroDbBySlug.get(slug);
      if (!heroId) continue;

      await query(
        "DELETE FROM hero_builds WHERE hero_id = $1 AND source = 'MLBBDex API';",
        [heroId]
      );

      for (const [laneName, tierObj] of Object.entries(data)) {
        const list = Array.isArray(tierObj?.all) ? tierObj.all : [];
        if (list.length === 0) continue;

        const topBuild = list[0];
        if (!Array.isArray(topBuild.items) || topBuild.items.length === 0) continue;

        const emblemsJson = {
          set: topBuild.emblem || 'Fighter',
          talents: Array.isArray(topBuild.talents) ? topBuild.talents : [],
        };

        await query(
          `INSERT INTO hero_builds (hero_id, lane, items, emblems, battle_spell, source)
           VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, 'MLBBDex API');`,
          [
            heroId,
            laneName,
            JSON.stringify(topBuild.items),
            JSON.stringify(emblemsJson),
            topBuild.spell || 'Flicker',
          ]
        );
        buildsSaved += 1;
        totalProcessed += 1;
      }
    }
  }
  console.log(`   Сохранено сборок: ${buildsSaved}.`);

  // 6. Регистрируем синхронизацию в data_sources и sync_logs
  const srcRes = await query(
    `INSERT INTO data_sources (name, status, last_sync_at)
     VALUES ('MLBBDex API', 'active', NOW())
     ON CONFLICT (name) DO UPDATE SET
       status = 'active',
       last_sync_at = NOW()
     RETURNING id;`
  );

  await query(
    `INSERT INTO sync_logs (source_id, status, records_processed, started_at, finished_at)
     VALUES ($1, 'success', $2, $3, NOW());`,
    [srcRes.rows[0].id, totalProcessed, startedAt]
  );

  console.log(`Готово! Всего обработано записей: ${totalProcessed}.`);
}

main()
  .catch((err) => {
    console.error('Ошибка синхронизации MLBBDex:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());