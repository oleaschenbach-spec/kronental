// Pixel-Grafiken für das Kartendesign „Wappen“: Karte in der Farbe der Kartenart
// mit Goldrahmen, Bild im Medaillon, Werte auf Wimpeln, Name auf goldenem Schild.
import { cv, px, hash, vnoise, sprite } from './core.js';
import { LOOK, PAL, mixHex } from './look.js';
import { cloud } from './nature.js';

// Farben der Kartenarten im gewählten Look: [hell, mittel, dunkel, sehr dunkel]
const typeCol = color => LOOK.ui.type[color];
const line = () => LOOK.css.line;

export function royal(w, h, color) {
  const C = typeCol(color), GOLD = LOOK.ui.gold, kind = LOOK.ui.card;
  const [c, g] = cv(w, h);
  const box = (col, i, cut = 0) => {
    for (let y = i; y < h - i; y++) { const e = Math.max(0, cut - Math.min(y - i, h - 1 - i - y)); px(g, col, i + e, y, w - 2 * (i + e), 1); }
  };
  if (kind === 'papier') {
    // Bilderbuch: runder, heller Rahmen in der Kartenfarbe
    box(line(), 0, 4); box(C[1], 1, 3); box(C[0], 2, 3);
    px(g, '#ffffff', 5, 1, w - 10, 1);
    for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) if ((x * 3 + y * 5) % 17 === 0 && (x + y) % 2 === 0) px(g, mixHex(C[0], '#ffffff', 0.45), x, y);
    px(g, C[1], 4, h - 4, w - 8, 1);
    return c;
  }
  if (kind === 'edel') {
    // Abendgold: tiefes Tuch mit feinen Rauten, doppelte Goldlinie, Rauten in den Ecken
    box(line(), 0, 1); box(GOLD[2], 1, 1); px(g, GOLD[1], 2, 1, w - 4, 1); px(g, GOLD[1], 1, 2, 1, h - 4); box(C[3], 2, 1);
    const pat = mixHex(C[2], C[3], 0.55);
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) px(g, (x + y) % 10 === 0 || (x - y + 800) % 10 === 0 ? pat : C[2], x, y);
    px(g, GOLD[2], 6, 4, w - 12, 1); px(g, GOLD[2], 6, h - 5, w - 12, 1); px(g, GOLD[2], 4, 6, 1, h - 12); px(g, GOLD[2], w - 5, 6, 1, h - 12);
    for (const [x, y] of [[5, 5], [w - 6, 5], [5, h - 6], [w - 6, h - 6]]) { px(g, GOLD[1], x - 1, y, 3, 1); px(g, GOLD[1], x, y - 1, 1, 3); px(g, GOLD[0], x, y, 1, 1); }
    return c;
  }
  // Sonnental: klare Farbfläche, schmaler Goldrahmen, unten leicht dunkler
  box(line(), 0, 2); box(GOLD[1], 1, 1); px(g, GOLD[0], 2, 1, w - 4, 1); px(g, GOLD[0], 1, 2, 1, h - 5);
  px(g, GOLD[2], 2, h - 2, w - 4, 1); px(g, GOLD[2], w - 2, 3, 1, h - 5);
  box(C[3], 2, 1); box(C[1], 3, 0);
  px(g, C[0], 3, 3, w - 6, 1);
  px(g, C[2], 3, Math.round(h * 0.56), w - 6, h - 3 - Math.round(h * 0.56));
  return c;
}
// Goldenes Namensschild
export function plaque(w, h = 11) {
  const GOLD = LOOK.ui.gold;
  return sprite(w, h, g => {
    px(g, GOLD[1], 0, 0, w, h);
    px(g, GOLD[0], 0, 0, w, 1); px(g, GOLD[0], 0, 0, 1, h);
    px(g, GOLD[2], 0, h - 1, w, 1); px(g, GOLD[2], w - 1, 0, 1, h);
    px(g, mixHex(GOLD[0], GOLD[1], 0.55), 1, 1, w - 2, Math.floor(h / 2) - 1);
    if (LOOK.ui.card !== 'papier') for (const x of [2, w - 3]) px(g, GOLD[3], x, Math.floor(h / 2), 1, 1);
  });
}
// Wimpel als Untergrund für ein Abzeichen: oben Symbol, darunter die Zahl
export function pennant(color) {
  const C = typeCol(color), GOLD = LOOK.ui.gold, W = 13, H = 21;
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
// Kleine Szene hinter dem Motiv: Himmel mit Wolke, Hügelkette, Wiese. In Abendgold steht die Sonne tief.
export function medallionBack(w, h, seed) {
  const [c, g] = cv(w, h), [sky, low] = LOOK.ui.sky, G = PAL.grass, L = PAL.leaf, hor = Math.round(h * 0.44);
  const mid = mixHex(sky, low, 0.5), far = mixHex(L[2], low, 0.55), near = mixHex(L[2], G[2], 0.5);
  for (let y = 0; y < h; y++) px(g, y < hor * 0.35 ? sky : y < hor * 0.75 ? mid : low, 0, y, w, 1);
  if (LOOK.tree === 'krone') {
    const sx = Math.round(w * 0.74), sy = Math.round(hor * 0.72);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = x * x + y * y; if (d <= 40) px(g, d <= 20 ? '#fff6dc' : LOOK.ui.gold[0], sx + x, sy + y); }
  }
  cloud(g, w * (seed % 2 ? 0.26 : 0.7), h * 0.2, Math.max(3, h * 0.11), seed);
  for (let x = 0; x < w; x++) {
    const a = Math.round(hor - h * 0.08 - Math.sin(x / 11 + seed) * h * 0.045 - Math.sin(x / 5 + seed * 2) * h * 0.02);
    const b = Math.round(hor - Math.sin(x / 8 + seed * 3 + 2) * h * 0.035);
    px(g, far, x, a, 1, h - a); px(g, near, x, b, 1, h - b);
    const m = Math.round(hor + h * 0.08 + Math.sin(x / 15 + seed) * h * 0.025);
    px(g, G[1], x, m, 1, h - m);
  }
  // heller Fleck unter dem Motiv, ein paar Halme am Rand
  for (let y = hor; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2) / (w * 0.36), (y - h * 0.8) / (h * 0.2));
    if (d < 1 + (vnoise(x + seed, y, 6) - 0.5) * 0.3) px(g, mixHex(G[1], G[3], 0.55), x, y);
  }
  for (let i = 0; i < 7; i++) { const q = hash(i, seed), x = q % w, y = Math.round(h * 0.66) + ((q >>> 7) % Math.max(1, Math.round(h * 0.26))); px(g, G[2], x, y, 1, 1); px(g, G[2], x + 1, y - 1, 1, 1); }
  return c;
}
export function medallionMask(c, cut = LOOK.ui.card === 'papier' ? 4 : 3) {
  const GOLD = LOOK.ui.gold, L = line();
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) >= cut;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) { g.clearRect(x, y, 1, 1); continue; }
    const e1 = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const e2 = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
    if (e1) px(g, L, x, y);
    else if (e2) px(g, LOOK.ui.card === 'papier' ? '#ffffff' : x + y < (w + h) / 2 ? GOLD[0] : GOLD[2], x, y);
  }
  return c;
}

// ---------- Auslage und Info-Fenster ----------
// Stoff der Auslage: ruhige Fläche mit feinen, versetzten Stichen
export function felt(w, h) {
  const [c, g] = cv(w, h), base = LOOK.css.felt, d = mixHex(base, LOOK.css.line, 0.1);
  px(g, base, 0, 0, w, h);
  for (let y = 2; y < h; y += 4) for (let x = (y >> 2) % 2 ? 2 : 6; x < w; x += 8) px(g, d, x, y, 2, 1);
  return c;
}
