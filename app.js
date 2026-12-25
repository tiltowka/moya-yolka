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
  { id: 'classic', name: 'Зимняя сказка', hint: 'снег и луна', c1: '#3cc98a', c2: '#14684a', price: 0 },
  { id: 'santa', name: 'Дед Мороз летит', hint: 'летящие сани', c1: '#e85858', c2: '#8f1d2c', price: 0 },
  { id: 'aurora', name: 'Северное сияние', hint: 'волны сияния', c1: '#4fe3d0', c2: '#176c9a', price: 25 },
  { id: 'royal', name: 'Королевский салют', hint: 'фейерверки', c1: '#c04364', c2: '#4d0f27', price: 35 },
  { id: 'neon', name: 'Неоновый космос', hint: 'планеты и метеоры', c1: '#2a7bff', c2: '#141a5e', price: 20 },
  { id: 'ice', name: 'Парад планет', hint: 'парад планет', c1: '#d9f4ff', c2: '#6aa7d4', price: 30 },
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

function currentSnowmanDrawing() {
  const g = treeContext();
  if (g) return g.snowman_drawing || null;
  return (S.profile && S.profile.snowman_drawing) || null;
}
function renderSnowman() {
  const slot = document.getElementById('snowmanSlot');
  if (!slot) return;
  const drawing = currentSnowmanDrawing();
  if (drawing && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(drawing)) {
    slot.innerHTML = `<image href="${esc(drawing)}" x="400" y="412" width="190" height="230" preserveAspectRatio="xMidYMid meet" clip-path="url(#snowClip)"/>
      <rect x="400" y="412" width="190" height="230" rx="14" fill="transparent"/>`;
  } else {
    slot.innerHTML = `<g id="snowmanGroup" transform="translate(400,412)">${snowmanInner()}<rect x="0" y="0" width="190" height="230" fill="transparent"/></g>`;
  }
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
    { a: 96, b: 172, w: 46, r: 18 },
    { a: 142, b: 232, w: 64, r: 20 },
    { a: 196, b: 294, w: 84, r: 22 },
    { a: 250, b: 358, w: 104, r: 24 },
    { a: 306, b: 424, w: 126, r: 26 },
    { a: 366, b: 492, w: 148, r: 29 },
    { a: 428, b: 570, w: 172, r: 32 },
  ];
  let shape = `<ellipse cx="252" cy="646" rx="248" ry="20" fill="rgba(2,10,28,.35)"/>`;
  shape += `<rect x="${CX - 24}" y="540" width="48" height="94" rx="10" fill="url(#trunkGrad)"/>`;
  shape += `<path d="M${CX - 24} 548 Q${CX - 12} 560 ${CX - 6} 634 L${CX - 24} 634 Z" fill="rgba(0,0,0,.18)"/>`;
  let snow = '', lights = '', orns = '', sparkles = '';
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    const grad = i % 2 === 0 ? 'tierA' : 'tierB';
    shape += `<path d="M${CX} ${t.a} C${CX - t.w * 0.38} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX - t.w * 0.82} ${t.b - 52} ${CX - t.w} ${t.b - 14} L${CX + t.w} ${t.b - 14} C${CX + t.w * 0.82} ${t.b - 52} ${CX + t.w * 0.38} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX} ${t.a} Z" fill="url(#${grad})"/>`;
    shape += `<path d="M${CX - 5} ${t.a + 10} C${CX - t.w * 0.3} ${(t.a + (t.b - t.a) * 0.42).toFixed(1)} ${CX - t.w * 0.62} ${t.b - 56} ${CX - t.w * 0.78} ${t.b - 24} C${CX - t.w * 0.48} ${t.b - 58} ${CX - t.w * 0.2} ${(t.a + (t.b - t.a) * 0.55).toFixed(1)} ${CX - 5} ${t.a + 10} Z" fill="rgba(255,255,255,.06)"/>`;
    const r = t.r;
    const left = CX - t.w + r * 0.5, right = CX + t.w - r * 0.5;
    const n = Math.max(5, Math.round((right - left) / (r * 1.02)));
    for (let k = 0; k < n; k++) {
      const cx = left + (right - left) * (k / (n - 1));
      const cy = t.b - r * 0.26 + Math.sin(k * 1.6 + i) * 2.2;
      const alt = i % 2 === 0 ? 'tierB' : 'tierA';
      shape += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="url(#${grad})"/>`;
      shape += `<circle cx="${(cx + (k % 2 ? 1 : -1) * r * 0.28).toFixed(1)}" cy="${(cy - r * 0.18).toFixed(1)}" r="${(r * 0.62).toFixed(1)}" fill="url(#${alt})" opacity=".5"/>`;
      snow += `<ellipse class="snowfill" cx="${cx.toFixed(1)}" cy="${(cy - r * 0.6).toFixed(1)}" rx="${(r * 0.56).toFixed(1)}" ry="${(r * 0.23).toFixed(1)}" opacity=".97"/>`;
      snow += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy - r * 0.7).toFixed(1)}" rx="${(r * 0.28).toFixed(1)}" ry="${(r * 0.09).toFixed(1)}" fill="#fff" opacity=".92"/>`;
      if ((k + i) % 3 === 0) snow += `<path d="M${(cx - 3).toFixed(1)} ${(cy + r * 0.55).toFixed(1)} L${(cx + 3).toFixed(1)} ${(cy + r * 0.55).toFixed(1)} L${cx.toFixed(1)} ${(cy + r * 0.55 + 9 + ((k + i) % 3) * 2).toFixed(1)} Z" fill="#e9f6ff" opacity=".7"/>`;
    }
    const gy = t.b - r * 1.5;
    const half = t.w * 0.58;
    const x0 = CX - half, x1 = CX + half;
    lights += `<path d="M${x0.toFixed(1)} ${gy.toFixed(1)} Q${CX} ${(gy + 15).toFixed(1)} ${x1.toFixed(1)} ${gy.toFixed(1)}" fill="none" stroke="rgba(6,22,44,.55)" stroke-width="2"/>`;
    for (let k = 0; k < 9; k++) {
      const u = (k + 0.5) / 9;
      const bx = x0 + (x1 - x0) * u;
      const by = gy + 4 * 15 * u * (1 - u) + 1.5;
      lights += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="1.4" fill="#ffe9a8" opacity=".8"/>`;
    }
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6;
      const bx = x0 + (x1 - x0) * u;
      const by = gy + 4 * 15 * u * (1 - u) + 4;
      const cls = 'lt' + (1 + ((k + i * 2) % 5));
      const dur = (2.2 + ((k + i) % 4) * 0.5).toFixed(1);
      const off = ((k * 0.7 + i * 0.3) % 3).toFixed(1);
      lights += `<circle class="${cls}" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" filter="url(#softGlow)"><animate attributeName="opacity" values=".55;1;.55" dur="${dur}s" begin="-${off}s" repeatCount="indefinite"/></circle><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="1.6" fill="#fff" opacity=".85"/>`;
    }
    const ornDefs = [['o1', -0.48, 0.44], ['o2', 0.42, 0.5], ['o3', -0.02, 0.64], ['o4', 0.2, 0.36], ['o1', -0.25, 0.56]];
    for (let k = 0; k < 3; k++) {
      const d = ornDefs[(k * 2 + i) % ornDefs.length];
      const oc = d[0], ox = CX + t.w * d[1] + Math.sin(i * 2.1 + k) * 4, oy = t.a + (t.b - t.a) * d[2];
      const rad = 5.5 + ((i + k) % 2) * 1.5;
      orns += `<g><line x1="${ox.toFixed(1)}" y1="${(oy - rad - 8).toFixed(1)}" x2="${ox.toFixed(1)}" y2="${(oy - rad - 1).toFixed(1)}" stroke="#e8c979" stroke-width="1.2" opacity=".8"/><circle class="${oc}" cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${rad}" opacity=".96"/><rect x="${(ox - 1.8).toFixed(1)}" y="${(oy - rad - 2.4).toFixed(1)}" width="3.6" height="2.8" rx="1" fill="#e8c979"/><circle cx="${(ox - rad * 0.32).toFixed(1)}" cy="${(oy - rad * 0.32).toFixed(1)}" r="${(rad * 0.28).toFixed(1)}" fill="#fff" opacity=".6"/></g>`;
    }
  }
  const sp = [[CX - 86, 180], [CX + 96, 240], [CX - 128, 330], [CX + 140, 410], [CX - 162, 505], [CX + 168, 545], [CX - 40, 92], [CX + 70, 138], [CX - 146, 255], [CX + 150, 330]];
  sp.forEach((p, i) => { sparkles += `<path d="M${p[0]} ${p[1] - 6} L${p[0] + 1.6} ${p[1] - 1.6} L${p[0] + 6} ${p[1]} L${p[0] + 1.6} ${p[1] + 1.6} L${p[0]} ${p[1] + 6} L${p[0] - 1.6} ${p[1] + 1.6} L${p[0] - 6} ${p[1]} L${p[0] - 1.6} ${p[1] - 1.6} Z" fill="#fff" opacity=".75" class="sparkle" style="animation-delay:-${(i * 0.4).toFixed(1)}s"/>`; });
  document.getElementById('treeShape').innerHTML = shape;
  document.getElementById('treeSnow').innerHTML = snow;
  document.getElementById('treeLights').innerHTML = lights;
  document.getElementById('staticOrns').innerHTML = orns + sparkles;
  document.getElementById('starLayer').innerHTML = `<polygon points="${starPts(CX, 64, 42, 18)}" fill="url(#starGrad)" style="stroke:var(--starStroke)" stroke-width="1.5" stroke-linejoin="round" filter="url(#starGlow)"/><polygon points="${starPts(CX, 64, 24, 10)}" fill="#fff" opacity=".28"/>`;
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
/* sparkles анимация задаётся в CSS */
void 0;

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
  if (y < 100 || y > 604) return false;
  const half = Math.min(170, 22 + (y - 96) * 0.37);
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
function outfitOwned(id) { return id === 'classic' || id === 'santa' || (S.profile.outfits || []).includes(id); }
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
  let bottom = '';
  if (!owned) {
    bottom = `<div class="buy-row"><button class="btn btn-yellow" id="buyOutfit">Купить «${esc(o.name)}» за ${o.price} ⭐</button></div>`;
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
      renderSnowman();
    });
  });
  const sel = $('#selectOutfit');
  if (sel) sel.addEventListener('click', async () => {
    const ok = await commitOutfit(cur);
    if (ok) { renderOutfits(); toast('Наряд выбран ✨'); }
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
      const g = treeContext();
      if (g && g.can_edit) g.snowman_drawing = drawingData;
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
const OUTFIT_NAMES = { classic: 'Зимняя сказка', santa: 'Дед Мороз', aurora: 'Сияние', royal: 'Салют', neon: 'Космос', ice: 'Парад планет' };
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
  applyOutfit(S.profile.active_outfit || 'classic');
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
      <button class="feature-btn" id="openOutfits"><span>👗</span> Наряды и фоны</button>
      <button class="feature-btn" id="openSnowman"><span>⛄</span> Снеговик</button>
    </div>
    <button class="btn-back" id="landingTop" style="display:block;margin:10px auto 0">🏆 Глобальный рейтинг красоты</button>
    <p class="center small muted" style="margin-top:6px">Пожелания откроются ${fmtReveal(stats.revealAt)}</p>
  `);
  $('#goTable').addEventListener('click', startTableQuiz);
  $('#goCreate').addEventListener('click', viewSize);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openSnowman').addEventListener('click', openSnowman);
  $('#landingTop').addEventListener('click', () => openLeaderboard('global'));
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
      const payload = { name: S.ownerName, uid: getUid(), answers: quiz.qs.map((q, i) => ({ qid: q.id, choice: quiz.answers[i] })) };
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
      <button class="feature-btn" id="openSnowman"><span>⛄</span> Снеговик</button>
    </div>
    ${g.can_edit ? '<button class="btn btn-light" id="openDecor">🧸 Нарядить ёлку</button>' : ''}
    <button class="btn btn-light" id="joinGuess">🎁 Хочу угадать эту ёлку</button>
    <button class="btn-back" id="toLanding">← На главную</button>
  `);
  bindShare(g.id, g.name);
  $('#openOutfits').addEventListener('click', openOutfits);
  $('#openSnowman').addEventListener('click', openSnowman);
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
  renderSnowman();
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
      await api(`/api/plays/${r.playId}/wish`, { method: 'POST', body: JSON.stringify({ wish, token: r.token || '' }) });
      try { S.game = await api(`/api/games/${S.gameId}?uid=${encodeURIComponent(getUid())}`); } catch (e) {}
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
  $('#btnTop').addEventListener('click', () => openLeaderboard('global'));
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
