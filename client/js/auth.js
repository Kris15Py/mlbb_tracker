import { api, getToken, setToken, setStoredUser, clearAuth } from './api.js';
import { initNavbar, escapeHtml, showError } from './ui.js';

const params = new URLSearchParams(window.location.search);
const initialTab = params.get('tab') === 'register' ? 'register' : 'login';
const redirectParam = params.get('redirect');
const safeRedirect =
  redirectParam && (redirectParam.startsWith('./') || redirectParam.startsWith('/'))
    ? redirectParam
    : './index.html';

const alreadyLoggedInEl = document.getElementById('already-logged-in');
const currentUserInfoEl = document.getElementById('current-user-info');
const authLogoutBtn = document.getElementById('auth-logout-btn');
const authFormsWrapper = document.getElementById('auth-forms-wrapper');
const authTabs = document.getElementById('auth-tabs');
const authFeedback = document.getElementById('auth-feedback');

const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginSubmitBtn = document.getElementById('login-submit-btn');

const registerForm = document.getElementById('register-form');
const regUsername = document.getElementById('reg-username');
const regEmail = document.getElementById('reg-email');
const regPassword = document.getElementById('reg-password');
const registerSubmitBtn = document.getElementById('register-submit-btn');

function switchTab(tab) {
  authFeedback.innerHTML = '';
  authTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.authTab === tab);
  });

  loginForm.style.display = tab === 'login' ? 'grid' : 'none';
  registerForm.style.display = tab === 'register' ? 'grid' : 'none';
}

authTabs.addEventListener('click', (event) => {
  const btn = event.target.closest('.tab-btn');
  if (!btn) return;
  switchTab(btn.dataset.authTab);
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authFeedback.innerHTML = '';

  const email = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) {
    showError(authFeedback, 'Заполните email и пароль.');
    return;
  }

  loginSubmitBtn.disabled = true;
  loginSubmitBtn.textContent = 'Входим...';

  try {
    const data = await api.login({ email, password });
    setToken(data.token);
    setStoredUser(data.user);
    window.location.href = safeRedirect;
  } catch (error) {
    showError(authFeedback, error.message);
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = 'Войти';
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authFeedback.innerHTML = '';

  const username = regUsername.value.trim();
  const email = regEmail.value.trim();
  const password = regPassword.value;

  if (username.length < 3 || username.length > 50) {
    showError(authFeedback, 'Имя пользователя должно содержать от 3 до 50 символов.');
    return;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    showError(authFeedback, 'Введите корректный email.');
    return;
  }
  if (password.length < 6) {
    showError(authFeedback, 'Пароль должен быть не короче 6 символов.');
    return;
  }

  registerSubmitBtn.disabled = true;
  registerSubmitBtn.textContent = 'Создаём...';

  try {
    const data = await api.register({ username, email, password });
    setToken(data.token);
    setStoredUser(data.user);
    window.location.href = safeRedirect;
  } catch (error) {
    showError(authFeedback, error.message);
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = 'Создать аккаунт';
  }
});

authLogoutBtn.addEventListener('click', () => {
  clearAuth();
  window.location.reload();
});

async function checkAlreadyAuthenticated() {
  if (!getToken()) return;
  try {
    const user = await api.getMe();
    setStoredUser(user);
    authFormsWrapper.style.display = 'none';
    alreadyLoggedInEl.style.display = 'block';
    currentUserInfoEl.innerHTML = `Текущий аккаунт: <strong>${escapeHtml(user.username)}</strong> (${escapeHtml(user.email)})`;
  } catch {
    clearAuth();
  }
}

initNavbar('auth');
switchTab(initialTab);
checkAlreadyAuthenticated();