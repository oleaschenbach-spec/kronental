// Grundwerkzeuge für Pixel-Art im Code.

export const OUT = '#20180f'; // dunkler Umriss um alle Objekte

export function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function px(ctx, c, x, y, w = 1, h = 1) {
  ctx.fillStyle = c;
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

// Zeichnet um alle nicht-transparenten Pixel einen 1-Pixel-Umriss.
export function outline(c, color = OUT) {
  const ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data, w = c.width, h = c.height;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
  }
  ctx.fillStyle = color;
  for (const [x, y] of add) ctx.fillRect(x, y, 1, 1);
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
