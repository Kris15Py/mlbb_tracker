const path = require('path');
const express = require('express');
const cors = require('cors');
const { query } = require('./config/db');
const createRateLimiter = require('./middleware/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const playerRoutes = require('./routes/player.routes');
const matchRoutes = require('./routes/match.routes');
const heroRoutes = require('./routes/hero.routes');
const authRoutes = require('./routes/auth.routes');
const favoriteRoutes = require('./routes/favorite.routes');
const skyfacetRoutes = require('./routes/skyfacet.routes');

const app = express();

// Скрываем заголовок X-Powered-By: Express
app.disable('x-powered-by');

// Разрешаем кросс-доменные запросы
app.use(cors());

// Ограничиваем размер JSON-тела запроса и включаем его разбор
app.use(express.json({ limit: '100kb' }));

// Ограничители частоты запросов
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  message: 'Too many requests to API, please try again in a minute',
});

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Too many authentication attempts, please try again in a minute',
});

app.use('/api', apiLimiter);

// Тестовый эндпоинт проверки сервера и БД
app.get('/api/health', async (req, res, next) => {
  try {
    const dbResult = await query('SELECT NOW() AS db_time');

    return res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        message: 'MLBB Tracker API is running',
        dbTime: dbResult.rows[0].db_time,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// Маршруты REST API
app.use('/api/players', playerRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/heroes', heroRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/skyfacet', skyfacetRoutes);

// Раздача статических файлов Frontend из папки client/
app.use(express.static(path.join(__dirname, '../client')));

// 404 для неизвестных маршрутов (строго ПОСЛЕ всех маршрутов и статики)
app.use(notFoundHandler);

// Централизованный обработчик ошибок (строго В САМОМ КОНЦЕ)
app.use(errorHandler);

module.exports = app;