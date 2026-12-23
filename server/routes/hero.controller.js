const express = require('express');
const heroController = require('../controllers/hero.controller');

const router = express.Router();

// Статический маршрут /top обязательно ставим ВЫШЕ /:id
router.get('/top', heroController.getTopHeroes);

router.get('/', heroController.getHeroes);
router.get('/:id/stats', heroController.getHeroStats);
router.get('/:id/builds', heroController.getHeroBuilds);
router.get('/:id', heroController.getHeroById);

module.exports = router;