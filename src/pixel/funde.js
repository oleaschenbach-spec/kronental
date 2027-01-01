// Pixel-Grafiken für das gerodete Land im Fürstenhof: die fünf Funde, der Festschmuck, Baumstümpfe und Holzstapel.
// Gleicher Aufbau wie werk.js: Zelle bei (6, 28) im 36 × 54 großen Bild, Umriss kommt von sprite().
import { cv, px, sprite, hash } from './core.js';
import * as S from './sprites.js';

const { PAL } = S, X = S.CELL_OX, Y = S.CELL_OY, GOLD = ['#ffe680', '#f4c22a', '#c08a10'];

const flowers = (o, x, y, w) => { for (let i = 0; i < w; i++) { px(o, '#3c9234', x + i, y - 1, 1, 1); if (i % 2 === 0) px(o, ['#e8443a', '#ffd84a', '#f28ab0', '#ffffff'][(i >> 1) % 4], x + i, y - 2, 1, 1); } };
const ring = (o, cx, cy, rx, ry, fn) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / (rx + 0.4), y / (ry + 0.4)); if (d <= 1) { const c = fn(x, y, d); if (c) px(o, c, cx + x, cy + y, 1, 1); } } };
const rubble = (o, list) => { for (const [x, y, w] of list) { px(o, PAL.stone[1], x, y - 2, w, 2); px(o, PAL.stone[0], x, y - 2, w - 1, 1); } };

const DRAW = {
  // ---------- Funde ----------
  f_quelle(o) {
    // Becken aus runden Steinen, warmes türkises Wasser, Dampf steigt auf
    ring(o, X + 12, Y + 15, 12, 8, (x, y, d) => (d > 0.78 ? (hash(x + 30, y + 9) % 3 ? PAL.stone[1] : PAL.stone[0]) : d > 0.68 ? '#2c8a9c' : y < -2 ? '#58c8d0' : hash(x + 5, y) % 7 === 0 ? '#c8f8f4' : '#7ce0e0'));
    for (const a of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) { const t = a / 10 * Math.PI * 2, x = Math.round(X + 12 + Math.cos(t) * 11), y = Math.round(Y + 15 + Math.sin(t) * 7); px(o, PAL.stone[2], x - 1, y, 3, 2); px(o, PAL.stone[0], x - 1, y - 1, 3, 1); }
    for (const [dx, dy] of [[6, 12], [15, 15], [10, 18]]) { px(o, '#ffffff', X + dx, Y + dy, 3, 1); }
    for (const [sx, sy] of [[8, 6], [14, 3], [19, 8]]) for (const [dx, dy, w] of [[0, 0, 2], [1, -3, 2], [0, -6, 2], [1, -9, 1]]) px(o, '#f4fbff', X + sx + dx, Y + sy + dy, w, 2);
    S.bush(o, X + 1, Y + 9, PAL.leaf, 3); S.bush(o, X + 23, Y + 25, PAL.leafB, 2); flowers(o, X + 1, Y + 26, 6);
  },
  f_mine(o) {
    // Felsen mit Stolleneingang, Balken, Gleis und Lore voller Erz
    S.peak(o, X + 8, Y + 17, 24, 11); S.peak(o, X + 18, Y + 17, 17, 9);
    px(o, '#3a2616', X + 6, Y + 8, 11, 10); px(o, '#1a120c', X + 8, Y + 10, 7, 8);
    px(o, PAL.wood[1], X + 6, Y + 8, 2, 10); px(o, PAL.wood[1], X + 15, Y + 8, 2, 10); px(o, PAL.wood[0], X + 5, Y + 7, 13, 2); px(o, PAL.wood[2], X + 5, Y + 9, 13, 1);
    px(o, GOLD[1], X + 11, Y + 10, 2, 2); px(o, '#fff6c0', X + 11, Y + 10, 1, 1);
    for (let i = 0; i < 5; i++) px(o, PAL.wood[2], X + 7 + i * 3, Y + 19 + i, 7, 1);
    px(o, '#6a7080', X + 11, Y + 18, 10, 5); px(o, '#9aa0ae', X + 11, Y + 18, 10, 1); px(o, '#4a4e5a', X + 11, Y + 22, 10, 1);
    for (const [dx, c] of [[12, '#c87a4a'], [15, '#e0a070'], [18, '#b86a3e']]) { px(o, c, X + dx, Y + 16, 3, 2); px(o, '#ffd8b0', X + dx, Y + 16, 1, 1); }
    for (const wx of [13, 18]) { px(o, '#2a2a30', X + wx, Y + 23, 2, 2); px(o, '#c8ccd6', X + wx, Y + 23, 1, 1); }
    rubble(o, [[X, Y + 24, 4], [X + 4, Y + 25, 3]]);
  },
  f_eiche(o) {
    // Riesige alte Eiche: dicker Stamm mit Astloch und Wurzeln
    const T = [PAL.trunk, PAL.trunkD];
    S.treeRound(o, X + 12, Y + 20, 11, PAL.leafB);
    px(o, T[0], X + 8, Y + 9, 9, 13); px(o, T[1], X + 8, Y + 9, 2, 13); px(o, T[1], X + 13, Y + 11, 1, 9); px(o, T[0], X + 5, Y + 21, 15, 2); px(o, T[1], X + 4, Y + 23, 4, 1); px(o, T[0], X + 17, Y + 23, 5, 1); px(o, T[1], X + 10, Y + 22, 2, 2);
    px(o, '#2a1a10', X + 11, Y + 13, 3, 4); px(o, '#ffd84a', X + 11, Y + 14, 1, 1); px(o, '#ffd84a', X + 13, Y + 14, 1, 1);
    flowers(o, X + 1, Y + 26, 5); S.rock(o, X + 21, Y + 26, 2);
  },
  f_kloster(o) {
    // Kleine Kapelle mit Efeu, daneben eine eingefallene Mauer
    S.chapel(o, X + 3, Y + 20);
    for (const [x, y, h] of [[3, 12, 6], [4, 14, 5], [5, 16, 3], [18, 6, 9], [19, 8, 10], [17, 13, 6]]) for (let i = 0; i < h; i++) px(o, (x + i) % 3 ? '#3c8a3a' : '#7cc458', X + x, Y + y + i, 1, 1);
    for (const [x, h] of [[-1, 3], [1, 5], [3, 2]]) S.bricks(o, X + x, Y + 26 - h, 3, h, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
    px(o, '#8a3a2a', X + 10, Y + 23, 5, 3); px(o, '#fff8e4', X + 11, Y + 23, 4, 2); px(o, GOLD[1], X + 12, Y + 23, 1, 3);
    rubble(o, [[X + 17, Y + 26, 4], [X + 22, Y + 24, 2]]);
  },
  f_turm(o) {
    // Ruine: oben abgebrochen, Riss in der Mauer, Steine am Boden
    const x = X + 6, st = PAL.stone;
    S.bricks(o, x, Y + 3, 13, 19, st[0], st[1], st[2]); S.bricks(o, x, Y - 3, 5, 6, st[0], st[1], st[2]); S.bricks(o, x + 5, Y, 3, 3, st[0], st[1], st[2]); S.bricks(o, x + 11, Y + 1, 2, 2, st[0], st[1], st[2]);
    for (const [dx, dy, h] of [[8, 3, 4], [7, 7, 3], [8, 10, 3]]) px(o, '#3a3a46', x + dx, Y + dy, 1, h);
    px(o, '#2a1e14', x + 4, Y + 15, 5, 7); px(o, '#1a120c', x + 5, Y + 14, 3, 8); px(o, PAL.wood[1], x + 4, Y + 18, 4, 1);
    for (const [dx, dy] of [[0, 6], [1, 8], [0, 10], [2, 12], [12, 8], [11, 11]]) { px(o, '#3c8a3a', x + dx, Y + dy, 2, 2); px(o, '#7cc458', x + dx, Y + dy, 1, 1); }
    rubble(o, [[X, Y + 25, 5], [X + 20, Y + 24, 4], [X + 15, Y + 26, 4], [X + 1, Y + 21, 3]]);
  },
  f_turmok(o) {
    // Repariert: Zinnen aus neuen Ziegeln, Laterne und Fahne
    const x = X + 6, st = PAL.stone;
    S.bricks(o, x, Y - 4, 13, 26, st[0], st[1], st[2]); S.bricks(o, x + 5, Y + 2, 5, 4, '#e06a4a', '#c84a32', '#8e2e1e');
    px(o, '#c84a32', x - 1, Y - 5, 15, 2); px(o, '#e88468', x - 1, Y - 5, 15, 1); for (const i of [-1, 3, 7, 11]) { px(o, '#c84a32', x + i, Y - 8, 3, 3); px(o, '#e88468', x + i, Y - 8, 3, 1); }
    px(o, '#2a1e14', x + 5, Y - 1, 3, 2); px(o, '#ffd84a', x + 6, Y - 1, 1, 2);
    px(o, '#2a1e14', x + 4, Y + 15, 5, 7); px(o, PAL.wood[1], x + 5, Y + 15, 3, 7); px(o, GOLD[1], x + 7, Y + 18, 1, 1);
    S.flag(o, x + 6, Y - 20, '#e04a3a'); px(o, PAL.wood[2], x + 6, Y - 13, 1, 6);
    for (const [dx, dy] of [[0, 14], [1, 17], [11, 16]]) { px(o, '#3c8a3a', x + dx, Y + dy, 2, 2); px(o, '#7cc458', x + dx, Y + dy, 1, 1); }
    flowers(o, X, Y + 25, 6); flowers(o, X + 19, Y + 25, 5);
  },

  // ---------- Festschmuck ----------
  d_maibaum(o) {
    for (let y = Y - 18; y < Y + 22; y++) px(o, (y >> 2) % 2 ? '#ffffff' : '#5a8ade', X + 11, y, 2, 1);
    // Kranz mit Bändern
    ring(o, X + 12, Y - 10, 8, 3, (x, y, d) => (d > 0.6 ? ((x + y) % 3 ? '#4f9a3a' : '#8ad05e') : null));
    for (const [x, c, d, h] of [[4, '#e8443a', '#a82820', 12], [8, '#ffd84a', '#c08a10', 15], [15, '#f28ab0', '#b85078', 15], [19, '#5a8ade', '#33569c', 12]]) { px(o, c, X + x, Y - 9, 1, h); px(o, d, X + x + (x < 12 ? -1 : 1), Y - 9 + h, 1, 4); px(o, c, X + x + (x < 12 ? -1 : 1), Y - 9 + h, 1, 2); }
    for (const [x, c] of [[5, '#e8443a'], [9, '#ffffff'], [14, '#ffd84a'], [18, '#f28ab0']]) px(o, c, X + x, Y - 8, 2, 2);
    S.pine(o, X + 12, Y - 17, 9);
    px(o, PAL.wood[2], X + 8, Y + 21, 8, 2); px(o, PAL.wood[0], X + 8, Y + 21, 8, 1); flowers(o, X + 3, Y + 25, 18);
  },
  d_fahnen(o) {
    for (const [x, t, c, d] of [[3, 0, '#e4523e', '#a83a38'], [11, -10, '#f8cc50', '#c08828'], [19, 0, '#5a8ade', '#33569c']]) {
      px(o, PAL.wood[1], X + x, Y + t, 1, 24 - t); px(o, PAL.wood[2], X + x, Y + 22, 1, 2); px(o, GOLD[0], X + x, Y + t - 2, 1, 2); px(o, GOLD[1], X + x - 1, Y + t - 1, 3, 1);
      const w = 6;
      for (let i = 0; i < w; i++) { const s = i === 2 || i === 3 ? 1 : 0; px(o, i % 3 === 2 ? d : c, X + x + 1 + i - (x > 15 ? w + 1 : 0), Y + t + s, 1, 9 - (i % 2 ? 1 : 0)); }
      px(o, '#ffffff', X + x + 3 - (x > 15 ? w + 1 : 0), Y + t + 3, 2, 3);
    }
    px(o, PAL.wood[1], X, Y + 24, 24, 1); flowers(o, X + 1, Y + 26, 22);
  },
  d_brunnen(o) {
    // Runder Steinbrunnen mit Säule, Wasser läuft über die Schale
    const st = PAL.stone;
    ring(o, X + 12, Y + 17, 11, 6, (x, y, d) => (d > 0.8 ? st[0] : y < -2 ? PAL.water[0] : hash(x, y + 50) % 6 === 0 ? PAL.water[2] : PAL.water[1]));
    for (let x = -11; x <= 11; x++) { const y = Math.round(Math.sqrt(1 - (x / 11.5) ** 2) * 6); px(o, x % 4 === 0 ? st[2] : st[1], X + 12 + x, Y + 17 + y, 1, 4); }
    px(o, st[1], X + 10, Y + 4, 4, 13); px(o, st[0], X + 10, Y + 4, 1, 13); px(o, st[2], X + 13, Y + 4, 1, 13);
    px(o, st[1], X + 6, Y + 4, 12, 2); px(o, st[0], X + 6, Y + 3, 12, 1); px(o, PAL.water[1], X + 7, Y + 2, 10, 1); px(o, st[0], X + 11, Y - 3, 2, 5); px(o, GOLD[1], X + 10, Y - 5, 4, 3); px(o, GOLD[0], X + 10, Y - 5, 2, 1);
    for (const x of [6, 17]) { px(o, PAL.water[2], X + x, Y + 5, 1, 10); px(o, '#ffffff', X + x - 1, Y + 15, 3, 1); }
    flowers(o, X, Y + 27, 7); flowers(o, X + 17, Y + 27, 7);
  },
  d_laternen(o) {
    S.treeRound(o, X + 12, Y + 24, 9, PAL.leaf);
    for (const [x, y] of LATERNEN) { px(o, '#5a3a22', X + x + 1, Y + y - 2, 1, 2); px(o, '#c84a32', X + x, Y + y, 3, 1); px(o, '#ffe27a', X + x, Y + y + 1, 3, 2); px(o, '#c84a32', X + x, Y + y + 3, 3, 1); }
    px(o, GOLD[0], X + 11, Y - 9, 3, 1); px(o, GOLD[1], X + 12, Y - 11, 1, 5); px(o, GOLD[0], X + 12, Y - 10, 1, 3);
    px(o, PAL.wood[1], X + 2, Y + 24, 6, 1); px(o, PAL.wood[2], X + 3, Y + 25, 1, 2); px(o, PAL.wood[2], X + 6, Y + 25, 1, 2); flowers(o, X + 16, Y + 26, 7);
  },
};
const LATERNEN = [[4, 6], [10, 1], [17, 5], [7, 12], [14, 11]];
// Was abends leuchtet (wie WINDOWS in world.js: Abstand zum Feld, Breite, Höhe)
export const FUND_WINDOWS = { f_kloster: [[10, 14, 2, 3], [15, 6, 1, 2]], f_turmok: [[11, -1, 3, 2]], f_quelle: [], d_laternen: LATERNEN.map(([x, y]) => [x, y + 1, 3, 2]) };

export const FUND_KINDS = new Set(Object.keys(DRAW));
const GROUND = { f_mine: ['#8a7a6a', '#9c8c7a', '#6e6254'], f_turm: PAL.sand, f_turmok: PAL.sand, d_maibaum: PAL.sand, d_fahnen: PAL.sand, d_brunnen: PAL.sand };
export function cellSprite(kind) {
  const [c, g] = cv(S.CELL_W, S.CELL_H), G = GROUND[kind];
  if (G) S.patch(g, X, Y + 10, X + 23, Y + 25, 5, (x, y, e) => (e ? G[2] : hash(x, y) % 7 === 0 ? G[0] : G[1]));
  g.drawImage(sprite(S.CELL_W, S.CELL_H, DRAW[kind]), 0, 0);
  return c;
}

// ---------- Beim Roden ----------
// Baumstumpf und gefällte Stämme: 64 × 64, Fußpunkt bei (32, 58) wie die Bäume in world.js
export const stumpSprite = v => sprite(64, 64, o => {
  px(o, PAL.trunk, 29, 54, 6, 4); px(o, PAL.trunkD, 29, 57, 6, 1); px(o, PAL.trunkD, 28, 57, 1, 1); px(o, PAL.trunk, 35, 57, 1, 1);
  px(o, '#f0cc94', 29, 53, 6, 2); px(o, '#c8965c', 31, 53, 2, 1);
  if (v) { px(o, '#8ad05e', 27, 57, 1, 1); px(o, '#4f9a3a', 36, 56, 1, 2); }
});
export const logSprite = v => sprite(64, 64, o => {
  const row = (x, y, n) => { px(o, PAL.trunk, x, y, 15, 3); px(o, PAL.wood[1], x, y, 15, 1); px(o, PAL.trunkD, x, y + 2, 15, 1); px(o, '#f0cc94', x + 14, y, 2, 3); px(o, '#c8965c', x + 14, y + 1, 1, 1); if (n) px(o, PAL.trunkD, x + 5, y, 1, 3); };
  if (v) { row(22, 55, 1); row(26, 55, 0); row(24, 52, 1); } else row(24, 55, 1);
});

// Ladenbild für „Wald roden“: zwei Tannen, ein Stumpf mit Axt und gefälltes Holz
DRAW.roden = o => {
  S.pine(o, X + 4, Y + 16, 20); S.treeRound(o, X + 19, Y + 15, 6, PAL.leaf); S.pine(o, X + 12, Y + 12, 16);
  px(o, PAL.trunk, X + 4, Y + 20, 8, 5); px(o, PAL.trunkD, X + 4, Y + 24, 8, 1); px(o, '#f0cc94', X + 4, Y + 19, 8, 2); px(o, '#c8965c', X + 6, Y + 19, 3, 1);
  px(o, PAL.wood[1], X + 9, Y + 10, 1, 9); px(o, '#c8ccd6', X + 7, Y + 15, 3, 4); px(o, '#ffffff', X + 7, Y + 15, 1, 4);
  S.logs(o, X + 14, Y + 25);
};
FUND_KINDS.add('roden');

// Gestreiftes Turnierzelt mit Wimpel, (x, y) = Mitte am Boden
export function festTent(o, x, y, col) {
  px(o, '#6e4422', x, y - 21, 1, 7); px(o, col, x + 1, y - 21, 5, 1); px(o, col, x + 1, y - 20, 4, 1); px(o, col, x + 1, y - 19, 2, 1);
  const stripe = (d, w) => (Math.floor((d + 60) / w) % 2 ? col : '#fff6e4');
  for (let i = 0; i < 7; i++) for (let d = -1 - i; d <= 1 + i; d++) px(o, stripe(d * 7 / (i + 2), 2.4), x + d, y - 15 + i, 1, 1);
  for (let d = -8; d <= 8; d++) { px(o, col, x + d, y - 8, 1, 1); if (Math.abs(d % 4) < 2) px(o, col, x + d, y - 7, 1, 1); }
  for (let d = -7; d <= 7; d++) px(o, stripe(d + 1, 3), x + d, y - 6 - (Math.abs(d % 4) < 2 ? 0 : 1), 1, 7);
  px(o, '#4a2e22', x - 1, y - 5, 3, 6); px(o, 'rgba(60,30,30,0.22)', x + 4, y - 6, 4, 7);
}

// Festplatz am Abend (180 × 88): Häuser mit Licht, Lichterketten, Buden und tanzende Leute. s = Jahreszeit
export function festScene(s, person) {
  const W = 180, H = 88, [c, g] = cv(W, H), R = (x, y, w, h, col) => px(g, col, x, y, w, h);
  const SKY = [['#4a3a78', '#8a5a90', '#e09a90'], ['#2e3a78', '#6a5aa0', '#f0a878'], ['#4a2e5a', '#a05060', '#f0a050'], ['#1e2a5a', '#3a4a86', '#8090c0']][s];
  for (let y = 0; y < 46; y++) R(0, y, W, 1, SKY[y < 16 ? 0 : y < 32 ? 1 : 2]);
  for (let i = 0; i < 26; i++) { const h = hash(i, 90 + s); R(h % W, (h >>> 8) % 26, 1, 1, '#ffffff'); }
  const G = s === 3 ? ['#dfe8f4', '#c8d4e6'] : s === 2 ? ['#a8963e', '#8e7c32'] : [PAL.grass[1], PAL.grass[2]];
  R(0, 42, W, 46, G[0]); for (let i = 0; i < 60; i++) { const h = hash(i, 300 + s); R(h % W, 44 + (h >>> 8) % 42, 3, 1, G[1]); }
  for (let y = 0; y < 30; y++) { const w = Math.round(Math.sqrt(1 - ((y - 15) / 15.5) ** 2) * 62); R(90 - w, 56 + y, w * 2, 1, s === 3 ? '#b8c2d4' : PAL.sand[(y + w) % 9 ? 1 : 2]); }
  const put = (w, h, x, y, f) => g.drawImage(sprite(w, h, f), x, y);
  const B = [PAL.blossom, PAL.leafB, PAL.leafAutumn, null][s];
  put(W, 62, 0, 0, o => {
    for (const x of [2, 20, 160, 178]) B && x % 4 === 0 ? S.treeRound(o, x, 50, 8, B) : S.pine(o, x, 52, 22, s === 3 ? ['#5a7a8a', '#88a8b8', '#dce8f4', '#ffffff'] : PAL.pine);
    S.house(o, 34, 52, s === 3 ? ['#ffffff', '#e4ecf6', '#b8c6da', '#8090a8'] : PAL.roofs.red, { w: 20 }); S.house(o, 120, 52, s === 3 ? ['#ffffff', '#e4ecf6', '#b8c6da', '#8090a8'] : PAL.roofs.blue, { w: 20 });
  });
  for (const [x, y] of [[38, 45], [124, 45], [46, 45], [132, 45]]) { R(x, y, 3, 3, '#ffe27a'); g.fillStyle = 'rgba(255,214,110,0.25)'; g.fillRect(x - 3, y - 3, 9, 9); }
  // Lichterketten
  for (const [x0, x1, y] of [[8, 62, 20], [62, 118, 14], [118, 172, 20]]) for (let x = x0; x <= x1; x++) { const k = (x - x0) / (x1 - x0), yy = Math.round(y + (x0 === 8 ? -6 * k : x0 === 118 ? 6 * k - 6 : 0) + Math.sin(k * Math.PI) * 9); R(x, yy, 1, 1, '#3a2a30'); if (x % 7 === 0) { R(x, yy + 1, 2, 2, ['#ffe27a', '#ff9a7a', '#9ae0ff', '#c8ff9a'][(x / 7) % 4]); g.fillStyle = 'rgba(255,226,140,0.22)'; g.fillRect(x - 2, yy - 1, 6, 6); } }
  // Was zum Fest gehört
  if (s === 0) put(40, 70, 70, 4, o => o.drawImage(cellSprite('d_maibaum'), 2, 12));
  if (s === 1) { put(44, 34, 64, 34, o => { festTent(o, 12, 30, '#e4523e'); festTent(o, 32, 30, '#f0b83a'); }); put(40, 34, 100, 44, o => S.rider(o, 12, 30)); }
  if (s === 2) put(54, 30, 64, 42, o => { S.haystack(o, 8, 26); S.haystack(o, 20, 28); S.sacks(o, 30, 27); S.barrel(o, 42, 27); S.barrel(o, 47, 27); });
  if (s === 3) put(40, 62, 72, 8, o => { S.pine(o, 20, 58, 40, ['#1f5c50', '#2f785a', '#469462', '#dce8f4']); for (const [x, y] of [[20, 14], [15, 30], [25, 34], [12, 44], [22, 46], [29, 48]]) { px(o, '#ffd84a', x, y, 2, 2); } });
  put(30, 24, 8, 54, o => S.stall(o, 6, 20, '#e4523e')); put(30, 24, 142, 54, o => S.stall(o, 6, 20, '#5a8ade'));
  [[50, 66, 3], [62, 74, 8], [78, 78, 12], [96, 79, 21], [112, 76, 5], [128, 68, 30], [88, 70, 17], [36, 78, 9], [146, 80, 14]].forEach(([x, y, look], i) => g.drawImage(person(look, i % 2, i % 2 === 1), x - 12, y - 22 - (i % 3 === 0 ? 2 : 0)));
  if (s === 3) for (let i = 0; i < 46; i++) { const h = hash(i, 777); R(h % W, (h >>> 8) % H, 1, 1, '#ffffff'); }
  if (s !== 3) for (let i = 0; i < 24; i++) { const h = hash(i, 888 + s); R(h % W, (h >>> 8) % H, 2, 1, [['#ffb0d0', '#ffffff'], ['#ffe27a', '#ff9a7a'], ['#f2c23a', '#dc6a1e']][s][i % 2]); }
  return c;
}

// Karte des Tals für das Roden-Fenster: 5 × 5 Punkte je Feld. cells = Farbe je Feld ('wald' = dichter Wald)
export function landMap(n, colorOf) {
  const P = 5, [c, g] = cv(n * P, n * P);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const col = colorOf(x, y), wood = col === 'wald' || col === 'rodung', gr = PAL.grass[(x + y) % 2];
    px(g, wood ? (col === 'rodung' ? '#8a7a4a' : '#2f6a42') : gr, x * P, y * P, P, P);
    if (col === 'wald') { const h = hash(x, y + 3); px(g, h % 3 ? '#4a9450' : '#2a5c48', x * P + 1, y * P, 3, 3); px(g, h % 3 ? '#7cbc58' : '#3f7c56', x * P + 2, y * P, 1, 1); px(g, '#20442e', x * P + 1, y * P + 3, 3, 1); if (h % 2) px(g, '#3f8448', x * P + 4, y * P + 2, 1, 2); }
    else if (col === 'rodung') { px(g, '#d8a868', x * P + 1, y * P + 2, 2, 1); px(g, PAL.trunk, x * P + 1, y * P + 3, 2, 1); }
    else if (col) { px(g, '#3a2a1c', x * P, y * P, P, P); px(g, col, x * P + 1, y * P + 1, P - 2, P - 2); }
  }
  return c;
}
