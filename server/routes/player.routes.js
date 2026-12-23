const express = require('express');
const playerController = require('../controllers/player.controller');

const router = express.Router();

// Статический маршрут /search всегда размещаем ВЫШЕ параметризованных маршрутов
router.get('/search', playerController.searchPlayers);

router.get('/:playerId/:serverId/matches', playerController.getMatches);
router.get('/:playerId/:serverId/heroes', playerController.getHeroStats);
router.get('/:playerId/:serverId', playerController.getProfile);

module.exports = router;