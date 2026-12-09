// Hintergründe für den klassischen Modus. Dort ist das Fürstentum eine Reihe von links nach rechts,
// also ist die Lichtung ein breites Band (Zeilen 3 bis 9) und der Weg läuft links und rechts aus dem Bild.
// Vier Vorschläge zur Auswahl (Einstellungen): Flusstal, Küste, Waldlichtung, Bergsee.
//
// Jeder Vorschlag liefert:
//   base(x, y, P)   Boden an einem Punkt: null = Wiese, sonst [Art, Farbe] (Art 2 = Wasser/Sand, 3 = Acker)
//   paths(B)        zusätzliche Wege (Wegstücke [x1, y1, x2, y2, Breite])
//   outer(B, add, push)  Bäume, Berge und Deko außerhalb des Bands
// Alle Angaben in Kartenkoordinaten (die feste Karte ist 512 x 384, der Bildschirm kann größer sein).
import * as S from '../pixel/sprites.js';
import { px, hash, vnoise, bayer, sprite } from '../pixel/core.js';

export const CMAP_NAMES = { 1: 'Flusstal', 2: 'Küste', 3: 'Waldlichtung', 4: 'Bergsee' };

// Geometrie wie in world.js
const C = S.CELL, OX = 112, OY = 48, N = 12;
const ROW_Y = OY + 6 * C + 14;                    // Mitte des Wegs in der Reihe
const BAND_T = OY + 3 * C, BAND_B = OY + 10 * C;  // oberer und unterer Rand des Bands
const CL_L = OX - C, CL_R = OX + N * C;           // linker und rechter Rand der Lichtung (links eine Spalte mehr, Spalte -1)
// Wo das Dorf liegt, sortieren sich Bäume mit den Gebäuden; darüber immer dahinter, darunter immer davor
export const CLASSIC_CLEAR = { min: BAND_T + 8, max: BAND_B + 4 };

const inBand = (x, y, m = 0) => x >= CL_L - m && x < CL_R + m && y >= BAND_T - m && y < BAND_B + m;
// Der Weg läuft links und rechts sanft geschwungen aus dem Bild
const roadY = x => ROW_Y + (x < CL_L ? 4 * Math.sin((CL_L - x) / 34) : x > CL_R ? -3 * Math.sin((x - CL_R) / 29) : 0);
const nearRoad = (x, y, m = 11) => (x < CL_L + 2 || x > CL_R - 2) && Math.abs(y - roadY(x)) < m;
function roadPaths(B) {
  const segs = [];
  for (const [from, to, step] of [[CL_L - 2, B.X0 - 40, -16], [CL_R + 2, B.X1 + 40, 16]]) {
    for (let x = from; step < 0 ? x > to : x < to; x += step) segs.push([x, roadY(x), x + step, roadY(x + step), 4.5]);
  }
  return segs;
}

// ---------- Wasser ----------
function waterPix(x, y, P) {
  if (y % 5 === 0 && hash(x >> 2, y) % 6 === 0) return P.WA[2];
  return vnoise(x, y, 18) + bayer(x, y) * 0.3 > 0.62 ? P.WA[4] : P.WA[0];
}
// Meer mit Strand: d = Abstand vom Ufer ins Wasser hinein
function seaPix(d, x, y, P) {
  if (d < -1) return null;
  if (d < 0) return [2, P.EDGE];
  if (d < 3) return [2, P.SA[0]];
  if (d < 4) return [2, P.WA[3]];
  if (d < 7) return [2, P.WA[1]];
  return [2, waterPix(x, y, P)];
}
// Fluss, Bach, Teich: d = Abstand vom Rand ins Wasser hinein
function riverPix(d, x, y, P) {
  if (d < 0) return null;
  if (d < 1) return [2, P.EDGE];
  if (d < 2) return [2, P.WA[3]];
  if (d < 3.5) return [2, P.WA[1]];
  return [2, waterPix(x, y, P)];
}
// Abstand ins Innere einer Ellipse (ungefähr in Pixeln)
const ellipseDepth = (x, y, cx, cy, rx, ry) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);

// ---------- Kleine Bilder ----------
const art = {};
const once = (k, make) => (art[k] ||= make());
const at = (x, y, w, h, img) => g => g.drawImage(img, Math.round(x - w / 2), Math.round(y - h));
// Brücke über einen waagrechten Fluss (Bretter quer, Geländer links und rechts)
const vBridge = () => once('vbridge', () => sprite(18, 30, o => {
  for (let j = 3; j < 27; j += 2) { px(o, S.PAL.wood[1], 4, j, 10, 2); px(o, S.PAL.wood[0], 4, j, 10, 1); }
  px(o, S.PAL.wood[2], 3, 2, 1, 26); px(o, S.PAL.wood[2], 14, 2, 1, 26);
  for (const x of [2, 14]) for (const y of [1, 25]) px(o, S.PAL.wood[2], x, y, 2, 3);
}));
const hBridge = () => once('hbridge', () => sprite(30, 20, o => S.bridge(o, 15, 10)));
// Steg ins Meer
const pier = () => once('pier', () => sprite(14, 40, o => {
  for (let j = 2; j < 34; j += 2) { px(o, S.PAL.wood[0], 3, j, 8, 1); px(o, S.PAL.wood[1], 3, j + 1, 8, 1); }
  for (const y of [8, 20, 32]) { px(o, S.PAL.wood[2], 2, y, 1, 4); px(o, S.PAL.wood[2], 11, y, 1, 4); }
}));
const boat = sail => once('ship' + sail, () => sprite(20, 24, o => S.ship(o, 10, 22, sail)));
const rowboat = () => once('rowboat', () => sprite(18, 10, o => {
  px(o, S.PAL.wood[1], 3, 3, 12, 4); px(o, S.PAL.wood[0], 4, 3, 10, 1); px(o, S.PAL.wood[2], 3, 6, 12, 1);
  px(o, S.PAL.wood[2], 7, 4, 1, 2); px(o, S.PAL.wood[2], 11, 4, 1, 2); px(o, '#f4e4c4', 1, 4, 3, 1); px(o, '#f4e4c4', 14, 4, 3, 1);
}));
const duck = () => once('duck', () => sprite(8, 6, o => {
  px(o, '#ffffff', 1, 2, 5, 2); px(o, '#f4f4f4', 4, 1, 2, 1); px(o, '#3e8a3a', 5, 0, 2, 2); px(o, '#f4a020', 7, 1, 1, 1);
}));
const deer = () => once('deer', () => sprite(14, 14, o => {
  px(o, '#a86a34', 2, 6, 8, 4); px(o, '#c88a4a', 3, 6, 6, 1); px(o, '#f4e4c4', 2, 9, 2, 1);
  px(o, '#6a3e1e', 3, 10, 1, 3); px(o, '#6a3e1e', 8, 10, 1, 3);
  px(o, '#a86a34', 9, 3, 3, 4); px(o, '#20180f', 11, 4, 1, 1);
  px(o, '#6a4a2a', 9, 0, 1, 3); px(o, '#6a4a2a', 11, 0, 1, 3); px(o, '#6a4a2a', 8, 1, 1, 1); px(o, '#6a4a2a', 12, 1, 1, 1);
}));
const stump = () => once('stump', () => sprite(10, 8, o => {
  px(o, S.PAL.trunk, 2, 2, 6, 4); px(o, '#e4c08a', 2, 2, 6, 2); px(o, '#c89a62', 4, 2, 2, 1); px(o, S.PAL.trunkD, 2, 5, 6, 1);
}));
const mush = () => once('mush', () => sprite(8, 7, o => { S.mushroom(o, 2, 6); S.mushroom(o, 5, 5); }));
const reed = () => once('reed', () => sprite(8, 10, o => {
  for (const [x, h] of [[1, 6], [3, 8], [5, 7]]) { px(o, '#3c8a2c', x, 9 - h, 1, h); px(o, '#7a4a28', x, 9 - h, 1, 2); }
}));
const villagerArt = (shirt, hair) => once('v' + shirt, () => sprite(12, 14, o => S.villager(o, 6, 12, shirt, hair)));

// Bäume und Büsche verstreuen: pick(x, y, r, n) sagt, was an einer Stelle wächst (oder null)
function scatter(B, add, open, pick) {
  const sx = Math.floor(B.X0 / 9) * 9, sy = Math.floor(B.Y0 / 9) * 9;
  for (let gy = sy; gy < B.Y1; gy += 9) for (let gx = sx; gx < B.X1; gx += 9) {
    const h = hash(gx, gy + 777);
    const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
    if (open(x, y) || nearRoad(x, y)) continue;
    const type = pick(x, y, (h >>> 7) % 100, vnoise(x, y, 46));
    if (!type) continue;
    add(x, y, type, (h >>> 12) % 3, ['tree', 'autumn', 'pine'].includes(type) ? 6 : 0);
  }
}
// Berge in versetzten Reihen, wo isMtn(x, y) gilt
function mountains(B, add, isMtn, top = 70) {
  for (let y = 6 - Math.ceil((6 - B.Y0) / 10) * 10; y < top; y += 10) {
    const row = Math.round((y - 6) / 10);
    for (let x = Math.floor(B.X0 / 14) * 14 + (row & 1) * 7; x < B.X1; x += 14) {
      if (isMtn(x, y)) add(x, y, 'peak', hash(x, y) % 3);
    }
  }
}
const forest = (n, autumn = 0.62, pine = 0.42) => (n > autumn ? 'autumn' : n < pine ? 'pine' : 'tree');
const bandOpen = (x, y) => inBand(x, y + 8, 4);

// ---------- 1: Flusstal ----------
// Breiter Fluss unter dem Dorf, dahinter Herbstwald; oben Wald und Berge. Ein Seitenweg führt über eine Brücke.
const riverY = x => 304 + 6 * Math.sin(x / 37) + 3 * Math.sin(x / 11 + 2);
const T1_BX = 66;
const t1Side = y => T1_BX + (y - ROW_Y) * 0.05;
const t1Mtn = (x, y) => y < 30 + 12 * Math.sin(x / 53) && (x < 250 || x > 400 || y < -30 + 8 * Math.sin(x / 31));
const flusstal = {
  base: (x, y, P) => riverPix(7.5 - Math.abs(y - riverY(x)), x, y, P),
  paths: B => [...roadPaths(B), [t1Side(ROW_Y), ROW_Y, t1Side(B.Y1 + 30), B.Y1 + 30, 3.5]],
  outer(B, add, push) {
    mountains(B, add, t1Mtn, 46);
    scatter(B, add, bandOpen, (x, y, r, n) => {
      const rv = riverY(x);
      if (t1Mtn(x, y) || Math.abs(y - rv) < 13) return null;
      if (y > ROW_Y && Math.abs(x - t1Side(y)) < 9) return null;
      if (y > rv) return r < 76 ? forest(n, 0.5, 0.36) : r < 84 ? 'abush' : null;
      if (y > BAND_B) return r < 14 ? 'bush' : null;
      if (y < BAND_T - 26) return r < 82 ? forest(n) : null;
      if (y < BAND_T) return r < 16 ? 'bush' : r < 26 ? 'tree' : r < 30 ? 'rock' : null;
      return r < 52 ? (n < 0.5 ? 'tree' : 'pine') : r < 60 ? 'bush' : null;
    });
    const by = riverY(T1_BX);
    push({ y: by + 15, draw: at(t1Side(by), by + 15, 18, 30, vBridge()) });
    for (let x = B.X0 + 20; x < B.X1; x += 34) {
      const h = hash(x, 31);
      if (h % 3 || Math.abs(x - T1_BX) < 30) continue;
      const y = riverY(x) + 3 * ((h >>> 3) % 3) - 3;
      push({ y: y + 6, draw: at(x, y + 6, 18, 10, (h >>> 6) % 4 ? reed() : duck()) });
    }
    push({ y: ROW_Y + 50, draw: at(t1Side(ROW_Y + 50), ROW_Y + 50, 12, 14, villagerArt('#c8453a', '#6a3e1e')) });
    push({ y: riverY(160) - 8, draw: at(160, riverY(160) - 8, 12, 14, villagerArt('#4f9a3a', '#2a1a10')) });
  },
};

// ---------- 2: Küste ----------
// Das Dorf liegt über einem Sandstrand am Meer; oben Kiefernwald und Felsen. Ein Steg mit Schiffen.
const shoreY = x => 296 + 5 * Math.sin(x / 23) + 3 * Math.sin(x / 8 + 1);
const T2_PX = 446;
const t2Mtn = (x, y) => y < 36 + 10 * Math.sin(x / 41) && (x > 270 || y < -30 + 8 * Math.sin(x / 29));
const kueste = {
  base: (x, y, P) => seaPix(y - shoreY(x), x, y, P),
  paths: B => [...roadPaths(B), [T2_PX, ROW_Y, T2_PX + 1, shoreY(T2_PX) + 2, 3.5]],
  outer(B, add, push) {
    mountains(B, add, t2Mtn, 46);
    scatter(B, add, bandOpen, (x, y, r, n) => {
      if (t2Mtn(x, y) || y > shoreY(x) - 8) return null;
      if (y > ROW_Y && Math.abs(x - T2_PX) < 9) return null;
      if (y > BAND_B) return r < 9 ? 'bush' : r < 15 ? 'rock' : null;
      if (y < BAND_T - 26) return r < 86 ? (n < 0.64 ? 'pine' : 'tree') : null;
      if (y < BAND_T) return r < 18 ? 'pine' : r < 26 ? 'bush' : r < 31 ? 'rock' : null;
      return r < 50 ? 'pine' : r < 58 ? 'bush' : null;
    });
    const py = shoreY(T2_PX);
    push({ y: py + 36, draw: at(T2_PX + 1, py + 37, 14, 40, pier()) });
    push({ y: py + 38, draw: at(T2_PX + 17, py + 40, 18, 10, rowboat()) });
    for (const [x, dy, sail] of [[300, 54, '#d8463a'], [70, 64, '#3e64d0'], [560, 50, '#f2c23a']]) {
      push({ y: shoreY(x) + dy, draw: at(x, shoreY(x) + dy, 20, 24, boat(sail)) });
    }
    for (const [x, dy, s] of [[186, 30, 3], [196, 34, 2], [380, 44, 2], [20, 26, 3]]) {
      push({ y: shoreY(x) + dy, draw: g => S.rock(g, x, Math.round(shoreY(x) + dy), s) });
    }
    push({ y: py - 6, draw: at(T2_PX - 12, py - 6, 12, 14, villagerArt('#3e64d0', '#e0b050')) });
  },
};

// ---------- 3: Waldlichtung ----------
// Dichter Wald rund um eine längliche Lichtung, ein Bach mit Brücke, oben ein Teich mit Rehen.
const streamX = y => 42 + 6 * Math.sin(y / 29) + 2 * Math.sin(y / 9);
const POND = [474, 132, 28, 16];
function glade(x, y) {
  const l = CL_L - 18, r = CL_R + 18, t = BAND_T - 10, b = BAND_B + 8, rad = 34;
  if (x < l || x > r || y < t || y > b) return false;
  const cx = Math.max(l + rad, Math.min(r - rad, x)), cy = Math.max(t + rad, Math.min(b - rad, y));
  return Math.hypot(x - cx, y - cy) <= rad;
}
const waldlichtung = {
  base: (x, y, P) => riverPix(5.5 - Math.abs(x - streamX(y)), x, y, P) || riverPix(ellipseDepth(x, y, ...POND), x, y, P),
  paths: roadPaths,
  outer(B, add, push) {
    scatter(B, add, (x, y) => glade(x, y + 8), (x, y, r, n) => {
      if (Math.abs(x - streamX(y)) < 10) return null;
      // Kleine Wiese um den Teich, auf der Rehe stehen
      if (ellipseDepth(x, y, POND[0] - 6, POND[1] + 12, POND[2] + 22, POND[3] + 20) > -4) return r < 10 ? 'bush' : null;
      if (r < 88) return forest(n, 0.66, 0.45);
      return r < 93 ? 'bush' : null;
    });
    // Am Waldrand: Pilze und Baumstümpfe
    for (let x = CL_L - 10; x < CL_R + 10; x += 13) {
      const h = hash(x, 77);
      if (h % 3) continue;
      const y = (h >>> 4) % 2 ? BAND_T - 4 + (h % 5) : BAND_B + 2 + (h % 4);
      push({ y, draw: at(x, y, (h >>> 7) % 2 ? 10 : 8, 8, (h >>> 7) % 2 ? stump() : mush()) });
    }
    const sy = roadY(streamX(ROW_Y));
    push({ y: sy + 10, draw: at(streamX(sy), sy + 10, 30, 20, hBridge()) });
    push({ y: POND[1] + 24, draw: at(POND[0] - 22, POND[1] + 24, 14, 14, deer()) });
    push({ y: POND[1] + 30, draw: at(POND[0] - 6, POND[1] + 30, 14, 14, deer()) });
    push({ y: POND[1] + 2, draw: at(POND[0] + 6, POND[1] + 2, 8, 6, duck()) });
    push({ y: ROW_Y + 6, draw: at(78, ROW_Y + 6, 12, 14, villagerArt('#8a50c8', '#6a3e1e')) });
  },
};

// ---------- 4: Bergsee ----------
// Hohe Berge oben, ein Bach stürzt hinunter in einen See; links unten bunte Felder mit Heu.
const LAKE = [440, 336, 116, 42];
const brookX = y => 478 + 5 * Math.sin(y / 23) + 2 * Math.sin(y / 7);
const t4Mtn = (x, y) => y < 86 + 10 * Math.sin(x / 47) + 5 * Math.sin(x / 13);
const FIELDS = { l: -400, r: 318, t: 296, b: 420, w: 34, h: 20 };
const inFields = (x, y) => x >= FIELDS.l && x < FIELDS.r && y >= FIELDS.t && y < FIELDS.b;
const fieldType = (x, y) => hash(Math.floor((x - FIELDS.l) / FIELDS.w), Math.floor((y - FIELDS.t) / FIELDS.h) + 50) % 5;
function fieldPix(x, y, P) {
  const fx = (x - FIELDS.l) % FIELDS.w, fy = (y - FIELDS.t) % FIELDS.h;
  if (fx < 1 || fy < 1) return [3, P.HEDGE];
  switch (fieldType(x, y)) {
    case 0: case 1: return [3, (y >> 1) % 2 ? P.WH[1] : P.WH[2]];         // Getreide
    case 2: return [3, x % 3 === 0 ? P.CROP[1] : P.CROP[2]];              // Gemüse in Reihen
    case 3: return [3, (y >> 1) % 2 ? P.SOIL[0] : P.SOIL[1]];             // frisch gepflügt
    default: return null;                                                  // Wiese
  }
}
const bergsee = {
  base(x, y, P) {
    const lake = riverPix(ellipseDepth(x, y, ...LAKE), x, y, P);
    if (lake) return lake;
    if (y < LAKE[1]) { const b = riverPix(4.5 - Math.abs(x - brookX(y)), x, y, P); if (b) return b; }
    if (inFields(x, y) && ellipseDepth(x, y, ...LAKE) < -10) return fieldPix(x, y, P);
    return null;
  },
  paths: B => [...roadPaths(B), [70, ROW_Y, 74, FIELDS.t + 2, 3.5]],
  outer(B, add, push) {
    mountains(B, add, t4Mtn, 112);
    scatter(B, add, bandOpen, (x, y, r, n) => {
      if (t4Mtn(x, y) || Math.abs(x - brookX(y)) < 9 && y < LAKE[1]) return null;
      const ld = ellipseDepth(x, y, ...LAKE);
      if (ld > -6) return null;
      if (ld > -16) return r < 16 ? 'bush' : null;
      if (y > ROW_Y && Math.abs(x - 72) < 8 && y < FIELDS.t + 4) return null;
      if (inFields(x, y + 4)) return null;
      if (y > FIELDS.b) return r < 72 ? forest(n, 0.5, 0.3) : null;
      if (y < BAND_T - 26) return r < 76 ? (n < 0.56 ? 'pine' : 'tree') : null;
      if (y < BAND_T) return r < 14 ? 'bush' : r < 22 ? 'rock' : r < 27 ? 'pine' : null;
      if (y > BAND_B) return r < 12 ? 'bush' : r < 18 ? 'tree' : null;
      return r < 46 ? 'tree' : r < 56 ? 'bush' : null;
    });
    // Heu auf den Getreidefeldern
    for (let fy = FIELDS.t; fy < FIELDS.b; fy += FIELDS.h) for (let fx = FIELDS.l; fx < FIELDS.r; fx += FIELDS.w) {
      if (fx + FIELDS.w < B.X0 || fx > B.X1 || fieldType(fx + 2, fy + 2) > 1 || hash(fx, fy) % 2) continue;
      const x = fx + 17, y = fy + 15;
      if (ellipseDepth(x, y, ...LAKE) > -12) continue;
      add(x, y, 'hay', 0);
    }
    const sy = roadY(brookX(ROW_Y));
    push({ y: sy + 10, draw: at(brookX(sy), sy + 10, 30, 20, hBridge()) });
    for (const [x, y] of [[388, 330], [400, 334], [476, 346]]) push({ y, draw: at(x, y, 8, 6, duck()) });
    push({ y: 322, draw: at(452, 322, 18, 10, rowboat()) });
    push({ y: FIELDS.t + 30, draw: at(120, FIELDS.t + 30, 12, 14, villagerArt('#e0a020', '#2a1a10')) });
  },
};

export const CMAPS = { 1: flusstal, 2: kueste, 3: waldlichtung, 4: bergsee };

// Kleines Vorschaubild (24 x 16) für die Einstellungen
export function cmapIcon(n) {
  return sprite(26, 18, o => {
    const G = S.PAL.grass, L = S.PAL.leaf, A = S.PAL.leafAutumn, P = S.PAL.pine, W = S.PAL.water;
    px(o, G[1], 1, 1, 24, 16);
    const road = () => { px(o, S.PAL.sand[0], 1, 8, 24, 2); px(o, '#d8463a', 9, 6, 3, 2); px(o, '#3e64d0', 15, 6, 3, 2); px(o, S.PAL.wall[0], 9, 8, 3, 1); px(o, S.PAL.wall[0], 15, 8, 3, 1); };
    const tree = (x, y, c) => { px(o, c[1], x, y, 3, 2); px(o, c[2], x, y, 2, 1); px(o, S.PAL.trunk, x + 1, y + 2, 1, 1); };
    if (n === 1) {
      for (let x = 1; x < 25; x += 4) tree(x, 2, x % 8 ? L : P);
      px(o, W[1], 1, 12, 24, 2); px(o, W[0], 1, 13, 24, 1); px(o, W[2], 5, 12, 2, 1); px(o, W[2], 17, 13, 2, 1);
      px(o, S.PAL.wood[1], 3, 11, 3, 4);
      for (let x = 2; x < 25; x += 5) tree(x, 15, A);
    } else if (n === 2) {
      for (let x = 1; x < 25; x += 4) tree(x, 2, P);
      px(o, S.PAL.sand[0], 1, 12, 24, 1);
      px(o, W[0], 1, 13, 24, 4); px(o, W[3], 1, 13, 24, 1); px(o, W[2], 6, 15, 2, 1);
      px(o, S.PAL.wood[1], 18, 14, 4, 1); px(o, '#f6f0e0', 19, 11, 2, 3);
    } else if (n === 3) {
      for (let y = 1; y < 17; y += 3) for (let x = 1 + (y % 2) * 2; x < 25; x += 4) if (y < 5 || y > 11 || x < 4 || x > 21) tree(x, y, (x + y) % 3 ? P : L);
      px(o, W[1], 20, 2, 4, 2);
    } else {
      for (let x = 1; x < 25; x += 5) { px(o, S.PAL.rock[1], x, 3, 5, 2); px(o, S.PAL.rock[2], x + 1, 2, 3, 1); px(o, '#ffffff', x + 2, 1, 1, 1); }
      px(o, W[1], 15, 12, 10, 5); px(o, W[0], 17, 14, 7, 2);
      px(o, S.PAL.wheat[2], 1, 12, 6, 2); px(o, S.PAL.wheat[1], 1, 14, 6, 2); px(o, '#8a5a32', 7, 12, 6, 4); px(o, '#3c8a2c', 7, 12, 1, 4);
    }
    road();
  });
}
