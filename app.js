/* Моя Ёлка — зимняя сказка. Фронтенд без зависимостей. */
const tg = (window.Telegram && window.Telegram.WebApp) || null;
if (tg) { try { tg.ready(); tg.expand(); if (tg.setHeaderColor) tg.setHeaderColor('#081231'); } catch (e) {} }

const $ = (sel, root = document) => root.querySelector(sel);
const card = $('#cardContent');
const ornLayer = $('#ornLayer');
const decorLayer = $('#decorLayer');
const treeSvg = $('#treeSvg');
const modal = $('#modal');
const modalContent = $('#modalContent');

const S = {
  view: 'landing',
  questions: null,
  size: 10,
  ownerName: '',
  playerName: '',
  quiz: null,
  table: null,
  game: null,
  gameId: null,
  playResult: null,
  quizLocked: false,
  lastGameId: localStorage.getItem('yolka_last_game') || null,
  profile: { uid: '', outfits: [], balls: [], gifts: [], active_outfit: 'classic' },
  customDraft: [], envelopeWish: '', lastStats: null, inbox: [], recipients: [], envTo: '', wishResult: '', wishDraft: { text: '', from: '', to: '' }, wishGift: '',
  playBallStyle: 'classic',
  products: null,
  previewOutfit: null,
  decorMode: false,
  decorDraft: [],
  decorToy: 'ball_red',
  snowColor: '#ef476f',
  snowEraser: false,
  snowBrush: 8,
  modalTab: 'players',
};

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const OUTFIT_LIST = [
  { id: 'classic', name: 'Зимняя сказка', hint: 'снег и луна', c1: '#3cc98a', c2: '#14684a', price: 0 },
  { id: 'candy', name: 'Пряничная сказка', hint: 'леденцы и пряники', c1: '#4fd88c', c2: '#7a2c3a', price: 0 },
  { id: 'santa', name: 'Дед Мороз летит', hint: 'сани с оленями', c1: '#e85858', c2: '#8f1d2c', price: 0 },
  { id: 'aurora', name: 'Северное сияние', hint: 'сияющие сосульки', c1: '#4fe3d0', c2: '#176c9a', price: 25 },
  { id: 'royal', name: 'Королевский салют', hint: 'сваги, корона, салют', c1: '#c04364', c2: '#4d0f27', price: 35 },
  { id: 'neon', name: 'Неоновый космос', hint: 'неон, орбита, космос', c1: '#2a7bff', c2: '#141a5e', price: 20 },
  { id: 'ice', name: 'Парад планет', hint: 'кристаллы и планеты', c1: '#d9f4ff', c2: '#6aa7d4', price: 30 },
];
const BALL_STYLES = [
  { id: 'classic', name: 'Классика', price: 0 },
  { id: 'gold', name: 'Золотой', price: 0 },
  { id: 'striped', name: 'Леденец', price: 0 },
  { id: 'aurora', name: 'Сияние', price: 8 },
  { id: 'neon', name: 'Неон', price: 10 },
  { id: 'crystal', name: 'Хрусталь', price: 12 },
  { id: 'royal', name: 'Корона', price: 12 },
  { id: 'galaxy', name: 'Галактика', price: 14 },
];
const TOY_LIST = [
  { id: 'ball_red', name: 'Шар', emoji: '🔴' },
  { id: 'ball_blue', name: 'Шар', emoji: '🔵' },
  { id: 'ball_gold', name: 'Шар', emoji: '🟡' },
  { id: 'bell', name: 'Колокол', emoji: '🔔' },
  { id: 'star', name: 'Звезда', emoji: '⭐' },
  { id: 'candy', name: 'Леденец', emoji: '🍭' },
  { id: 'snowflake', name: 'Снежинка', emoji: '❄️' },
  { id: 'heart', name: 'Сердечко', emoji: '💖' },
  { id: 'cone', name: 'Шишка', emoji: '🌰' },
];

/* ---------- утилиты ---------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pad(n) { return String(n).padStart(2, '0'); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function fmtReveal(iso) {
  const d = iso ? new Date(iso) : new Date(new Date().getFullYear(), 11, 31, 22, 0, 0);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} в ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
function setSubpage(on) { document.body.classList.toggle('subpage', !!on); }
function setCard(html) {
  card.innerHTML = html;
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
}
function getUid() {
  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id) return 'tg:' + tg.initDataUnsafe.user.id;
  let u = localStorage.getItem('yolka_uid');
  if (!u) { u = 'web_' + Math.random().toString(36).slice(2, 10); localStorage.setItem('yolka_uid', u); }
  return u;
}
function userFirstName() {
  return (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && (tg.initDataUnsafe.user.first_name || tg.initDataUnsafe.user.username)) || '';
}

let API_BASE = String(window.YOLKA_API || '').replace(/\/+$/, '');
async function refreshApiBase() {
  const getTxt = async (url, opts) => { const r = await fetch(url, opts); return r.ok ? r : null; };
  try {
    const r = await getTxt('https://api.github.com/repos/tiltowka/moya-yolka/contents/config.js?t=' + Date.now(), { cache: 'no-store' });
    if (r) { const j = await r.json(); const txt = atob((j.content || '').replace(/\s/g, '')); const m = txt.match(/YOLKA_API\s*=\s*"([^"]+)"/); if (m && m[1]) { API_BASE = m[1].replace(/\/+$/, ''); return; } }
  } catch (e) {}
  try {
    const r = await getTxt('https://raw.githubusercontent.com/tiltowka/moya-yolka/main/config.js?t=' + Date.now(), { cache: 'no-store' });
    if (r) { const txt = await r.text(); const m = txt.match(/YOLKA_API\s*=\s*"([^"]+)"/); if (m && m[1]) API_BASE = m[1].replace(/\/+$/, ''); }
  } catch (e) {}
}
async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (tg && tg.initData) headers['X-Init-Data'] = tg.initData;
  const res = await fetch(API_BASE + path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`);
  return data;
}

/* ---------- звук ---------- */
let audioCtx = null;
let soundOn = localStorage.getItem('yolka_sound') !== '0';
function chime(freq = 700, dur = 0.07, vol = 0.035) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}
function syncSoundBtn() { const b = $('#btnSound'); if (b) b.textContent = soundOn ? '🔊' : '🔇'; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button');
  if (b && !b.disabled) chime(620 + Math.random() * 140, 0.06, 0.026);
});

/* ---------- тост ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- фон: звёзды и снег ---------- */
function initStars() {
  const box = $('#stars');
  const n = window.innerWidth < 700 ? 45 : 85;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const big = Math.random() < 0.14;
    if (big) s.classList.add('big');
    s.style.left = (Math.random() * 100).toFixed(2) + '%';
    s.style.top = (Math.random() * 78).toFixed(2) + '%';
    s.style.setProperty('--tw', (1.8 + Math.random() * 3.2).toFixed(2) + 's');
    s.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's');
    s.style.opacity = (0.4 + Math.random() * 0.5).toFixed(2);
    box.appendChild(s);
  }
}
function initSnow() {
  const box = $('#snow');
  const n = window.innerWidth < 700 ? 26 : 46;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const size = (1.5 + Math.random() * 2.6).toFixed(1);
    s.style.left = (Math.random() * 100).toFixed(2) + '%';
    s.style.width = size + 'px';
    s.style.height = size + 'px';
    s.style.setProperty('--dr', (17 + Math.random() * 18).toFixed(1) + 's');
    s.style.setProperty('--d1', (-Math.random() * 5).toFixed(2) + 's');
    s.style.setProperty('--d2', (-Math.random() * 25).toFixed(2) + 's');
    s.style.setProperty('--tw', (2.4 + Math.random() * 3.5).toFixed(2) + 's');
    box.appendChild(s);
  }
}

/* ---------- SVG-сцена: ёлка, подарки, снеговик ---------- */
function starPts(cx, cy, R, r, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = -Math.PI / 2 + i * Math.PI / n;
    pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
  }
  return pts.join(' ');
}

const GIFTS = [
  { id: 'hearts', name: 'Сердечки', emoji: '❤️', price: 0, hint: 'стайка сердечек вылетает из конверта' },
  { id: 'sparks', name: 'Огоньки', emoji: '✨', price: 0, hint: 'золотые огоньки и звёздный дождь' },
  { id: 'starfall', name: 'Звёздный салют', emoji: '🎆', price: 20, hint: 'салют из звёзд, сердечек и огней' },
];
const WISHES = [
  'Пусть Новый год принесёт больше поводов для смеха, тёплых встреч и вкусных мандаринов!',
  'Загадай самое смелое желание — в этом году оно точно сбудется ✨',
  'Пусть дома будет уютно, на столе вкусно, а рядом — самые любимые люди.',
  'Пусть каждый день нового года будет чуточку волшебнее предыдущего 🎄',
  'Счастья, здоровья и чтобы всё задуманное собралось под одной ёлкой!',
];
function envelopeSvgMarkup() {
  return `
    <ellipse cx="100" cy="151" rx="80" ry="10" fill="rgba(0,8,25,.3)"/>
    <g>
      <rect x="52" y="12" width="96" height="88" rx="8" fill="#fffdf5" stroke="#e2caa0" stroke-width="2"/>
      <path d="M64 40 L100 20 L136 40" fill="none" stroke="#2f8f5b" stroke-width="4" stroke-linejoin="round"/>
      <path d="M100 21 L100 44" stroke="#8a5a2b" stroke-width="3"/>
      <polygon points="100,48 103.6,57.5 114,58 106,64.5 108.6,74.5 100,69 91.4,74.5 94,64.5 86,58 96.4,57.5" fill="#ffd166" stroke="#c9921c" stroke-width="1"/>
      <path d="M75 80 h50 M84 88 h32" stroke="#e6d5b2" stroke-width="3" stroke-linecap="round"/>
    </g>
    <rect x="18" y="58" width="164" height="88" rx="10" fill="#f7e3bf" stroke="#d9b97f" stroke-width="2.5"/>
    <path d="M22 66 L100 112 L178 66" fill="none" stroke="#d9b97f" stroke-width="3" stroke-linejoin="round"/>
    <path d="M21 143 L79 101 M179 143 L121 101" stroke="#e3c793" stroke-width="2.5"/>
    <path d="M100 74 L124 104 L100 146 L76 104 Z" fill="#ef476f" opacity=".92"/>
    <path d="M100 84 L116 104 L100 134 L84 104 Z" fill="#ff7a8a" opacity=".62"/>
    <circle cx="100" cy="106" r="15" fill="#d64242" stroke="#a92f2f" stroke-width="2"/>
    <path d="M100 113 C93 107 93 101 97 100 C99 99.5 100 101 100 102 C100 101 101 99.5 103 100 C107 101 107 107 100 113 Z" fill="#ffe1e6"/>
    <g transform="rotate(16 154 108)"><rect x="146" y="92" width="24" height="32" rx="4" fill="#ffd166" stroke="#c9921c" stroke-width="1.5"/><circle cx="158" cy="100" r="3" fill="#fff4dc"/><path d="M154 110 L158 115 L162 110" fill="none" stroke="#a92f2f" stroke-width="2"/></g>
    <g fill="#fff" opacity=".8"><circle cx="34" cy="46" r="2"/><circle cx="170" cy="40" r="1.6"/><circle cx="150" cy="24" r="1.4"/></g>`;
}
function envelopeSVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160">${envelopeSvgMarkup()}</svg>`;
}
function renderEnvelope() {
  const slot = document.getElementById('envelopeSlot');
  if (!slot) return;
  slot.innerHTML = `<ellipse cx="482" cy="629" rx="86" ry="8" fill="rgba(0,8,25,.28)"/>
    <g transform="translate(392,476) scale(.92)"><g class="env-bob">${envelopeSvgMarkup()}<rect x="0" y="0" width="200" height="160" fill="transparent"/></g></g>`;
}

function giftsSvg() {
  return `
    <ellipse cx="250" cy="626" rx="165" ry="13" fill="rgba(0,8,25,.35)"/>
    <g>
      <rect x="100" y="566" width="44" height="38" rx="3" fill="#1f9d86"/>
      <rect x="96" y="558" width="52" height="12" rx="3" fill="#2bb9a0"/>
      <rect x="118" y="558" width="8" height="46" fill="#ffd166"/>
      <rect x="96" y="577" width="52" height="7" fill="#ffd166"/>
      <circle cx="116" cy="554" r="6" fill="#ffd166"/><circle cx="128" cy="554" r="6" fill="#ffd166"/>
    </g>
    <g>
      <rect x="146" y="544" width="86" height="64" rx="4" fill="#d64545"/>
      <rect x="140" y="534" width="98" height="18" rx="4" fill="#e25858"/>
      <rect x="180" y="534" width="14" height="74" fill="#f7c948"/>
      <rect x="140" y="562" width="98" height="11" fill="#f7c948"/>
      <circle cx="177" cy="528" r="9" fill="#f7c948"/><circle cx="201" cy="528" r="9" fill="#f7c948"/>
      <circle cx="189" cy="529" r="6" fill="#e0a927"/>
    </g>
    <g>
      <rect x="216" y="578" width="48" height="36" rx="4" fill="#f4a93c"/>
      <rect x="212" y="570" width="56" height="12" rx="3" fill="#ffbe55"/>
      <rect x="236" y="570" width="8" height="44" fill="#fff1c9"/>
      <rect x="212" y="590" width="56" height="6" fill="#fff1c9"/>
      <circle cx="232" cy="566" r="6" fill="#fff1c9"/><circle cx="246" cy="566" r="6" fill="#fff1c9"/>
    </g>
    <g>
      <rect x="276" y="554" width="80" height="60" rx="4" fill="#2f5fbf"/>
      <rect x="270" y="545" width="92" height="16" rx="4" fill="#3f73d8"/>
      <rect x="310" y="545" width="12" height="69" fill="#f7c948"/>
      <rect x="270" y="571" width="92" height="10" fill="#f7c948"/>
      <circle cx="306" cy="540" r="8" fill="#f7c948"/><circle cx="326" cy="540" r="8" fill="#f7c948"/>
      <circle cx="316" cy="541" r="5" fill="#e0a927"/>
    </g>
  `;
}

function buildScene() {
  const CX = 250;
  const tiers = [
    { a: 90, b: 160, w: 42, r: 16 }, { a: 128, b: 208, w: 58, r: 18 }, { a: 172, b: 258, w: 74, r: 20 },
    { a: 218, b: 312, w: 92, r: 22 }, { a: 268, b: 370, w: 110, r: 24 }, { a: 322, b: 434, w: 130, r: 26 },
    { a: 380, b: 500, w: 150, r: 28 }, { a: 440, b: 574, w: 176, r: 31 },
  ];
        const ground = `<ellipse cx="255" cy="630" rx="235" ry="9" fill="rgba(70,120,170,.22)"/><ellipse cx="255" cy="628" rx="185" ry="6" fill="rgba(30,70,110,.16)"/>`;
  const tree = `<g transform="translate(-64,25) scale(1.15,0.92)">${window.TREE_REAL_SVG || ''}</g>`;
  let sparkles = '';
  const sp = [[CX - 140, 170], [CX + 150, 235], [CX - 186, 335], [CX + 196, 420], [CX - 214, 505], [CX + 218, 548], [CX - 52, 82], [CX + 88, 128], [CX - 208, 250], [CX + 212, 330]];
  sp.forEach((pt, i) => { sparkles += `<path d="M${pt[0]} ${pt[1] - 6} L${pt[0] + 1.6} ${pt[1] - 1.6} L${pt[0] + 6} ${pt[1]} L${pt[0] + 1.6} ${pt[1] + 1.6} L${pt[0]} ${pt[1] + 6} L${pt[0] - 1.6} ${pt[1] + 1.6} L${pt[0] - 6} ${pt[1]} L${pt[0] - 1.6} ${pt[1] - 1.6} Z" fill="#fff" opacity=".8" class="sparkle" style="animation-delay:-${(i * 0.4).toFixed(1)}s"/>`; });
  document.getElementById('treeShape').innerHTML = ground + tree;
  document.getElementById('treeSnow').innerHTML = '';
  document.getElementById('treeLights').innerHTML = '';
  document.getElementById('starLayer').innerHTML = '';
  document.getElementById('staticOrns').innerHTML = sparkles;
  document.getElementById('themeExtras').innerHTML = buildThemeExtras(CX, tiers);
  document.getElementById('giftsLayer').innerHTML = giftsSvg();
  renderEnvelope();
  renderDecor((S.game && S.game.decor) || S.decorDraft || []);
}

function buildThemeExtras(CX, tiers) {
  const snowflake = (x, y, r, col, cls = '') => {
    let s = `<g class="${cls}">`;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3;
      const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      s += `<line x1="${(x - dx).toFixed(1)}" y1="${(y - dy).toFixed(1)}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy).toFixed(1)}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      for (const sgn of [-1, 1]) {
        const bx = x + sgn * dx * 0.62, by = y + sgn * dy * 0.62;
        for (const da of [-0.7, 0.7]) {
          const a2 = a + (sgn > 0 ? 0 : Math.PI) + da;
          s += `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx + Math.cos(a2) * r * 0.34).toFixed(1)}" y2="${(by + Math.sin(a2) * r * 0.34).toFixed(1)}" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>`;
        }
      }
    }
    s += `<circle cx="${x}" cy="${y}" r="${(r * 0.16).toFixed(1)}" fill="${col}"/></g>`;
    return s;
  };
  const bow = (x, y, col = '#ef476f') => `<g><path d="M${x} ${y} L${x - 12} ${y - 7} L${x - 12} ${y + 7} Z" fill="${col}"/><path d="M${x} ${y} L${x + 12} ${y - 7} L${x + 12} ${y + 7} Z" fill="${col}"/><circle cx="${x}" cy="${y}" r="3.4" fill="#ffd166"/><path d="M${x - 2} ${y + 3} L${x - 5} ${y + 15} M${x + 2} ${y + 3} L${x + 5} ${y + 15}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/></g>`;
  const candyCane = (x, y, h = 26, flip = 1) => {
    const d = `M${x} ${y} L${x} ${y + h} Q${x} ${y + h + 9} ${x + flip * 8} ${y + h + 9} Q${x + flip * 14} ${y + h + 8} ${x + flip * 14} ${y + h}`;
    return `<g><path d="${d}" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ef476f" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="6 6"/><path d="${d}" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="0 12" opacity=".2"/></g>`;
  };
  const ginger = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><circle cx="0" cy="-11" r="7.5" fill="#b5703b"/><rect x="-8" y="-4" width="16" height="17" rx="7" fill="#b5703b"/><path d="M-7 2 L-17 -2 M7 2 L17 -2 M-5 12 L-11 21 M5 12 L11 21" stroke="#b5703b" stroke-width="5.5" stroke-linecap="round"/><circle cx="-2.6" cy="-12" r="1.3" fill="#fff"/><circle cx="2.6" cy="-12" r="1.3" fill="#fff"/><path d="M-3 -8 Q0 -5.5 3 -8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="0" cy="2" r="1.7" fill="#fff"/><circle cx="0" cy="8" r="1.7" fill="#fff"/></g>`;

  // AURORA: мерцающие сосульки-гирлянды и снежинки
  let aurora = '';
  for (let i = 2; i < tiers.length; i++) {
    const t = tiers[i];
    for (const f of [-0.7, -0.3, 0.12, 0.52]) {
      const x = CX + t.w * f, y = t.b - t.r * 0.2;
      const len = 18 + ((i + Math.round(f * 10)) % 3) * 11;
      aurora += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + len).toFixed(1)}" stroke="rgba(160,255,245,.5)" stroke-width="1.6"/>`;
      for (let b = 1; b <= 3; b++) {
        const cls = 'lt' + (1 + ((b + i) % 3 === 0 ? 3 : 1));
        aurora += `<circle cx="${x.toFixed(1)}" cy="${(y + b * len / 3.4 + 3).toFixed(1)}" r="3.2" filter="url(#softGlow)" class="${cls} tex-blk" style="animation-delay:-${(b * 0.4 + i * 0.2).toFixed(1)}s"/>`;
      }
    }
  }
  [[CX - 112, 180, 10], [CX + 120, 228, 12], [CX - 146, 326, 11], [CX + 158, 404, 13], [CX - 176, 504, 11], [CX + 178, 552, 10]].forEach((p, i) => { aurora += snowflake(p[0], p[1], p[2], '#d6fbff', 'tex-spin'); });

  // ROYAL: золотые сваги, корона, золотые шары
  let royal = `<g filter="url(#softGlow)"><path d="M${CX - 26} 36 L${CX - 31} 10 L${CX - 12} 24 L${CX} 4 L${CX + 12} 24 L${CX + 31} 10 L${CX + 26} 36 Z" fill="url(#goldBall)" stroke="#c9921c" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${CX - 31}" cy="9" r="3.4" fill="#ef476f"/><circle cx="${CX}" cy="3" r="3.8" fill="#ef476f"/><circle cx="${CX + 31}" cy="9" r="3.4" fill="#ef476f"/><rect x="${CX - 27}" y="34" width="54" height="6" rx="3" fill="#ffd166" stroke="#c9921c" stroke-width="1"/></g>`;
  for (let i = 2; i < tiers.length; i++) {
    const t = tiers[i];
    const y = t.b - t.r * 1.95;
    for (const side of [-1, 1]) {
      const xa = CX + side * t.w * 0.16, xb = CX + side * t.w * 0.72 + side * 10;
      const mx = (xa + xb) / 2, my = y + 16;
      royal += `<path d="M${xa.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${xb.toFixed(1)} ${(y - 6).toFixed(1)}" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round" opacity=".9"/><circle cx="${xb.toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="3.6" fill="#ffd166"/><circle cx="${mx.toFixed(1)}" cy="${(my - 1).toFixed(1)}" r="3" fill="#ffe9a8"/>`;
    }
  }

  // NEON: неоновые контуры, орбита, звёзды
  let neon = '';
  for (let i = 1; i < tiers.length; i++) {
    const t = tiers[i];
    const col = i % 2 === 0 ? '#3df5ff' : '#ff4fd8';
    const d = `M${CX} ${t.a} C${CX - t.w * 0.36} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX - t.w * 0.84} ${t.b - 54} ${CX - t.w} ${t.b - 14} L${CX + t.w} ${t.b - 14} C${CX + t.w * 0.84} ${t.b - 54} ${CX + t.w * 0.36} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX} ${t.a} Z`;
    neon += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" opacity=".8" filter="url(#softGlow)" class="tex-blk" style="animation-delay:-${(i * 0.3).toFixed(1)}s"/>`;
  }
  neon += `<ellipse cx="${CX}" cy="372" rx="212" ry="64" fill="none" stroke="#ff4fd8" stroke-width="2.6" opacity=".55" filter="url(#softGlow)" transform="rotate(-11 ${CX} 372)"/><circle cx="${CX + 204}" cy="330" r="7" fill="#3df5ff" filter="url(#softGlow)"/><circle cx="${CX - 196}" cy="412" r="4.5" fill="#ff4fd8" filter="url(#softGlow)"/>`;
  [[CX - 130, 180, 9, '#3df5ff'], [CX + 138, 250, 10, '#ff4fd8'], [CX - 160, 340, 8, '#c8ff4d'], [CX + 170, 452, 9, '#3df5ff'], [CX - 186, 522, 8, '#ff4fd8']].forEach((p, i) => {
    neon += `<path d="M${p[0]} ${p[1] - p[2]} L${p[0] + 2} ${p[1] - 2} L${p[0] + p[2]} ${p[1]} L${p[0] + 2} ${p[1] + 2} L${p[0]} ${p[1] + p[2]} L${p[0] - 2} ${p[1] + 2} L${p[0] - p[2]} ${p[1]} L${p[0] - 2} ${p[1] - 2} Z" fill="${p[3]}" filter="url(#softGlow)" class="tex-blk" style="animation-delay:-${(i * 0.5).toFixed(1)}s"/>`;
  });

  // ICE: хрустальные сосульки, снежинки, кристаллы
  let ice = '';
  for (let i = 2; i < tiers.length; i++) {
    const t = tiers[i];
    for (const f of [-0.52, -0.2, 0.14, 0.48]) {
      const x = CX + t.w * f, y = t.b - t.r * 0.15;
      const len = 16 + ((i + Math.round(Math.abs(f) * 10)) % 3) * 10;
      ice += `<polygon points="${x.toFixed(1)},${y.toFixed(1)} ${(x + 4).toFixed(1)},${(y + 7).toFixed(1)} ${x.toFixed(1)},${(y + len).toFixed(1)} ${(x - 4).toFixed(1)},${(y + 7).toFixed(1)}" fill="url(#crystalBall)" stroke="#bfe9ff" stroke-width="1" opacity=".92"/>`;
    }
  }
  [[CX - 118, 168, 12], [CX + 122, 240, 12], [CX - 154, 340, 13], [CX + 164, 430, 13], [CX - 186, 520, 12], [CX + 186, 558, 11]].forEach(p => { ice += snowflake(p[0], p[1], p[2], '#e8fbff', 'tex-spin'); });
  [[CX - 130, 270], [CX + 134, 340], [CX - 106, 420], [CX + 96, 510]].forEach((p, i) => { ice += `<path d="M${p[0]} ${p[1] - 11} L${p[0] + 8} ${p[1] - 2} L${p[0] + 5} ${p[1] + 10} L${p[0]} ${p[1] + 14} L${p[0] - 5} ${p[1] + 10} L${p[0] - 8} ${p[1] - 2} Z" fill="url(#crystalBall)" stroke="#dff6ff" stroke-width="1.3" opacity=".9" class="tex-blk" style="animation-delay:-${(i * 0.6).toFixed(1)}s"/>`; });

  // CANDY: леденцы, пряники, карамельные трости (бесплатный наряд!)
  let candy = '';
  for (let i = 2; i < tiers.length; i++) {
    const t = tiers[i];
    const side = i % 2 === 0 ? 1 : -1;
    candy += candyCane(CX + side * (t.w * 0.74), t.b - t.r * 1.5, 26, side);
    const ox = CX - side * t.w * 0.36, oy = t.a + (t.b - t.a) * 0.53;
  }
  candy += ginger(CX - 116, 372, 1.05) + ginger(CX + 118, 292, 0.95) + ginger(CX - 86, 220, 0.85);
  [[CX - 128, 206], [CX + 136, 380], [CX - 150, 470], [CX + 156, 506]].forEach((p, i) => { candy += bow(p[0], p[1], i % 2 ? '#ef476f' : '#ffd166'); });

  // SANTA: банты и колокольчики
  let santa = '';
  for (let i = 2; i < tiers.length; i++) {
    const t = tiers[i];
    const side = i % 2 === 0 ? -1 : 1;
    santa += bow(CX + side * t.w * 0.5, t.b - t.r * 2.1, i % 2 ? '#ef476f' : '#ffd166');
    const bx = CX - side * t.w * 0.34, by = t.a + (t.b - t.a) * 0.56;
    santa += `<g transform="translate(${bx.toFixed(1)},${by.toFixed(1)})"><path d="M-6 4 Q-6 -7 0 -9 Q6 -7 6 4 Z" fill="url(#goldBall)" stroke="#c9921c" stroke-width="1.2"/><circle cx="0" cy="6" r="2.6" fill="#c9921c"/><rect x="-2" y="-12" width="4" height="4" rx="2" fill="#c9921c"/></g>`;
  }

  // CLASSIC: лёгкие золотые звёздочки
  let classic = '';
  [[CX - 128, 246], [CX + 144, 358], [CX - 122, 460], [CX + 132, 540]].forEach((p, i) => { classic += `<path d="M${p[0]} ${p[1] - 8} L${p[0] + 2} ${p[1] - 2} L${p[0] + 8} ${p[1]} L${p[0] + 2} ${p[1] + 2} L${p[0]} ${p[1] + 8} L${p[0] - 2} ${p[1] + 2} L${p[0] - 8} ${p[1]} L${p[0] - 2} ${p[1] - 2} Z" fill="#ffe9a8" opacity=".6" class="tex-blk" style="animation-delay:-${(i * 0.7).toFixed(1)}s"/>`; });

  return `<g class="tex tex-classic">${classic}</g><g class="tex tex-santa">${santa}</g><g class="tex tex-candy">${candy}</g><g class="tex tex-aurora">${aurora}</g><g class="tex tex-royal">${royal}</g><g class="tex tex-neon">${neon}</g><g class="tex tex-ice">${ice}</g>`;
}

/* ---------- друзья-шарики ---------- */
function ballOrnamentSvg(x, y, style, color, anim, title) {
  const cls = anim ? ` class="${anim}"` : '';
  const cap = `<line x1="${x}" y1="${y - 24}" x2="${x}" y2="${y - 18}" stroke="#d9b45a" stroke-width="2.2"/><rect x="${x - 3.4}" y="${y - 17}" width="6.8" height="4.6" rx="2" fill="#e0c07a"/>`;
  const titleEl = title ? `<title>${esc(title)}</title>` : '';
  switch (style) {
    case 'gold':
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="13" fill="url(#goldBall)" stroke="rgba(150,90,0,.4)" stroke-width="1.4"/><path d="M${x - 7} ${y - 4} L${x - 3} ${y - 9} L${x + 1} ${y - 5} L${x + 5} ${y - 10} L${x + 8} ${y - 5}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>${titleEl}</g>`;
    case 'striped':
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="#ef476f" stroke-width="4.5" stroke-dasharray="7 5.5"/><circle cx="${x - 4}" cy="${y - 4}" r="2.6" fill="#fff" opacity=".9"/>${titleEl}</g>`;
    case 'aurora':
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="15" fill="url(#auroraBall)" opacity=".35" filter="url(#softGlow)" class="tex-blk"/><circle cx="${x}" cy="${y}" r="12.5" fill="url(#auroraBall)" stroke="rgba(160,255,240,.65)" stroke-width="1.4"/><ellipse cx="${x - 4}" cy="${y - 4.5}" rx="4" ry="2.4" fill="#fff" opacity=".55" transform="rotate(-28 ${x - 4} ${y - 4.5})"/>${titleEl}</g>`;
    case 'neon':
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="14.5" fill="none" stroke="#3df5ff" stroke-width="2" opacity=".7" filter="url(#softGlow)" class="tex-blk"/><circle cx="${x}" cy="${y}" r="11.5" fill="url(#neonBall)" stroke="#ff4fd8" stroke-width="2"/><circle cx="${x - 3.5}" cy="${y - 3.5}" r="2.6" fill="#fff" opacity=".8"/>${titleEl}</g>`;
    case 'crystal': {
      const poly = `${x},${y - 15} ${x + 10},${y - 5} ${x + 7},${y + 13} ${x},${y + 17} ${x - 7},${y + 13} ${x - 10},${y - 5}`;
      return `<g${cls}>${cap}<polygon points="${poly}" fill="url(#crystalBall)" stroke="#a8dcff" stroke-width="1.5"/><path d="M${x} ${y - 15} L${x} ${y + 17} M${x - 10} ${y - 5} L${x + 10} ${y - 5} M${x - 7} ${y + 13} L${x + 7} ${y + 13}" stroke="#fff" stroke-width="1.2" opacity=".65" fill="none"/>${titleEl}</g>`;
    }
    case 'royal':
      return `<g${cls}>${cap}<path d="M${x - 8} ${y - 12} L${x - 6} ${y - 21} L${x - 2} ${y - 15} L${x} ${y - 23} L${x + 2} ${y - 15} L${x + 6} ${y - 21} L${x + 8} ${y - 12} Z" fill="#ffd166" stroke="#c9921c" stroke-width="1.2"/><circle cx="${x - 7}" cy="${y - 21}" r="2" fill="#ef476f"/><circle cx="${x}" cy="${y - 23}" r="2" fill="#ef476f"/><circle cx="${x + 7}" cy="${y - 21}" r="2" fill="#ef476f"/><circle cx="${x}" cy="${y}" r="12.5" fill="url(#goldBall)" stroke="#b87a10" stroke-width="1.5"/><path d="M${x - 8} ${y + 2} Q${x} ${y + 10} ${x + 8} ${y + 2}" fill="none" stroke="#ef476f" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><line x1="${x}" y1="${y + 13}" x2="${x}" y2="${y + 20}" stroke="#ffd166" stroke-width="2.4"/><circle cx="${x}" cy="${y + 21}" r="2.6" fill="#ffd166"/>${titleEl}</g>`;
    case 'galaxy':
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="15" fill="#8b6cff" opacity=".25" filter="url(#softGlow)" class="tex-blk"/><circle cx="${x}" cy="${y}" r="12.5" fill="url(#galaxyBall)" stroke="rgba(200,170,255,.65)" stroke-width="1.3"/><circle cx="${x - 4}" cy="${y - 4}" r="1.5" fill="#fff"/><circle cx="${x + 5}" cy="${y - 1}" r="1.1" fill="#fff"/><circle cx="${x}" cy="${y + 6}" r="1.3" fill="#ffe9ff"/><circle cx="${x - 6}" cy="${y + 3}" r="1" fill="#fff" opacity=".8"/><ellipse cx="${x}" cy="${y}" rx="16" ry="4.6" fill="none" stroke="#ffd9ff" stroke-width="1.3" opacity=".55" transform="rotate(-24 ${x} ${y})"/>${titleEl}</g>`;
    default:
      return `<g${cls}>${cap}<circle cx="${x}" cy="${y}" r="11.5" fill="${esc(color)}" stroke="rgba(0,0,0,.28)" stroke-width="1.5"/><circle cx="${x - 3.8}" cy="${y - 3.8}" r="3.1" fill="#fff" opacity=".55"/>${titleEl}</g>`;
  }
}
function renderOrnaments(ors, animateLast = false) {
  if (!ors || !ors.length) { ornLayer.innerHTML = ''; return; }
  ornLayer.innerHTML = ors.map((o, i) => ballOrnamentSvg(o.x, o.y, o.style || 'classic', o.color, (animateLast && i === ors.length - 1) ? 'orn-pop' : '', `${o.name} — ${o.score} из ${o.total}`)).join('');
}
function miniBallSvg(style) {
  return `<svg viewBox="0 0 44 54" aria-hidden="true">${ballOrnamentSvg(22, 29, style, '#ef476f', '', '')}</svg>`;
}

/* ---------- игрушки на ёлке (конструктор) ---------- */
function toySvg(t, x, y, cls = '') {
  const g = cls ? ` class="${cls}"` : '';
  switch (t) {
    case 'ball_red': return ballToy(x, y, '#ef476f', g);
    case 'ball_blue': return ballToy(x, y, '#4cc9f0', g);
    case 'ball_gold': return ballToy(x, y, '#ffd166', g);
    case 'bell':
      return `<g${g}><line x1="${x}" y1="${y - 17}" x2="${x}" y2="${y - 10}" stroke="#d9b45a" stroke-width="2.4"/><path d="M${x - 9} ${y + 5} Q${x - 9} ${y - 8} ${x} ${y - 10} Q${x + 9} ${y - 8} ${x + 9} ${y + 5} Z" fill="#ffd166" stroke="#c9921c" stroke-width="1.5"/><circle cx="${x}" cy="${y + 8}" r="3" fill="#c9921c"/><rect x="${x - 3}" y="${y - 14}" width="6" height="4" rx="2" fill="#c9921c"/></g>`;
    case 'star':
      return `<g${g}><polygon points="${starPts(x, y, 13, 5.5)}" fill="#ffd166" stroke="#d99f22" stroke-width="1.2" stroke-linejoin="round"/></g>`;
    case 'candy':
      return `<g${g}><line x1="${x}" y1="${y + 8}" x2="${x}" y2="${y + 24}" stroke="#f4ead4" stroke-width="3.2" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="10.5" fill="#fff" stroke="#ef476f" stroke-width="3.6" stroke-dasharray="7.5 6"/><circle cx="${x - 3.4}" cy="${y - 3.4}" r="2" fill="#fff" opacity=".9"/></g>`;
    case 'snowflake': {
      let ls = '';
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3;
        const dx = Math.cos(a) * 12, dy = Math.sin(a) * 12;
        ls += `<line x1="${(x - dx).toFixed(1)}" y1="${(y - dy).toFixed(1)}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy).toFixed(1)}" stroke="#c7ecff" stroke-width="2.6" stroke-linecap="round"/>`;
      }
      return `<g${g}>${ls}<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/></g>`;
    }
    case 'heart':
      return `<g${g}><line x1="${x}" y1="${y - 18}" x2="${x}" y2="${y - 10}" stroke="#d9b45a" stroke-width="2.4"/><path d="M${x} ${y + 10} C${x - 15} ${y - 2} ${x - 10} ${y - 16} ${x} ${y - 6} C${x + 10} ${y - 16} ${x + 15} ${y - 2} ${x} ${y + 10} Z" fill="#ff7da8" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/><circle cx="${x - 3}" cy="${y - 4}" r="2" fill="#fff" opacity=".6"/></g>`;
    case 'cone':
      return `<g${g}><ellipse cx="${x}" cy="${y + 3}" rx="9" ry="11" fill="#b07a45"/><path d="M${x - 11} ${y - 4} Q${x} ${y - 16} ${x + 11} ${y - 4} Q${x} ${y + 4} ${x - 11} ${y - 4} Z" fill="#7d5228"/><rect x="${x - 2}" y="${y - 17}" width="4" height="5" rx="2" fill="#5d3a19"/></g>`;
    default: return '';
  }
}
function ballToy(x, y, c, g) {
  return `<g${g}><line x1="${x}" y1="${y - 20}" x2="${x}" y2="${y - 11}" stroke="#d9b45a" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/><rect x="${x - 3}" y="${y - 14.5}" width="6" height="4.4" rx="2" fill="#e0c07a"/><circle cx="${x - 3.6}" cy="${y - 3.6}" r="3" fill="#fff" opacity=".58"/></g>`;
}
function renderDecor(list, animateLast = false) {
  if (!decorLayer) return;
  if (!list || !list.length) { decorLayer.innerHTML = ''; return; }
  decorLayer.innerHTML = list.map((o, i) => toySvg(o.toy, o.x, o.y, animateLast && i === list.length - 1 ? 'toy-pop' : '')).join('');
}
function inTree(x, y) {
  if (y < 40 || y > 610) return false;
  const half = Math.min(246, 42 + (y - 70) * 0.45);
  return Math.abs(x - 250) <= half;
}

/* ---------- профиль / покупки ---------- */
/* ---------- фейерверки для наряда «Королевский салют» ---------- */
const FW_COLORS = ['#ffe066', '#ff7aa2', '#ffbe4d', '#fff3c9', '#d99aff', '#70d6ff', '#9ef01a', '#ff5d5d', '#ffffff'];
const fw = { running: false, raf: 0, cvs: null, ctx: null, parts: [], rockets: [], last: 0, spawn: 0, W: 0, H: 0 };
function fwResize() {
  if (!fw.cvs) return;
  fw.W = window.innerWidth; fw.H = window.innerHeight;
  fw.cvs.width = fw.W; fw.cvs.height = fw.H;
}
function fwExplode(x, y, col) {
  const small = window.innerWidth < 700;
  const n = small ? 48 : 88;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.3;
    const sp = 2.4 + Math.random() * 4.6;
    const color = Math.random() < 0.3 ? '#fff6d8' : (Math.random() < 0.55 ? col : FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]);
    const life = 800 + Math.random() * 850;
    fw.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, color, size: (small ? 1.8 : 2.2) + Math.random() * 2.2 });
  }
  // центральная вспышка
  fw.parts.push({ x, y, vx: 0, vy: 0, life: 260, max: 260, color: '#ffffff', size: 10, flash: true });
}
function fwLoop(ts) {
  if (!fw.running) return;
  const dt = Math.min(34, ts - fw.last); fw.last = ts;
  const c = fw.ctx, W = fw.W, H = fw.H;
  c.clearRect(0, 0, W, H);
  fw.spawn -= dt;
  if (fw.spawn <= 0 && fw.rockets.length < 4) {
    fw.spawn = 420 + Math.random() * 400;
    fw.rockets.push({ x: W * (0.08 + Math.random() * 0.84), y: H + 8, vy: -(10 + Math.random() * 3.2), ty: H * (0.1 + Math.random() * 0.34), col: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)], px: 0, py: 0 });
  }
  const k = dt / 16.7;
  c.globalCompositeOperation = 'lighter';
  for (let i = fw.rockets.length - 1; i >= 0; i--) {
    const r = fw.rockets[i];
    const oy = r.y;
    r.y += r.vy * k;
    const g = c.createLinearGradient(r.x, r.y, r.x, oy + 16);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, r.col); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.strokeStyle = g; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x, oy + 16); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(r.x, r.y, 2.6, 0, Math.PI * 2); c.fill();
    if (r.y <= r.ty || r.vy > -1) { fwExplode(r.x, r.y, r.col); fw.rockets.splice(i, 1); }
  }
  for (let i = fw.parts.length - 1; i >= 0; i--) {
    const p = fw.parts[i];
    p.life -= dt;
    if (p.life <= 0) { fw.parts.splice(i, 1); continue; }
    const a = Math.max(0, p.life / p.max);
    if (p.flash) {
      c.globalAlpha = a * 0.85; c.fillStyle = '#fff8e0';
      c.beginPath(); c.arc(p.x, p.y, p.size * (1.6 - a), 0, Math.PI * 2); c.fill();
      continue;
    }
    const ox = p.x, oy = p.y;
    p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.055 * k;
    p.vx *= Math.pow(0.984, k); p.vy *= Math.pow(0.992, k);
    // светящийся след
    c.globalAlpha = a * 0.55; c.strokeStyle = p.color; c.lineWidth = p.size * 0.85; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ox - p.vx * 1.6, oy - p.vy * 1.6); c.lineTo(p.x, p.y); c.stroke();
    // ореол и ядро
    c.globalAlpha = a * 0.22; c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.size * 2.6, 0, Math.PI * 2); c.fill();
    c.globalAlpha = Math.min(1, a * 1.25); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2); c.fill();
    c.globalAlpha = a * 0.9; c.fillStyle = '#fff';
    c.beginPath(); c.arc(p.x, p.y, p.size * 0.3, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  fw.raf = requestAnimationFrame(fwLoop);
}
function startFireworks() {
  if (!fw.cvs) { fw.cvs = document.getElementById('fxCanvas'); if (!fw.cvs) return; fw.ctx = fw.cvs.getContext('2d'); }
  if (!fw.ctx) fw.ctx = fw.cvs.getContext('2d');
  if (fw.running) return;
  fw.running = true;
  fwResize();
  window.addEventListener('resize', fwResize);
  fw.last = performance.now(); fw.spawn = 0; fw.parts = []; fw.rockets = [];
  fw.raf = requestAnimationFrame(fwLoop);
}
function stopFireworks() {
  fw.running = false;
  cancelAnimationFrame(fw.raf);
  if (fw.ctx && fw.W && fw.H) fw.ctx.clearRect(0, 0, fw.W, fw.H);
  fw.parts = []; fw.rockets = [];
}
function applyOutfit(o) {
  o = o || 'classic';
  document.body.dataset.outfit = o;
  if (o === 'royal') startFireworks(); else stopFireworks();
}

async function loadProfile() {
  try {
    const p = await api('/api/profile?uid=' + encodeURIComponent(getUid()));
    S.profile = p;
    if (!S.game) applyOutfit(p.active_outfit || 'classic');
  } catch (e) { if (!S.game) applyOutfit('classic'); }
}
async function ensureProducts() {
  if (!S.products) { try { S.products = (await api('/api/products')).products; } catch (e) { S.products = {}; } }
  return S.products;
}
function inTelegram() { return !!(tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.openInvoice); }

async function pollPaid(payload) {
  for (let i = 0; i < 20; i++) {
    await sleep(1400);
    try {
      const r = await api('/api/pay/status?payload=' + encodeURIComponent(payload));
      if (r.status === 'paid' || r.status === 'applied') {
        if (r.profile) { S.profile = r.profile; applyOutfit(S.profile.active_outfit); }
        return true;
      }
    } catch (e) {}
  }
  return false;
}

async function startPurchase(product, onPaid, extra) {
  if (!inTelegram()) { toast('Оплата звёздами работает в Telegram ⭐'); return; }
  try {
    const payload = Object.assign({ uid: getUid(), product }, extra || {});
    const inv = await api('/api/pay/invoice', { method: 'POST', body: JSON.stringify(payload) });
    tg.openInvoice(inv.link, async (status) => {
      if (status === 'paid') {
        toast('Оплата получена, подтверждаем…');
        const ok = await pollPaid(inv.payload);
        if (ok) { if (onPaid) await onPaid(); toast('Готово! ⭐'); }
        else toast('Оплата прошла, но подтверждение задержалось');
      } else if (status === 'cancelled') toast('Оплата отменена');
      else if (status === 'failed') toast('Оплата не прошла');
    });
  } catch (e) {
    const msg = String(e.message || e);
    if (msg.includes('bot_error')) toast('Оплата пока не настроена :(');
    else if (msg.includes('no_owner')) toast('У этой ёлки пока нет владельца — подарить нельзя');
    else if (msg.includes('gift_game_not_found')) toast('Ёлка не найдена');
    else if (msg.includes('already_owned')) toast('Этот товар уже есть');
    else toast('Не удалось создать счёт');
  }
}

/* ================= МОДАЛКИ ================= */
function showModal() { modal.classList.remove('hidden'); }
function treeContext() {
  return (S.game && ['tree', 'friendIntro', 'friendName', 'friendQuiz', 'friendResult', 'friendDone'].includes(S.view)) ? S.game : null;
}
function canEditCurrentTree() {
  const g = treeContext();
  return !!(g && g.can_edit);
}
function closeModal() {
  modal.classList.add('hidden');
  S.previewOutfit = null;
  const g = treeContext();
  applyOutfit(g ? (g.outfit || 'classic') : (S.profile.active_outfit || 'classic'));
  if (S.view === 'tree' && S.gameId) {
    const id = S.gameId;
    api(`/api/games/${id}?uid=${encodeURIComponent(getUid())}`).then(fresh => {
      if (S.view === 'tree' && S.game && S.game.id === fresh.id && modal.classList.contains('hidden')) { S.game = fresh; renderTree(fresh); }
    }).catch(() => {});
  }
}

/* наряды */
function outfitOwned(id) { return id === 'classic' || id === 'santa' || id === 'candy' || (S.profile.outfits || []).includes(id); }
function ballOwned(id) { const st = BALL_STYLES.find(x => x.id === id); return !!(st && (st.price === 0 || (S.profile.balls || []).includes(id))); }
function openOutfits() {
  const g = treeContext();
  S.previewOutfit = g ? (g.outfit || 'classic') : (S.profile.active_outfit || 'classic');
  // если открываем с дерева, но наряд в профиле другой — показываем текущий наряд ёлки
  if (!g) applyOutfit(S.previewOutfit);
  showModal();
  renderOutfits();
}
async function commitOutfit(outfit) {
  const g = treeContext();
  if (g && canEditCurrentTree()) {
    try {
      await api(`/api/games/${g.id}/outfit`, { method: 'POST', body: JSON.stringify({ uid: getUid(), outfit }) });
      g.outfit = outfit;
      S.profile.active_outfit = outfit;
      S.previewOutfit = outfit;
      applyOutfit(outfit);
      return true;
    } catch (e) {
      toast(e.message === 'not_owned' ? 'Сначала купи наряд за звёзды ⭐' : 'Не получилось применить наряд к ёлке');
      applyOutfit(g.outfit || 'classic');
      return false;
    }
  }
  try {
    const p = await api('/api/profile/outfit', { method: 'POST', body: JSON.stringify({ uid: getUid(), outfit }) });
    S.profile = p;
  } catch (e) { toast('Не получилось выбрать наряд'); return false; }
  S.previewOutfit = outfit;
  if (!g) applyOutfit(outfit);
  return true;
}
function renderOutfits() {
  const cur = S.previewOutfit;
  const owned = outfitOwned(cur);
  const o = OUTFIT_LIST.find(x => x.id === cur);
  const g = treeContext();
  const canGift = !!(g && !g.can_edit);
  let bottom = '';
  if (!owned) {
    bottom = `<div class="buy-row"><button class="btn btn-yellow" id="buyOutfit">Купить себе за ${o.price} ⭐</button></div>`;
    if (canGift) {
      bottom += `<div class="buy-row" style="margin-top:0"><button class="btn btn-gift" id="giftOutfit">🎁 Подарить хозяину ёлки за ${o.price} ⭐</button></div><div class="gift-note">Подарок сразу применится к этой ёлке и останется у её владельца навсегда</div>`;
    }
  } else if ((S.profile.active_outfit || 'classic') !== cur) {
    bottom = `<div class="buy-row"><button class="btn btn-yellow" id="selectOutfit">Выбрать «${esc(o.name)}»</button></div>`;
  }
  modalContent.innerHTML = `
    <h2>Наряды и фоны 👗</h2>
    <p class="small">Меняй цвет ёлки и фон: салюты, космос, парад планет, летящий Дед Мороз и сияние. Бесплатные — сразу, эксклюзивные — за звёзды Telegram ⭐. Жми на карточку, чтобы примерить.</p>
    ${g && !g.can_edit ? `<p class="small" style="color:#ffd166">Это чужая ёлка — её наряд менять нельзя, но ты можешь купить или выбрать наряд для своих ёлок.</p>` : ''}
    <div class="outfit-grid">
      ${OUTFIT_LIST.map(x => {
        const own = outfitOwned(x.id);
        const active = g ? (g.outfit === x.id) : ((S.profile.active_outfit || 'classic') === x.id);
        return `<button class="outfit-card ${cur === x.id ? 'selected' : ''}" data-outfit="${x.id}">
          <span class="outfit-swatch" style="background: linear-gradient(145deg, ${x.c1}, ${x.c2})"></span>
          <b>${esc(x.name)}</b>
          <small style="opacity:.7;font-weight:700">${esc(x.hint)}</small>
          ${own ? `<small class="owned">${active ? 'Выбрано ✓' : 'Выбрать'}</small>` : `<small class="price">${x.price} ⭐</small>`}
        </button>`;
      }).join('')}
    </div>
    ${bottom}
    <button class="btn btn-light" id="closeOutfits">Готово</button>
  `;
  modalContent.querySelectorAll('.outfit-card').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.outfit;
    S.previewOutfit = id;
    applyOutfit(id);
    if (outfitOwned(id)) {
      await commitOutfit(id);
    }
    renderOutfits();
  }));
  const buy = $('#buyOutfit');
  if (buy) buy.addEventListener('click', () => {
    const product = 'outfit:' + cur;
    startPurchase(product, async () => {
      await loadProfile();
      const ok = await commitOutfit(cur);
      if (!ok) { S.previewOutfit = g ? (g.outfit || 'classic') : S.profile.active_outfit; applyOutfit(S.previewOutfit); }
      renderOutfits();
      renderEnvelope();
    });
  });
  const gift = $('#giftOutfit');
  if (gift) gift.addEventListener('click', () => {
    const target = treeContext();
    if (!target) return;
    startPurchase('outfit:' + cur, async () => {
      try {
        const fresh = await api(`/api/games/${target.id}?uid=${encodeURIComponent(getUid())}`);
        S.game = fresh; S.previewOutfit = fresh.outfit || cur;
        applyOutfit(fresh.outfit || cur);
        closeModal();
        toast('Подарок отправлен! Наряд применён к ёлке 🎁');
      } catch (e) { toast('Подарок отправлен 🎁'); }
    }, { gift_game: target.id });
  });
  const sel = $('#selectOutfit');
  if (sel) sel.addEventListener('click', async () => {
    const ok = await commitOutfit(cur);
    if (ok) { renderOutfits(); toast('Наряд выбран ✨'); }
  });
  $('#closeOutfits').addEventListener('click', closeModal);
}

/* снеговик */
function giftOwned(id) {
  const g = GIFTS.find(x => x.id === id);
  return !!(g && (g.price === 0 || (S.profile.gifts || []).includes(id)));
}
function giftName(id) { const g = GIFTS.find(x => x.id === id); return g ? g.name : id; }
function markWishOpened(w) {
  if (!w || w.opened) return;
  w.opened = true;
  api('/api/wishes/opened', { method: 'POST', body: JSON.stringify({ uid: getUid(), id: w.id }) }).catch(() => {});
}
function playInboxGift(w) {
  if (!w || !w.gift) return;
  markWishOpened(w);
  playGiftEffect(w.gift);
  const gd = GIFTS.find(x => x.id === w.gift);
  toast(`🎁 Подарок от ${w.from_name}: ${gd ? gd.emoji + ' ' + gd.name : w.gift}!`);
}
async function openEnvelope() {
  if (!S.envelopeWish) S.envelopeWish = WISHES[Math.floor(Math.random() * WISHES.length)];
  if (!S.wishDraft) S.wishDraft = { text: '', from: '', to: '' };
  showModal();
  modalContent.innerHTML = `<h2 class="center">💌 Письмо с пожеланием</h2><div class="spinner"></div>`;
  try {
    const [inbox, rec] = await Promise.all([
      api('/api/wishes/inbox?uid=' + encodeURIComponent(getUid())),
      api('/api/wishes/recipients?uid=' + encodeURIComponent(getUid())),
    ]);
    S.inbox = inbox.items || [];
    S.recipients = rec.items || [];
  } catch (e) { S.inbox = S.inbox || []; S.recipients = S.recipients || []; }
  const g = treeContext();
  if (!S.wishDraft.to || (S.wishDraft.to !== '__share__' && !S.recipients.some(r => r.game_id === S.wishDraft.to))) {
    if (g && S.recipients.some(r => r.game_id === g.id) && !g.can_edit) S.wishDraft.to = g.id;
    else {
      const other = S.recipients.find(r => !r.mine);
      S.wishDraft.to = other ? other.game_id : (S.recipients[0] ? S.recipients[0].game_id : '__share__');
    }
  }
  S.envTo = S.wishDraft.to;
  renderEnvelopeModal();
  // авто-открытие первого непрочитанного пожелания/подарка
  const unread = (S.inbox || []).filter(w => !w.opened);
  if (unread.length) {
    const withGift = unread.find(w => w.gift);
    unread.filter(w => !w.gift).forEach(markWishOpened);
    if (withGift) {
      setTimeout(() => {
        if (modal.classList.contains('hidden')) return;
        playInboxGift(withGift);
        renderEnvelopeModal();
      }, 500);
    }
  }
}
function renderEnvelopeModal() {
  const inbox = S.inbox || [];
  const rec = S.recipients || [];
  if (!S.wishDraft) S.wishDraft = { text: '', from: '', to: S.envTo || '__share__' };
  const draft = S.wishDraft;
  const fromDefault = draft.from || S.ownerName || localStorage.getItem('yolka_name') || userFirstName() || '';
  const toVal = draft.to || S.envTo || '__share__';
  const selGift = S.wishGift || '';
  modalContent.innerHTML = `
    <h2 class="center">💌 Письмо с пожеланием</h2>
    <div class="env-preview">${envelopeSVG()}</div>
    <div class="env-wish">«${esc(S.envelopeWish)}»</div>
    <div class="env-inbox" id="envInbox" style="${inbox.length ? '' : 'display:none'}">
      <div class="env-sub">💌 Пожелания для тебя</div>
      <div id="envInboxItems">
        ${inbox.slice(0, 8).map(w => `<div class="inbox-item">
          <div><b>${esc(w.from_name)}:</b> ${esc(w.text)}</div>
          ${w.gift ? `<button class="inbox-gift-btn ${w.opened ? 'opened' : ''}" data-wid="${w.id}" data-gift="${esc(w.gift)}">${w.opened ? '🎁 Подарок открыт' : '🎁 Открыть подарок: ' + esc(giftName(w.gift))}</button>` : ''}
        </div>`).join('')}
      </div>
    </div>
    <div class="env-write">
      <div class="env-sub">🎁 Подарок к твоему пожеланию</div>
      <p class="ball-note">Выбери эффект — он сработает у получателя, когда тот откроет конверт.</p>
      <div class="gift-list" id="wishGiftList">
        ${GIFTS.map(g => {
          const own = giftOwned(g.id);
          const active = selGift === g.id;
          const right = active ? 'выбран ✓' : (g.price === 0 ? 'бесплатно' : (own ? 'твой' : g.price + ' ⭐'));
          return `<button class="gift-btn ${active ? 'active' : ''}" data-gift="${g.id}">
            <span class="g-ico">${g.emoji}</span>
            <span><b>${esc(g.name)}</b><small>${esc(g.hint)}</small></span>
            <span class="g-price ${g.price === 0 || own ? 'free' : ''}">${right}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="env-sub">✍️ Написать своё пожелание</div>
      <input id="ownWishFrom" class="field" maxlength="40" placeholder="Твоё имя (кто отправил)" value="${esc(fromDefault)}">
      <textarea id="ownWishText" class="field" maxlength="300" placeholder="Напиши тёплые слова…">${esc(draft.text || '')}</textarea>
      <label class="env-label" for="ownWishTo">Кому отправить</label>
      <select id="ownWishTo" class="field">
        <option value="__share__" ${toVal === '__share__' ? 'selected' : ''}>📤 Любой контакт или чат в Телеграме</option>
        ${rec.map(r => `<option value="${r.game_id}" ${r.game_id === toVal ? 'selected' : ''}>Ёлка ${esc(r.name)}${r.mine ? ' (себе)' : ''}</option>`).join('')}
      </select>
      <button class="btn btn-yellow" id="ownWishSend"></button>
      <div id="ownWishResult" class="wish-result" style="display:none"></div>
      <p class="ball-note">Ёлкам — пожелание и подарок придут в конверт получателя (и уведомлением в Телеге со ссылкой). Любому контакту/чату — откроется список чатов Телеграма, а в тексте будет ссылка на приложение.</p>
    </div>
    <button class="btn btn-light" id="closeEnv">Закрыть</button>
  `;
  const fromInput = $('#ownWishFrom'), ta = $('#ownWishText'), toSel = $('#ownWishTo'), send = $('#ownWishSend');
  if (fromInput) fromInput.addEventListener('input', () => { S.wishDraft.from = fromInput.value; });
  if (ta) ta.addEventListener('input', () => { S.wishDraft.text = ta.value; });
  if (toSel) toSel.addEventListener('change', () => { S.wishDraft.to = toSel.value; S.envTo = toSel.value; syncSendLabel(); });
  const syncSendLabel = () => {
    if (!send) return;
    const val = toSel ? toSel.value : S.wishDraft.to;
    if (val === '__share__') { send.textContent = '📤 Выбрать чат в Телеграме'; return; }
    const opt = toSel && toSel.selectedOptions ? toSel.selectedOptions[0] : null;
    const giftPart = selGift ? ` + ${GIFTS.find(x => x.id === selGift).emoji}` : '';
    send.textContent = opt ? `Отправить: ${opt.textContent}${giftPart} 💌` : 'Отправить пожелание 💌';
  };
  syncSendLabel();
  // выбор подарка (для получателя)
  modalContent.querySelectorAll('#wishGiftList .gift-btn').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.gift;
    if (giftOwned(id)) {
      S.wishGift = (S.wishGift === id) ? '' : id;
      renderEnvelopeModal();
    } else {
      startPurchase('gift:' + id, async () => {
        await loadProfile();
        S.profile.gifts = S.profile.gifts || [];
        S.wishGift = id;
        renderEnvelopeModal();
        toast('Подарок открыт — теперь можешь дарить его другим!');
      });
    }
  }));
  // открыть подарок из входящего пожелания
  modalContent.querySelectorAll('.inbox-gift-btn').forEach(b => b.addEventListener('click', () => {
    const w = (S.inbox || []).find(x => String(x.id) === b.dataset.wid);
    if (!w) return;
    if (w.opened) { toast('Этот подарок уже открыт'); return; }
    playInboxGift(w);
    renderEnvelopeModal();
  }));
  if (send) send.addEventListener('click', async () => {
    const text = (ta.value || '').trim();
    if (!text) { toast('Напиши пожелание'); ta.focus(); return; }
    const game_id = toSel ? toSel.value : S.wishDraft.to;
    if (!game_id) { toast('Выбери, кому отправить'); return; }
    const fromName = (fromInput && fromInput.value.trim()) || 'Друг';
    if (game_id === '__share__') {
      send.disabled = true;
      try {
        const res = await api('/api/wishes/send', { method: 'POST', body: JSON.stringify({ uid: getUid(), game_id: '', text, from_name: fromName, gift: S.wishGift || '' }) });
        const link = `https://t.me/moya_yolka_tilto_bot?startapp=w_${res.id}`;
        const gd = GIFTS.find(x => x.id === S.wishGift);
        const giftLine = gd ? `\n🎁 Внутри подарок: ${gd.emoji} ${gd.name}` : '';
        const shareText = `💌 Пожелание от ${fromName}:\n«${text}»${giftLine}\n\n🎄 Открой конверт по ссылке — там подарок и своя ёлка: ${link}`;
        const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`;
        S.wishDraft.text = ''; if (ta) ta.value = '';
        toast('Открываю чаты Телеграма…');
        if (tg && tg.openTelegramLink) { try { tg.openTelegramLink(shareUrl); send.disabled = false; return; } catch (e) {} }
        if (tg && tg.openLink) { try { tg.openLink(shareUrl); send.disabled = false; return; } catch (e) {} }
        const w = window.open(shareUrl, '_blank');
        if (!w) window.location.href = shareUrl;
      } catch (e) {
        const m = String(e.message || '');
        if (m.includes('gift_not_owned')) toast('Сначала купи этот подарок за звёзды');
        else toast('Не получилось создать ссылку :(');
      }
      send.disabled = false;
      return;
    }
    send.disabled = true;
    try {
      await api('/api/wishes/send', { method: 'POST', body: JSON.stringify({ uid: getUid(), game_id, text, from_name: fromName, gift: S.wishGift || '' }) });
      if (fromInput && fromInput.value.trim()) localStorage.setItem('yolka_name', fromInput.value.trim());
      S.wishDraft.text = ''; ta.value = '';
      const r = (S.recipients || []).find(x => String(x.game_id) === String(game_id));
      const isMine = !!(r && r.mine);
      const gd = GIFTS.find(x => x.id === S.wishGift);
      const giftMsg = gd ? ` с подарком ${gd.emoji} «${gd.name}»` : '';
      const msg = r
        ? `✅ Отправлено → «Ёлка ${esc(r.name)}»${giftMsg}. ${isMine ? 'Смотри «Пожелания для тебя» ↑' : 'Подарок сработает у получателя, когда он откроет конверт.'}`
        : '✅ Пожелание отправлено!';
      const res = $('#ownWishResult');
      if (res) { res.innerHTML = msg; res.style.display = 'block'; }
      toast(r ? `Отправлено → Ёлка «${r.name}»` : 'Пожелание отправлено! 💌');
      if (isMine) {
        const box = $('#envInbox'), items = $('#envInboxItems');
        const newWish = { id: -Date.now(), from_name: fromName, text, gift: S.wishGift || '', opened: false };
        S.inbox.unshift(newWish);
        if (box && items) {
          box.style.display = '';
          const div = document.createElement('div');
          div.className = 'inbox-item';
          div.innerHTML = `<div><b>${esc(fromName)}:</b> ${esc(text)}</div>${newWish.gift ? `<button class="inbox-gift-btn" data-wid="${newWish.id}" data-gift="${esc(newWish.gift)}">🎁 Открыть подарок: ${esc(giftName(newWish.gift))}</button>` : ''}`;
          items.insertBefore(div, items.firstChild);
          const btn = div.querySelector('.inbox-gift-btn');
          if (btn) btn.addEventListener('click', () => { playInboxGift(newWish); });
        }
      }
    } catch (e) {
      const m = String(e.message || '');
      if (m.includes('gift_not_owned')) toast('Сначала купи этот подарок за звёзды');
      else if (m.includes('no_owner')) toast('У этой ёлки нет владельца');
      else toast('Не получилось отправить :(');
    }
    send.disabled = false;
  });
  $('#closeEnv').addEventListener('click', closeModal);
}

function showReceivedEnvelope(w) {
  showModal();
  const gd = w.gift ? GIFTS.find(x => x.id === w.gift) : null;
  modalContent.innerHTML = `
    <h2 class="center">💌 Тебе письмо!</h2>
    <div class="env-preview">${envelopeSVG()}</div>
    <p class="center" style="color:#ffd166;font-weight:900;margin:8px 0 0">От: ${esc(w.from_name || 'Друг')}</p>
    <div class="env-wish">«${esc(w.text)}»</div>
    ${gd ? `<button class="btn btn-gift" id="recvGiftBtn">${gd.emoji} Открыть подарок: ${esc(gd.name)}</button><p class="ball-note">Подарок внутри конверта — нажми, и он сработает!</p>` : ''}
    <button class="btn btn-yellow" id="recvCreate">🎄 Создать свою ёлку</button>
    <button class="btn btn-light" id="recvClose">Закрыть</button>
  `;
  const gb = $('#recvGiftBtn');
  if (gb) gb.addEventListener('click', () => { playGiftEffect(w.gift); gb.textContent = 'Подарок открыт ✓'; gb.disabled = true; });
  $('#recvCreate').addEventListener('click', () => {
    closeModal();
    S.wishDraft = { text: '', from: '', to: '' };
    S.view = 'landing';
    viewSize();
  });
  $('#recvClose').addEventListener('click', closeModal);
}
function startParamValue() {
  try { return (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || ''; } catch (e) { return ''; }
}
function playGiftEffect(kind) {
  const box = document.getElementById('giftFx');
  if (!box) return;
  box.innerHTML = '';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (cls, vars, text) => {
    const el = document.createElement('div');
    el.className = cls;
    for (const k in vars) el.style.setProperty(k, vars[k]);
    if (text) el.textContent = text;
    box.appendChild(el);
    return el;
  };
  if (kind === 'hearts' || kind === 'starfall') {
    const em = ['❤️', '💖', '💕', '💗', '❤️', '✨'];
    const n = kind === 'hearts' ? 36 : 20;
    for (let i = 0; i < n; i++) {
      make('fx-heart', {
        '--fs': rnd(20, 40).toFixed(0) + 'px', '--dx': rnd(-220, 220).toFixed(0) + 'px',
        '--dy': (-rnd(45, 90)).toFixed(0) + 'vh', '--sc': rnd(1.0, 1.8).toFixed(2),
        '--rot': rnd(-45, 45).toFixed(0) + 'deg', '--dur': rnd(2.3, 3.8).toFixed(2) + 's', '--delay': rnd(0, 0.5).toFixed(2) + 's',
        left: rnd(20, 80).toFixed(1) + '%',
      }, em[i % em.length]);
    }
  }
  if (kind === 'sparks' || kind === 'starfall') {
    const colors = kind === 'starfall' ? ['#ffe066', '#ff7aa2', '#70d6ff', '#fff3c9', '#d99aff', '#ffffff'] : ['#ffd166', '#fff3c9', '#ffe9a8', '#ffb347', '#ffffff'];
    const n = kind === 'starfall' ? 95 : 64;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, dist = rnd(110, kind === 'starfall' ? 460 : 360);
      make('fx-spark', {
        '--dx': (Math.cos(ang) * dist).toFixed(0) + 'px', '--dy': (Math.sin(ang) * dist - rnd(40, 160)).toFixed(0) + 'px',
        '--sz': rnd(4, 10).toFixed(1) + 'px', '--c': colors[i % colors.length], '--dur': rnd(1.5, 3.2).toFixed(2) + 's',
        '--delay': rnd(0, kind === 'starfall' ? 0.7 : 0.35).toFixed(2) + 's', '--sc': rnd(0.4, 1.1).toFixed(2),
        left: rnd(42, 58).toFixed(1) + '%', top: rnd(38, 52).toFixed(1) + '%',
      });
    }
    if (kind === 'sparks') {
      const em = ['✨', '🌟', '✨', '⭐', '💫'];
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2, dist = rnd(100, 320);
        make('fx-emoji', {
          '--dx': (Math.cos(ang) * dist).toFixed(0) + 'px', '--dy': (Math.sin(ang) * dist - rnd(60, 180)).toFixed(0) + 'px',
          '--fs': rnd(18, 30).toFixed(0) + 'px', '--dur': rnd(1.8, 3).toFixed(2) + 's', '--delay': rnd(0, 0.4).toFixed(2) + 's',
          '--sc': rnd(0.5, 1), '--rot': rnd(-30, 30).toFixed(0) + 'deg', left: rnd(44, 56).toFixed(1) + '%', top: rnd(40, 50).toFixed(1) + '%',
        }, em[i % em.length]);
      }
    }
    if (kind === 'starfall') {
      const em = ['🎆', '🌟', '✨', '💖', '⭐', '💫'];
      for (let i = 0; i < 28; i++) {
        const ang = Math.random() * Math.PI * 2, dist = rnd(120, 430);
        make('fx-emoji', {
          '--dx': (Math.cos(ang) * dist).toFixed(0) + 'px', '--dy': (Math.sin(ang) * dist - rnd(60, 200)).toFixed(0) + 'px',
          '--fs': rnd(20, 38).toFixed(0) + 'px', '--dur': rnd(2, 3.4).toFixed(2) + 's', '--delay': rnd(0, 0.8).toFixed(2) + 's',
          '--sc': rnd(0.5, 1.15), '--rot': rnd(-40, 40).toFixed(0) + 'deg', left: rnd(42, 58).toFixed(1) + '%', top: rnd(38, 52).toFixed(1) + '%',
        }, em[i % em.length]);
      }
    }
  }
  setTimeout(() => { if (box) box.innerHTML = ''; }, 5200);
}

/* рейтинг */
const OUTFIT_NAMES = { classic: 'Зимняя сказка', candy: 'Пряничная', santa: 'Дед Мороз', aurora: 'Сияние', royal: 'Салют', neon: 'Космос', ice: 'Парад планет' };
function openLeaderboard(tab) {
  S.modalTab = tab || 'global';
  showModal();
  modalContent.innerHTML = `
    <h2 class="center">Глобальный рейтинг 🏆</h2>
    <div class="tabs">
      <button class="tab ${S.modalTab === 'global' ? 'active' : ''}" data-tab="global">🌍 Топ ёлок</button>
      <button class="tab ${S.modalTab === 'players' ? 'active' : ''}" data-tab="players">🎯 Игроки</button>
      <button class="tab ${S.modalTab === 'trees' ? 'active' : ''}" data-tab="trees">🎄 Ёлки</button>
    </div>
    <div id="lbBody"><div class="spinner"></div></div>
  `;
  modalContent.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { S.modalTab = t.dataset.tab; openLeaderboard(t.dataset.tab); }));
  loadLeaderboard(S.modalTab);
}
async function loadLeaderboard(tab) {
  const body = $('#lbBody');
  if (!body) return;
  const medals = ['🥇', '🥈', '🥉'];
  const stale = () => S.modalTab !== tab || modal.classList.contains('hidden') || !document.getElementById('lbBody');
  try {
    if (tab === 'global') {
      const data = await api('/api/leaderboard/global');
      if (stale()) return;
      if (!data.items.length) { body.innerHTML = `<p class="lb-empty">Пока нет ёлок. Создай свою и стань №1!</p>`; return; }
      body.innerHTML = `<p class="small muted center" style="margin:10px 0 0">Самая красивая и топовая ёлка — на первом месте. Индекс = шарики друзей + игрушки + наряд + снеговик.</p>` +
        data.items.slice(0, 12).map((it, i) => `<button class="lb-item" data-game="${it.id}">
          <span class="place">${medals[i] || (i + 1)}</span>
          <span class="who">Ёлка ${esc(it.name)}<br><small>🧸 ${it.toys} игрушек · 🎈 ${it.ornaments} шариков · 👗 ${OUTFIT_NAMES[it.outfit] || it.outfit}</small></span>
          <span class="score">${it.score} очк.</span>
        </button>`).join('');
      body.querySelectorAll('.lb-item').forEach(b => b.addEventListener('click', () => { closeModal(); location.hash = `#/tree/${b.dataset.game}`; }));
    } else if (tab === 'players') {
      const data = await api('/api/leaderboard/players');
      if (stale()) return;
      if (!data.items.length) { body.innerHTML = `<p class="lb-empty">Пока никто не играл. Сделай ёлку и позови друзей!</p>`; return; }
      body.innerHTML = `<p class="small muted center" style="margin:10px 0 0">Кто лучше всех угадал ответы друзей.</p>` + data.items.slice(0, 15).map((it, i) => {
        const pct = it.total ? Math.round(it.score / it.total * 100) : 0;
        return `<button class="lb-item" data-game="${it.game_id}">
          <span class="place">${medals[i] || (i + 1)}</span>
          <span class="who">${esc(it.player)} <small>· ${esc(it.game_name)}</small></span>
          <span class="score">${it.score}/${it.total} · ${pct}%</span>
        </button>`;
      }).join('');
      body.querySelectorAll('.lb-item').forEach(b => b.addEventListener('click', () => { closeModal(); location.hash = `#/tree/${b.dataset.game}`; }));
    } else {
      const data = await api('/api/leaderboard');
      if (stale()) return;
      if (!data.items.length) { body.innerHTML = `<p class="lb-empty">Пока нет наряженных ёлок. Будь первым!</p>`; return; }
      body.innerHTML = data.items.map((it, i) => `<button class="lb-item" data-game="${it.id}">
        <span class="place">${medals[i] || (i + 1)}</span>
        <span class="who">Ёлка ${esc(it.name)}</span>
        <span class="cnt">${it.plays} ${plural(it.plays, 'шарик', 'шарика', 'шариков')}</span>
      </button>`).join('');
      body.querySelectorAll('.lb-item').forEach(b => b.addEventListener('click', () => { closeModal(); location.hash = `#/tree/${b.dataset.game}`; }));
    }
  } catch (e) {
    body.innerHTML = `<p class="lb-empty">Не получилось загрузить :(</p>`;
  }
}

/* ================= ССЫЛКИ / ШАРИНГ ================= */
function shareUrl(gid) { return `https://t.me/moya_yolka_tilto_bot?startapp=g_${gid}`; }
function shareLink(url, text) {
  const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tg && tg.openTelegramLink) { try { tg.openTelegramLink(share); return; } catch (e) {} }
  window.open(share, '_blank', 'noopener');
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Ссылка скопирована'); return; } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    toast('Ссылка скопирована');
  } catch (e) { toast('Не вышло скопировать'); }
}
function bindShare(gid, ownerName) {
  const url = shareUrl(gid);
  const btn = $('#shareBtn');
  if (btn) btn.addEventListener('click', () => shareLink(url, `🎄 Ёлка ${ownerName} готова! Угадай ответы и повесь шарик с пожеланием:`));
  const link = $('#copyLink');
  if (link) link.addEventListener('click', () => copyText(url));
}

/* ================= ВОПРОСЫ ================= */
async function loadQuestions() {
  if (!S.questions) S.questions = (await api('/api/questions')).questions;
  return S.questions;
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ================= LANDING ================= */
function viewLanding() {
  S.view = 'landing';
  S.decorMode = false; treeSvg.classList.remove('decor-mode');
  setSubpage(false);
  applyOutfit(S.profile.active_outfit || 'classic');
  renderOrnaments([]);
  renderDecor([]);
  const stats = S.lastStats || { plays: 0, revealAt: null };
  setCard(`
    <div class="icon-row"><span class="big">👥</span> Сыграно <span id="landingPlays">${stats.plays}</span> ${plural(stats.plays, 'игра', 'игры', 'игр')}</div>
    <p class="center">Друзья угадывают ответы и вешают шарик с пожеланием — чем лучше знают тебя, тем выше висят.</p>
    <button class="pill-card green" id="goTable"><span class="ico">🥗</span><span><b>Кто ты на новогоднем столе?</b><small>6 вопросов, меньше минуты</small></span></button>
    <button class="pill-card yellow" id="goCreate"><span class="ico">🎄</span><span><b>Сделать свою ёлку</b><small>Минута, и можно звать друзей</small></span></button>
    <div class="feature-row">
      <button class="feature-btn" id="openOutfits"><span>👗</span> Наряды и фоны</button>
      <button class="feature-btn" id="openEnvelope"><span>💌</span> Конверт</button>
    </div>
    <button class="btn btn-light" id="inboxBanner" style="display:none;border-color:#ffd166;color:#ffe1a3">💌 Тебе пришло пожелание — открыть конверт</button>
    <button class="btn-back" id="landingTop" style="display:block;margin:10px auto 0">🏆 Глобальный рейтинг красоты</button>
    <p class="center small muted" style="margin-top:6px">Пожелания откроются ${fmtReveal(stats.revealAt)}</p>
  `);
  $('#goTable').addEventListener('click', startTableQuiz);
  $('#goCreate').addEventListener('click', viewSize);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openEnvelope').addEventListener('click', openEnvelope);
  $('#landingTop').addEventListener('click', () => openLeaderboard('global'));
  api('/api/stats').then(st => {
    S.lastStats = st;
    if (S.view !== 'landing') return;
    const pl = $('#landingPlays');
    if (pl) pl.textContent = st.plays;
  }).catch(() => {});
  api('/api/wishes/inbox?uid=' + encodeURIComponent(getUid())).then(d => {
    if (S.view !== 'landing') return;
    const un = (d.items || []).filter(w => !w.opened);
    const b = $('#inboxBanner');
    if (b && un.length) {
      b.style.display = 'block';
      b.textContent = un.some(w => w.gift) ? '💌 Тебе пришло пожелание с подарком — открыть конверт' : '💌 Тебе пришло пожелание — открыть конверт';
    }
  }).catch(() => {});
  const ib = $('#inboxBanner');
  if (ib) ib.addEventListener('click', openEnvelope);
}

/* ================= СОЗДАНИЕ ЁЛКИ ================= */
function viewSize() {
  S.view = 'size';
  setSubpage(true);
  renderOrnaments([]); renderDecor([]);
  setCard(`
    <h2 class="center">Какую игру сделать?</h2>
    <p class="center">Чем больше вопросов, тем точнее видно, кто знает тебя лучше.</p>
    <button class="size-main" data-size="10">
      <span class="size-icon">🎄</span>
      <span><b>Средняя</b><small>10 вопросов · ~2 мин</small></span>
      <span class="badge">Популярная</span>
    </button>
    <div class="size-row">
      <button data-size="7"><span class="size-icon">⚡</span><b>Быстрая</b><small>7 вопросов · ~1 мин</small></button>
      <button data-size="15"><span class="size-icon">🎁</span><b>Большая</b><small>15 вопросов · ~3 мин</small></button>
    </div>
    <button class="btn-back" id="backLanding">← Назад</button>
  `);
  card.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
    S.size = parseInt(b.dataset.size, 10);
    viewOwnerName();
  }));
  $('#backLanding').addEventListener('click', () => { location.hash = ''; viewLanding(); });
}

function viewOwnerName() {
  S.view = 'ownerName';
  setSubpage(true);
  const saved = S.ownerName || localStorage.getItem('yolka_name') || userFirstName();
  setCard(`
    <h2>Как тебя зовут?</h2>
    <p>Так тебя увидят друзья.</p>
    <input id="ownerNameInput" class="field" maxlength="40" placeholder="Имя" autocomplete="off" value="${esc(saved)}">
    <button class="btn btn-yellow" id="ownerNext">Дальше</button>
    <button class="btn-back" id="backSize">← Назад</button>
  `);
  const input = $('#ownerNameInput');
  const next = () => {
    const v = input.value.trim().slice(0, 40);
    if (!v) { toast('Напиши имя'); input.focus(); return; }
    S.ownerName = v; localStorage.setItem('yolka_name', v);
    viewCustomQuestions();
  };
  $('#ownerNext').addEventListener('click', next);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') next(); });
  $('#backSize').addEventListener('click', viewSize);
  setTimeout(() => input.focus(), 60);
}

function viewCustomQuestions() {
  S.view = 'customQs';
  setSubpage(true);
  if (!Array.isArray(S.customDraft) || !S.customDraft.length) {
    S.customDraft = [{ prompt: '', options: ['', '', '', ''], correct: 0 }];
  }
  renderCustomQuestions();
}
function renderCustomQuestions() {
  const list = S.customDraft;
  setCard(`
    <h2 class="center">Свои вопросы ✏️</h2>
    <p class="center">Добавь пару своих вопросов про себя (до 3) — друзья будут угадывать. Это необязательно, можно оставить пустым.</p>
    <div id="cqList">
      ${list.map((q, qi) => `<div class="cq-item" data-i="${qi}">
        <div class="cq-head"><span>Вопрос ${qi + 1}</span>${list.length > 1 ? `<button class="cq-del" data-del="${qi}" title="Убрать">✕</button>` : ''}</div>
        <input class="field cq-prompt" maxlength="120" placeholder="Например: Какая у меня любимая игра?" value="${esc(q.prompt)}">
        ${q.options.map((o, oi) => `<label class="cq-opt">
          <input type="radio" name="cq_correct_${qi}" value="${oi}" ${q.correct === oi ? 'checked' : ''}>
          <span class="cq-radio"></span>
          <input class="field cq-opt-input" maxlength="60" placeholder="Вариант ${oi + 1}" value="${esc(o)}">
        </label>`).join('')}
        <div class="cq-hint">Галочка слева — правильный ответ</div>
      </div>`).join('')}
    </div>
    ${list.length < 3 ? '<button class="btn btn-light" id="cqAdd">+ Добавить ещё вопрос</button>' : ''}
    <button class="btn btn-yellow" id="cqNext">Дальше</button>
    <button class="btn-back" id="cqBack">← Назад</button>
  `);
  card.querySelectorAll('.cq-item').forEach(block => {
    const qi = parseInt(block.dataset.i, 10);
    const prompt = block.querySelector('.cq-prompt');
    prompt.addEventListener('input', () => { S.customDraft[qi].prompt = prompt.value; });
    block.querySelectorAll('.cq-opt').forEach((label, oi) => {
      const inp = label.querySelector('.cq-opt-input');
      inp.addEventListener('input', () => { S.customDraft[qi].options[oi] = inp.value; });
      const radio = label.querySelector('input[type=radio]');
      radio.addEventListener('change', () => { if (radio.checked) S.customDraft[qi].correct = oi; });
    });
  });
  card.querySelectorAll('.cq-del').forEach(b => b.addEventListener('click', () => {
    S.customDraft.splice(parseInt(b.dataset.del, 10), 1);
    if (!S.customDraft.length) S.customDraft = [{ prompt: '', options: ['', '', '', ''], correct: 0 }];
    renderCustomQuestions();
  }));
  const add = $('#cqAdd');
  if (add) add.addEventListener('click', () => {
    if (S.customDraft.length < 3) S.customDraft.push({ prompt: '', options: ['', '', '', ''], correct: 0 });
    renderCustomQuestions();
  });
  $('#cqBack').addEventListener('click', viewOwnerName);
  $('#cqNext').addEventListener('click', () => {
    const valid = [];
    for (let i = 0; i < S.customDraft.length; i++) {
      const q = S.customDraft[i];
      const prompt = (q.prompt || '').trim();
      const opts = (q.options || []).map(o => (o || '').trim());
      const allEmpty = !prompt && opts.every(o => !o);
      if (allEmpty) continue;
      if (!prompt || opts.some(o => !o)) {
        toast(`Заполни вопрос ${i + 1} полностью: вопрос и 4 варианта`);
        return;
      }
      valid.push({ prompt: prompt.slice(0, 120), options: opts.map(o => o.slice(0, 60)), correct: q.correct || 0 });
    }
    S.customDraft = valid.length ? valid : [{ prompt: '', options: ['', '', '', ''], correct: 0 }];
    startOwnerQuiz();
  });
}
async function startOwnerQuiz() {
  try {
    const bank = await loadQuestions();
    const custom = (S.customDraft || []).filter(q => (q.prompt || '').trim() && (q.options || []).every(o => (o || '').trim()));
    const stdCount = Math.max(1, S.size - custom.length);
    const qs = shuffle(bank).slice(0, stdCount).map(q => ({ id: q.id, prompt: q.prompt, options: q.options }));
    custom.slice(0, 3).forEach((c, i) => {
      qs.push({ custom: true, id: 'cq' + (i + 1), prompt: c.prompt.trim().slice(0, 120), options: c.options.map(o => o.trim().slice(0, 60)) });
    });
    S.quiz = { mode: 'owner', qs, answers: Array(qs.length).fill(null), idx: 0 };
    renderQuiz();
  } catch (e) { toast('Не получилось загрузить вопросы'); }
}

/* ================= ВИКТОРИНА ================= */
function renderQuiz() {
  S.view = S.quiz.mode === 'owner' ? 'ownerQuiz' : 'friendQuiz';
  setSubpage(true);
  S.quizLocked = false;
  const q = S.quiz.qs[S.quiz.idx];
  const total = S.quiz.qs.length;
  const pct = Math.round(((S.quiz.idx + 1) / total) * 100);
  setCard(`
    <div class="progress"><span>Вопрос ${S.quiz.idx + 1} из ${total}</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    <h3>${esc(q.prompt)}</h3>
    ${q.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}
    <button class="btn-back" id="qBack">← Назад</button>
  `);
  card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
    if (S.quizLocked) return;
    S.quizLocked = true;
    const i = parseInt(b.dataset.i, 10);
    b.classList.add('chosen');
    S.quiz.answers[S.quiz.idx] = i;
    chime(880, 0.06, 0.03);
    setTimeout(() => {
      if (S.quiz.idx + 1 < S.quiz.qs.length) { S.quiz.idx++; renderQuiz(); }
      else finishQuiz();
    }, 170);
  }));
  $('#qBack').addEventListener('click', () => {
    if (S.quiz.idx > 0) { S.quiz.idx--; renderQuiz(); }
    else if (S.quiz.mode === 'owner') viewOwnerName();
    else viewFriendIntro();
  });
}

async function finishQuiz() {
  const quiz = S.quiz;
  if (quiz.mode === 'owner') {
    setCard(`<div class="center"><div class="spinner"></div><p>Собираем твою ёлку…</p></div>`);
    try {
      const payload = { name: S.ownerName, uid: getUid(), answers: quiz.qs.map((q, i) => q.custom ? ({ custom: { prompt: q.prompt, options: q.options }, choice: quiz.answers[i] }) : ({ qid: q.id, choice: quiz.answers[i] })) };
      const res = await api('/api/games', { method: 'POST', body: JSON.stringify(payload) });
      S.lastGameId = res.id;
      localStorage.setItem('yolka_last_game', res.id);
      chime(1040, 0.12, 0.04);
      viewDone(res.id);
    } catch (e) {
      toast('Ошибка: не удалось создать ёлку');
      startOwnerQuiz();
    }
  } else {
    setCard(`<div class="center"><div class="spinner"></div><p>Считаем результат…</p></div>`);
    try {
      const res = await api(`/api/games/${S.gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ player: S.playerName, uid: getUid(), answers: quiz.answers }),
      });
      S.playResult = res;
      viewFriendResult();
    } catch (e) {
      toast('Ошибка: не удалось отправить ответы');
      viewFriendIntro();
    }
  }
}

/* ================= ГОТОВО ================= */
function viewDone(gid) {
  S.view = 'done';
  setSubpage(true);
  const url = shareUrl(gid);
  setCard(`
    <div class="center">
      <div style="font-size:38px">🎄</div>
      <h2>${esc(S.ownerName)}, твоя ёлка готова!</h2>
      <p>Кидай ссылку друзьям — пусть угадывают и вешают шарики.</p>
    </div>
    <button class="btn btn-yellow" id="openTree">🎄 Моя ёлка</button>
    <button class="btn btn-light" id="shareBtn">📨 Позвать друзей</button>
    <div class="link-box" id="copyLink" title="Нажми, чтобы скопировать">${esc(url)}</div>
    <p class="center small muted" style="margin-top:12px">Пожелания откроются ${fmtReveal(null)}</p>
  `);
  $('#openTree').addEventListener('click', () => { location.hash = `#/tree/${gid}`; });
  bindShare(gid, S.ownerName);
}

/* ================= СТРАНИЦА ЁЛКИ ================= */
async function treeRoute(id) {
  S.view = 'tree';
  S.decorMode = false; treeSvg.classList.remove('decor-mode');
  setSubpage(true);
  setCard(`<div class="center"><div class="spinner"></div></div>`);
  const stillHere = () => S.view === 'tree' && location.hash.indexOf('#/tree/' + id) === 0;
  const uidQ = encodeURIComponent(getUid());
  let g;
  try { g = await api(`/api/games/${id}?uid=${uidQ}`); } catch (e) {
    if (!stillHere()) return;
    renderOrnaments([]); renderDecor([]);
    setCard(`<h2 class="center">Упс…</h2><p class="center">Такой ёлки нет или ссылка сломалась.</p><button class="btn btn-yellow" id="toLanding">🎄 На главную</button>`);
    $('#toLanding').addEventListener('click', () => { location.hash = ''; });
    return;
  }
  if (!stillHere()) return;
  if (!g.can_edit && (localStorage.getItem('yolka_last_game') === id || S.lastGameId === id)) {
    try {
      await api(`/api/games/${id}/owner`, { method: 'POST', body: JSON.stringify({ uid: getUid() }) });
      g = await api(`/api/games/${id}?uid=${uidQ}`);
    } catch (e) {}
  }
  if (!stillHere()) return;
  renderTree(g);
}

function renderTree(g) {
  S.view = 'tree';
  S.game = g; S.gameId = g.id; S.ownerName = S.ownerName || g.name;
  applyOutfit(g.outfit || 'classic');
  renderOrnaments(g.ornaments);
  renderDecor(g.decor || []);
  const d = g.score_details || {};
  const wishesBlock = g.revealed
    ? (g.ornaments.length ? `<div class="wish-box">${g.ornaments.map(o => `<div class="wish-item"><b>${esc(o.name)}:</b> ${esc(o.wish)}</div>`).join('')}</div>` : '')
    : `<div class="wish-lock">🎁 Пожелания откроются ${fmtReveal(g.revealAt)}. Пока видно только, кто уже повесил шарик.</div>`;
  const rankBadge = g.rank
    ? `<div class="center"><div class="rank-badge">🏆 #${g.rank} в глобальном рейтинге</div>
       <div class="rank-sub">Индекс красоты: ${g.score} = 100 + шарики ${d.ornaments || 0} + игрушки ${(d.toys || 0) + (d.unique_toys || 0)} + наряд ${d.outfit || 0}${d.snowman ? ' + снеговик ' + d.snowman : ''}</div></div>`
    : '';
  setCard(`
    <div class="center">
      <div style="font-size:34px">🎄</div>
      <h2>Ёлка · ${esc(g.name)}</h2>
      ${rankBadge}
      <p>${g.ornaments.length ? `Шариков на ёлке: <b>${g.ornaments.length}</b>` : 'Пока ни одного шарика. Кидай ссылку друзьям!'}</p>
    </div>
    ${g.players.length ? `<div class="player-list">${g.players.map(p => `<span class="player-chip">${esc(p.name)} — ${p.score} из ${p.total}</span>`).join('')}</div>` : ''}
    ${wishesBlock}
    <button class="btn btn-yellow" id="shareBtn">📨 Позвать друзей</button>
    <div class="link-box" id="copyLink" title="Нажми, чтобы скопировать">${esc(shareUrl(g.id))}</div>
    <div class="feature-row">
      <button class="feature-btn" id="openOutfits"><span>👗</span> Наряды и фоны</button>
      <button class="feature-btn" id="openEnvelope"><span>💌</span> Конверт</button>
    </div>
    ${g.can_edit ? '<button class="btn btn-light" id="openDecor">🧸 Нарядить ёлку</button>' : ''}
    <button class="btn btn-light" id="joinGuess">🎁 Хочу угадать эту ёлку</button>
    <button class="btn-back" id="toLanding">← На главную</button>
  `);
  bindShare(g.id, g.name);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openEnvelope').addEventListener('click', openEnvelope);
  const btnDecor = $('#openDecor');
  if (btnDecor) btnDecor.addEventListener('click', startDecor);
  $('#joinGuess').addEventListener('click', () => { location.hash = `#/g/${g.id}`; });
  $('#toLanding').addEventListener('click', () => { location.hash = ''; });
}

/* ================= КОНСТРУКТОР: НАРЯДИТЬ ЁЛКУ ================= */
function startDecor() {
  if (!S.game) return;
  if (!S.game.can_edit) { toast('Нарядить ёлку может только её владелец'); return; }
  S.decorMode = true;
  S.decorDraft = (S.game.decor || []).map(o => ({ ...o }));
  S.view = 'decor';
  setSubpage(true);
  treeSvg.classList.add('decor-mode');
  renderDecor(S.decorDraft);
  renderDecorPicker();
}
function renderDecorPicker() {
  setCard(`
    <h2 class="center">Наряди ёлку 🧸</h2>
    <p class="center small">Выбери игрушку и тыкай по ёлке, куда её повесить.</p>
    <div class="toy-grid">
      ${TOY_LIST.map(t => `<button class="toy-btn ${S.decorToy === t.id ? 'active' : ''}" data-toy="${t.id}">
        <span class="toy-emoji">${t.emoji}</span>${esc(t.name)}
      </button>`).join('')}
    </div>
    <div class="row-btns">
      <button class="btn btn-light" id="decorClear">Очистить</button>
      <button class="btn btn-yellow" id="decorDone">Готово</button>
    </div>
    <button class="btn-back" id="decorBack">← Назад к ёлке</button>
  `);
  card.querySelectorAll('.toy-btn').forEach(b => b.addEventListener('click', () => {
    S.decorToy = b.dataset.toy;
    card.querySelectorAll('.toy-btn').forEach(x => x.classList.toggle('active', x === b));
  }));
  $('#decorClear').addEventListener('click', () => {
    S.decorDraft = [];
    renderDecor(S.decorDraft);
  });
  $('#decorBack').addEventListener('click', exitDecor);
  $('#decorDone').addEventListener('click', async () => {
    const btn = $('#decorDone');
    btn.disabled = true;
    try {
      const res = await api(`/api/games/${S.gameId}/decor`, { method: 'POST', body: JSON.stringify({ uid: getUid(), decor: S.decorDraft }) });
      S.game.decor = res.decor || S.decorDraft;
      exitDecor();
      toast('Ёлка наряжена! 🧸');
    } catch (e) {
      btn.disabled = false;
      toast('Не удалось сохранить, попробуй ещё раз');
    }
  });
}
function exitDecor() {
  S.decorMode = false;
  treeSvg.classList.remove('decor-mode');
  if (S.game) renderTree(S.game); else { location.hash = ''; }
}
treeSvg.addEventListener('click', e => {
  if (!S.decorMode) return;
  const pt = treeSvg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(treeSvg.getScreenCTM().inverse());
  if (inTree(p.x, p.y)) {
    S.decorDraft.push({ toy: S.decorToy, x: +p.x.toFixed(1), y: +p.y.toFixed(1) });
    renderDecor(S.decorDraft, true);
    chime(900, 0.06, 0.03);
  } else {
    toast('Тыкай по ёлке 🙂');
  }
});

/* ================= ФЛОУ ДРУГА ================= */
async function friendRoute(id) {
  S.view = 'friendIntro';
  S.decorMode = false; treeSvg.classList.remove('decor-mode');
  setSubpage(true);
  setCard(`<div class="center"><div class="spinner"></div></div>`);
  const stillHere = () => S.view === 'friendIntro' && location.hash.indexOf('#/g/' + id) === 0;
  let g;
  try { g = await api(`/api/games/${id}?uid=${encodeURIComponent(getUid())}`); } catch (e) {
    if (!stillHere()) return;
    renderOrnaments([]); renderDecor([]);
    setCard(`<h2 class="center">Упс…</h2><p class="center">Такой ёлки нет или ссылка сломалась.</p><button class="btn btn-yellow" id="toLanding">🎄 На главную</button>`);
    $('#toLanding').addEventListener('click', () => { location.hash = ''; });
    return;
  }
  if (!stillHere()) return;
  S.game = g; S.gameId = id; S.ownerName = g.name;
  applyOutfit(g.outfit || 'classic');
  renderOrnaments(g.ornaments);
  renderDecor(g.decor || []);
  renderEnvelope();
  viewFriendIntro();
}

function viewFriendIntro() {
  S.view = 'friendIntro';
  setSubpage(true);
  const g = S.game;
  if (!g) return;
  setCard(`
    <div class="center">
      <div style="font-size:34px">🎄</div>
      <h2>${esc(g.name)}</h2>
      <p><b>${g.size} ${plural(g.size, 'вопрос', 'вопроса', 'вопросов')} о себе.</b> Угадай ответы и повесь на ёлку шарик с пожеланием!</p>
      ${g.ornaments.length ? `<p class="small muted">На ёлке уже ${g.ornaments.length} ${plural(g.ornaments.length, 'шарик', 'шарика', 'шариков')} — присоединяйся!</p>` : ''}
    </div>
    <button class="btn btn-yellow" id="startGuess">🎁 Угадывать</button>
    <button class="btn btn-light" id="makeOwn">🎄 Сделать свою ёлку</button>
    <button class="btn-back" id="toLanding">← На главную</button>
  `);
  $('#startGuess').addEventListener('click', viewFriendName);
  $('#makeOwn').addEventListener('click', () => { location.hash = ''; setTimeout(() => viewSize(), 0); });
  $('#toLanding').addEventListener('click', () => { location.hash = ''; });
}

function viewFriendName() {
  S.view = 'friendName';
  setSubpage(true);
  const saved = S.playerName || localStorage.getItem('yolka_name') || userFirstName();
  setCard(`
    <h2>Как тебя зовут?</h2>
    <p>Так ${esc(S.game.name)} увидит, кто угадывал.</p>
    <input id="playerNameInput" class="field" maxlength="40" placeholder="Имя" autocomplete="off" value="${esc(saved)}">
    <button class="btn btn-yellow" id="playerNext">Дальше</button>
    <button class="btn-back" id="backIntro">← Назад</button>
  `);
  const input = $('#playerNameInput');
  const next = () => {
    const v = input.value.trim().slice(0, 40);
    if (!v) { toast('Напиши имя'); input.focus(); return; }
    S.playerName = v; localStorage.setItem('yolka_name', v);
    const qs = S.game.questions.map(q => ({ id: q.id, prompt: q.prompt, options: q.options }));
    S.quiz = { mode: 'friend', qs, answers: Array(qs.length).fill(null), idx: 0 };
    renderQuiz();
  };
  $('#playerNext').addEventListener('click', next);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') next(); });
  $('#backIntro').addEventListener('click', viewFriendIntro);
  setTimeout(() => input.focus(), 60);
}

function viewFriendResult() {
  S.view = 'friendResult';
  setSubpage(true);
  const r = S.playResult;
  const name = S.game.name;
  const frac = r.total ? r.score / r.total : 0;
  let title, text;
  if (frac >= 1) { title = 'Идеально! 🎯'; text = `Ты знаешь ${name} на все 100%!`; }
  else if (frac >= 0.7) { title = 'Отличный результат! 🔥'; text = `Ты хорошо знаешь ${name} — ${r.score} из ${r.total}.`; }
  else if (frac >= 0.4) { title = 'Неплохо! 🙂'; text = `${r.score} из ${r.total} — есть куда расти.`; }
  else { title = 'Ну, бывает 😅'; text = `${r.score} из ${r.total}. Кажется, вы давно не болтали!`; }
  if (!S.playBallStyle) S.playBallStyle = 'classic';
  setCard(`
    <div class="center">
      <p class="small muted" style="margin:0">Твой результат</p>
      <div class="score-big">${r.score} / ${r.total}</div>
      <h3 class="mt-8">${title}</h3>
      <p>${esc(text)}</p>
    </div>
    <p class="mt-16"><b>Выбери шарик для ёлки</b> — он повиснет на ёлке с твоим пожеланием.</p>
    <div class="ball-grid" id="ballGrid"></div>
    <p class="ball-note">Платные шарики покупаются за звёзды и остаются в твоём инвентаре — ими можно украшать любые ёлки друзей.</p>
    <p class="mt-16"><b>Напиши пожелание для ${esc(name)}</b> — оно откроется ${fmtReveal(S.game.revealAt)}.</p>
    <textarea id="wishInput" class="field" maxlength="300" placeholder="С Новым годом! Пусть всё будет…"></textarea>
    <button class="btn btn-yellow" id="hangBtn">🎄 Повесить шарик</button>
  `);
  renderFriendBallGrid();
  const btn = $('#hangBtn');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const wish = $('#wishInput').value.trim();
      await api(`/api/plays/${r.playId}/wish`, { method: 'POST', body: JSON.stringify({ wish, token: r.token || '', style: S.playBallStyle || 'classic' }) });
      try { S.game = await api(`/api/games/${S.gameId}?uid=${encodeURIComponent(getUid())}`); } catch (e) {}
      renderOrnaments(S.game.ornaments, true);
      renderDecor(S.game.decor || []);
      chime(1040, 0.12, 0.04);
      viewFriendDone();
    } catch (e) {
      btn.disabled = false;
      if (String(e.message).includes('ball_not_owned')) toast('Шарик ещё не куплен');
      else toast('Не получилось повесить шарик, попробуй ещё раз');
    }
  });
}

function renderFriendBallGrid() {
  const box = $('#ballGrid');
  if (!box) return;
  box.innerHTML = BALL_STYLES.map(st => {
    const own = ballOwned(st.id);
    const badge = st.price === 0 ? '<small class="ok">бесплатно</small>' : (own ? '<small class="ok">твой ✓</small>' : `<small>${st.price} ⭐</small>`);
    return `<button class="ball-btn ${S.playBallStyle === st.id ? 'active' : ''}" data-ball="${st.id}" title="${esc(st.name)}">
      ${miniBallSvg(st.id)}<span>${esc(st.name)}</span>${badge}
    </button>`;
  }).join('');
  box.querySelectorAll('.ball-btn').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.ball;
    if (ballOwned(id)) {
      S.playBallStyle = id;
      renderFriendBallGrid();
      chime(880, 0.06, 0.03);
    } else {
      startPurchase('ball:' + id, async () => {
        await loadProfile();
        S.playBallStyle = id;
        renderFriendBallGrid();
        toast('Шарик открыт — теперь твой!');
      });
    }
  }));
}

function viewFriendDone() {
  S.view = 'friendDone';
  setSubpage(true);
  setCard(`
    <div class="center">
      <div style="font-size:40px">🎄✨</div>
      <h2>Шарик повешен!</h2>
      <p>Твой шарик красуется на ёлке <b>${esc(S.game.name)}</b>.<br>Пожелание откроется ${fmtReveal(S.game.revealAt)}.</p>
    </div>
    <button class="btn btn-yellow" id="makeOwn">🎄 Сделать свою ёлку</button>
    <button class="btn btn-light" id="viewTree">👀 Посмотреть ёлку</button>
  `);
  $('#makeOwn').addEventListener('click', () => { location.hash = ''; setTimeout(() => viewSize(), 0); });
  $('#viewTree').addEventListener('click', () => { location.hash = `#/tree/${S.gameId}`; });
}

/* ================= КТО ТЫ НА НОВОГОДНЕМ СТОЛЕ ================= */
const DISHES = {
  olivie: { name: 'Оливье', emoji: '🥗', text: 'Классика, без которой никуда. Ты надёжный, свой для всех и всегда в тему.' },
  holodets: { name: 'Холодец', emoji: '🍖', text: 'Солидный и загадочный. Тебя либо обожают, либо не понимают, но равнодушных нет.' },
  mandarin: { name: 'Мандарин', emoji: '🍊', text: 'Яркий, сладкий и создаёшь настроение одним своим видом.' },
  champaign: { name: 'Шампанское', emoji: '🥂', text: 'Праздник в чистом виде. Веселье, движ и душа компании.' },
  shuba: { name: 'Сельдь под шубой', emoji: '🐟', text: 'Неожиданное сочетание, но все в восторге. С тобой точно не скучно.' },
  tinsel: { name: 'Мишура', emoji: '✨', text: 'Лёгкий, блестящий и делаешь красоту из ничего.' },
};
const TABLE_QUIZ = [
  { q: 'Какой у тебя новогодний вайб?', opts: [['Уютная классика', 'olivie'], ['Солидно и сытно', 'holodets'], ['Сладко и ярко', 'mandarin'], ['Веселье до утра', 'champaign']] },
  { q: 'Что первым хватаешь со стола?', opts: [['Оливье', 'olivie'], ['Селёдку под шубой', 'shuba'], ['Холодец', 'holodets'], ['Мандарин', 'mandarin']] },
  { q: 'Твоё место в 00:00?', opts: [['Уже танцую', 'champaign'], ['Зажигаю бенгальский', 'tinsel'], ['Спокойно смотрю салют', 'holodets'], ['Доедаю оливье', 'olivie']] },
  { q: 'Твой главный новогодний аксессуар?', opts: [['Бокал шампанского', 'champaign'], ['Мандаринка в руке', 'mandarin'], ['Мишура на шее', 'tinsel'], ['Тарелка селёдки под шубой', 'shuba']] },
  { q: 'Что скажут о тебе друзья?', opts: [['Душа компании', 'champaign'], ['Надёжный и простой', 'olivie'], ['Загадочный', 'holodets'], ['Яркий и сладкий', 'mandarin']] },
  { q: 'Выбери цвет настроения:', opts: [['Синий', 'holodets'], ['Зелёный', 'shuba'], ['Оранжевый', 'mandarin'], ['Красный', 'tinsel']] },
];
function startTableQuiz() {
  S.quizLocked = false;
  S.table = { idx: 0, scores: {} };
  renderTableQuestion();
}
function renderTableQuestion() {
  S.view = 'tableQuiz';
  setSubpage(true);
  renderOrnaments([]); renderDecor([]);
  const item = TABLE_QUIZ[S.table.idx];
  const total = TABLE_QUIZ.length;
  const pct = Math.round(((S.table.idx + 1) / total) * 100);
  setCard(`
    <div class="icon-row"><span class="big">🥗</span> Кто ты на новогоднем столе?</div>
    <div class="progress"><span>Вопрос ${S.table.idx + 1} из ${total}</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    <h3>${esc(item.q)}</h3>
    ${item.opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o[0])}</button>`).join('')}
    <button class="btn-back" id="tableBack">← Назад</button>
  `);
  card.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
    if (S.quizLocked) return;
    S.quizLocked = true;
    const dish = item.opts[parseInt(b.dataset.i, 10)][1];
    S.table.scores[dish] = (S.table.scores[dish] || 0) + 1;
    b.classList.add('chosen');
    chime(880, 0.06, 0.03);
    setTimeout(() => {
      S.quizLocked = false;
      if (S.table.idx + 1 < TABLE_QUIZ.length) { S.table.idx++; renderTableQuestion(); }
      else renderTableResult();
    }, 170);
  }));
  $('#tableBack').addEventListener('click', () => {
    if (S.table.idx > 0) { S.table.idx--; renderTableQuestion(); }
    else { location.hash = ''; viewLanding(); }
  });
}
function renderTableResult() {
  S.view = 'tableResult';
  setSubpage(true);
  const keys = Object.keys(DISHES);
  let best = keys[0];
  for (const k of keys) if ((S.table.scores[k] || 0) > (S.table.scores[best] || 0)) best = k;
  const d = DISHES[best];
  setCard(`
    <div class="center">
      <div class="table-result-emoji">${d.emoji}</div>
      <h2>Ты — ${esc(d.name)}!</h2>
      <p>${esc(d.text)}</p>
    </div>
    <button class="btn btn-yellow" id="goCreate">🎄 Сделать свою ёлку</button>
    <button class="btn btn-light" id="againTable">🔄 Пройти ещё раз</button>
    <button class="btn-back" id="toLanding">← На главную</button>
  `);
  $('#goCreate').addEventListener('click', () => { S.ownerName = localStorage.getItem('yolka_name') || userFirstName() || ''; viewSize(); });
  $('#againTable').addEventListener('click', startTableQuiz);
  $('#toLanding').addEventListener('click', () => { location.hash = ''; viewLanding(); });
}

/* ================= РОУТЕР ================= */
async function route() {
  const h = location.hash || '';
  const mG = h.match(/^#\/g\/([a-z0-9]+)/);
  const mT = h.match(/^#\/tree\/([a-z0-9]+)/);
  if (mG) return friendRoute(mG[1]);
  if (mT) return treeRoute(mT[1]);
  return viewLanding();
}

function initCorners() {
  syncSoundBtn();
  $('#btnSound').addEventListener('click', () => {
    soundOn = !soundOn;
    localStorage.setItem('yolka_sound', soundOn ? '1' : '0');
    syncSoundBtn();
    if (soundOn) chime(880, 0.1, 0.04);
    toast(soundOn ? 'Звук включён' : 'Звук выключен');
  });
  $('#btnTop').addEventListener('click', () => openLeaderboard('global'));
  $('#btnLang').addEventListener('click', () => toast('Пока только русский 😄'));
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.getElementById('envelopeSlot').addEventListener('click', () => { if (!S.decorMode) openEnvelope(); });
}

/* ================= СТАРТ ================= */
async function init() {
  initStars();
  initSnow();
  initCorners();
  buildScene();
  window.addEventListener('hashchange', route);
  await Promise.race([refreshApiBase(), new Promise(r => setTimeout(r, 1400))]);
  loadProfile().then(() => {
    if (!treeContext() && S.view === 'landing') applyOutfit(S.profile.active_outfit || 'classic');
  });
  const sp = startParamValue();
  const mg = /^g_([a-z0-9]+)/.exec(sp);
  if (mg) {
    await friendRoute(mg[1]);
    return;
  }
  const mw = /^w_(\d+)/.exec(sp);
  const qw = new URLSearchParams(location.search).get('w');
  const wid = mw ? mw[1] : (/^\d+$/.test(qw || '') ? qw : null);
  if (wid) {
    try {
      const wish = await api('/api/wishes/view?id=' + encodeURIComponent(wid));
      await route();
      showReceivedEnvelope(wish);
      return;
    } catch (e) {}
  }
  await route();
}
init();