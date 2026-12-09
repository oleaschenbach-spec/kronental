// Weitere Bildversionen der Objekte auf den Karten (eigene Pixel-Art).
//   Version 1: wie bisher (sprites.js, cellSprite)
//   Version 2: andere Bauweise oder andere Szene
//   Version 3: lebendige Szene mit Leuten und Tieren
// Jeder Eintrag: obj(o, X, Y) zeichnet die Objekte (bekommen den dunklen Umriss),
// ground(g, X, Y) optional den Boden ohne Umriss. Die Zelle liegt bei (X, Y), 24 × 24,
// nach oben ist Platz für hohe Gebäude. Gleiche Maße wie in cellSprite.
import { px } from './core.js';
import {
  PAL, cone, flag, treeRound, pine, bush, rock, sheep, villager, chicken, knight, figure, house,
  windmill, stall, tent, chapel, smallChapel, palisade, fenceH, logs, brickstack, nugget, sacks, woolbale,
  barrel, crates, anvil, kiln, horse, rider,
  patch, bricks, hedge, cauldron, flask, flames, donkey, basket, mushroom, crozier, ship, pierH, coin, chest,
  steam, dummy, banner, well,
} from './sprites.js';

// ---------- Farben ----------
const SKIN = '#f2c49c';
const THATCH = ['#ecc870', '#d0a040', '#a07424', '#5a3e10'];
const BRICK = ['#e07a56', '#c8603e', '#8e3a22', '#a84a30'];
const RES_COL = { holz: '#4f9a3a', lehm: '#c84a32', wolle: '#8a50c8', getreide: '#e4b22c', erz: '#555c6e', gold: '#f4c22a' };
// Ritter: Farbe, dunkle Farbe, Pferd
const KNIGHTS = {
  till: ['#9a7a4a', '#6e5430', ['#9a6838', '#6e4422', '#3a2414']],
  hilde: ['#8a50c8', '#6a38a0', ['#e8e4dc', '#b8b4ac', '#8a8680']],
  bertold: ['#2f8a5a', '#1e6a40', ['#9a6838', '#6e4422', '#3a2414']],
  walburga: ['#e08a20', '#b06810', ['#c8a070', '#9a7648', '#5a3e22']],
  gunter: ['#d8463a', '#a83028', ['#5a3e2a', '#3e2a1a', '#20140c']],
  rosamund: ['#e070a0', '#b04e7a', ['#e8e4dc', '#b8b4ac', '#e070a0']],
  eckhard: ['#3e64d0', '#2a46a0', ['#e8e4dc', '#b8b4ac', '#8a8680']],
  brandolf: ['#a83028', '#7a1c18', ['#3a3a44', '#24242c', '#16161c']],
};

// ---------- Bausteine ----------
// Satteldach wie bei house(): wallTop = Oberkante der Wand, gibt die Dachspitze zurück
function roofAt(o, x, wallTop, w, rh, R) {
  const top = wallTop - rh;
  for (let i = 0; i < rh; i++) {
    const inset = i < 3 ? 3 - i : 0;
    const x0 = x - 1 + inset, x1 = x + w + 1 - inset, yy = top + i, dark = i % 3 === 2;
    px(o, dark ? R[2] : R[1], x0, yy, x1 - x0, 1);
    px(o, dark ? R[1] : R[0], x0, yy, Math.max(1, Math.round((x1 - x0) * 0.35)), 1);
    px(o, R[2], x1 - 2, yy, 2, 1);
  }
  px(o, R[0], x + 2, top, w - 4, 1);
  px(o, R[3], x - 1, wallTop - 1, w + 2, 1);
  return top;
}
function door(o, x, y, w = 4, h = 6) {
  px(o, '#5a3418', x, y - h, w, h); px(o, '#5a3418', x + 1, y - h - 1, w - 2, 1);
  px(o, '#8a5428', x + 1, y - h + 1, w - 2, h - 1); px(o, '#f0c040', x + w - 2, y - 3, 1, 1);
}
function win(o, x, y, w = 3, h = 3) {
  px(o, '#3a2a1a', x, y, w, h); px(o, PAL.glass, x + 1, y + 1, w - 2, h - 1); px(o, '#ffffff', x + 1, y + 1, 1, 1);
}
// Steinhaus mit Satteldach
function stoneHouse(o, x, y, R, opt = {}) {
  const w = opt.w || 13, wh = opt.wh || 8, rh = opt.rh || 7;
  bricks(o, x, y - wh, w, wh, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
  door(o, x + (opt.door ?? w - 6), y);
  if (w >= 11 && opt.window !== false) win(o, x + 2, y - 6);
  const top = roofAt(o, x, y - wh, w, rh, R);
  if (opt.chimney) {
    const cx = x + 2;
    px(o, PAL.stone[1], cx, top - 1, 3, 4); px(o, PAL.stone[2], cx + 2, top - 1, 1, 4); px(o, '#3a3a3a', cx, top - 1, 3, 1);
  }
  return top;
}
// Fachwerkhaus: Putz mit Balkenkreuzen, Obergeschoss
function timberHouse(o, x, y, R, opt = {}) {
  const w = opt.w || 14, wh = opt.wh || 11, rh = opt.rh || 8;
  const [wl, wd] = PAL.wall;
  px(o, wl, x, y - wh, w, wh); px(o, wd, x + w - 2, y - wh, 2, wh);
  px(o, PAL.beam, x, y - wh, 1, wh); px(o, PAL.beam, x + w - 1, y - wh, 1, wh);
  px(o, PAL.beam, x, y - 7, w, 1); px(o, PAL.beam, x, y - wh, w, 1);
  for (let bx = x + 4; bx < x + w - 3; bx += 4) {
    px(o, PAL.beam, bx, y - wh, 1, wh - 7);
    for (let t = 1; t < wh - 8; t++) { px(o, PAL.beam, bx - t, y - wh + t, 1, 1); px(o, PAL.beam, bx + t, y - wh + t, 1, 1); }
  }
  door(o, x + (opt.door ?? w - 6), y);
  if (w >= 11) win(o, x + 2, y - 5);
  const top = roofAt(o, x, y - wh, w, rh, R);
  if (opt.chimney !== false) {
    const cx = x + w - 4;
    px(o, PAL.stone[1], cx, top - 1, 3, 4); px(o, PAL.stone[2], cx + 2, top - 1, 1, 4); px(o, '#3a3a3a', cx, top - 1, 3, 1);
  }
  return top;
}
// Runder Steinturm mit Kegeldach
function tower(o, cx, y, h, R, hw = 3, rh = 7) {
  bricks(o, cx - hw, y - h, hw * 2 + 1, h, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
  px(o, '#2a1e14', cx - 1, y - h + 3, 2, 3); px(o, '#ffd76a', cx - 1, y - h + 4, 1, 1);
  cone(o, cx, y - h, hw + 1, rh, R);
  return y - h - rh;
}
// Offener Schuppen: Dach auf zwei Pfosten
function shed(o, x, y, w, R, h = 13) {
  px(o, PAL.wood[2], x, y - h, 2, h); px(o, PAL.wood[2], x + w - 2, y - h, 2, h);
  px(o, PAL.wood[1], x, y - h, 1, h);
  return roofAt(o, x, y - h, w, 6, R);
}
function waterwheel(o, cx, cy, r = 6) {
  for (let yy = -r - 1; yy <= r + 1; yy++) for (let xx = -r - 1; xx <= r + 1; xx++) {
    const d = Math.hypot(xx, yy);
    if (d <= r + 0.3 && d > r - 1.3) px(o, PAL.wood[1], cx + xx, cy + yy);
  }
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4 + 0.2;
    for (let k = 1; k < r; k++) px(o, PAL.wood[2], Math.round(cx + Math.cos(t) * k), Math.round(cy + Math.sin(t) * k));
    px(o, PAL.wood[0], Math.round(cx + Math.cos(t) * (r + 1)), Math.round(cy + Math.sin(t) * (r + 1)), 2, 1);
  }
  px(o, '#3a3a3a', cx - 1, cy - 1, 3, 3); px(o, '#9aa0ae', cx, cy, 1, 1);
  px(o, PAL.water[2], cx - 3, cy + r, 2, 1); px(o, '#ffffff', cx + 2, cy + r + 1, 2, 1);
}
function smoke(o, x, y, col = ['#c8ccd4', '#dfe2e8', '#f0f2f5']) {
  px(o, col[0], x, y, 3, 2); px(o, col[1], x + 1, y - 3, 3, 2); px(o, col[2], x, y - 6, 2, 2);
}
function sparks(o, x, y) {
  for (const [dx, dy] of [[0, 0], [3, -2], [-2, -3], [4, 1], [1, -5]]) px(o, dx % 2 ? '#fff6b0' : '#ffd84a', x + dx, y + dy, 1, 1);
}
// Arbeiter, der etwas trägt
function worker(o, x, y, shirt, hair, carry) {
  villager(o, x, y, shirt, hair);
  if (carry === 'log') { px(o, PAL.wood[1], x - 5, y - 12, 10, 2); px(o, PAL.wood[2], x - 5, y - 11, 10, 1); px(o, '#e8c890', x + 4, y - 12, 2, 2); }
  if (carry === 'sack') { px(o, '#e8d8b0', x - 2, y - 15, 5, 4); px(o, '#c8b48a', x + 2, y - 15, 1, 4); px(o, '#a8946a', x - 1, y - 16, 3, 1); }
  if (carry === 'bricks') for (let i = 0; i < 2; i++) { px(o, BRICK[1], x - 2, y - 13 - i * 2, 5, 2); px(o, BRICK[0], x - 2, y - 13 - i * 2, 5, 1); }
  if (carry === 'box') { px(o, PAL.wood[0], x - 3, y - 16, 6, 5); px(o, PAL.wood[1], x + 1, y - 16, 2, 5); px(o, PAL.wood[2], x - 3, y - 14, 6, 1); }
  if (carry === 'barrel') { px(o, PAL.wood[1], x - 2, y - 16, 5, 5); px(o, PAL.wood[0], x - 2, y - 16, 1, 5); px(o, '#5a5e6a', x - 2, y - 15, 5, 1); px(o, '#5a5e6a', x - 2, y - 13, 5, 1); }
  if (carry === 'bucket') { px(o, '#6a6e7a', x + 3, y - 5, 3, 3); px(o, PAL.water[1], x + 3, y - 5, 3, 1); px(o, '#3a3a3a', x + 3, y - 6, 3, 1); }
  if (carry === 'basket') { px(o, '#8a5a32', x + 3, y - 6, 4, 3); px(o, '#b07a44', x + 3, y - 6, 4, 1); px(o, '#e04a3a', x + 4, y - 7, 1, 1); px(o, '#6ac04a', x + 5, y - 7, 1, 1); }
}
// Tiere
function cow(o, x, y) {
  for (const lx of [-4, -2, 2, 4]) px(o, '#3a3a40', x + lx, y - 2, 1, 2);
  px(o, '#ffffff', x - 5, y - 7, 10, 5); px(o, '#dcdee8', x - 5, y - 3, 10, 1);
  px(o, '#2a2a30', x - 3, y - 7, 3, 2); px(o, '#2a2a30', x + 1, y - 5, 2, 2);
  px(o, '#ffffff', x + 4, y - 9, 4, 4); px(o, '#f0b0a0', x + 6, y - 6, 2, 1); px(o, '#2a2a30', x + 6, y - 8, 1, 1);
  px(o, '#e8d8b0', x + 4, y - 10, 1, 1); px(o, '#e8d8b0', x + 7, y - 10, 1, 1); px(o, '#2a2a30', x - 6, y - 7, 1, 3);
}
function pig(o, x, y) {
  px(o, '#c87a8a', x - 3, y - 1, 1, 1); px(o, '#c87a8a', x + 2, y - 1, 1, 1);
  px(o, '#f4a8b8', x - 4, y - 5, 8, 4); px(o, '#e08898', x - 4, y - 2, 8, 1);
  px(o, '#f4a8b8', x + 3, y - 6, 3, 3); px(o, '#e07888', x + 5, y - 4, 2, 2); px(o, '#2a1a10', x + 4, y - 5, 1, 1); px(o, '#e07888', x - 5, y - 5, 1, 1);
}
function dog(o, x, y) {
  px(o, '#6e4422', x - 3, y - 2, 1, 2); px(o, '#6e4422', x + 2, y - 2, 1, 2);
  px(o, '#a06a3a', x - 4, y - 5, 7, 3); px(o, '#a06a3a', x + 2, y - 7, 3, 3); px(o, '#2a1a10', x + 4, y - 6, 1, 1);
  px(o, '#6e4422', x + 2, y - 8, 1, 2); px(o, '#a06a3a', x - 5, y - 7, 1, 3);
}
function cat(o, x, y) {
  px(o, '#2a2a34', x - 2, y - 4, 5, 4); px(o, '#2a2a34', x - 1, y - 7, 4, 3);
  px(o, '#2a2a34', x - 1, y - 8, 1, 1); px(o, '#2a2a34', x + 2, y - 8, 1, 1);
  px(o, '#f4d03a', x, y - 6, 1, 1); px(o, '#f4d03a', x + 2, y - 6, 1, 1);
  px(o, '#2a2a34', x - 3, y - 6, 1, 4); px(o, '#2a2a34', x - 4, y - 7, 1, 1);
}
function duck(o, x, y) {
  px(o, '#ffffff', x - 2, y - 3, 5, 3); px(o, '#ffffff', x + 2, y - 5, 2, 2); px(o, '#f0a020', x + 4, y - 4, 2, 1);
  px(o, '#dcdee8', x - 2, y - 1, 5, 1); px(o, '#2a1a10', x + 3, y - 5, 1, 1);
}
function bird(o, x, y, col = '#ffffff', wing = '#c8ccd6') {
  px(o, col, x - 1, y, 3, 2); px(o, wing, x - 3, y - 1, 2, 1); px(o, wing, x + 2, y - 1, 2, 1); px(o, '#f0a020', x + 2, y + 1, 1, 1);
}
function raven(o, x, y) {
  px(o, '#2a2a34', x - 2, y - 3, 4, 3); px(o, '#2a2a34', x + 1, y - 5, 2, 2); px(o, '#c8a020', x + 3, y - 4, 1, 1);
  px(o, '#3a3a48', x - 3, y - 2, 1, 2); px(o, '#c8a020', x - 1, y, 1, 1); px(o, '#c8a020', x + 1, y, 1, 1);
}
// Dinge
function wheelbarrow(o, x, y, load) {
  px(o, '#3a2a1a', x + 8, y - 3, 3, 3); px(o, '#8a6a4a', x + 9, y - 2, 1, 1);
  px(o, PAL.wood[1], x + 1, y - 6, 9, 3); px(o, PAL.wood[0], x + 1, y - 6, 9, 1); px(o, PAL.wood[2], x + 2, y - 3, 7, 1);
  px(o, PAL.wood[2], x - 2, y - 6, 3, 1); px(o, PAL.wood[2], x + 2, y - 2, 1, 2);
  if (load === 'bricks') for (let i = 0; i < 3; i++) { px(o, BRICK[1], x + 2 + i * 3, y - 8, 3, 2); px(o, BRICK[0], x + 2 + i * 3, y - 8, 3, 1); }
  if (load === 'logs') { px(o, PAL.wood[1], x + 1, y - 9, 9, 3); px(o, '#e8c890', x + 9, y - 9, 2, 3); }
}
function sawbench(o, x, y) {
  for (const lx of [0, 9]) { px(o, PAL.wood[2], x + lx, y - 5, 1, 5); px(o, PAL.wood[2], x + lx + 2, y - 5, 1, 5); }
  px(o, PAL.wood[1], x - 1, y - 8, 14, 3); px(o, PAL.wood[2], x - 1, y - 6, 14, 1); px(o, '#e8c890', x + 12, y - 8, 2, 3);
}
function stump(o, x, y) {
  px(o, PAL.wood[1], x - 3, y - 4, 7, 4); px(o, '#e8c890', x - 3, y - 5, 7, 1); px(o, '#c89a60', x - 1, y - 5, 3, 1);
  px(o, PAL.wood[2], x + 1, y - 11, 1, 6); px(o, '#9aa0ae', x - 1, y - 11, 2, 2); px(o, '#c8ccd6', x - 1, y - 11, 1, 1);
}
function campfire(o, x, y) {
  px(o, PAL.wood[2], x - 4, y - 2, 9, 2); px(o, PAL.wood[1], x - 3, y - 3, 3, 1); px(o, PAL.wood[1], x + 1, y - 3, 3, 1);
  for (const sx of [-5, 5]) px(o, PAL.stone[1], x + sx, y - 2, 1, 2);
  flames(o, x, y - 2, 0.75);
}
// Großer Wappenschild
function shieldBig(o, x, y, col, col2 = '#ffd84a') {
  for (let i = 0; i < 11; i++) {
    const half = i < 6 ? 4 : 4 - Math.round((i - 5) * 0.8);
    px(o, '#c8ccd6', x - half, y - 11 + i, half * 2 + 1, 1);
    if (half > 1) { px(o, col, x - half + 1, y - 11 + i, half * 2 - 1, 1); px(o, col2, x, y - 11 + i, 1, 1); }
  }
  px(o, col2, x - 3, y - 7, 7, 1);
}
function tub(o, x, y, hair = '#6a3e1e') {
  px(o, PAL.wood[1], x - 5, y - 5, 11, 5); px(o, PAL.wood[0], x - 5, y - 5, 11, 1);
  px(o, '#5a5e6a', x - 5, y - 3, 11, 1); px(o, PAL.wood[2], x - 5, y - 1, 11, 1);
  px(o, PAL.water[1], x - 4, y - 6, 9, 1); px(o, PAL.water[2], x - 3, y - 6, 2, 1);
  px(o, SKIN, x - 1, y - 9, 3, 3); px(o, hair, x - 1, y - 10, 3, 1); px(o, SKIN, x - 3, y - 7, 1, 1); px(o, SKIN, x + 3, y - 7, 1, 1);
}
function column(o, x, y, h) {
  px(o, PAL.stone[0], x, y - h, 3, h); px(o, PAL.stone[2], x + 2, y - h, 1, h);
  px(o, PAL.stone[1], x - 1, y - h, 5, 1); px(o, PAL.stone[1], x - 1, y - 1, 5, 1);
}
function bookstack(o, x, y) {
  const C = ['#c8453a', '#3e64d0', '#4f9a3a', '#8a50c8'];
  for (let i = 0; i < 4; i++) { px(o, C[i], x + (i % 2), y - 2 - i * 2, 6, 2); px(o, '#f4ecd8', x + (i % 2) + 5, y - 2 - i * 2, 1, 2); }
}
function lectern(o, x, y) {
  px(o, PAL.wood[2], x + 2, y - 7, 2, 7); px(o, PAL.wood[1], x, y - 1, 6, 1);
  px(o, PAL.wood[1], x - 1, y - 10, 8, 3); px(o, '#f4ecd8', x - 1, y - 11, 4, 1); px(o, '#e8dcc0', x + 3, y - 11, 4, 1);
}
function scales(o, x, y) {
  px(o, '#c08a10', x, y - 8, 1, 8); px(o, '#c08a10', x - 4, y - 8, 9, 1);
  px(o, '#ffd84a', x - 5, y - 6, 3, 1); px(o, '#ffd84a', x + 3, y - 5, 3, 1); px(o, '#c08a10', x - 2, y - 1, 5, 1);
}
function skep(o, x, y) {
  for (let i = 0; i < 6; i++) { const half = [1, 2, 3, 3, 4, 4][i]; px(o, i % 2 ? THATCH[1] : THATCH[0], x - half, y - 6 + i, half * 2 + 1, 1); }
  px(o, '#3a2414', x, y - 2, 1, 1); px(o, '#ffd84a', x + 3, y - 8, 1, 1); px(o, '#ffd84a', x - 4, y - 7, 1, 1);
}
function gardenBed(o, x, y, w) {
  px(o, '#7a4a28', x, y - 3, w, 3); px(o, '#94603a', x, y - 3, w, 1);
  for (let i = 1; i < w - 1; i += 3) { px(o, '#58b23e', x + i, y - 5, 1, 2); px(o, '#8ad65a', x + i + 1, y - 5, 1, 1); }
}
function fountain(o, cx, y, top) {
  const S = PAL.stone;
  px(o, S[1], cx - 9, y - 5, 19, 5); px(o, S[0], cx - 9, y - 5, 19, 1); px(o, S[2], cx + 8, y - 5, 2, 5);
  px(o, PAL.water[0], cx - 8, y - 6, 17, 1); px(o, PAL.water[2], cx - 6, y - 6, 3, 1); px(o, PAL.water[2], cx + 3, y - 6, 2, 1);
  px(o, S[0], cx - 1, y - 13, 3, 7); px(o, S[2], cx + 1, y - 13, 1, 7); px(o, S[1], cx - 3, y - 14, 7, 2);
  px(o, PAL.water[1], cx - 4, y - 13, 1, 5); px(o, PAL.water[1], cx + 4, y - 13, 1, 5); px(o, PAL.water[2], cx - 3, y - 15, 1, 1); px(o, PAL.water[2], cx + 3, y - 15, 1, 1);
  if (top) top(o, cx, y - 14);
}
function crown(o, x, y) {
  const G = ['#a8700e', '#e0a020', '#f4c22a', '#ffe680'];
  px(o, G[2], x - 3, y - 3, 7, 3); px(o, G[0], x - 3, y - 1, 7, 1);
  for (const dx of [-3, 0, 3]) px(o, G[3], x + dx, y - 5, 1, 2);
  px(o, '#e8343a', x, y - 2, 1, 1); px(o, '#3e64d0', x - 2, y - 2, 1, 1); px(o, '#3e64d0', x + 2, y - 2, 1, 1);
}
function rowboat(o, x, y, cargo) {
  for (let i = 0; i < 3; i++) { const half = 6 - i; px(o, i === 0 ? PAL.wood[0] : PAL.wood[1], x - half, y - 3 + i, half * 2 + 1, 1); }
  px(o, PAL.wood[2], x - 5, y - 1, 11, 1);
  px(o, PAL.wood[2], x - 7, y - 6, 1, 1); px(o, PAL.wood[2], x - 6, y - 5, 1, 1); px(o, PAL.wood[2], x - 5, y - 4, 1, 1);
  if (cargo) cargo(o, x - 3, y - 3);
}
// Kogge: großer Rumpf mit Achterkastell, ein großes Rahsegel in der Farbe des Rohstoffs
function cog(o, x, y, sail) {
  for (let i = 0; i < 5; i++) { const half = 9 - i; px(o, i === 0 ? PAL.wood[0] : i === 4 ? PAL.wood[2] : PAL.wood[1], x - half, y - 5 + i, half * 2 + 1, 1); }
  px(o, PAL.wood[2], x - 8, y - 3, 17, 1);
  for (const dx of [-5, -1, 3]) px(o, '#ffd84a', x + dx, y - 4, 1, 1);
  px(o, PAL.wood[1], x + 4, y - 9, 6, 4); px(o, PAL.wood[0], x + 4, y - 9, 6, 1); px(o, PAL.wood[2], x + 5, y - 7, 1, 1); px(o, PAL.wood[2], x + 8, y - 7, 1, 1);
  px(o, PAL.wood[2], x - 1, y - 24, 1, 19);
  px(o, '#f6f0e0', x - 7, y - 21, 13, 11); px(o, '#d8d0bc', x + 4, y - 21, 2, 11); px(o, '#ffffff', x - 7, y - 21, 4, 1);
  for (let sx = x - 6; sx < x + 6; sx += 4) px(o, sail, sx, y - 21, 2, 11);
  px(o, PAL.wood[1], x - 8, y - 22, 15, 1); px(o, PAL.wood[1], x - 8, y - 10, 15, 1);
  px(o, PAL.wood[1], x - 3, y - 26, 5, 2); px(o, sail, x, y - 29, 3, 2);
}
function lighthouse(o, cx, y) {
  for (let i = 0; i < 20; i++) {
    const half = 3 + Math.round(i / 9), yy = y - 20 + i;
    px(o, Math.floor(i / 4) % 2 ? '#d8463a' : '#f6f2e8', cx - half, yy, half * 2 + 1, 1);
    px(o, Math.floor(i / 4) % 2 ? '#a83028' : '#d8d2c4', cx + half - 1, yy, 2, 1);
  }
  px(o, '#3a3a44', cx - 4, y - 21, 9, 1);
  px(o, '#3a3a44', cx - 3, y - 26, 1, 5); px(o, '#3a3a44', cx + 3, y - 26, 1, 5);
  px(o, '#ffe680', cx - 2, y - 26, 5, 5); px(o, '#ffffff', cx - 1, y - 25, 2, 2);
  cone(o, cx, y - 26, 4, 4, PAL.roofs.red);
  px(o, '#fff6b0', cx - 7, y - 24, 3, 1); px(o, '#fff6b0', cx + 6, y - 24, 3, 1);
  px(o, '#5a3418', cx - 1, y - 4, 3, 4);
}
function wagon(o, x, y) {
  px(o, PAL.wood[1], x, y - 7, 15, 3); px(o, PAL.wood[2], x, y - 5, 15, 1);
  for (let i = 0; i < 7; i++) { const inset = i < 2 ? 2 - i : 0; px(o, i % 3 === 2 ? '#d8d0bc' : '#f6f0e0', x + inset, y - 14 + i, 15 - inset * 2, 1); }
  px(o, '#e8e0c8', x + 11, y - 13, 3, 6); px(o, '#c8453a', x + 1, y - 10, 13, 1);
  for (const wx of [x + 2, x + 11]) { px(o, '#3a2a1a', wx - 1, y - 4, 5, 4); px(o, PAL.wood[0], wx, y - 3, 3, 2); px(o, '#3a2a1a', wx + 1, y - 3, 1, 2); }
  px(o, PAL.wood[2], x + 15, y - 6, 4, 1);
}
function lantern(o, x, y) {
  px(o, '#3a3a3a', x, y - 7, 1, 2); px(o, '#3a3a3a', x - 1, y - 5, 3, 1);
  px(o, '#ffd84a', x - 1, y - 4, 3, 3); px(o, '#fff6b0', x, y - 4, 1, 2); px(o, '#3a3a3a', x - 1, y - 1, 3, 1);
}
function torch(o, x, y) { px(o, PAL.wood[2], x, y - 6, 1, 6); flames(o, x, y - 6, 0.5); }
function fireball(o, x, y) {
  px(o, '#e04a1a', x - 2, y - 1, 5, 3); px(o, '#e04a1a', x - 1, y - 2, 3, 5);
  px(o, '#f08a20', x - 1, y - 1, 3, 3); px(o, '#ffd84a', x, y, 1, 1);
  px(o, '#f08a20', x - 4, y + 2, 2, 1); px(o, '#a8200e', x - 5, y + 3, 1, 1);
}
function bigFlask(o, x, y, col) {
  px(o, '#e4f4ff', x, y - 10, 2, 3);
  for (let i = 0; i < 6; i++) { const half = [2, 3, 3, 3, 3, 2][i]; px(o, '#e4f4ff', x + 1 - half, y - 7 + i, half * 2, 1); }
  px(o, col, x - 2, y - 4, 6, 3); px(o, '#ffffff', x - 1, y - 6, 1, 2);
}
function shelf(o, x, y, w, h) {
  px(o, PAL.wood[2], x, y - h, w, h); px(o, '#3a2414', x + 1, y - h + 1, w - 2, h - 2);
  const C = ['#c8453a', '#3e64d0', '#4f9a3a', '#8a50c8', '#e4b22c', '#f6f0e0'];
  for (let r = 0; r < Math.floor((h - 1) / 5); r++) {
    const yy = y - h + 1 + r * 5;
    px(o, PAL.wood[1], x + 1, yy + 4, w - 2, 1);
    for (let i = 0; i < w - 2; i++) if ((i + r) % 4 !== 3) px(o, C[(i * 3 + r) % C.length], x + 1 + i, yy + 1 + ((i + r) % 2), 1, 3 - ((i + r) % 2));
  }
}
function crossPole(o, x, y) {
  px(o, PAL.wood[2], x, y - 18, 1, 18); px(o, '#ffd84a', x, y - 22, 1, 5); px(o, '#ffd84a', x - 2, y - 20, 5, 1);
}
function map(o, x, y) {
  px(o, '#f4ecd8', x, y, 7, 5); px(o, '#d8c296', x + 6, y, 1, 5);
  px(o, '#4f9a3a', x + 1, y + 1, 2, 1); px(o, PAL.water[0], x + 4, y + 2, 2, 1); px(o, '#c8453a', x + 2, y + 3, 1, 1);
}
// Ritter zu Fuß in beliebiger Rüstung, face: 1 = Blick nach rechts, -1 = nach links, Schwert erhoben
function duelist(o, x, y, armor, armorD, col, face = 1, plume = '#e04a3a') {
  const f = (dx, dy, c, w = 1, h = 1) => px(o, c, face > 0 ? x + dx : x - dx - w + 1, y + dy, w, h);
  f(-2, -3, '#3a3a44', 2, 3); f(1, -3, '#3a3a44', 2, 3);
  f(-3, -9, armor, 7, 6); f(-1, -9, col, 3, 6); f(2, -9, armorD, 1, 6);
  f(-2, -12, armor, 5, 3); f(0, -11, '#20180f', 3, 1); f(0, -14, plume, 2, 2);
  f(-6, -9, col, 3, 6); f(-5, -8, '#ffd84a', 1, 3);
  f(4, -10, armor, 1, 2); f(5, -17, '#e6eaf2', 1, 8); f(4, -10, '#c08a10', 3, 1);
}

// ---------- Version 2: andere Bauweise oder andere Szene ----------
const water = (g, x0, y0, x1, y1, rad = 4) =>
  patch(g, x0, y0, x1, y1, rad, (x, y, edge) => (edge ? PAL.sand[1] : (y % 6 === 3) && (x * 2 + y) % 7 < 2 ? PAL.water[2] : y < 2 ? PAL.water[1] : PAL.water[0]));
const stream = (g, X, Y) => water(g, X + 15, Y + 1, X + 25, Y + 23, 3);
const CARGO = (res, o, x, y) => ({
  holz: () => logs(o, x, y), lehm: () => brickstack(o, x, y), wolle: () => woolbale(o, x, y),
  getreide: () => sacks(o, x + 1, y), erz: () => { rock(o, x + 2, y, 2); rock(o, x + 6, y, 1); }, gold: () => chest(o, x, y),
}[res]());

const fleet2 = res => ({
  ground: (g, X, Y) => water(g, X, Y + 3, X + 23, Y + 21, 5),
  obj: (o, X, Y) => { cog(o, X + 11, Y + 19, RES_COL[res]); CARGO(res, o, X + 1, Y + 15); },
});
const fleet3 = res => ({
  ground: (g, X, Y) => water(g, X, Y + 1, X + 23, Y + 18, 4),
  obj: (o, X, Y) => {
    rowboat(o, X + 8, Y + 16, (oo, x, y) => CARGO(res, oo, x, y));
    pierH(o, X, X + 23, Y + 25);
    worker(o, X + 18, Y + 22, '#3e64d0', '#6a3e1e', res === 'getreide' ? 'sack' : res === 'lehm' ? 'bricks' : 'box');
    bird(o, X + 19, Y + 2);
  },
});

// Ritter: Version 2 zu Pferd mit Banner, Version 3 neben dem Pferd mit großem Wappenschild
const knight2 = id => ({
  obj: (o, X, Y) => {
    const [col, colD, h] = KNIGHTS[id];
    if (id === 'eckhard' || id === 'brandolf') {
      tent(o, X + 6, Y + 17, col, colD); knight(o, X + 17, Y + 25, col); shieldBig(o, X + 13, Y + 26, col);
      return;
    }
    if (id === 'till') {
      horse(o, X + 14, Y + 25, ...h); px(o, '#6e4422', X + 11, Y + 18, 5, 2); px(o, '#c08a10', X + 12, Y + 18, 1, 1);
      villager(o, X + 3, Y + 25, col, '#c87a3a'); px(o, '#c8a070', X + 5, Y + 18, 2, 2);
      bush(o, X + 21, Y + 26, PAL.leaf, 2);
      return;
    }
    banner(o, X - 1, Y + 25, col);
    rider(o, X + 12, Y + 25, '#c8ccd6', col, { horse: h[0], horseD: h[1], mane: h[2], pennant: col });
    if (id === 'rosamund') bush(o, X + 22, Y + 26, ['#2a6e2a', '#3c9234', '#e070a0', '#ffb0d0'], 2);
  },
});
const knight3 = id => ({
  obj: (o, X, Y) => {
    const [col, colD, h] = KNIGHTS[id];
    if (id === 'till') {
      dummy(o, X + 19, Y + 24); shieldBig(o, X + 3, Y + 26, col, '#e8d8b0');
      villager(o, X + 11, Y + 25, col, '#c87a3a'); px(o, '#c8ccd6', X + 13, Y + 13, 1, 6); px(o, '#c08a10', X + 12, Y + 18, 3, 1);
      return;
    }
    if (id === 'walburga') banner(o, X + 9, Y + 18, col);
    horse(o, X + 17, Y + 24, ...h);
    px(o, col, X + 11, Y + 17, 12, 3); px(o, colD, X + 11, Y + 19, 12, 1); px(o, '#ffd84a', X + 11, Y + 17, 12, 1);
    duelist(o, X + 5, Y + 25, '#c8ccd6', '#8e929e', col, 1, id === 'brandolf' ? '#ffffff' : '#e04a3a');
    shieldBig(o, X + 18, Y + 27, col);
    if (id === 'rosamund') bush(o, X + 1, Y + 27, ['#2a6e2a', '#3c9234', '#e070a0', '#ffb0d0'], 2);
  },
});

const V2 = {
  lager: { obj: (o, X, Y) => {
    for (const lx of [X + 4, X + 13]) { px(o, PAL.wood[2], lx, Y + 4, 2, 18); px(o, PAL.wood[1], lx, Y + 4, 1, 18); }
    for (let yy = Y + 8; yy < Y + 20; yy += 3) px(o, PAL.wood[1], X + 6, yy, 7, 1);
    px(o, PAL.wood[1], X + 2, Y + 3, 15, 2); px(o, PAL.wood[0], X + 2, Y + 3, 15, 1);
    px(o, PAL.wood[0], X + 3, Y - 3, 13, 6); px(o, PAL.wood[1], X + 13, Y - 3, 3, 6); px(o, '#2a1e14', X + 7, Y - 2, 4, 2);
    cone(o, X + 9, Y - 3, 8, 5, PAL.roofs.red); flag(o, X + 9, Y - 14, '#3e64d0');
    crates(o, X + 15, Y + 19);
    palisade(o, X, X + 23, Y + 26);
  } },
  saegewerk: { obj: (o, X, Y) => {
    shed(o, X, Y + 22, 17, PAL.roofs.brown, 12);
    sawbench(o, X + 3, Y + 22);
    px(o, '#c8ccd6', X + 8, Y + 9, 1, 9); px(o, PAL.wood[2], X + 6, Y + 9, 5, 1);
    for (let t = 0; t < 4; t++) px(o, '#e8c890', X + 5 + t * 2, Y + 22, 1, 1);
    logs(o, X + 13, Y + 26);
  } },
  ziegelei: { obj: (o, X, Y) => {
    stoneHouse(o, X, Y + 22, PAL.roofs.red, { w: 14, wh: 8, rh: 6 });
    bricks(o, X + 16, Y + 2, 5, 20, BRICK[1], BRICK[2], BRICK[3]); px(o, '#3a3a3a', X + 16, Y + 2, 5, 1);
    px(o, '#f08a20', X + 17, Y + 18, 3, 3); px(o, '#ffd84a', X + 18, Y + 19, 1, 2);
    smoke(o, X + 17, Y - 1);
    brickstack(o, X + 1, Y + 26);
  } },
  weberei: { obj: (o, X, Y) => {
    house(o, X, Y + 17, PAL.roofs.purple, { w: 21, wh: 7, rh: 7, door: 8 });
    px(o, PAL.wood[2], X, Y + 17, 1, 9); px(o, PAL.wood[2], X + 22, Y + 17, 1, 9); px(o, '#3a2a1a', X, Y + 18, 23, 1);
    const cloth = [['#8a50c8', '#6a38a0'], ['#d8463a', '#a83028'], ['#f6f0e0', '#d8d0bc'], ['#3e64d0', '#2a46a0']];
    cloth.forEach(([c, d], i) => { px(o, c, X + 2 + i * 5, Y + 19, 4, 6); px(o, d, X + 5 + i * 5, Y + 19, 1, 6); px(o, d, X + 2 + i * 5, Y + 24, 4, 1); });
  } },
  muehle: {
    ground: stream,
    obj: (o, X, Y) => {
      stoneHouse(o, X, Y + 21, PAL.roofs.brown, { w: 14, wh: 9, rh: 6, chimney: true });
      waterwheel(o, X + 19, Y + 14, 6);
      sacks(o, X + 2, Y + 26);
    },
  },
  giesserei: { obj: (o, X, Y) => {
    stoneHouse(o, X, Y + 22, PAL.roofs.slate, { w: 13, wh: 9, rh: 6 });
    px(o, '#f08a20', X + 8, Y + 17, 2, 4); px(o, '#ffd84a', X + 8, Y + 18, 1, 3);
    bricks(o, X + 15, Y + 4, 5, 18, PAL.stone[1], PAL.stone[2], PAL.stone[3]); px(o, '#3a3a3a', X + 15, Y + 4, 5, 1);
    smoke(o, X + 16, Y + 1, ['#8e929e', '#b8bcc6', '#d8dae0']);
    for (let i = 0; i < 3; i++) { px(o, '#8e929e', X + 15 + (i % 2) * 2, Y + 24 - Math.floor(i / 2) * 2 - (i % 2) * 0, 4, 2); px(o, '#c8ccd6', X + 15 + (i % 2) * 2, Y + 24 - Math.floor(i / 2) * 2, 4, 1); }
  } },
  flotte_holz: fleet2('holz'), flotte_lehm: fleet2('lehm'), flotte_wolle: fleet2('wolle'),
  flotte_getreide: fleet2('getreide'), flotte_erz: fleet2('erz'), flotte_gold: fleet2('gold'),
  kloster: { obj: (o, X, Y) => {
    bricks(o, X, Y + 13, 17, 9, PAL.stone[0], PAL.stone[1], PAL.stone[1]);
    for (let ax = X + 1; ax + 3 <= X + 16; ax += 5) { px(o, '#3a2a1a', ax, Y + 16, 3, 6); px(o, '#3a2a1a', ax + 1, Y + 15, 1, 1); px(o, '#5aa846', ax, Y + 20, 3, 2); }
    roofAt(o, X, Y + 13, 17, 5, PAL.roofs.red);
    tower(o, X + 19, Y + 22, 19, PAL.roofs.slate, 3, 7);
    px(o, '#ffd84a', X + 18, Y + 7, 2, 2);
    hedge(o, X, X + 23, Y + 26);
  } },
  schmiede: { obj: (o, X, Y) => {
    shed(o, X, Y + 22, 15, PAL.roofs.slate, 12);
    bricks(o, X + 2, Y + 15, 6, 7, PAL.stone[1], PAL.stone[2], PAL.stone[2]);
    px(o, '#f08a20', X + 3, Y + 16, 4, 2); px(o, '#ffd84a', X + 4, Y + 16, 2, 1);
    anvil(o, X + 11, Y + 22);
    px(o, PAL.wood[2], X + 17, Y + 14, 6, 1); px(o, PAL.wood[2], X + 17, Y + 23, 6, 1);
    for (let i = 0; i < 3; i++) { px(o, '#e6eaf2', X + 18 + i * 2, Y + 12, 1, 11); px(o, '#c08a10', X + 17 + i * 2, Y + 20, 3, 1); }
    smoke(o, X + 4, Y + 1);
  } },
  till: knight2('till'), hilde: knight2('hilde'), bertold: knight2('bertold'), walburga: knight2('walburga'),
  gunter: knight2('gunter'), rosamund: knight2('rosamund'), eckhard: knight2('eckhard'), brandolf: knight2('brandolf'),
  badhaus: {
    ground: (g, X, Y) => patch(g, X + 1, Y + 16, X + 22, Y + 24, 2, (x, y, edge) => (edge ? PAL.stone[1] : y === 2 && x % 4 < 2 ? PAL.water[2] : PAL.water[1])),
    obj: (o, X, Y) => {
      bricks(o, X + 2, Y + 6, 20, 9, PAL.stone[0], PAL.stone[1], PAL.stone[1]);
      for (let i = 0; i < 5; i++) px(o, PAL.stone[0], X + 2 + i, Y + 1 + (4 - i), 20 - i * 2, 1);
      px(o, PAL.stone[1], X + 9, Y + 1, 6, 1); px(o, '#ffd84a', X + 11, Y + 2, 2, 2);
      door(o, X + 10, Y + 15);
      for (const cx of [X + 2, X + 6, X + 15, X + 19]) column(o, cx, Y + 16, 10);
      steam(o, X + 5, Y + 17); steam(o, X + 17, Y + 18);
    },
  },
  bibliothek: { obj: (o, X, Y) => {
    house(o, X, Y + 23, PAL.roofs.purple, { w: 9, wh: 7, rh: 5, chimney: false, door: 3 });
    bricks(o, X + 8, Y + 3, 11, 20, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
    for (const wy of [Y + 6, Y + 12]) { win(o, X + 10, wy, 3, 4); win(o, X + 15, wy, 2, 4); }
    door(o, X + 11, Y + 23, 4, 5);
    cone(o, X + 13, Y + 3, 7, 9, PAL.roofs.purple); px(o, '#ffd84a', X + 13, Y - 8, 1, 2);
    bookstack(o, X + 19, Y + 25);
  } },
  denkmal: { obj: (o, X, Y) => {
    const S = PAL.stone;
    px(o, S[1], X + 2, Y + 20, 20, 6); px(o, S[0], X + 2, Y + 20, 20, 1); px(o, S[2], X + 20, Y + 20, 2, 6);
    px(o, '#c08a10', X + 8, Y + 22, 8, 2); px(o, '#ffd84a', X + 8, Y + 22, 8, 1);
    rider(o, X + 11, Y + 20, S[0], S[1], { horse: S[1], horseD: S[2], mane: S[3], plume: S[0], pennant: S[0] });
  } },
  hafen: {
    ground: (g, X, Y) => water(g, X, Y + 1, X + 23, Y + 21, 4),
    obj: (o, X, Y) => {
      bricks(o, X, Y + 20, 14, 5, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
      lighthouse(o, X + 18, Y + 24);
      rowboat(o, X + 6, Y + 15);
      barrel(o, X + 2, Y + 20);
    },
  },
  handelshaus: { obj: (o, X, Y) => {
    bricks(o, X + 3, Y + 6, 14, 17, BRICK[1], BRICK[2], BRICK[3]);
    for (let s = 0; s < 3; s++) bricks(o, X + 4 + s * 2, Y + 6 - (s + 1) * 3, 12 - s * 4, 3, BRICK[1], BRICK[2], BRICK[3]);
    px(o, '#f6f0e0', X + 8, Y - 2, 4, 1);
    for (const wy of [Y + 7, Y + 12]) { win(o, X + 5, wy, 3, 4); win(o, X + 12, wy, 3, 4); }
    door(o, X + 8, Y + 23);
    px(o, PAL.wood[2], X + 16, Y + 1, 6, 1); px(o, '#3a3a3a', X + 20, Y + 2, 1, 6);
    px(o, PAL.wood[0], X + 18, Y + 8, 5, 4); px(o, PAL.wood[2], X + 18, Y + 10, 5, 1);
    crates(o, X + 15, Y + 26);
  } },
  zunft: { obj: (o, X, Y) => {
    bricks(o, X, Y + 15, 23, 8, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
    for (let ax = X + 1; ax + 3 < X + 22; ax += 5) { px(o, '#3a2a1a', ax, Y + 17, 4, 6); px(o, '#3a2a1a', ax + 1, Y + 16, 2, 1); }
    const [wl, wd] = PAL.wall;
    px(o, wl, X, Y + 7, 23, 8); px(o, wd, X + 21, Y + 7, 2, 8); px(o, PAL.beam, X, Y + 14, 23, 1);
    for (const wx of [X + 2, X + 9, X + 16]) win(o, wx, Y + 9, 4, 4);
    roofAt(o, X, Y + 7, 23, 6, PAL.roofs.blue);
    for (const [bx, c] of [[X + 7, '#ffd84a'], [X + 14, '#d8463a']]) { px(o, c, bx, Y + 15, 3, 5); px(o, c, bx, Y + 20, 1, 1); px(o, c, bx + 2, Y + 20, 1, 1); }
  } },
  kirche: { obj: (o, X, Y) => {
    const S = PAL.stone, R = PAL.roofs.slate;
    bricks(o, X + 5, Y + 10, 13, 13, S[0], S[1], S[1]);
    cone(o, X + 11, Y + 10, 7, 6, R);
    for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 9) px(o, (xx + yy) % 2 ? '#e04a3a' : '#7aa8e8', X + 11 + xx, Y + 14 + yy);
    door(o, X + 9, Y + 23, 5, 5);
    for (const tx of [X + 3, X + 20]) {
      bricks(o, tx - 3, Y + 2, 7, 21, S[0], S[1], S[2]);
      px(o, '#2a1e14', tx - 1, Y + 6, 2, 3);
      cone(o, tx, Y + 2, 4, 8, R); px(o, '#ffd84a', tx, Y - 9, 1, 3);
    }
  } },
  markt: { obj: (o, X, Y) => {
    px(o, PAL.wood[2], X + 1, Y + 9, 1, 15); px(o, PAL.wood[2], X + 22, Y + 9, 1, 15);
    for (let i = 0; i < 8; i++) {
      const half = 3 + Math.round(i * 1.25);
      for (let xx = -half; xx <= half; xx++) px(o, Math.floor((xx + 30) / 3) % 2 ? '#f4c22a' : '#d8463a', X + 11 + xx, Y + 2 + i);
    }
    for (let x = -11; x <= 11; x += 2) px(o, '#a83028', X + 11 + x, Y + 10, 1, 1);
    px(o, PAL.wood[1], X + 2, Y + 18, 20, 5); px(o, PAL.wood[0], X + 2, Y + 18, 20, 1); px(o, PAL.wood[2], X + 2, Y + 22, 20, 1);
    const goods = [['#e04a3a', 3], ['#f0c060', 4], ['#6ac04a', 3], ['#f4e04a', 3], ['#c87a3a', 3]];
    let gx = X + 3;
    for (const [c, w] of goods) { px(o, c, gx, Y + 16, w, 2); px(o, '#ffffff', gx, Y + 16, 1, 1); gx += w + 1; }
    basket(o, X + 2, Y + 26); barrel(o, X + 19, Y + 26);
  } },
  muenze: { obj: (o, X, Y) => {
    stoneHouse(o, X + 1, Y + 23, PAL.roofs.slate, { w: 16, wh: 12, rh: 6, door: 6, window: false });
    px(o, '#4a4e58', X + 7, Y + 17, 4, 6); px(o, '#9aa0ae', X + 7, Y + 18, 1, 1); px(o, '#9aa0ae', X + 10, Y + 18, 1, 1); px(o, '#9aa0ae', X + 7, Y + 21, 1, 1); px(o, '#9aa0ae', X + 10, Y + 21, 1, 1);
    coin(o, X + 9, Y + 14, 2);
    px(o, '#3a2a1a', X + 3, Y + 15, 2, 3); px(o, '#3a2a1a', X + 14, Y + 15, 2, 3);
    for (let i = 0; i < 3; i++) { px(o, '#e0a020', X + 18 + (i % 2) * 2, Y + 25 - Math.floor(i / 2) * 2, 4, 2); px(o, '#ffe680', X + 18 + (i % 2) * 2, Y + 25 - Math.floor(i / 2) * 2, 4, 1); }
  } },
  rathaus: { obj: (o, X, Y) => {
    timberHouse(o, X, Y + 23, PAL.roofs.red, { w: 21, wh: 11, rh: 7, door: 8, chimney: false });
    bricks(o, X + 8, Y - 2, 6, 8, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
    px(o, '#ffffff', X + 9, Y - 1, 4, 4); px(o, '#3a2a1a', X + 10, Y, 1, 2); px(o, '#3a2a1a', X + 11, Y + 1, 1, 1);
    cone(o, X + 11, Y - 2, 4, 6, PAL.roofs.blue); flag(o, X + 11, Y - 14, '#ffd84a');
    win(o, X + 14, Y + 18); win(o, X + 17, Y + 18);
  } },
  wasser: { obj: (o, X, Y) => {
    bricks(o, X + 14, Y + 4, 8, 18, PAL.stone[0], PAL.stone[1], PAL.stone[2]);
    px(o, PAL.wood[1], X + 12, Y - 2, 12, 6); px(o, PAL.wood[0], X + 12, Y - 2, 12, 1); px(o, '#5a5e6a', X + 12, Y, 12, 1); px(o, '#5a5e6a', X + 12, Y + 2, 12, 1);
    px(o, PAL.water[1], X + 13, Y - 3, 10, 1);
    px(o, '#6a6e7a', X + 11, Y + 12, 4, 2); px(o, '#6a6e7a', X + 10, Y + 12, 2, 6);
    fountain(o, X + 6, Y + 25);
  } },
  alchimist: { obj: (o, X, Y) => {
    shelf(o, X, Y + 21, 8, 16);
    px(o, PAL.wood[1], X + 6, Y + 18, 17, 2); px(o, PAL.wood[2], X + 6, Y + 19, 17, 1);
    for (const lx of [X + 7, X + 21]) px(o, PAL.wood[2], lx, Y + 20, 1, 6);
    bigFlask(o, X + 11, Y + 18, '#6ae04a');
    px(o, '#e4f4ff', X + 13, Y + 8, 5, 1); px(o, '#e4f4ff', X + 17, Y + 9, 1, 4);
    flask(o, X + 17, Y + 18, '#e04a8a'); flask(o, X + 20, Y + 18, '#4a8ae0');
    px(o, '#b6ff8a', X + 12, Y + 4, 1, 1); px(o, '#b6ff8a', X + 10, Y + 2, 1, 1);
    px(o, '#f4ecd8', X + 1, Y + 23, 1, 3); px(o, '#ffd84a', X + 1, Y + 22, 1, 1);
  } },
  bischof: { obj: (o, X, Y) => {
    const S = PAL.stone;
    bricks(o, X + 11, Y + 3, 13, 21, S[0], S[1], S[2]);
    for (let i = 0; i < 5; i++) px(o, S[1], X + 11 + i, Y + 3 - (5 - i), 13 - i * 2, 1);
    px(o, '#ffd84a', X + 17, Y - 6, 1, 4); px(o, '#ffd84a', X + 16, Y - 5, 3, 1);
    px(o, '#3a2a1a', X + 14, Y + 12, 7, 12); px(o, '#3a2a1a', X + 15, Y + 10, 5, 2); px(o, '#5a3418', X + 15, Y + 13, 5, 11);
    px(o, '#7aa8e8', X + 16, Y + 6, 3, 3);
    figure(o, X + 6, Y + 25, { robe: '#f0ece0', robeD: '#c8c0b0', hat: 'mitre', belt: '#c8453a' });
    crozier(o, X + 10, Y + 25);
    bush(o, X + 1, Y + 27, PAL.leaf, 2);
  } },
  feuerteufel: { obj: (o, X, Y) => {
    house(o, X + 2, Y + 24, PAL.roofs.brown, { w: 17, wh: 8, rh: 8 });
    flames(o, X + 6, Y + 11, 1.1); flames(o, X + 15, Y + 10, 1.4); flames(o, X + 11, Y + 9, 0.8);
    smoke(o, X + 7, Y - 2, ['#5a5a66', '#7a7a86', '#9a9aa6']); smoke(o, X + 15, Y - 4, ['#5a5a66', '#7a7a86', '#9a9aa6']);
    flames(o, X + 21, Y + 26, 0.6);
  } },
  haendler: { obj: (o, X, Y) => {
    tent(o, X + 7, Y + 19, '#3e8a3a', '#2a6a28');
    px(o, '#c8453a', X + 11, Y + 22, 13, 4); px(o, '#ffd84a', X + 11, Y + 22, 13, 1); px(o, '#a83028', X + 11, Y + 25, 13, 1);
    const pot = (x, c) => { px(o, c, x, Y + 18, 3, 4); px(o, c, x + 1, Y + 17, 1, 1); px(o, '#ffffff', x, Y + 18, 1, 1); };
    pot(X + 12, '#c87a3a'); pot(X + 16, '#3e64d0'); pot(X + 20, '#e4b22c');
    scales(o, X + 2, Y + 26);
  } },
  karawane: { obj: (o, X, Y) => {
    wagon(o, X - 1, Y + 24);
    horse(o, X + 22, Y + 25, '#9a6838', '#6e4422', '#3a2414');
  } },
  kraeuterhexe: { obj: (o, X, Y) => {
    house(o, X + 1, Y + 23, THATCH, { w: 13, wh: 7, rh: 9 });
    px(o, '#58b23e', X + 2, Y + 15, 1, 2); px(o, '#b47ee2', X + 4, Y + 15, 1, 2); px(o, '#e4b22c', X + 6, Y + 15, 1, 2);
    smoke(o, X + 10, Y + 1, ['#8ad65a', '#a6e676', '#c8f0a8']);
    cauldron(o, X + 19, Y + 26);
    mushroom(o, X + 15, Y + 26); mushroom(o, X + 22, Y + 20);
  } },
  kundschafter: { obj: (o, X, Y) => {
    pine(o, X + 11, Y + 26, 24);
    for (const lx of [X + 5, X + 8]) px(o, PAL.wood[2], lx, Y + 6, 1, 20);
    for (let yy = Y + 9; yy < Y + 26; yy += 3) px(o, PAL.wood[1], X + 5, yy, 4, 1);
    px(o, PAL.wood[1], X + 3, Y + 6, 15, 2); px(o, PAL.wood[0], X + 3, Y + 6, 15, 1);
    figure(o, X + 13, Y + 6, { robe: '#5a8a3a', robeD: '#3e6a28', hat: 'cap', hatC: '#3e6a28', feather: '#e04a3a', belt: '#6a3e1e' });
    px(o, '#a07820', X + 16, Y - 4, 2, 1); px(o, '#d8b040', X + 18, Y - 5, 2, 1); px(o, '#6ab8f0', X + 20, Y - 5, 1, 1);
  } },
  raubzug: { obj: (o, X, Y) => {
    tent(o, X + 7, Y + 18, '#3a4a32', '#2a3824');
    pine(o, X + 20, Y + 16, 14);
    chest(o, X + 11, Y + 26); nugget(o, X + 19, Y + 26); px(o, '#ffd84a', X + 12, Y + 18, 2, 1);
    campfire(o, X + 3, Y + 26);
  } },
  schwarzritter: { obj: (o, X, Y) => {
    px(o, '#5a3a22', X + 20, Y + 4, 2, 22); px(o, '#5a3a22', X + 16, Y + 8, 4, 1); px(o, '#5a3a22', X + 22, Y + 11, 3, 1);
    raven(o, X + 17, Y + 8);
    duelist(o, X + 10, Y + 25, '#4a4a58', '#2a2a34', '#3a2a4a', 1, '#8a50c8');
    shieldBig(o, X + 4, Y + 25, '#2a2a34', '#8a50c8');
  } },
  spion: { obj: (o, X, Y) => {
    house(o, X + 6, Y + 23, PAL.roofs.slate, { w: 17 });
    px(o, '#ffe680', X + 8, Y + 18, 3, 2);
    figure(o, X + 5, Y + 26, { robe: '#4a4458', robeD: '#34303e', hood: '#4a4458', shadowFace: true });
    px(o, SKIN, X + 7, Y + 13, 1, 1);
    lantern(o, X + 1, Y + 18);
  } },
};

// ---------- Version 3: lebendige Szene mit Leuten und Tieren ----------
const V3 = {
  lager: { obj: (o, X, Y) => {
    palisade(o, X, X + 7, Y + 17); palisade(o, X + 16, X + 23, Y + 17);
    for (const gx of [X + 8, X + 14]) { px(o, PAL.wood[2], gx, Y + 4, 2, 13); px(o, PAL.wood[1], gx, Y + 4, 1, 13); }
    px(o, PAL.wood[1], X + 7, Y + 3, 10, 2); px(o, PAL.wood[0], X + 7, Y + 3, 10, 1);
    px(o, '#3e64d0', X + 10, Y + 5, 4, 5); px(o, '#ffd84a', X + 11, Y + 6, 2, 1);
    knight(o, X + 12, Y + 25, '#3e64d0');
    dog(o, X + 21, Y + 26);
    campfire(o, X + 3, Y + 26);
  } },
  saegewerk: { obj: (o, X, Y) => {
    pine(o, X + 4, Y + 16, 15);
    stump(o, X + 11, Y + 24);
    worker(o, X + 19, Y + 25, '#c8453a', '#6a3e1e', 'log');
    logs(o, X + 0, Y + 27);
    bush(o, X + 21, Y + 13, PAL.leaf, 2);
  } },
  ziegelei: { obj: (o, X, Y) => {
    kiln(o, X + 18, Y + 13); smoke(o, X + 17, Y + 2);
    figure(o, X + 6, Y + 22, { robe: '#d8a040', robeD: '#a87420', apron: '#8a5a32', hair: '#3a2414' });
    px(o, PAL.wood[1], X + 2, Y + 19, 10, 2); px(o, PAL.wood[2], X + 3, Y + 21, 1, 5); px(o, PAL.wood[2], X + 10, Y + 21, 1, 5);
    px(o, PAL.clay[1], X + 4, Y + 17, 3, 2); px(o, PAL.wood[2], X + 8, Y + 17, 3, 2); px(o, BRICK[1], X + 9, Y + 17, 1, 1);
    for (const [ry, n] of [[Y + 21, 3], [Y + 25, 4]]) for (let i = 0; i < n; i++) { px(o, BRICK[1], X + 13 + i * 3 + (n === 3 ? 1 : 0), ry, 2, 2); px(o, BRICK[0], X + 13 + i * 3 + (n === 3 ? 1 : 0), ry, 2, 1); }
  } },
  weberei: { obj: (o, X, Y) => {
    fenceH(o, X, X + 23, Y + 9);
    sheep(o, X + 6, Y + 16);
    sheep(o, X + 7, Y + 25);
    villager(o, X + 14, Y + 25, '#8a50c8', '#c87a3a'); px(o, '#c8ccd6', X + 11, Y + 19, 2, 1);
    for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { const d = Math.hypot(xx, yy); if (d <= 3.3 && d > 2.2) px(o, PAL.wood[1], X + 20 + xx, Y + 17 + yy); }
    px(o, PAL.wood[2], X + 20, Y + 17, 1, 1); px(o, PAL.wood[2], X + 20, Y + 20, 1, 6); px(o, PAL.wood[2], X + 18, Y + 25, 5, 1);
    px(o, '#ffffff', X + 22, Y + 21, 2, 3);
  } },
  muehle: { obj: (o, X, Y) => {
    windmill(o, X + 7, Y + 21);
    donkey(o, X + 18, Y + 27);
    villager(o, X + 26, Y + 27, '#3e64d0', '#6a3e1e');
    chicken(o, X + 1, Y + 26); chicken(o, X + 5, Y + 27);
  } },
  giesserei: { obj: (o, X, Y) => {
    kiln(o, X + 3, Y + 19);
    figure(o, X + 9, Y + 24, { robe: '#6a6e7a', robeD: '#4a4e58', apron: '#8a5a32', hair: '#3a2414' });
    px(o, '#3a3a3a', X + 12, Y + 15, 5, 1); px(o, '#3a3a44', X + 16, Y + 13, 3, 3); px(o, '#ffd84a', X + 17, Y + 13, 1, 1);
    px(o, '#ffd84a', X + 17, Y + 16, 1, 5); px(o, '#f08a20', X + 18, Y + 17, 1, 3);
    px(o, '#4a4e58', X + 14, Y + 21, 8, 3); px(o, '#f08a20', X + 15, Y + 21, 6, 1);
    for (let i = 0; i < 2; i++) { px(o, '#8e929e', X + 15 + i * 4, Y + 26, 3, 2); px(o, '#c8ccd6', X + 15 + i * 4, Y + 26, 3, 1); }
    sparks(o, X + 19, Y + 12);
  } },
  flotte_holz: fleet3('holz'), flotte_lehm: fleet3('lehm'), flotte_wolle: fleet3('wolle'),
  flotte_getreide: fleet3('getreide'), flotte_erz: fleet3('erz'), flotte_gold: fleet3('gold'),
  kloster: { obj: (o, X, Y) => {
    smallChapel(o, X + 5, Y + 16);
    gardenBed(o, X + 9, Y + 25, 9);
    figure(o, X + 4, Y + 26, { robe: '#8a6a4a', robeD: '#6a4a2e', hood: '#8a6a4a', belt: '#e8d8b0' });
    px(o, PAL.wood[2], X + 7, Y + 15, 1, 10); px(o, '#9aa0ae', X + 7, Y + 25, 3, 1);
    skep(o, X + 21, Y + 26);
  } },
  schmiede: { obj: (o, X, Y) => {
    bricks(o, X - 2, Y + 14, 6, 10, PAL.stone[1], PAL.stone[2], PAL.stone[2]); px(o, '#f08a20', X - 1, Y + 17, 4, 2); px(o, '#ffd84a', X, Y + 17, 2, 1);
    smoke(o, X - 1, Y + 11);
    figure(o, X + 7, Y + 24, { robe: '#c8c4bc', robeD: '#9a968e', apron: '#3a2414', hair: '#3a2414' });
    px(o, PAL.wood[2], X + 10, Y + 9, 1, 6); px(o, '#5a5e6a', X + 9, Y + 7, 3, 2);
    anvil(o, X + 13, Y + 24); px(o, '#ffd84a', X + 13, Y + 17, 3, 1);
    sparks(o, X + 15, Y + 13);
    barrel(o, X + 19, Y + 26); px(o, PAL.water[1], X + 19, Y + 21, 4, 1);
  } },
  till: knight3('till'), hilde: knight3('hilde'), bertold: knight3('bertold'), walburga: knight3('walburga'),
  gunter: knight3('gunter'), rosamund: knight3('rosamund'), eckhard: knight3('eckhard'), brandolf: knight3('brandolf'),
  badhaus: { obj: (o, X, Y) => {
    px(o, PAL.wood[2], X + 1, Y + 6, 1, 12); px(o, PAL.wood[2], X + 22, Y + 6, 1, 12); px(o, '#3a2a1a', X + 1, Y + 7, 22, 1);
    px(o, '#ffffff', X + 4, Y + 8, 4, 5); px(o, '#d8463a', X + 10, Y + 8, 4, 4); px(o, '#7aa8e8', X + 16, Y + 8, 4, 5);
    tub(o, X + 6, Y + 25, '#6a3e1e'); tub(o, X + 17, Y + 23, '#e4b22c');
    steam(o, X + 5, Y + 14); steam(o, X + 16, Y + 12);
    duck(o, X + 13, Y + 27);
  } },
  bibliothek: { obj: (o, X, Y) => {
    treeRound(o, X + 18, Y + 18, 6);
    figure(o, X + 8, Y + 24, { robe: '#6a3a8a', robeD: '#4a2468', hat: 'cap', hatC: '#3a2414', belt: '#ffd84a' });
    px(o, '#f4ecd8', X + 10, Y + 16, 4, 2); px(o, '#c8453a', X + 10, Y + 17, 4, 1);
    lectern(o, X + 13, Y + 26);
    bookstack(o, X + 0, Y + 26);
    px(o, '#f4ecd8', X + 21, Y + 23, 3, 3); px(o, '#d8c296', X + 23, Y + 23, 1, 3);
  } },
  denkmal: { obj: (o, X, Y) => {
    fountain(o, X + 12, Y + 24, (oo, x, y) => crown(oo, x, y));
    bird(o, X + 3, Y + 9, '#c8ccd6', '#8e929e'); bird(o, X + 20, Y + 6, '#c8ccd6', '#8e929e');
    villager(o, X + 2, Y + 27, '#d8463a', '#e4b22c');
    villager(o, X + 22, Y + 27, '#3e8a3a', '#6a3e1e');
  } },
  hafen: {
    ground: (g, X, Y) => water(g, X, Y + 1, X + 23, Y + 19, 4),
    obj: (o, X, Y) => {
      ship(o, X + 7, Y + 16, '#c8453a');
      pierH(o, X, X + 23, Y + 25);
      worker(o, X + 16, Y + 22, '#3e64d0', '#6a3e1e', 'barrel');
      barrel(o, X + 20, Y + 22);
      bird(o, X + 16, Y + 2); bird(o, X + 21, Y + 5);
    },
  },
  handelshaus: { obj: (o, X, Y) => {
    figure(o, X + 11, Y + 19, { robe: '#3e64d0', robeD: '#2a46a0', hat: 'cap', hatC: '#c8453a', belt: '#ffd84a' });
    stall(o, X + 6, Y + 25, '#3e64d0');
    scales(o, X + 9, Y + 19);
    villager(o, X + 21, Y + 26, '#d8a040', '#3a2414');
    crates(o, X - 1, Y + 26);
  } },
  zunft: { obj: (o, X, Y) => {
    banner(o, X + 11, Y + 15, '#3e64d0');
    figure(o, X + 5, Y + 24, { robe: '#3e64d0', robeD: '#2a46a0', hat: 'cap', hatC: '#ffd84a', belt: '#6a3e1e' });
    figure(o, X + 18, Y + 24, { robe: '#c8453a', robeD: '#a83028', hat: 'cap', hatC: '#3a2414', belt: '#ffd84a' });
    px(o, SKIN, X + 9, Y + 18, 2, 1); px(o, SKIN, X + 13, Y + 18, 2, 1); px(o, SKIN, X + 11, Y + 18, 2, 1);
    chest(o, X + 8, Y + 27);
    px(o, '#f4ecd8', X + 18, Y + 25, 5, 2);
  } },
  kirche: { obj: (o, X, Y) => {
    chapel(o, X, Y + 18);
    figure(o, X + 15, Y + 26, { robe: '#3e64d0', robeD: '#2a46a0', hair: '#3a2414' });
    figure(o, X + 20, Y + 26, { robe: '#f6f2e8', robeD: '#d8d2c4', hair: '#e4b22c', belt: '#e070a0' });
    px(o, '#e070a0', X + 22, Y + 17, 2, 2); px(o, '#ffd84a', X + 23, Y + 16, 1, 1);
    for (const [fx, fy] of [[X + 3, Y + 22], [X + 9, Y + 24], [X + 18, Y + 8]]) px(o, '#ffb0d0', fx, fy, 1, 1);
  } },
  markt: { obj: (o, X, Y) => {
    villager(o, X + 6, Y + 14, '#8a50c8', '#2a1a10');
    stall(o, X + 1, Y + 19, '#d8463a');
    crates(o, X + 13, Y + 20);
    villager(o, X + 16, Y + 26, '#3e64d0', '#e4b22c'); px(o, '#8a5a32', X + 19, Y + 20, 4, 3); px(o, '#e04a3a', X + 20, Y + 19, 1, 1);
    chicken(o, X + 22, Y + 26);
    dog(o, X + 6, Y + 27);
  } },
  muenze: { obj: (o, X, Y) => {
    px(o, PAL.wood[1], X + 1, Y + 19, 13, 2); px(o, PAL.wood[2], X + 2, Y + 21, 1, 5); px(o, PAL.wood[2], X + 12, Y + 21, 1, 5);
    for (let i = 0; i < 3; i++) for (let h = 0; h <= i; h++) { px(o, '#e0a020', X + 2 + i * 3, Y + 18 - h, 2, 1); px(o, '#ffe680', X + 2 + i * 3, Y + 18 - h, 1, 1); }
    figure(o, X + 15, Y + 26, { robe: '#8a5a32', robeD: '#6e4422', apron: '#3a2414', hair: '#3a2414' });
    px(o, PAL.wood[2], X + 12, Y + 13, 1, 5); px(o, '#5a5e6a', X + 11, Y + 12, 3, 2);
    sparks(o, X + 10, Y + 15);
    knight(o, X + 21, Y + 26, '#d8463a');
  } },
  rathaus: { obj: (o, X, Y) => {
    stoneHouse(o, X + 1, Y + 20, PAL.roofs.blue, { w: 21, wh: 9, rh: 7, door: 8, chimney: false });
    flag(o, X + 11, Y + 0, '#ffd84a');
    figure(o, X + 11, Y + 27, { robe: '#d8463a', robeD: '#a83028', hat: 'cap', hatC: '#3a2414', belt: '#ffd84a' });
    px(o, '#f4ecd8', X + 13, Y + 18, 3, 5); px(o, '#c8b48a', X + 13, Y + 22, 3, 1);
    villager(o, X + 3, Y + 27, '#3e8a3a', '#e4b22c'); villager(o, X + 20, Y + 27, '#8a50c8', '#6a3e1e');
  } },
  wasser: { obj: (o, X, Y) => {
    well(o, X + 6, Y + 22);
    worker(o, X + 13, Y + 25, '#3e64d0', '#e4b22c', 'bucket');
    px(o, PAL.wood[1], X + 17, Y + 22, 7, 4); px(o, PAL.wood[2], X + 17, Y + 25, 7, 1); px(o, PAL.water[1], X + 18, Y + 22, 5, 1);
    duck(o, X + 21, Y + 21);
    cat(o, X + 2, Y + 27);
  } },
  alchimist: { obj: (o, X, Y) => {
    figure(o, X + 6, Y + 24, { robe: '#2a3a8a', robeD: '#1a2668', hat: 'pointed', hatC: '#2a3a8a', belt: '#ffd84a' });
    cauldron(o, X + 16, Y + 25);
    for (const [cx, cy, r, c] of [[X + 15, Y + 9, 3, '#c87ae8'], [X + 19, Y + 7, 3, '#e87ab8'], [X + 17, Y + 4, 2, '#f0a8ff']])
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 1) px(o, c, cx + xx, cy + yy);
    nugget(o, X + 17, Y + 9);
    for (const [sx, sy] of [[X + 22, Y + 12], [X + 11, Y + 3], [X + 23, Y + 2]]) { px(o, '#ffe680', sx, sy - 1, 1, 3); px(o, '#ffe680', sx - 1, sy, 3, 1); }
    px(o, PAL.wood[2], X + 9, Y + 15, 4, 1); px(o, '#ffd84a', X + 13, Y + 14, 1, 1);
  } },
  bischof: { obj: (o, X, Y) => {
    villager(o, X + 3, Y + 26, '#c8453a', '#6a3e1e'); crossPole(o, X + 5, Y + 26);
    figure(o, X + 12, Y + 25, { robe: '#f0ece0', robeD: '#c8c0b0', hat: 'mitre', belt: '#c8453a' });
    crozier(o, X + 16, Y + 25);
    villager(o, X + 21, Y + 26, '#c8453a', '#e4b22c'); px(o, '#f4ecd8', X + 23, Y + 18, 1, 3); px(o, '#ffd84a', X + 23, Y + 17, 1, 1);
  } },
  feuerteufel: { obj: (o, X, Y) => {
    rock(o, X + 11, Y + 26, 4);
    figure(o, X + 11, Y + 21, { robe: '#c8301e', robeD: '#8a1c10', horns: true, hair: '#4a1008' });
    px(o, '#ffd84a', X + 11, Y + 9, 1, 1); px(o, '#ffd84a', X + 12, Y + 9, 1, 1);
    px(o, '#8a1c10', X + 7, Y + 18, 1, 3); px(o, '#8a1c10', X + 6, Y + 16, 1, 2); px(o, '#8a1c10', X + 5, Y + 15, 2, 1);
    fireball(o, X + 4, Y + 6); fireball(o, X + 19, Y + 4); fireball(o, X + 12, Y + 0);
    flames(o, X + 2, Y + 27, 0.8); flames(o, X + 21, Y + 27, 0.9);
  } },
  haendler: { obj: (o, X, Y) => {
    figure(o, X + 6, Y + 24, { robe: '#3e8a3a', robeD: '#2a6a28', hat: 'cap', hatC: '#8a5a32', belt: '#6a3e1e' });
    figure(o, X + 17, Y + 24, { robe: '#8a6a4a', robeD: '#6a4a2e', hair: '#e4b22c', belt: '#3a2414' });
    coin(o, X + 11, Y + 16, 2);
    px(o, '#e8d8b0', X + 13, Y + 16, 3, 4); px(o, '#c8b48a', X + 15, Y + 16, 1, 4);
    sacks(o, X + 18, Y + 28);
    chest(o, X - 2, Y + 27);
  } },
  karawane: { obj: (o, X, Y) => {
    donkey(o, X + 3, Y + 20);
    donkey(o, X + 11, Y + 27);
    figure(o, X + 22, Y + 26, { robe: '#d8a040', robeD: '#a87420', hat: 'cap', hatC: '#c8453a', belt: '#6a3e1e' });
    px(o, PAL.wood[2], X + 25, Y + 10, 1, 16);
  } },
  kraeuterhexe: { obj: (o, X, Y) => {
    figure(o, X + 8, Y + 23, { robe: '#3e7a3a', robeD: '#2a5a28', hat: 'pointed', hatC: '#2a3a2a', belt: '#b47ee2' });
    cauldron(o, X + 17, Y + 24);
    px(o, PAL.wood[2], X + 12, Y + 13, 1, 1); px(o, PAL.wood[2], X + 13, Y + 14, 1, 1); px(o, PAL.wood[2], X + 14, Y + 15, 1, 1); px(o, PAL.wood[2], X + 15, Y + 16, 1, 2);
    cat(o, X + 2, Y + 26);
    bush(o, X + 22, Y + 27, ['#2a6e2a', '#3c9234', '#b47ee2', '#d8b0ff'], 2);
    mushroom(o, X + 12, Y + 27);
    px(o, '#b6ff8a', X + 16, Y + 12, 1, 1); px(o, '#b6ff8a', X + 19, Y + 10, 1, 1);
  } },
  kundschafter: { obj: (o, X, Y) => {
    tent(o, X + 19, Y + 19, '#5a8a3a', '#3e6a28');
    figure(o, X + 7, Y + 24, { robe: '#5a8a3a', robeD: '#3e6a28', hat: 'cap', hatC: '#3e6a28', feather: '#e04a3a', belt: '#6a3e1e' });
    map(o, X + 9, Y + 13);
    campfire(o, X + 15, Y + 27);
    px(o, PAL.wood[2], X + 2, Y + 8, 1, 17);
  } },
  raubzug: { obj: (o, X, Y) => {
    horse(o, X + 11, Y + 25, '#6e4422', '#4a2c18', '#2a1a10');
    px(o, '#3a4a32', X + 9, Y + 12, 4, 6); px(o, '#2a3824', X + 12, Y + 12, 1, 6); px(o, '#3a4a32', X + 8, Y + 17, 2, 3);
    px(o, '#3a4a32', X + 9, Y + 8, 4, 4); px(o, SKIN, X + 11, Y + 10, 2, 1); px(o, '#3a3040', X + 11, Y + 10, 1, 1);
    px(o, '#3a4a32', X + 13, Y + 13, 2, 1);
    px(o, '#e8d8b0', X + 3, Y + 13, 5, 5); px(o, '#c8b48a', X + 6, Y + 13, 2, 5); px(o, '#a8946a', X + 4, Y + 12, 3, 1);
    for (const [cx, cy] of [[X + 2, Y + 22], [X + 0, Y + 25], [X + 4, Y + 26]]) { px(o, '#f4c22a', cx, cy, 2, 2); px(o, '#ffe680', cx, cy, 1, 1); }
    px(o, '#c8ccd6', X + 15, Y + 10, 1, 4); px(o, '#c08a10', X + 14, Y + 13, 3, 1);
  } },
  schwarzritter: { obj: (o, X, Y) => {
    duelist(o, X + 5, Y + 25, '#c8ccd6', '#8e929e', '#3e64d0', 1);
    duelist(o, X + 18, Y + 25, '#4a4a58', '#2a2a34', '#3a2a4a', -1, '#8a50c8');
    sparks(o, X + 11, Y + 6);
  } },
  spion: { obj: (o, X, Y) => {
    bush(o, X + 20, Y + 26, PAL.leaf, 3);
    figure(o, X + 8, Y + 25, { robe: '#4a4458', robeD: '#34303e', hood: '#4a4458', shadowFace: true });
    px(o, SKIN, X + 11, Y + 13, 1, 1);
    bird(o, X + 15, Y + 5, '#ffffff', '#dcdee8'); px(o, '#f4ecd8', X + 14, Y + 8, 3, 2); px(o, '#d8463a', X + 15, Y + 8, 1, 1);
    crates(o, X - 2, Y + 27);
  } },
};

export const VARIANTS = { 2: V2, 3: V3 };
