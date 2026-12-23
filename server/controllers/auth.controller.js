const authService = require('../services/auth.service');
const {
  validateRegisterInput,
  validateLoginInput,
} = require('../utils/validators');

// POST /api/auth/register
async function register(req, res) {
  try {
    const validation = validateRegisterInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const data = await authService.registerUser(validation.value);

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Ошибка register:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const validation = validateLoginInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const data = await authService.loginUser(validation.value);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Ошибка login:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

// GET /api/auth/me (защищён authMiddleware)
async function getMe(req, res) {
  try {
    const user = await authService.getCurrentUser(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Ошибка getMe:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = {
  register,
  login,
  getMe,
};