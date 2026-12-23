const heroService = require('../services/hero.service');
const {
  isNonEmptyString,
  parsePositiveInt,
  validateHeroRole,
  validateLane,
} = require('../utils/validators');

const ALLOWED_SORT_FIELDS = ['win_rate', 'pick_rate', 'ban_rate'];

// GET /api/heroes?role=
async function getHeroes(req, res) {
  try {
    const roleCheck = validateHeroRole(req.query.role);
    if (!roleCheck.valid) {
      return res.status(400).json({
        success: false,
        message: roleCheck.message,
      });
    }

    const heroes = await heroService.getAllHeroes(roleCheck.value);

    return res.status(200).json({
      success: true,
      data: heroes,
    });
  } catch (error) {
    console.error('Ошибка getHeroes:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/heroes/top?role=&lane=&rankTier=&sortBy=&limit=
async function getTopHeroes(req, res) {
  try {
    const roleCheck = validateHeroRole(req.query.role);
    if (!roleCheck.valid) {
      return res.status(400).json({
        success: false,
        message: roleCheck.message,
      });
    }

    const laneCheck = validateLane(req.query.lane);
    if (!laneCheck.valid) {
      return res.status(400).json({
        success: false,
        message: laneCheck.message,
      });
    }

    let sortBy = 'win_rate';
    if (req.query.sortBy !== undefined) {
      if (
        !isNonEmptyString(req.query.sortBy) ||
        !ALLOWED_SORT_FIELDS.includes(req.query.sortBy.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: 'sortBy must be one of: win_rate, pick_rate, ban_rate',
        });
      }
      sortBy = req.query.sortBy.trim();
    }

    let limit = 10;
    if (req.query.limit !== undefined) {
      const parsedLimit = parsePositiveInt(req.query.limit);
      if (!parsedLimit || parsedLimit > 50) {
        return res.status(400).json({
          success: false,
          message: 'limit must be an integer between 1 and 50',
        });
      }
      limit = parsedLimit;
    }

    const rankTier = isNonEmptyString(req.query.rankTier)
      ? req.query.rankTier.trim()
      : 'All';

    const topHeroes = await heroService.getTopHeroes({
      role: roleCheck.value,
      lane: laneCheck.value || 'All',
      rankTier,
      sortBy,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: topHeroes,
    });
  } catch (error) {
    console.error('Ошибка getTopHeroes:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/heroes/:id
async function getHeroById(req, res) {
  try {
    const heroId = parsePositiveInt(req.params.id);
    if (!heroId) {
      return res.status(400).json({
        success: false,
        message: 'Hero id must be a positive integer',
      });
    }

    const hero = await heroService.getHeroById(heroId);
    if (!hero) {
      return res.status(404).json({
        success: false,
        message: 'Hero not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: hero,
    });
  } catch (error) {
    console.error('Ошибка getHeroById:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/heroes/:id/stats?rankTier=&lane=
async function getHeroStats(req, res) {
  try {
    const heroId = parsePositiveInt(req.params.id);
    if (!heroId) {
      return res.status(400).json({
        success: false,
        message: 'Hero id must be a positive integer',
      });
    }

    const laneCheck = validateLane(req.query.lane);
    if (!laneCheck.valid) {
      return res.status(400).json({
        success: false,
        message: laneCheck.message,
      });
    }

    const rankTier = isNonEmptyString(req.query.rankTier)
      ? req.query.rankTier.trim()
      : null;

    const stats = await heroService.getHeroStats(heroId, {
      rankTier,
      lane: laneCheck.value,
    });

    if (!stats) {
      return res.status(404).json({
        success: false,
        message: 'Hero not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Ошибка getHeroStats:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/heroes/:id/builds?lane=
async function getHeroBuilds(req, res) {
  try {
    const heroId = parsePositiveInt(req.params.id);
    if (!heroId) {
      return res.status(400).json({
        success: false,
        message: 'Hero id must be a positive integer',
      });
    }

    const laneCheck = validateLane(req.query.lane);
    if (!laneCheck.valid) {
      return res.status(400).json({
        success: false,
        message: laneCheck.message,
      });
    }

    const data = await heroService.getHeroBuilds(heroId, {
      lane: laneCheck.value,
    });

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Hero not found',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Ошибка getHeroBuilds:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = {
  getHeroes,
  getTopHeroes,
  getHeroById,
  getHeroStats,
  getHeroBuilds,
};