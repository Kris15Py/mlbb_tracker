const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

const SALT_ROUNDS = 10;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

function generateToken(user) {
  return jwt.sign(
    { userId: user.id, username: user.username },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

// Форматируем пользователя для API (строго БЕЗ password_hash)
function formatUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    createdAt: row.created_at,
  };
}

// 1. Регистрация нового пользователя
async function registerUser({ username, email, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const sql = `
    INSERT INTO users (username, email, password_hash)
    VALUES ($1, $2, $3)
    RETURNING id, username, email, created_at;
  `;

  try {
    const result = await query(sql, [username, email, passwordHash]);
    const user = formatUser(result.rows[0]);
    const token = generateToken(user);

    return { user, token };
  } catch (error) {
    // 23505 — код PostgreSQL для нарушения UNIQUE (уже есть такой username или email)
    if (error.code === '23505') {
      const conflictError = new Error('User with this email or username already exists');
      conflictError.statusCode = 400;
      throw conflictError;
    }
    throw error;
  }
}

// 2. Авторизация пользователя
async function loginUser({ email, password }) {
  const sql = `
    SELECT id, username, email, password_hash, created_at
    FROM users
    WHERE LOWER(email) = $1;
  `;

  const result = await query(sql, [email]);
  if (result.rows.length === 0) {
    const authError = new Error('Invalid email or password');
    authError.statusCode = 401;
    throw authError;
  }

  const row = result.rows[0];
  const isPasswordValid = await bcrypt.compare(password, row.password_hash);

  if (!isPasswordValid) {
    const authError = new Error('Invalid email or password');
    authError.statusCode = 401;
    throw authError;
  }

  const user = formatUser(row);
  const token = generateToken(user);

  return { user, token };
}

// 3. Получить профиль текущего пользователя по userId из токена
async function getCurrentUser(userId) {
  const sql = `
    SELECT id, username, email, created_at
    FROM users
    WHERE id = $1;
  `;

  const result = await query(sql, [userId]);
  if (result.rows.length === 0) {
    return null;
  }

  return formatUser(result.rows[0]);
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};