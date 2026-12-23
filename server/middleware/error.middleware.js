// Обработчик несуществующих маршрутов (ставится после всех рабочих роутов)
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

// Централизованный обработчик ошибок (ровно 4 аргумента: err, req, res, next)
function errorHandler(err, req, res, next) {
  // 1. Клиент прислал синтаксически сломанный JSON
  if (
    err.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === 400 && 'body' in err)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body',
    });
  }

  // 2. Слишком большой размер тела запроса
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large',
    });
  }

  // 3. Ошибки PostgreSQL (скрываем технические детали БД от клиента)
  if (err.code === '23505') {
    return res.status(400).json({
      success: false,
      message: 'Resource already exists',
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced resource does not exist',
    });
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid parameter format',
    });
  }

  // 4. Управляемые ошибки с заданным HTTP-статусом
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // 5. Непредвиденная ошибка сервера: подробности пишем только в консоль сервера
  console.error('Необработанная ошибка сервера:', err);

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};