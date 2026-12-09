// Pixel-Grafiken für das Kartendesign „Wappen“: Karte in der Farbe der Kartenart
// mit Goldrahmen, Bild im Medaillon, Werte auf Wimpeln, Name auf goldenem Schild.
import { cv, px, vnoise, bayer, sprite, OUT } from './core.js';
import * as S from './sprites.js';

// Farben der Kartenarten: [hell, mittel, dunkel, sehr dunkel]
export const TYPE_COL = {
  green: ['#7ac85a', '#4f9a3a', '#2f6a2a', '#1a4218'],
  red: ['#f0705a', '#c8453a', '#8a2a22', '#561612'],
  yellow: ['#f0c450', '#c8941a', '#8a640a', '#523a04'],
  violet: ['#b47ee2', '#8a50c8', '#5e3296', '#3a1a62'],
};
const GOLD = ['#fff0a0', '#f4c22a', '#c08a10', '#7a5408'];

export function royal(w, h, color) {
  const C = TYPE_COL[color];
  const [c, g] = cv(w, h);
  // Goldrahmen: außen dunkel, dann Gold mit Licht oben links
  g.fillStyle = OUT; g.fillRect(0, 0, w, h);
  g.fillStyle = GOLD[2]; g.fillRect(1, 1, w - 2, h - 2);
  g.fillStyle = GOLD[1]; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, 1, 1, h - 2);
  g.fillStyle = GOLD[3]; g.fillRect(2, h - 2, w - 3, 1); g.fillRect(w - 2, 2, 1, h - 3);
  g.fillStyle = OUT; g.fillRect(2, 2, w - 4, h - 4);
  // Innenfläche mit dezentem Rautenmuster
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const diamond = ((x + y) % 8 === 0 || (x - y + 800) % 8 === 0);
    const shade = vnoise(x, y + 30, 14) + bayer(x, y) * 0.2 > 0.62 ? C[3] : C[2];
    px(g, diamond ? C[3] : shade, x, y);
  }
  // Nieten in den Ecken
  for (const [x, y] of [[2, 2], [w - 5, 2], [2, h - 5], [w - 5, h - 5]]) {
    px(g, OUT, x, y, 3, 3); px(g, GOLD[1], x, y, 2, 2); px(g, GOLD[0], x, y, 1, 1);
  }
  return c;
}
// Goldenes Namensschild
export function plaque(w, h = 11) {
  return sprite(w, h, g => {
    px(g, GOLD[1], 0, 0, w, h);
    px(g, GOLD[0], 0, 0, w, 1); px(g, GOLD[0], 0, 0, 1, h);
    px(g, GOLD[2], 0, h - 1, w, 1); px(g, GOLD[2], w - 1, 0, 1, h);
    px(g, '#e0a820', 2, 2, w - 4, h - 4);
    for (const x of [1, w - 3]) { px(g, GOLD[3], x, Math.floor(h / 2) - 1, 2, 2); px(g, GOLD[0], x, Math.floor(h / 2) - 1, 1, 1); }
  });
}
// Wimpel als Untergrund für ein Abzeichen: oben Symbol, darunter die Zahl
export function pennant(color) {
  const C = TYPE_COL[color], W = 13, H = 21;
  return sprite(W, H, g => {
    for (let y = 0; y < H; y++) {
      const half = y < 16 ? 6.5 : 6.5 - (y - 15) * 1.3;
      for (let x = 0; x < W; x++) {
        if (Math.abs(x + 0.5 - W / 2) > half) continue;
        px(g, x === 0 ? '#fffaf0' : x === W - 1 ? '#d8c296' : '#fff4d6', x, y);
      }
    }
    // goldene Stange oben, Spitze unten in der Kartenfarbe
    px(g, GOLD[0], 0, 0, W, 1); px(g, GOLD[2], 0, 1, W, 1);
    for (let y = 17; y < H; y++) for (let x = 0; x < W; x++) {
      const half = 6.5 - (y - 15) * 1.3;
      if (Math.abs(x + 0.5 - W / 2) <= half) px(g, y === 17 ? C[0] : C[1], x, y);
    }
  });
}

// ---------- Kartenbild ----------
// c: Medaillon mit Lichtschein in der Mitte, Ecken abgeschrägt, Goldrand
export function medallionBack(w, h, seed) {
  const [c, g] = cv(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2) / (w / 2), (y - h * 0.55) / (h / 2));
    const n = vnoise(x + seed, y, 9) * 0.3 + bayer(x, y) * 0.22 + d * 0.7;
    px(g, n < 0.45 ? S.PAL.grass[3] : n < 0.75 ? S.PAL.grass[1] : n < 0.95 ? S.PAL.grass[0] : S.PAL.grass[2], x, y);
  }
  return c;
}
export function medallionMask(c, cut = 5) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) >= cut;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) { g.clearRect(x, y, 1, 1); continue; }
    const e1 = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const e2 = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
    const e3 = !inside(x - 3, y) || !inside(x + 3, y) || !inside(x, y - 3) || !inside(x, y + 3);
    if (e1) px(g, OUT, x, y);
    else if (e2) px(g, x + y < (w + h) / 2 ? GOLD[0] : GOLD[2], x, y);
    else if (e3) px(g, 'rgba(32,24,15,0.35)', x, y);
  }
  return c;
}

// ---------- Auslage und Info-Fenster ----------
// Grüner Filz (Auslage)
export function felt(w, h) {
  const [c, g] = cv(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(g, vnoise(x, y, 5) + bayer(x, y) * 0.35 > 0.6 ? '#2a6a3a' : '#2f7a42', x, y);
  return c;
}
