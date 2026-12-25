// Pixel-Grafiken für den dritten und vierten Schritt im Handwerk (Fürstenhof): die vier Hofwerkstätten,
// die drei Meisterwerke im Tal (Turmuhr, Königskutsche, Thronsaal) und die Pferdekutsche der Träger.
// Gleicher Stil wie werk.js: von oben, kleine Pixel, dunkler Umriss (sprite() setzt ihn).
import { px } from './core.js';
import * as S from './sprites.js';

const { PAL } = S, X = S.CELL_OX, Y = S.CELL_OY, ST = PAL.stone, G = ['#ffe680', '#f4c22a', '#c08a10'];

// Eigene Dachfarben (hell, mittel, dunkel, Traufe)
const ROOF = {
  wagen: ['#6ec49c', '#33906e', '#20644c', '#103a2c'],
  purpur: ['#e8788e', '#bc3454', '#861e3a', '#4e0e20'],
  stahl: ['#c4ccda', '#8892a6', '#5c6678', '#343c4c'],
  kueche: ['#ffc070', '#ec8a34', '#b65e1e', '#70340e'],
};

// ---------- Kleinteile ----------
function wheel(o, x, y, r = 2, c = '#e0a868') {
  // Rad mit Nabe, (x, y) = Mitte
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r + 0.3) px(o, d > r - 0.8 ? '#6e4422' : i === 0 || j === 0 ? c : '#3a2616', x + i, y + j, 1, 1); }
  px(o, G[1], x, y, 1, 1);
}
// Kutsche von der Seite, 13 breit und 11 hoch, y = Boden. c = Farben (hell, mittel, dunkel), royal = goldene Königskutsche
function coach(o, x, y, c, royal = false) {
  px(o, c[1], x + 1, y - 9, 11, 6); px(o, c[0], x + 1, y - 9, 11, 1); px(o, c[2], x + 1, y - 4, 11, 1); px(o, c[2], x + 11, y - 9, 1, 6);
  px(o, c[2], x + 2, y - 3, 9, 1);
  for (const wx of [x + 3, x + 8]) { px(o, '#ffffff', wx, y - 8, 2, 2); px(o, PAL.glass, wx + 1, y - 7, 1, 2); px(o, PAL.glass, wx, y - 6, 1, 1); }
  px(o, royal ? G[1] : c[2], x + 6, y - 8, 1, 4);
  px(o, royal ? G[1] : PAL.wood[1], x, y - 10, 13, 1); px(o, royal ? G[0] : PAL.wood[0], x + 1, y - 10, 5, 1);
  if (royal) {
    px(o, G[1], x + 1, y - 5, 10, 1); px(o, G[0], x + 1, y - 9, 1, 5);
    for (const i of [4, 6, 8]) px(o, G[i === 6 ? 0 : 1], x + i, y - 13, 1, 2); px(o, G[1], x + 4, y - 11, 5, 1); px(o, '#e8343a', x + 6, y - 11, 1, 1);
  }
  wheel(o, x + 3, y - 2, 2, royal ? G[0] : '#e0a868'); wheel(o, x + 10, y - 2, 2, royal ? G[0] : '#e0a868');
}
function banner(o, x, y, c, d, h = 9) { px(o, c, x, y, 4, h); px(o, d, x + 3, y, 1, h); px(o, c, x, y + h, 1, 1); px(o, d, x + 3, y + h, 1, 1); px(o, G[1], x, y, 4, 1); px(o, G[1], x + 1, y + 3, 2, 2); }
function shield(o, x, y, c, d) { px(o, c, x, y, 5, 4); px(o, d, x + 3, y, 2, 4); px(o, c, x + 1, y + 4, 3, 1); px(o, d, x + 2, y + 5, 1, 1); px(o, G[1], x + 2, y, 1, 5); px(o, G[1], x, y + 1, 5, 1); }
function post(o, x, y, draw) { px(o, PAL.wood[2], x, y - 17, 1, 17); px(o, PAL.wood[2], x, y - 17, 8, 1); px(o, PAL.wood[0], x + 2, y - 15, 7, 7); px(o, PAL.wood[2], x + 2, y - 9, 7, 1); draw(x + 3, y - 14); }
function flowers(o, x, y, w) { for (let i = 0; i < w; i++) { px(o, '#3c9234', x + i, y - 1, 1, 1); if (i % 2 === 0) px(o, ['#e8443a', '#ffd84a', '#f28ab0', '#ffffff'][(i >> 1) % 4], x + i, y - 2, 1, 1); } }

// ---------- Die vier Hofwerkstätten ----------
export const HOFWERK = new Set(['wagnerei', 'ausstatter', 'waffenkammer', 'hofkueche']);
export function hofwerk(o, kind) {
  if (kind === 'wagnerei') {
    // Haus mit Rad auf dem Schild, davor eine fast fertige rote Kutsche
    S.house(o, X + 1, Y + 14, ROOF.wagen, { w: 14, chimney: false });
    post(o, X + 16, Y + 17, (x, y) => wheel(o, x + 2, y + 2, 2));
    coach(o, X, Y + 25, ['#f07a62', '#d0402e', '#96281c']);
    wheel(o, X + 17, Y + 22, 3); px(o, PAL.wood[0], X + 19, Y + 25, 5, 1); px(o, PAL.wood[1], X + 20, Y + 24, 4, 1); px(o, '#c8ccd6', X + 21, Y + 22, 3, 2); px(o, PAL.wood[2], X + 22, Y + 20, 1, 2);
  } else if (kind === 'ausstatter') {
    // vornehmes Haus mit Vorhängen, davor eine gedeckte Festtafel mit Leuchter und Stühlen
    S.house(o, X + 1, Y + 15, ROOF.purpur, { w: 15, wh: 8, rh: 8, chimney: false });
    px(o, G[1], X + 4, Y - 2, 9, 1); px(o, G[0], X + 7, Y - 4, 3, 2);
    banner(o, X + 18, Y + 4, '#bc3454', '#861e3a', 8); px(o, PAL.wood[2], X + 17, Y + 3, 6, 1); px(o, PAL.wood[2], X + 22, Y + 3, 1, 14);
    for (const cx of [X + 1, X + 20]) { px(o, G[2], cx, Y + 16, 3, 1); px(o, '#bc3454', cx, Y + 17, 3, 4); px(o, G[1], cx, Y + 21, 3, 1); px(o, G[2], cx, Y + 22, 1, 3); px(o, G[2], cx + 2, Y + 22, 1, 3); }
    px(o, '#ffffff', X + 5, Y + 19, 14, 3); px(o, '#dcd8e0', X + 5, Y + 22, 14, 2); for (let i = 0; i < 5; i++) px(o, '#bc3454', X + 6 + i * 3, Y + 22, 1, 1);
    px(o, G[1], X + 12, Y + 16, 1, 3); px(o, G[1], X + 10, Y + 16, 5, 1); for (const cx of [10, 12, 14]) px(o, '#ff9a30', X + cx, Y + 14 + (cx === 12 ? 0 : 1), 1, 1);
    for (const cx of [6, 16]) { px(o, '#3e74e0', X + cx, Y + 19, 2, 1); px(o, G[0], X + cx, Y + 18, 1, 1); }
    px(o, PAL.wood[2], X + 6, Y + 24, 1, 2); px(o, PAL.wood[2], X + 17, Y + 24, 1, 2);
  } else if (kind === 'waffenkammer') {
    // festes Haus mit Zinnen, Wappenschild, Waffenständer und einer Rüstung auf der Puppe
    S.house(o, X + 1, Y + 16, ROOF.stahl, { w: 14, wh: 8, rh: 7, chimney: false });
    S.bricks(o, X + 16, Y - 1, 7, 18, ST[0], ST[1], ST[2]); for (const i of [0, 3, 6]) px(o, ST[0], X + 16 + i, Y - 3, 1, 2); px(o, ST[1], X + 17, Y - 1, 5, 1);
    shield(o, X + 17, Y + 3, '#d8463a', '#96281c');
    px(o, '#2a1e14', X + 19, Y + 11, 1, 3);
    // Ständer mit Schwertern und Hellebarde
    px(o, PAL.wood[1], X + 1, Y + 23, 10, 1); px(o, PAL.wood[2], X + 1, Y + 19, 10, 1);
    for (const [i, c] of [[2, '#e8ecf4'], [5, '#e8ecf4'], [8, '#e8ecf4']]) { px(o, c, X + i, Y + 16, 1, 6); px(o, G[1], X + i - 1, Y + 21, 3, 1); px(o, '#6e4422', X + i, Y + 22, 1, 2); }
    S.knight(o, X + 16, Y + 26, '#3e64d0');
  } else if (kind === 'hofkueche') {
    // Küchenhaus mit großem Kamin, Kupfertopf über dem Feuer, Tisch mit Braten und Torte, Koch mit weißer Mütze
    S.bricks(o, X + 17, Y - 5, 5, 17, ST[0], ST[1], ST[2]); px(o, '#3a3a3a', X + 17, Y - 5, 5, 1);
    for (const [dx, dy, w] of [[0, 0, 3], [1, -3, 4], [-1, -6, 4]]) { px(o, '#c8c4cc', X + 18 + dx, Y - 7 + dy, w, 2); px(o, '#ffffff', X + 18 + dx, Y - 7 + dy, w - 1, 1); }
    S.house(o, X, Y + 15, ROOF.kueche, { w: 15, wh: 8, rh: 8, chimney: false });
    px(o, '#4a2410', X + 16, Y + 11, 7, 5); px(o, '#f08a20', X + 17, Y + 13, 5, 3); px(o, '#ffd84a', X + 18, Y + 14, 3, 2);
    px(o, '#c8702c', X + 17, Y + 8, 5, 4); px(o, '#f0a860', X + 17, Y + 8, 2, 3); px(o, '#8e4416', X + 16, Y + 8, 7, 1);
    px(o, '#ffffff', X, Y + 20, 14, 2); px(o, '#dcd8e0', X, Y + 22, 14, 1); px(o, PAL.wood[2], X + 1, Y + 23, 1, 3); px(o, PAL.wood[2], X + 12, Y + 23, 1, 3);
    px(o, '#c87a2c', X + 1, Y + 17, 5, 3); px(o, '#f0b060', X + 1, Y + 17, 4, 1); px(o, '#ffffff', X + 6, Y + 17, 1, 1); px(o, '#e8443a', X + 2, Y + 16, 1, 1);
    px(o, '#f79ac0', X + 8, Y + 18, 5, 2); px(o, '#ffffff', X + 8, Y + 17, 5, 1); px(o, '#d8262e', X + 10, Y + 16, 1, 1);
    // Koch
    S.villager(o, X + 18, Y + 26, '#ffffff', '#6a3e1e'); px(o, '#ffffff', X + 16, Y + 14, 5, 2); px(o, '#ffffff', X + 17, Y + 16, 3, 1); px(o, '#d8463a', X + 17, Y + 20, 3, 1);
    S.sacks(o, X + 21, Y + 26);
  }
}
export const HOFWERK_WINDOWS = {
  wagnerei: [[3, 9, 3, 2]], ausstatter: [[3, 10, 3, 2], [10, 14, 5, 2]], waffenkammer: [[3, 11, 3, 2]], hofkueche: [[2, 10, 3, 2], [17, 13, 5, 3]],
};

// ---------- Die drei Meisterwerke ----------
function dial(o, cx, cy, r) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r + 0.3) px(o, d > r - 0.7 ? G[1] : '#fffaf0', cx + x, cy + y, 1, 1); }
  px(o, '#20180f', cx, cy - r + 2, 1, r - 1); px(o, '#20180f', cx, cy, r - 1, 1); px(o, '#d8463a', cx, cy, 1, 1);
}
export const MEISTERWERK = {
  turmuhr(o) {
    // hoher Turm mit großem Zifferblatt, Glockenstube und blauem Spitzdach
    const x = X + 5, w = 13, R = PAL.roofs.blue;
    S.bricks(o, x - 2, Y + 12, w + 4, 12, ST[0], ST[1], ST[2]); px(o, ST[1], x - 3, Y + 12, w + 6, 1); px(o, ST[2], x - 3, Y + 23, w + 6, 2); px(o, ST[0], x - 3, Y + 23, w + 6, 1);
    S.bricks(o, x, Y - 6, w, 18, ST[0], ST[1], ST[2]);
    px(o, G[1], x - 1, Y - 7, w + 2, 1); px(o, G[2], x - 1, Y + 11, w + 2, 1);
    dial(o, x + 6, Y + 2, 5);
    // Glockenstube
    S.bricks(o, x + 1, Y - 14, w - 2, 7, ST[0], ST[1], ST[2]); px(o, '#2a1e14', x + 3, Y - 13, 7, 5); px(o, G[1], x + 5, Y - 12, 3, 3); px(o, G[0], x + 5, Y - 12, 1, 2); px(o, G[2], x + 4, Y - 9, 5, 1);
    S.cone(o, x + 6, Y - 14, 7, 9, R); px(o, G[1], x + 6, Y - 26, 1, 4); px(o, G[0], x + 5, Y - 25, 3, 1);
    // Tor
    px(o, '#5a3418', x + 4, Y + 16, 5, 8); px(o, '#8a5428', x + 5, Y + 17, 3, 7); px(o, G[1], x + 7, Y + 20, 1, 1);
    for (const wx of [x, x + 10]) { px(o, '#3a2a1a', wx, Y + 15, 3, 4); px(o, PAL.glass, wx + 1, Y + 16, 1, 2); }
    S.villager(o, X + 1, Y + 26, '#4f9a3a', '#e0b050'); S.villager(o, X + 21, Y + 26, '#8a50c8', '#2a1a10'); flowers(o, X + 5, Y + 27, 4); flowers(o, X + 14, Y + 27, 4);
  },
  hofkutsche(o) {
    // offene Remise mit Säulen, davor die goldene Kutsche und zwei Schimmel
    const R = PAL.roofs.blue;
    S.bricks(o, X, Y + 1, 24, 13, ST[1], ST[2], ST[2]); px(o, '#4a3424', X + 3, Y + 3, 18, 11); px(o, '#5e4430', X + 3, Y + 3, 18, 2);
    for (const cx of [X, X + 10, X + 21]) { px(o, ST[0], cx, Y + 1, 3, 13); px(o, ST[2], cx + 2, Y + 1, 1, 13); px(o, G[1], cx, Y + 2, 3, 1); }
    for (let i = 0; i < 9; i++) { const s = Math.max(0, 4 - i); px(o, R[1], X - 2 + s, Y - 8 + i, 28 - s * 2, 1); px(o, R[0], X - 2 + s, Y - 8 + i, 10 - (s >> 1), 1); px(o, R[2], X + 20 - s, Y - 8 + i, 6, 1); }
    px(o, R[3], X - 2, Y + 1, 28, 1); px(o, G[1], X + 2, Y - 9, 20, 1); px(o, G[2], X - 2, Y, 28, 1);
    for (const i of [9, 11, 13]) px(o, G[i === 11 ? 0 : 1], X + i, Y - 13, 1, 3); px(o, G[1], X + 9, Y - 10, 5, 1);
    S.flag(o, X, Y - 15, '#ffd84a'); S.flag(o, X + 22, Y - 15, '#e8443a');
    S.horse(o, X + 17, Y + 22, '#8a5230', '#5e3418', '#2a180e'); S.horse(o, X + 18, Y + 26, '#b87444', '#824a26', '#f0d8a0');
    for (const [hx, hy] of [[X + 17, Y + 22], [X + 18, Y + 26]]) { px(o, G[1], hx - 1, hy - 7, 1, 4); px(o, '#e8343a', hx + 6, hy - 15, 1, 2); px(o, G[0], hx + 6, hy - 9, 1, 1); }
    coach(o, X - 3, Y + 26, ['#8ab6f6', '#4a72d0', '#2e4e9c'], true);
  },
  thron(o) {
    // Marmorhalle mit goldener Kuppel. Im offenen Tor steht der Thron, davor ein roter Teppich mit Stufen.
    S.bricks(o, X - 1, Y + 3, 26, 17, ST[0], ST[1], ST[2]);
    for (let i = 0; i < 9; i++) { const h = Math.round(Math.sqrt(1 - ((8 - i) / 9) ** 2) * 9); px(o, G[1], X + 12 - h, Y - 8 + i, h * 2, 1); px(o, G[0], X + 12 - h, Y - 8 + i, Math.max(1, Math.round(h * 0.8)), 1); px(o, G[2], X + 12 + h - Math.max(1, h >> 2), Y - 8 + i, Math.max(1, h >> 2), 1); }
    px(o, G[1], X + 11, Y - 12, 2, 4); for (const i of [9, 11, 12, 14]) px(o, G[0], X + i, Y - 14, 1, 2); px(o, G[1], X + 9, Y - 12, 6, 1); px(o, '#e8343a', X + 11, Y - 12, 2, 1);
    px(o, ST[1], X - 2, Y + 1, 28, 2); px(o, G[1], X - 2, Y + 3, 28, 1);
    // Türmchen links und rechts
    for (const tx of [X - 2, X + 21]) { S.bricks(o, tx, Y - 5, 5, 25, ST[0], ST[1], ST[2]); S.cone(o, tx + 2, Y - 5, 3, 7, PAL.roofs.purple); px(o, G[1], tx + 2, Y - 14, 1, 2); px(o, G[1], tx, Y - 5, 5, 1); px(o, '#3a2a1a', tx + 1, Y - 2, 3, 4); px(o, PAL.glass, tx + 2, Y - 1, 1, 2); }
    // Tor mit Thron
    px(o, '#3a1a2a', X + 6, Y + 6, 12, 14); px(o, '#5a2a44', X + 7, Y + 5, 10, 1); px(o, '#5a2a44', X + 6, Y + 6, 12, 3);
    px(o, G[1], X + 9, Y + 8, 6, 9); px(o, '#d8263e', X + 10, Y + 9, 4, 6); px(o, '#ff7a80', X + 10, Y + 9, 1, 4); px(o, G[0], X + 9, Y + 6, 1, 2); px(o, G[0], X + 14, Y + 6, 1, 2); px(o, G[0], X + 11, Y + 6, 2, 2);
    px(o, '#a81a30', X + 10, Y + 14, 4, 2); px(o, G[2], X + 8, Y + 13, 1, 5); px(o, G[2], X + 15, Y + 13, 1, 5); px(o, G[1], X + 9, Y + 16, 6, 2);
    for (const cx of [X + 4, X + 18]) { px(o, '#ffffff', cx, Y + 5, 2, 15); px(o, ST[2], cx + 1, Y + 6, 1, 14); px(o, G[1], cx - 1, Y + 4, 4, 1); }
    // Stufen und Teppich
    px(o, ST[1], X + 2, Y + 20, 20, 2); px(o, ST[0], X + 2, Y + 20, 20, 1); px(o, ST[1], X, Y + 22, 24, 2); px(o, ST[0], X, Y + 22, 24, 1); px(o, ST[2], X, Y + 24, 24, 1);
    px(o, '#d8263e', X + 9, Y + 18, 6, 8); px(o, G[1], X + 9, Y + 18, 1, 8); px(o, G[1], X + 14, Y + 18, 1, 8); px(o, '#a81a30', X + 10, Y + 21, 4, 1); px(o, '#a81a30', X + 10, Y + 24, 4, 1);
    // Feuerschalen und Büsche neben den Stufen
    for (const bx of [X + 4, X + 19]) { px(o, G[2], bx, Y + 21, 1, 4); px(o, G[1], bx - 1, Y + 19, 3, 2); px(o, '#f08a20', bx - 1, Y + 17, 3, 2); px(o, '#ffe27a', bx, Y + 16, 1, 3); px(o, G[2], bx - 1, Y + 25, 3, 1); }
    S.bush(o, X, Y + 26, PAL.leaf, 2); S.bush(o, X + 23, Y + 26, PAL.leaf, 2);
  },
};
export const MEISTER_WINDOWS = {
  turmuhr: [[7, -2, 9, 9], [6, 16, 1, 2], [16, 16, 1, 2]], hofkutsche: [[3, 5, 7, 4], [13, 5, 8, 4]], thron: [[7, 7, 10, 10], [0, -1, 1, 2], [23, -1, 1, 2]],
};

// ---------- Kutsche der Träger (im Tal unterwegs, 26 × 18, Blick nach rechts, Fußpunkt bei (13, 17)) ----------
// draw = zeichnet Kutscher (cl Kleidung, sk Haut, hair Haare), fill = Farbe der Ladung oder null
export function drawWagon(o, step, [cl, clD], sk, hair, fill) {
  const y = 16;
  // Pferd: Beine laufen im Wechsel
  for (const [i, lx] of [16, 18, 21, 23].entries()) { const f = (i + step) % 2; px(o, '#6e4422', lx + (f ? 0 : 1), y - 3, 1, f ? 3 : 2); }
  px(o, '#a87444', 15, y - 7, 9, 4); px(o, '#c89464', 16, y - 7, 6, 1); px(o, '#7a4e28', 15, y - 4, 9, 1);
  px(o, '#a87444', 21, y - 10, 3, 4); px(o, '#a87444', 23, y - 11 + step, 3, 3); px(o, '#2a1a10', 24, y - 10 + step, 1, 1); px(o, '#3a2414', 20, y - 10, 2, 4); px(o, '#3a2414', 14, y - 6, 1, 3);
  px(o, '#d8463a', 18, y - 7, 1, 4); px(o, '#6e4422', 12, y - 4, 4, 1);
  // Wagen mit Ladung
  if (fill) { px(o, fill, 1, y - 10, 8, 3); px(o, fill, 2, y - 11, 5, 1); px(o, 'rgba(255,255,255,0.4)', 2, y - 10, 3, 1); px(o, 'rgba(0,0,0,0.15)', 7, y - 9, 2, 2); }
  px(o, '#c08548', 0, y - 7, 13, 4); px(o, '#ecc488', 0, y - 7, 13, 1); px(o, '#8a5a32', 0, y - 4, 13, 1); px(o, '#d8463a', 1, y - 5, 11, 1);
  // Kutscher vorn auf dem Bock
  px(o, cl, 10, y - 11, 3, 4); px(o, clD, 12, y - 11, 1, 4); px(o, sk, 10, y - 14, 3, 3); px(o, hair, 10, y - 15, 3, 1); px(o, hair, 9, y - 14, 1, 2); px(o, sk, 13, y - 9, 1, 1); px(o, '#5a3a1a', 14, y - 9, 4, 1);
  wheel(o, 3, y - 2, 2); wheel(o, 10, y - 2, 2);
}
