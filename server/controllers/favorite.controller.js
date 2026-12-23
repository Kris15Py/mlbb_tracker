const favoriteService = require('../services/favorite.service');
const {
  parsePositiveInt,
  validateFavoriteInput,
} = require('../utils/validators');

// GET /api/favorites
async function getFavorites(req, res) {
  try {
    const favorites = await favoriteService.getUserFavorites(req.user.userId);

    return res.status(200).json({
      success: true,
      data: favorites,
    });
  } catch (error) {
    console.error('Ошибка getFavorites:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// POST /api/favorites
async function addFavorite(req, res) {
  try {
    const validation = validateFavoriteInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const created = await favoriteService.addFavorite(
      req.user.userId,
      validation.value
    );

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Ошибка addFavorite:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// DELETE /api/favorites/:id
async function removeFavorite(req, res) {
  try {
    const favoriteId = parsePositiveInt(req.params.id);
    if (!favoriteId) {
      return res.status(400).json({
        success: false,
        message: 'Favorite id must be a positive integer',
      });
    }

    const result = await favoriteService.removeFavorite(
      req.user.userId,
      favoriteId
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Ошибка removeFavorite:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite,
};