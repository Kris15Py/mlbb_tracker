const playerService = require('../services/player.service');
const {
  isNonEmptyString,
  validatePlayerIdentifiers,
  validateGameMode,
} = require('../utils/validators');

// GET /api/players/search?q=
async function searchPlayers(req, res) {
  try {
    const q = req.query.q;

    if (!isNonEmptyString(q)) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter "q" is required',
      });
    }

    const players = await playerService.searchPlayersByNickname(q.trim());

    return res.status(200).json({
      success: true,
      data: players,
    });
  } catch (error) {
    console.error('Ошибка searchPlayers:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/players/:playerId/:serverId
async function getProfile(req, res) {
  try {
    const { playerId, serverId } = req.params;
    const validationError = validatePlayerIdentifiers(playerId, serverId);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const profile = await playerService.getPlayerProfile(
      playerId.trim(),
      serverId.trim()
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Player not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error('Ошибка getProfile:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/players/:playerId/:serverId/matches?mode=Ranked|Classic|Brawl|MRO
async function getMatches(req, res) {
  try {
    const { playerId, serverId } = req.params;
    const validationError = validatePlayerIdentifiers(playerId, serverId);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const modeCheck = validateGameMode(req.query.mode);
    if (!modeCheck.valid) {
      return res.status(400).json({
        success: false,
        message: modeCheck.message,
      });
    }

    const data = await playerService.getPlayerMatches(
      playerId.trim(),
      serverId.trim(),
      modeCheck.value
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Player not found',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Ошибка getMatches:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/players/:playerId/:serverId/heroes
async function getHeroStats(req, res) {
  try {
    const { playerId, serverId } = req.params;
    const validationError = validatePlayerIdentifiers(playerId, serverId);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const data = await playerService.getPlayerHeroStats(
      playerId.trim(),
      serverId.trim()
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Player not found',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Ошибка getHeroStats:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = {
  searchPlayers,
  getProfile,
  getMatches,
  getHeroStats,
};