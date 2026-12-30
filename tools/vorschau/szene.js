// Vorschau (noch nicht im Spiel): malt ein Bild vom Tal mit viel Platz, Flüssen und neuen Leuten.
// Boden, Bäume, Schatten und Licht rechnet es genauso wie src/render/world.js, damit es nach dem Spiel aussieht.
import { cv, px, hash, vnoise, sprite, hexRgb, castShadow } from '../../src/pixel/core.js';
import { LOOK, PAL, mixHex, lookCache } from '../../src/pixel/look.js';
import { meadow, meadowColors, waterTone, tuft, bankPal } from '../../src/pixel/nature.js';
import { seasonPal } from '../../src/pixel/extra.js';
import * as S from '../../src/pixel/sprites.js';
import { landSprite } from '../../src/pixel/lands.js';
import { levelSprite, LEVEL_OWN } from '../../src/pixel/stufen.js';
import { WERK_WINDOWS, upperWindow, wareIcon } from '../../src/pixel/werk.js';
import { cellArt, World } from '../../src/render/world.js';
import { figur } from './figuren.js';
import * as F from './fluss.js';

const cached = lookCache();
const FENSTER = { settlement: [[2, 10, 3, 2], [13, 17, 3, 2]], city: [[12, 4, 1, 2], [2, 8, 1, 3], [22, 8, 1, 3]], saegewerk: [[3, 12, 3, 2]], ziegelei: [[3, 11, 3, 2]], schmiede: [[3, 11, 3, 2]], muehle: [[12, 12, 1, 1]], weberei: [[3, 12, 3, 2]], ...WERK_WINDOWS };

// ---------- Linien ----------
// Ecken abrunden (Chaikin), Anfang und Ende bleiben
export function rund(pts, n = 3) {
  for (let k = 0; k < n; k++) {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], t = 0.27;
      if (i) out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      if (i + 2 < pts.length) out.push([bx - (bx - ax) * t, by - (by - ay) * t]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}
// Punkt auf einer Linie: t in Pixeln vom Anfang. Gibt [x, y, Richtung x, Richtung y] zurück
export function auf(pts, t) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay);
    if (t <= l) return [ax + (bx - ax) * t / l, ay + (by - ay) * t / l, (bx - ax) / l, (by - ay) / l];
    t -= l;
  }
  return null;
}
function abstand(W, H, linien, extra = 0) {
  const f = new Float32Array(W * H).fill(99);
  for (const { pts, r } of linien) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], m = r + 8 + extra, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - m)); y < Math.min(H, Math.max(ay, by) + m); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - m)); x < Math.min(W, Math.max(ax, bx) + m); x++) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), d = Math.hypot(x - ax - t * dx, y - ay - t * dy) - r;
      if (d < f[y * W + x]) f[y * W + x] = d;
    }
  }
  return f;
}

// ---------- Boden ----------
// s = { fluesse: [{ pts, r }], wege: [{ pts, r }], meer: y => x (Küste) oder null, acker: [[x, y, w, h]] }
function boden(s) {
  const { W, H } = s, [c, g] = cv(W, H), img = g.createImageData(W, H), d = img.data;
  const sp = seasonPal(-1), G = meadowColors(sp.grass), P = bankPal(sp), WA = P.WA, SA = P.SA;
  const PSH = hexRgb(sp.grass[2]), ERD = hexRgb(mixHex(PAL.sand[2], PAL.trunkD, 0.35)), ERDD = hexRgb(mixHex(PAL.trunkD, PAL.sand[2], 0.25)), TIEF = hexRgb(mixHex(PAL.water[4], '#1c2c58', 0.35));
  const fl = abstand(W, H, s.fluesse || []), wg = abstand(W, H, s.wege || []);
  const wob = (x, y) => (vnoise(x + 40, y + 9, 11) - 0.5) * 4 + (vnoise(x, y, 5) - 0.5) * 1.2;
  const nass = new Uint8Array(W * H), tief = new Float32Array(W * H).fill(99);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = fl[y * W + x] + wob(x, y);
    if (s.meer) v = Math.min(v, s.meer(y) - x + (vnoise(x, y, 14) - 0.5) * 3);
    tief[y * W + x] = v; if (v < 0) nass[y * W + x] = 1;
  }
  const put = (i, a) => { d[i * 4] = a[0]; d[i * 4 + 1] = a[1]; d[i * 4 + 2] = a[2]; d[i * 4 + 3] = 255; };
  const N = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : nass[y * W + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = tief[i];
    if (nass[i]) {
      // Oberes Ufer: eine kleine Kante aus Erde und darunter Schatten, dadurch liegt das Wasser tiefer als die Wiese
      const u = !N(x, y - 1) ? 1 : !N(x, y - 2) ? 2 : !N(x, y - 3) ? 3 : !N(x, y - 4) ? 4 : !N(x, y - 5) ? 5 : 0;
      if (u && u < 3) put(i, ERD); else if (u === 3) put(i, ERDD); else if (u) put(i, TIEF);
      else if (!N(x, y + 1) || (!N(x, y + 2) && hash(x >> 2, y) % 3)) put(i, WA[1]);
      else if (v > -2.4 && hash(x >> 2, y >> 1) % 5) put(i, WA[1]);
      else put(i, v < -6 && vnoise(x, y * 1.6, 22) > 0.52 ? WA[4] : waterTone(x, y, WA));
      continue;
    }
    if (v < 1) { put(i, SA[2]); continue; }
    if (v < 2.6 + (vnoise(x, y, 9) - 0.5) * 3) { put(i, hash(x, y) % 23 === 0 ? SA[2] : SA[1]); continue; }
    const p = wg[i] + (vnoise(x, y, 5) - 0.5) * 1.8;
    if (p < 0.8) { nass[i] = 2; put(i, p >= -0.2 ? SA[2] : p > -2.4 || hash(x, y) % 41 === 0 ? SA[1] : SA[0]); continue; }
    if (p < 1.8 || v < 3.8) { put(i, PSH); continue; }
    put(i, meadow(x + (s.sx || 0), y + (s.sy || 0), G));
  }
  g.putImageData(img, 0, 0);
  const frei = (x, y) => [[-1, 0], [3, 0], [1, -2], [1, 2]].every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && Y >= 0 && X < W && Y < H && !nass[Y * W + X] && tief[Y * W + X] > 4; });
  for (let gy = 0; gy < H; gy += 8) for (let gx = 0; gx < W; gx += 8) {
    const h = hash(gx + 5, gy + 3);
    if (vnoise(gx, gy, 26) < 0.5 || h % 5 < 2) continue;
    const x = gx + (h % 6), y = gy + ((h >>> 4) % 6);
    if (frei(x, y)) tuft(g, x, y, (h >>> 8) % 4 === 0 ? sp.grass[3] : sp.grass[2], h >>> 11);
  }
  const FL = [['#ffffff', '#ffd24a'], ['#ffdc58', '#e88a28'], ['#ff94b4', '#ffffff'], ['#a08af0', '#ffe9a0']];
  for (let gy = 0; gy < H; gy += 34) for (let gx = 0; gx < W; gx += 34) {
    const h = hash(gx * 3 + 1, gy * 7 + 2); if (h % 100 > 52) continue;
    const [a, b] = FL[(h >>> 9) % 4], n = 3 + (h >>> 13) % 4, mx = gx + (h >>> 3) % 34, my = gy + (h >>> 6) % 34;
    for (let i = 0; i < n; i++) { const q = hash(mx + i * 17, my + i * 5), x = mx + (q % 17) - 8, y = my + ((q >>> 5) % 11) - 5; if (!frei(x, y)) continue; if ((q >>> 9) % 3) { px(g, a, x - 1, y); px(g, a, x + 1, y); px(g, a, x, y - 1); px(g, sp.grass[2], x, y + 1); px(g, b, x, y); } else { px(g, a, x, y); px(g, sp.grass[2], x, y + 1); } }
  }
  // Strömung: kurze helle Striche, die mit dem Fluss laufen
  for (const f of s.fluesse || []) {
    let L = 0; for (let i = 0; i + 1 < f.pts.length; i++) L += Math.hypot(f.pts[i + 1][0] - f.pts[i][0], f.pts[i + 1][1] - f.pts[i][1]);
    for (let t = 4; t < L - 8; t += 9) {
      const h = hash(Math.round(t), Math.round(f.pts[0][1]) + 5), q = ((h % 100) / 100 - 0.5) * (f.r * 1.3), n = 3 + (h >>> 8) % 5;
      for (let k = 0; k < n; k++) { const a = auf(f.pts, t + k); if (!a) break; const x = Math.round(a[0] - a[3] * q), y = Math.round(a[1] + a[2] * q); if (N(x, y) === 1 && N(x, y - 6) === 1 && x >= 0 && x < W) px(g, k > n - 3 ? PAL.water[3] : PAL.water[1], x, y); }
    }
  }
  return { c, nass, tief };
}

// ---------- Bäume und Felder ----------
function baum(typ, v) {
  if (typ === 'schilf') return cached('schilf' + v, () => sprite(64, 64, g => { for (let i = 0; i < 5 + v * 3; i++) { const x = 28 + i + (i % 2) - v, h = 4 + hash(i, v + 2) % 6; px(g, PAL.leaf[1], x, 58 - h, 1, h); px(g, PAL.leaf[2], x, 58 - h, 1, h - 2); if (i % 3 === 1) px(g, '#9a5e34', x, 56 - h, 1, 3); else px(g, PAL.leafB[3], x, 58 - h, 1, 1); } }, null));
  return cached(`b${typ}${v}`, () => sprite(64, 64, g => {
    if (typ === 'tanne') S.pine(g, 32, 58, 16 + v * 3);
    else if (typ === 'herbst') S.treeRound(g, 32, 58, 5 + v, PAL.leafAutumn);
    else if (typ === 'bluete') S.treeRound(g, 32, 58, 5 + (v >> 1), PAL.blossom);
    else if (typ === 'baumB') S.treeRound(g, 32, 58, 5 + v, PAL.leafB);
    else if (typ === 'busch') S.bush(g, 32, 58, v ? PAL.leaf : PAL.leafB, 2 + v);
    else if (typ === 'heu') S.haystack(g, 32, 58);
    else if (typ === 'stein') S.rock(g, 32, 58, 2 + v);
    else if (typ === 'berg') S.peak(g, 32, 58, 18 + v * 9, 11 + v * 4);
    else S.treeRound(g, 32, 58, 5 + v);
  }));
}
// Großer Acker, Weide und Wald, die den neuen Platz auch ausfüllen
const W_ = () => PAL.wheat;
const FELD = {
  // Kornfeld mit ausgefransten Rändern: Reihen von Halmen, die hinteren zuerst
  // Kornfeld mit leicht ausgefransten Rändern: Reihen von Halmen, die hinteren zuerst
  acker: (w, h) => { const [c, g] = cv(w + 8, h + 16), A = W_(), n = Math.floor(h / 5);
    const rand = (r, k) => (r === 0 || r === n - 1 ? 3 : 0) + hash(r + w, k + h) % 3;
    g.drawImage(sprite(w + 8, h + 16, o => {
      for (let r = 0; r < n; r++) px(o, mixHex(A[0], PAL.trunkD, 0.45), 4 + rand(r, 1), 11 + r * 5, w - rand(r, 1) - rand(r, 2), 6);
      for (let r = 0; r < n; r++) for (let x = rand(r, 1); x < w - rand(r, 2) - 1; x += 2) { const k = hash(x, r * 5 + w), t = (k >>> 3) % 2, X = x + 4, Y = r * 5 + 13; px(o, A[0], X, Y - 1, 2, 4); px(o, A[1], X + 1, Y - 1, 1, 3); px(o, A[k % 5 === 0 ? 3 : 2], X, Y - 4 - t, 2, 3); px(o, A[1], X, Y - 2 - t, 1, 1); }
    }), 0, 0); return c; },
  weide: (w, h) => sprite(w + 4, h + 10, o => {
    const z = y => { px(o, PAL.wood[1], 2, y, w, 1); px(o, PAL.wood[0], 2, y + 3, w, 1); for (let x = 2; x <= w; x += 6) { px(o, PAL.wood[2], x, y - 2, 2, 7); px(o, PAL.wood[0], x, y - 2, 1, 6); } px(o, PAL.wood[2], w + 1, y - 2, 1, 7); };
    z(4); for (const x of [2, w]) for (let y = 4; y < h; y += 6) px(o, PAL.wood[1], x, y, 1, 6);
    z(h + 3);
  }),
};

// ---------- Szene ----------
export class Szene {
  constructor(W, H, o = {}) { Object.assign(this, { W, H, fluesse: [], wege: [], dinge: [], oben: [], lampen: [], fenster: [], meer: null, stil: 'A' }, o); }
  fluss(pts, r = 10) { const f = { pts: rund(pts), r }; this.fluesse.push(f); return f.pts; }
  weg(pts, r = 4) { this.wege.push({ pts: rund(pts, 2), r }); return this; }
  // Bild mit Fußpunkt (x, y); ox, oy = Fußpunkt im Bild
  ding(img, x, y, ox, oy, { schatten = true, z = 0 } = {}) { this.dinge.push({ img, x: Math.round(x - ox), y: Math.round(y - oy), z: y + z, fuss: oy, schatten }); return this; }
  baum(typ, x, y, v = 1) { return this.ding(baum(typ, v), x, y, 32, 58); }
  // Gebäude: (x, y) = Mitte der Unterkante
  haus(id, x, y, stufe = 2) {
    const img = id === 'settlement' || id === 'city' || id === 'castle' ? cellArt(id) : levelSprite(id, stufe);
    this.ding(img, x, y, S.CELL_OX + 12, S.CELL_OY + 24, {});
    const f = FENSTER[id] || [];
    if (!(LEVEL_OWN.has(id) && stufe >= 3)) for (const [dx, dy, w, h] of f) { this.fenster.push([x - 12 + dx, y - 24 + dy, w, h, y]); if (stufe >= 3 && !LEVEL_OWN.has(id) && w === 3 && dx < 5) this.fenster.push([x - 12 + dx, y - 24 + upperWindow(id, dy), w, h, y]); }
    return this;
  }
  land(res, x, y) { return this.ding(landSprite(1, res), x, y, S.CELL_OX + 12, S.CELL_OY + 24, { schatten: false }); }
  acker(x, y, w = 34, h = 24) { this.ding(cached(`acker${w}${h}`, () => FELD.acker(w, h)), x, y, (w >> 1) + 4, h + 12, { schatten: false, z: -h * 0.5 }); this.ding(cached('vs', () => sprite(20, 24, o => S.scarecrow(o, 10, 21))), x - 5, y - 8, 10, 21); return this; }
  weide(x, y, w = 36, h = 24) {
    const img = cached(`weide${w}${h}`, () => FELD.weide(w, h)), hinten = cv(img.width, img.height), vorn = cv(img.width, img.height);
    hinten[1].drawImage(img, 0, 0, img.width, h - 2, 0, 0, img.width, h - 2); vorn[1].drawImage(img, 0, h - 2, img.width, 12, 0, h - 2, img.width, 12);
    this.ding(hinten[0], x, y, (w >> 1) + 2, h + 7, { schatten: false, z: -h }); this.ding(vorn[0], x, y, (w >> 1) + 2, h + 7, { schatten: false, z: 2 });
    const sch = cached('schaf', () => sprite(16, 14, o => S.sheep(o, 7, 12))), L = cv(16, 14); L[1].translate(16, 0); L[1].scale(-1, 1); L[1].drawImage(sch, 0, 0);
    for (const [dx, dy, l] of [[-9, -13, 0], [6, -11, 1], [-3, -4, 1], [11, -3, 0]]) this.ding(l ? L[0] : sch, x + dx, y + dy, 7, 12);
    return this;
  }
  wald(x, y, n = 7, saat = 1) {
    for (let i = 0; i < n; i++) { const h = hash(saat * 31 + i, 77), a = i / n * Math.PI * 2 + saat, r = i ? 9 + h % 9 : 0; this.baum(['tanne', 'baum', 'baumB', 'tanne', 'herbst'][h % 5], x + Math.cos(a) * r * 1.35, y - 9 + Math.sin(a) * r * 0.75, (h >>> 6) % 3); }
    return this;
  }
  wer(nr, x, y, o = {}) { return this.ding(figur(o.stil || this.stil, nr, o), x, y, 11, 22, { schatten: true }); }
  teil(t, x, y, o = {}) { return this.ding(t.img, x, y, t.ax, t.ay, o); }
  steg(seite, x, y, was = null, kran = true) { return this.teil(F.steg(seite, was, kran), x, y, { schatten: false, z: seite === 'n' ? 2 : -4 }); }
  // Floß mit Bugwelle
  floss(was, x, y, laengs = false, dir = 1) {
    const t = F.floss(was, laengs);
    this.ding(cached(`welle${laengs}${dir}`, () => { const [c, g] = cv(56, 56), w = (a, x, y, l, h = 1) => { g.fillStyle = `rgba(255,240,206,${a})`; g.fillRect(x, y, l, h); };
      g.save(); if (dir < 0) { if (laengs) { g.translate(0, 56); g.scale(1, -1); } else { g.translate(56, 0); g.scale(-1, 1); } }
      if (!laengs) { w(0.95, 41, 23, 1, 7); w(0.8, 42, 24, 1, 5); w(0.8, 39, 31, 2); w(0.6, 38, 21, 3); w(0.8, 17, 33, 20); w(0.5, 13, 34, 9); w(0.7, 6, 25, 8); w(0.5, 2, 28, 9); w(0.6, 7, 31, 6); w(0.35, 0, 23, 5); }
      else { w(0.95, 23, 35, 9); w(0.8, 25, 36, 5); w(0.7, 20, 14, 1, 16); w(0.7, 34, 14, 1, 16); w(0.6, 24, 6, 1, 7); w(0.6, 29, 4, 1, 8); }
      g.restore(); return c; }), x, y, 28, 30, { schatten: false, z: -2 });
    return this.ding(t.img, x, y, t.ax, t.ay, { schatten: false });
  }
  lampe(x, y) { this.lampen.push([x, y]); return this.ding(cached('lampe', () => sprite(9, 18, o => { px(o, PAL.wood[2], 4, 7, 1, 10); px(o, PAL.wood[1], 3, 15, 3, 2); px(o, '#3a3040', 2, 2, 5, 5); px(o, '#ffe27a', 3, 3, 3, 3); px(o, '#fffbe0', 4, 3, 1, 2); px(o, '#3a3040', 3, 1, 3, 1); })), x, y, 4, 17); }
  // Seerosen, Schilf und Steine am Wasser, Wald am Rand
  ufer(b, dichte = 22) {
    for (let gy = 10; gy < this.H; gy += dichte) for (let gx = 6; gx < this.W; gx += dichte) {
      const h = hash(gx, gy + 71), x = gx + h % dichte, y = gy + (h >>> 5) % dichte, i = Math.round(y) * this.W + Math.round(x), v = b.tief[i];
      if (v === undefined || b.nass[i] === 2 || this.belegt(x, y, 12)) continue;
      if (v > -2 && v < 2.5) this.baum((h >>> 9) % 4 === 0 ? 'stein' : 'schilf', x, y, (h >>> 12) % 2);
      else if (v < -4 && v > -9 && (h >>> 9) % 3 === 0 && !this.meer) this.ding(cached('rose' + (h >>> 14) % 2, () => sprite(10, 7, o => { px(o, '#5a9a4a', 2, 2, 6, 3); px(o, '#8ac860', 3, 2, 4, 1); px(o, '#3a6a3a', 5, 4, 1, 1); if ((h >>> 14) % 2) { px(o, '#ff94b4', 4, 1, 2, 2); px(o, '#ffffff', 4, 1, 1, 1); } }, null)), x, y, 5, 4, { schatten: false });
    }
  }
  belegt(x, y, m = 14) { return this.dinge.some(d => { const cx = d.x + d.img.width / 2, w = Math.min(16, d.img.width / 2); return Math.abs(cx - x) < w + m * 0.6 && y - d.z > -m * 0.8 && y - d.z < m + 14; }) || (this.sperre || []).some(([a, b, c, e]) => x > a && x < c && y > b && y < e); }

  malen(licht = null) {
    const { W, H } = this, b = this.b = boden(this), [c, g] = cv(W, H);
    g.drawImage(b.c, 0, 0);
    this.ufer(b);
    if (this.streu) for (let gy = 8; gy < H + 20; gy += this.streu) for (let gx = 0; gx < W; gx += this.streu) {
      const h = hash(gx + 13, gy + 7), x = gx + h % this.streu, y = gy + (h >>> 5) % this.streu, i = Math.min(H - 1, y) * W + Math.min(W - 1, x);
      if (h % 100 > (this.streuN || 40) || b.nass[i] || b.tief[i] < 6 || this.belegt(x, y, 17) || [[-6, 0], [6, 0], [0, -4], [0, 4]].some(([p, q]) => b.nass[Math.min(H - 1, Math.max(0, y + q)) * W + x + p])) continue;
      const r = (h >>> 9) % 20; this.baum(r < 5 ? 'baum' : r < 8 ? 'tanne' : r < 11 ? 'herbst' : r < 13 ? 'bluete' : r < 17 ? 'busch' : r < 19 ? 'stein' : 'heu', x, y, (h >>> 14) % 2);
    }
    const L = this.dinge.slice().sort((p, q) => p.z - q.z);
    // Schatten in einer Schicht
    const [sc, sg] = cv(W, H);
    for (const d of L) if (d.schatten) { const s = (d.img._s ||= castShadow(d.img, d.fuss)); sg.drawImage(s.c, d.x + s.ox, d.y + s.oy); }
    g.globalAlpha = LOOK.shade.a; g.drawImage(sc, 0, 0); g.globalAlpha = 1;
    for (const d of L) g.drawImage(d.img, d.x, d.y);
    this.lichtMalen(g, licht);
    for (const f of this.oben) f(g);
    return c;
  }
  lichtMalen(g, stunde) {
    const { W, H } = this;
    for (const [mode, a, m, z] of LOOK.light || []) { const lg = g.createLinearGradient(W, 0, W * 0.12, H); lg.addColorStop(0, a); lg.addColorStop(0.45, m); lg.addColorStop(1, z); g.save(); g.globalCompositeOperation = mode; g.fillStyle = lg; g.fillRect(0, 0, W, H); g.restore(); }
    if (stunde == null) return;
    const l = World.light(stunde, 1), [r, gg, b] = l.rgb;
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, W, H); g.restore();
    g.fillStyle = `rgba(${l.over.join()},${l.overA})`; g.fillRect(0, 0, W, H);
    const halo = (x, y, a) => { for (const [q, w] of [[0.07, 9], [0.10, 6], [0.16, 4]]) { g.fillStyle = `rgba(255,196,90,${q * a})`; for (let i = -w; i <= w; i++) { const k = Math.round(Math.sqrt(w * w - i * i)); g.fillRect(Math.round(x) - k, Math.round(y) + i, k * 2, 1); } } };
    const verdeckt = (x, y, z) => this.dinge.some(d => d.z > z + 2 && x > d.x + 4 && x < d.x + d.img.width - 4 && y > d.y + d.img.height * 0.35 && y < d.z);
    for (const [x, y, w, h, z] of this.fenster) { if (verdeckt(x, y, z)) continue; halo(x + w / 2, y + h / 2, l.glow); g.fillStyle = `rgba(255,222,90,${l.glow})`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,250,210,0.9)'; g.fillRect(x, y, 1, 1); }
    for (const [x, y] of this.lampen) {
      halo(x, y - 12, l.glow * 1.5); g.fillStyle = '#ffe48a'; g.fillRect(x - 1, y - 14, 3, 3); g.fillStyle = '#fffbe0'; g.fillRect(x, y - 14, 1, 2);
      // Spiegelung im Wasser
      for (let k = 3; k < 26; k++) { const i = (Math.round(y) + k) * W + Math.round(x); if (this.b.nass[i] === 1 && this.b.tief[i] < -3 && k % 2) { g.fillStyle = `rgba(255,214,110,${0.6 * l.glow * (1 - k / 30)})`; g.fillRect(Math.round(x) - 2 + (k % 3), Math.round(y) + k, 4 - (k % 3), 1); } }
    }
  }
}
export { F, wareIcon, px, sprite, cv, LOOK, PAL, S, hash };
