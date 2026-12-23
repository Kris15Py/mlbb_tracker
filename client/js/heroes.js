import { api } from './api.js';
import {
  initNavbar,
  escapeHtml,
  renderAvatar,
  getRoleColor,
  showLoading,
  showError,
  showEmpty,
} from './ui.js';

let loadedHeroes = [];
let selectedRole = '';

const roleTabs = document.getElementById('role-tabs');
const searchInput = document.getElementById('hero-search-input');
const heroesGrid = document.getElementById('heroes-grid');
const countBadge = document.getElementById('heroes-count-badge');

function renderHeroesList() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = query
    ? loadedHeroes.filter((h) => h.name.toLowerCase().includes(query))
    : loadedHeroes;

  countBadge.textContent = `${filtered.length} героев`;

  if (filtered.length === 0) {
    showEmpty(heroesGrid, 'По вашему запросу герои не найдены.');
    return;
  }

  heroesGrid.innerHTML = filtered
    .map(
      (h) => `
    <a class="card card-hover" href="./hero.html?id=${encodeURIComponent(h.id)}" style="display:flex;align-items:center;gap:14px;">
      ${renderAvatar(h.imageUrl, h.name, { color: getRoleColor(h.role) })}
      <div>
        <div style="font-weight:700;font-size:1.05rem;">${escapeHtml(h.name)}</div>
        <div style="margin-top:4px;"><span class="badge">${escapeHtml(h.role)}</span></div>
      </div>
    </a>
  `
    )
    .join('');
}

async function fetchHeroesByRole(role) {
  selectedRole = role;
  showLoading(heroesGrid, 'Загружаем героев...');

  try {
    loadedHeroes = await api.getHeroes(role);
    renderHeroesList();
  } catch (error) {
    showError(heroesGrid, error.message);
  }
}

roleTabs.addEventListener('click', (event) => {
  const btn = event.target.closest('.tab-btn');
  if (!btn) return;

  roleTabs.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b === btn);
  });

  fetchHeroesByRole(btn.dataset.role || '');
});

searchInput.addEventListener('input', () => {
  renderHeroesList();
});

initNavbar('heroes');
fetchHeroesByRole(selectedRole);