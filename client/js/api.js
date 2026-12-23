// Общий клиент для взаимодействия Frontend с нашим REST API через Fetch API.
// Все запросы к PostgreSQL идут строго через Backend.

const TOKEN_KEY = 'mlbb_tracker_jwt';
const USER_KEY = 'mlbb_tracker_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const response = await fetch(path, {
    ...options,
    headers,
    body,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.success === false) {
    const error = new Error(
      payload?.message || `Ошибка HTTP ${response.status}`
    );
    error.status = response.status;
    throw error;
  }

  return payload.data;
}

export const api = {
  // Health & Status
  getHealth: () => apiRequest('/api/health'),
  getSkyFacetStatus: () => apiRequest('/api/skyfacet/status'),

  // Players (In-game MLBB)
  getPlayerProfile: (playerId, serverId) =>
    apiRequest(`/api/players/${encodeURIComponent(playerId)}/${encodeURIComponent(serverId)}`),
  getPlayerMatches: (playerId, serverId, mode = '') => {
    const query = mode ? `?mode=${encodeURIComponent(mode)}` : '';
    return apiRequest(
      `/api/players/${encodeURIComponent(playerId)}/${encodeURIComponent(serverId)}/matches${query}`
    );
  },
  getPlayerHeroStats: (playerId, serverId) =>
    apiRequest(
      `/api/players/${encodeURIComponent(playerId)}/${encodeURIComponent(serverId)}/heroes`
    ),
  searchPlayers: (q) => apiRequest(`/api/players/search?q=${encodeURIComponent(q)}`),

  // Matches (In-game MLBB)
  getMatchById: (id) => apiRequest(`/api/matches/${encodeURIComponent(id)}`),

  // Heroes
  getHeroes: (role = '') => {
    const query = role ? `?role=${encodeURIComponent(role)}` : '';
    return apiRequest(`/api/heroes${query}`);
  },
  getTopHeroes: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') sp.set(k, v);
    });
    const qs = sp.toString();
    return apiRequest(`/api/heroes/top${qs ? `?${qs}` : ''}`);
  },
  getHeroById: (id) => apiRequest(`/api/heroes/${encodeURIComponent(id)}`),
  getHeroStats: (id, params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') sp.set(k, v);
    });
    const qs = sp.toString();
    return apiRequest(`/api/heroes/${encodeURIComponent(id)}/stats${qs ? `?${qs}` : ''}`);
  },
  getHeroBuilds: (id, lane = '') => {
    const query = lane ? `?lane=${encodeURIComponent(lane)}` : '';
    return apiRequest(`/api/heroes/${encodeURIComponent(id)}/builds${query}`);
  },

  // Sky Facet (FACEIT)
  getSkyFacetStats: (nickname, refresh = false) =>
    apiRequest(
      `/api/skyfacet/players/${encodeURIComponent(nickname)}/stats${refresh ? '?refresh=true' : ''}`
    ),
  getSkyFacetMatches: (nickname, { page = 1, perPage = 10, season = '', refresh = false } = {}) => {
    const sp = new URLSearchParams({ page: String(page), perPage: String(perPage) });
    if (season) sp.set('season', String(season));
    if (refresh) sp.set('refresh', 'true');
    return apiRequest(`/api/skyfacet/players/${encodeURIComponent(nickname)}/matches?${sp.toString()}`);
  },
  getSkyFacetMatchDetails: (matchId) =>
    apiRequest(`/api/skyfacet/matches/${encodeURIComponent(matchId)}`),

  // Auth
  register: (data) => apiRequest('/api/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/api/auth/login', { method: 'POST', body: data }),
  getMe: () => apiRequest('/api/auth/me'),

  // Favorites
  getFavorites: () => apiRequest('/api/favorites'),
  addFavorite: (data) => apiRequest('/api/favorites', { method: 'POST', body: data }),
  removeFavorite: (id) => apiRequest(`/api/favorites/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};