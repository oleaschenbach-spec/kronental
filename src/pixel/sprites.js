// Grafik-Bausteine im Top-Down-Fantasy-Stil (eigene Pixel-Art).
// Alle Funktionen zeichnen mit Ankerpunkt unten (Fußpunkt) und ohne Umriss;
// der dunkle Umriss kommt beim Zusammensetzen dazu (siehe sprite()).
import { px, rng, hash, sprite, cv, OUT } from './core.js';
import { VARIANTS } from './variants.js';

// Bildversion je Objekt (1 = wie bisher, 2 und 3 siehe variants.js), aus den Einstellungen
// Feste Bildversion je Karte (vom Spieler in der Kartenübersicht ausgesucht); fehlt eine Karte, gilt Version 1
export const DEFAULT_ART = {
  giesserei: 2, kloster: 3,
  till: 2, hilde: 2, bertold: 2, walburga: 3, gunter: 3, rosamund: 3, eckhard: 2, brandolf: 2,
  badhaus: 2, bibliothek: 2, hafen: 2, handelshaus: 2, zunft: 2, kirche: 2, muenze: 2, wasser: 3,
  alchimist: 3, feuerteufel: 2, karawane: 3, kraeuterhexe: 3, kundschafter: 2, raubzug: 3,
};
// Eigene Auswahl auf diesem Gerät (überschreibt den Standard)
const ART = {};
export function setArtVersions(map = {}) {
  for (const k of Object.keys(ART)) delete ART[k];
  for (const [k, v] of Object.entries(map)) if (v === 1 || v === 2 || v === 3) ART[k] = v;
}
export const artVersion = kind => ART[kind] || DEFAULT_ART[kind] || 1;

export const PAL = {
  grass: ['#5bb838', '#64c23e', '#479a2b', '#7ed650'],
  trunk: '#7a4a28', trunkD: '#54301a',
  leaf: ['#2a6e2a', '#3c9234', '#58b23e', '#8ad65a'],
  leafAutumn: ['#b0700c', '#dc9c1e', '#f2c23a', '#ffe680'],
  pine: ['#1a4a2a', '#256238', '#357e46', '#56a45a'],
  wall: ['#f4e4c4', '#d8c296'], beam: '#8a5a32',
  wood: ['#c89058', '#9a6838', '#6e4422'],
  stone: ['#e0e2e8', '#b8bcc6', '#8e929e', '#62666f'],
  roofs: {
    red: ['#f2765e', '#d8463a', '#a83028', '#6a1c18'],
    blue: ['#6c92f2', '#3e64d0', '#2a46a0', '#18286a'],
    brown: ['#cc945c', '#a06a3a', '#7a4a28', '#4a2c18'],
    purple: ['#b47ee2', '#8a50c8', '#6a38a0', '#401e6a'],
    slate: ['#9aa2b4', '#727a8e', '#555c6e', '#363b48'],
  },
  sand: ['#eed6a2', '#dcbc86', '#c8a068'],
  water: ['#2f8cf0', '#4ea6ff', '#a0d8ff', '#ffffff', '#2478dc'],
  wheat: ['#b88214', '#e4b22c', '#f6d65a', '#fff0a8'],
  clay: ['#a05830', '#c47644', '#de935a', '#f4b47a'],
  rock: ['#6e5038', '#94704c', '#b48e66', '#d6b688'],
  glass: '#9fd8f0',
};

// ---------- Hilfen ----------
function inBlobs(blobs, x, y) {
  return blobs.some(([bx, by, br]) => (x - bx) ** 2 + (y - by) ** 2 <= br * br + br * 0.6);
}
export function cone(ctx, cx, yb, half, h, cols) {
  for (let i = 0; i < h; i++) {
    const w = Math.max(0, Math.round(((i + 1) / h) * half));
    const y = yb - h + i;
    px(ctx, i % 3 === 2 ? cols[2] : cols[1], cx - w, y, 2 * w + 1, 1);
    px(ctx, i % 3 === 2 ? cols[1] : cols[0], cx - w, y, Math.max(1, Math.round(w * 0.8)), 1);
    if (w > 1) px(ctx, cols[2], cx + w - 1, y, 2, 1);
  }
}
export function flag(ctx, x, y, col) {
  px(ctx, '#5a3a22', x, y, 1, 7);
  px(ctx, col, x + 1, y, 4, 2); px(ctx, col, x + 1, y + 2, 2, 1);
  px(ctx, '#ffffff', x + 1, y, 1, 1);
}
function bricks(ctx, x0, y0, w, h, base, joint, shade) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const row = Math.floor(j / 3), inRow = j % 3;
    let c = base;
    if (inRow === 2 || (i + row * 2) % 5 === 0) c = joint;
    if (i >= w - 2 && c !== joint) c = shade;
    px(ctx, c, x0 + i, y0 + j);
  }
}
function crenel(ctx, x0, y0, w, col) {
  for (let i = 0; i < w; i += 3) px(ctx, col, x0 + i, y0 - 2, 2, 2);
}

// ---------- Natur ----------
export function treeRound(ctx, x, y, r = 6, cols = PAL.leaf) {
  px(ctx, PAL.trunk, x - 1, y - 5, 3, 5); px(ctx, PAL.trunkD, x + 1, y - 5, 1, 5);
  const blobs = [[x, y - r - 4, r], [x - r + 1, y - r - 1, r - 2], [x + r - 1, y - r - 1, r - 2], [x, y - 2 * r - 2, r - 2]];
  const lx = x - r * 0.55, ly = y - 2 * r - 3;
  for (let yy = y - 3 * r - 2; yy <= y - 2; yy++) for (let xx = x - 2 * r; xx <= x + 2 * r; xx++) {
    if (!inBlobs(blobs, xx, yy)) continue;
    const d = Math.hypot(xx - lx, yy - ly);
    px(ctx, d < r * 0.55 ? cols[3] : d < r * 1.15 ? cols[2] : d < r * 1.8 ? cols[1] : cols[0], xx, yy);
  }
  // Blatt-Struktur
  const R = rng(x * 17 + y * 31 + r);
  for (let i = 0; i < r * 4; i++) {
    const xx = Math.round(x - 1.6 * r + R() * 3.2 * r), yy = Math.round(y - 3 * r + R() * 2.6 * r);
    if (!inBlobs(blobs, xx, yy) || !inBlobs(blobs, xx + 1, yy - 1)) continue;
    const d = Math.hypot(xx - lx, yy - ly);
    const c = d < r * 0.9 ? cols[2] : d < r * 1.5 ? cols[1] : cols[0];
    if (d < r * 0.55) continue;
    px(ctx, c === cols[2] ? cols[1] : cols[0], xx, yy); px(ctx, c === cols[2] ? cols[1] : cols[0], xx + 1, yy - 1);
  }
}

export function pine(ctx, x, y, h = 16, cols = PAL.pine) {
  px(ctx, PAL.trunk, x - 1, y - 3, 2, 3);
  for (let t = 0; t < 3; t++) {
    const bottom = y - 3 - (2 - t) * Math.round(h * 0.22);
    const th = Math.round(h * 0.34) + t;
    const wmax = 2 + t * 2;
    for (let i = 0; i < th; i++) {
      const w = Math.max(1, Math.round(((i + 1) / th) * wmax + 0.3));
      const yy = bottom - th + i;
      px(ctx, cols[1], x - w, yy, w * 2 + 1, 1);
      px(ctx, cols[2], x - w, yy, Math.max(1, Math.round(w * 0.6)), 1);
      px(ctx, cols[0], x + Math.round(w * 0.4) + 1, yy, Math.max(1, w - Math.round(w * 0.4)), 1);
    }
    px(ctx, cols[0], x - wmax, bottom - 1, wmax * 2 + 1, 1);
    px(ctx, cols[3], x - Math.round(wmax * 0.5), bottom - th + Math.round(th * 0.5), 1, 1);
  }
}

export function bush(ctx, x, y, cols = PAL.leaf, r = 3) {
  const blobs = [[x - r + 1, y - r, r], [x + r - 1, y - r, r], [x, y - r - 2, r]];
  for (let yy = y - 2 * r - 3; yy <= y; yy++) for (let xx = x - 2 * r; xx <= x + 2 * r; xx++) {
    if (!inBlobs(blobs, xx, yy)) continue;
    const d = Math.hypot(xx - (x - 2), yy - (y - 2 * r - 1));
    px(ctx, d < r * 0.8 ? cols[3] : d < r * 1.6 ? cols[2] : d < r * 2.3 ? cols[1] : cols[0], xx, yy);
  }
}

export function haystack(ctx, x, y) {
  const W = PAL.wheat;
  for (let i = 0; i < 8; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((7 - i) / 8) ** 2)) * 5);
    px(ctx, i % 3 === 1 ? W[1] : W[2], x - half, y - 8 + i, half * 2 + 1, 1);
    px(ctx, W[3], x - half, y - 8 + i, Math.max(1, Math.round(half * 0.6)), 1);
    px(ctx, W[0], x + half - 1, y - 8 + i, 2, 1);
  }
}

export function rock(ctx, x, y, s = 3) {
  const S = PAL.stone;
  for (let i = 0; i <= s + 1; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((s + 1 - i) / (s + 2)) ** 2)) * (s + 1));
    px(ctx, S[2], x - half, y - s - 1 + i, half * 2 + 1, 1);
    px(ctx, S[1], x - half, y - s - 1 + i, Math.max(1, half), 1);
  }
  px(ctx, S[0], x - 1, y - s, 2, 1);
}

export function peak(ctx, x, y, h = 14, w = 8) {
  const [d, m, l, hl] = PAL.rock;
  for (let i = 0; i < h; i++) {
    const half = Math.max(1, Math.round(((i + 1) / h) * w));
    const yy = y - h + i;
    for (let xx = x - half; xx <= x + half; xx++) {
      const left = xx <= x - Math.round(i * 0.12);
      let col = left ? l : m;
      if (left && (i + (x - xx)) % 4 === 0) col = m;
      if (!left && (i + (xx - x)) % 4 === 0) col = d;
      if (i < 2) col = hl;
      px(ctx, col, xx, yy);
    }
  }
}

// ---------- Tiere und Leute ----------
export function sheep(ctx, x, y) {
  px(ctx, '#3a3a40', x - 3, y - 2, 1, 2); px(ctx, '#3a3a40', x + 1, y - 2, 1, 2);
  px(ctx, '#ffffff', x - 4, y - 6, 7, 4); px(ctx, '#ffffff', x - 3, y - 7, 5, 1);
  px(ctx, '#dcdee8', x - 4, y - 3, 7, 1); px(ctx, '#dcdee8', x + 1, y - 6, 2, 3);
  px(ctx, '#4a4a54', x + 3, y - 7, 3, 3); px(ctx, '#ffffff', x + 4, y - 6, 1, 1);
}
export function villager(ctx, x, y, shirt = '#3e64d0', hair = '#6a3e1e') {
  px(ctx, '#3a2a1a', x - 1, y - 2, 1, 2); px(ctx, '#3a2a1a', x + 1, y - 2, 1, 2);
  px(ctx, shirt, x - 2, y - 6, 5, 4); px(ctx, 'rgba(0,0,0,0.25)', x + 1, y - 6, 2, 4);
  px(ctx, '#f2c49c', x - 1, y - 9, 3, 3);
  px(ctx, hair, x - 1, y - 10, 3, 1); px(ctx, hair, x - 2, y - 9, 1, 2);
}
export function chicken(ctx, x, y) {
  px(ctx, '#ffffff', x - 2, y - 3, 4, 3); px(ctx, '#ffffff', x + 1, y - 5, 2, 2);
  px(ctx, '#e8343a', x + 1, y - 6, 1, 1); px(ctx, '#f0b020', x + 3, y - 4, 1, 1);
  px(ctx, '#dcdee8', x - 2, y - 1, 4, 1);
}
export function knight(ctx, x, y, col = '#3e64d0') {
  px(ctx, '#5a5e6a', x - 2, y - 3, 2, 3); px(ctx, '#5a5e6a', x + 1, y - 3, 2, 3);
  px(ctx, '#c8ccd6', x - 3, y - 8, 7, 5); px(ctx, col, x - 1, y - 8, 3, 5);
  px(ctx, '#e2e6ee', x - 2, y - 11, 5, 3); px(ctx, '#2a2a30', x - 1, y - 10, 3, 1);
  px(ctx, '#e04a3a', x, y - 13, 2, 2);
  px(ctx, col, x - 6, y - 8, 3, 5); px(ctx, '#ffd84a', x - 5, y - 7, 1, 2);
  px(ctx, '#8a5a32', x + 5, y - 15, 1, 14); px(ctx, '#e6eaf2', x + 5, y - 17, 1, 2);
}

// Größere Figur für die Aktionskarten (Gewand, Arme, Kopf, Hut oder Kapuze), Blick nach rechts
export function figure(ctx, x, y, o = {}) {
  const robe = o.robe || '#3e64d0', robeD = o.robeD || '#2a46a0', skin = '#f2c49c';
  px(ctx, '#3a2a1a', x - 2, y - 1, 2, 1); px(ctx, '#3a2a1a', x + 1, y - 1, 2, 1);
  for (let i = 0; i < 8; i++) {
    const half = i < 3 ? 3 : 2, yy = y - 2 - i;
    px(ctx, robe, x - half, yy, half * 2 + 1, 1); px(ctx, robeD, x + 1, yy, half, 1);
  }
  if (o.belt) px(ctx, o.belt, x - 2, y - 7, 5, 1);
  if (o.apron) px(ctx, o.apron, x - 1, y - 8, 3, 6);
  px(ctx, robe, x - 3, y - 9, 1, 4); px(ctx, robeD, x + 3, y - 9, 1, 4);
  px(ctx, skin, x - 3, y - 5, 1, 1); px(ctx, skin, x + 3, y - 5, 1, 1);
  px(ctx, skin, x - 1, y - 13, 3, 3); px(ctx, '#dca880', x + 1, y - 13, 1, 3); px(ctx, '#2a1a10', x + 1, y - 12, 1, 1);
  if (o.hood) {
    px(ctx, o.hood, x - 2, y - 15, 5, 2); px(ctx, o.hood, x - 2, y - 13, 1, 4); px(ctx, o.hood, x - 1, y - 16, 3, 1);
    if (o.shadowFace) px(ctx, '#3a3040', x - 1, y - 13, 2, 1);
  } else if (o.hat === 'pointed') {
    px(ctx, o.hatC, x - 3, y - 14, 7, 1);
    // spitzer Hut, die Spitze knickt leicht nach rechts
    [2, 2, 1, 1, 0, 0].forEach((h, i) => px(ctx, o.hatC, x - h + (i > 3 ? 1 : 0), y - 15 - i, h * 2 + 1, 1));
    px(ctx, '#ffd84a', x, y - 17, 1, 1);
  } else if (o.hat === 'mitre') {
    // Bischofsmütze: hoch, weiß mit Goldstreifen
    px(ctx, '#f6f2e8', x - 2, y - 18, 5, 4); px(ctx, '#f6f2e8', x - 1, y - 19, 3, 1); px(ctx, '#f6f2e8', x, y - 20, 1, 1);
    px(ctx, '#d8d0c0', x + 1, y - 18, 2, 4); px(ctx, '#e0b030', x, y - 19, 1, 5); px(ctx, '#e0b030', x - 2, y - 15, 5, 1);
  } else if (o.horns) {
    px(ctx, o.hair || '#2a1a10', x - 1, y - 14, 3, 1);
    px(ctx, '#f4e4c4', x - 2, y - 15, 1, 2); px(ctx, '#f4e4c4', x - 3, y - 16, 1, 1);
    px(ctx, '#f4e4c4', x + 2, y - 15, 1, 2); px(ctx, '#f4e4c4', x + 3, y - 16, 1, 1);
  } else if (o.hat === 'cap') {
    px(ctx, o.hatC, x - 2, y - 15, 5, 2); px(ctx, o.hatC, x + 2, y - 14, 2, 1);
    if (o.feather) { px(ctx, o.feather, x - 2, y - 17, 1, 2); px(ctx, o.feather, x - 3, y - 18, 1, 1); }
  } else {
    px(ctx, o.hair || '#6a3e1e', x - 1, y - 14, 3, 1); px(ctx, o.hair || '#6a3e1e', x - 2, y - 13, 1, 2);
  }
}
function crystalTable(ctx, x, y) {
  px(ctx, PAL.wood[2], x + 1, y - 4, 1, 4); px(ctx, PAL.wood[2], x + 5, y - 4, 1, 4); px(ctx, PAL.wood[1], x, y - 5, 7, 1);
  px(ctx, '#7a5ab0', x + 1, y - 6, 5, 1);
  px(ctx, '#6ab8f0', x + 2, y - 9, 3, 3); px(ctx, '#9ad6ff', x + 2, y - 9, 2, 2); px(ctx, '#ffffff', x + 2, y - 9, 1, 1);
}
function handcart(ctx, x, y) {
  px(ctx, PAL.wood[1], x, y - 6, 10, 4); px(ctx, PAL.wood[0], x, y - 6, 10, 1); px(ctx, PAL.wood[2], x, y - 3, 10, 1);
  px(ctx, PAL.wood[2], x + 10, y - 5, 4, 1);
  px(ctx, '#3a2a1a', x + 2, y - 3, 3, 3); px(ctx, '#8a6a4a', x + 3, y - 2, 1, 1);
  px(ctx, '#e8d8b0', x + 1, y - 9, 4, 3); px(ctx, '#c8b48a', x + 4, y - 9, 1, 3); px(ctx, '#a8946a', x + 2, y - 10, 2, 1);
  px(ctx, PAL.wood[0], x + 5, y - 9, 4, 3); px(ctx, PAL.wood[2], x + 5, y - 8, 4, 1);
  px(ctx, '#d8463a', x + 6, y - 11, 2, 2);
}
function spyglass(ctx, x, y) {
  px(ctx, '#a07820', x, y, 2, 1); px(ctx, '#d8b040', x + 2, y - 1, 2, 1); px(ctx, '#f0d070', x + 4, y - 2, 2, 1); px(ctx, '#6ab8f0', x + 6, y - 2, 1, 1);
}

// ---------- Gebäude ----------
// Ausbaustufe, mit der Häuser gerade gezeichnet werden (Fürstenhof, siehe stufen.js). 0 = ganz normales Haus
let HOUSE_LVL = 0;
export const setHouseLevel = n => { HOUSE_LVL = n; };
export function house(ctx, x, y, roof, o = {}) {
  const L = HOUSE_LVL, floor = L >= 3 ? 6 : 0; // ab Stufe 3 ein Stockwerk mehr
  const w = o.w || 13, wh = (o.wh || 7) + floor, rh = o.rh || 8;
  const [wl, wd] = PAL.wall;
  if (L >= 4) {
    // Türmchen hinter dem Dach
    const tx = x + 2, ty = y - wh - rh - 5;
    bricks(ctx, tx, ty, 5, 10, PAL.stone[0], PAL.stone[1], PAL.stone[2]); px(ctx, '#2a1e14', tx + 2, ty + 1, 1, 2);
    if (L >= 5) { flag(ctx, tx + 2, ty - 10, '#ffd84a'); px(ctx, '#f4c22a', tx, ty, 5, 1); }
    cone(ctx, tx + 2, ty, 3, 5, roof);
  }
  px(ctx, wl, x, y - wh, w, wh); px(ctx, wd, x + w - 2, y - wh, 2, wh);
  px(ctx, PAL.beam, x, y - wh, 1, wh); px(ctx, PAL.beam, x + w - 1, y - wh, 1, wh);
  px(ctx, 'rgba(0,0,0,0.22)', x, y - wh, w, 1);
  const dx = x + (o.door ?? w - 6);
  px(ctx, '#5a3418', dx - 1, y - 6, 5, 6); px(ctx, '#8a5428', dx, y - 5, 3, 5); px(ctx, '#6a3e1e', dx + 2, y - 5, 1, 5);
  px(ctx, '#f0c040', dx + 2, y - 3, 1, 1);
  if (L >= 2) { px(ctx, PAL.stone[1], x, y - 1, dx - 1 - x, 1); px(ctx, PAL.stone[0], x, y - 2, dx - 1 - x, 1); px(ctx, PAL.stone[2], dx + 4, y - 2, Math.max(0, x + w - dx - 4), 2); }
  if (floor) {
    // Fachwerk und Fenster im oberen Stock
    const fy = y - wh + floor;
    px(ctx, PAL.beam, x, fy, w, 1);
    for (let i = 0; i < 3; i++) { px(ctx, PAL.beam, x + (w >> 1) - 1 + i, fy - 1 - i, 1, 1); px(ctx, PAL.beam, x + (w >> 1) + 1 - i, fy - 1 - i, 1, 1); }
    for (const wx of [x + 2, x + w - 5]) { px(ctx, '#5a3418', wx - 1, fy - 5, 5, 4); px(ctx, PAL.glass, wx, fy - 4, 3, 2); px(ctx, '#ffffff', wx, fy - 4, 1, 1); }
  }
  if (w >= 10) { px(ctx, '#5a3418', x + 1, y - 6, 5, 4); px(ctx, PAL.glass, x + 2, y - 5, 3, 2); px(ctx, '#ffffff', x + 2, y - 5, 1, 1); }
  const top = y - wh - rh;
  for (let i = 0; i < rh; i++) {
    const inset = i < 3 ? 3 - i : 0;
    const x0 = x - 1 + inset, x1 = x + w + 1 - inset, yy = top + i;
    const dark = i % 3 === 2;
    px(ctx, dark ? roof[2] : roof[1], x0, yy, x1 - x0, 1);
    px(ctx, dark ? roof[1] : roof[0], x0, yy, Math.max(1, Math.round((x1 - x0) * 0.35)), 1);
    px(ctx, roof[2], x1 - 2, yy, 2, 1);
  }
  px(ctx, roof[0], x + 2, top, w - 4, 1);
  px(ctx, roof[3], x - 1, y - wh - 1, w + 2, 1);
  if (L >= 5) { px(ctx, '#ffe680', x + 2, top, w - 4, 1); px(ctx, '#f4c22a', x - 1, y - wh - 1, w + 2, 1); }
  if (o.chimney !== false) {
    const cx = x + w - 4;
    px(ctx, PAL.stone[1], cx, top - 2, 3, 4); px(ctx, PAL.stone[2], cx + 2, top - 2, 1, 4); px(ctx, '#3a3a3a', cx, top - 2, 3, 1);
  }
}

export function castle(ctx, cx, y) {
  const S = PAL.stone, R = PAL.roofs.red;
  bricks(ctx, cx - 11, y - 17, 22, 8, S[1], S[2], S[2]); crenel(ctx, cx - 11, y - 17, 22, S[1]);
  bricks(ctx, cx - 5, y - 24, 11, 14, S[0], S[2], S[1]);
  px(ctx, '#2a1e14', cx - 1, y - 20, 3, 4); px(ctx, '#ffd76a', cx, y - 19, 1, 2);
  cone(ctx, cx, y - 24, 6, 9, R);
  flag(ctx, cx, y - 40, '#3e64d0');
  for (const tx of [cx - 10, cx + 10]) {
    bricks(ctx, tx - 3, y - 20, 7, 18, S[0], S[2], S[1]);
    px(ctx, '#2a1e14', tx, y - 15, 1, 3);
    cone(ctx, tx, y - 20, 4, 8, R);
    flag(ctx, tx, y - 35, '#e04a3a');
  }
  bricks(ctx, cx - 7, y - 9, 14, 9, S[0], S[2], S[1]); crenel(ctx, cx - 7, y - 9, 14, S[0]);
  px(ctx, '#2a1e14', cx - 2, y - 6, 5, 6); px(ctx, '#2a1e14', cx - 1, y - 7, 3, 1);
  for (let i = -2; i <= 2; i += 2) px(ctx, '#7a6a5a', cx + i, y - 6, 1, 6);
  px(ctx, '#7a6a5a', cx - 2, y - 4, 5, 1);
  // Banner an der Mauer
  px(ctx, '#3e64d0', cx - 6, y - 8, 2, 4); px(ctx, '#3e64d0', cx + 5, y - 8, 2, 4);
  px(ctx, '#ffd84a', cx - 6, y - 7, 2, 1); px(ctx, '#ffd84a', cx + 5, y - 7, 2, 1);
}

export function windmill(ctx, cx, y) {
  const [wl, wd] = PAL.wall;
  for (let i = 0; i < 14; i++) {
    const yy = y - 14 + i, half = 3 + Math.round(i / 6);
    px(ctx, wl, cx - half, yy, half * 2 + 1, 1); px(ctx, wd, cx + half - 1, yy, 2, 1);
  }
  px(ctx, '#5a3418', cx - 2, y - 6, 4, 6); px(ctx, '#8a5428', cx - 1, y - 5, 2, 5);
  px(ctx, '#5a3418', cx - 1, y - 11, 3, 3); px(ctx, PAL.glass, cx, y - 10, 1, 1);
  cone(ctx, cx, y - 13, 5, 6, PAL.roofs.brown);
  const hx = cx, hy = y - 15;
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    for (let t = 1; t <= 10; t++) px(ctx, PAL.wood[2], hx + dx * t, hy + dy * t);
    for (let t = 3; t <= 10; t++) {
      px(ctx, '#f6eedc', hx + dx * t + dx, hy + dy * t, 1, 1);
      px(ctx, t % 2 ? '#f6eedc' : '#cfc0a0', hx + dx * t + dx * 2, hy + dy * t, 1, 1);
    }
  }
  px(ctx, PAL.wood[2], hx - 1, hy - 1, 3, 3); px(ctx, '#ffd84a', hx, hy, 1, 1);
}

export function stall(ctx, x, y, awn) {
  px(ctx, PAL.wood[2], x, y - 11, 1, 11); px(ctx, PAL.wood[2], x + 10, y - 11, 1, 11);
  px(ctx, PAL.wood[1], x, y - 5, 11, 5); px(ctx, PAL.wood[0], x, y - 5, 11, 1); px(ctx, PAL.wood[2], x, y - 1, 11, 1);
  px(ctx, '#e04a3a', x + 1, y - 7, 2, 2); px(ctx, '#f0c060', x + 4, y - 7, 3, 2); px(ctx, '#6ac04a', x + 8, y - 7, 2, 2);
  for (let i = 0; i < 5; i++) for (let j = -1; j < 12; j++) {
    if (i === 4 && j % 2) continue;
    px(ctx, Math.floor((j + 1) / 2) % 2 ? '#ffffff' : awn, x + j, y - 15 + i);
  }
}

export function tent(ctx, cx, y, col, colD) {
  for (let i = 0; i < 11; i++) {
    const half = Math.round(i * 0.7);
    for (let xx = cx - half; xx <= cx + half; xx++) {
      const stripe = Math.floor((xx - cx + 20) / 2) % 2;
      const right = xx > cx + half * 0.3;
      px(ctx, stripe ? (right ? colD : col) : (right ? '#d8d2c4' : '#f6f2e8'), xx, y - 11 + i);
    }
  }
  px(ctx, '#3a2a1a', cx - 1, y - 4, 3, 4); px(ctx, '#3a2a1a', cx, y - 5, 1, 1);
  flag(ctx, cx, y - 17, col);
}

export function chapel(ctx, x, y) {
  const S = PAL.stone;
  bricks(ctx, x, y - 8, 12, 8, S[0], S[1], S[1]);
  const R = PAL.roofs.slate;
  for (let i = 0; i < 6; i++) { px(ctx, R[1], x - 1 + Math.max(0, 2 - i), y - 14 + i, 14 - 2 * Math.max(0, 2 - i), 1); px(ctx, R[0], x - 1 + Math.max(0, 2 - i), y - 14 + i, 4, 1); }
  px(ctx, '#5a3418', x + 2, y - 5, 3, 5); px(ctx, '#7aa8e8', x + 7, y - 6, 2, 3);
  bricks(ctx, x + 11, y - 18, 6, 18, S[0], S[1], S[2]);
  px(ctx, '#2a1e14', x + 12, y - 15, 3, 3); px(ctx, '#ffd84a', x + 13, y - 14, 1, 2);
  cone(ctx, x + 14, y - 18, 3, 7, R);
}

export function palisade(ctx, x0, x1, y) {
  for (let x = x0; x <= x1; x += 2) {
    px(ctx, PAL.wood[1], x, y - 7, 2, 7); px(ctx, PAL.wood[0], x, y - 7, 1, 7); px(ctx, PAL.wood[1], x, y - 8, 1, 1);
  }
}
export function fenceH(ctx, x0, x1, y) {
  px(ctx, PAL.wood[1], x0, y - 4, x1 - x0 + 1, 1); px(ctx, PAL.wood[1], x0, y - 2, x1 - x0 + 1, 1);
  for (let x = x0; x <= x1; x += 4) { px(ctx, PAL.wood[2], x, y - 5, 1, 5); px(ctx, PAL.wood[0], x, y - 5, 1, 1); }
}
export function fenceV(ctx, x, y0, y1) {
  for (let y = y0; y <= y1; y += 3) { px(ctx, PAL.wood[2], x, y - 4, 1, 5); px(ctx, PAL.wood[0], x, y - 4, 1, 1); }
  px(ctx, PAL.wood[1], x, y0 - 3, 1, y1 - y0 + 3);
}
export function logs(ctx, x, y) {
  for (const [lx, ly] of [[0, 0], [5, 0], [2, -3]]) {
    px(ctx, PAL.wood[1], x + lx, y + ly - 3, 6, 3); px(ctx, PAL.wood[2], x + lx, y + ly - 1, 6, 1);
    px(ctx, '#e8c890', x + lx + 5, y + ly - 3, 2, 3); px(ctx, PAL.wood[1], x + lx + 6, y + ly - 2, 1, 1);
  }
}
export function scarecrow(ctx, x, y) {
  px(ctx, PAL.wood[2], x, y - 11, 1, 11); px(ctx, PAL.wood[2], x - 4, y - 8, 9, 1);
  px(ctx, '#3e64d0', x - 2, y - 8, 5, 4); px(ctx, '#f2d27a', x - 1, y - 12, 3, 3);
  px(ctx, '#8a5a32', x - 3, y - 13, 7, 1); px(ctx, '#8a5a32', x - 1, y - 15, 3, 2);
}
export function claymound(ctx, x, y, r = 5) {
  const C = PAL.clay;
  for (let i = 0; i <= r; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((r - i) / (r + 1)) ** 2)) * (r + 2));
    px(ctx, C[1], x - half, y - r + i, half * 2 + 1, 1);
    px(ctx, C[2], x - half, y - r + i, Math.max(1, half), 1);
    px(ctx, C[0], x + half - 1, y - r + i, 2, 1);
  }
  px(ctx, C[3], x - 2, y - r, 2, 1);
}
export function brickstack(ctx, x, y) {
  for (let r = 0; r < 3; r++) for (let b = 0; b < 3 - (r === 2 ? 1 : 0); b++) {
    const bx = x + b * 4 + (r % 2) * 2, by = y - 3 - r * 3;
    px(ctx, '#c84a32', bx, by, 4, 3); px(ctx, '#e06a4a', bx, by, 4, 1); px(ctx, '#8e2e1e', bx + 3, by, 1, 3);
  }
}
export function mine(ctx, x, y) {
  px(ctx, PAL.wood[2], x - 4, y - 7, 9, 7); px(ctx, '#1a120c', x - 3, y - 6, 7, 6);
  px(ctx, PAL.wood[1], x - 4, y - 8, 9, 1); px(ctx, PAL.wood[0], x - 4, y - 8, 9, 1);
  px(ctx, '#9aa0a8', x + 4, y - 2, 3, 2);
}
export function nugget(ctx, x, y) {
  px(ctx, '#e0a020', x, y - 2, 3, 2); px(ctx, '#ffd84a', x, y - 2, 2, 1); px(ctx, '#ffffff', x, y - 2, 1, 1);
}
export function sacks(ctx, x, y) {
  for (const [sx, sy] of [[0, 0], [4, 0], [2, -3]]) { px(ctx, '#e8d8b0', x + sx, y + sy - 4, 4, 4); px(ctx, '#c8b48a', x + sx + 3, y + sy - 4, 1, 4); px(ctx, '#a8946a', x + sx + 1, y + sy - 5, 2, 1); }
}
export function woolbale(ctx, x, y) {
  for (const sx of [0, 5]) { px(ctx, '#ffffff', x + sx, y - 4, 5, 4); px(ctx, '#dcdee8', x + sx + 3, y - 4, 2, 4); px(ctx, '#c84a32', x + sx + 2, y - 4, 1, 4); }
}
export function barrel(ctx, x, y) {
  px(ctx, PAL.wood[1], x, y - 5, 4, 5); px(ctx, PAL.wood[0], x, y - 5, 1, 5); px(ctx, '#5a5e6a', x, y - 4, 4, 1); px(ctx, '#5a5e6a', x, y - 2, 4, 1);
}

export function crates(ctx, x, y) {
  for (const [cx, cy] of [[0, 0], [6, 0], [3, -5]]) {
    px(ctx, PAL.wood[0], x + cx, y + cy - 5, 6, 5); px(ctx, PAL.wood[1], x + cx + 4, y + cy - 5, 2, 5);
    px(ctx, PAL.wood[2], x + cx, y + cy - 3, 6, 1); px(ctx, PAL.wood[2], x + cx + 2, y + cy - 5, 1, 5);
  }
}
export function anvil(ctx, x, y) {
  px(ctx, '#4a4e58', x - 1, y - 2, 6, 2); px(ctx, '#5a5e6a', x, y - 4, 4, 2);
  px(ctx, '#6a6e7a', x - 2, y - 6, 9, 2); px(ctx, '#9aa0ae', x - 2, y - 6, 8, 1); px(ctx, '#6a6e7a', x - 4, y - 6, 2, 1);
}
export function kiln(ctx, cx, y) {
  const S = PAL.stone;
  for (let i = 0; i < 8; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((7 - i) / 8) ** 2)) * 5);
    px(ctx, i % 3 === 2 ? S[2] : S[1], cx - half, y - 8 + i, half * 2 + 1, 1);
    px(ctx, S[0], cx - half, y - 8 + i, Math.max(1, Math.round(half * 0.5)), 1);
  }
  px(ctx, '#2a1408', cx - 2, y - 4, 5, 4); px(ctx, '#f08a20', cx - 1, y - 3, 3, 3); px(ctx, '#ffd84a', cx, y - 2, 1, 2);
}
export function townhall(ctx, cx, y) {
  const S = PAL.stone, R = PAL.roofs.blue;
  bricks(ctx, cx - 10, y - 9, 21, 9, S[0], S[1], S[1]);
  for (const wx of [cx - 8, cx + 5]) { px(ctx, '#3a2a1a', wx, y - 7, 4, 4); px(ctx, PAL.glass, wx + 1, y - 6, 2, 2); }
  px(ctx, '#5a3418', cx - 2, y - 7, 5, 7); px(ctx, '#8a5428', cx - 1, y - 6, 3, 6);
  for (let i = 0; i < 6; i++) {
    const inset = Math.max(0, 2 - i);
    px(ctx, i % 3 === 2 ? R[2] : R[1], cx - 11 + inset, y - 15 + i, 23 - inset * 2, 1);
    px(ctx, R[0], cx - 11 + inset, y - 15 + i, 7, 1);
  }
  px(ctx, R[3], cx - 11, y - 10, 23, 1);
  bricks(ctx, cx - 3, y - 25, 7, 11, S[0], S[1], S[2]);
  px(ctx, '#ffffff', cx - 1, y - 22, 3, 3); px(ctx, '#3a2a1a', cx, y - 22, 1, 2); px(ctx, '#3a2a1a', cx + 1, y - 21, 1, 1);
  cone(ctx, cx, y - 25, 4, 6, R);
  flag(ctx, cx, y - 37, '#ffd84a');
}
export function smallChapel(ctx, x, y) {
  const [wl, wd] = PAL.wall, R = PAL.roofs.red;
  px(ctx, wl, x, y - 8, 14, 8); px(ctx, wd, x + 12, y - 8, 2, 8);
  px(ctx, '#5a3418', x + 5, y - 6, 4, 6); px(ctx, '#8a5428', x + 6, y - 5, 2, 5);
  px(ctx, '#7aa8e8', x + 1, y - 6, 2, 3); px(ctx, '#7aa8e8', x + 11, y - 6, 2, 3);
  for (let i = 0; i < 7; i++) {
    const half = Math.round((i + 1) * 1.1);
    px(ctx, i % 3 === 2 ? R[2] : R[1], x + 7 - half, y - 15 + i, half * 2, 1);
    px(ctx, R[0], x + 7 - half, y - 15 + i, Math.max(1, half - 1), 1);
  }
  px(ctx, R[3], x - 1, y - 9, 16, 1);
  px(ctx, wl, x + 5, y - 20, 4, 5); px(ctx, '#3a2a1a', x + 6, y - 19, 2, 2); px(ctx, '#ffd84a', x + 6, y - 18, 2, 1);
  px(ctx, '#c08a10', x + 6, y - 24, 2, 4); px(ctx, '#c08a10', x + 5, y - 23, 4, 1);
}
function hedge(ctx, x0, x1, y) {
  for (let x = x0; x <= x1; x++) {
    const h = 3 + ((x * 7) % 3 === 0 ? 1 : 0);
    px(ctx, PAL.leaf[1], x, y - h, 1, h); px(ctx, PAL.leaf[2], x, y - h, 1, 1);
  }
}

// ---------- Brücke ----------
export function bridge(ctx, cx, cy) {
  for (let i = -11; i <= 11; i += 2) {
    px(ctx, PAL.wood[1], cx + i, cy - 5, 2, 10); px(ctx, PAL.wood[0], cx + i, cy - 5, 1, 10);
  }
  px(ctx, PAL.wood[2], cx - 12, cy - 6, 25, 1); px(ctx, PAL.wood[2], cx - 12, cy + 5, 25, 1);
  for (const x of [cx - 12, cx + 12]) for (const y of [cy - 7, cy + 4]) px(ctx, PAL.wood[2], x, y, 1, 3);
}

// ---------- Wolke ----------
export function cloud(ctx, cx, cy, s, seed = 1) {
  const R = rng(seed);
  const blobs = [];
  const n = 5 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    blobs.push([cx + t * s * 3.2, cy + (R() - 0.5) * s * 0.4, s * (0.55 + R() * 0.45) * (1 - Math.abs(t) * 0.6)]);
  }
  for (let i = 0; i < 3; i++) blobs.push([cx + (R() - 0.5) * s * 1.8, cy - s * (0.45 + R() * 0.3), s * (0.45 + R() * 0.3)]);
  const x0 = Math.floor(cx - s * 3), x1 = Math.ceil(cx + s * 3), y0 = Math.floor(cy - s * 1.6), y1 = Math.ceil(cy + s * 1.4);
  const inside = (x, y) => blobs.some(([bx, by, br]) => (x - bx) ** 2 + (y - by) ** 2 <= br * br);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const lower = !inside(x, y + 3) || !inside(x + 2, y + 2);
    px(ctx, edge ? '#a9c6e8' : lower ? '#d6e6f6' : '#ffffff', x, y);
  }
}


// ---------- Weitere Bausteine für die Basis-Karten ----------
export function horse(ctx, x, y, body = '#9a6838', dark = '#6e4422', mane = '#3a2414') {
  for (const lx of [-4, -2, 3, 5]) { px(ctx, dark, x + lx, y - 3, 1, 3); px(ctx, '#2a1a10', x + lx, y - 1, 1, 1); }
  px(ctx, body, x - 5, y - 7, 11, 4); px(ctx, dark, x - 5, y - 4, 11, 1); px(ctx, 'rgba(255,255,255,0.22)', x - 4, y - 7, 7, 1);
  px(ctx, body, x + 4, y - 10, 3, 4); px(ctx, body, x + 6, y - 12, 4, 3); px(ctx, dark, x + 9, y - 11, 1, 2);
  px(ctx, body, x + 6, y - 13, 1, 1); px(ctx, '#2a1a10', x + 7, y - 11, 1, 1);
  px(ctx, mane, x + 3, y - 11, 2, 5); px(ctx, mane, x + 5, y - 13, 1, 2);
  px(ctx, mane, x - 6, y - 7, 1, 4); px(ctx, mane, x - 7, y - 5, 1, 2);
}
// Ritter zu Pferd (Blick nach rechts), Lanze mit Wimpel
export function rider(ctx, x, y, armor = '#c8ccd6', col = '#3e64d0', o = {}) {
  horse(ctx, x, y, o.horse, o.horseD, o.mane);
  px(ctx, col, x - 5, y - 8, 9, 2); px(ctx, '#ffd84a', x - 5, y - 7, 9, 1); // Schabracke
  px(ctx, armor, x - 2, y - 13, 4, 5); px(ctx, col, x - 1, y - 13, 2, 5);
  px(ctx, armor, x - 2, y - 16, 4, 3); px(ctx, '#20180f', x - 1, y - 15, 3, 1);
  px(ctx, o.plume || '#e04a3a', x - 1, y - 18, 2, 2);
  px(ctx, col, x - 5, y - 13, 3, 4); px(ctx, '#ffd84a', x - 4, y - 12, 1, 2);
  for (let t = 0; t < 12; t++) px(ctx, '#8a5a32', x + 2 + t, y - 11 - Math.round(t * 0.55), 1, 1);
  px(ctx, '#e6eaf2', x + 14, y - 18, 1, 2);
  px(ctx, o.pennant || col, x + 11, y - 18, 3, 2);
}
function cauldron(ctx, x, y) {
  px(ctx, '#f08a20', x - 3, y - 1, 7, 1); px(ctx, '#ffd84a', x - 1, y - 1, 3, 1);
  for (let i = 0; i < 5; i++) { const half = i === 0 || i === 4 ? 3 : 4; px(ctx, '#3a3a44', x - half, y - 6 + i, half * 2 + 1, 1); }
  px(ctx, '#5a5a66', x - 3, y - 5, 2, 2);
  px(ctx, '#6ae04a', x - 3, y - 7, 7, 1); px(ctx, '#b6ff8a', x - 1, y - 8, 2, 1); px(ctx, '#b6ff8a', x + 2, y - 10, 1, 1); px(ctx, '#8af06a', x - 2, y - 11, 1, 1);
}
function flask(ctx, x, y, col) {
  px(ctx, '#e4f4ff', x, y - 6, 1, 2); px(ctx, '#e4f4ff', x - 1, y - 4, 3, 1); px(ctx, col, x - 1, y - 3, 3, 3); px(ctx, '#ffffff', x - 1, y - 3, 1, 1);
}
function flames(ctx, x, y, s = 1) {
  const F = ['#a8200e', '#e04a1a', '#f08a20', '#ffd84a'];
  for (let i = 0; i < 4; i++) {
    const h = Math.round((7 - i * 1.5) * s), w = Math.round((3 - i * 0.6) * s);
    for (let j = 0; j < h; j++) { const ww = Math.max(0, Math.round(w * (1 - j / h))); px(ctx, F[i], x - ww, y - j - 1, ww * 2 + 1, 1); }
  }
}
function donkey(ctx, x, y) {
  horse(ctx, x, y, '#9a969e', '#6a666e', '#4a464e');
  px(ctx, '#4a464e', x + 6, y - 15, 1, 3); px(ctx, '#4a464e', x + 8, y - 14, 1, 2); // lange Ohren
  px(ctx, '#e8d8b0', x - 4, y - 10, 4, 4); px(ctx, '#c8b48a', x - 1, y - 10, 1, 4); px(ctx, '#d8463a', x - 3, y - 11, 2, 1);
  px(ctx, PAL.wood[0], x + 1, y - 10, 3, 3); px(ctx, PAL.wood[2], x + 1, y - 9, 3, 1);
}
function basket(ctx, x, y) {
  px(ctx, '#8a5a32', x, y - 3, 6, 3); px(ctx, '#b07a44', x, y - 3, 6, 1); px(ctx, '#6e4422', x + 1, y - 6, 1, 3); px(ctx, '#6e4422', x + 4, y - 6, 1, 3); px(ctx, '#6e4422', x + 1, y - 6, 4, 1);
  px(ctx, '#58b23e', x + 1, y - 4, 2, 1); px(ctx, '#8ad65a', x + 3, y - 5, 1, 2); px(ctx, '#b47ee2', x + 4, y - 4, 1, 1);
}
function mushroom(ctx, x, y) {
  px(ctx, '#f4e4c4', x, y - 2, 1, 2); px(ctx, '#d8463a', x - 1, y - 4, 3, 2); px(ctx, '#ffffff', x, y - 4, 1, 1);
}
function crozier(ctx, x, y) {
  px(ctx, '#c08a10', x, y - 16, 1, 16); px(ctx, '#ffd84a', x, y - 16, 1, 6);
  px(ctx, '#ffd84a', x + 1, y - 18, 2, 1); px(ctx, '#ffd84a', x + 3, y - 17, 1, 2); px(ctx, '#c08a10', x + 2, y - 15, 1, 1);
}
function ship(ctx, x, y, sail) {
  for (let i = 0; i < 4; i++) { const half = 7 - i; px(ctx, i === 0 ? PAL.wood[0] : PAL.wood[1], x - half, y - 4 + i, half * 2 + 1, 1); }
  px(ctx, PAL.wood[2], x - 6, y - 2, 13, 1); px(ctx, '#ffd84a', x - 4, y - 3, 1, 1); px(ctx, '#ffd84a', x + 2, y - 3, 1, 1);
  px(ctx, PAL.wood[2], x, y - 17, 1, 13);
  px(ctx, '#f6f0e0', x - 5, y - 15, 11, 8); px(ctx, '#d8d0bc', x + 4, y - 15, 2, 8); px(ctx, '#ffffff', x - 5, y - 15, 3, 1);
  px(ctx, sail, x - 5, y - 12, 11, 3); px(ctx, sail, x + 1, y - 19, 3, 2);
}
function crane(ctx, x, y) {
  px(ctx, PAL.wood[2], x, y - 18, 2, 18); px(ctx, PAL.wood[1], x, y - 18, 1, 18);
  for (let t = 0; t < 9; t++) px(ctx, PAL.wood[2], x - t, y - 18 + Math.round(t * 0.2), 1, 1);
  px(ctx, '#3a3a3a', x - 8, y - 16, 1, 6);
  px(ctx, PAL.wood[0], x - 10, y - 10, 5, 4); px(ctx, PAL.wood[2], x - 10, y - 8, 5, 1);
  px(ctx, PAL.wood[2], x - 2, y - 3, 6, 3);
}
function pierH(ctx, x0, x1, y) {
  for (let x = x0; x <= x1; x += 2) { px(ctx, PAL.wood[0], x, y - 3, 2, 3); px(ctx, PAL.wood[2], x + 1, y - 3, 1, 3); }
  px(ctx, PAL.wood[2], x0, y, x1 - x0 + 2, 1);
}
function coin(ctx, x, y, r = 3) {
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
    const d = Math.hypot(xx, yy);
    if (d <= r + 0.3) px(ctx, d > r - 0.8 ? '#c08a10' : xx + yy < -1 ? '#ffe680' : '#f4c22a', x + xx, y + yy);
  }
  px(ctx, '#c08a10', x, y - 1, 1, 3);
}
function chest(ctx, x, y) {
  px(ctx, PAL.wood[1], x, y - 5, 8, 5); px(ctx, PAL.wood[0], x, y - 5, 8, 1); px(ctx, '#c08a10', x, y - 3, 8, 1); px(ctx, '#ffd84a', x + 3, y - 4, 2, 2);
  px(ctx, '#f4c22a', x + 1, y - 7, 6, 2); px(ctx, '#ffe680', x + 2, y - 7, 2, 1);
}
function steam(ctx, x, y) {
  px(ctx, '#ffffff', x, y, 2, 1); px(ctx, '#ffffff', x + 1, y - 2, 2, 1); px(ctx, '#eef4fa', x, y - 4, 2, 1); px(ctx, '#eef4fa', x + 1, y - 6, 1, 1);
}
function dummy(ctx, x, y) {
  px(ctx, PAL.wood[2], x, y - 10, 1, 10); px(ctx, PAL.wood[2], x - 3, y - 8, 7, 1);
  px(ctx, '#e4b22c', x - 1, y - 9, 3, 5); px(ctx, '#f6d65a', x - 1, y - 12, 3, 3); px(ctx, '#d8463a', x - 1, y - 7, 3, 1);
}
function banner(ctx, x, y, col, col2 = '#ffd84a') {
  px(ctx, '#5a3a22', x, y - 18, 1, 18); px(ctx, '#ffd84a', x, y - 19, 1, 1);
  px(ctx, col, x + 1, y - 17, 5, 8); px(ctx, col, x + 1, y - 9, 2, 1); px(ctx, col, x + 4, y - 9, 2, 1);
  px(ctx, col2, x + 2, y - 15, 3, 1); px(ctx, col2, x + 3, y - 14, 1, 3);
}
function knightCamp(ctx, X, Y, col, colD, o = {}) {
  tent(ctx, X + 7, Y + 16, col, colD);
  if (o.mounted) rider(ctx, X + 13, Y + 24, o.armor, col, o);
  else knight(ctx, X + 17, Y + 23, col);
}
// Kirche mit hohem Turm (größer als die Kapelle)
function church(ctx, x, y) {
  const S = PAL.stone, R = PAL.roofs.slate;
  bricks(ctx, x, y - 9, 14, 9, S[0], S[1], S[1]);
  for (let i = 0; i < 6; i++) { const ins = Math.max(0, 2 - i); px(ctx, i % 3 === 2 ? R[2] : R[1], x - 1 + ins, y - 15 + i, 16 - ins * 2, 1); px(ctx, R[0], x - 1 + ins, y - 15 + i, 5, 1); }
  px(ctx, R[3], x - 1, y - 10, 16, 1);
  for (const wx of [x + 2, x + 9]) { px(ctx, '#3a2a1a', wx, y - 7, 3, 4); px(ctx, '#7aa8e8', wx + 1, y - 6, 1, 3); px(ctx, '#e04a3a', wx + 1, y - 7, 1, 1); }
  bricks(ctx, x + 13, y - 24, 7, 24, S[0], S[1], S[2]);
  px(ctx, '#5a3418', x + 15, y - 6, 3, 6); px(ctx, '#8a5428', x + 16, y - 5, 1, 5);
  px(ctx, '#2a1e14', x + 15, y - 20, 3, 4); px(ctx, '#ffd84a', x + 16, y - 19, 1, 2);
  cone(ctx, x + 16, y - 24, 4, 9, R);
  px(ctx, '#ffd84a', x + 16, y - 37, 1, 4); px(ctx, '#ffd84a', x + 15, y - 36, 3, 1);
}
function library(ctx, x, y) {
  const S = PAL.stone, R = PAL.roofs.purple;
  bricks(ctx, x, y - 11, 22, 11, S[0], S[1], S[1]);
  for (const wx of [x + 2, x + 7, x + 14, x + 18]) { px(ctx, '#3a2a1a', wx, y - 9, 3, 6); px(ctx, PAL.glass, wx + 1, y - 8, 1, 5); px(ctx, '#3a2a1a', wx + 1, y - 10, 1, 1); }
  px(ctx, '#5a3418', x + 10, y - 7, 3, 7); px(ctx, '#8a5428', x + 11, y - 6, 1, 6);
  for (let i = 0; i < 7; i++) { const ins = Math.max(0, 3 - i); px(ctx, i % 3 === 2 ? R[2] : R[1], x - 1 + ins, y - 18 + i, 24 - ins * 2, 1); px(ctx, R[0], x - 1 + ins, y - 18 + i, 8, 1); }
  px(ctx, R[3], x - 1, y - 12, 24, 1);
  // Buch über der Tür
  px(ctx, '#8a2e24', x + 9, y - 16, 5, 4); px(ctx, '#c8453a', x + 9, y - 16, 2, 4); px(ctx, '#f4e4c4', x + 11, y - 16, 1, 4); px(ctx, '#ffd84a', x + 9, y - 14, 1, 1);
}
function bathhouse(ctx, x, y) {
  const [wl, wd] = PAL.wall, R = PAL.roofs.blue;
  px(ctx, wl, x, y - 8, 18, 8); px(ctx, wd, x + 16, y - 8, 2, 8);
  for (const bx of [x, x + 6, x + 12, x + 17]) px(ctx, PAL.beam, bx, y - 8, 1, 8);
  px(ctx, '#5a3418', x + 8, y - 6, 3, 6); px(ctx, '#7aa8e8', x + 2, y - 6, 3, 3); px(ctx, '#7aa8e8', x + 13, y - 6, 3, 3);
  // Kuppeldach
  for (let i = 0; i < 6; i++) {
    const half = Math.round(Math.sqrt(1 - ((5 - i) / 6) ** 2) * 10);
    px(ctx, i % 3 === 2 ? R[2] : R[1], x + 9 - half, y - 14 + i, half * 2, 1); px(ctx, R[0], x + 9 - half, y - 14 + i, Math.max(1, Math.round(half * 0.7)), 1);
  }
  px(ctx, R[3], x - 1, y - 9, 20, 1); px(ctx, '#ffd84a', x + 8, y - 16, 2, 2);
}
function statue(ctx, x, y) {
  const S = PAL.stone;
  px(ctx, S[1], x - 6, y - 4, 13, 4); px(ctx, S[0], x - 6, y - 4, 13, 1); px(ctx, S[2], x + 5, y - 4, 2, 4);
  px(ctx, S[1], x - 4, y - 8, 9, 4); px(ctx, S[0], x - 4, y - 8, 9, 1); px(ctx, S[2], x + 3, y - 8, 2, 4);
  px(ctx, '#c08a10', x - 1, y - 7, 3, 2);
  const G = ['#a8700e', '#e0a020', '#f4c22a', '#ffe680'];
  px(ctx, G[1], x - 3, y - 18, 7, 10); px(ctx, G[0], x + 2, y - 18, 2, 10); px(ctx, G[2], x - 3, y - 18, 2, 10);
  px(ctx, G[1], x - 5, y - 17, 2, 6); px(ctx, G[0], x + 4, y - 17, 2, 4);
  px(ctx, G[2], x - 2, y - 22, 4, 4); px(ctx, G[0], x + 1, y - 22, 1, 4);
  px(ctx, G[3], x - 2, y - 24, 4, 2); px(ctx, G[3], x - 2, y - 25, 1, 1); px(ctx, G[3], x, y - 25, 1, 1); px(ctx, G[3], x + 1, y - 25, 1, 1);
  px(ctx, '#e8343a', x, y - 24, 1, 1);
  px(ctx, G[0], x + 6, y - 24, 1, 10); px(ctx, G[3], x + 5, y - 26, 3, 2);
  px(ctx, G[3], x - 2, y - 16, 1, 4);
}
function aqueduct(ctx, x, y, w = 22) {
  const S = PAL.stone;
  bricks(ctx, x, y - 12, w, 12, S[0], S[1], S[2]);
  for (let ax = x + 2; ax + 4 <= x + w; ax += 7) {
    px(ctx, '#3a5a2a', ax, y - 7, 4, 7); px(ctx, '#3a5a2a', ax + 1, y - 8, 2, 1);
    px(ctx, PAL.grass[2], ax, y - 2, 4, 2);
  }
  px(ctx, PAL.water[0], x, y - 14, w, 2); px(ctx, PAL.water[2], x + 3, y - 14, 4, 1); px(ctx, PAL.water[2], x + 12, y - 14, 2, 1);
  px(ctx, S[2], x, y - 12, w, 1);
  px(ctx, PAL.water[1], x + w, y - 14, 1, 2); px(ctx, PAL.water[0], x + w, y - 12, 1, 4); px(ctx, PAL.water[2], x + w, y - 8, 1, 1);
}
function well(ctx, x, y) {
  const S = PAL.stone;
  px(ctx, S[1], x - 4, y - 4, 9, 4); px(ctx, S[0], x - 4, y - 4, 9, 1); px(ctx, S[2], x + 3, y - 4, 2, 4);
  px(ctx, PAL.water[0], x - 3, y - 5, 7, 1); px(ctx, PAL.water[2], x - 2, y - 5, 2, 1);
  px(ctx, PAL.wood[2], x - 4, y - 11, 1, 7); px(ctx, PAL.wood[2], x + 4, y - 11, 1, 7);
  for (let i = 0; i < 3; i++) px(ctx, PAL.roofs.red[i === 2 ? 2 : 1], x - 5 + i, y - 12 - i, 11 - i * 2, 1);
  px(ctx, PAL.wood[1], x, y - 9, 2, 2);
}
function guildSign(ctx, x, y) {
  px(ctx, PAL.wood[2], x, y - 3, 6, 1); px(ctx, '#3a3a3a', x + 1, y - 2, 1, 2); px(ctx, '#3a3a3a', x + 4, y - 2, 1, 2);
  px(ctx, PAL.wood[0], x, y, 6, 4); px(ctx, PAL.wood[2], x, y + 3, 6, 1);
}

// ---------- Zellen des Fürstentums (24x24, mit Platz nach oben) ----------
export const CELL = 24;
export const CELL_W = 36, CELL_H = 54, CELL_OX = 6, CELL_OY = 28; // Zelle beginnt bei (6, 28) im Sprite

function patch(ctx, x0, y0, x1, y1, rad, fn) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const cxr = x < x0 + rad ? x0 + rad : x > x1 - rad ? x1 - rad : x;
    const cyr = y < y0 + rad ? y0 + rad : y > y1 - rad ? y1 - rad : y;
    const d = Math.hypot(x - cxr, y - cyr);
    if (d > rad + 0.3) continue;
    const c = fn(x - x0, y - y0, d > rad - 1);
    if (c) px(ctx, c, x, y);
  }
}

const ROOF_OF = { saegewerk: 'brown', weberei: 'purple', ziegelei: 'red', giesserei: 'slate', handelshaus: 'blue', rathaus: 'blue' };

export function cellSprite(kind, v = 1) {
  const [c, g] = cv(CELL_W, CELL_H);
  const X = CELL_OX, Y = CELL_OY;
  const R = rng(kind.length * 97 + 13);
  // andere Bildversion (2 oder 3) dieses Objekts, falls gezeichnet
  const alt = v > 1 ? VARIANTS[v]?.[kind] : null;
  if (alt) {
    if (alt.ground) alt.ground(g, X, Y);
    g.drawImage(sprite(CELL_W, CELL_H, o => alt.obj(o, X, Y)), 0, 0);
    return c;
  }
  // Boden der Zelle (ohne Umriss)
  switch (kind) {
    case 'acker':
      patch(g, X + 1, Y + 2, X + 22, Y + 22, 3, (x, y, edge) => {
        if (edge) return '#a8741a';
        if (y % 3 === 0) return PAL.wheat[0];
        if ((x + Math.floor(y / 3) * 2) % 4 === 0) return PAL.wheat[2];
        return R() > 0.93 ? PAL.wheat[3] : PAL.wheat[1];
      });
      break;
    case 'weide':
      patch(g, X + 1, Y + 1, X + 22, Y + 22, 4, (x, y) => ((hash(x, y) % 17) === 0 ? '#5aaa36' : (hash(x + 3, y) % 23) === 0 ? '#a6e676' : '#84d454'));
      break;
    case 'gebirge':
      patch(g, X + 1, Y + 4, X + 22, Y + 22, 5, (x, y, edge) => (edge ? '#8a7656' : (hash(x, y) % 9 === 0 ? '#9c8a6a' : '#b6a482')));
      break;
    case 'huegel':
      patch(g, X + 1, Y + 2, X + 22, Y + 22, 4, (x, y, edge) => (edge ? PAL.clay[0] : (hash(x, y) % 7 === 0 ? PAL.clay[0] : hash(x, y) % 11 === 0 ? PAL.clay[2] : PAL.clay[1])));
      break;
    case 'gold':
      patch(g, X + 1, Y + 2, X + 22, Y + 22, 5, (x, y, edge) => (edge ? PAL.sand[2] : hash(x, y) % 9 === 0 ? PAL.sand[1] : PAL.sand[0]));
      patch(g, X + 5, Y + 7, X + 18, Y + 18, 5, (x, y, edge) => {
        if (edge) return '#ffffff';
        if ((y === 3 || y === 7) && (x + y) % 5 < 2) return PAL.water[2];
        return y < 2 ? PAL.water[1] : PAL.water[0];
      });
      break;
    case 'flotte_holz': case 'flotte_lehm': case 'flotte_wolle': case 'flotte_getreide': case 'flotte_erz': case 'flotte_gold':
      patch(g, X, Y + 3, X + 23, Y + 20, 5, (x, y, edge) => (edge ? PAL.sand[1] : (y === 6 || y === 12) && (x + y) % 6 < 2 ? PAL.water[2] : y < 3 ? PAL.water[1] : PAL.water[0]));
      break;
    case 'hafen':
      patch(g, X, Y + 1, X + 23, Y + 19, 4, (x, y, edge) => (edge ? PAL.sand[1] : (y === 5 || y === 10) && (x * 2 + y) % 7 < 2 ? PAL.water[2] : y < 3 ? PAL.water[1] : PAL.water[0]));
      break;
    case 'badhaus':
      patch(g, X + 2, Y + 15, X + 21, Y + 23, 2, (x, y, edge) => (edge ? PAL.stone[1] : y === 2 && x % 4 < 2 ? PAL.water[2] : PAL.water[1]));
      break;
    case 'settlement': case 'city':
      patch(g, X + 2, Y + 12, X + 21, Y + 23, 5, (x, y, edge) => (edge ? PAL.sand[2] : hash(x, y) % 8 === 0 ? PAL.sand[1] : PAL.sand[0]));
      break;
  }
  // Objekte auf eigener Ebene (bekommen den Umriss)
  const obj = sprite(CELL_W, CELL_H, o => {
    switch (kind) {
      case 'wald':
        treeRound(o, X + 6, Y + 12, 5); pine(o, X + 18, Y + 13, 15); treeRound(o, X + 11, Y + 23, 6); bush(o, X + 21, Y + 23, PAL.leaf, 2);
        break;
      case 'acker': scarecrow(o, X + 15, Y + 14); haystack(o, X + 20, Y + 24); break;
      case 'weide':
        fenceH(o, X + 1, X + 22, Y + 4); fenceV(o, X + 1, Y + 5, Y + 22); fenceV(o, X + 22, Y + 5, Y + 22);
        sheep(o, X + 9, Y + 13); sheep(o, X + 16, Y + 20); sheep(o, X + 6, Y + 22);
        break;
      case 'gebirge':
        peak(o, X + 8, Y + 18, 16, 8); peak(o, X + 17, Y + 20, 12, 6); mine(o, X + 13, Y + 23); rock(o, X + 3, Y + 23, 2);
        break;
      case 'huegel': claymound(o, X + 7, Y + 12, 5); claymound(o, X + 17, Y + 9, 4); brickstack(o, X + 11, Y + 22); break;
      case 'gold': nugget(o, X + 3, Y + 21); nugget(o, X + 19, Y + 6); nugget(o, X + 20, Y + 21); rock(o, X + 3, Y + 9, 2); break;
      case 'settlement':
        house(o, X, Y + 15, PAL.roofs.red, { w: 13 }); house(o, X + 11, Y + 22, PAL.roofs.blue, { w: 12 });
        chicken(o, X + 3, Y + 23); barrel(o, X + 19, Y + 12);
        break;
      case 'city': castle(o, X + 12, Y + 23); break;
      case 'muehle': windmill(o, X + 12, Y + 22); sacks(o, X + 18, Y + 24); break;
      case 'markt': stall(o, X, Y + 16, '#d8463a'); stall(o, X + 12, Y + 23, '#3e64d0'); villager(o, X + 6, Y + 24, '#8a50c8', '#2a1a10'); break;
      case 'ritter': tent(o, X + 7, Y + 16, '#d8463a', '#a83028'); knight(o, X + 17, Y + 23, '#3e64d0'); break;
      case 'lager': palisade(o, X + 1, X + 22, Y + 9); tent(o, X + 12, Y + 19, '#3e64d0', '#2a46a0'); palisade(o, X + 1, X + 7, Y + 24); palisade(o, X + 16, X + 22, Y + 24); break;
      case 'kloster': chapel(o, X + 2, Y + 20); hedge(o, X + 1, X + 22, Y + 25); break;
      case 'saegewerk': house(o, X + 1, Y + 17, PAL.roofs.brown, { w: 12 }); logs(o, X + 12, Y + 24); break;
      case 'weberei': house(o, X + 1, Y + 17, PAL.roofs.purple, { w: 12 }); woolbale(o, X + 13, Y + 24); break;
      case 'ziegelei': house(o, X + 1, Y + 16, PAL.roofs.red, { w: 12 }); kiln(o, X + 18, Y + 14); brickstack(o, X + 10, Y + 24); break;
      case 'giesserei': house(o, X + 1, Y + 16, PAL.roofs.slate, { w: 13 }); anvil(o, X + 17, Y + 24); nugget(o, X + 4, Y + 23); break;
      case 'handelshaus': house(o, X + 2, Y + 17, PAL.roofs.blue, { w: 16 }); crates(o, X + 2, Y + 25); barrel(o, X + 17, Y + 24); break;
      case 'rathaus': townhall(o, X + 12, Y + 23); break;
      case 'kapelle': smallChapel(o, X + 5, Y + 21); bush(o, X + 2, Y + 24, PAL.leaf, 2); break;
      case 'konrad': tent(o, X + 7, Y + 16, '#3e64d0', '#2a46a0'); knight(o, X + 17, Y + 23, '#3e64d0'); break;
      case 'hilde': tent(o, X + 7, Y + 16, '#8a50c8', '#6a38a0'); knight(o, X + 17, Y + 23, '#8a50c8'); break;
      case 'otto': tent(o, X + 7, Y + 16, '#2f8a5a', '#1e6a40'); knight(o, X + 17, Y + 23, '#2f8a5a'); break;
      case 'gunter': tent(o, X + 7, Y + 16, '#d8463a', '#a83028'); knight(o, X + 17, Y + 23, '#d8463a'); break;
      // Aktionskarten
      case 'sterndeuterin':
        figure(o, X + 8, Y + 22, { robe: '#3a3a9a', robeD: '#2a2a70', hat: 'pointed', hatC: '#3a3a9a', belt: '#ffd84a' });
        crystalTable(o, X + 13, Y + 22);
        break;
      case 'haendler':
        handcart(o, X + 1, Y + 22);
        figure(o, X + 18, Y + 23, { robe: '#3e8a3a', robeD: '#2a6a28', hat: 'cap', hatC: '#8a5a32', belt: '#6a3e1e' });
        break;
      case 'goldschmied':
        figure(o, X + 7, Y + 22, { robe: '#c8c4bc', robeD: '#9a968e', apron: '#8a5a32', hair: '#3a2414' });
        anvil(o, X + 15, Y + 22); px(o, '#ffd84a', X + 15, Y + 17, 3, 1); px(o, '#ffe680', X + 15, Y + 17, 1, 1);
        nugget(o, X + 19, Y + 24); nugget(o, X + 14, Y + 25);
        break;
      // Basis-Karten (Dezember 2026)
      case 'flotte_holz': case 'flotte_lehm': case 'flotte_wolle': case 'flotte_getreide': case 'flotte_erz': case 'flotte_gold': {
        const res = kind.slice(7);
        const sail = { holz: '#4f9a3a', lehm: '#c84a32', wolle: '#8a50c8', getreide: '#e4b22c', erz: '#555c6e', gold: '#f4c22a' }[res];
        ship(o, X + 7, Y + 17, sail);
        pierH(o, X + 11, X + 23, Y + 25);
        const cargo = { holz: () => logs(o, X + 14, Y + 22), lehm: () => brickstack(o, X + 14, Y + 22), wolle: () => woolbale(o, X + 13, Y + 22),
          getreide: () => sacks(o, X + 15, Y + 22), erz: () => { rock(o, X + 16, Y + 22, 2); rock(o, X + 20, Y + 22, 1); }, gold: () => chest(o, X + 14, Y + 22) }[res];
        cargo();
        break;
      }
      case 'schmiede':
        house(o, X + 1, Y + 16, PAL.roofs.slate, { w: 12 }); kiln(o, X + 18, Y + 15); anvil(o, X + 15, Y + 24);
        px(o, '#c8ccd6', X + 4, Y + 22, 1, 3); px(o, '#c8ccd6', X + 7, Y + 22, 1, 3); px(o, PAL.wood[2], X + 3, Y + 25, 6, 1);
        break;
      case 'till': tent(o, X + 5, Y + 15, '#9a7a4a', '#6e5430'); knight(o, X + 12, Y + 25, '#9a7a4a'); dummy(o, X + 21, Y + 23); break;
      case 'bertold': knightCamp(o, X, Y, '#2f8a5a', '#1e6a40'); break;
      case 'walburga': knightCamp(o, X, Y, '#e08a20', '#b06810'); banner(o, X + 1, Y + 25, '#e08a20'); break;
      case 'rosamund': tent(o, X + 7, Y + 16, '#e070a0', '#b04e7a'); knight(o, X + 17, Y + 23, '#e070a0');
        bush(o, X + 3, Y + 25, ['#2a6e2a', '#3c9234', '#e070a0', '#ffb0d0'], 2);
        break;
      case 'eckhard': flag(o, X, Y + 10, '#3e64d0'); haystack(o, X + 2, Y + 25); rider(o, X + 11, Y + 25, '#c8ccd6', '#3e64d0', { horse: '#e8e4dc', horseD: '#b8b4ac', mane: '#8a8680' }); break;
      case 'brandolf': banner(o, X - 2, Y + 25, '#a83028');
        rider(o, X + 11, Y + 25, '#ffd84a', '#a83028', { horse: '#3a3a44', horseD: '#24242c', mane: '#16161c', plume: '#ffffff', pennant: '#ffd84a' }); break;
      case 'badhaus': bathhouse(o, X + 3, Y + 14); steam(o, X + 4, Y + 3); steam(o, X + 18, Y + 4); break;
      case 'bibliothek': library(o, X + 1, Y + 21); break;
      case 'denkmal': statue(o, X + 12, Y + 22); bush(o, X + 3, Y + 24, PAL.leaf, 2); bush(o, X + 21, Y + 24, PAL.leaf, 2); break;
      case 'hafen': ship(o, X + 8, Y + 16, '#3e64d0'); pierH(o, X, X + 23, Y + 24); crane(o, X + 21, Y + 22); barrel(o, X + 1, Y + 22); crates(o, X + 9, Y + 27); break;
      case 'zunft': house(o, X, Y + 20, PAL.roofs.blue, { w: 18, wh: 9, rh: 9 }); guildSign(o, X + 18, Y + 12); coin(o, X + 21, Y + 14, 2); crates(o, X + 13, Y + 26); barrel(o, X + 1, Y + 25); break;
      case 'kirche': church(o, X + 1, Y + 22); break;
      case 'muenze': house(o, X + 1, Y + 18, PAL.roofs.red, { w: 14 }); coin(o, X + 19, Y + 9, 3); chest(o, X + 14, Y + 25); nugget(o, X + 3, Y + 24); break;
      case 'wasser': aqueduct(o, X, Y + 17, 16); well(o, X + 19, Y + 25); break;
      case 'alchimist':
        figure(o, X + 7, Y + 22, { robe: '#6a3a8a', robeD: '#4a2468', hat: 'pointed', hatC: '#6a3a8a', belt: '#ffd84a' });
        cauldron(o, X + 16, Y + 23); flask(o, X + 21, Y + 16, '#e04a8a');
        break;
      case 'bischof':
        figure(o, X + 10, Y + 23, { robe: '#f0ece0', robeD: '#c8c0b0', hat: 'mitre', belt: '#c8453a' });
        crozier(o, X + 15, Y + 23);
        break;
      case 'feuerteufel':
        flames(o, X + 4, Y + 24, 1.2); flames(o, X + 19, Y + 24, 1);
        figure(o, X + 11, Y + 22, { robe: '#c8301e', robeD: '#8a1c10', horns: true, hair: '#4a1008' });
        px(o, '#ffd84a', X + 11, Y + 10, 1, 1); px(o, '#ffd84a', X + 12, Y + 10, 1, 1);
        break;
      case 'karawane':
        donkey(o, X + 8, Y + 23);
        figure(o, X + 19, Y + 23, { robe: '#d8a040', robeD: '#a87420', hat: 'cap', hatC: '#c8453a', belt: '#6a3e1e' });
        break;
      case 'kraeuterhexe':
        figure(o, X + 9, Y + 22, { robe: '#3e7a3a', robeD: '#2a5a28', hat: 'pointed', hatC: '#2a3a2a', belt: '#b47ee2' });
        basket(o, X + 14, Y + 24); mushroom(o, X + 3, Y + 25); mushroom(o, X + 21, Y + 23);
        break;
      case 'raubzug':
        figure(o, X + 7, Y + 22, { robe: '#3a4a32', robeD: '#2a3824', hood: '#3a4a32', shadowFace: true });
        figure(o, X + 16, Y + 24, { robe: '#4a3a2a', robeD: '#34281c', hood: '#4a3a2a', shadowFace: true });
        px(o, '#e8d8b0', X + 19, Y + 13, 4, 5); px(o, '#c8b48a', X + 21, Y + 13, 2, 5); px(o, '#a8946a', X + 20, Y + 12, 2, 1);
        px(o, '#c8ccd6', X + 3, Y + 15, 1, 3); px(o, '#c08a10', X + 2, Y + 18, 3, 1);
        break;
      case 'schwarzritter':
        rider(o, X + 10, Y + 25, '#6a6a78', '#3a2a4a', { horse: '#2a2a30', horseD: '#18181c', mane: '#0e0e12', plume: '#8a50c8', pennant: '#8a50c8' });
        break;
      case 'kundschafter':
        pine(o, X + 19, Y + 22, 13);
        rock(o, X + 9, Y + 24, 3);
        figure(o, X + 9, Y + 19, { robe: '#5a8a3a', robeD: '#3e6a28', hat: 'cap', hatC: '#3e6a28', feather: '#e04a3a', belt: '#6a3e1e' });
        spyglass(o, X + 12, Y + 9);
        break;
      case 'spion':
        bush(o, X + 17, Y + 24, PAL.leaf, 3);
        figure(o, X + 9, Y + 23, { robe: '#4a4458', robeD: '#34303e', hood: '#4a4458', shadowFace: true });
        px(o, '#f4ecd8', X + 12, Y + 16, 3, 2); px(o, '#d8463a', X + 13, Y + 17, 1, 1);
        break;
      default: if (ROOF_OF[kind]) house(o, X + 4, Y + 20, PAL.roofs[ROOF_OF[kind]], { w: 15 });
    }
  });
  g.drawImage(obj, 0, 0);
  return c;
}

// ---------- Symbole für die Oberfläche (eigene Pixel-Icons) ----------
export function icon(name, size = 9) {
  return sprite(size + 2, size + 2, g => {
    const o = 1;
    switch (name) {
      case 'holz':
        for (const [lx, ly] of [[0, 4], [2, 1]]) {
          px(g, PAL.wood[1], o + lx, o + ly, 6, 3); px(g, PAL.wood[2], o + lx, o + ly + 2, 6, 1); px(g, PAL.wood[0], o + lx, o + ly, 6, 1);
          px(g, '#ecc890', o + lx + 5, o + ly, 2, 3); px(g, PAL.wood[1], o + lx + 6, o + ly + 1, 1, 1);
        }
        break;
      case 'lehm':
        px(g, '#c84a32', o, o + 2, 9, 6); px(g, '#e8704e', o, o + 2, 9, 1);
        px(g, '#f0d8b8', o, o + 4, 9, 1); px(g, '#f0d8b8', o + 4, o + 2, 1, 2); px(g, '#f0d8b8', o + 2, o + 5, 1, 3); px(g, '#f0d8b8', o + 7, o + 5, 1, 3);
        px(g, '#8e2e1e', o + 8, o + 2, 1, 6);
        break;
      case 'wolle':
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4.5);
          if (d <= 4.2) px(g, d > 2.8 && x + y > 8 ? '#cfd2de' : '#ffffff', o + x, o + y);
        }
        px(g, '#cfd2de', o + 2, o + 3, 3, 1); px(g, '#cfd2de', o + 4, o + 6, 3, 1);
        break;
      case 'getreide':
        for (const sx of [2, 4, 6]) {
          px(g, '#b88214', o + sx, o + 4, 1, 5);
          px(g, PAL.wheat[2], o + sx - 1, o + 1 + (sx === 4 ? -1 : 0), 2, 3); px(g, PAL.wheat[1], o + sx, o + 2 + (sx === 4 ? -1 : 0), 1, 2);
        }
        px(g, '#8a5a32', o + 2, o + 6, 5, 1);
        break;
      case 'erz':
        for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
          const d = Math.abs(x - 4) / 4.5 + Math.abs(y - 4.5) / 4;
          if (d <= 1) px(g, x + y < 6 ? '#c4c8d2' : x + y < 10 ? '#9298a6' : '#6a7080', o + x, o + y + 1);
        }
        px(g, '#7ad0ff', o + 3, o + 4, 1, 1); px(g, '#7ad0ff', o + 6, o + 6, 1, 1); px(g, '#ffffff', o + 2, o + 3, 1, 1);
        break;
      case 'gold':
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4);
          if (d <= 4.3) px(g, d > 3.3 ? '#c08a10' : x + y < 7 ? '#ffe680' : '#f4c22a', o + x, o + y);
        }
        px(g, '#c08a10', o + 4, o + 2, 1, 5); px(g, '#ffffff', o + 2, o + 2, 1, 1);
        break;
      case 'krone':
        px(g, '#f4c22a', o, o + 3, 9, 5); px(g, '#c08a10', o, o + 7, 9, 1);
        for (const sx of [0, 4, 8]) px(g, '#f4c22a', o + sx, o + 1, 1, 2);
        px(g, '#ffe680', o + 1, o + 3, 3, 1);
        px(g, '#e8343a', o + 4, o + 4, 1, 2); px(g, '#3e64d0', o + 2, o + 5, 1, 1); px(g, '#3e64d0', o + 6, o + 5, 1, 1);
        break;
      case 'schwert':
        for (let i = 0; i < 6; i++) px(g, i < 1 ? '#ffffff' : '#d6dae4', o + 7 - i, o + 1 + i, 1, 1);
        for (let i = 1; i < 6; i++) px(g, '#9aa0ae', o + 8 - i, o + 1 + i, 1, 1);
        px(g, '#c08a10', o + 1, o + 5, 4, 1); px(g, '#c08a10', o + 3, o + 3, 1, 4);
        px(g, '#6e4422', o + 1, o + 7, 2, 1); px(g, '#6e4422', o, o + 8, 1, 1);
        break;
      case 'handel':
        px(g, '#8a5a32', o + 4, o + 1, 1, 7); px(g, '#8a5a32', o + 2, o + 8, 5, 1); px(g, '#c08a10', o, o + 2, 9, 1);
        px(g, '#f4c22a', o, o + 5, 3, 1); px(g, '#f4c22a', o + 6, o + 4, 3, 1);
        px(g, '#c08a10', o, o + 3, 1, 2); px(g, '#c08a10', o + 2, o + 3, 1, 2); px(g, '#c08a10', o + 6, o + 3, 1, 1); px(g, '#c08a10', o + 8, o + 3, 1, 1);
        break;
      case 'wolke':
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          if (Math.hypot(x - 3, y - 4) <= 2.6 || Math.hypot(x - 6, y - 3.5) <= 2.4 || (y >= 4 && y <= 6 && x >= 1 && x <= 8)) px(g, y > 5 ? '#cfe0f2' : '#ffffff', o + x, o + y);
        }
        break;
      case 'mond':
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          if (Math.hypot(x - 4, y - 4) <= 4 && Math.hypot(x - 6, y - 3) > 3) px(g, x < 3 ? '#fff4c0' : '#f2d870', o + x, o + y);
        }
        break;
      case 'haken':
        px(g, '#4fb83a', o + 1, o + 4, 2, 2); px(g, '#4fb83a', o + 3, o + 6, 2, 2); for (let i = 0; i < 5; i++) px(g, '#4fb83a', o + 5 + i * 0.8, o + 5 - i, 2, 2);
        break;
      case 'pfeil':
        px(g, '#fff4d6', o + 1, o + 3, 5, 3); for (let i = 0; i < 5; i++) px(g, '#fff4d6', o + 5 + i, o + i, 1, 9 - 2 * i);
        break;
      case 'pfeilL':
        px(g, '#fff4d6', o + 3, o + 3, 5, 3); for (let i = 0; i < 5; i++) px(g, '#fff4d6', o + 3 - i, o + i, 1, 9 - 2 * i);
        break;
      case 'erneuern':
        // Kreispfeil (Aktualisieren): Ring mit Lücke rechts oben, Spitze zeigt im Uhrzeigersinn
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4), a = Math.atan2(y - 4, x - 4) * 180 / Math.PI;
          if (d >= 2.2 && d <= 4.3 && !(a >= -75 && a <= 5)) px(g, x + y > 9 ? '#e2c890' : '#fff4d6', o + x, o + y);
        }
        px(g, '#fff4d6', o + 5, o, 1, 5); px(g, '#fff4d6', o + 6, o + 1, 1, 3); px(g, '#fff4d6', o + 7, o + 2, 1, 1);
        break;
      case 'sonne':
        for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]]) px(g, '#f4a020', o + 4 + dx, o + 4 + dy, 1, 1);
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) px(g, x + y < 0 ? '#fff0a0' : '#ffd84a', o + 4 + x, o + 4 + y);
        break;
      case 'regen':
        for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
          if (Math.hypot(x - 3, y - 2.5) <= 2.4 || Math.hypot(x - 6, y - 2) <= 2.2 || (y >= 2 && y <= 4 && x >= 1 && x <= 8)) px(g, y > 3 ? '#a8b8cc' : '#e4ecf6', o + x, o + y);
        }
        for (const [x, y] of [[1, 6], [4, 7], [7, 6], [2, 8], [6, 8]]) px(g, '#4ea6ff', o + x, o + y, 1, 1);
        break;
      case 'sturm':
        px(g, '#a8c0dc', o, o + 1, 7, 1); px(g, '#a8c0dc', o + 7, o + 2, 1, 2); px(g, '#a8c0dc', o + 5, o + 3, 2, 1);
        px(g, '#e4ecf6', o + 1, o + 4, 8, 1); px(g, '#e4ecf6', o + 8, o + 5, 1, 1);
        px(g, '#a8c0dc', o, o + 7, 6, 1); px(g, '#a8c0dc', o + 6, o + 6, 1, 1);
        px(g, '#3e9a2e', o + 6, o + 8, 2, 1); px(g, '#3e9a2e', o + 2, o + 2, 2, 1);
        break;
      case 'fest':
        px(g, '#6e4422', o + 1, o, 1, 9);
        px(g, '#e04a3a', o + 2, o, 6, 2); px(g, '#ffd84a', o + 2, o + 2, 5, 2); px(g, '#3e64d0', o + 2, o + 4, 4, 1);
        px(g, '#ffffff', o + 2, o, 1, 1);
        break;
      case 'raeuber':
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.hypot(x - 4, y - 4.6) <= 4.4) px(g, '#3a4a32', o + x, o + y);
        px(g, '#f2c49c', o + 2, o + 3, 5, 5); px(g, '#dca880', o + 5, o + 3, 2, 5);
        px(g, '#20180f', o + 1, o + 4, 7, 2); px(g, '#ffffff', o + 3, o + 4, 1, 1); px(g, '#ffffff', o + 5, o + 4, 1, 1);
        px(g, '#9a5a3a', o + 3, o + 7, 3, 1);
        break;
      case 'turnier':
        for (let y = 0; y < 8; y++) { const half = y < 5 ? 3 : 3 - (y - 4); if (half > 0) { px(g, '#3e64d0', o + 4 - half, o + 1 + y, half * 2 + 1, 1); px(g, '#2a46a0', o + 5, o + 1 + y, half, 1); } }
        px(g, '#ffd84a', o + 4, o + 2, 1, 5); px(g, '#ffd84a', o + 2, o + 3, 5, 1);
        break;
      case 'lupe':
        for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const d = Math.hypot(x - 3, y - 3); if (d <= 3.2) px(g, d > 2.1 ? '#6e4422' : x + y < 5 ? '#e4f4ff' : '#9fd8f0', o + x, o + y); }
        for (let i = 0; i < 3; i++) px(g, '#6e4422', o + 6 + i, o + 6 + i, 2, 2);
        break;
      case 'buch':
        px(g, '#8a2e24', o, o + 1, 9, 8); px(g, '#c8453a', o + 1, o + 1, 7, 7);
        px(g, '#f4e4c4', o + 8, o + 2, 1, 6); px(g, '#ffd84a', o + 3, o + 3, 3, 1); px(g, '#ffd84a', o + 3, o + 5, 3, 1);
        px(g, '#e06a5a', o + 1, o + 1, 7, 1);
        break;
      case 'karte':
        px(g, '#2a46a0', o + 1, o, 7, 9); px(g, '#3e64d0', o + 2, o + 1, 5, 7); px(g, '#ffd84a', o + 4, o + 3, 1, 3); px(g, '#ffd84a', o + 3, o + 4, 3, 1);
        break;
      case 'tausch':
        // zwei Karten mit Pfeilen: eine geht, eine kommt
        px(g, '#2a46a0', o, o + 1, 5, 6); px(g, '#3e64d0', o + 1, o + 2, 3, 4);
        px(g, '#b8860e', o + 4, o + 3, 5, 6); px(g, '#ffd84a', o + 5, o + 4, 3, 4);
        px(g, '#fff4d6', o + 5, o, 3, 1); px(g, '#fff4d6', o + 7, o + 1, 1, 1);
        px(g, '#fff4d6', o + 1, o + 8, 3, 1); px(g, '#fff4d6', o + 1, o + 7, 1, 1);
        break;
      case 'stadt':
        px(g, PAL.stone[1], o, o + 4, 9, 5); px(g, PAL.stone[0], o + 3, o + 1, 3, 8);
        px(g, '#d8463a', o + 3, o, 3, 1); px(g, '#d8463a', o, o + 3, 2, 1); px(g, '#d8463a', o + 7, o + 3, 2, 1);
        px(g, '#2a1e14', o + 4, o + 6, 1, 3);
        break;
      case 'zahnrad': {
        // Zahnrad aus Eisen mit Loch in der Mitte (Einstellungen)
        const st = PAL.stone;
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4);
          const tooth = (x === 4 && (y === 0 || y === 8)) || (y === 4 && (x === 0 || x === 8)) || ((x === 1 || x === 7) && (y === 1 || y === 7));
          if (d <= 3.3 || tooth) px(g, d < 1.3 ? '#3a2414' : x + y < 7 ? st[0] : x + y < 10 ? st[1] : st[2], o + x, o + y);
        }
        break;
      }
      case 'feder':
        // Schreibfeder (Namen ändern)
        for (let i = 2; i < 8; i++) { px(g, '#ffffff', o + i - 1, o + 7 - i, 2, 1); if (i > 2 && i < 7) px(g, '#d0d6e4', o + i + 1, o + 8 - i, 1, 1); }
        for (let i = 0; i < 7; i++) px(g, '#8a5a32', o + 1 + i, o + 7 - i, 1, 1);
        px(g, '#3a2414', o, o + 8, 1, 1);
        break;
      case 'menue':
        // drei Holzleisten (Menü)
        for (const y of [1, 4, 7]) { px(g, '#fff4d6', o, o + y, 9, 1); px(g, '#d8c296', o, o + y + 1, 9, 1); }
        break;
      case 'schild':
        // Wappenschild (Schutz)
        for (let y = 0; y < 9; y++) {
          const half = y < 5 ? 4 : 4 - (y - 4);
          if (half <= 0) { px(g, '#a8b0c0', o + 4, o + y, 1, 1); continue; }
          px(g, '#a8b0c0', o + 4 - half, o + y, half * 2 + 1, 1); px(g, '#d6dae4', o + 4 - half, o + y, half, 1);
        }
        px(g, '#3e64d0', o + 3, o + 2, 3, 3); px(g, '#6c92f2', o + 3, o + 2, 1, 1);
        break;
      case 'hammer':
        for (let i = 0; i < 6; i++) px(g, '#8a5a32', o + 1 + i, o + 8 - i, 1, 1);
        px(g, '#8e929e', o + 4, o, 5, 3); px(g, '#c4c8d2', o + 4, o, 5, 1); px(g, '#62666f', o + 8, o, 1, 3);
        break;
      case 'kampf':
        // zwei gekreuzte Schwerter
        for (let i = 0; i < 7; i++) { px(g, '#d6dae4', o + 1 + i, o + i, 1, 1); px(g, '#d6dae4', o + 7 - i, o + i, 1, 1); }
        px(g, '#c08a10', o, o + 6, 3, 1); px(g, '#c08a10', o + 6, o + 6, 3, 1); px(g, '#6e4422', o, o + 8, 1, 1); px(g, '#6e4422', o + 8, o + 8, 1, 1);
        break;
      case 'schnee':
        for (let i = 0; i < 9; i++) { px(g, '#e4f4ff', o + 4, o + i, 1, 1); px(g, '#e4f4ff', o + i, o + 4, 1, 1); }
        for (let i = 1; i < 8; i++) { px(g, '#a8d0f0', o + i, o + i, 1, 1); px(g, '#a8d0f0', o + 8 - i, o + i, 1, 1); }
        px(g, '#ffffff', o + 4, o + 4, 1, 1);
        break;
      case 'seuche':
        // grüne Giftwolke mit Fläschchen
        for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
          if (Math.hypot(x - 3, y - 2.5) <= 2.4 || Math.hypot(x - 6, y - 2) <= 2.2) px(g, y > 2 ? '#6a9a3a' : '#9ad06a', o + x, o + y);
        }
        px(g, '#e4f4ff', o + 4, o + 5, 1, 1); px(g, '#7ac84a', o + 3, o + 6, 3, 3); px(g, '#b6ff8a', o + 3, o + 6, 1, 1);
        break;
      case 'trank': {
        // Zaubertrank im runden Glaskolben (Experimentell)
        px(g, '#8a5a2a', o + 3, o, 3, 1); px(g, '#b07a3e', o + 3, o, 2, 1);
        px(g, '#cfe8f0', o + 3, o + 1, 3, 2); px(g, '#ffffff', o + 3, o + 1, 1, 2);
        for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 2.6);
          if (d > 3.9) continue;
          const liquid = y >= 2;
          px(g, d > 3.0 ? '#5e86a0' : liquid ? (x + y < 6 ? '#b07ae0' : '#7a3ec8') : '#cfe8f0', o + x, o + 3 + y);
        }
        px(g, '#ffffff', o + 2, o + 4, 1, 1); px(g, '#e4c8ff', o + 3, o + 5, 1, 1); px(g, '#e4c8ff', o + 5, o + 6, 1, 1);
        px(g, '#7cf0a0', o + 7, o + 1, 1, 1); px(g, '#7cf0a0', o + 8, o, 1, 1);
        break;
      }
      case 'fortschritt':
        // Schriftrolle mit Feder
        px(g, '#f4e4c4', o + 1, o + 2, 7, 6); px(g, '#d8c296', o + 1, o + 7, 7, 1); px(g, '#c8a068', o, o + 1, 9, 1); px(g, '#c8a068', o, o + 8, 9, 1);
        px(g, '#8a6a4a', o + 2, o + 4, 4, 1); px(g, '#8a6a4a', o + 2, o + 6, 3, 1);
        px(g, '#3e64d0', o + 7, o, 2, 1); px(g, '#3e64d0', o + 6, o + 1, 2, 1); px(g, '#2a1a10', o + 5, o + 3, 1, 1);
        break;
      case 'auslage':
        // drei aufgefächerte Karten (offene Auslage)
        px(g, '#2a6e2a', o, o + 2, 4, 6); px(g, '#4f9a3a', o + 1, o + 3, 2, 4);
        px(g, '#a83028', o + 2, o + 1, 4, 7); px(g, '#c8453a', o + 3, o + 2, 2, 5);
        px(g, '#b8860e', o + 5, o, 4, 8); px(g, '#ffd84a', o + 6, o + 1, 2, 6);
        px(g, '#fff4d6', o + 6, o + 2, 1, 1);
        break;
    }
  });
}

// Kleine Bau-Symbole (16x16) für die Bauleiste
export function buildIcon(kind) {
  return sprite(20, 20, g => {
    if (kind === 'road') {
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const d = Math.abs((x - 10) - (y - 10) * 0.2);
        if (y > 2 && y < 18 && d < 4.5) px(g, d > 3.5 ? PAL.sand[2] : (hash(x, y) % 6 ? PAL.sand[0] : PAL.sand[1]), x, y);
      }
    } else if (kind === 'settlement') {
      house(g, 3, 18, PAL.roofs.red, { w: 13, chimney: true });
    } else if (kind === 'city') {
      const S = PAL.stone;
      bricks(g, 3, 9, 14, 9, S[0], S[2], S[1]); crenel(g, 3, 9, 14, S[0]);
      for (const tx of [4, 15]) { bricks(g, tx - 2, 6, 5, 12, S[0], S[2], S[1]); cone(g, tx, 6, 3, 5, PAL.roofs.red); }
      px(g, '#2a1e14', 9, 13, 3, 5);
    }
  });
}

// Wappen für den Spieler
export function crest(col = '#3e64d0', colD = '#2a46a0') {
  return sprite(20, 22, g => {
    for (let y = 0; y < 18; y++) {
      const half = y < 11 ? 8 : Math.round(8 - (y - 10) * 1.1);
      if (half <= 0) continue;
      px(g, col, 10 - half, 2 + y, half * 2, 1); px(g, colD, 10, 2 + y, half, 1);
      px(g, 'rgba(255,255,255,0.35)', 10 - half, 2 + y, 1, 1);
    }
    px(g, '#f4c22a', 5, 8, 10, 4); px(g, '#c08a10', 5, 11, 10, 1);
    for (const sx of [5, 9, 14]) px(g, '#f4c22a', sx, 6, 1, 2);
    px(g, '#e8343a', 9, 9, 2, 1);
  });
}

// Porträt des Räubers (für den Räuberüberfall)
export function robber() {
  const [c, g] = cv(30, 30);
  px(g, '#d8c0b0', 0, 0, 30, 30);
  for (let y = 0; y < 30; y += 2) px(g, '#e4cec0', 0, y, 30, 1);
  const p = sprite(30, 30, o => {
    px(o, '#3a4a32', 6, 21, 18, 9); px(o, '#2a3824', 15, 21, 9, 9); px(o, '#6e4422', 6, 25, 18, 2);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 18; x++) if (Math.hypot(x - 8.5, y - 9) <= 9) px(o, x > 10 ? '#2a3824' : '#3a4a32', 6 + x, 4 + y);
    px(o, '#f2c49c', 10, 11, 10, 10); px(o, '#dca880', 17, 11, 3, 10);
    px(o, '#20180f', 9, 13, 12, 4);
    px(o, '#ffffff', 12, 14, 2, 2); px(o, '#ffffff', 17, 14, 2, 2); px(o, '#20180f', 13, 15, 1, 1); px(o, '#20180f', 18, 15, 1, 1);
    px(o, '#8a6a52', 11, 19, 8, 2); px(o, '#5a3a22', 13, 19, 4, 1);
    px(o, '#c8ccd6', 24, 12, 1, 9); px(o, '#ffffff', 24, 12, 1, 3); px(o, '#c08a10', 22, 20, 5, 1); px(o, '#6e4422', 24, 21, 1, 3);
  });
  g.drawImage(p, 0, 0);
  return c;
}

// Rückseite der Ausbaukarten (für die Nachziehstapel)
export function cardBack() {
  return sprite(28, 38, g => {
    px(g, '#2a46a0', 0, 0, 28, 38); px(g, '#3e64d0', 2, 2, 24, 34);
    for (let y = 4; y < 34; y++) for (let x = 4; x < 24; x++) if ((x + y) % 4 === 0) px(g, '#4a74de', x, y);
    px(g, '#ffd84a', 2, 2, 24, 1); px(g, '#c08a10', 2, 35, 24, 1);
    for (let y = 0; y < 12; y++) { const half = y < 7 ? 6 : 6 - (y - 6); px(g, '#2a46a0', 14 - half - 1, 12 + y, half * 2 + 2, 1); px(g, '#f4c22a', 14 - half, 12 + y, half * 2, 1); }
    px(g, '#ffe680', 9, 13, 4, 1);
    for (const sx of [9, 13, 18]) px(g, '#f4c22a', sx, 9, 1, 3);
    px(g, '#e8343a', 13, 15, 2, 2);
  });
}

// Große Sonne und großer Mond für den Tageswechsel
export function bigSun() {
  return sprite(34, 34, g => {
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      for (let r = 12; r < 16; r++) px(g, a % 2 ? '#ffd84a' : '#f4a020', Math.round(17 + Math.cos(t) * r), Math.round(17 + Math.sin(t) * r), 1, 1);
    }
    for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) {
      const d = Math.hypot(x - 16.5, y - 16.5);
      if (d <= 9.6) px(g, Math.hypot(x - 13, y - 13) < 4.5 ? '#fff6c0' : d > 8.2 ? '#f4a020' : '#ffd84a', x, y);
    }
  }, '#a8600e');
}
export function bigMoon() {
  return sprite(30, 30, g => {
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
      if (Math.hypot(x - 14.5, y - 14.5) <= 11 && Math.hypot(x - 20, y - 10) > 9) px(g, x < 9 ? '#fff6d0' : '#f2dc84', x, y);
    }
    px(g, '#d8c068', 8, 17, 2, 2); px(g, '#d8c068', 12, 22, 3, 2); px(g, '#d8c068', 6, 11, 2, 1);
  }, '#7a6a2a');
}

// Porträt des Herolds für das Ereignis-Fenster
export function herald() {
  const [c, g] = cv(30, 30);
  px(g, '#b8cce6', 0, 0, 30, 30);
  for (let y = 0; y < 30; y += 2) px(g, '#c6d6ec', 0, y, 30, 1);
  const p = sprite(30, 30, o => {
    px(o, '#c8453a', 7, 22, 16, 8); px(o, '#a8302a', 15, 22, 8, 8); px(o, '#f4c22a', 13, 22, 4, 8);
    px(o, '#ffffff', 10, 21, 10, 2);
    px(o, '#f2c49c', 10, 11, 10, 10); px(o, '#dca880', 17, 11, 3, 10);
    px(o, '#2a1a10', 12, 15, 2, 2); px(o, '#2a1a10', 17, 15, 2, 2); px(o, '#ffffff', 12, 15, 1, 1); px(o, '#ffffff', 17, 15, 1, 1);
    px(o, '#e8907a', 11, 18, 2, 1); px(o, '#e8907a', 18, 18, 2, 1); px(o, '#9a5a3a', 14, 19, 3, 1);
    px(o, '#6a3e1e', 9, 11, 2, 7); px(o, '#6a3e1e', 19, 11, 2, 7);
    px(o, '#3e64d0', 7, 8, 16, 4); px(o, '#2a46a0', 15, 8, 8, 4); px(o, '#3e64d0', 9, 5, 12, 3); px(o, '#6c92f2', 9, 5, 5, 1);
    px(o, '#f4c22a', 7, 11, 16, 1);
    for (let i = 0; i < 7; i++) px(o, i < 4 ? '#ffffff' : '#e8e0d0', 21 + Math.round(i * 0.6), 6 - i, 2, 1);
  });
  g.drawImage(p, 0, 0);
  return c;
}

export { OUT };

// Bausteine auch für die weiteren Bildversionen (variants.js)
export {
  patch, bricks, crenel, hedge, crystalTable, handcart, spyglass, cauldron, flask, flames, donkey, basket, mushroom,
  crozier, ship, crane, pierH, coin, chest, steam, dummy, banner, church, library, bathhouse, statue, aqueduct, well, guildSign,
};
