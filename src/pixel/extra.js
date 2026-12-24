// Neue Pixel-Grafiken für die Bausteine der Spielart „Experimentell“ (siehe EXPERIMENTELL.md):
// Burg, Burg-Ausbauten, Riesenbaum, Räuberlager, Drache, Computer-Gegner, neue Symbole,
// und die Färbung der Welt nach Jahreszeiten.
// Gleicher Stil wie sprites.js: von oben, kleine Pixel, dunkler Umriss (sprite() setzt ihn).
import { px, hash, sprite, cv, hexRgb, OUT } from './core.js';
import { LOOK, mixHex, lookCache } from './look.js';
import * as S from './sprites.js';

const { PAL } = S;
const C = S.CELL, X = S.CELL_OX, Y = S.CELL_OY; // Zelle beginnt bei (6, 28) im 36 × 54 großen Bild

// ---------- Burg (eine Stufe über der Stadt) ----------
function bigCastle(o, x0, y0, flagCol = '#ffd84a') {
  const St = PAL.stone, R = PAL.roofs.red, B = PAL.roofs.blue;
  // hintere Mauer und Türme
  S.bricks(o, x0 + 1, y0 + 6, 22, 8, St[1], St[2], St[2]); S.crenel(o, x0 + 1, y0 + 6, 22, St[1]);
  for (const tx of [x0 + 2, x0 + 21]) {
    S.bricks(o, tx - 3, y0 + 1, 7, 13, St[0], St[2], St[1]);
    px(o, '#2a1e14', tx, y0 + 5, 1, 3);
    S.cone(o, tx, y0 + 1, 4, 8, R);
  }
  // Bergfried in der Mitte mit blauem Dach und goldener Fahne
  S.bricks(o, x0 + 7, y0 - 5, 11, 19, St[0], St[2], St[1]); S.crenel(o, x0 + 7, y0 - 5, 11, St[0]);
  px(o, '#2a1e14', x0 + 11, y0 - 1, 3, 4); px(o, '#ffd76a', x0 + 12, y0, 1, 2);
  px(o, '#2a1e14', x0 + 9, y0 + 6, 1, 2); px(o, '#2a1e14', x0 + 15, y0 + 6, 1, 2);
  S.cone(o, x0 + 12, y0 - 7, 6, 10, B);
  S.flag(o, x0 + 12, y0 - 23, flagCol);
  // vordere Mauer mit Tor
  S.bricks(o, x0, y0 + 15, 25, 9, St[0], St[2], St[1]); S.crenel(o, x0, y0 + 15, 25, St[0]);
  px(o, '#2a1e14', x0 + 10, y0 + 18, 5, 6); px(o, '#2a1e14', x0 + 11, y0 + 17, 3, 1);
  for (let i = 10; i <= 14; i += 2) px(o, '#7a6a5a', x0 + i, y0 + 18, 1, 6);
  px(o, '#7a6a5a', x0 + 10, y0 + 20, 5, 1);
  // Banner an der Mauer
  for (const bx of [x0 + 5, x0 + 18]) { px(o, '#8a50c8', bx, y0 + 17, 2, 5); px(o, '#ffd84a', bx, y0 + 18, 2, 1); px(o, '#8a50c8', bx, y0 + 22, 1, 1); }
  // vordere Ecktürme
  for (const tx of [x0 + 1, x0 + 23]) {
    S.bricks(o, tx - 3, y0 + 11, 7, 13, St[0], St[2], St[1]); S.crenel(o, tx - 3, y0 + 11, 7, St[0]);
    px(o, '#2a1e14', tx, y0 + 15, 1, 3);
  }
}

// ---------- Burg-Ausbauten ----------
function keepTower(o, cx, y) {
  const St = PAL.stone;
  S.bricks(o, cx - 5, y - 30, 11, 30, St[0], St[2], St[1]); S.crenel(o, cx - 6, y - 30, 13, St[0]);
  px(o, St[1], cx - 6, y - 31, 13, 1);
  for (const yy of [y - 25, y - 17, y - 9]) { px(o, '#2a1e14', cx - 1, yy, 2, 4); px(o, '#ffd76a', cx - 1, yy + 1, 1, 2); }
  px(o, '#5a3418', cx - 2, y - 5, 4, 5); px(o, '#8a5428', cx - 1, y - 4, 2, 4);
  S.flag(o, cx, y - 40, '#8a50c8');
}
function throneHall(o, x, y) {
  const St = PAL.stone, R = PAL.roofs.purple;
  S.bricks(o, x, y - 11, 24, 11, St[0], St[1], St[1]);
  for (const wx of [x + 2, x + 8, x + 15, x + 20]) { px(o, '#3a2a1a', wx, y - 9, 3, 6); px(o, '#ffd76a', wx + 1, y - 8, 1, 5); px(o, '#3a2a1a', wx + 1, y - 10, 1, 1); }
  px(o, '#5a3418', x + 11, y - 8, 3, 8); px(o, '#c8453a', x + 12, y - 7, 1, 7);
  for (let i = 0; i < 8; i++) { const ins = Math.max(0, 3 - i); px(o, R[1], x - 1 + ins, y - 19 + i, 26 - ins * 2, 1); px(o, R[0], x - 1 + ins, y - 19 + i, 8, 1); }
  px(o, R[3], x - 1, y - 12, 26, 1);
  // goldene Krone auf dem Giebel
  px(o, '#f4c22a', x + 10, y - 23, 5, 3); px(o, '#ffe680', x + 10, y - 24, 1, 1); px(o, '#ffe680', x + 12, y - 25, 1, 2); px(o, '#ffe680', x + 14, y - 24, 1, 1);
  px(o, '#e8343a', x + 12, y - 22, 1, 1);
  S.banner(o, x + 1, y, '#8a50c8'); S.banner(o, x + 21, y, '#8a50c8');
}
function moatGate(o, cx, y) {
  const St = PAL.stone, W = PAL.wood;
  S.bricks(o, cx - 7, y - 14, 15, 8, St[0], St[2], St[1]); S.crenel(o, cx - 7, y - 14, 15, St[0]);
  for (const tx of [cx - 7, cx + 6]) { S.bricks(o, tx - 1, y - 19, 4, 13, St[0], St[2], St[1]); S.cone(o, tx + 1, y - 19, 3, 6, PAL.roofs.slate); }
  px(o, '#2a1e14', cx - 2, y - 11, 5, 5);
  // Zugbrücke über dem Wasser
  px(o, W[1], cx - 2, y - 6, 5, 7); px(o, W[0], cx - 2, y - 6, 5, 1);
  for (let i = 0; i < 7; i += 2) px(o, W[2], cx - 2, y - 6 + i, 5, 1);
  px(o, '#5a5a66', cx - 3, y - 12, 1, 6); px(o, '#5a5a66', cx + 3, y - 12, 1, 6);
}
function tiltYard(o, x, y) {
  // Tribüne mit gestreiftem Dach
  px(o, PAL.wood[1], x + 1, y - 22, 22, 4); px(o, PAL.wood[2], x + 1, y - 19, 22, 1);
  for (let i = 0; i < 22; i++) px(o, Math.floor(i / 3) % 2 ? '#e04a3a' : '#fff4d6', x + 1 + i, y - 26, 1, 3);
  for (const fx of [x + 3, x + 9, x + 15, x + 20]) S.villager(o, fx, y - 22, ['#3e64d0', '#e0a020', '#4f9a3a', '#8a50c8'][(fx - x) % 4], '#6a3e1e');
  // Schranke in der Mitte, zwei Ritter zu Pferd
  px(o, '#c08a10', x + 1, y - 9, 22, 1); px(o, '#fff4d6', x + 1, y - 10, 22, 1);
  for (let i = 2; i < 22; i += 5) px(o, '#8a5a32', x + i, y - 10, 1, 4);
  S.rider(o, x + 6, y - 2, '#c8ccd6', '#3e64d0', { plume: '#ffd84a' });
  S.rider(o, x + 17, y + 0, '#c8ccd6', '#d8463a', { plume: '#ffffff', pennant: '#d8463a' });
}
function castleKitchen(o, x, y) {
  const St = PAL.stone;
  S.bricks(o, x, y - 10, 16, 10, St[1], St[2], St[2]);
  for (let i = 0; i < 6; i++) { const ins = Math.max(0, 2 - i); px(o, i % 3 === 2 ? PAL.roofs.brown[2] : PAL.roofs.brown[1], x - 1 + ins, y - 16 + i, 18 - ins * 2, 1); }
  px(o, PAL.roofs.brown[3], x - 1, y - 11, 18, 1);
  // großer Schornstein mit Rauch
  S.bricks(o, x + 11, y - 22, 4, 9, St[0], St[2], St[1]); px(o, '#3a3a3a', x + 11, y - 22, 4, 1);
  S.steam(o, x + 12, y - 24); S.steam(o, x + 14, y - 29);
  px(o, '#5a3418', x + 3, y - 7, 4, 7); px(o, '#f08a20', x + 4, y - 5, 2, 3); px(o, '#ffd84a', x + 4, y - 4, 1, 1);
  S.cauldron(o, x + 20, y + 1); S.sacks(o, x + 23, y - 9);
}

// ---------- Riesenbaum (Fund im wachsenden Tal) ----------
function giantTree(o, cx, y) {
  px(o, PAL.trunk, cx - 3, y - 12, 7, 12); px(o, PAL.trunkD, cx + 2, y - 12, 2, 12);
  px(o, PAL.trunk, cx - 6, y - 2, 4, 2); px(o, PAL.trunk, cx + 4, y - 2, 4, 2);
  px(o, '#5a3418', cx, y - 7, 2, 3); // Astloch
  const L = PAL.leaf;
  const blobs = [[cx, y - 24, 11], [cx - 8, y - 18, 7], [cx + 8, y - 18, 7], [cx - 4, y - 30, 7], [cx + 5, y - 29, 7]];
  for (let yy = y - 40; yy < y - 9; yy++) for (let xx = cx - 16; xx <= cx + 16; xx++) {
    const inside = blobs.some(([bx, by, r]) => (xx - bx) ** 2 + (yy - by) ** 2 <= r * r);
    if (!inside) continue;
    const lit = blobs.some(([bx, by, r]) => (xx - bx + 3) ** 2 + (yy - by + 3) ** 2 <= (r - 2) ** 2);
    const h = hash(xx, yy);
    px(o, lit ? (h % 7 === 0 ? L[3] : L[2]) : (h % 5 === 0 ? L[0] : L[1]), xx, yy);
  }
  // goldene Äpfel und eine Laterne
  for (const [ax, ay] of [[cx - 6, y - 22], [cx + 5, y - 26], [cx + 9, y - 17], [cx - 2, y - 31]]) { px(o, '#ffd84a', ax, ay, 2, 2); px(o, '#fff6c0', ax, ay, 1, 1); }
}

// ---------- Räuberlager (verdeckt ein ganzes Gebiet) ----------
export function robberCamp(w, h) {
  return sprite(w, h, o => {
    // Palisade rundherum (oben hinter allem)
    for (let x = 3; x < w - 3; x += 3) { px(o, PAL.wood[2], x, 10, 2, 6); px(o, PAL.wood[0], x, 9, 1, 1); }
    // Zelte in gedeckten Farben
    S.tent(o, Math.round(w * 0.24), Math.round(h * 0.42), '#5a5a3a', '#3a3a24');
    S.tent(o, Math.round(w * 0.56), Math.round(h * 0.36), '#6a3a2a', '#4a2414');
    S.tent(o, Math.round(w * 0.8), Math.round(h * 0.5), '#4a4a5a', '#2a2a36');
    S.logs(o, Math.round(w * 0.08), Math.round(h * 0.62));
    S.sacks(o, Math.round(w * 0.72), Math.round(h * 0.7));
    S.barrel(o, Math.round(w * 0.86), Math.round(h * 0.72));
    // Beute: kleine offene Truhe mit Gold
    const cx = Math.round(w * 0.3), cy = Math.round(h * 0.7);
    px(o, '#6e4422', cx, cy, 8, 5); px(o, '#9a6838', cx, cy, 8, 1); px(o, '#f4c22a', cx + 1, cy - 2, 6, 2); px(o, '#ffe680', cx + 2, cy - 2, 2, 1);
    // Lagerfeuer
    const fx = Math.round(w * 0.52), fy = Math.round(h * 0.66);
    px(o, '#6e4422', fx - 4, fy, 9, 2); px(o, '#8a8a92', fx - 5, fy + 1, 1, 1); px(o, '#8a8a92', fx + 5, fy + 1, 1, 1);
    px(o, '#f08a20', fx - 2, fy - 3, 5, 3); px(o, '#ffd84a', fx - 1, fy - 5, 3, 4); px(o, '#fff6c0', fx, fy - 4, 1, 2);
    // Räuber mit Kapuze ums Feuer
    for (const [rx, ry] of [[fx - 10, fy + 3], [fx + 10, fy + 2], [fx + 1, fy + 9]]) {
      px(o, '#3a4a32', rx - 2, ry - 7, 5, 7); px(o, '#2a3824', rx + 1, ry - 7, 2, 7);
      px(o, '#3a4a32', rx - 2, ry - 9, 5, 2); px(o, '#f2c49c', rx - 1, ry - 7, 3, 2); px(o, '#20180f', rx - 1, ry - 7, 3, 1);
      px(o, '#8a5a32', rx + 3, ry - 8, 1, 7); px(o, '#c4c8d2', rx + 3, ry - 9, 1, 1);
    }
    // vordere Palisade mit Tor
    for (let x = 3; x < w - 3; x += 3) { if (Math.abs(x - w / 2) < 6) continue; px(o, PAL.wood[1], x, h - 8, 2, 7); px(o, PAL.wood[0], x, h - 9, 1, 1); }
  });
}

// ---------- Bilder für Felder (gleiches Format wie S.cellSprite) ----------
export const EXTRA_KINDS = new Set(['castle', 'tree', 'bergfried', 'thronsaal', 'burggraben', 'turnierplatz', 'burgkueche']);
export function cellSprite(kind) {
  const [c, g] = cv(S.CELL_W, S.CELL_H);
  // Boden der Zelle (ohne Umriss)
  if (kind === 'castle') S.patch(g, X, Y + 10, X + 23, Y + 23, 5, (x, y, e) => (e ? PAL.sand[2] : hash(x, y) % 8 === 0 ? PAL.sand[1] : PAL.sand[0]));
  if (kind === 'burggraben') {
    S.patch(g, X, Y + 6, X + 23, Y + 23, 6, (x, y, e) => (e ? PAL.stone[2] : (y === 6 || y === 11) && (x + y) % 6 < 2 ? PAL.water[2] : y < 3 ? PAL.water[1] : PAL.water[0]));
  }
  if (kind === 'turnierplatz') S.patch(g, X, Y + 8, X + 23, Y + 23, 3, (x, y, e) => (e ? PAL.sand[2] : hash(x, y) % 9 === 0 ? PAL.sand[1] : PAL.sand[0]));
  if (kind === 'tree') S.patch(g, X + 2, Y + 16, X + 21, Y + 23, 4, (x, y) => (hash(x, y) % 6 === 0 ? '#3c8a2c' : '#479a2b'));
  const obj = sprite(S.CELL_W, S.CELL_H, o => {
    switch (kind) {
      case 'castle': bigCastle(o, X, Y); break;
      case 'tree': giantTree(o, X + 12, Y + 23); break;
      case 'bergfried': keepTower(o, X + 12, Y + 23); S.barrel(o, X + 21, Y + 22); break;
      case 'thronsaal': throneHall(o, X, Y + 22); break;
      case 'burggraben': moatGate(o, X + 12, Y + 20); break;
      case 'turnierplatz': tiltYard(o, X, Y + 22); break;
      case 'burgkueche': castleKitchen(o, X + 1, Y + 20); break;
    }
  });
  g.drawImage(obj, 0, 0);
  return c;
}

// ---------- Drache „Glutwurm“ ----------
const DR = ['#7a1c12', '#b8321e', '#e05a2a', '#f4a03a']; // dunkel bis hell
const GOLD = ['#a8700e', '#e0a020', '#f4c22a', '#ffe680'];
// Kopf für die Drachenleiste. state: 0 = schläft, 1 = ein Auge offen, 2 = Rauch aus den Nüstern
export function dragonHead(state) {
  return sprite(18, 14, o => {
    // Hals und Kopf
    for (let y = 0; y < 7; y++) for (let x = 0; x < 12; x++) if ((x - 6) ** 2 / 36 + (y - 3.5) ** 2 / 12 <= 1) px(o, y < 3 ? DR[2] : DR[1], 2 + x, 5 + y);
    px(o, DR[1], 12, 7, 4, 4); px(o, DR[2], 12, 7, 4, 1); // Schnauze
    px(o, GOLD[2], 4, 3, 2, 3); px(o, GOLD[3], 4, 3, 1, 1); px(o, GOLD[2], 8, 2, 2, 4); px(o, GOLD[3], 8, 2, 1, 1); // Hörner
    for (let x = 3; x < 12; x += 2) px(o, GOLD[1], x, 11, 1, 1); // Bauchschuppen
    if (state === 0) px(o, '#3a0e08', 9, 7, 3, 1);
    else { px(o, '#ffe680', 9, 6, 3, 2); px(o, '#20180f', 10, 6, 1, 2); }
    px(o, '#3a0e08', 15, 8, 1, 1);
    if (state === 2) { px(o, '#c8c8d0', 16, 5, 2, 2); px(o, '#e8e8f0', 15, 3, 2, 1); px(o, '#f08a20', 16, 9, 2, 1); }
  });
}
// Punkt in Vieleck (für Flügel und Sterne)
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function fillPoly(o, pts, col) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++)
      if (inPoly(x + 0.5, y + 0.5, pts)) px(o, typeof col === 'function' ? col(x, y) : col, x, y);
}
function line(o, x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let t = 0; t <= n; t++) px(o, col, Math.round(x0 + ((x1 - x0) * t) / n), Math.round(y0 + ((y1 - y0) * t) / n), w, w);
}
// Großer fliegender Drache für den Angriff (76 × 46), fliegt nach rechts. frame 0: Flügel oben, 1: unten
export function dragonBig(frame = 0) {
  return sprite(76, 46, o => {
    const up = frame % 2 === 0;
    // Flügel: Schulter, Fingerspitzen, Hinterkante mit Bögen
    const wing = (sx, sy, dir, far) => {
      const tips = up ? [[sx - 2, sy - 20], [sx - 12, sy - 21], [sx - 22, sy - 16], [sx - 28, sy - 8]] : [[sx - 4, sy + 18], [sx - 13, sy + 20], [sx - 22, sy + 16], [sx - 27, sy + 9]];
      const back = [[sx - 20, sy + (up ? -2 : 2)], [sx - 12, sy + (up ? -3 : 4)], [sx - 6, sy + (up ? 0 : 3)]];
      const pts = [[sx, sy], ...tips, ...back];
      fillPoly(o, pts, (x, y) => {
        const shade = far ? DR[0] : (up ? y < sy - 12 : y > sy + 10) ? DR[3] : DR[2];
        return shade;
      });
      for (const [tx, ty] of tips) line(o, sx, sy, tx, ty, far ? '#5a1008' : DR[0]);
      line(o, sx, sy, tips[0][0], tips[0][1], far ? DR[1] : GOLD[1]);
    };
    wing(40, 22, 1, true);   // hinterer Flügel (dunkel)
    // Schwanz in Wellen mit Spitze
    for (let t = 0; t <= 22; t++) {
      const x = 24 - t, y = 27 + Math.round(Math.sin(t / 4) * 3), w = t < 8 ? 3 : t < 16 ? 2 : 1;
      px(o, DR[1], x, y - 1, 2, w); if (t % 3 === 0) px(o, GOLD[2], x, y - 2, 1, 1);
    }
    fillPoly(o, [[0, 29], [4, 25], [5, 32]], GOLD[2]);
    // Körper (oben rot, Bauch gold mit Schuppen)
    for (let y = 19; y <= 32; y++) for (let x = 20; x <= 48; x++) {
      const e = (x - 34) ** 2 / 196 + (y - 26) ** 2 / 36;
      if (e > 1) continue;
      const belly = y >= 28;
      px(o, belly ? ((x + y) % 3 ? GOLD[1] : GOLD[0]) : y <= 21 ? DR[2] : DR[1], x, y);
    }
    for (let x = 24; x <= 44; x += 3) px(o, GOLD[2], x, 19 + (x % 2), 2, 1); // Rückenzacken
    // Beine
    px(o, DR[0], 28, 31, 3, 4); px(o, '#f4e4c4', 28, 35, 1, 1); px(o, '#f4e4c4', 30, 35, 1, 1);
    px(o, DR[0], 40, 31, 3, 3); px(o, '#f4e4c4', 40, 34, 1, 1); px(o, '#f4e4c4', 42, 34, 1, 1);
    // Hals hinauf zum Kopf
    for (let t = 0; t <= 10; t++) { const x = 46 + t, y = 23 - Math.round(t * 0.8); px(o, DR[1], x, y - 2, 3, 5); px(o, GOLD[1], x, y + 2, 3, 1); }
    // Kopf mit Schnauze, Hörnern, Auge und Feuer
    fillPoly(o, [[55, 10], [63, 10], [70, 13], [70, 17], [62, 18], [55, 17]], (x, y) => (y < 13 ? DR[2] : DR[1]));
    px(o, '#3a0e08', 69, 14, 1, 1);
    line(o, 57, 10, 54, 5, GOLD[2]); line(o, 60, 10, 59, 5, GOLD[2]); px(o, GOLD[3], 54, 5, 1, 1); px(o, GOLD[3], 59, 5, 1, 1);
    px(o, '#ffe680', 61, 12, 2, 2); px(o, '#20180f', 62, 12, 1, 2);
    px(o, '#fff4d6', 64, 17, 1, 1); px(o, '#fff4d6', 67, 17, 1, 1); // Zähne
    fillPoly(o, [[70, 15], [75, 13], [74, 16], [76, 18], [70, 17]], (x, y) => (x > 73 ? '#ffd84a' : '#f08a20'));
    wing(38, 21, 1, false);  // vorderer Flügel
  });
}
// Schatten des Drachen (zieht beim Angriff über das Tal)
export function dragonShadow() {
  const src = dragonBig(0);
  const [c, g] = cv(src.width, src.height);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = 'rgba(20,10,10,0.35)';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------- Computer-Gegner: Porträts und Wappen ----------
export const BOT_COLORS = { easy: ['#e0a020', '#a8700e'], medium: ['#4f9a3a', '#2f6a2a'], hard: ['#4a4a5a', '#2a2a36'] };
export function botPortrait(level) {
  const [c, g] = cv(30, 30);
  const bg = { easy: ['#f4e2a8', '#f8eabc'], medium: ['#c8e4b0', '#d6ecc2'], hard: ['#d8b0a8', '#e2c0b8'] }[level];
  px(g, bg[0], 0, 0, 30, 30);
  for (let y = 0; y < 30; y += 2) px(g, bg[1], 0, y, 30, 1);
  const p = sprite(30, 30, o => {
    const skin = '#f2c49c', skinD = '#dca880';
    if (level === 'easy') {
      // Müllerin Grete: weißes Kopftuch, Schürze, Mehl auf der Wange
      px(o, '#c8763a', 7, 22, 16, 8); px(o, '#ffffff', 11, 22, 8, 8); px(o, '#e8e0d0', 15, 22, 4, 8);
      px(o, skin, 10, 11, 10, 10); px(o, skinD, 17, 11, 3, 10);
      px(o, '#2a1a10', 12, 15, 2, 2); px(o, '#2a1a10', 17, 15, 2, 2); px(o, '#ffffff', 12, 15, 1, 1); px(o, '#ffffff', 17, 15, 1, 1);
      px(o, '#f08a7a', 11, 18, 2, 1); px(o, '#f08a7a', 18, 18, 2, 1); px(o, '#9a5a3a', 14, 19, 3, 1);
      px(o, '#ffffff', 12, 18, 1, 1); // Mehl
      px(o, '#ffffff', 8, 7, 14, 5); px(o, '#e8e0d0', 16, 7, 6, 5); px(o, '#ffffff', 8, 11, 2, 8); px(o, '#e8e0d0', 20, 11, 2, 8);
      px(o, '#d8463a', 8, 10, 14, 1); px(o, '#a06a3a', 9, 12, 1, 3); px(o, '#a06a3a', 20, 12, 1, 3);
    } else if (level === 'medium') {
      // Kaufherr Anselm: Pelzmütze, grüner Mantel, goldene Kette, Schnurrbart
      px(o, '#3c7a2c', 6, 22, 18, 8); px(o, '#2a5a1e', 15, 22, 9, 8); px(o, '#c89058', 6, 22, 3, 8); px(o, '#c89058', 21, 22, 3, 8);
      for (let i = 0; i < 7; i++) px(o, '#f4c22a', 11 + i, 23 + Math.round(Math.sin(i / 2) * 1.5), 1, 1);
      px(o, '#f4c22a', 14, 25, 2, 2);
      px(o, skin, 10, 11, 10, 10); px(o, skinD, 17, 11, 3, 10);
      px(o, '#2a1a10', 12, 15, 2, 1); px(o, '#2a1a10', 17, 15, 2, 1);
      px(o, '#6a3e1e', 11, 18, 8, 2); px(o, '#6a3e1e', 10, 19, 2, 1); px(o, '#6a3e1e', 18, 19, 2, 1);
      px(o, '#9a5a3a', 14, 20, 2, 1);
      px(o, '#8a5a32', 8, 6, 14, 6); px(o, '#6e4422', 16, 6, 6, 6); px(o, '#c89058', 9, 6, 4, 1); px(o, '#c89058', 8, 11, 14, 1);
      px(o, '#3c7a2c', 12, 4, 6, 2);
    } else {
      // Herzog Raban: Helm mit Federbusch, dunkler Bart, Rüstung, schwarzer Adler
      px(o, '#8e929e', 6, 22, 18, 8); px(o, '#62666f', 15, 22, 9, 8); px(o, '#c4c8d2', 6, 22, 9, 1);
      px(o, '#20202a', 12, 24, 6, 4); px(o, '#20202a', 10, 23, 2, 2); px(o, '#20202a', 18, 23, 2, 2); px(o, '#ffd84a', 14, 24, 2, 1);
      px(o, skin, 10, 12, 10, 9); px(o, skinD, 17, 12, 3, 9);
      px(o, '#2a1a10', 12, 15, 2, 1); px(o, '#2a1a10', 17, 15, 2, 1); px(o, '#2a1a10', 11, 14, 3, 1); px(o, '#2a1a10', 16, 14, 3, 1);
      px(o, '#3a2414', 10, 18, 10, 4); px(o, '#2a1a10', 13, 19, 4, 1);
      px(o, '#a8b0c0', 8, 6, 14, 7); px(o, '#7a828e', 16, 6, 6, 7); px(o, '#d6dae4', 9, 6, 4, 1);
      px(o, '#a8b0c0', 14, 8, 2, 8); // Nasenschutz
      px(o, '#c8453a', 13, 2, 4, 4); px(o, '#e8704e', 13, 2, 2, 2); px(o, '#a8302a', 16, 3, 2, 3);
    }
  });
  g.drawImage(p, 0, 0);
  return c;
}

// ---------- Neue Symbole (9 × 9 im 11 × 11 großen Bild, wie S.icon) ----------
export const EXTRA_ICONS = new Set(['bluete', 'blatt', 'drache', 'burg', 'axt', 'geschenk', 'ruhm', 'unruhe', 'titel', 'bot', 'taube', 'zurueck', 'medaille', 'medaille0', 'note', 'lehrer', 'haus', 'glocke', 'pinsel']);
export function icon(name, size = 9) {
  return sprite(size + 2, size + 2, g => {
    const o = 1;
    switch (name) {
      case 'bluete':
        for (const [dx, dy] of [[0, -3], [3, -1], [2, 3], [-2, 3], [-3, -1]]) { px(g, '#ffb0d0', o + 4 + dx - 1, o + 4 + dy - 1, 3, 3); px(g, '#ffffff', o + 4 + dx - 1, o + 4 + dy - 1, 1, 1); }
        px(g, '#ffd84a', o + 3, o + 3, 3, 3); px(g, '#f08a20', o + 5, o + 5, 1, 1);
        break;
      case 'pinsel':
        // Farbpalette mit Pinsel
        for (let y = 0; y < 8; y++) { const half = [2, 3, 4, 4, 4, 4, 3, 2][y]; px(g, y < 2 ? '#e4b47c' : '#cf9658', o + 4 - half, o + 1 + y, half * 2, 1); }
        px(g, '#e8443a', o + 1, o + 3, 2, 2); px(g, '#3e7ae0', o + 1, o + 6, 2, 1); px(g, '#ffd84a', o + 3, o + 1, 2, 1); px(g, '#4fae3a', o + 4, o + 7, 2, 1);
        for (let i = 0; i < 6; i++) px(g, i < 2 ? '#ffffff' : i < 3 ? '#c8ccd6' : '#8a4a24', o + 3 + i, o + 6 - i, 1, 1);
        break;
      case 'blatt':
        for (let y = 0; y < 8; y++) { const half = Math.round(Math.sin((y / 7) * Math.PI) * 4); px(g, y % 3 === 1 ? '#dc6a1e' : '#f08a20', o + 4 - half, o + y, half * 2 + 1, 1); }
        px(g, '#ffd84a', o + 2, o + 2, 2, 1); px(g, '#8a4a10', o + 4, o + 1, 1, 8); px(g, '#8a4a10', o + 4, o + 8, 1, 1);
        break;
      case 'drache':
        // Drachenkopf von der Seite mit Hörnern
        px(g, GOLD[2], o + 1, o, 1, 2); px(g, GOLD[2], o + 3, o, 1, 2); px(g, GOLD[3], o + 1, o, 1, 1);
        px(g, DR[1], o, o + 2, 6, 4); px(g, DR[2], o, o + 2, 6, 1);
        px(g, DR[1], o + 5, o + 3, 4, 3); px(g, DR[2], o + 5, o + 3, 4, 1);
        px(g, '#ffe680', o + 3, o + 3, 1, 1); px(g, '#3a0e08', o + 8, o + 4, 1, 1);
        px(g, '#fff4d6', o + 6, o + 6, 1, 1); px(g, '#fff4d6', o + 8, o + 6, 1, 1);
        px(g, DR[1], o, o + 6, 3, 3); px(g, GOLD[1], o + 2, o + 6, 1, 3);
        break;
      case 'burg': {
        const St = PAL.stone;
        px(g, St[1], o, o + 4, 9, 5); px(g, St[0], o, o + 4, 9, 1);
        for (const x of [0, 4, 8]) px(g, St[0], o + x - (x === 8 ? 1 : 0), o + 2, 2, 3);
        px(g, '#d8463a', o, o, 2, 2); px(g, '#d8463a', o + 7, o, 2, 2); px(g, '#3e64d0', o + 4, o, 2, 2);
        px(g, '#2a1e14', o + 4, o + 6, 2, 3);
        break;
      }
      case 'zurueck': {
        // geschwungener Pfeil nach links (Rückgängig)
        const arc = [[3, 3], [4, 3], [5, 3], [6, 3], [7, 4], [8, 5], [8, 6], [7, 7], [6, 8], [5, 8], [4, 8]];
        const head = [[0, 3], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5]];
        for (const [x, y] of [...arc, ...head]) if (y < 8) px(g, '#b8a274', o + x, o + y + 1, 1, 1);
        for (const [x, y] of [...arc, ...head]) px(g, '#fff4d6', o + x, o + y, 1, 1);
        break;
      }
      case 'medaille': case 'medaille0': {
        // Medaille am Band (Erfolg); medaille0: noch nicht geschafft (grau)
        const on = name === 'medaille';
        const band = on ? ['#d8463a', '#3e64d0'] : ['#8a8478', '#6e6a62'];
        const disc = on ? ['#fff6c0', '#ffd84a', '#f0b42c', '#a8700e'] : ['#e4e0d8', '#bdb8ae', '#9a958c', '#5e5a54'];
        px(g, band[0], o + 1, o, 3, 3); px(g, band[1], o + 5, o, 3, 3); px(g, band[0], o + 3, o + 2, 1, 1); px(g, band[1], o + 5, o + 2, 1, 1);
        for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) {
          const d = Math.hypot(x - 3, y - 2.6);
          if (d <= 3.1) px(g, d > 2.4 ? disc[3] : x + y < 4 ? disc[0] : x + y < 7 ? disc[1] : disc[2], o + 1 + x, o + 3 + y);
        }
        px(g, on ? '#fff6c0' : '#f4f0e8', o + 4, o + 4, 1, 3); px(g, on ? '#fff6c0' : '#f4f0e8', o + 3, o + 5, 3, 1);
        break;
      }
      case 'haus':
        // kleines Haus mit rotem Dach (Siedlung)
        for (let y = 0; y < 4; y++) { px(g, '#c8453a', o + 3 - y, o + y + 1, y * 2 + 3, 1); px(g, '#e8704e', o + 3 - y, o + y + 1, y + 1, 1); }
        px(g, '#8a2e24', o + 4, o, 1, 1);
        px(g, '#f4e4c4', o + 1, o + 5, 7, 4); px(g, '#d8c296', o + 6, o + 5, 2, 4);
        px(g, '#6e4422', o + 4, o + 6, 2, 3); px(g, '#6cbcf6', o + 2, o + 6, 1, 1);
        break;
      case 'note':
        // Musiknote (Musik), dunkles Holz mit goldenem Glanz
        px(g, '#4a2c14', o + 5, o, 1, 7); px(g, '#4a2c14', o + 6, o, 2, 1); px(g, '#4a2c14', o + 7, o + 1, 2, 1); px(g, '#4a2c14', o + 8, o + 2, 1, 1);
        px(g, '#6e4422', o + 2, o + 6, 4, 3); px(g, '#4a2c14', o + 2, o + 8, 4, 1); px(g, '#f0b42c', o + 3, o + 6, 1, 1);
        break;
      case 'glocke':
        // goldene Glocke (Klänge)
        px(g, '#a8700e', o + 4, o, 1, 1);
        for (let y = 1; y < 7; y++) { const half = y < 3 ? 1 + (y > 1 ? 1 : 0) : y < 6 ? 2 + (y > 4 ? 1 : 0) : 4; px(g, '#f0b42c', o + 4 - half, o + y, half * 2 + 1, 1); px(g, '#ffe27a', o + 4 - half, o + y, 1, 1); }
        px(g, '#a8700e', o, o + 7, 9, 1); px(g, '#6e4422', o + 4, o + 8, 1, 1);
        break;
      case 'lehrer':
        // Doktorhut mit Quaste (Lernpartie)
        px(g, '#2a2a3a', o, o + 2, 9, 2); px(g, '#4a4a64', o + 1, o + 2, 7, 1);
        px(g, '#2a2a3a', o + 2, o + 4, 5, 3); px(g, '#4a4a64', o + 2, o + 4, 5, 1);
        px(g, '#ffd84a', o + 4, o + 1, 1, 1); px(g, '#ffd84a', o + 8, o + 3, 1, 4); px(g, '#f0b42c', o + 7, o + 7, 2, 1);
        break;
      case 'axt':
        for (let i = 0; i < 8; i++) px(g, '#8a5a32', o + 1 + i, o + 8 - i, 1, 1);
        px(g, '#c4c8d2', o + 4, o, 4, 4); px(g, '#ffffff', o + 4, o, 1, 3); px(g, '#8e929e', o + 7, o + 1, 1, 3);
        break;
      case 'geschenk':
        px(g, '#d8463a', o, o + 3, 9, 6); px(g, '#f2765e', o, o + 3, 9, 1); px(g, '#a83028', o + 5, o + 4, 4, 5);
        px(g, '#ffd84a', o + 4, o + 3, 1, 6); px(g, '#ffd84a', o, o + 5, 9, 1);
        px(g, '#ffd84a', o + 2, o + 1, 2, 2); px(g, '#ffd84a', o + 5, o + 1, 2, 2); px(g, '#fff6c0', o + 2, o + 1, 1, 1);
        break;
      case 'ruhm': {
        // fünfzackiger goldener Stern
        const pts = [];
        for (let k = 0; k < 10; k++) { const ang = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 1.9 : 4.6; pts.push([o + 4.5 + Math.cos(ang) * r, o + 4.8 + Math.sin(ang) * r]); }
        fillPoly(g, pts, (x, y) => (x + y < o * 2 + 9 ? '#ffe680' : '#f4c22a'));
        px(g, '#fff6c0', o + 4, o + 3, 1, 1);
        break;
      }
      case 'unruhe':
        // Fackel mit Flamme (Unruhe im Tal)
        px(g, '#8a5a32', o + 4, o + 4, 1, 5); px(g, '#6e4422', o + 3, o + 4, 3, 1);
        px(g, '#f08a20', o + 3, o + 1, 3, 3); px(g, '#ffd84a', o + 4, o, 1, 3); px(g, '#d8463a', o + 2, o + 2, 1, 2); px(g, '#d8463a', o + 6, o + 2, 1, 2);
        break;
      case 'titel':
        px(g, '#d8463a', o + 2, o, 2, 4); px(g, '#3e64d0', o + 5, o, 2, 4);
        for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (Math.hypot(x - 2, y - 2) <= 2.4) px(g, x + y < 3 ? '#ffe680' : '#f4c22a', o + 2 + x, o + 4 + y);
        px(g, '#c08a10', o + 4, o + 6, 1, 1);
        break;
      case 'taube': {
        // Brieftaube (Online-Spiel): fliegt nach rechts, Flügel oben
        fillPoly(g, [[o + 1.5, o + 5], [o + 4, o + 0], [o + 5.5, o + 0.5], [o + 5.5, o + 4.5]], (x, y) => (y < o + 2 ? '#ffffff' : '#e4e8f0'));
        px(g, '#aab4c8', o + 5, o + 1, 1, 3);
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (((x - 4) / 3.4) ** 2 + ((y - 5.4) / 1.7) ** 2 <= 1) px(g, y < 5 ? '#f4f2ee' : '#c8cfdc', o + x, o + y);
        px(g, '#9aa4ba', o, o + 5, 1, 2); px(g, '#9aa4ba', o + 1, o + 6, 1, 1);
        px(g, '#c4ccdc', o + 6, o + 3, 2, 2); px(g, '#7fb8a8', o + 6, o + 5, 2, 1);
        px(g, '#20180f', o + 7, o + 3, 1, 1); px(g, '#f0a020', o + 8, o + 4, 1, 1);
        px(g, '#fff6d8', o + 4, o + 7, 2, 1); px(g, '#d8463a', o + 4, o + 7, 1, 1);
        break;
      }
      case 'bot':
        // kleines Zahnrad-Krone: Computer-Gegner
        px(g, '#f4c22a', o + 1, o + 3, 7, 4); px(g, '#c08a10', o + 1, o + 6, 7, 1);
        for (const x of [1, 4, 7]) px(g, '#f4c22a', o + x, o + 1, 1, 2);
        px(g, '#e8343a', o + 4, o + 4, 1, 1);
        break;
    }
  });
}
// Bau-Symbole (20 × 20) für Burg und Roden
export function buildIcon(kind) {
  return sprite(20, 20, g => {
    if (kind === 'castle') {
      const St = PAL.stone;
      S.bricks(g, 2, 10, 16, 8, St[0], St[2], St[1]); S.crenel(g, 2, 10, 16, St[0]);
      S.bricks(g, 7, 4, 6, 14, St[0], St[2], St[1]); S.cone(g, 10, 4, 4, 5, PAL.roofs.blue);
      for (const tx of [3, 16]) { S.bricks(g, tx - 2, 7, 5, 11, St[0], St[2], St[1]); S.cone(g, tx, 7, 3, 4, PAL.roofs.red); }
      px(g, '#2a1e14', 9, 14, 3, 4);
    } else if (kind === 'clear') {
      // Baumstumpf mit Axt, dahinter Wald
      S.pine(g, 5, 13, 11); S.treeRound(g, 15, 12, 4);
      px(g, PAL.wood[1], 6, 13, 9, 5); px(g, '#ecc890', 6, 13, 9, 2); px(g, PAL.wood[2], 6, 17, 9, 1);
      px(g, '#c8a068', 9, 14, 3, 1);
      for (let i = 0; i < 7; i++) px(g, '#8a5a32', 10 + i, 12 - i, 1, 1);
      px(g, '#c4c8d2', 15, 3, 3, 4); px(g, '#ffffff', 15, 3, 1, 3);
    }
  });
}

// ---------- Jahreszeiten: Bilder umfärben ----------
// s: 0 Frühling, 1 Sommer (unverändert), 2 Herbst, 3 Winter
const hex = (r, g, b) => [r, g, b];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const SNOW = [hex(232, 240, 248), hex(214, 226, 238), hex(255, 255, 255)];
// Farben der Pflanzen werden genau übersetzt: Laub → Herbstlaub oder Schnee, Gras → Gras der Jahreszeit
const swaps = lookCache();
const swapFor = s => swaps(`swap${s}`, () => {
  const m = new Map(), put = (from, to) => from.forEach((c, i) => m.set(parseInt(c.slice(1), 16), hexRgb(to[i])));
  put(PAL.grass, seasonPal(s).grass);
  if (s === 2) {
    put(PAL.leaf, PAL.leafAutumn);
    put(PAL.leafB, PAL.leafAutumn.map((c, i) => mixHex(c, ['#8a2c20', '#c84a30', '#e87a3c', '#f8b060'][i], 0.55)));
  } else if (s === 3) {
    const w = LOOK.id === 3 ? ['#8a7e94', '#b8a8b4', '#eadcd6', '#fffaf0'] : ['#8c9cb4', '#b8c8da', '#e2ebf5', '#ffffff'];
    for (const l of [PAL.leaf, PAL.leafB, PAL.blossom, PAL.leafAutumn]) put(l, w);
    put(PAL.pine, [PAL.pine[0], PAL.pine[1], mixHex(PAL.pine[2], w[2], 0.35), w[3]]);
  } else if (s === 0) put(PAL.leafB, PAL.blossom);
  return m;
});
export function seasonize(src, s) {
  if (s === 1 || s < 0) return src;
  const w = src.width, h = src.height;
  const [c, g] = cv(w, h);
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const orig = new Uint8ClampedArray(d), swap = swapFor(s), ink = LOOK.line ? LOOK.line.ink : [32, 24, 15];
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : orig[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (!orig[i + 3]) continue;
    let col = [orig[i], orig[i + 1], orig[i + 2]];
    const [r, gg, b] = col, lum = (r + gg + b) / 3;
    const green = gg > r + 10 && gg > b + 6;
    const hit = swap.get((r << 16) | (gg << 8) | b);
    // Umriss: grüne Ränder werden neutral dunkel, alle anderen bleiben
    if (!hit && lum < 120 && (!A(x - 1, y) || !A(x + 1, y) || !A(x, y - 1) || !A(x, y + 1))) {
      if (green && s >= 2) { col = mix(col, ink, 0.6); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; }
      continue;
    }
    const pineGreen = green && b > r + 4;     // Nadelbäume bleiben grün
    const yellow = r > 150 && gg > 110 && b < 110 && r >= gg; // Weizen, Stroh
    const blue = b > r + 30 && b > gg;          // Wasser
    const hh = hash(x * 7 + w, y * 13 + h);
    if (hit) col = hit;
    else if (s === 0) { if (green && !pineGreen) col = mix(col, hex(170, 230, 130), 0.2); }
    else if (s === 2) { if (green && !pineGreen) col = mix(col, lum > 125 ? hex(204, 188, 90) : hex(176, 104, 40), 0.55); }
    if (s === 3) {
      if (!hit) {
        if (green && !pineGreen) col = lum > 110 ? SNOW[hh % 5 === 0 ? 1 : 0] : mix(col, hex(118, 130, 140), 0.75);
        else if (pineGreen) col = mix(col, hex(40, 70, 80), 0.25);
        else if (yellow) col = mix(col, SNOW[0], 0.7);
        else if (blue) col = mix(col, hex(200, 228, 246), 0.55);
        else col = mix(col, hex(225, 232, 242), 0.12);
      }
      // Schnee oben auf allem, was nach oben frei liegt
      if (A(x, y - 1) && !A(x, y - 2)) col = SNOW[2];
      else if (A(x, y - 2) && !A(x, y - 3) && hh % 3 > 0) col = SNOW[0];
    }
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
  }
  g.putImageData(img, 0, 0);
  return c;
}
// Farben für Boden und Wasser je Jahreszeit und Look
const YEAR = {
  1: { fall: ['#c2b452', '#cdc062', '#a4963e', '#e4d480'], snow: ['#e4edf6', '#eff5fb', '#c8d6e8', '#ffffff'], ice: ['#96c4e6', '#b4daf2', '#dff1fd', '#ffffff', '#84b4da'], dirt: ['#ece4d6', '#dcd0bc', '#c0b29c'] },
  2: { fall: ['#e6d494', '#eedea6', '#d0ba7e', '#f8ecc0'], snow: ['#eceff8', '#f5f6fc', '#d6dbec', '#ffffff'], ice: ['#b4dcec', '#ccebf4', '#eefafd', '#ffffff', '#a4cfe4'], dirt: ['#f8efe6', '#eadccf', '#d2bfb4'] },
  3: { fall: ['#ae8a3a', '#bc9846', '#8c6c34', '#dab45c'], snow: ['#ddd6e6', '#ede6ec', '#b6a8c8', '#fff8ee'], ice: ['#88a0c0', '#a8bccc', '#f0dcc8', '#fff6e4', '#7488b0'], dirt: ['#e8d2ba', '#ccb09c', '#a48a86'] },
};
export function seasonPal(s) {
  const Y = YEAR[LOOK.id];
  if (s === 0) return { grass: PAL.grass.map((c, i) => mixHex(c, PAL.grass[3], i === 3 ? 0 : 0.22)), water: PAL.water, flowers: 2 };
  if (s === 2) return { grass: Y.fall, water: PAL.water, flowers: 0.4, leaves: true };
  if (s === 3) return { grass: Y.snow, water: Y.ice, sand: Y.dirt, flowers: 0, snow: true };
  return { grass: PAL.grass, water: PAL.water, flowers: 1 };
}
export { OUT };

// Große Brieftaube mit Brief im Schnabel (Online: Raum erstellen, Verbinden), 34 × 26, fliegt nach rechts.
// frame 0: Flügel oben, 1: Flügel unten
export function pigeonBig(frame = 0) {
  return sprite(34, 26, o => {
    const up = frame % 2 === 0;
    const wing = (far) => {
      const tipY = up ? 1 : 22, mid = up ? 6 : 17;
      const pts = up
        ? [[11, 12], [14, tipY + (far ? 2 : 0)], [18 + (far ? -1 : 0), tipY], [21, mid], [20, 12]]
        : [[11, 12], [20, 12], [21, mid], [17, tipY - (far ? 2 : 0)], [13, tipY - 3]];
      fillPoly(o, pts, (x, y) => (far ? '#c4ccdc' : (up ? y < 5 : y > 18) ? '#9aa4ba' : (x + y) % 5 === 0 ? '#e8ecf4' : '#ffffff'));
      // Federn an der Kante
      for (let k = 0; k < 3; k++) px(o, far ? '#aab4c8' : '#c4ccdc', 13 + k * 2, up ? tipY + 2 + k : tipY - 2 - k, 1, 2);
    };
    wing(true);
    // Schwanz
    fillPoly(o, [[1, 12], [8, 13], [8, 16], [2, 17]], (x, y) => (y > 15 ? '#8a94aa' : '#aab4c8'));
    px(o, '#e8ecf4', 2, 13, 4, 1);
    // Körper
    for (let y = 0; y < 26; y++) for (let x = 0; x < 34; x++) {
      const d = ((x - 15) / 9.5) ** 2 + ((y - 14.5) / 4.6) ** 2;
      if (d <= 1) px(o, y < 13 ? '#f4f2ee' : y < 16 ? '#e2e6ee' : '#c8cfdc', x, y);
    }
    // Hals mit grünem Schimmer und Kopf
    for (let y = 0; y < 26; y++) for (let x = 0; x < 34; x++) {
      if (((x - 24) / 3.4) ** 2 + ((y - 12) / 3.6) ** 2 <= 1) px(o, y > 12 ? '#7fb8a8' : '#a8d4c4', x, y);
      if (((x - 26) / 3.1) ** 2 + ((y - 8.5) / 2.9) ** 2 <= 1) px(o, y < 8 ? '#d4dae6' : '#bcc4d4', x, y);
    }
    px(o, '#20180f', 27, 7, 1, 1); px(o, '#ffffff', 27, 6, 1, 1);
    px(o, '#f0a020', 29, 8, 2, 1); px(o, '#c87810', 29, 9, 1, 1);
    // Brief im Schnabel mit rotem Siegel
    px(o, '#fff6d8', 29, 9, 5, 4); px(o, '#e8d8a8', 29, 12, 5, 1); px(o, '#c8b480', 29, 9, 5, 1);
    px(o, '#d8463a', 31, 10, 2, 2); px(o, '#f2765e', 31, 10, 1, 1);
    // Füße
    px(o, '#f0a020', 14, 19, 1, 2); px(o, '#f0a020', 17, 19, 1, 2);
    wing(false);
  });
}
