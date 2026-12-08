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

// ---------- Das Motiv: die Burg aus dem Spiel auf der Wiese ----------
const { cv, px, hash, vnoise, bayer, sprite } = await import('../src/pixel/core.js');
const S = await import('../src/pixel/sprites.js');
const { PAL } = S;

function scene(N) {
  const [c, g] = cv(N, N);
  const cx = Math.floor(N / 2), base = Math.floor(N / 2) + 20; // Fußpunkt der Burg
  // Wiese mit weichen Flecken und Halmen
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(g, vnoise(x + 300, y, 9) + bayer(x, y) * 0.25 > 0.6 ? PAL.grass[0] : PAL.grass[1], x, y);
  for (let i = 0; i < N; i++) {
    const h = hash(i, 77), x = h % N, y = (h >>> 8) % N;
    px(g, PAL.grass[2], x, y); px(g, PAL.grass[2], x + 1, y - 1); px(g, PAL.grass[2], x + 2, y);
    if (i % 4 === 0) px(g, PAL.grass[3], (x + 5) % N, (y + 3) % N);
  }
  // Sandweg zum Tor
  for (let y = base - 3; y < N; y++) {
    const half = 3 + Math.floor((y - base) / 3), off = Math.round(Math.sin((y - base) / 3) * 1.2);
    for (let x = cx - half + off; x <= cx + half + off; x++) {
      const edge = x === cx - half + off || x === cx + half + off;
      px(g, edge ? PAL.sand[2] : hash(x, y) % 7 === 0 ? PAL.sand[1] : PAL.sand[0], x, y);
    }
  }
  // Schatten unter der Burg
  g.fillStyle = 'rgba(20,60,10,0.28)';
  g.fillRect(cx - 14, base, 29, 1); g.fillRect(cx - 12, base + 1, 25, 1);
  // Bäume hinten, Burg, Bäume vorne (jedes Objekt mit eigenem Umriss)
  // Kleine Symbole: Bäume nur am Rand, damit die Burg frei steht
  const small = N < 56, side = Math.floor((N - 30) / 2) - 2;
  g.drawImage(sprite(N, N, o => {
    if (small) { S.pine(o, 2, base - 14, 13); S.pine(o, N - 3, base - 18, 14); }
    else { S.pine(o, cx - 15 - side, base - 12, 15); S.pine(o, cx + 15 + side, base - 15, 16); }
  }), 0, 0);
  g.drawImage(sprite(N, N, o => S.castle(o, cx, base)), 0, 0);
  g.drawImage(sprite(N, N, o => {
    if (small) { S.treeRound(o, 0, N + 4, 5); S.treeRound(o, N - 1, N + 5, 5); return; }
    S.treeRound(o, cx - 13 - side, N + 1, 6);
    S.treeRound(o, cx + 14 + side, N + 2, 7);
    S.bush(o, cx - 8, N + 1, PAL.leaf, 3);
  }), 0, 0);
  return c;
}

const dir = new URL('../public/icons/', import.meta.url);
mkdirSync(dir, { recursive: true });
const out = [
  ['icon-180.png', 45, 4], // iPad / iPhone Home-Bildschirm
  ['icon-192.png', 48, 4],
  ['icon-512.png', 64, 8],
];
for (const [name, n, k] of out) {
  writeFileSync(new URL(name, dir), png(scene(n), k));
  console.log('geschrieben:', 'public/icons/' + name);
}
