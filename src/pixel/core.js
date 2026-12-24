// Grundwerkzeuge für Pixel-Art im Code.
import { LOOK, tone } from './look.js';

export const OUT = '#20180f'; // dunkler Umriss um alle Objekte

export function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function px(ctx, c, x, y, w = 1, h = 1) {
  ctx.fillStyle = tone(c); // Farbstimmung des gewählten Looks
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function hash(x, y) {
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 2111, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

// Weiches Rauschen (bilinear), Werte 0..1
export function vnoise(x, y, s) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s);
  const fx = x / s - gx, fy = y / s - gy;
  const v = (a, b) => (hash(a, b) % 1000) / 1000;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const top = v(gx, gy) * (1 - sx) + v(gx + 1, gy) * sx;
  const bot = v(gx, gy + 1) * (1 - sx) + v(gx + 1, gy + 1) * sx;
  return top * (1 - sy) + bot * sy;
}

const BAYER = [0, 2, 3, 1];
export const bayer = (x, y) => BAYER[(x & 1) + (y & 1) * 2] / 4 - 0.375;

// Zeichnet um alle nicht-transparenten Pixel einen 1-Pixel-Umriss. Der normale Umriss (OUT) ist farbig:
// eine dunkle Abstufung der Farbe daneben, oben etwas heller. Das wirkt viel ruhiger als schwarze Ränder.
export function outline(c, color = OUT) {
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height, d = ctx.getImageData(0, 0, w, h).data;
  const L = color === OUT ? LOOK.line : null;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (solid(x, y)) continue;
    const l = solid(x - 1, y), r = solid(x + 1, y), t = solid(x, y - 1), b = solid(x, y + 1);
    if (!l && !r && !t && !b) continue;
    if (!L) { add.push([x, y, color]); continue; }
    let n = 0, R = 0, G = 0, B = 0;
    for (const [on, i] of [[l, y * w + x - 1], [r, y * w + x + 1], [t, (y - 1) * w + x], [b, (y + 1) * w + x]]) {
      if (on) { n++; R += d[i * 4]; G += d[i * 4 + 1]; B += d[i * 4 + 2]; }
    }
    const k = L.k * (b && !t ? L.top : 1);
    const mix = (v, i) => Math.round((v / n) * k * (1 - L.m) + L.ink[i] * L.m + (v / n) * k * L.m * 0.35);
    add.push([x, y, `rgb(${mix(R, 0)},${mix(G, 1)},${mix(B, 2)})`]);
  }
  for (const [x, y, col] of add) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  return c;
}

export function sprite(w, h, draw, oc = OUT) {
  const [c, ctx] = cv(w, h);
  draw(ctx);
  return oc ? outline(c, oc) : c;
}

export function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Schatten eines Bildes auf dem Boden: der Umriss, flach gedrückt und zur Seite geneigt (Richtung je Look).
// foot = Höhe des Fußpunkts im Bild. Gibt { c, ox, oy } zurück (Abstand zur linken oberen Ecke des Bildes).
export function castShadow(src, foot) {
  const S = LOOK.shade, w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const reach = Math.ceil(Math.abs(S.dx) * foot) + 2, up = Math.ceil(S.dy * foot) + 2;
  const ox = S.dx < 0 ? -reach : 0;
  const [c, g] = cv(w + reach, up + 4);
  const seen = new Uint8Array(c.width * c.height);
  g.fillStyle = S.col; // deckend; wie stark der Schatten ist, steht in LOOK.shade.a
  for (let y = 0; y < Math.min(h, foot + 2); y++) for (let x = 0; x < w; x++) {
    if (!d[(y * w + x) * 4 + 3]) continue;
    const tall = foot - y;
    const X = Math.round(x + tall * S.dx) - ox, Y = Math.round(up - tall * S.dy);
    for (let i = 0; i < 2; i++) {
      const k = Y * c.width + X + i;
      if (X + i < 0 || X + i >= c.width || Y < 0 || Y >= c.height || seen[k]) continue;
      seen[k] = 1; g.fillRect(X + i, Y, 1, 1);
    }
  }
  return { c, ox, oy: foot - up };
}
