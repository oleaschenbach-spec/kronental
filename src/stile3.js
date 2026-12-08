// Stilentwurf: Kronental von oben, im Fantasy-Pixel-Stil.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './stile3.css';
import { cv, px, rng, hash, vnoise, bayer, sprite, hexRgb } from './pixel/core.js';
import * as S from './pixel/sprites.js';

const W = 512, H = 384, C = S.CELL;
const OX = 112, OY = 48; // linke obere Ecke der Lichtung (12 x 12 Felder)
const N = 12;

// ---------- Das Dorf (Spielstand zur Vorschau) ----------
const V = {
  '3,6': 'settlement', '4,6': 'road', '5,6': 'city', '6,6': 'road', '7,6': 'settlement',
  '5,5': 'road', '5,4': 'road', '5,3': 'settlement',
  '2,5': 'wald', '4,5': 'acker', '2,7': 'weide', '4,7': 'huegel', '6,5': 'gebirge', '6,7': 'gold', '8,5': 'wald', '8,7': 'acker',
  '4,2': 'weide', '6,2': 'acker', '4,4': 'wald', '6,4': 'huegel',
  '3,5': 'muehle', '3,7': 'weberei', '5,7': 'markt', '7,5': 'ritter', '7,7': 'lager', '4,3': 'saegewerk', '5,2': 'kloster',
};
const STOCK = { '2,5': 2, '4,5': 3, '2,7': 1, '4,7': 0, '6,5': 2, '6,7': 1, '8,5': 1, '8,7': 2, '4,2': 3, '6,2': 1, '4,4': 2, '6,4': 0 };
const TARGETS = ['2,6', '8,6', '6,3']; // leuchtende Bauplätze für die gewählte Straße
const PATHY = new Set(['road', 'settlement', 'city']);

// ---------- Gelände ----------
const ry = OY + 6 * C + 12;                       // Höhe des Pfads zur Brücke
const rx = y => OX - 46 + 8 * Math.sin(y / 41) + 3 * Math.sin(y / 13); // Fluss-Mitte
const shoreX = y => OX + N * C + 18 + 5 * Math.sin(y / 21) + 3 * Math.sin(y / 8 + 1);
const inClearing = (x, y, m = 0) => x >= OX - m && x < OX + N * C + m && y >= OY - m && y < OY + N * C + m;

const segs = [];
for (const [k, v] of Object.entries(V)) {
  if (!PATHY.has(v)) continue;
  const [x, y] = k.split(',').map(Number);
  for (const [a, b] of [[1, 0], [0, 1]]) {
    if (PATHY.has(V[`${x + a},${y + b}`])) {
      segs.push([OX + x * C + 12, OY + y * C + 14, OX + (x + a) * C + 12, OY + (y + b) * C + 14, 4.5]);
    }
  }
}
segs.push([OX - 3, ry, rx(ry), ry, 3.5], [rx(ry), ry, -10, ry + 6, 3.5]);

function segDist(x, y, [x1, y1, x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}
const pathVal = (x, y) => Math.min(...segs.map(s => segDist(x, y, s) - s[4]));

// Typ je Pixel: 0 Gras, 1 Weg, 2 Wasser/Ufer
const kind = new Uint8Array(W * H);

function drawGround(ctx) {
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const G = S.PAL.grass.map(hexRgb), WA = S.PAL.water.map(hexRgb), SA = S.PAL.sand.map(hexRgb);
  const EDGE = hexRgb('#2e6a22'), PSH = hexRgb('#4c9e2e');
  const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const water = (x, y) => {
    if (y % 5 === 0 && hash(x >> 2, y) % 6 === 0) return WA[2];
    return vnoise(x, y, 18) + bayer(x, y) * 0.3 > 0.62 ? WA[4] : WA[0];
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, k = y * W + x;
    const sd = x - shoreX(y);
    if (sd >= -1) {
      kind[k] = 2;
      put(i, sd < 0 ? EDGE : sd < 3 ? SA[0] : sd < 4 ? WA[3] : sd < 7 ? WA[1] : water(x, y));
      continue;
    }
    const rd = Math.abs(x - rx(y));
    if (rd < 7.5) {
      kind[k] = 2;
      put(i, rd >= 6.5 ? EDGE : rd >= 5.5 ? WA[3] : rd >= 4 ? WA[1] : water(x, y));
      continue;
    }
    const pv = pathVal(x, y);
    if (pv < 1) {
      kind[k] = 1;
      put(i, pv >= 0 ? SA[2] : hash(x, y) % 9 === 0 ? SA[1] : SA[0]);
      continue;
    }
    if (pv < 2 && y > 0) { put(i, PSH); continue; }
    const v = vnoise(x, y, 22) + bayer(x, y) * 0.22;
    put(i, v > 0.6 ? G[0] : G[1]);
  }
  ctx.putImageData(img, 0, 0);

  // Grashalme und Blumen
  const isGrass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === 0;
  for (let gy = 0; gy < H; gy += 6) for (let gx = 0; gx < W; gx += 6) {
    const h = hash(gx, gy);
    if (h % 3) continue;
    const x = gx + (h % 5), y = gy + ((h >>> 4) % 5);
    if (!isGrass(x, y) || !isGrass(x + 2, y)) continue;
    const c = (h >>> 8) % 4 === 0 ? S.PAL.grass[3] : S.PAL.grass[2];
    px(ctx, c, x, y); px(ctx, c, x + 1, y - 1); px(ctx, c, x + 2, y);
  }
  const FL = [['#ffffff', '#ffd84a'], ['#ffd84a', '#f08a20'], ['#ff7aa8', '#ffffff'], ['#8ab8ff', '#ffffff'], ['#ff5a4a', '#ffd84a']];
  for (let gy = 2; gy < H; gy += 11) for (let gx = 2; gx < W; gx += 11) {
    const h = hash(gx * 3, gy * 7);
    if (h % 4) continue;
    const x = gx + (h % 7), y = gy + ((h >>> 5) % 7);
    if (!isGrass(x - 1, y) || !isGrass(x + 1, y) || !isGrass(x, y - 1) || !isGrass(x, y + 1)) continue;
    const cellKey = `${Math.floor((x - OX) / C)},${Math.floor((y - OY) / C)}`;
    if (inClearing(x, y) && V[cellKey]) continue;
    const [p, c] = FL[(h >>> 9) % FL.length];
    px(ctx, p, x - 1, y); px(ctx, p, x + 1, y); px(ctx, p, x, y - 1); px(ctx, S.PAL.grass[2], x, y + 1); px(ctx, c, x, y);
  }
}

// ---------- Objekte ----------
const cache = {};
const cached = (key, make) => (cache[key] ||= make());
function treeSprite(type, v) {
  return cached(`${type}${v}`, () => sprite(36, 46, g => {
    if (type === 'pine') S.pine(g, 18, 43, 15 + v * 2);
    else if (type === 'autumn') S.treeRound(g, 18, 43, 5 + v, S.PAL.leafAutumn);
    else if (type === 'abush') S.bush(g, 18, 43, S.PAL.leafAutumn, 3 + v);
    else if (type === 'bush') S.bush(g, 18, 43, S.PAL.leaf, 2 + v);
    else if (type === 'hay') S.haystack(g, 18, 43);
    else if (type === 'rock') S.rock(g, 18, 43, 2 + v);
    else if (type === 'peak') S.peak(g, 18, 43, 14 + v * 2, 8 + v);
    else S.treeRound(g, 18, 43, 5 + v);
  }));
}
function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(20,60,10,0.25)';
  for (let dy = -1; dy <= 1; dy++) {
    const ww = Math.round(w * (dy === 0 ? 1 : 0.7));
    ctx.fillRect(Math.round(x - ww), Math.round(y + dy), ww * 2, 1);
  }
}

function buildDrawables() {
  const list = [];
  const add = (x, y, type, v, sh = 0) => list.push({ y, draw: g => { if (sh) shadow(g, x, y, sh); g.drawImage(treeSprite(type, v), x - 18, y - 43); } });

  // Berge oben links
  for (let row = 0, y = 6; y < 150; y += 10, row++) {
    for (let x = -6 + (row % 2) * 7; x < rx(y) - 13; x += 14) add(x, y, 'peak', hash(x, y) % 3);
  }
  for (let row = 0, y = 4; y < 34; y += 10, row++) {
    for (let x = rx(y) + 16 + (row % 2) * 7; x < OX + 40; x += 14) add(x, y, 'peak', hash(x, y) % 3);
  }
  // Wälder, Wiesen und Deko außerhalb der Lichtung
  for (let gy = 0; gy < H + 40; gy += 9) for (let gx = -4; gx < W; gx += 9) {
    const h = hash(gx, gy + 999);
    const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
    if (inClearing(x, y + 8, 4)) continue;
    if (x > shoreX(y) - 9 || Math.abs(x - rx(y)) < 12) continue;
    if (x < OX + 4 && Math.abs(y - ry) < 11) continue;
    const mountains = (y < 150 && x < rx(y) - 8) || (y < 38 && x < OX + 44);
    if (mountains) continue;
    const r = (h >>> 7) % 100;
    const n = vnoise(x, y, 46);
    let type = null;
    if (y > OY + N * C + 4) {           // Wiese unten: Herbstbäume, Heu, Büsche
      if (r < 18) type = 'autumn'; else if (r < 30) type = 'abush'; else if (r < 36) type = 'hay'; else if (r < 44) type = 'tree'; else if (r < 50) type = 'bush';
    } else if (x < OX) {                // dichter Wald links
      if (r < 88) type = n < 0.55 ? 'pine' : (n > 0.72 ? 'autumn' : 'tree');
    } else if (y < OY) {                // Waldrand oben
      if (r < 80) type = n > 0.62 ? 'autumn' : n < 0.38 ? 'pine' : 'tree';
    } else if (r < 30) type = r < 12 ? 'bush' : r < 20 ? 'tree' : 'rock';
    if (!type) continue;
    const v = (h >>> 12) % 3;
    add(x, y, type, v, ['tree', 'autumn', 'pine'].includes(type) ? 6 : 0);
  }
  // Deko in leeren Feldern der Lichtung
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    const k = `${cx},${cy}`;
    if (V[k] || TARGETS.includes(k)) continue;
    const h = hash(cx * 7 + 3, cy * 13 + 5);
    const border = cx === 0 || cy === 0 || cx === N - 1 || cy === N - 1;
    const x = OX + cx * C + 6 + (h % 12), y = OY + cy * C + 10 + ((h >>> 4) % 12);
    if (border && h % 3 === 0) add(x, y, h % 2 ? 'tree' : 'pine', (h >>> 6) % 2, 6);
    else if (h % 5 === 0) add(x, y, 'bush', (h >>> 6) % 2);
    else if (h % 7 === 0) add(x, y, 'rock', 0);
    else if (h % 11 === 0) add(x, y, 'hay', 0);
  }
  // Dorf-Felder
  for (const [k, v] of Object.entries(V)) {
    if (v === 'road') continue;
    const [cx, cy] = k.split(',').map(Number);
    const x0 = OX + cx * C, y0 = OY + cy * C;
    list.push({
      y: y0 + C, draw: g => {
        g.drawImage(cached('cell' + v, () => S.cellSprite(v)), x0 - S.CELL_OX, y0 - S.CELL_OY);
        const st = STOCK[k];
        if (st !== undefined) {
          px(g, '#20180f', x0 + C - 15, y0 + C - 6, 14, 6);
          px(g, '#5a3a22', x0 + C - 14, y0 + C - 5, 12, 4);
          for (let i = 0; i < 3; i++) {
            px(g, i < st ? '#ffd84a' : '#2e2016', x0 + C - 13 + i * 4, y0 + C - 4, 2, 2);
            if (i < st) px(g, '#fff6c0', x0 + C - 13 + i * 4, y0 + C - 4, 1, 1);
          }
        }
      },
    });
  }
  // Leute, Brücke
  const people = [[OX + 4 * C + 10, OY + 6 * C + 17, '#d8463a', '#6a3e1e'], [OX + 5 * C + 9, OY + 4 * C + 16, '#3e64d0', '#e0b050'], [OX + 6 * C + 15, OY + 6 * C + 18, '#4f9a3a', '#2a1a10'], [OX - 20, ry + 2, '#c8902a', '#6a3e1e']];
  for (const [x, y, s, hc] of people) list.push({ y, draw: g => g.drawImage(cached(`p${x}`, () => sprite(12, 14, o => S.villager(o, 6, 12, s, hc))), x - 6, y - 12) });
  list.push({ y: ry + 6, draw: g => g.drawImage(cached('bridge', () => sprite(30, 20, o => S.bridge(o, 15, 10))), Math.round(rx(ry)) - 15, ry - 10) });
  return list.sort((a, b) => a.y - b.y);
}

function drawTargets(ctx) {
  for (const k of TARGETS) {
    const [cx, cy] = k.split(',').map(Number);
    const x = OX + cx * C, y = OY + cy * C;
    ctx.fillStyle = 'rgba(255,250,200,0.30)';
    ctx.fillRect(x + 1, y + 1, C - 2, C - 2);
    ctx.fillStyle = 'rgba(255,250,210,0.85)';
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const bx = x + a * (C - 5), by = y + b * (C - 5);
      ctx.fillRect(bx + (a ? 1 : 0), by + (b ? 4 : 0), 4, 1);
      ctx.fillRect(bx + (a ? 4 : 0), by + (b ? 0 : 0), 1, 5);
    }
  }
}

function drawClouds(ctx) {
  const list = [[478, 22, 20, 3], [512, 150, 24, 5], [470, 392, 30, 7], [40, 392, 28, 9], [-14, 230, 20, 11], [300, 400, 18, 13], [10, -6, 16, 15]];
  for (const [x, y, s, seed] of list) S.cloud(ctx, x, y, s, seed);
}

// ---------- Welt zeichnen ----------
const world = document.getElementById('world');
const ctx = world.getContext('2d');
ctx.imageSmoothingEnabled = false;
drawGround(ctx);
drawTargets(ctx);
for (const d of buildDrawables()) d.draw(ctx);
drawClouds(ctx);

// ---------- Oberfläche ----------
const url = c => c.toDataURL();
const I = {};
for (const n of ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold', 'krone', 'schwert', 'handel', 'wolke', 'mond', 'pfeil']) I[n] = url(S.icon(n));
const img = (src, cls = '') => `<img class="${cls}" src="${src}" alt="">`;
const slot = (ic, n) => `<span class="slot">${img(I[ic])}<b>${n}</b></span>`;

function clockFace() {
  return sprite(44, 44, g => {
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
      const d = Math.hypot(x - 21.5, y - 21.5);
      if (d > 20.5) continue;
      if (d > 16.5) {
        const l = (x + y) / 44;
        px(g, d > 19.5 ? '#a8700e' : l < 0.75 ? '#ffe27a' : l < 1.2 ? '#f0b42c' : '#c8861a', x, y);
        continue;
      }
      if (y < 24) px(g, (y + bayer(x, y) * 6) < 12 ? '#6cbcf6' : '#9ad6ff', x, y);
      else px(g, y < 27 && (x * 7 + y * 3) % 11 < 6 ? '#78d04e' : '#5bb838', x, y);
    }
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      px(g, '#7a4e0a', Math.round(21.5 + Math.cos(t) * 18.5), Math.round(21.5 + Math.sin(t) * 18.5), 1, 1);
    }
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) px(g, x + y < -1 ? '#fff6b0' : '#ffd84a', 14 + x, 14 + y);
    for (let t = 0; t <= 1; t += 0.08) px(g, '#5a3a22', Math.round(21.5 - 6 * t), Math.round(21.5 - 6 * t), 1, 1);
    px(g, '#5a3a22', 20, 20, 3, 3); px(g, '#ffe27a', 21, 21, 1, 1);
  });
}
function roundButton(ic) {
  return sprite(20, 20, g => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const d = Math.hypot(x - 9.5, y - 9.5);
      if (d > 9.3) continue;
      px(g, d > 7.6 ? ((x + y) < 18 ? '#ffe27a' : '#c8861a') : '#3a5a8a', x, y);
    }
    g.drawImage(S.icon(ic), 4, 4);
  });
}
function cardArt(kind) {
  const [c, g] = cv(50, 30);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 50; x++) px(g, vnoise(x + 300, y, 9) + bayer(x, y) * 0.25 > 0.6 ? S.PAL.grass[0] : S.PAL.grass[1], x, y);
  for (let i = 0; i < 14; i++) { const h = hash(i, kind.length); const x = h % 48, y = (h >>> 6) % 28 + 2; px(g, S.PAL.grass[2], x, y); px(g, S.PAL.grass[2], x + 1, y - 1); px(g, S.PAL.grass[2], x + 2, y); }
  g.drawImage(S.cellSprite(kind), 7, 30 - (S.CELL_OY + 25));
  return url(c);
}
const BUILD = [['road', 'Straße', [['lehm', 2], ['holz', 1]]], ['settlement', 'Siedlung', [['holz', 1], ['wolle', 1], ['lehm', 1], ['getreide', 1]]], ['city', 'Stadt', [['erz', 3], ['getreide', 2]]]];
const CARDS = [
  ['Getreidemühle', 'muehle', 'green', 'Verdoppelt angrenzende Äcker.', [['holz', 1], ['lehm', 1]]],
  ['Ritter Konrad', 'ritter', 'green', 'Stärke 2, Turnier 1.', [['erz', 1], ['getreide', 1]]],
  ['Markt', 'markt', 'red', '1 Handelspunkt. Nur an Städte.', [['wolle', 1], ['getreide', 1]]],
];

document.getElementById('ui').innerHTML = `
  <div id="player" class="frame">
    <div class="portrait">${img(url(S.crest()))}</div>
    <div class="pinfo">
      <div class="pname">Spieler 1</div>
      <div class="vp">${img(I.krone)}<div class="bar"><div class="fill" style="width:50%"></div><span>6 / 12</span></div></div>
    </div>
  </div>
  <div id="resbar" class="frame">${slot('holz', 2)}${slot('lehm', 3)}${slot('wolle', 4)}${slot('getreide', 6)}${slot('erz', 3)}${slot('gold', 1)}</div>
  <div id="powers" class="frame">${slot('schwert', 2)}${slot('handel', 0)}</div>
  <div id="clock">${img(url(clockFace()))}<div class="plaque frame">TAG 12</div></div>
  <div id="rbtns">${img(url(roundButton('handel')), 'rbtn')}${img(url(roundButton('wolke')), 'rbtn')}</div>
  <div id="buildbar" class="frame">${BUILD.map(([k, name], i) => `<div class="bslot ${i === 0 ? 'sel' : ''}">${img(url(S.buildIcon(k)))}<span>${name}</span></div>`).join('')}</div>
  <div id="buildtip" class="frame"><div class="ttl">Straße bauen</div><div class="row">${BUILD[0][2].map(([r, n]) => slot(r, n)).join('')}</div><div class="hint">Tippe ein leuchtendes Feld</div></div>
  <div id="viewtab" class="frame">${img(I.wolke)}<span>Spieler 2</span>${img(I.pfeil)}</div>
  <div id="quest" class="frame"><span class="check"></span>Baue eine Siedlung</div>
  <div id="hand">${CARDS.map(([name, kind, col, text, cost], i) => `
    <div class="card ${col} ${i === 1 ? 'hover' : ''}">
      <div class="cname">${name}</div>
      <div class="cart">${img(cardArt(kind))}</div>
      <div class="ctext">${text}</div>
      <div class="ccost">${cost.map(([r, n]) => slot(r, n)).join('')}</div>
    </div>`).join('')}</div>
  <div id="endturn" class="frame">${img(I.mond)}<span>Zug beenden</span></div>
  <div id="dialog" class="hidden">
    <div class="dtext"><div class="dname">Herold</div>Ein neuer Tag bricht an! Deine Äcker tragen reiche Ernte.
      <div class="dgain">${slot('getreide', '+2')}</div></div>
    <div class="dport">${img(url(S.herald()))}</div>
    <div class="dnext">Weiter ▸</div>
  </div>`;

// Tipp auf die Uhr zeigt das Ereignis-Fenster, Tipp auf das Fenster schließt es.
const dlg = document.getElementById('dialog');
document.getElementById('clock').onclick = () => dlg.classList.toggle('hidden');
dlg.onclick = () => dlg.classList.add('hidden');

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const si = s >= 2 ? Math.floor(s) : s >= 1.5 ? 1.5 : Math.max(1, s);
  document.documentElement.style.setProperty('--s', si);
}
fit();
addEventListener('resize', fit);
