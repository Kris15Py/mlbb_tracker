const jwt = require('jsonwebtoken');

// Middleware для проверки JWT-токена в заголовке Authorization
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: 'Authorization header is required',
    });
  }

  // Ожидаемый формат: "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return res.status(401).json({
      success: false,
      message: 'Authorization format must be: Bearer <token>',
    });
  }

  const token = parts[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error('JWT_SECRET не задан в .env');
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    // Сохраняем данные пользователя в req, чтобы их видели следующие обработчики
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
}

module.exports = authMiddleware;