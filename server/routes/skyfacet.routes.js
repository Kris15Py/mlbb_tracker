const express = require('express');
const skyfacetController = require('../controllers/skyfacet.controller');

const router = express.Router();

router.get('/status', skyfacetController.getStatus);
router.get('/players/:nickname/stats', skyfacetController.getPlayerStats);
router.get('/players/:nickname/matches', skyfacetController.getPlayerMatches);
router.get('/matches/:matchId', skyfacetController.getMatchDetails);

module.exports = router;