// Pixel-Grafiken für Startbild und Menüs: Schriftzug, Krone, Stoffband, Holzbretter, Goldecken.
import { cv, px, hash, outline, sprite } from './core.js';
import { LOOK, mixHex } from './look.js';

// ---------- Schriftzug „CROWNLET“ ----------
// Eigene Buchstaben, 12 Kästchen hoch. Jedes Kästchen wird 2 × 2 Pixel groß,
// die Schattierung (Goldverlauf, Lichtkante, Tiefe) kommt pixelgenau dazu.
const GLYPHS = {
  C: [
    '..#######.',
    '.#########',
    '###.....##',
    '###.....##',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.....##',
    '###.....##',
    '.#########',
    '..#######.',
  ],
  W: [
    '####.....####',
    '.###.....###.',
    '.###.....###.',
    '.###.....###.',
    '.###..#..###.',
    '.###.###.###.',
    '.###.###.###.',
    '.###########.',
    '.#####.#####.',
    '.####...####.',
    '.###.....###.',
    '.##.......##.',
  ],
  K: [
    '#####.#####',
    '.###...###.',
    '.###..###..',
    '.###.###...',
    '.######....',
    '.#####.....',
    '.######....',
    '.###.###...',
    '.###..###..',
    '.###...###.',
    '.###....###',
    '#####..####',
  ],
  R: [
    '########..',
    '.########.',
    '.###..###.',
    '.###..###.',
    '.###..###.',
    '.########.',
    '.#######..',
    '.###.###..',
    '.###..###.',
    '.###..###.',
    '.###...###',
    '#####.####',
  ],
  O: [
    '..######..',
    '.########.',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '.########.',
    '..######..',
  ],
  N: [
    '####...#####',
    '.####...###.',
    '.#####..###.',
    '.#####..###.',
    '.######.###.',
    '.######.###.',
    '.###.######.',
    '.###.######.',
    '.###..#####.',
    '.###..#####.',
    '.###...####.',
    '#####...###.',
  ],
  E: [
    '#########',
    '.########',
    '.###...##',
    '.###.....',
    '.###.....',
    '.#######.',
    '.#######.',
    '.###.....',
    '.###.....',
    '.###...##',
    '.########',
    '#########',
  ],
  T: [
    '###########',
    '###########',
    '##..###..##',
    '....###....',
    '....###....',
    '....###....',
    '....###....',
    '....###....',
    '....###....',
    '....###....',
    '....###....',
    '..#######..',
  ],
  A: [
    '....####....',
    '...######...',
    '..###..###..',
    '..###..###..',
    '.###....###.',
    '.###....###.',
    '.##########.',
    '.##########.',
    '.###....###.',
    '.###....###.',
    '.###....###.',
    '####....####',
  ],
  L: [
    '#####.....',
    '.###......',
    '.###......',
    '.###......',
    '.###......',
    '.###......',
    '.###......',
    '.###......',
    '.###....##',
    '.###....##',
    '.#########',
    '##########',
  ],
};

// Verlauf von oben nach unten (eine Farbe pro Pixelzeile) aus den sieben Stufen des Looks,
// mit einer hellen Spiegelung in der Mitte
const DEEP = 4;
function logoRows() {
  const L = LOOK.ui.logo, n = 24;
  return Array.from({ length: n }, (_, r) => {
    const t = (r / (n - 1)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(t));
    return r === 11 ? mixHex(L[4], L[5], 0.5) : r === 12 ? L[1] : mixHex(L[i], L[i + 1], Math.round((t - i) * 2) / 2);
  });
}

// Liefert das fertige Bild, eine Maske der Goldflächen (für den Glanz) und Funkelpunkte.
export function titleLogo(word = 'CROWNLET') {
  const S = 2, H = 12, GAP = 1, ARCH = 6, D = DEEP, PAD = 3;
  const U = LOOK.ui, ROWS = logoRows();
  const gl = [...word].map(ch => GLYPHS[ch]);
  const gw = gl.map(rows => Math.max(...rows.map(r => r.replace(/\.+$/, '').length)));
  const cells = gw.reduce((a, b) => a + b, 0) + GAP * (gl.length - 1);
  const W = cells * S + PAD * 2, HH = H * S + ARCH + D + PAD * 2;
  const face = new Int16Array(W * HH).fill(-1); // Zeile im Buchstaben (0 bis 23) oder -1
  const tops = [];
  let cx = 0;
  gl.forEach((rows, i) => {
    // Leichter Bogen: die Mitte steht höher als die Enden
    const t = gl.length > 1 ? (i / (gl.length - 1)) * 2 - 1 : 0;
    const oy = Math.round(ARCH * t * t);
    tops.push([PAD + cx * S, PAD + oy, gw[i] * S]);
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch !== '#') return;
      for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
        face[(PAD + oy + r * S + dy) * W + PAD + (cx + c) * S + dx] = r * S + dy;
      }
    }));
    cx += gw[i] + GAP;
  });
  const F = (x, y) => (x < 0 || y < 0 || x >= W || y >= HH ? -1 : face[y * W + x]);

  const [c, g] = cv(W, HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const r = F(x, y);
    if (r >= 0) {
      let col = ROWS[r];
      if (F(x, y - 1) < 0 || F(x - 1, y) < 0) col = r < 12 ? U.logoHi : U.logo[1]; // Lichtkante oben/links
      else if (F(x, y + 1) < 0 || F(x + 1, y) < 0) col = r < 12 ? U.logo[5] : U.logoLo; // Schattenkante unten/rechts
      px(g, col, x, y);
      continue;
    }
    // Tiefe: die Buchstaben sind dicke Goldplatten
    for (let k = 1; k <= D; k++) if (F(x, y - k) >= 0) { px(g, U.depth[k - 1], x, y); break; }
  }
  // Erst ein dunkler Rand, darum ein heller: Der Schriftzug steht wie ein Aufkleber klar über der Landschaft
  outline(c, U.logoLine);
  outline(c, U.logoRim);
  outline(c, U.logoLine);

  // Weicher Schatten nach unten rechts, damit der Schriftzug über jeder Landschaft lesbar ist
  const [art, ag] = cv(W + 2, HH + 3);
  const [sh, sg] = cv(W, HH);
  sg.drawImage(c, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = U.logoShade;
  sg.fillRect(0, 0, W, HH);
  ag.drawImage(sh, 2, 3);
  ag.drawImage(c, 0, 0);

  // Maske nur der Goldflächen
  const [m, mg] = cv(W + 2, HH + 3);
  mg.fillStyle = '#fff';
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) if (F(x, y) >= 0) mg.fillRect(x, y, 1, 1);

  // Funkelpunkte an Ecken einzelner Buchstaben
  const sparks = [[0, 1, 1], [2, 4, 0], [4, 16, 2], [5, 14, 0], [7, 1, 1]].map(([i, dx, dy]) => [tops[i][0] + dx, tops[i][1] + dy]);
  return { art, mask: m, w: W + 2, h: HH + 3, sparks, top: PAD };
}

// ---------- Große Krone über dem Schriftzug ----------
export function titleCrown() {
  return sprite(37, 27, g => {
    // Samtkappe hinter den Zacken
    for (let y = 7; y < 19; y++) for (let x = 3; x < 34; x++) {
      const dx = (x - 18) / 14.5, dy = (y - 19) / 11;
      if (dx * dx + dy * dy > 1) continue;
      px(g, x < 12 ? '#e0604e' : x < 26 ? '#c8453a' : '#9a2a24', x, y);
    }
    for (let x = 8; x < 28; x += 4) px(g, '#f0806a', x, 10 + Math.abs(x - 18) / 4, 1, 1);
    // Zacken
    const spike = (cx, tip, half) => {
      for (let y = tip; y <= 18; y++) {
        const w = Math.round(((y - tip) / (18 - tip)) * half);
        px(g, '#f4c22a', cx - w, y, 2 * w + 1, 1);
        px(g, '#ffe680', cx - w, y, Math.max(1, w), 1);
        if (w > 0) px(g, '#c8901a', cx + w, y, 1, 1);
      }
    };
    spike(4, 10, 3); spike(11, 7, 3); spike(18, 5, 4); spike(25, 7, 3); spike(32, 10, 3);
    // Perlen auf den Spitzen, oben ein roter Stein
    for (const [x, tip] of [[4, 10], [11, 7], [25, 7], [32, 10]]) {
      px(g, '#f4f0ff', x - 1, tip - 3, 3, 3); px(g, '#ffffff', x - 1, tip - 3, 1, 1); px(g, '#b8bcd0', x + 1, tip - 1, 1, 1);
    }
    px(g, '#e8343a', 17, 1, 3, 4); px(g, '#e8343a', 16, 2, 5, 2); px(g, '#ff9a90', 17, 2, 1, 1); px(g, '#a01c22', 19, 4, 1, 1);
    // Reif mit Edelsteinen
    px(g, '#f4c22a', 1, 18, 35, 7);
    px(g, '#fff3b0', 1, 18, 35, 1); px(g, '#ffe680', 1, 19, 35, 1);
    px(g, '#d89a14', 1, 23, 35, 1); px(g, '#a8700e', 1, 24, 35, 1);
    px(g, '#e8343a', 15, 20, 7, 3); px(g, '#ff8a80', 15, 20, 2, 1); px(g, '#a01c22', 15, 22, 7, 1);
    for (const x of [6, 28]) { px(g, '#3e64d0', x, 20, 4, 3); px(g, '#9ac0ff', x, 20, 1, 1); px(g, '#2a46a0', x, 22, 4, 1); }
    for (const x of [12, 24, 2, 34]) { px(g, '#ffffff', x, 21, 1, 1); }
  });
}

// ---------- Stoffband (mit eingeschnittenen Enden) ----------
// w = Breite des Mittelstücks, h = Höhe; das Bild ist breiter, weil die Enden nach hinten fallen.
export const RIBBON_TAIL = 12;
export function ribbon(w, h = 14) {
  const T = RIBBON_TAIL, W = w + T * 2 + 2, H = h + 7, [hi, light, base, low, dark, seam] = LOOK.ui.ribbon;
  const tails = sprite(W, H, g => {
    for (const flip of [false, true]) {
      const p = (c, x, y, ww = 1, hh = 1) => px(g, c, flip ? W - x - ww : x, y, ww, hh);
      // hinteres Ende mit Kerbe
      const y0 = 5, y1 = H - 2, mid = (y0 + y1) / 2;
      for (let y = y0; y <= y1; y++) {
        const notch = Math.max(0, 5 - Math.round(Math.abs(y - mid) * 1.3));
        p(y === y0 ? base : y === y1 ? dark : low, 1 + notch, y, T + 3 - notch, 1);
      }
      // Falte, wo das Band nach hinten umschlägt
      for (let i = 0; i < 4; i++) p(dark, T + 1, h + 1 + i, 4 - i, 1);
    }
  });
  const front = sprite(W, H, g => {
    const cut = LOOK.tree === 'kugel' ? 1 : 0; // im Bilderbuch mit runden Ecken
    for (let y = 1; y <= h; y++) {
      const e = cut && (y === 1 || y === h) ? 1 : 0;
      px(g, y === 1 ? hi : y < h * 0.45 ? light : y < h - 1 ? base : low, T + 2 + e, y, w - 2 - e * 2, 1);
    }
    // feine Naht oben und unten
    if (LOOK.tree === 'krone') { px(g, seam, T + 4, 3, w - 6, 1); px(g, seam, T + 4, h - 2, w - 6, 1); }
    else for (let x = T + 4; x < T + w - 2; x += 3) { px(g, seam, x, 3, 2, 1); px(g, seam, x, h - 2, 2, 1); }
  });
  tails.getContext('2d').drawImage(front, 0, 0);
  return tails;
}

// ---------- Bretter als Knöpfe ----------
// kind: 'wood' (normal) oder 'royal' (hervorgehoben). Farben und Ecken kommen aus dem Look:
// Sonnental glattes Holz, Bilderbuch runde helle Knöpfe, Abendgold dunkles Holz mit Goldlinie.
const ROUND = { wolke: [2, 1], kugel: [5, 3, 2, 1, 1], krone: [2, 1] };
export function plank(w, h, kind = 'wood', seed = 1) {
  const P = LOOK.ui.plank[kind], R = ROUND[LOOK.tree];
  const [c, g] = cv(w, h);
  const ins = y => R[Math.min(y, h - 1 - y)] || 0;
  const inside = (x, y) => y >= 0 && y < h && x >= ins(y) && x < w - ins(y);
  for (let y = 0; y < h; y++) for (let x = ins(y); x < w - ins(y); x++) {
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const t = y / h;
    let col = edge ? P.line : t < 0.46 ? P.top : t < 0.72 ? P.base : P.low;
    if (!edge) {
      if (!inside(x, y - 2)) col = P.hi;                                       // Lichtkante oben
      else if (!inside(x, y + 2) || !inside(x, y + 3)) col = P.lo;             // Kante unten
      else if (P.grain) {
        // wenige lange, ruhige Maserstriche
        const row = hash(y, seed * 7 + 3), x0 = row % w, len = w * (0.25 + ((row >>> 9) % 40) / 100);
        if (row % 4 === 0 && ((x - x0 + w) % w) < len) col = P.grain;
      }
    }
    px(g, col, x, y);
  }
  // Zierlinie innen, an den Ecken eingezogen
  if (P.rim) {
    const y1 = h - 5;
    px(g, P.rim, 5, 2, w - 10, 1); px(g, P.rim, 5, y1, w - 10, 1);
    px(g, P.rim, 2, 5, 1, h - 12); px(g, P.rim, w - 3, 5, 1, h - 12);
    if (LOOK.tree === 'kugel') for (const x of [4, w - 5]) { px(g, P.rim, x, 3, 1, 1); px(g, P.rim, x, y1 - 1, 1, 1); }
    else for (const x of [4, w - 5]) { px(g, P.rim, x, 3, 1, 2); px(g, P.rim, x, y1 - 2, 1, 2); px(g, P.rim, x < w / 2 ? 3 : w - 4, 4, 1, 1); px(g, P.rim, x < w / 2 ? 3 : w - 4, y1 - 1, 1, 1); }
  } else if (LOOK.tree === 'wolke') {
    // kleine Goldnägel
    const [G0, G1, , G3] = LOOK.ui.gold, ny = h > 18 ? [4, h - 7] : [Math.floor(h / 2) - 1];
    for (const y of ny) for (const x of [4, w - 6]) { px(g, G1, x, y, 2, 2); px(g, G0, x, y, 1, 1); px(g, G3, x + 1, y + 1, 1, 1); }
  }
  return c;
}

// ---------- Eckbeschläge für Fenster ----------
// rot: 0 oben links, 1 oben rechts, 2 unten rechts, 3 unten links
export function cornerPiece(rot) {
  const [G0, G1, G2] = LOOK.ui.gold;
  const base = LOOK.tree === 'kugel' ? sprite(11, 11, g => {
    // Bilderbuch: eine kleine Blüte mit zwei Blättern
    const B = LOOK.pal.blossom, L = LOOK.pal.leaf;
    px(g, L[1], 7, 3, 2, 1); px(g, L[2], 8, 2, 1, 1); px(g, L[1], 3, 7, 1, 2); px(g, L[2], 2, 8, 1, 1);
    for (const [x, y] of [[4, 2], [2, 4], [6, 4], [4, 6]]) { px(g, B[2], x - 1, y, 2, 2); px(g, B[3], x - 1, y, 1, 1); }
    px(g, G1, 4, 4, 1, 1); px(g, B[2], 3, 4, 1, 1); px(g, G1, 3, 4, 2, 2);
  }) : LOOK.tree === 'krone' ? sprite(11, 11, g => {
    // Abendgold: geschwungener Winkel mit Raute
    px(g, G1, 1, 1, 9, 1); px(g, G1, 1, 1, 1, 9); px(g, G0, 1, 1, 5, 1); px(g, G0, 1, 1, 1, 5);
    px(g, G1, 3, 3, 3, 1); px(g, G1, 3, 3, 1, 3); px(g, G0, 4, 4, 1, 1); px(g, G2, 6, 4, 1, 1); px(g, G2, 4, 6, 1, 1);
    px(g, G2, 9, 2, 1, 1); px(g, G2, 2, 9, 1, 1);
  }) : sprite(11, 11, g => {
    // Sonnental: schlichter Goldwinkel mit runden Enden
    px(g, G1, 1, 1, 8, 3); px(g, G1, 1, 1, 3, 8);
    px(g, G0, 1, 1, 8, 1); px(g, G0, 1, 1, 1, 8);
    px(g, G2, 4, 3, 5, 1); px(g, G2, 3, 4, 1, 5);
  });
  const [c, g] = cv(11, 11);
  g.translate(5.5, 5.5);
  g.rotate((rot * Math.PI) / 2);
  g.drawImage(base, -5.5, -5.5);
  return c;
}

// ---------- Muster zum Kacheln (Fensterhintergrund) ----------
export function woodTile() {
  const T = LOOK.ui.tile;
  if (T.kind === 'punkte') {
    // zarte Tupfen wie auf Geschenkpapier
    const [c, g] = cv(16, 16);
    px(g, T.base, 0, 0, 16, 16);
    for (const [x, y] of [[3, 3], [11, 11]]) { px(g, T.line, x, y - 1, 2, 4); px(g, T.line, x - 1, y, 4, 2); }
    return c;
  }
  if (T.kind === 'damast') {
    // dunkler Stoff mit feinen Rauten
    const [c, g] = cv(20, 20);
    px(g, T.base, 0, 0, 20, 20);
    for (let i = 0; i < 20; i++) { px(g, T.grain, i, (i + 10) % 20, 1, 1); px(g, T.grain, i, (30 - i - 1) % 20, 1, 1); }
    for (const [x, y] of [[0, 0], [10, 10]]) for (const [dx, dy] of [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]]) px(g, dx || dy ? T.hi : T.line, (x + dx + 20) % 20, (y + dy + 20) % 20, 1, 1);
    return c;
  }
  // glatte Bretter mit wenigen Maserstrichen
  const W = 96, H = 48, [c, g] = cv(W, H);
  px(g, T.base, 0, 0, W, H);
  for (let y = 0; y < H; y++) {
    const r = y % 16, hh = hash(y, 91);
    if (r === 15) { px(g, T.line, 0, y, W, 1); continue; }
    if (r === 0) { px(g, T.hi, 0, y, W, 1); continue; }
    if (hh % 3) continue;
    const x0 = hh % W, len = 14 + ((hh >>> 8) % 34);
    for (let k = 0; k < len; k++) px(g, T.grain, (x0 + k) % W, y);
  }
  // Stöße zwischen den Brettern
  for (const [x, y] of [[20, 0], [66, 16], [42, 32]]) px(g, T.line, x, y, 1, 15);
  return c;
}

// ---------- Kleiner Funkelstern ----------
export function sparkStar() {
  const [c, g] = cv(7, 7);
  px(g, '#fff6c0', 3, 0, 1, 7); px(g, '#fff6c0', 0, 3, 7, 1);
  px(g, '#ffffff', 2, 2, 3, 3); px(g, '#ffd84a', 3, 1, 1, 1); px(g, '#ffd84a', 3, 5, 1, 1);
  return c;
}
