const { Pool } = require('pg');

// Подстраховка: если модуль импортирован напрямую без server.js, загрузим .env
if (!process.env.DB_NAME) {
  require('dotenv').config();
}

// Создаём пул соединений с PostgreSQL на основе переменных из .env
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'mlbb_tracker',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 10,                      // максимум одновременных подключений в пуле
  idleTimeoutMillis: 30000,     // закрывать неиспользуемое соединение через 30 сек
  connectionTimeoutMillis: 5000 // таймаут ожидания подключения (5 сек)
});

// Обработка непредвиденных ошибок у простаивающих соединений в пуле
pool.on('error', (err) => {
  console.error('Неожиданная ошибка пула PostgreSQL:', err.message);
});

// Функция проверки соединения при запуске сервера
async function testConnection() {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT NOW() AS current_time');
    console.log('PostgreSQL подключён успешно. Время БД:', result.rows[0].current_time);
    return true;
  } finally {
    // Обязательно возвращаем соединение обратно в пул, даже если была ошибка
    client.release();
  }
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  testConnection,
};