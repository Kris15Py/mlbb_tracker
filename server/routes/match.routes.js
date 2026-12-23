const express = require('express');
const matchController = require('../controllers/match.controller');

const router = express.Router();

router.get('/:id', matchController.getMatchDetails);

module.exports = router;