const matchService = require('../services/match.service');
const { parsePositiveInt } = require('../utils/validators');

// GET /api/matches/:id
async function getMatchDetails(req, res) {
  try {
    const matchId = parsePositiveInt(req.params.id);

    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: 'Match id must be a positive integer',
      });
    }

    const match = await matchService.getMatchById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: match,
    });
  } catch (error) {
    console.error('Ошибка getMatchDetails:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = {
  getMatchDetails,
};