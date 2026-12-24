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
  profile: { uid: '', outfits: [], snowman: false, active_outfit: 'classic', snowman_drawing: null },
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
  { id: 'classic', name: 'Изумрудная классика', c1: '#3cc98a', c2: '#14684a', price: 0 },
  { id: 'aurora', name: 'Северное сияние', c1: '#4fe3d0', c2: '#176c9a', price: 25 },
  { id: 'royal', name: 'Королевский бархат', c1: '#c04364', c2: '#4d0f27', price: 35 },
  { id: 'neon', name: 'Неон', c1: '#2a7bff', c2: '#141a5e', price: 20 },
  { id: 'ice', name: 'Ледяная сказка', c1: '#d9f4ff', c2: '#6aa7d4', price: 30 },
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

const API_BASE = String(window.YOLKA_API || '').replace(/\/+$/, '');
async function api(path, opts = {}) {
  const res = await fetch(API_BASE + path, { headers: { 'Content-Type': 'application/json' }, ...opts });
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

function snowmanInner() {
  return `
    <line x1="60" y1="112" x2="18" y2="90" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>
    <line x1="60" y1="112" x2="26" y2="101" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>
    <line x1="130" y1="112" x2="172" y2="90" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>
    <line x1="130" y1="112" x2="164" y2="101" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="95" cy="165" r="48" fill="#f8fcff" stroke="#c3d8ea" stroke-width="2"/>
    <circle cx="95" cy="108" r="35" fill="#fbfdff" stroke="#c3d8ea" stroke-width="2"/>
    <circle cx="95" cy="63" r="26" fill="#ffffff" stroke="#c3d8ea" stroke-width="2"/>
    <path d="M70 52 Q95 32 120 52 L114 34 Q95 22 76 34 Z" fill="#3a4a6b"/>
    <rect x="67" y="48" width="56" height="9" rx="4" fill="#2c3a57"/>
    <circle cx="85" cy="61" r="3.2" fill="#1b2438"/><circle cx="105" cy="61" r="3.2" fill="#1b2438"/>
    <path d="M94 68 L121 73 L95 77 Z" fill="#ff8a3d"/>
    <circle cx="77" cy="72" r="4.5" fill="#ffb3c1" opacity=".6"/><circle cx="113" cy="72" r="4.5" fill="#ffb3c1" opacity=".6"/>
    <path d="M68 80 Q95 93 122 80 L124 89 Q95 103 66 89 Z" fill="#ef476f"/>
    <rect x="72" y="91" width="10" height="28" rx="4" fill="#ef476f" transform="rotate(-8 72 91)"/>
    <circle cx="95" cy="164" r="4.5" fill="#25324d"/><circle cx="95" cy="184" r="4.5" fill="#25324d"/><circle cx="95" cy="202" r="4.5" fill="#25324d"/>
  `;
}
function snowmanSVGDataURL() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 230" width="190" height="230">${snowmanInner()}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function renderSnowman() {
  const slot = document.getElementById('snowmanSlot');
  if (!slot) return;
  const drawing = S.profile && S.profile.snowman_drawing;
  if (drawing) {
    slot.innerHTML = `<image href="${drawing}" x="371" y="412" width="190" height="230" preserveAspectRatio="xMidYMid meet" clip-path="url(#snowClip)"/>
      <rect x="371" y="412" width="190" height="230" rx="14" fill="transparent"/>`;
  } else {
    slot.innerHTML = `<g id="snowmanGroup" transform="translate(371,412)">${snowmanInner()}<rect x="0" y="0" width="190" height="230" fill="transparent"/></g>`;
  }
}

function giftsSvg() {
  return `
    <ellipse cx="262" cy="626" rx="160" ry="13" fill="rgba(0,8,25,.35)"/>
    <g>
      <rect x="112" y="566" width="44" height="38" rx="3" fill="#1f9d86"/>
      <rect x="108" y="558" width="52" height="12" rx="3" fill="#2bb9a0"/>
      <rect x="130" y="558" width="8" height="46" fill="#ffd166"/>
      <rect x="108" y="577" width="52" height="7" fill="#ffd166"/>
      <circle cx="128" cy="554" r="6" fill="#ffd166"/><circle cx="140" cy="554" r="6" fill="#ffd166"/>
    </g>
    <g>
      <rect x="158" y="546" width="84" height="62" rx="4" fill="#d64545"/>
      <rect x="152" y="536" width="96" height="18" rx="4" fill="#e25858"/>
      <rect x="192" y="536" width="14" height="72" fill="#f7c948"/>
      <rect x="152" y="564" width="96" height="11" fill="#f7c948"/>
      <circle cx="189" cy="530" r="9" fill="#f7c948"/><circle cx="213" cy="530" r="9" fill="#f7c948"/>
      <circle cx="201" cy="531" r="6" fill="#e0a927"/>
    </g>
    <g>
      <rect x="228" y="578" width="48" height="36" rx="4" fill="#f4a93c"/>
      <rect x="224" y="570" width="56" height="12" rx="3" fill="#ffbe55"/>
      <rect x="248" y="570" width="8" height="44" fill="#fff1c9"/>
      <rect x="224" y="590" width="56" height="6" fill="#fff1c9"/>
      <circle cx="244" cy="566" r="6" fill="#fff1c9"/><circle cx="258" cy="566" r="6" fill="#fff1c9"/>
    </g>
    <g>
      <rect x="288" y="556" width="78" height="58" rx="4" fill="#2f5fbf"/>
      <rect x="282" y="547" width="90" height="16" rx="4" fill="#3f73d8"/>
      <rect x="321" y="547" width="12" height="67" fill="#f7c948"/>
      <rect x="282" y="573" width="90" height="10" fill="#f7c948"/>
      <circle cx="317" cy="542" r="8" fill="#f7c948"/><circle cx="337" cy="542" r="8" fill="#f7c948"/>
      <circle cx="327" cy="543" r="5" fill="#e0a927"/>
    </g>
  `;
}

function buildScene() {
  const CX = 262;
  const tiers = [
    { a: 106, b: 205, w: 52, r: 20 },
    { a: 168, b: 282, w: 76, r: 22 },
    { a: 236, b: 356, w: 98, r: 24 },
    { a: 296, b: 432, w: 120, r: 26 },
    { a: 362, b: 510, w: 142, r: 29 },
    { a: 428, b: 590, w: 166, r: 32 },
  ];
  let shape = `<ellipse cx="268" cy="644" rx="245" ry="20" fill="rgba(2,10,28,.35)"/>`;
  shape += `<rect x="${CX - 23}" y="545" width="46" height="88" rx="9" fill="url(#trunkGrad)"/>`;
  let snow = '', lights = '', orns = '';
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    const grad = i % 2 === 0 ? 'tierA' : 'tierB';
    shape += `<path d="M${CX} ${t.a} C${CX - t.w * 0.4} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX - t.w * 0.82} ${t.b - 52} ${CX - t.w} ${t.b - 14} L${CX + t.w} ${t.b - 14} C${CX + t.w * 0.82} ${t.b - 52} ${CX + t.w * 0.4} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX} ${t.a} Z" fill="url(#${grad})"/>`;
    const r = t.r;
    const left = CX - t.w + r * 0.55, right = CX + t.w - r * 0.55;
    const n = Math.max(4, Math.round((right - left) / (r * 1.12)));
    for (let k = 0; k < n; k++) {
      const cx = left + (right - left) * (k / (n - 1));
      const cy = t.b - r * 0.28 + Math.sin(k * 1.7 + i) * 2;
      shape += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="url(#${grad})"/>`;
      snow += `<ellipse class="snowfill" cx="${cx.toFixed(1)}" cy="${(cy - r * 0.62).toFixed(1)}" rx="${(r * 0.56).toFixed(1)}" ry="${(r * 0.24).toFixed(1)}" opacity=".97"/>`;
      snow += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy - r * 0.72).toFixed(1)}" rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.1).toFixed(1)}" fill="#fff" opacity=".9"/>`;
    }
    const gy = t.b - r * 1.55;
    const half = t.w * 0.6;
    const x0 = CX - half, x1 = CX + half;
    lights += `<path d="M${x0.toFixed(1)} ${gy.toFixed(1)} Q${CX} ${(gy + 16).toFixed(1)} ${x1.toFixed(1)} ${gy.toFixed(1)}" fill="none" stroke="rgba(6,22,44,.55)" stroke-width="2"/>`;
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) / 5;
      const bx = x0 + (x1 - x0) * u;
      const by = gy + 4 * 16 * u * (1 - u) + 4;
      const cls = 'lt' + (1 + ((k + i) % 5));
      lights += `<circle class="${cls}" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" filter="url(#softGlow)"/><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="1.6" fill="#fff" opacity=".85"/>`;
    }
    for (let k = 0; k < 2; k++) {
      const defs = [['o1', -0.42, 0.42], ['o2', 0.38, 0.5], ['o3', -0.05, 0.62]];
      const [oc, fx, fy] = defs[(k + i) % 3];
      const ox = CX + t.w * fx;
      const oy = t.a + (t.b - t.a) * fy;
      const rad = 6 + ((i + k) % 2) * 1.5;
      orns += `<g><circle class="${oc}" cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${rad}" opacity=".95"/><circle cx="${(ox - rad * 0.3).toFixed(1)}" cy="${(oy - rad * 0.3).toFixed(1)}" r="${(rad * 0.28).toFixed(1)}" fill="#fff" opacity=".55"/></g>`;
    }
  }
  document.getElementById('treeShape').innerHTML = shape;
  document.getElementById('treeSnow').innerHTML = snow;
  document.getElementById('treeLights').innerHTML = lights;
  document.getElementById('staticOrns').innerHTML = orns;
  document.getElementById('starLayer').innerHTML = `<polygon points="${starPts(CX, 72, 42, 18)}" fill="url(#starGrad)" style="stroke:var(--starStroke)" stroke-width="1.5" stroke-linejoin="round" filter="url(#starGlow)"/>`;
  document.getElementById('giftsLayer').innerHTML = giftsSvg();
  renderSnowman();
  renderDecor((S.game && S.game.decor) || S.decorDraft || []);
}

/* ---------- друзья-шарики ---------- */
function renderOrnaments(ors, animateLast = false) {
  if (!ors || !ors.length) { ornLayer.innerHTML = ''; return; }
  ornLayer.innerHTML = ors.map((o, i) => {
    const anim = (animateLast && i === ors.length - 1) ? ' orn-pop' : '';
    const x = o.x, y = o.y;
    return `<g class="orn${anim}">
      <line x1="${x}" y1="${y - 19}" x2="${x}" y2="${y - 10}" stroke="#d9b45a" stroke-width="2.4"/>
      <circle cx="${x}" cy="${y}" r="11.5" fill="${esc(o.color)}" stroke="rgba(0,0,0,.28)" stroke-width="1.5"/>
      <rect x="${x - 3.2}" y="${y - 15}" width="6.4" height="4.5" rx="2" fill="#e0c07a"/>
      <circle cx="${x - 3.8}" cy="${y - 3.8}" r="3.1" fill="#fff" opacity=".6"/>
      <title>${esc(o.name)} — ${o.score} из ${o.total}</title>
    </g>`;
  }).join('');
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
  if (y < 112 || y > 586) return false;
  const half = Math.min(166, 26 + (y - 106) * 0.36);
  return Math.abs(x - 262) <= half;
}

/* ---------- профиль / покупки ---------- */
function applyOutfit(o) { document.body.dataset.outfit = o || 'classic'; }

async function loadProfile() {
  try {
    const p = await api('/api/profile?uid=' + encodeURIComponent(getUid()));
    S.profile = p;
    applyOutfit(p.active_outfit || 'classic');
  } catch (e) { applyOutfit('classic'); }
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

async function startPurchase(product, onPaid) {
  if (!inTelegram()) { toast('Оплата звёздами работает в Telegram ⭐'); return; }
  try {
    const inv = await api('/api/pay/invoice', { method: 'POST', body: JSON.stringify({ uid: getUid(), product }) });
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
    else toast('Не удалось создать счёт');
  }
}

/* ================= МОДАЛКИ ================= */
function showModal() { modal.classList.remove('hidden'); }
function closeModal() {
  modal.classList.add('hidden');
  if (S.previewOutfit && S.previewOutfit !== S.profile.active_outfit) {
    const owed = S.previewOutfit === 'classic' || (S.profile.outfits || []).includes(S.previewOutfit);
    if (!owed) applyOutfit(S.profile.active_outfit);
  }
  S.previewOutfit = null;
}

/* наряды */
function outfitOwned(id) { return id === 'classic' || (S.profile.outfits || []).includes(id); }
function openOutfits() {
  S.previewOutfit = S.profile.active_outfit || 'classic';
  applyOutfit(S.previewOutfit);
  showModal();
  renderOutfits();
}
function renderOutfits() {
  const cur = S.previewOutfit;
  const owned = outfitOwned(cur);
  const o = OUTFIT_LIST.find(x => x.id === cur);
  let bottom = '';
  if (!owned) {
    bottom = `<div class="buy-row"><button class="btn btn-yellow" id="buyOutfit">Купить «${esc(o.name)}» за ${o.price} ⭐</button></div>`;
  } else if ((S.profile.active_outfit || 'classic') !== cur) {
    bottom = `<div class="buy-row"><button class="btn btn-yellow" id="selectOutfit">Выбрать этот наряд</button></div>`;
  }
  modalContent.innerHTML = `
    <h2>Наряды для ёлки 👗</h2>
    <p class="small">Эксклюзивные цветовые темы за звёзды Telegram ⭐. Жми на карточку, чтобы примерить.</p>
    <div class="outfit-grid">
      ${OUTFIT_LIST.map(x => {
        const own = outfitOwned(x.id);
        const active = (S.profile.active_outfit || 'classic') === x.id;
        return `<button class="outfit-card ${cur === x.id ? 'selected' : ''}" data-outfit="${x.id}">
          <span class="outfit-swatch" style="background: linear-gradient(145deg, ${x.c1}, ${x.c2})"></span>
          <b>${esc(x.name)}</b>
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
      try {
        const p = await api('/api/profile/outfit', { method: 'POST', body: JSON.stringify({ uid: getUid(), outfit: id }) });
        S.profile = p; applyOutfit(p.active_outfit);
      } catch (e) { toast('Не получилось выбрать наряд'); }
    }
    renderOutfits();
  }));
  const buy = $('#buyOutfit');
  if (buy) buy.addEventListener('click', () => {
    const product = 'outfit:' + cur;
    startPurchase(product, async () => {
      await loadProfile();
      S.previewOutfit = S.profile.active_outfit;
      applyOutfit(S.profile.active_outfit);
      renderOutfits();
      renderSnowman();
    });
  });
  const sel = $('#selectOutfit');
  if (sel) sel.addEventListener('click', async () => {
    try {
      const p = await api('/api/profile/outfit', { method: 'POST', body: JSON.stringify({ uid: getUid(), outfit: cur }) });
      S.profile = p; applyOutfit(p.active_outfit); renderOutfits(); toast('Наряд выбран ✨');
    } catch (e) { toast('Не получилось выбрать наряд'); }
  });
  $('#closeOutfits').addEventListener('click', closeModal);
}

/* снеговик */
function openSnowman() {
  showModal();
  if (!S.profile.snowman) {
    modalContent.innerHTML = `
      <h2>Снеговик-художник ⛄</h2>
      <p>Раскрась снеговика как душе угодно — рисунок сохранится на твоей ёлке. Разблокировка навсегда.</p>
      <div class="snow-preview"><img src="${snowmanSVGDataURL()}" alt="Снеговик"></div>
      <button class="btn btn-yellow" id="buySnowman">Разблокировать за 15 ⭐</button>
      <p class="small center muted" style="margin-top:10px">Оплата звёздами Telegram ⭐</p>
    `;
    $('#buySnowman').addEventListener('click', () => startPurchase('snowman', async () => {
      await loadProfile();
      renderSnowman();
      openSnowman();
      toast('Снеговик разблокирован! Рисуй 🎨');
    }));
    return;
  }
  modalContent.innerHTML = `
    <h2>Раскрась снеговика ⛄</h2>
    <p class="small">Рисуй прямо по снеговику — результат сохранится на ёлке.</p>
    <div class="canvas-wrap"><canvas id="snowCanvas" width="380" height="460"></canvas></div>
    <div class="palette" id="snowPalette">
      ${['#ef476f', '#ff8a3d', '#ffd166', '#62d2a2', '#4cc9f0', '#8b6cff', '#ff7da8', '#1b2438'].map((c, i) => `<button class="swatch ${i === 0 && !S.snowEraser ? 'active' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}
      <button class="swatch eraser ${S.snowEraser ? 'active' : ''}" data-color="eraser" title="Ластик">🧽</button>
    </div>
    <div class="brush-row">
      ${[4, 8, 14].map(b => `<button class="brush-btn ${S.snowBrush === b ? 'active' : ''}" data-brush="${b}"><span class="brush-dot" style="width:${b}px;height:${b}px"></span> ${b}</button>`).join('')}
    </div>
    <div class="row-btns">
      <button class="btn btn-light" id="snowClear">Очистить</button>
      <button class="btn btn-yellow" id="snowSave">Сохранить</button>
    </div>
  `;
  initSnowEditor();
}

function initSnowEditor() {
  const canvas = $('#snowCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let drawing = false, last = null;

  function paintBase(useSaved) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    if (useSaved && S.profile.snowman_drawing) {
      const im = new Image();
      im.onload = () => ctx.drawImage(im, 0, 0, W, H);
      im.src = S.profile.snowman_drawing;
      return;
    }
    ctx.fillStyle = '#eef7ff';
    ctx.fillRect(0, 0, W, H);
    // снежинки на фоне
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    ctx.fillStyle = 'rgba(150,190,235,.32)';
    for (let i = 0; i < 46; i++) {
      ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, W, H);
    img.src = snowmanSVGDataURL();
  }
  paintBase(true);

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  function stroke(a, b) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = S.snowEraser ? '#eef7ff' : S.snowColor;
    ctx.lineWidth = S.snowBrush * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    drawing = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    last = pos(e);
    stroke(last, { x: last.x + 0.1, y: last.y + 0.1 });
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e);
    stroke(last, p);
    last = p;
  });
  ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { drawing = false; }));

  modalContent.querySelectorAll('#snowPalette .swatch').forEach(b => b.addEventListener('click', () => {
    modalContent.querySelectorAll('#snowPalette .swatch').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    if (b.dataset.color === 'eraser') { S.snowEraser = true; }
    else { S.snowEraser = false; S.snowColor = b.dataset.color; }
  }));
  modalContent.querySelectorAll('.brush-btn').forEach(b => b.addEventListener('click', () => {
    modalContent.querySelectorAll('.brush-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    S.snowBrush = parseInt(b.dataset.brush, 10);
  }));
  $('#snowClear').addEventListener('click', () => paintBase(false));
  $('#snowSave').addEventListener('click', async () => {
    const btn = $('#snowSave');
    btn.disabled = true;
    try {
      const drawingData = canvas.toDataURL('image/png');
      await api('/api/profile/snowman', { method: 'POST', body: JSON.stringify({ uid: getUid(), drawing: drawingData }) });
      S.profile.snowman_drawing = drawingData;
      renderSnowman();
      closeModal();
      toast('Снеговик сохранён на ёлке! ⛄');
    } catch (e) {
      btn.disabled = false;
      if (String(e.message).includes('not_unlocked')) toast('Снеговик ещё не разблокирован');
      else toast('Не удалось сохранить рисунок :(');
    }
  });
}

/* рейтинг */
function openLeaderboard(tab) {
  S.modalTab = tab || 'players';
  showModal();
  modalContent.innerHTML = `
    <h2 class="center">Рейтинг 🏆</h2>
    <div class="tabs">
      <button class="tab ${S.modalTab === 'players' ? 'active' : ''}" data-tab="players">Лучшие игроки</button>
      <button class="tab ${S.modalTab === 'trees' ? 'active' : ''}" data-tab="trees">Ёлки</button>
    </div>
    <div id="lbBody"><div class="spinner"></div></div>
  `;
  modalContent.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { S.modalTab = t.dataset.tab; openLeaderboard(t.dataset.tab); }));
  loadLeaderboard(S.modalTab);
}
async function loadLeaderboard(tab) {
  const body = $('#lbBody');
  if (!body) return;
  try {
    if (tab === 'players') {
      const data = await api('/api/leaderboard/players');
      if (!data.items.length) { body.innerHTML = `<p class="lb-empty">Пока никто не играл. Сделай ёлку и позови друзей!</p>`; return; }
      const medals = ['🥇', '🥈', '🥉'];
      body.innerHTML = data.items.map((it, i) => {
        const pct = it.total ? Math.round(it.score / it.total * 100) : 0;
        return `<button class="lb-item" data-game="${it.game_id}">
          <span class="place">${medals[i] || (i + 1)}</span>
          <span class="who">${esc(it.player)} <small style="opacity:.55;font-weight:700">· ${esc(it.game_name)}</small></span>
          <span class="cnt">${it.score}/${it.total} · ${pct}%</span>
        </button>`;
      }).join('');
      body.querySelectorAll('.lb-item').forEach(b => b.addEventListener('click', () => { closeModal(); location.hash = `#/tree/${b.dataset.game}`; }));
    } else {
      const data = await api('/api/leaderboard');
      if (!data.items.length) { body.innerHTML = `<p class="lb-empty">Пока нет наряженных ёлок. Будь первым!</p>`; return; }
      const medals = ['🥇', '🥈', '🥉'];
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
function shareUrl(gid) { return `${location.origin}${location.pathname}#/g/${gid}`; }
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
async function viewLanding() {
  S.view = 'landing';
  S.decorMode = false; treeSvg.classList.remove('decor-mode');
  setSubpage(false);
  renderOrnaments([]);
  renderDecor([]);
  let stats = { plays: 0, revealAt: null };
  try { stats = await api('/api/stats'); } catch (e) {}
  if (S.view !== 'landing') return;
  setCard(`
    <div class="icon-row"><span class="big">👥</span> Сыграно ${stats.plays} ${plural(stats.plays, 'игра', 'игры', 'игр')}</div>
    <p class="center">Друзья угадывают ответы и вешают шарик с пожеланием — чем лучше знают тебя, тем выше висят.</p>
    <button class="pill-card green" id="goTable"><span class="ico">🥗</span><span><b>Кто ты на новогоднем столе?</b><small>6 вопросов, меньше минуты</small></span></button>
    <button class="pill-card yellow" id="goCreate"><span class="ico">🎄</span><span><b>Сделать свою ёлку</b><small>Минута, и можно звать друзей</small></span></button>
    <div class="feature-row">
      <button class="feature-btn" id="openOutfits"><span>👗</span> Наряды ёлки</button>
      <button class="feature-btn" id="openSnowman"><span>⛄</span> Снеговик</button>
    </div>
    <p class="center small muted" style="margin-top:12px">Пожелания откроются ${fmtReveal(stats.revealAt)}</p>
  `);
  $('#goTable').addEventListener('click', startTableQuiz);
  $('#goCreate').addEventListener('click', viewSize);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openSnowman').addEventListener('click', openSnowman);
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
    startOwnerQuiz();
  };
  $('#ownerNext').addEventListener('click', next);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') next(); });
  $('#backSize').addEventListener('click', viewSize);
  setTimeout(() => input.focus(), 60);
}

async function startOwnerQuiz() {
  try {
    const bank = await loadQuestions();
    const qs = shuffle(bank).slice(0, S.size);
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
      const payload = { name: S.ownerName, answers: quiz.qs.map((q, i) => ({ qid: q.id, choice: quiz.answers[i] })) };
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
        body: JSON.stringify({ player: S.playerName, answers: quiz.answers }),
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
  let g;
  try { g = await api(`/api/games/${id}`); } catch (e) {
    renderOrnaments([]); renderDecor([]);
    setCard(`<h2 class="center">Упс…</h2><p class="center">Такой ёлки нет или ссылка сломалась.</p><button class="btn btn-yellow" id="toLanding">🎄 На главную</button>`);
    $('#toLanding').addEventListener('click', () => { location.hash = ''; });
    return;
  }
  if (S.view !== 'tree') return;
  renderTree(g);
}

function renderTree(g) {
  S.view = 'tree';
  S.game = g; S.gameId = g.id; S.ownerName = S.ownerName || g.name;
  renderOrnaments(g.ornaments);
  renderDecor(g.decor || []);
  const wishesBlock = g.revealed
    ? (g.ornaments.length ? `<div class="wish-box">${g.ornaments.map(o => `<div class="wish-item"><b>${esc(o.name)}:</b> ${esc(o.wish)}</div>`).join('')}</div>` : '')
    : `<div class="wish-lock">🎁 Пожелания откроются ${fmtReveal(g.revealAt)}. Пока видно только, кто уже повесил шарик.</div>`;
  setCard(`
    <div class="center">
      <div style="font-size:34px">🎄</div>
      <h2>Ёлка · ${esc(g.name)}</h2>
      <p>${g.ornaments.length ? `Шариков на ёлке: <b>${g.ornaments.length}</b>` : 'Пока ни одного шарика. Кидай ссылку друзьям!'}</p>
    </div>
    ${g.players.length ? `<div class="player-list">${g.players.map(p => `<span class="player-chip">${esc(p.name)} — ${p.score} из ${p.total}</span>`).join('')}</div>` : ''}
    ${wishesBlock}
    <button class="btn btn-yellow" id="shareBtn">📨 Позвать друзей</button>
    <div class="link-box" id="copyLink" title="Нажми, чтобы скопировать">${esc(shareUrl(g.id))}</div>
    <div class="feature-row">
      <button class="feature-btn" id="openOutfits"><span>👗</span> Наряды</button>
      <button class="feature-btn" id="openSnowman"><span>⛄</span> Снеговик</button>
    </div>
    <button class="btn btn-light" id="openDecor">🧸 Нарядить ёлку</button>
    <button class="btn btn-light" id="joinGuess">🎁 Хочу угадать эту ёлку</button>
    <button class="btn-back" id="toLanding">← На главную</button>
  `);
  bindShare(g.id, g.name);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openSnowman').addEventListener('click', openSnowman);
  $('#openDecor').addEventListener('click', startDecor);
  $('#joinGuess').addEventListener('click', () => { location.hash = `#/g/${g.id}`; });
  $('#toLanding').addEventListener('click', () => { location.hash = ''; });
}

/* ================= КОНСТРУКТОР: НАРЯДИТЬ ЁЛКУ ================= */
function startDecor() {
  if (!S.game) return;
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
      const res = await api(`/api/games/${S.gameId}/decor`, { method: 'POST', body: JSON.stringify({ decor: S.decorDraft }) });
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
  let g;
  try { g = await api(`/api/games/${id}`); } catch (e) {
    renderOrnaments([]); renderDecor([]);
    setCard(`<h2 class="center">Упс…</h2><p class="center">Такой ёлки нет или ссылка сломалась.</p><button class="btn btn-yellow" id="toLanding">🎄 На главную</button>`);
    $('#toLanding').addEventListener('click', () => { location.hash = ''; });
    return;
  }
  if (S.view !== 'friendIntro') return;
  S.game = g; S.gameId = id; S.ownerName = g.name;
  renderOrnaments(g.ornaments);
  renderDecor(g.decor || []);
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
  setCard(`
    <div class="center">
      <p class="small muted" style="margin:0">Твой результат</p>
      <div class="score-big">${r.score} / ${r.total}</div>
      <h3 class="mt-8">${title}</h3>
      <p>${esc(text)}</p>
    </div>
    <p class="mt-16"><b>Напиши пожелание для ${esc(name)}</b> — оно появится на твоём шарике и откроется ${fmtReveal(S.game.revealAt)}.</p>
    <textarea id="wishInput" class="field" maxlength="300" placeholder="С Новым годом! Пусть всё будет…"></textarea>
    <button class="btn btn-yellow" id="hangBtn">🎄 Повесить шарик</button>
  `);
  const btn = $('#hangBtn');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const wish = $('#wishInput').value.trim();
      await api(`/api/plays/${r.playId}/wish`, { method: 'POST', body: JSON.stringify({ wish }) });
      try { S.game = await api(`/api/games/${S.gameId}`); } catch (e) {}
      renderOrnaments(S.game.ornaments, true);
      renderDecor(S.game.decor || []);
      chime(1040, 0.12, 0.04);
      viewFriendDone();
    } catch (e) {
      btn.disabled = false;
      toast('Не получилось повесить шарик, попробуй ещё раз');
    }
  });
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
  $('#btnTop').addEventListener('click', () => openLeaderboard('players'));
  $('#btnLang').addEventListener('click', () => toast('Пока только русский 😄'));
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.getElementById('snowmanSlot').addEventListener('click', () => { if (!S.decorMode) openSnowman(); });
}

/* ================= СТАРТ ================= */
async function init() {
  initStars();
  initSnow();
  initCorners();
  await loadProfile();
  buildScene();
  window.addEventListener('hashchange', route);
  await route();
}
init();
