// Erzeugt die App-Symbole (public/icons/*.png) aus derselben Pixel-Art wie das Spiel.
// Aufruf: npm run icons
// Läuft in Node ohne Browser: Eine kleine Nachbildung von <canvas> reicht, weil die
// Pixel-Grafiken nur fillRect, getImageData und drawImage benutzen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// ---------- Mini-Canvas ----------
const colorCache = new Map();
function parseColor(s) {
  if (colorCache.has(s)) return colorCache.get(s);
  let c;
  if (s[0] === '#') {
    const h = s.length === 4 ? s.slice(1).split('').map(x => x + x).join('') : s.slice(1, 7);
    const n = parseInt(h, 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  } else {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) throw new Error('Unbekannte Farbe: ' + s);
    const p = m[1].split(',').map(Number);
    c = [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  colorCache.set(s, c);
  return c;
}
function blend(d, i, r, g, b, a) {
  if (a <= 0) return;
  if (a >= 1) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; return; }
  const da = d[i + 3] / 255, oa = a + da * (1 - a);
  d[i] = (r * a + d[i] * da * (1 - a)) / oa;
  d[i + 1] = (g * a + d[i + 1] * da * (1 - a)) / oa;
  d[i + 2] = (b * a + d[i + 2] * da * (1 - a)) / oa;
  d[i + 3] = oa * 255;
}
class Ctx {
  constructor(c) { this.canvas = c; this.fillStyle = '#000000'; this.imageSmoothingEnabled = false; }
  fillRect(x, y, w, h) {
    const C = this.canvas, d = C.data, [r, g, b, a] = parseColor(this.fillStyle);
    for (let yy = Math.max(0, y); yy < Math.min(C.height, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(C.width, x + w); xx++) blend(d, (yy * C.width + xx) * 4, r, g, b, a);
  }
  getImageData(x, y, w, h) {
    const C = this.canvas, out = new Uint8ClampedArray(w * h * 4);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const si = ((y + yy) * C.width + x + xx) * 4, di = (yy * w + xx) * 4;
      for (let k = 0; k < 4; k++) out[di + k] = C.data[si + k];
    }
    return { data: out, width: w, height: h };
  }
  drawImage(src, dx, dy) {
    const C = this.canvas;
    for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
      const tx = dx + x, ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= C.width || ty >= C.height) continue;
      const si = (y * src.width + x) * 4, s = src.data;
      blend(C.data, (ty * C.width + tx) * 4, s[si], s[si + 1], s[si + 2], s[si + 3] / 255);
    }
  }
}
class FakeCanvas {
  constructor() { this._w = 0; this._h = 0; this.data = new Uint8ClampedArray(0); }
  get width() { return this._w; } set width(v) { this._w = v; this.data = new Uint8ClampedArray(this._w * this._h * 4); }
  get height() { return this._h; } set height(v) { this._h = v; this.data = new Uint8ClampedArray(this._w * this._h * 4); }
  getContext() { return (this.ctx ||= new Ctx(this)); }
}
globalThis.document = { createElement: () => new FakeCanvas() };

// ---------- PNG schreiben ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(canvas, k) {
  const W = canvas.width * k, H = canvas.height * k;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const si = (Math.floor(y / k) * canvas.width + Math.floor(x / k)) * 4, di = y * (W * 3 + 1) + 1 + x * 3;
      raw[di] = canvas.data[si]; raw[di + 1] = canvas.data[si + 1]; raw[di + 2] = canvas.data[si + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; // 8 Bit, RGB (ohne Transparenz, wie iOS es will)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- Das Motiv: goldenes Monogramm „K“ mit Krone auf rotem Samt ----------
const { cv, px, bayer, sprite, outline } = await import('../src/pixel/core.js');
// Das App-Symbol ist für alle Looks gleich: ohne Farbstimmung zeichnen
(await import('../src/pixel/look.js')).noLook();

// Farbstufe mit geordnetem Dithering wählen (t von 0 bis 1)
function step(cols, t, x, y) {
  const v = Math.min(cols.length - 1, Math.max(0, Math.floor(t * cols.length + bayer(x, y) * 0.9)));
  return cols[v];
}
function radialBg(g, N, cols, cx = N / 2, cy = N / 2, scale = 1) {
  const maxd = Math.hypot(N / 2, N / 2) * scale;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(g, step(cols, Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / maxd, x, y), x, y);
}
function sparkle(g, x, y, big = false) {
  px(g, '#ffffff', x, y);
  px(g, '#fff3b0', x - 1, y); px(g, '#fff3b0', x + 1, y); px(g, '#fff3b0', x, y - 1); px(g, '#fff3b0', x, y + 1);
  if (big) { px(g, 'rgba(255,243,176,0.6)', x - 2, y); px(g, 'rgba(255,243,176,0.6)', x + 2, y); px(g, 'rgba(255,243,176,0.6)', x, y - 2); px(g, 'rgba(255,243,176,0.6)', x, y + 2); }
}
function shadowEllipse(g, cx, cy, rx, ry, col = 'rgba(10,14,40,0.35)') {
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) g.fillRect(cx + x, cy + y, 1, 1);
}

// Kleine Krone (sitzt auf dem K), Breite 2*half+1
function miniCrown(g, cx, y, half = 8) {
  const h = 5, top = y - 6;
  // Zacken
  for (const [dx, tip] of [[-half + 1, 3], [-Math.round(half / 2), 1], [0, 0], [Math.round(half / 2), 1], [half - 1, 3]]) {
    for (let yy = top + tip; yy < y; yy++) {
      const w = Math.floor((yy - top - tip) / 2);
      px(g, '#f4c22a', cx + dx - w, yy, 2 * w + 1, 1);
      px(g, '#ffe680', cx + dx - w, yy, 1, 1);
    }
    px(g, '#f4f0ff', cx + dx, top + tip - 2, 1, 1);
  }
  px(g, '#e8343a', cx, top - 2, 1, 1);
  // Reif
  px(g, '#f4c22a', cx - half, y, 2 * half + 1, h - 1);
  px(g, '#fff3b0', cx - half, y, 2 * half + 1, 1);
  px(g, '#c8901a', cx - half, y + h - 2, 2 * half + 1, 1);
  px(g, '#e8343a', cx - 1, y + 1, 3, 2); px(g, '#ff9a90', cx - 1, y + 1, 1, 1);
  px(g, '#3e64d0', cx - half + 2, y + 1, 2, 2); px(g, '#3e64d0', cx + half - 3, y + 1, 2, 2);
}

const KG = [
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
];
const GOLD = [
  '#fffbe6', '#fff3b0', '#fff3b0', '#fff3b0', '#ffe680', '#ffe680', '#ffe680', '#ffe680',
  '#ffd84a', '#ffd84a', '#ffd84a', '#f4bc30', '#fff6c8', '#ffd84a', '#ffd84a', '#ffd84a',
  '#f4b42c', '#f4b42c', '#f4b42c', '#e49a20', '#e49a20', '#e49a20', '#cc7a16', '#cc7a16',
];
const DEPTH = ['#9a5208', '#8a4806', '#7a3e06', '#6a3406'];
function bigK(Sc = 3) {
  const H = 12 * Sc, Wd = 11 * Sc, D = 4, P = 3;
  const W = Wd + P * 2, HH = H + D + P * 2;
  const face = new Int16Array(W * HH).fill(-1);
  KG.forEach((row, r) => [...row].forEach((ch, col) => {
    if (ch !== '#') return;
    for (let dy = 0; dy < Sc; dy++) for (let dx = 0; dx < Sc; dx++) face[(P + r * Sc + dy) * W + P + col * Sc + dx] = r * Sc + dy;
  }));
  const F = (x, y) => (x < 0 || y < 0 || x >= W || y >= HH ? -1 : face[y * W + x]);
  const [c, g] = cv(W, HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const r = F(x, y);
    if (r >= 0) {
      const gi = Math.floor((r / H) * GOLD.length);
      let col = GOLD[gi];
      if (F(x, y - 1) < 0 || F(x - 1, y) < 0) col = gi < 12 ? '#fffbe6' : '#fff0a0';
      else if (F(x, y + 1) < 0 || F(x + 1, y) < 0) col = gi < 12 ? '#e8a422' : '#b0620c';
      px(g, col, x, y);
      continue;
    }
    for (let k = 1; k <= D; k++) if (F(x, y - k) >= 0) { px(g, DEPTH[k - 1], x, y); break; }
  }
  outline(c);
  outline(c, '#3a1410');
  return c;
}
function scene(N) {
  const [c, g] = cv(N, N);
  radialBg(g, N, ['#d8463a', '#c43c32', '#ae322a', '#982a24', '#80221e', '#681a18'], N / 2, N / 2 - 4, 0.95);
  // Samt-Rautenmuster
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if ((x + y) % 8 === 0 || (x - y + 800) % 8 === 0) px(g, 'rgba(40,0,0,0.13)', x, y);
    if (((x + y) % 8 === 4) && ((x - y + 800) % 8 === 4)) px(g, 'rgba(255,200,120,0.22)', x, y);
  }
  // Goldene Zierlinie als Rahmen (mit Abstand vom Rand, weil iOS die Ecken abrundet)
  const m = 5;
  g.fillStyle = 'rgba(255,216,74,0.5)';
  for (let i = m + 6; i < N - m - 6; i++) { g.fillRect(i, m, 1, 1); g.fillRect(i, N - m - 1, 1, 1); g.fillRect(m, i, 1, 1); g.fillRect(N - m - 1, i, 1, 1); }
  for (const [ax, ay] of [[m, m], [N - m - 1, m], [m, N - m - 1], [N - m - 1, N - m - 1]]) {
    const sx = ax < N / 2 ? 1 : -1, sy = ay < N / 2 ? 1 : -1;
    px(g, '#ffd84a', ax + sx * 3, ay + sy * 3); px(g, 'rgba(255,216,74,0.5)', ax + sx * 2, ay + sy * 2);
    px(g, 'rgba(255,216,74,0.5)', ax + sx * 4, ay + sy * 4);
  }
  const K = bigK(3);
  const ox = Math.round(N / 2 - K.width / 2) + 1, oy = Math.round(N / 2 - K.height / 2) + 5;
  shadowEllipse(g, Math.round(N / 2), oy + K.height - 2, 16, 2, 'rgba(40,0,0,0.4)');
  g.drawImage(K, ox, oy);
  g.drawImage(sprite(N, N, o => miniCrown(o, Math.round(N / 2), oy - 4, 9)), 0, 0);
  sparkle(g, ox + 5, oy + 5, true);
  sparkle(g, ox + K.width - 6, oy + K.height - 10);
  return c;
}

// ---------- 5: Zwei Spielkarten (Rückseite + Burgkarte) auf grünem Tuch ----------

const dir = new URL('../public/icons/', import.meta.url);
mkdirSync(dir, { recursive: true });
const out = [
  ['icon-180.png', 60, 3], // iPad / iPhone Home-Bildschirm
  ['icon-192.png', 64, 3],
  ['icon-512.png', 64, 8],
];
for (const [name, n, k] of out) {
  writeFileSync(new URL(name, dir), png(scene(n), k));
  console.log('geschrieben:', 'public/icons/' + name);
}
