const skyfacetService = require('../services/skyfacet.service');
const { isNonEmptyString, parsePositiveInt } = require('../utils/validators');

// GET /api/skyfacet/status
async function getStatus(req, res, next) {
  try {
    const status = await skyfacetService.getSourceStatus();

    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/skyfacet/players/:nickname/stats?refresh=true
async function getPlayerStats(req, res, next) {
  try {
    const nickname = req.params.nickname;
    if (!isNonEmptyString(nickname) || nickname.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Valid Sky Facet nickname is required',
      });
    }

    const forceRefresh = req.query.refresh === 'true';
    const data = await skyfacetService.getPlayerStats(nickname.trim(), {
      forceRefresh,
    });

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Sky Facet player not found',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/skyfacet/players/:nickname/matches?page=1&perPage=10&season=1&refresh=true
async function getPlayerMatches(req, res, next) {
  try {
    const nickname = req.params.nickname;
    if (!isNonEmptyString(nickname) || nickname.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Valid Sky Facet nickname is required',
      });
    }

    let page = 1;
    if (req.query.page !== undefined) {
      const parsedPage = parsePositiveInt(req.query.page);
      if (!parsedPage) {
        return res.status(400).json({
          success: false,
          message: 'page must be a positive integer',
        });
      }
      page = parsedPage;
    }

    let perPage = 10;
    if (req.query.perPage !== undefined) {
      const parsedPerPage = parsePositiveInt(req.query.perPage);
      if (!parsedPerPage || parsedPerPage > 50) {
        return res.status(400).json({
          success: false,
          message: 'perPage must be an integer between 1 and 50',
        });
      }
      perPage = parsedPerPage;
    }

    let season = null;
    if (req.query.season !== undefined) {
      const parsedSeason = parsePositiveInt(req.query.season);
      if (!parsedSeason) {
        return res.status(400).json({
          success: false,
          message: 'season must be a positive integer',
        });
      }
      season = parsedSeason;
    }

    const forceRefresh = req.query.refresh === 'true';
    const data = await skyfacetService.getPlayerMatches(nickname.trim(), {
      page,
      perPage,
      season,
      forceRefresh,
    });

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Sky Facet player not found',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/skyfacet/matches/:matchId
async function getMatchDetails(req, res, next) {
  try {
    const matchId = req.params.matchId;
    if (!isNonEmptyString(matchId) || !/^[a-zA-Z0-9_-]{1,64}$/.test(matchId.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid matchId format',
      });
    }

    const match = await skyfacetService.getMatchDetails(matchId.trim());
    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Sky Facet match not found in cache',
      });
    }

    return res.status(200).json({
      success: true,
      data: match,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getStatus,
  getPlayerStats,
  getPlayerMatches,
  getMatchDetails,
};