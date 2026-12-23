if (!process.env.SKYFACET_BASE_URL) {
  require('dotenv').config();
}

const DEFAULT_TIMEOUT_MS = 8000;

function getBaseUrl() {
  return (process.env.SKYFACET_BASE_URL || 'https://skymlbb.ru').replace(/\/+$/, '');
}

// Специальный класс ошибки провайдера, чтобы сервис понимал причину сбоя источника
class SkyFacetProviderError extends Error {
  constructor(message, statusCode = 503, code = 'SOURCE_UNAVAILABLE') {
    super(message);
    this.name = 'SkyFacetProviderError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

// Базовая обёртка над fetch с таймаутом и защитой от не-JSON ответов
async function fetchJson(url, { allow404 = false } = {}) {
  let response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MLBB-Tracker-Student-Project/1.0',
      },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    throw new SkyFacetProviderError(
      `Sky Facet network error: ${error.message}`,
      503,
      'SOURCE_UNAVAILABLE'
    );
  }

  if (allow404 && response.status === 404) {
    return null;
  }

  if (response.status === 401 || response.status === 403) {
    throw new SkyFacetProviderError(
      `Sky Facet access restricted (HTTP ${response.status})`,
      503,
      'SOURCE_RESTRICTED'
    );
  }

  if (!response.ok) {
    throw new SkyFacetProviderError(
      `Sky Facet returned HTTP ${response.status}`,
      503,
      'SOURCE_UNAVAILABLE'
    );
  }

  try {
    return await response.json();
  } catch (error) {
    throw new SkyFacetProviderError(
      'Sky Facet returned invalid JSON',
      503,
      'SOURCE_UNAVAILABLE'
    );
  }
}

// 1. Текущий сезон Sky Facet (/api/seasons)
async function fetchCurrentSeasonNumber() {
  const url = `${getBaseUrl()}/api/seasons`;
  const data = await fetchJson(url);

  if (data && data.current && Number.isInteger(data.current.number)) {
    return data.current.number;
  }

  return 1;
}

// 2. Профиль игрока по никнейму (/api/users/:nickname)
async function fetchUserProfile(nickname) {
  const url = `${getBaseUrl()}/api/users/${encodeURIComponent(nickname)}`;
  const data = await fetchJson(url, { allow404: true });

  if (!data || !data.profile || !data.profile.id) {
    return null;
  }

  return data.profile;
}

// 3. Стиль игры и сезонная статистика (/api/users/playstyle)
async function fetchPlaystyle(skyUserId, season = 1) {
  const url = `${getBaseUrl()}/api/users/playstyle?userId=${encodeURIComponent(
    skyUserId
  )}&season=${encodeURIComponent(season)}`;

  return fetchJson(url);
}

// 4. Сводка достижений (/api/users/:userId/achievements)
async function fetchAchievementsSummary(skyUserId) {
  const url = `${getBaseUrl()}/api/users/${encodeURIComponent(skyUserId)}/achievements`;
  const data = await fetchJson(url, { allow404: true });

  if (!data) {
    return null;
  }

  return {
    unlockedCount: data.unlockedCount ?? null,
    total: data.total ?? null,
    equipped: data.equipped ?? null,
  };
}

// 5. История матчей игрока (/api/history)
async function fetchMatchHistory(skyUserId, { page = 1, perPage = 10, season = 1 } = {}) {
  const url = `${getBaseUrl()}/api/history?scope=player&page=${encodeURIComponent(
    page
  )}&perPage=${encodeURIComponent(perPage)}&userId=${encodeURIComponent(
    skyUserId
  )}&season=${encodeURIComponent(season)}`;

  const data = await fetchJson(url);

  return {
    total: Number(data?.total) || 0,
    page: Number(data?.page) || page,
    perPage: Number(data?.perPage) || perPage,
    matches: Array.isArray(data?.matches) ? data.matches : [],
  };
}

module.exports = {
  SkyFacetProviderError,
  fetchCurrentSeasonNumber,
  fetchUserProfile,
  fetchPlaystyle,
  fetchAchievementsSummary,
  fetchMatchHistory,
};