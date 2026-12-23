const ALLOWED_GAME_MODES = {
  ranked: 'Ranked',
  classic: 'Classic',
  brawl: 'Brawl',
  mro: 'MRO',
};

const ALLOWED_HERO_ROLES = {
  tank: 'Tank',
  fighter: 'Fighter',
  assassin: 'Assassin',
  mage: 'Mage',
  marksman: 'Marksman',
  support: 'Support',
};

const ALLOWED_LANES = {
  all: 'All',
  exp: 'EXP Lane',
  'exp lane': 'EXP Lane',
  gold: 'Gold Lane',
  'gold lane': 'Gold Lane',
  mid: 'Mid Lane',
  'mid lane': 'Mid Lane',
  jungle: 'Jungle',
  roam: 'Roam',
};

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Проверка, что значение является непустой строкой
function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// Преобразование строки/числа в целое положительное число (или null, если некорректно)
function parsePositiveInt(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }

  const str = String(value).trim();
  if (!/^[1-9]\d*$/.test(str)) {
    return null;
  }

  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

// Проверка Player ID и Server ID (в MLBB это строки из цифр)
function validatePlayerIdentifiers(playerId, serverId) {
  if (!isNonEmptyString(playerId) || !isNonEmptyString(serverId)) {
    return 'playerId and serverId are required';
  }

  const trimmedPlayerId = playerId.trim();
  const trimmedServerId = serverId.trim();

  if (!/^\d{1,32}$/.test(trimmedPlayerId)) {
    return 'playerId must contain only digits (1 to 32 characters)';
  }

  if (!/^\d{1,16}$/.test(trimmedServerId)) {
    return 'serverId must contain only digits (1 to 16 characters)';
  }

  return null;
}

// Проверка необязательного фильтра режима игры
function validateGameMode(mode) {
  if (mode === undefined) {
    return { valid: true, value: null };
  }

  if (!isNonEmptyString(mode)) {
    return {
      valid: false,
      message: 'mode must be one of: Ranked, Classic, Brawl, MRO',
    };
  }

  const normalized = ALLOWED_GAME_MODES[mode.trim().toLowerCase()];
  if (!normalized) {
    return {
      valid: false,
      message: 'mode must be one of: Ranked, Classic, Brawl, MRO',
    };
  }

  return { valid: true, value: normalized };
}

// Проверка необязательного фильтра роли героя
function validateHeroRole(role) {
  if (role === undefined) {
    return { valid: true, value: null };
  }

  if (!isNonEmptyString(role)) {
    return {
      valid: false,
      message: 'role must be one of: Tank, Fighter, Assassin, Mage, Marksman, Support',
    };
  }

  const normalized = ALLOWED_HERO_ROLES[role.trim().toLowerCase()];
  if (!normalized) {
    return {
      valid: false,
      message: 'role must be one of: Tank, Fighter, Assassin, Mage, Marksman, Support',
    };
  }

  return { valid: true, value: normalized };
}

// Проверка необязательного фильтра линии
function validateLane(lane) {
  if (lane === undefined) {
    return { valid: true, value: null };
  }

  if (!isNonEmptyString(lane)) {
    return {
      valid: false,
      message: 'lane must be one of: All, EXP Lane, Gold Lane, Mid Lane, Jungle, Roam',
    };
  }

  const normalized = ALLOWED_LANES[lane.trim().toLowerCase()];
  if (!normalized) {
    return {
      valid: false,
      message: 'lane must be one of: All, EXP Lane, Gold Lane, Mid Lane, Jungle, Roam',
    };
  }

  return { valid: true, value: normalized };
}

// Проверка данных при регистрации пользователя
function validateRegisterInput(body) {
  const { username, email, password } = body || {};

  if (!isNonEmptyString(username)) {
    return { valid: false, message: 'username is required' };
  }

  const trimmedUsername = username.trim();
  if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
    return {
      valid: false,
      message: 'username must be between 3 and 50 characters',
    };
  }

  if (!isNonEmptyString(email)) {
    return { valid: false, message: 'email is required' };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 255 || !EMAIL_REGEX.test(normalizedEmail)) {
    return { valid: false, message: 'Invalid email format' };
  }

  if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
    return {
      valid: false,
      message: 'password must be between 6 and 100 characters',
    };
  }

  return {
    valid: true,
    value: {
      username: trimmedUsername,
      email: normalizedEmail,
      password,
    },
  };
}

// Проверка данных при входе
function validateLoginInput(body) {
  const { email, password } = body || {};

  if (!isNonEmptyString(email)) {
    return { valid: false, message: 'email is required' };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { valid: false, message: 'Invalid email format' };
  }

  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, message: 'password is required' };
  }

  return {
    valid: true,
    value: {
      email: normalizedEmail,
      password,
    },
  };
}

// Проверка тела запроса при добавлении в избранное
function validateFavoriteInput(body) {
  const { playerId, serverId, heroId } = body || {};

  const hasPlayer = playerId !== undefined && playerId !== null;
  const hasHero = heroId !== undefined && heroId !== null;

  if ((hasPlayer && hasHero) || (!hasPlayer && !hasHero)) {
    return {
      valid: false,
      message: 'Provide either playerId or heroId (not both)',
    };
  }

  if (hasHero) {
    if (serverId !== undefined && serverId !== null) {
      return {
        valid: false,
        message: 'serverId cannot be used together with heroId',
      };
    }

    const parsedHeroId = parsePositiveInt(heroId);
    if (!parsedHeroId) {
      return {
        valid: false,
        message: 'heroId must be a positive integer',
      };
    }

    return {
      valid: true,
      value: { targetType: 'hero', heroId: parsedHeroId },
    };
  }

  if (typeof playerId !== 'string' && typeof playerId !== 'number') {
    return {
      valid: false,
      message: 'playerId must be a positive integer or valid digit string',
    };
  }

  // Если передан serverId — ищем игрока по паре (playerId, serverId)
  if (serverId !== undefined && serverId !== null) {
    if (typeof serverId !== 'string' && typeof serverId !== 'number') {
      return { valid: false, message: 'serverId must be a digit string' };
    }

    const pairError = validatePlayerIdentifiers(String(playerId), String(serverId));
    if (pairError) {
      return { valid: false, message: pairError };
    }

    return {
      valid: true,
      value: {
        targetType: 'player_external',
        playerId: String(playerId).trim(),
        serverId: String(serverId).trim(),
      },
    };
  }

  // Иначе считаем playerId внутренним ID из таблицы players
  const parsedPlayerDbId = parsePositiveInt(playerId);
  if (!parsedPlayerDbId) {
    return {
      valid: false,
      message: 'playerId must be a positive integer (or pass playerId + serverId)',
    };
  }

  return {
    valid: true,
    value: { targetType: 'player_db', playerDbId: parsedPlayerDbId },
  };
}

module.exports = {
  isNonEmptyString,
  parsePositiveInt,
  validatePlayerIdentifiers,
  validateGameMode,
  validateHeroRole,
  validateLane,
  validateRegisterInput,
  validateLoginInput,
  validateFavoriteInput,
};