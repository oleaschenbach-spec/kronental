// Drei Entwürfe für die Landschaften (Wald, Hügel, Weide, Acker, Gebirge, Goldfluss).
// Gleiche Größe wie die Zellen im Spiel (siehe cellSprite): Zelle bei (CELL_OX, CELL_OY), 24 x 24,
// darüber ist Platz für hohe Objekte. Jedes Objekt bekommt seinen eigenen dunklen Umriss,
// damit sich überlappende Bäume oder Tiere sauber voneinander abheben.
import { cv, px, hash, vnoise, sprite, castShadow } from './core.js';
import { LOOK, mixHex, lookCache } from './look.js';
import * as S from './sprites.js';

const { PAL } = S;
const X = S.CELL_OX, Y = S.CELL_OY, CW = S.CELL_W, CH = S.CELL_H;

// ground: Boden ohne Umriss · tile: Kachel mit Umriss · objs: Objekte, jedes mit Umriss · post: Glanzlichter ohne Umriss
function build({ ground, tile, objs = [], post }) {
  const [c, g] = cv(CW, CH);
  if (ground) ground(g);
  if (tile) g.drawImage(sprite(CW, CH, tile), 0, 0);
  const imgs = objs.map(f => sprite(CW, CH, f));
  if (imgs.length) {
    // Schatten aller Objekte in einer Schicht auf den Boden
    const [sc, sg] = cv(CW, CH);
    for (const im of imgs) { const s = castShadow(im, footOf(im)); sg.drawImage(s.c, s.ox, s.oy); }
    g.globalAlpha = LOOK.shade.a; g.drawImage(sc, 0, 0); g.globalAlpha = 1;
  }
  for (const im of imgs) g.drawImage(im, 0, 0);
  if (post) post(g);
  return c;
}
// Unterste Zeile eines Bildes, in der etwas gezeichnet ist (dort steht das Objekt)
function footOf(c) {
  const d = c.getContext('2d').getImageData(0, 0, CW, CH).data;
  for (let y = CH - 1; y > 0; y--) for (let x = 0; x < CW; x++) if (d[(y * CW + x) * 4 + 3]) return y;
  return CH - 1;
}

// Organische Fläche mit leicht unruhigem Rand. fn(x, y, rand, randNah) liefert die Farbe.
function blob(g, x0, y0, x1, y1, rad, seed, fn) {
  for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
    const cx = Math.max(x0 + rad, Math.min(x1 - rad, x)), cy = Math.max(y0 + rad, Math.min(y1 - rad, y));
    const d = Math.hypot(x - cx, y - cy);
    const lim = rad + (vnoise(x + seed * 31, y + seed * 17, 6) - 0.5) * 2;
    if (d > lim) continue;
    const c = fn(x, y, d > lim - 1, d > lim - 2.2);
    if (c) px(g, c, x, y);
  }
}
const FLOWERS = ['#ffffff', '#ffd84a', '#ffffff', '#ff9ab8'];
function flowers(g, x0, y0, x1, y1, every, salt) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const h = hash(x * 3 + salt, y * 5 + salt);
    if (h % every) continue;
    px(g, FLOWERS[(h >>> 7) % FLOWERS.length], x, y);
  }
}
function shadowUnder(g, x0, x1, y) {
  g.fillStyle = 'rgba(20,60,10,0.28)';
  g.fillRect(x0, y, x1 - x0 + 1, 1);
  g.fillRect(x0 + 1, y + 1, x1 - x0 - 1, 1);
}
function sparkle(g, x, y, big) {
  px(g, '#ffffff', x, y); px(g, '#fff6b0', x - 1, y); px(g, '#fff6b0', x + 1, y); px(g, '#fff6b0', x, y - 1); px(g, '#fff6b0', x, y + 1);
  if (big) { px(g, 'rgba(255,255,255,0.7)', x - 2, y); px(g, 'rgba(255,255,255,0.7)', x + 2, y); px(g, 'rgba(255,255,255,0.7)', x, y - 2); px(g, 'rgba(255,255,255,0.7)', x, y + 2); }
}

// ---------- kleine Bausteine ----------
function mushrooms(o, x, y) {
  for (const [dx, dy] of [[0, 0], [3, -1]]) {
    px(o, '#f2e8d8', x + dx, y + dy - 1, 1, 1);
    px(o, '#e04a3a', x + dx - 1, y + dy - 3, 3, 2); px(o, '#ffffff', x + dx, y + dy - 3, 1, 1);
  }
}
function stump(o, x, y) {
  px(o, PAL.trunk, x - 2, y - 3, 5, 3); px(o, PAL.trunkD, x + 1, y - 3, 2, 3);
  px(o, '#e0b878', x - 2, y - 4, 5, 1); px(o, '#b88a50', x - 1, y - 4, 2, 1);
}
function axeInStump(o, x, y) {
  stump(o, x, y);
  px(o, '#8a5a32', x + 1, y - 9, 1, 5); px(o, '#c8ccd6', x - 1, y - 9, 2, 3); px(o, '#ffffff', x - 1, y - 9, 1, 1);
}
// Garbe (Hocke): oben ein Büschel Ähren, darunter gebunden, die Halme laufen kegelförmig auseinander
const SHEAF_HALF = [1, 2, 2, 1, 1, 2, 2, 3, 3, 4];
function sheaf(o, x, y) {
  const W = PAL.wheat, H = SHEAF_HALF.length;
  SHEAF_HALF.forEach((half, i) => {
    const yy = y - H + i;
    for (let dx = -half; dx <= half; dx++) {
      let c;
      if (i < 3) c = dx === half && half > 1 ? W[1] : (dx + i) & 1 ? W[2] : W[3];
      else if (i === 3) c = dx > 0 ? '#7a3c1e' : '#b8602e';
      else c = dx >= Math.ceil(half / 2) ? W[0] : dx & 1 ? W[1] : W[2];
      px(o, c, x + dx, yy);
    }
  });
  px(o, W[3], x - 1, y - H - 1); px(o, W[2], x + 1, y - H - 1);
}
function lamb(o, x, y) {
  px(o, '#3a3a40', x - 2, y - 1, 1, 1); px(o, '#3a3a40', x + 1, y - 1, 1, 1);
  px(o, '#ffffff', x - 3, y - 4, 5, 3); px(o, '#dcdee8', x - 3, y - 2, 5, 1);
  px(o, '#f0e0d0', x + 2, y - 5, 2, 2); px(o, '#2a2a30', x + 3, y - 5, 1, 1);
}
function trough(o, x, y) {
  px(o, PAL.wood[1], x, y - 3, 7, 3); px(o, PAL.wood[2], x, y - 1, 7, 1);
  px(o, PAL.water[1], x + 1, y - 3, 5, 1); px(o, '#ffffff', x + 1, y - 3, 1, 1);
}
const snowPeak = (o, x, y, h, w) => S.peak(o, x, y, h, w);
function minecart(o, x, y) {
  px(o, '#2a2a30', x - 3, y - 1, 2, 1); px(o, '#2a2a30', x + 2, y - 1, 2, 1);
  px(o, '#6a6e7a', x - 4, y - 5, 9, 4); px(o, '#8a8e9a', x - 4, y - 5, 9, 1); px(o, '#4a4e58', x + 3, y - 5, 2, 4);
  px(o, '#7a8090', x - 3, y - 7, 3, 2); px(o, '#9aa2b0', x, y - 7, 3, 2);
  px(o, '#7ad0ff', x - 1, y - 7, 1, 1); px(o, '#7ad0ff', x + 2, y - 6, 1, 1);
}
function railsH(g, x0, x1, y) {
  for (let x = x0; x <= x1; x += 2) px(g, '#6e4422', x, y - 2, 1, 4);
  px(g, '#8e929e', x0, y - 2, x1 - x0 + 1, 1); px(g, '#8e929e', x0, y + 1, x1 - x0 + 1, 1);
}
function railsV(g, x, y0, y1) {
  for (let y = y0; y <= y1; y += 2) px(g, '#6e4422', x - 1, y, 5, 1);
  px(g, '#8e929e', x - 1, y0, 1, y1 - y0 + 1); px(g, '#8e929e', x + 3, y0, 1, y1 - y0 + 1);
}
function mineDoor(o, x, y) {
  px(o, '#1a120c', x - 3, y - 7, 7, 7);
  px(o, PAL.wood[1], x - 4, y - 8, 1, 8); px(o, PAL.wood[1], x + 4, y - 8, 1, 8); px(o, PAL.wood[0], x - 4, y - 9, 9, 1);
  px(o, '#ffd84a', x - 2, y - 5, 1, 1);
}
// Hügel: oben Grasnarbe, darunter eine abgestochene Lehmwand mit zwei Schichten
function hill(o, cx, y, w, h) {
  const cap = Math.round(h * 0.42), sun = LOOK.tree === 'krone' ? -1 : 1;
  for (let i = 0; i < h; i++) {
    const t = (h - i) / h, half = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * w), yy = y - h + i;
    for (let xx = cx - half; xx <= cx + half; xx++) {
      const e = ((xx - cx) * sun) / (half + 1), rim = cap + ((xx * 3) & 3 ? 0 : 1);
      let col;
      if (i < rim) col = e < -0.1 && i < 2 ? PAL.leaf[3] : e > 0.5 ? PAL.leaf[1] : PAL.leaf[2];
      else if (i === rim) col = PAL.clay[0];
      else col = (i - cap) % 4 === 3 ? PAL.clay[e > 0.35 ? 0 : 1] : PAL.clay[e > 0.35 ? 1 : e < -0.45 ? 3 : 2];
      px(o, col, xx, yy);
    }
  }
}
// Schilf ohne Umriss (sonst werden die dünnen Halme zu schwarzen Balken)
function reedsPx(g, x, y) {
  for (const [dx, h, c] of [[0, 5, '#2e7a2a'], [1, 8, '#3c9234'], [2, 6, '#58b23e'], [3, 7, '#2e7a2a'], [4, 4, '#3c9234']]) px(g, c, x + dx, y - h, 1, h);
  px(g, '#1e5a1e', x, y - 1, 5, 1);
  for (const [dx, h] of [[1, 8], [3, 7]]) { px(g, '#5a3418', x + dx, y - h - 3, 1, 3); px(g, '#8a5a32', x + dx, y - h - 3, 1, 1); }
}
// Lehmgrube: flache Stufen, nach innen heller
function clayPit(x, y, e1, e2) {
  if (e1) return PAL.clay[0];
  if (e2) return PAL.clay[1];
  const d = Math.hypot((x - X - 11.5) / 11, (y - Y - 14) / 10) + (vnoise(x + 7, y, 5) - 0.5) * 0.35;
  return d < 0.5 ? PAL.clay[2] : hash(x, y) % 31 === 0 ? PAL.clay[3] : mixHex(PAL.clay[1], PAL.clay[2], 0.5);
}
function sluice(o, x, y) {
  px(o, PAL.wood[2], x + 1, y - 1, 1, 2); px(o, PAL.wood[2], x + 9, y - 2, 1, 2);
  px(o, PAL.wood[1], x, y - 4, 11, 3); px(o, PAL.wood[0], x, y - 4, 11, 1);
  px(o, PAL.water[1], x + 1, y - 3, 9, 1);
  for (let i = 2; i < 10; i += 2) px(o, PAL.wood[2], x + i, y - 3, 1, 1);
  px(o, '#ffd84a', x + 3, y - 3, 1, 1); px(o, '#ffd84a', x + 7, y - 3, 1, 1);
}
function bucket(o, x, y) {
  px(o, PAL.wood[1], x, y - 4, 4, 4); px(o, PAL.wood[2], x + 3, y - 4, 1, 4); px(o, '#5a5e6a', x, y - 3, 4, 1);
  px(o, PAL.water[1], x + 1, y - 4, 2, 1);
}
function shovel(o, x, y) {
  px(o, '#8a5a32', x, y - 10, 1, 7); px(o, '#6e4422', x - 1, y - 11, 3, 1);
  px(o, '#9aa0ae', x - 1, y - 3, 3, 3); px(o, '#c8ccd6', x - 1, y - 3, 1, 2);
}
// Waschpfanne von oben: dunkler Rand, helle Mulde, Goldkörner
function pan(o, x, y) {
  px(o, '#5a3418', x - 2, y - 4, 5, 1); px(o, '#5a3418', x - 2, y - 1, 5, 1);
  px(o, '#5a3418', x - 3, y - 3, 7, 2);
  px(o, '#b88450', x - 2, y - 3, 5, 1); px(o, '#8a5a32', x - 2, y - 2, 5, 1);
  px(o, '#ffd84a', x - 1, y - 3, 1, 1); px(o, '#ffd84a', x + 1, y - 2, 1, 1); px(o, '#fff6b0', x, y - 3, 1, 1);
}
function worker(o, x, y, shirt, hair, tool) {
  S.villager(o, x, y, shirt, hair);
  switch (tool) {
    case 'axe': px(o, '#8a5a32', x + 3, y - 12, 1, 7); px(o, '#c8ccd6', x + 4, y - 13, 2, 3); px(o, '#ffffff', x + 4, y - 13, 1, 1); break;
    case 'scythe': px(o, '#8a5a32', x + 3, y - 13, 1, 12); px(o, '#d6dae4', x - 3, y - 14, 7, 1); px(o, '#d6dae4', x - 4, y - 13, 2, 1); break;
    case 'pick': px(o, '#8a5a32', x + 3, y - 11, 1, 8); px(o, '#9aa0ae', x + 1, y - 12, 5, 1); px(o, '#9aa0ae', x + 1, y - 11, 1, 1); px(o, '#9aa0ae', x + 5, y - 11, 1, 1); break;
    case 'crook': px(o, '#8a5a32', x + 3, y - 13, 1, 13); px(o, '#8a5a32', x + 4, y - 14, 2, 1); px(o, '#8a5a32', x + 5, y - 13, 1, 2); break;
    case 'bricks': px(o, '#c84a32', x - 3, y - 8, 7, 2); px(o, '#e06a4a', x - 3, y - 8, 7, 1); break;
    case 'pan': px(o, '#6e4422', x - 5, y - 4, 5, 1); px(o, '#8a5a32', x - 4, y - 5, 3, 1); px(o, '#ffd84a', x - 3, y - 5, 1, 1); break;
  }
}
function hayCart(o, x, y) {
  px(o, PAL.wood[1], x, y - 4, 9, 3); px(o, PAL.wood[2], x, y - 2, 9, 1);
  px(o, '#3a2a1a', x + 1, y - 1, 2, 1); px(o, '#3a2a1a', x + 6, y - 1, 2, 1);
  for (let i = 0; i < 4; i++) { const hw = 4 - Math.abs(i - 1); px(o, i % 2 ? PAL.wheat[1] : PAL.wheat[2], x + 4 - hw, y - 5 - i, hw * 2 + 1, 1); }
  px(o, PAL.wheat[3], x + 2, y - 7, 2, 1);
}
function dog(o, x, y) {
  px(o, '#8a5a32', x - 2, y - 3, 5, 2); px(o, '#ffffff', x - 1, y - 2, 2, 1);
  px(o, '#8a5a32', x + 2, y - 5, 2, 2); px(o, '#2a1a10', x + 3, y - 5, 1, 1);
  px(o, '#5a3418', x - 2, y - 1, 1, 1); px(o, '#5a3418', x + 2, y - 1, 1, 1); px(o, '#8a5a32', x - 3, y - 4, 1, 1);
}
function shed(o, x, y) {
  px(o, PAL.wood[1], x, y - 7, 12, 7); px(o, '#3a2414', x + 2, y - 6, 8, 6);
  px(o, PAL.wood[2], x, y - 7, 1, 7); px(o, PAL.wood[2], x + 11, y - 7, 1, 7);
  px(o, '#e8d098', x + 3, y - 2, 6, 2);
  const R = PAL.roofs.brown;
  for (let i = 0; i < 5; i++) {
    const ins = Math.max(0, 2 - i);
    px(o, R[1], x - 1 + ins, y - 12 + i, 14 - 2 * ins, 1); px(o, R[0], x - 1 + ins, y - 12 + i, 4, 1);
  }
}
function brickRack(o, x, y) {
  px(o, PAL.wood[2], x, y - 1, 10, 1); px(o, PAL.wood[2], x, y - 5, 10, 1);
  for (let i = 0; i < 5; i++) { px(o, '#c84a32', x + i * 2, y - 3, 1, 2); px(o, '#c84a32', x + i * 2, y - 7, 1, 2); }
  px(o, PAL.wood[2], x, y - 7, 1, 7); px(o, PAL.wood[2], x + 9, y - 7, 1, 7);
}
function hut(o, x, y) { S.house(o, x, y, PAL.roofs.brown, { w: 10, wh: 6, rh: 6, door: 5 }); }

// Wasserlauf schräg durch die Zelle (für den Goldfluss)
const streamX = y => X + 19 - (y - Y) * 0.58 + Math.sin(y * 0.55) * 1.4;
function waterPx(x, y) {
  const d = Math.abs(x - streamX(y)), h = hash(x, y);
  if (h % 23 === 0) return '#ffd84a';
  if (d > 1.9) return PAL.water[1];
  return (y * 2 + x) % 9 === 0 ? PAL.water[2] : PAL.water[0];
}

// =====================================================================
// Entwurf 1: üppig und natürlich – die Landschaft füllt die ganze Zelle
// =====================================================================
const V1 = {
  holz: () => build({
    ground: g => {
      const floor = mixHex(PAL.grass[2], PAL.leaf[1], 0.45), deep = mixHex(PAL.grass[2], PAL.leaf[1], 0.8);
      blob(g, X, Y + 4, X + 23, Y + 23, 8, 1, (x, y, e1) => (e1 ? PAL.grass[2] : vnoise(x, y, 5) > 0.62 ? deep : floor));
    },
    objs: [
      o => S.pine(o, X + 5, Y + 12, 17),
      o => S.treeRound(o, X + 16, Y + 12, 5, PAL.leafB),
      o => S.pine(o, X + 21, Y + 18, 15),
      o => S.treeRound(o, X + 8, Y + 20, 5),
      o => axeInStump(o, X + 16, Y + 22),
      o => mushrooms(o, X + 2, Y + 23),
    ],
  }),
  getreide: () => build({
    ground: g => {
      const W = PAL.wheat, soil = mixHex(W[0], PAL.wood[1], 0.45), low = mixHex(W[0], W[1], 0.35);
      // Reihen mit Ähren: helle Köpfe, darunter die Halme, dazwischen ein Streifen Erde
      blob(g, X, Y + 3, X + 23, Y + 23, 4, 2, (x, y, e1) => {
        if (e1) return soil;
        const row = (y - Y) % 5, i = Math.floor((y - Y) / 5), ear = (x + i) & 1;
        if (row === 0) return ear ? W[3] : W[2];
        if (row === 1) return ear ? W[2] : W[1];
        if (row === 2) return W[1];
        if (row === 3) return ear ? low : W[1];
        return soil;
      });
      for (const [x, y] of [[X + 20, Y + 10], [X + 11, Y + 15]]) { px(g, '#e8483a', x, y, 2, 1); px(g, '#e8483a', x, y - 1, 1, 1); }
    },
    objs: [
      o => S.scarecrow(o, X + 8, Y + 13),
      o => sheaf(o, X + 17, Y + 15),
      o => sheaf(o, X + 5, Y + 24),
      o => sheaf(o, X + 12, Y + 25),
    ],
  }),
  wolle: () => build({
    ground: g => {
      const hi = mixHex(PAL.grass[3], '#ffffff', LOOK.id === 3 ? 0 : 0.12), lo = mixHex(PAL.grass[3], PAL.grass[1], 0.55);
      blob(g, X, Y + 3, X + 23, Y + 23, 5, 3, (x, y, e1) => (e1 ? PAL.grass[2] : vnoise(x + 40, y, 7) > 0.55 ? hi : lo));
      flowers(g, X + 4, Y + 8, X + 19, Y + 21, 41, 3);
    },
    objs: [
      o => { S.fenceH(o, X + 1, X + 22, Y + 6); S.fenceV(o, X + 1, Y + 7, Y + 22); S.fenceV(o, X + 22, Y + 7, Y + 22); },
      o => trough(o, X + 13, Y + 10),
      o => S.sheep(o, X + 7, Y + 14),
      o => S.sheep(o, X + 17, Y + 18),
      o => lamb(o, X + 11, Y + 19),
      o => S.sheep(o, X + 6, Y + 24),
    ],
  }),
  erz: () => build({
    ground: g => {
      const R = PAL.rock, base = mixHex(R[1], PAL.sand[2], 0.35), hi = mixHex(R[2], PAL.sand[1], 0.35), lo = mixHex(R[0], PAL.sand[2], 0.3);
      blob(g, X, Y + 5, X + 23, Y + 23, 6, 4, (x, y, e1) => (e1 ? lo : vnoise(x, y, 5) > 0.6 ? hi : base));
      railsH(g, X + 9, X + 23, Y + 19);
    },
    objs: [
      o => S.peak(o, X + 16, Y + 15, 25, 10),
      o => S.peak(o, X + 6, Y + 17, 17, 8),
      o => minecart(o, X + 18, Y + 20),
      o => mineDoor(o, X + 6, Y + 23),
    ],
  }),
  lehm: () => build({
    ground: g => {
      blob(g, X, Y + 3, X + 23, Y + 23, 6, 5, clayPit);
      blob(g, X + 13, Y + 16, X + 21, Y + 20, 2, 9, (x, y, e1) => (e1 ? PAL.clay[0] : y < Y + 17 ? PAL.water[1] : PAL.water[0]));
      px(g, PAL.water[2], X + 15, Y + 18, 3, 1);
    },
    objs: [
      o => hill(o, X + 6, Y + 10, 6, 9),
      o => hill(o, X + 15, Y + 14, 9, 13),
      o => shovel(o, X + 11, Y + 21),
      o => S.brickstack(o, X, Y + 24),
    ],
  }),
  gold: () => build({
    ground: g => blob(g, X, Y + 3, X + 23, Y + 23, 6, 6, (x, y, e1) => {
      const d = Math.abs(x - streamX(y));
      if (d < 3.2) return waterPx(x, y);
      if (d < 4.2) return PAL.sand[2];
      if (e1) return PAL.sand[2];
      return vnoise(x, y, 6) > 0.6 ? PAL.sand[1] : PAL.sand[0];
    }),
    objs: [
      o => S.rock(o, X + 20, Y + 17, 2),
      o => S.rock(o, X + 4, Y + 11, 2),
      o => pan(o, X + 5, Y + 22),
      o => S.nugget(o, X + 19, Y + 11),
      o => S.nugget(o, X + 14, Y + 20),
    ],
    post: g => { reedsPx(g, X + 1, Y + 17); reedsPx(g, X + 19, Y + 9); sparkle(g, X + 13, Y + 11, true); sparkle(g, X + 9, Y + 17); },
  }),
};

// =====================================================================
// Entwurf 2: Werkstätten – jede Landschaft ist ein kleiner Arbeitsplatz mit Leuten
// =====================================================================
const V2 = {
  holz: () => build({
    ground: g => {
      blob(g, X, Y + 2, X + 23, Y + 23, 6, 11, (x, y, e1) => (e1 ? '#2e6e22' : hash(x, y) % 7 === 0 ? '#4a9a32' : '#3a8628'));
      blob(g, X + 1, Y + 14, X + 16, Y + 23, 3, 12, (x, y, e1) => (e1 ? '#8a6a3a' : hash(x, y) % 6 === 0 ? '#9a7a4a' : '#b08a5a'));
    },
    objs: [
      o => S.pine(o, X + 18, Y + 9, 14),
      o => hut(o, X + 1, Y + 13),
      o => S.treeRound(o, X + 20, Y + 18, 4),
      o => S.logs(o, X + 1, Y + 24),
      o => stump(o, X + 11, Y + 22),
      o => worker(o, X + 15, Y + 23, '#3e8a3a', '#6a3e1e', 'axe'),
    ],
  }),
  getreide: () => build({
    ground: g => blob(g, X, Y + 2, X + 23, Y + 23, 4, 13, (x, y, e1) => {
      if (e1) return '#9a6a14';
      if (y < Y + 13) {
        const row = (y - Y) % 3;
        if (row === 2) return '#b88214';
        return row === 0 ? ((x + y) % 2 ? PAL.wheat[3] : PAL.wheat[2]) : hash(x, y) % 4 ? PAL.wheat[1] : PAL.wheat[2];
      }
      if (y === Y + 13) return (x & 1) ? PAL.wheat[2] : PAL.wheat[1];
      return (y - Y) % 2 ? ((x + (y >> 1)) % 3 ? '#e2c27a' : '#c89a3a') : '#d8b25a';
    }),
    objs: [
      o => worker(o, X + 11, Y + 17, '#d8463a', '#e0b050', 'scythe'),
      o => sheaf(o, X + 4, Y + 23),
      o => hayCart(o, X + 13, Y + 25),
    ],
  }),
  wolle: () => build({
    ground: g => {
      blob(g, X, Y + 2, X + 23, Y + 23, 5, 14, (x, y, e1) => (e1 ? '#5aaa36' : hash(x, y) % 13 === 0 ? '#a6e676' : '#84d454'));
      flowers(g, X + 12, Y + 4, X + 21, Y + 21, 21, 14);
    },
    objs: [
      o => shed(o, X + 1, Y + 12),
      o => S.fenceV(o, X + 22, Y + 4, Y + 22),
      o => worker(o, X + 18, Y + 14, '#8a50c8', '#2a1a10', 'crook'),
      o => S.sheep(o, X + 9, Y + 19),
      o => S.sheep(o, X + 17, Y + 23),
      o => S.sheep(o, X + 4, Y + 24),
      o => dog(o, X + 12, Y + 24),
    ],
  }),
  erz: () => build({
    ground: g => {
      blob(g, X, Y + 4, X + 23, Y + 23, 5, 15, (x, y, e1) => (e1 ? '#6a6458' : hash(x, y) % 6 === 0 ? '#7e786c' : '#9a9486'));
      railsV(g, X + 11, Y + 15, Y + 23);
    },
    objs: [
      o => snowPeak(o, X + 6, Y + 15, 16, 7),
      o => snowPeak(o, X + 17, Y + 14, 20, 8),
      o => mineDoor(o, X + 12, Y + 16),
      o => minecart(o, X + 13, Y + 23),
      o => worker(o, X + 4, Y + 23, '#5a6a8a', '#2a1a10', 'pick'),
      o => S.rock(o, X + 21, Y + 23, 2),
    ],
  }),
  lehm: () => build({
    ground: g => {
      blob(g, X, Y + 2, X + 23, Y + 23, 5, 16, (x, y, e1) => (e1 ? '#9a7a4a' : hash(x, y) % 6 === 0 ? '#b8966a' : hash(x + 4, y) % 13 === 0 ? '#dcc49a' : '#c8aa7c'));
      blob(g, X + 1, Y + 9, X + 12, Y + 14, 2, 18, clayPit);
    },
    objs: [
      o => hill(o, X + 6, Y + 12, 6, 10),
      o => S.kiln(o, X + 17, Y + 14),
      o => brickRack(o, X + 1, Y + 23),
      o => worker(o, X + 17, Y + 25, '#c8902a', '#6a3e1e', 'bricks'),
    ],
    post: g => { px(g, 'rgba(240,240,240,0.8)', X + 18, Y + 3, 2, 1); px(g, 'rgba(240,240,240,0.6)', X + 19, Y + 1, 2, 1); px(g, 'rgba(240,240,240,0.4)', X + 18, Y - 1, 2, 1); },
  }),
  gold: () => build({
    ground: g => blob(g, X, Y + 2, X + 23, Y + 23, 5, 17, (x, y, e1) => {
      const d = Math.abs(y - (Y + 9 + Math.sin(x * 0.5) * 1.3));
      if (d < 2.6) return waterPx(x, y);
      if (d < 3.6) return '#c8a068';
      if (e1) return PAL.sand[2];
      return hash(x, y) % 8 === 0 ? PAL.sand[1] : PAL.sand[0];
    }),
    objs: [
      o => sluice(o, X + 2, Y + 20),
      o => bucket(o, X + 5, Y + 25),
      o => worker(o, X + 18, Y + 19, '#3e64d0', '#e0b050', 'pan'),
      o => S.nugget(o, X + 20, Y + 23),
      o => S.nugget(o, X + 12, Y + 24),
    ],
    post: g => { reedsPx(g, X + 1, Y + 6); reedsPx(g, X + 18, Y + 5); sparkle(g, X + 10, Y + 9, true); sparkle(g, X + 15, Y + 10); },
  }),
};

// =====================================================================
// Entwurf 3: Spielbrett-Kacheln – klar umrandete, erhabene Felder, gut lesbar
// =====================================================================
function tile(cols, tex) {
  return o => {
    const x0 = X + 1, x1 = X + 22, y0 = Y + 1, y1 = Y + 20;
    for (let y = y0; y <= y1 + 2; y++) for (let x = x0; x <= x1; x++) {
      const cx = Math.max(x0 + 2, Math.min(x1 - 2, x)), cy = Math.max(y0 + 2, Math.min(y1, y));
      if (Math.hypot(x - cx, y - cy) > 2.3) continue;
      let c;
      if (y > y1) c = cols.side;
      else if (y === y0 || x === x0) c = cols.light;
      else if (x === x1 || y === y1) c = cols.dark;
      else c = tex(x, y) || cols.base;
      px(o, c, x, y);
    }
  };
}
const tileShadow = g => shadowUnder(g, X + 2, X + 23, Y + 24);
const V3 = {
  holz: () => build({
    ground: tileShadow,
    tile: tile({ base: '#3c8a2a', light: '#5cb03e', dark: '#2a6a1e', side: '#1e4e16' }, (x, y) => (hash(x, y) % 6 === 0 ? '#479832' : hash(x + 3, y) % 9 === 0 ? '#317624' : null)),
    objs: [
      o => S.pine(o, X + 7, Y + 11, 12),
      o => S.pine(o, X + 17, Y + 10, 13),
      o => S.treeRound(o, X + 12, Y + 19, 5),
    ],
  }),
  getreide: () => build({
    ground: tileShadow,
    tile: tile({ base: PAL.wheat[1], light: PAL.wheat[3], dark: PAL.wheat[0], side: '#8a6010' }, (x, y) => {
      const k = (x + y) % 4;
      return k === 0 ? PAL.wheat[0] : k === 1 ? PAL.wheat[2] : null;
    }),
    objs: [
      o => sheaf(o, X + 12, Y + 12),
      o => sheaf(o, X + 6, Y + 19),
      o => sheaf(o, X + 18, Y + 19),
    ],
  }),
  wolle: () => build({
    ground: tileShadow,
    tile: tile({ base: '#84d454', light: '#a6e676', dark: '#5aaa36', side: '#3e8a26' }, (x, y) => {
      const h = hash(x * 3, y * 5);
      if (h % 19 === 0) return FLOWERS[(h >>> 7) % FLOWERS.length];
      return h % 11 === 0 ? '#6ec046' : null;
    }),
    objs: [
      o => S.sheep(o, X + 9, Y + 12),
      o => lamb(o, X + 5, Y + 19),
      o => S.sheep(o, X + 16, Y + 19),
    ],
  }),
  erz: () => build({
    ground: tileShadow,
    tile: tile({ base: '#8e929e', light: '#b8bcc6', dark: '#62666f', side: '#45484f' }, (x, y) => {
      const h = hash(x, y);
      if (h % 23 === 0) return '#7ad0ff';
      if ((x * 2 + y) % 9 === 0 && h % 3 === 0) return '#72767f';
      return h % 7 === 0 ? '#9ea2ad' : null;
    }),
    objs: [
      o => snowPeak(o, X + 13, Y + 18, 17, 8),
      o => snowPeak(o, X + 5, Y + 19, 9, 4),
      o => minecart(o, X + 17, Y + 20),
    ],
  }),
  lehm: () => build({
    ground: tileShadow,
    tile: tile({ base: PAL.clay[1], light: PAL.clay[3], dark: PAL.clay[0], side: '#7a3e20' }, (x, y) => ((y - Y) % 4 === 0 ? PAL.clay[0] : hash(x, y) % 9 === 0 ? PAL.clay[2] : null)),
    objs: [
      o => S.brickstack(o, X + 9, Y + 14),
      o => S.claymound(o, X + 7, Y + 19, 3),
      o => shovel(o, X + 20, Y + 20),
    ],
  }),
  gold: () => build({
    ground: tileShadow,
    tile: tile({ base: PAL.sand[0], light: '#fff0c8', dark: PAL.sand[2], side: '#9a7a48' }, (x, y) => {
      const d = Math.hypot((x - (X + 12)) / 1.4, y - (Y + 11));
      if (d < 4.6) return waterPx(x, y);
      if (d < 5.6) return '#ffffff';
      return hash(x, y) % 8 === 0 ? PAL.sand[1] : null;
    }),
    objs: [
      o => S.nugget(o, X + 4, Y + 7),
      o => S.nugget(o, X + 18, Y + 18),
      o => S.nugget(o, X + 5, Y + 19),
      o => S.rock(o, X + 19, Y + 7, 2),
    ],
    post: g => { sparkle(g, X + 12, Y + 10, true); sparkle(g, X + 19, Y + 16); },
  }),
};

export const LAND_VERSIONS = [
  { id: 1, name: 'Üppig', text: 'Natürlich und dicht: Die Landschaft füllt die ganze Zelle mit weichem Rand. Dichter Mischwald, reife Ähren mit Garben, Weide mit Tränke und Lamm, verschneite Gipfel mit Lore, grüne Lehmhügel mit Pfütze, Goldbach mit Schürfpfanne.', sets: V1 },
  { id: 2, name: 'Werkstätten', text: 'Jede Landschaft ist ein kleiner Arbeitsplatz mit Leuten: Holzfäller vor seiner Hütte, Bauer mit Sense und Heuwagen, Schäfer mit Hund, Bergmann vor dem Stollen, Ziegelbrenner am Ofen, Goldwäscher am Bach.', sets: V2 },
  { id: 3, name: 'Spielbrett', text: 'Klar umrandete, leicht erhabene Kacheln wie auf einem Spielbrett. Jede Sorte hat eine kräftige eigene Farbe und ein großes Motiv in der Mitte. Am schnellsten zu erkennen.', sets: V3 },
];

const cached = lookCache();
export const landSprite = (version, res) => cached(version + res, () => LAND_VERSIONS[version - 1].sets[res]());
