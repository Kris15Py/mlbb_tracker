// Загружаем переменные окружения из .env в самом начале запуска
require('dotenv').config();

const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    // 1. Сначала убеждаемся, что PostgreSQL доступен
    await testConnection();

    // 2. Только после успешной проверки БД начинаем принимать HTTP-запросы
    app.listen(PORT, () => {
      console.log(`Сервер запущен: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Ошибка при запуске сервера:', error.message);
    process.exit(1);
  }
}

startServer();