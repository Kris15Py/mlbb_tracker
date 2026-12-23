import { escapeHtml } from './ui.js';
import {
  EMBLEM_ICON_URLS,
  SPELL_ICON_URLS,
  ITEM_ICON_URLS,
  TALENT_ICON_URLS,
} from './mlbbExternalIcons.js';

const HERO_NAMES_BY_ID = {
  1: 'Miya', 2: 'Balmond', 3: 'Saber', 4: 'Alice', 5: 'Nana',
  6: 'Tigreal', 7: 'Alucard', 8: 'Karina', 9: 'Akai', 10: 'Franco',
  11: 'Bane', 12: 'Bruno', 13: 'Clint', 14: 'Rafaela', 15: 'Eudora',
  16: 'Zilong', 17: 'Fanny', 18: 'Layla', 19: 'Minotaur', 20: 'Lolita',
  21: 'Hayabusa', 22: 'Freya', 23: 'Gord', 24: 'Natalia', 25: 'Kagura',
  26: 'Chou', 27: 'Sun', 28: 'Alpha', 29: 'Ruby', 30: 'Yi Sun-shin',
  31: 'Moskov', 32: 'Johnson', 33: 'Cyclops', 34: 'Estes', 35: 'Hilda',
  36: 'Aurora', 37: 'Lapu-Lapu', 38: 'Vexana', 39: 'Roger', 40: 'Karrie',
  41: 'Gatotkaca', 42: 'Harley', 43: 'Irithel', 44: 'Grock', 45: 'Argus',
  46: 'Odette', 47: 'Lancelot', 48: 'Diggie', 49: 'Hylos', 50: 'Zhask',
  51: 'Helcurt', 52: 'Pharsa', 53: 'Lesley', 54: 'Jawhead', 55: 'Angela',
  56: 'Gusion', 57: 'Valir', 58: 'Martis', 59: 'Uranus', 60: 'Hanabi',
  61: "Chang'e", 62: 'Kaja', 63: 'Selena', 64: 'Aldous', 65: 'Claude',
  66: 'Vale', 67: 'Leomord', 68: 'Lunox', 69: 'Hanzo', 70: 'Belerick',
  71: 'Kimmy', 72: 'Thamuz', 73: 'Harith', 74: 'Minsitthar', 75: 'Kadita',
  76: 'Faramis', 77: 'Badang', 78: 'Khufra', 79: 'Granger', 80: 'Guinevere',
  81: 'Esmeralda', 82: 'Terizla', 83: 'X.Borg', 84: 'Ling', 85: 'Dyrroth',
  86: 'Lylia', 87: 'Baxia', 88: 'Masha', 89: 'Wanwan', 90: 'Silvanna',
  91: 'Cecilion', 92: 'Carmilla', 93: 'Atlas', 94: 'Popol and Kupa', 95: 'Yu Zhong',
  96: 'Luo Yi', 97: 'Benedetta', 98: 'Khaleed', 99: 'Barats', 100: 'Brody',
  101: 'Yve', 102: 'Mathilda', 103: 'Paquito', 104: 'Gloo', 105: 'Beatrix',
  106: 'Phoveus', 107: 'Natan', 108: 'Aulus', 109: 'Aamon', 110: 'Valentina',
  111: 'Edith', 112: 'Floryn', 113: 'Yin', 114: 'Melissa', 115: 'Xavier',
  116: 'Julian', 117: 'Fredrinn', 118: 'Joy', 119: 'Novaria', 120: 'Arlott',
  121: 'Ixia', 122: 'Nolan', 123: 'Cici', 124: 'Chip', 125: 'Zhuxin',
  126: 'Suyou', 127: 'Lukas', 128: 'Kalea', 129: 'Zetian', 130: 'Obsidia',
  131: 'Sora', 132: 'Marcel',
};

export function getHeroNameById(heroId) {
  if (heroId === null || heroId === undefined) return null;
  return HERO_NAMES_BY_ID[Number(heroId)] || null;
}

const EMBLEM_STYLES = {
  Assassin: { color: '#a855f7' },
  Tank: { color: '#f97316' },
  Mage: { color: '#ec4899' },
  Support: { color: '#22c55e' },
  Fighter: { color: '#ef4444' },
  Marksman: { color: '#eab308' },
  Common: { color: '#38bdf8' },
};

function buildCrestSvg(type, size = 26) {
  const color = (EMBLEM_STYLES[type] && EMBLEM_STYLES[type].color) || '#38bdf8';

  if (type === 'Flicker') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>`;
  }
  if (type === 'Tank') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/><path d="M9 10l3 3 3-3"/></svg>`;
  }
  if (type === 'Assassin') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5L20.5 9.5 9 21H3v-6L14.5 3.5z"/><path d="M12 6l6 6"/></svg>`;
  }
  if (type === 'Mage') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5L12 2z"/></svg>`;
  }
  if (type === 'Support') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.5-9-9.5C1.5 7.5 4.5 4 8 4c2 0 3.4 1 4 2.3C12.6 5 14 4 16 4c3.5 0 6.5 3.5 5 7.5-2 5-9 9.5-9 9.5z"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>`;
}

function buildItemSvg(itemName) {
  const lower = String(itemName || '').toLowerCase();
  if (lower.includes('boots') || lower.includes('shoes')) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h5v8l6 2v4H6V4z"/></svg>`;
  }
  if (lower.includes('flask')) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>`;
  }
  if (lower.includes('glaive') || lower.includes('wand') || lower.includes('crystal')) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ec4899" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.5 5.5L20 10l-5.5 2.5L12 18l-2.5-5.5L4 10l5.5-2.5L12 2z"/><path d="M12 18v4"/></svg>`;
  }
  if (lower.includes('shield') || lower.includes('cuirass') || lower.includes('helmet') || lower.includes('immortality')) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5L20.5 9.5 9 21H3v-6L14.5 3.5z"/></svg>`;
}

function buildTalentSvg(talentName, isCore) {
  const lower = String(talentName || '').toLowerCase();
  const color = isCore ? '#f59e0b' : '#5eead4';

  // Талант Inspire (-5% перезарядки навыков) — песочные часы/таймер
  if (lower === 'inspire') {
    return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12M6 22h12M7 2v4l5 5 5-5V2M7 22v-4l5-5 5 5v4"/></svg>`;
  }

  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9 12 2"/></svg>`;
}

export function renderItemColumn(itemName) {
  const url = ITEM_ICON_URLS[itemName];
  const svgFallback = buildItemSvg(itemName);

  const iconHtml = url
    ? `
      <div class="build-icon-box">
        <img
          src="${escapeHtml(url)}"
          alt="${escapeHtml(itemName)}"
          referrerpolicy="no-referrer"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        >
        <span class="build-icon-fallback" style="display:none">${svgFallback}</span>
      </div>
    `
    : `
      <div class="build-icon-box">
        <span class="build-icon-fallback" style="display:flex">${svgFallback}</span>
      </div>
    `;

  return `
    <div class="item-col" title="${escapeHtml(itemName)}">
      ${iconHtml}
      <div class="item-col-name">${escapeHtml(itemName)}</div>
    </div>
  `;
}

export function renderSpellColumn(spellName) {
  const url = SPELL_ICON_URLS[spellName];
  const svgFallback = buildCrestSvg(spellName, 24);

  const iconHtml = url
    ? `
      <div class="build-icon-box">
        <img
          src="${escapeHtml(url)}"
          alt="${escapeHtml(spellName)}"
          referrerpolicy="no-referrer"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        >
        <span class="build-icon-fallback" style="display:none">${svgFallback}</span>
      </div>
    `
    : `
      <div class="build-icon-box">
        <span class="build-icon-fallback" style="display:flex">${svgFallback}</span>
      </div>
    `;

  return `
    <div class="spell-col">
      ${iconHtml}
      <strong style="font-size:0.9rem;">${escapeHtml(spellName)}</strong>
    </div>
  `;
}

export function renderEmblemOrbital(emblems) {
  const emblemSet = emblems?.set || '—';
  const talents = Array.isArray(emblems?.talents) ? emblems.talents : [];
  const styleInfo = EMBLEM_STYLES[emblemSet] || { color: '#38bdf8' };
  const emblemUrl = EMBLEM_ICON_URLS[emblemSet] || EMBLEM_ICON_URLS[`${emblemSet} Emblem`];
  const emblemFallback = buildCrestSvg(emblemSet, 28);

  const centerContent = emblemUrl
    ? `
      <img
        src="${escapeHtml(emblemUrl)}"
        alt="${escapeHtml(emblemSet)}"
        referrerpolicy="no-referrer"
        style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
      >
      <span class="build-icon-fallback" style="display:none">${emblemFallback}</span>
    `
    : emblemFallback;

  const talentNodes = [0, 1, 2]
    .map((idx) => {
      const tName = talents[idx];
      if (!tName) return '';
      const isCore = idx === 2;
      const normalizedTalentKey = String(tName).trim().toLowerCase();
      const tUrl = TALENT_ICON_URLS[normalizedTalentKey];
      const tSvg = buildTalentSvg(tName, isCore);

      return `
        <div class="orbit-talent t${idx + 1}" title="${escapeHtml(tName)}">
          ${
            tUrl
              ? `
                <img
                  src="${escapeHtml(tUrl)}"
                  alt="${escapeHtml(tName)}"
                  referrerpolicy="no-referrer"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                >
                <span class="build-icon-fallback" style="display:none">${tSvg}</span>
              `
              : `<span class="build-icon-fallback" style="display:flex">${tSvg}</span>`
          }
        </div>
      `;
    })
    .join('');

  return `
    <div class="emblem-orbit">
      <div class="orbit-ring"></div>
      <div class="orbit-center" style="border-color:${styleInfo.color};overflow:hidden;" title="Эмблема: ${escapeHtml(emblemSet)}">
        ${centerContent}
      </div>
      ${talentNodes}
    </div>
    <div class="emblem-set-title">${escapeHtml(emblemSet)}</div>
    <div class="emblem-talents-caption">
      ${talents
        .map((t, idx) => `<span class="badge ${idx === 2 ? 'badge-gold' : ''}" style="font-size:0.7rem;">${escapeHtml(t)}</span>`)
        .join('')}
    </div>
  `;
}