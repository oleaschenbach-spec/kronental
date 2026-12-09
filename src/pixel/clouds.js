// Wolkendecke beim Wechsel zwischen den Fürstentümern: drei Designs zur Auswahl (Einstellungen).
// Jede Hälfte ist ein Bild; die linke schiebt sich von links herein, die rechte von rechts,
// in der Mitte greifen die Wolkenränder ineinander.
//   1 Watte:      weiße Haufenwolken am hellen Tag, Licht von oben
//   2 Abendrot:   pfirsichfarbene Wolken, die Oberkanten leuchten golden, Schatten violett
//   3 Märchen:    verspielte Wolken mit Kringeln und goldenen Sternen
import { cv, rng } from './core.js';

export const CWALL_NAMES = { 1: 'Watte', 2: 'Abendrot', 3: 'Märchen' };

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x, y) => B4[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

const PAL = {
  1: { hi: '#ffffff', base: '#f2f7fe', shade: '#d8e5f6', deep: '#b6cbea', line: '#c3d5ee', out: '#5f80bb', soft: '#e7effa', top: null },
  2: { hi: '#fff6e2', base: '#ffe0c2', shade: '#f6b8a2', deep: '#d68ea4', line: '#eba79e', out: '#7e4e80', soft: '#fbd2b8', top: '#f0b450', glow: '#ffe9a8' },
  3: { hi: '#ffffff', base: '#edf2ff', shade: '#cbd7f6', deep: '#a7b6ea', line: '#8d9fdb', out: '#4c5ca6', soft: '#dde5fb', top: null },
};

// Eine Hälfte malen. side = 1: linke Hälfte (Rand rechts), -1: rechte Hälfte (Rand links)
export function cloudWallArt(w, h, side, design = 1) {
  const P = PAL[design] || PAL[1];
  const col = Object.fromEntries(Object.entries(P).filter(([, v]) => v).map(([k, v]) => [k, hex(v)]));
  const R = rng(design * 97 + (side > 0 ? 3 : 41));
  const data = new Uint8ClampedArray(w * h * 4);
  const cover = new Uint8Array(w * h); // 0 leer, 1 Fläche, 2 Innenlinie
  const X = x => (side > 0 ? x : w - 1 - x); // Aufbau immer wie links, rechts gespiegelt
  const set = (x, y, c, kind = 1) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x, o = i * 4;
    data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    cover[i] = kind;
  };
  const E = w - 30; // hier beginnt der Wolkenrand

  // Grundfarbe der Fläche (Abendrot: oben heller, unten wärmer, weich verlaufend)
  const fill = (x, y) => {
    if (design !== 2) return col.base;
    const t = y / h + dith(x, y) * 0.5;
    return t < 0.3 ? col.hi : col.base;
  };
  for (let y = 0; y < h; y++) for (let lx = 0; lx < E - 16; lx++) set(X(lx), y, fill(lx, y));

  // Ein Wolkenbausch: Licht von oben (leicht von der Seite), Umriss als Innenlinie
  const puff = (cx, cy, r, tone = 0) => {
    const ax = X(cx);
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(ax - r); x <= Math.ceil(ax + r); x++) {
      const dx = x - ax, dy = y - cy, d = Math.hypot(dx, dy);
      if (d > r) continue;
      if (tone === 2) { // weicher Bausch in der Fläche: oben hell, unten ein sanfter Schatten, keine Linie
        const v = dy / r + dith(x, y) * 0.28;
        set(x, y, v > 0.62 ? col.soft : v < -0.55 ? col.hi : fill(x, y));
        continue;
      }
      if (d > r - 1.1) {
        // Abendrot: die Sonne steht tief, die Oberkanten der vorderen Bäusche leuchten golden
        if (col.top && tone === 0 && -dy / r > 0.3) set(x, y, col.top, 3); else set(x, y, col.line, 2);
        continue;
      }
      if (col.glow && tone === 0 && d > r - 2.2 && -dy / r > 0.45) { set(x, y, col.glow); continue; }
      const l = -(dy / r) * 0.92 - (dx / r) * 0.3 * side + dith(x, y) * 0.32 - tone * 0.35;
      set(x, y, l > 0.5 ? col.hi : l > -0.08 ? col.base : l > -0.55 ? col.shade : col.deep);
    }
  };

  // Struktur in der Fläche
  for (let y = -16, row = 0; y < h + 30; y += 30, row++) for (let x = -20 + (row % 2) * 34 + R() * 12; x < E - 20; x += 62 + R() * 14) {
    puff(x, y + R() * 10, 30 + R() * 12, 2);
  }
  // hintere Reihe (etwas dunkler), dann vordere Reihe, dann kleine Bäusche ganz vorne
  for (let y = -8; y < h + 24;) { const r = 20 + R() * 9; puff(E - 30 + R() * 6, y, r, 1); y += r * 1.05; }
  const front = [];
  for (let y = -14; y < h + 24;) {
    const r = 16 + R() * 12;
    const x = Math.min(E - 8 + R() * 12, w - 3 - r);
    puff(x, y, r, 0);
    front.push([x, y, r]);
    y += r * (1.15 + R() * 0.25);
  }
  for (let i = 0; i < front.length - 1; i++) {
    if (R() < 0.7) continue;
    const [x1, y1, r1] = front[i], [, y2, r2] = front[i + 1];
    const r = 7 + R() * 4;
    puff(Math.min(x1 + r1 * 0.55, w - 3 - r), (y1 + r1 * 0.3 + y2 - r2 * 0.3) / 2 + r1 * 0.2, r, 0);
  }

  // Märchen: Kringel in den vorderen Bäuschen
  if (design === 3) {
    front.forEach(([cx, cy, r], i) => {
      if (r < 14 || i % 2) return;
      spiral(X(cx) - side * r * 0.08, cy + r * 0.22, r * 0.5, side, (x, y) => set(x, y, col.line, 2));
    });
    for (let y = 30; y < h; y += 60) for (let x = 30 + (y % 120 ? 30 : 0); x < E - 40; x += 70) {
      spiral(X(x + R() * 12), y + R() * 12, 6 + R() * 3, side, (px, py) => set(px, py, col.soft));
    }
  }

  // Außenrand: dunkle Kontur, beim Abendrot oben golden angestrahlt
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!cover[i]) continue;
    const empty = (a, b) => a < 0 || b < 0 || a >= w || b >= h ? false : !cover[b * w + a];
    if (empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)) edge.push([x, y, empty(x, y - 1)]);
  }
  for (const [x, y, top] of edge) if (cover[y * w + x] !== 3) set(x, y, top && col.top ? col.top : col.out);

  const [c, g] = cv(w, h);
  g.putImageData(new ImageData(data, w, h), 0, 0);

  // Märchen: goldene Sterne funkeln in den Wolken
  if (design === 3) {
    const SR = rng(side > 0 ? 7 : 19);
    for (let i = 0, n = Math.round(h / 26); i < n; i++) {
      const lx = 10 + SR() * (E - 10), y = 6 + SR() * (h - 12);
      star(g, Math.round(X(lx)), Math.round(y), SR() < 0.35 ? 2 : 1);
    }
  }
  return c;
}

// Spirale (Kringel), dreht sich zur Mitte hin ein
function spiral(cx, cy, r, side, plot) {
  let last = '';
  for (let t = 0; t < Math.PI * 3.2; t += 0.04) {
    const rr = r * (1 - t / (Math.PI * 3.6));
    const a = Math.PI * 0.15 + t * side;
    const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr * 0.85);
    const k = x + ',' + y;
    if (k !== last) { plot(x, y); last = k; }
  }
}

function star(g, x, y, size) {
  const put = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  const arm = size + 1;
  put('#e0a020', -arm, 0, arm * 2 + 1, 1);
  put('#e0a020', 0, -arm, 1, arm * 2 + 1);
  put('#ffd84a', -arm + 1, 0, arm * 2 - 1, 1);
  put('#ffd84a', 0, -arm + 1, 1, arm * 2 - 1);
  put('#fffbe6', 0, 0);
}

// Kleines Vorschaubild: beide Hälften halb geöffnet über einer Wiese
export function cloudWallPreview(design) {
  const W = 256, H = 192, w = W / 2 + 30;
  const [c, g] = cv(W, H);
  g.fillStyle = '#5cae3e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4a9632';
  for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 * 3; x < W; x += 9) g.fillRect(x, y, 2, 1);
  g.fillStyle = '#2f7a2c';
  for (const [x, y] of [[118, 70], [140, 110], [104, 120], [150, 64]]) { g.fillRect(x - 4, y - 6, 9, 8); g.fillRect(x - 1, y + 2, 2, 3); }
  const open = 36;
  g.drawImage(cloudWallArt(w, H, 1, design), -open, 0);
  g.drawImage(cloudWallArt(w, H, -1, design), W - w + open, 0);
  return c;
}
