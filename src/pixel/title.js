// Pixel-Grafiken für Startbild und Menüs: Schriftzug, Krone, Stoffband, Holzbretter, Goldecken.
import { cv, px, hash, vnoise, outline, sprite, OUT } from './core.js';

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

// Goldverlauf von oben nach unten (eine Farbe pro Pixelzeile), mit heller Spiegelung in der Mitte
const GOLD = [
  '#fffbe6', '#fff3b0', '#fff3b0', '#fff3b0', '#ffe680', '#ffe680', '#ffe680', '#ffe680',
  '#ffd84a', '#ffd84a', '#ffd84a', '#f4bc30', '#fff6c8', '#ffd84a', '#ffd84a', '#ffd84a',
  '#f4b42c', '#f4b42c', '#f4b42c', '#e49a20', '#e49a20', '#e49a20', '#cc7a16', '#cc7a16',
];
const DEPTH = ['#9a5208', '#8a4806', '#7a3e06', '#6a3406'];

// Liefert das fertige Bild, eine Maske der Goldflächen (für den Glanz) und Funkelpunkte.
export function titleLogo(word = 'CROWNLET') {
  const S = 2, H = 12, GAP = 1, ARCH = 6, D = DEPTH.length, PAD = 3;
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
      let col = GOLD[r];
      if (F(x, y - 1) < 0 || F(x - 1, y) < 0) col = r < 12 ? '#fffbe6' : '#fff0a0';       // Lichtkante oben/links
      else if (F(x, y + 1) < 0 || F(x + 1, y) < 0) col = r < 12 ? '#e8a422' : '#b0620c';  // Schattenkante unten/rechts
      px(g, col, x, y);
      continue;
    }
    // Tiefe: die Buchstaben sind dicke Goldplatten
    for (let k = 1; k <= D; k++) if (F(x, y - k) >= 0) { px(g, DEPTH[k - 1], x, y); break; }
  }
  outline(c);
  outline(c, '#3a2414'); // zweiter, etwas hellerer Rand: der Schriftzug wirkt kräftiger

  // Weicher Schatten nach unten rechts, damit der Schriftzug über jeder Landschaft lesbar ist
  const [art, ag] = cv(W + 2, HH + 3);
  const [sh, sg] = cv(W, HH);
  sg.drawImage(c, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = 'rgba(16,21,14,0.5)';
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

// ---------- Rotes Stoffband (mit eingeschnittenen Enden) ----------
// w = Breite des Mittelstücks, h = Höhe; das Bild ist breiter, weil die Enden nach hinten fallen.
export const RIBBON_TAIL = 12;
export function ribbon(w, h = 14) {
  const T = RIBBON_TAIL, W = w + T * 2 + 2, H = h + 7;
  return sprite(W, H, g => {
    for (const flip of [false, true]) {
      const p = (c, x, y, ww = 1, hh = 1) => px(g, c, flip ? W - x - ww : x, y, ww, hh);
      // hinteres Ende mit Kerbe
      const y0 = 6, y1 = H - 2, mid = (y0 + y1) / 2;
      for (let y = y0; y <= y1; y++) {
        const notch = Math.max(0, 5 - Math.round(Math.abs(y - mid) * 1.3));
        const col = y === y0 ? '#c8453a' : y === y1 ? '#6e1a16' : y === y1 - 1 ? '#8a2420' : '#a02c26';
        p(col, 1 + notch, y, T + 3 - notch, 1);
      }
      // Falte, wo das Band nach hinten umschlägt
      for (let i = 0; i < 4; i++) p('#4a100c', T + 1, h + 1 + i, 4 - i, 1);
      p(OUT, T + 1, 1, 1, h);
    }
    // Mittelstück
    px(g, '#d8463a', T + 2, 1, w - 2, h);
    px(g, '#f2765e', T + 2, 1, w - 2, 1);
    px(g, '#e85a48', T + 2, 2, w - 2, 1);
    px(g, '#b8382e', T + 2, h - 1, w - 2, 1);
    px(g, '#a83028', T + 2, h, w - 2, 1);
    // feine Goldnaht oben und unten
    for (let x = T + 4; x < T + w - 2; x += 2) { px(g, '#f4c22a', x, 3, 1, 1); px(g, '#c8901a', x, h - 2, 1, 1); }
  });
}

// ---------- Holzbretter als Knöpfe ----------
// kind: 'wood' (Holz mit Eisennägeln) oder 'royal' (blau bemalt mit Goldrand)
const PLANK = {
  wood: { base: '#c08548', dark: '#ab703a', light: '#cf975c', hi: '#e6b072', lo: '#8a5428', edge: '#9a6232' },
  royal: { base: '#4f7ac8', dark: '#4369b6', light: '#5f8ad6', hi: '#8ab0f0', lo: '#2a4a90', edge: '#33559e' },
};
export function plank(w, h, kind = 'wood', seed = 1) {
  const P = PLANK[kind];
  const [c, g] = cv(w, h);
  const royal = kind === 'royal';
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    let col;
    if (royal) {
      // bemaltes Holz: obere Hälfte heller, nur wenige feine Striche
      const v = vnoise(x * 0.3 + seed * 31, y * 9 + seed * 7, 9);
      col = y < h / 2 ? (v > 0.86 ? P.base : P.light) : (v > 0.88 ? P.base : v < 0.12 ? P.edge : P.dark);
      if (y === Math.floor(h / 2)) col = P.base;
    } else {
      const v = vnoise(x * 0.45 + seed * 31, y * 5 + seed * 7, 7);
      col = v > 0.74 ? P.dark : v < 0.2 ? P.light : P.base;
    }
    if (y === 1) col = P.hi;
    else if (y === h - 2) col = P.lo;
    else if (y === h - 3) col = P.edge;
    else if (x === 1) col = P.hi;
    else if (x === w - 2) col = P.edge;
    px(g, col, x, y);
  }
  // Astlöcher im Holz
  if (!royal) {
    for (let i = 0; i < 2; i++) {
      const hh = hash(seed * 17 + i, w + h);
      const kx = 14 + (hh % Math.max(1, w - 28)), ky = 4 + ((hh >>> 8) % Math.max(1, h - 9));
      px(g, P.dark, kx - 1, ky, 4, 1); px(g, P.lo, kx, ky, 2, 1); px(g, P.light, kx - 1, ky - 1, 3, 1);
    }
  }
  // Goldrand beim blauen Brett
  if (royal) {
    px(g, '#ffe680', 2, 2, w - 4, 1); px(g, '#f4c22a', 2, 3, 1, h - 6);
    px(g, '#c08a10', 2, h - 3, w - 4, 1); px(g, '#c08a10', w - 3, 3, 1, h - 6);
  }
  // Nägel in den Ecken
  const nail = (x, y) => {
    if (royal) { px(g, '#ffe680', x, y, 2, 2); px(g, '#c08a10', x + 1, y + 1, 1, 1); px(g, '#fffbe6', x, y, 1, 1); }
    else { px(g, '#8e929e', x, y, 2, 2); px(g, '#e0e2e8', x, y, 1, 1); px(g, '#4a4e58', x + 1, y + 1, 1, 1); }
  };
  const ny = h > 18 ? [4, h - 6] : [Math.floor(h / 2) - 1];
  for (const y of ny) { nail(4, y); nail(w - 6, y); }
  // Umriss mit abgerundeten Ecken
  px(g, OUT, 1, 0, w - 2, 1); px(g, OUT, 1, h - 1, w - 2, 1); px(g, OUT, 0, 1, 1, h - 2); px(g, OUT, w - 1, 1, 1, h - 2);
  return c;
}

// ---------- Goldene Eckbeschläge für Fenster ----------
// rot: 0 oben links, 1 oben rechts, 2 unten rechts, 3 unten links
export function cornerPiece(rot) {
  const base = sprite(11, 11, g => {
    px(g, '#f4c22a', 1, 1, 8, 3); px(g, '#f4c22a', 1, 1, 3, 8);
    px(g, '#ffe680', 1, 1, 8, 1); px(g, '#ffe680', 1, 1, 1, 8);
    px(g, '#c08a10', 4, 3, 5, 1); px(g, '#c08a10', 3, 4, 1, 5);
    px(g, '#fffbe6', 2, 2, 1, 1);
    // Zierspitzen
    px(g, '#f4c22a', 9, 2, 1, 1); px(g, '#f4c22a', 2, 9, 1, 1);
  });
  const [c, g] = cv(11, 11);
  g.translate(5.5, 5.5);
  g.rotate((rot * Math.PI) / 2);
  g.drawImage(base, -5.5, -5.5);
  return c;
}

// ---------- Holzmaserung zum Kacheln (Fensterhintergrund) ----------
export function woodTile() {
  const W = 64, H = 16;
  const [c, g] = cv(W, H);
  px(g, '#c08548', 0, 0, W, H);
  for (let y = 0; y < H - 1; y++) {
    const n = 2 + (hash(y, 77) % 2);
    for (let i = 0; i < n; i++) {
      const hh = hash(y * 13 + i, 91);
      const x0 = hh % W, len = 5 + ((hh >>> 8) % 20);
      const col = (hh >>> 16) % 3 === 0 ? '#cb9054' : '#b67b40';
      for (let k = 0; k < len; k++) px(g, col, (x0 + k) % W, y);
    }
  }
  px(g, '#a26a36', 0, H - 1, W, 1); // Fuge zwischen zwei Brettern
  px(g, '#ce9a60', 0, 0, W, 1);
  return c;
}

// ---------- Kleiner Funkelstern ----------
export function sparkStar() {
  const [c, g] = cv(7, 7);
  px(g, '#fff6c0', 3, 0, 1, 7); px(g, '#fff6c0', 0, 3, 7, 1);
  px(g, '#ffffff', 2, 2, 3, 3); px(g, '#ffd84a', 3, 1, 1, 1); px(g, '#ffd84a', 3, 5, 1, 1);
  return c;
}
