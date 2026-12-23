// Простой ограничитель частоты запросов (в памяти процесса) по IP-адресу
function createRateLimiter({ windowMs = 60 * 1000, maxRequests = 100, message } = {}) {
  const requests = new Map();

  // Периодически очищаем старые записи, чтобы память не росла бесконечно
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of requests.entries()) {
      if (now > entry.resetAt) {
        requests.delete(key);
      }
    }
  }, windowMs);

  // Разрешаем Node.js спокойно завершаться, не дожидаясь таймера
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return function rateLimiter(req, res, next) {
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();

    let entry = requests.get(clientIp);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    requests.set(clientIp, entry);

    const remaining = Math.max(0, maxRequests - entry.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));

      return res.status(429).json({
        success: false,
        message: message || 'Too many requests, please try again later',
      });
    }

    return next();
  };
}

module.exports = createRateLimiter;