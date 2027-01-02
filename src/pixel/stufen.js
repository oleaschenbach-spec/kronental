// Ausbaustufen im Fürstenhof: Jedes Gebäude wächst sichtbar mit (Stufe 1 bis 5). Dazu die Kathedrale.
//   Stufe 2: Steinsockel, Pflaster und Blumen · Stufe 3: ein Stockwerk mehr · Stufe 4: ein Türmchen · Stufe 5: Goldschmuck und Fahne
// Alle Häuser bekommen das von selbst (setHouseLevel in sprites.js), Gebäude ohne Haus werden hier eigens gezeichnet.
import { px, hash, sprite, cv } from './core.js';
import * as S from './sprites.js';
import * as WK from './werk.js';
import { MEISTERWERK } from './hofwerk.js';

const { PAL } = S, X = S.CELL_OX, Y = S.CELL_OY, ST = PAL.stone, GOLD = ['#ffe680', '#f4c22a', '#c08a10'];
// Diese Gebäude behalten auf allen Stufen dieselbe Bauart (Bildversion 1, die mit dem Haus)
const PLAIN = new Set(['giesserei', 'muenze']);

// Steinturm mit Spitzdach. y = Boden, h = Höhe der Mauer
function tower(o, x, y, w, h, roof, l = 0) {
  S.bricks(o, x, y - h, w, h, ST[0], ST[1], ST[2]);
  const m = x + (w >> 1);
  px(o, '#2a1e14', m, y - h + 2, 1, 3);
  S.cone(o, m, y - h, (w >> 1) + 1, 6, roof);
  if (l >= 5) { S.flag(o, m, y - h - 12, '#ffd84a'); px(o, GOLD[0], x, y - h, w, 1); }
}
function lantern(o, x, y) { px(o, PAL.wood[2], x, y - 7, 1, 7); px(o, '#3a3a44', x - 1, y - 9, 3, 3); px(o, '#ffd84a', x, y - 8, 1, 1); }
function flowers(o, x, y, w) { for (let i = 0; i < w; i++) { px(o, '#3c9234', x + i, y - 1, 1, 1); if (i % 2 === 0) px(o, ['#e8443a', '#ffd84a', '#f28ab0', '#ffffff'][(i >> 1) % 4], x + i, y - 2, 1, 1); } }

// Gebäude ohne Haus: draw(o, Stufe)
const OWN = {
  muehle(o, l) {
    // Die Mühle steht auf einem immer höheren Steinsockel
    const up = [0, 0, 2, 6, 8, 8][l];
    if (l >= 4) S.house(o, X + 13, Y + 23, PAL.roofs.brown, { w: 10, wh: 6, rh: 5, chimney: false, door: 5 });
    S.windmill(o, X + 11, Y + 22 - up);
    if (up) { S.bricks(o, X + 5, Y + 22 - up, 13, up + 1, ST[0], ST[1], ST[2]); if (up > 4) { px(o, '#5a3418', X + 9, Y + 18, 4, 5); px(o, '#8a5428', X + 10, Y + 19, 2, 4); } }
    if (l >= 5) { S.flag(o, X + 11, Y - 12, '#e8443a'); px(o, GOLD[1], X + 5, Y + 22 - up, 13, 1); px(o, GOLD[0], X + 10, Y + 6 - up, 3, 3); }
    S.sacks(o, X + 18, Y + 25); if (l >= 2) S.sacks(o, X + 1, Y + 25);
  },
  lager(o, l) {
    if (l < 3) {
      // Holzscheune mit blauem Dach, offenem Tor und einem Seilzug unter dem Giebel
      const R = PAL.roofs.blue, top = Y - 1;
      px(o, '#6a4020', X + 2, Y + 9, 20, 13);
      for (let i = 0; i < 7; i++) { px(o, '#b07a44', X + 2 + i * 3, Y + 9, 2, 13); px(o, '#c8935a', X + 2 + i * 3, Y + 9, 1, 13); }
      for (let i = 0; i < 11; i++) { const w = Math.min(13, 3 + i); px(o, R[1], X + 12 - w, top + i, w * 2, 1); px(o, R[0], X + 12 - w, top + i, w, 1); if (i % 3 === 2) px(o, R[2] || R[3], X + 12 - w, top + i, w * 2, 1); }
      px(o, R[3], X - 1, top + 11, 26, 1);
      // Giebelluke mit Balken und Seil
      px(o, '#3a2414', X + 10, Y + 3, 4, 4); px(o, '#e0b070', X + 9, Y + 2, 6, 1); px(o, '#e0b070', X + 12, Y + 5, 1, 5);
      // Tor: innen dunkel, darin Säcke und Kisten bis oben
      px(o, '#3a2414', X + 6, Y + 12, 12, 10); px(o, '#8a5428', X + 5, Y + 11, 14, 1); px(o, '#8a5428', X + 5, Y + 11, 1, 11); px(o, '#8a5428', X + 18, Y + 11, 1, 11);
      px(o, '#c8935a', X + 7, Y + 17, 4, 4); px(o, '#8a5428', X + 7, Y + 19, 4, 1); px(o, '#e8d8a8', X + 12, Y + 18, 4, 3); px(o, '#c0a870', X + 12, Y + 20, 4, 1);
      if (l === 2) { px(o, '#c8935a', X + 8, Y + 13, 4, 3); px(o, '#8a5428', X + 8, Y + 15, 4, 1); px(o, '#e8d8a8', X + 13, Y + 14, 3, 3); S.flag(o, X + 12, Y - 8, '#3e64d0'); }
      S.sacks(o, X + 1, Y + 25); S.barrel(o, X + 19, Y + 25);
      if (l === 2) S.crates(o, X + 12, Y + 26);
      return;
    }
    // ab Stufe 3 ein richtiges Lagerhaus mit großem Tor
    if (l >= 4) { tower(o, X, Y + 18, 5, 20, PAL.roofs.blue, l); tower(o, X + 19, Y + 18, 5, 20, PAL.roofs.blue, l); }
    S.bricks(o, X + 2, Y + 7, 20, 14, ST[0], ST[1], ST[2]);
    const R = PAL.roofs.blue;
    for (let i = 0; i < 9; i++) { const s = Math.max(0, 4 - i); px(o, R[1], X + 1 + s, Y - 2 + i, 22 - s * 2, 1); px(o, R[0], X + 1 + s, Y - 2 + i, 8 - (s >> 1), 1); }
    px(o, R[3], X + 1, Y + 7, 22, 1);
    if (l >= 5) px(o, GOLD[1], X + 5, Y - 2, 14, 1);
    px(o, '#5a3418', X + 7, Y + 11, 10, 10); px(o, '#8a5428', X + 8, Y + 12, 8, 9); px(o, '#5a3418', X + 12, Y + 12, 1, 9); px(o, PAL.wood[0], X + 8, Y + 16, 8, 1);
    S.crates(o, X + 1, Y + 25); S.barrel(o, X + 13, Y + 25); S.sacks(o, X + 18, Y + 25);
  },
  markt(o, l) {
    if (l >= 3) {
      // Markthalle im Hintergrund
      if (l >= 4) tower(o, X + 9, Y + 6, 6, 13, PAL.roofs.red, l);
      const R = PAL.roofs.red;
      S.bricks(o, X, Y + 4, 24, 8, ST[0], ST[1], ST[2]);
      for (let i = 0; i < 5; i++) px(o, '#3a2a1a', X + 2 + i * 5, Y + 6, 2, 6);
      for (let i = 0; i < 6; i++) { const s = Math.max(0, 3 - i); px(o, R[1], X - 1 + s, Y - 2 + i, 26 - s * 2, 1); px(o, R[0], X - 1 + s, Y - 2 + i, 8, 1); }
      px(o, R[3], X - 1, Y + 4, 26, 1);
      if (l >= 5) px(o, GOLD[1], X + 2, Y - 2, 20, 1);
    }
    S.stall(o, X, Y + 17, '#d8463a'); S.stall(o, X + 13, Y + 18, l >= 2 ? '#e0a020' : '#3e64d0');
    if (l >= 2) S.stall(o, X + 6, Y + 26, '#3e64d0'); else S.villager(o, X + 6, Y + 24, '#8a50c8', '#2a1a10');
    if (l >= 2) S.villager(o, X, Y + 25, '#4f9a3a', '#e0b050');
    S.villager(o, X + 19, Y + 26, '#8a50c8', '#2a1a10');
  },
  badhaus(o, l) {
    const up = l >= 3 ? 5 : 0, R = PAL.roofs.blue;
    if (l >= 4) { tower(o, X, Y + 15, 5, 17, R, l); tower(o, X + 19, Y + 15, 5, 17, R, l); }
    S.bricks(o, X + 2, Y + 6 - up, 20, 9 + up, ST[0], ST[1], ST[2]);
    if (up) for (const wx of [X + 4, X + 8, X + 14, X + 18]) { px(o, '#3a5a8a', wx, Y + 3, 2, 3); px(o, PAL.glass, wx, Y + 3, 1, 2); }
    if (l < 2) for (let i = 0; i < 5; i++) px(o, ST[0], X + 2 + i, Y + 5 - i, 20 - i * 2, 1);
    else for (let i = 0; i < 7; i++) { const h = Math.round(Math.sqrt(1 - ((6 - i) / 7) ** 2) * 9); px(o, R[1], X + 12 - h, Y - 1 - up + i, h * 2, 1); px(o, R[0], X + 12 - h, Y - 1 - up + i, Math.max(1, h), 1); }
    px(o, l >= 5 ? GOLD[0] : '#ffd84a', X + 11, Y - 3 - up + (l < 2 ? 2 : 0), 2, 2);
    if (l >= 5) { px(o, GOLD[1], X + 2, Y + 6 - up, 20, 1); S.flag(o, X + 11, Y - 10 - up, '#ffd84a'); }
    px(o, '#5a3418', X + 10, Y + 9, 4, 6); px(o, '#8a5428', X + 11, Y + 10, 2, 5);
    for (const cx of [X + 2, X + 6, X + 15, X + 19]) { px(o, '#ffffff', cx, Y + 6, 2, 10); px(o, ST[1], cx + 1, Y + 6, 1, 10); }
    S.steam(o, X + 5, Y + 17); S.steam(o, X + 17, Y + 18);
  },
  rathaus(o, l) {
    if (l >= 4) { tower(o, X, Y + 21, 5, 22, PAL.roofs.blue, l); tower(o, X + 19, Y + 21, 5, 22, PAL.roofs.blue, l); }
    const up = l >= 3 ? 5 : 0;
    S.townhall(o, X + 12, Y + 23 - up);
    if (up) {
      S.bricks(o, X + 2, Y + 18, 21, 6, ST[0], ST[1], ST[2]);
      for (const wx of [X + 4, X + 17]) { px(o, '#3a2a1a', wx, Y + 19, 4, 4); px(o, PAL.glass, wx + 1, Y + 20, 2, 2); }
      px(o, '#5a3418', X + 10, Y + 16, 5, 8); px(o, '#8a5428', X + 11, Y + 17, 3, 7); px(o, GOLD[1], X + 12, Y + 20, 1, 1);
    }
    if (l >= 2) { lantern(o, X + 1, Y + 26); lantern(o, X + 22, Y + 26); }
    if (l >= 5) { px(o, GOLD[1], X + 2, Y + 8 - up, 20, 1); px(o, GOLD[1], X + 9, Y - 2 - up, 7, 1); }
  },
  koehlerei(o, l) {
    const meiler = (cx, yb, r, n) => {
      for (let i = 0; i < n; i++) {
        const half = Math.round(Math.sqrt(Math.max(0, 1 - ((n - 1 - i) / n) ** 2)) * r);
        for (let a = -half; a <= half; a++) { const h = hash(a * 3 + cx, i * 7) % 9; px(o, h === 0 ? '#f08a20' : a < -half * 0.2 ? (h < 4 ? '#6a5a4c' : '#58483c') : h < 4 ? '#463a30' : '#362c24', cx + a, yb - n + i); }
      }
      px(o, '#1a120c', cx - 1, yb - 4, 4, 4); px(o, '#f08a20', cx, yb - 3, 2, 3); px(o, '#ffd84a', cx, yb - 1, 2, 1);
    };
    if (l >= 4) { tower(o, X + 1, Y + 10, 5, 13, PAL.roofs.slate, l); }
    if (l >= 3) S.house(o, X + 1, Y + 10, PAL.roofs.slate, { w: 11, wh: 6, rh: 6 });
    if (l >= 2) meiler(X + 17, Y + 15, 6, 10);
    meiler(X + 8, Y + 21, 8, 12);
    WK.smoke(o, X + 7, Y + 5); WK.smoke(o, X + 16, Y + 2);
    S.logs(o, X + 14, Y + 25);
    for (const [cx, cy] of [[0, 0], [3, 0], [6, 0], [2, -2], [5, -2]]) { px(o, '#24242c', X + 1 + cx, Y + 25 + cy, 3, 2); px(o, '#62626e', X + 1 + cx, Y + 25 + cy, 1, 1); }
    if (l >= 5) lantern(o, X + 12, Y + 26);
  },
  bauhof(o, l) {
    // Der Rohbau wächst mit jeder Stufe
    const up = [0, 0, 0, 7, 7, 7][l];
    if (l >= 4) tower(o, X + 1, Y + 14, 5, 22, PAL.roofs.red, l);
    for (let i = 0; i < 8; i++) { px(o, PAL.wood[1], X + 1 + i, Y + 12 - i - up, 1, 2); px(o, PAL.wood[1], X + 15 - i, Y + 12 - i - up, 1, 2); }
    if (l >= 5) for (let i = 0; i < 7; i++) { px(o, PAL.roofs.red[i % 3 === 2 ? 2 : 1], X + 8 - i, Y + 5 + i - up, 1 + i * 2, 1); px(o, PAL.roofs.red[0], X + 8 - i, Y + 5 + i - up, 1 + i, 1); }
    px(o, PAL.wood[0], X + 1, Y + 13 - up, 15, 2);
    if (up) { S.bricks(o, X + 2, Y + 8, 13, 9, ST[0], ST[1], ST[2]); px(o, '#2a1e14', X + 4, Y + 10, 3, 3); px(o, '#2a1e14', X + 10, Y + 10, 3, 3); px(o, PAL.wood[0], X, Y + 14, 17, 1); }
    for (const bx of [X + 2, X + 8, X + 14]) { if (!up) px(o, PAL.wood[2], bx, Y + 8, 1, 10); px(o, PAL.wood[0], bx, Y + 14, 1, 4); }
    S.crane(o, X + 20, Y + 18);
    S.brickstack(o, X + 1, Y + 25); WK.planks(o, X + 14, Y + 25, l >= 2 ? 5 : 3);
    if (l >= 2) S.brickstack(o, X + 1, Y + 21);
    S.villager(o, X + 9, Y + 23, '#e0a020', '#6a3e1e');
  },
  kathedrale(o) {
    // Zwei hohe Türme, dazwischen das Schiff mit Rosenfenster und Goldkreuz
    const R = PAL.roofs.slate;
    S.bricks(o, X + 4, Y + 2, 16, 20, ST[0], ST[1], ST[2]);
    for (let i = 0; i < 8; i++) { px(o, R[1], X + 11 - i, Y - 5 + i, 2 + i * 2, 1); px(o, R[0], X + 11 - i, Y - 5 + i, 1 + i, 1); }
    px(o, GOLD[1], X + 11, Y - 10, 2, 6); px(o, GOLD[1], X + 9, Y - 8, 6, 2); px(o, GOLD[0], X + 11, Y - 10, 1, 6);
    for (const [x, c] of [[X - 1, '#e8443a'], [X + 18, '#3e64d0']]) {
      S.bricks(o, x, Y - 8, 7, 31, ST[0], ST[1], ST[2]);
      px(o, GOLD[1], x, Y - 8, 7, 1); px(o, ST[2], x, Y + 4, 7, 1);
      px(o, '#2a1e14', x + 2, Y - 5, 3, 5); px(o, GOLD[1], x + 2, Y - 3, 3, 2); // Glocke
      px(o, '#3a2a1a', x + 2, Y + 8, 3, 7); px(o, c, x + 3, Y + 9, 1, 6); px(o, '#ffd84a', x + 3, Y + 8, 1, 2);
      S.cone(o, x + 3, Y - 8, 4, 11, R);
      px(o, GOLD[0], x + 3, Y - 22, 1, 4); px(o, GOLD[1], x + 2, Y - 21, 3, 1);
    }
    // Rosenfenster
    for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) {
      const d = Math.hypot(xx, yy); if (d > 4.3) continue;
      px(o, d > 3.4 ? '#3a2a1a' : d < 1 ? '#ffd84a' : (Math.abs(xx) === Math.abs(yy)) ? '#3a2a1a' : xx * yy > 0 ? '#3e8af0' : xx * yy < 0 ? '#e8443a' : '#8a50c8', X + 11 + xx, Y + 8 + yy);
    }
    px(o, '#3a2a1a', X + 8, Y + 15, 8, 8); px(o, '#8a5428', X + 9, Y + 16, 6, 7); px(o, '#5a3418', X + 11, Y + 16, 1, 7); px(o, GOLD[1], X + 10, Y + 19, 1, 1); px(o, GOLD[1], X + 13, Y + 19, 1, 1);
    px(o, ST[1], X + 6, Y + 23, 12, 2); px(o, ST[0], X + 6, Y + 23, 12, 1);
    S.bush(o, X + 1, Y + 26, PAL.leaf, 2); S.bush(o, X + 21, Y + 26, PAL.leaf, 2);
  },
};
Object.assign(OWN, MEISTERWERK);
export const LEVEL_OWN = new Set(Object.keys(OWN));
// Einmalige Bauwerke ohne Stufen: immer auf hellem Pflaster
export const GREAT = new Set(['kathedrale', ...Object.keys(MEISTERWERK)]);

// Bild eines Gebäudes auf Stufe l (36 × 54 wie S.cellSprite), add = Anbau der Werkstatt
export function levelSprite(kind, l = 1, add = null) {
  kind = S.artKind(kind);
  const [c, g] = cv(S.CELL_W, S.CELL_H);
  // Boden: ab Stufe 2 Pflaster, ab Stufe 4 heller und größer
  if (GREAT.has(kind) || (l >= 2 && kind !== 'koehlerei')) {
    const a = l >= 4 || GREAT.has(kind) ? 0 : 2;
    S.patch(g, X + a - 1, Y + 14, X + 24 - a, Y + 26, 4, (x, y, e) => (e ? ST[2] : (x + (y >> 1) * 2) % 5 === 0 || y % 3 === 2 ? '#a8acb6' : hash(x, y) % 6 === 0 ? '#d8dae0' : '#c4c8d0'));
  } else if (kind === 'badhaus') {
    S.patch(g, X + 1, Y + 16, X + 22, Y + 24, 2, (x, y, e) => (e ? ST[1] : y === 2 && x % 4 < 2 ? PAL.water[2] : PAL.water[1]));
  } else if (kind === 'koehlerei') {
    S.patch(g, X, Y + 9, X + 23, Y + 25, 4, (x, y, e) => (e ? '#463828' : hash(x, y) % 7 === 0 ? '#6e5a46' : '#5a4a3a'));
  }
  if (kind === 'badhaus' && l >= 2) S.patch(g, X + 2, Y + 17, X + 21, Y + 25, 2, (x, y, e) => (e ? '#ffffff' : y === 3 && x % 4 < 2 ? PAL.water[2] : PAL.water[1]));
  S.setHouseLevel(l);
  try {
    if (OWN[kind]) g.drawImage(sprite(S.CELL_W, S.CELL_H, o => OWN[kind](o, l)), 0, 0);
    else g.drawImage(WK.WERK_KINDS.has(kind) ? WK.cellSprite(kind) : S.cellSprite(kind, PLAIN.has(kind) ? 1 : S.artVersion(kind)), 0, 0);
  } finally { S.setHouseLevel(0); }
  if (l >= 2 && !OWN[kind]) g.drawImage(sprite(S.CELL_W, S.CELL_H, o => { flowers(o, X - 1, Y + 27, l >= 4 ? 9 : 7); if (l >= 3) lantern(o, X + 23, Y + 27); if (l >= 5) flowers(o, X + 12, Y + 27, 7); }), 0, 0);
  if (add) g.drawImage(WK.addonSprite(add), 0, 0);
  return c;
}
