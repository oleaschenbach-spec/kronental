// Fürstenhof: alles rund ums Wasser in der Welt. Der Strom links, große Flüsse (ganze Felder), Bäche (in den Lücken dazwischen),
// Stege, Brücken, Wasserräder und die Boote.
// w = die Welt (world.js), Koordinaten sind Karten-Pixel wie dort (ohne w.ex und w.ey).
import { px, hash, vnoise, hexRgb } from '../pixel/core.js';
import { PAL, mixHex } from '../pixel/look.js';
import { waterTone, bankPal } from '../pixel/nature.js';
import * as F from '../pixel/fluss.js';
import { calm } from '../ui/feel.js';

export const RIVER = 12, CANAL = 10, BACH = 4.5;   // halbe Breite vom Strom, von den gegrabenen Flüssen und von den Bächen
const key = (x, y) => `${x},${y}`, unkey = k => k.split(',').map(Number);
export const mid = (w, k) => { const [x, y] = unkey(k); return [w.gx(x) + 12, w.gy(y) + 14]; };
// Ein Bach läuft von Ecke zu Ecke ('b3,4' = rechts unter dem Feld 3,4, siehe hoffluss.js). Er liegt nah am Haus darüber, damit ihn das Dach darunter nicht verdeckt.
const isB = k => k[0] === 'b', ecke = k => unkey(k.slice(1));
const ort = (w, k) => { if (!isB(k)) return mid(w, k); const [x, y] = ecke(k); return [w.gx(x) + 32, w.gy(y) + 30]; };

export const spotOf = ort;

// Ecken abrunden, Anfang und Ende bleiben
function rund(pts, n = 3) {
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
// Linie als Tabelle: für jeden Pixel Länge ein Punkt [x, y, Richtung x, Richtung y]
function table(pts) {
  const out = [];
  let left = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    let t = left;
    for (; t < l; t++) out.push([ax + (bx - ax) * t / l, ay + (by - ay) * t / l, (bx - ax) / l, (by - ay) / l]);
    left = t - l;
  }
  return out;
}

// ---------- Verlauf ----------
// cells = { Stück Wasser: { a: Einlauf, c: Mitte, m: hier legt man an, outs: { nächstes Stück: Punkte }, end: Punkte oder null, dir } }, list = alle Linien zum Malen
export function course(w) {
  const cells = {}, down = {}, list = [], big = [], N = w.G.N;
  for (let y = -w.ey - 20; y < w.H - w.ey + 20; y += 10) big.push([w.G.rx(y), y]);
  list.push({ pts: big, r: RIVER, big: true });
  const wet = [...Object.entries(w.grid).filter(([, c]) => c.type === 'water'), ...Object.entries(w.bach || {})];
  for (const [k, c] of wet) if (c.up !== 'fluss') (down[c.up] ||= []).push(k);
  for (const [k, g] of wet) {
    const klein = isB(k), c = ort(w, k), src = g.up === 'fluss', up = src ? null : ort(w, g.up), r = klein ? BACH : CANAL;
    // (ein Bach aus einem großen Fluss beginnt mitten im Fluss)
    const a = src ? [w.G.rx(c[1]), c[1]] : klein && !isB(g.up) ? up : [(up[0] + c[0]) / 2, (up[1] + c[1]) / 2];
    const dx = c[0] - a[0], dy = c[1] - a[1], dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const o = cells[k] = { a, c, m: !klein ? c : src ? [w.gx(0) + 12, c[1]] : a, outs: {}, end: null, dir };
    for (const n of down[k] || []) {
      if (!klein && isB(n)) continue;
      const d = ort(w, n), b = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
      o.outs[n] = (b[0] - c[0]) * dir[1] || (b[1] - c[1]) * dir[0] || (dx && dy) ? rund([a, c, b]) : [a, c, b];
      list.push({ pts: o.outs[n], r, klein, k, neu: g.neu });
    }
    if (!Object.keys(o.outs).length) {
      const x = klein ? ecke(k)[0] + 1 : unkey(k)[0], sea = x === N - 1 && dir[0] > 0;   // ganz rechts läuft der Fluss ins Meer
      o.end = [a, c, sea ? [w.G.shoreX(c[1]) + 14, c[1]] : [c[0] + dir[0] * 3, c[1] + dir[1] * 3]];
      list.push({ pts: o.end, r, klein, k, neu: g.neu });
      if (klein && !sea) list.push({ pts: [c, [c[0] + dir[0] * 2, c[1] + dir[1] * 2]], r: BACH + 2, klein, teich: true, k, neu: g.neu });   // ein kleiner Teich am Ende
    }
  }
  for (const l of list) l.tab = table(l.pts);
  return { cells, list, ways: new Map() };
}
// Woran erkennt man, dass ein Feld Fluss neu gemalt werden muss?
export function waterSigs(grid, bach = {}) {
  const out = {}, add = (k, v) => { const q = isB(k) ? k.slice(1) : k; out[q] = (out[q] || '') + v; };
  for (const [k, c] of Object.entries(bach)) { add(k, `b${c.up}${c.neu ? 'n' : ''}`); if (c.up !== 'fluss') add(c.up, '>' + k); }
  for (const [k, c] of Object.entries(grid)) if (c.type === 'water') { out[k] = (out[k] || '') + `w${c.up}${c.neu ? 'n' : ''}${c.bridge || ''}`; if (c.up !== 'fluss') out[c.up] = (out[c.up] || '') + '>' + k; }
  return out;
}

// ---------- Malen ----------
// Farbe vom Eis an einer Stelle (v = Abstand zum Ufer, im Wasser unter 0)
function eis(x, y, v, WA, SN) {
  const n = vnoise(x + 7, y * 1.3, 17), r = vnoise(x * 1.2 + 90, y + 31, 13);
  if (v > -3.4 && vnoise(x, y, 7) > 0.42) return SN[0];
  if (n > 0.66) return n > 0.7 ? SN[0] : SN[1];                // Schneewehen
  if (Math.abs(r - 0.5) < 0.016) return WA[3];                 // Risse
  return n < 0.3 ? WA[4] : hash(x >> 2, y) % 17 === 0 ? WA[2] : WA[0];
}
// Wasser, Ufer und frische Gräben in den Ausschnitt malen (img = Pixel ab x0, y0). kind: 2 = Wasser, 3 = Ufer, 4 = Graben
export function paintWater(w, d, x0, y0, x1, y1, sp) {
  const { W, H, ex, ey, kind } = w, P = bankPal(sp), WA = P.WA, SA = P.SA;
  const SN = [hexRgb(sp.grass[1]), hexRgb(sp.grass[2])], PSH = hexRgb(sp.grass[2]), ERD = hexRgb(mixHex(PAL.sand[2], PAL.trunkD, 0.35)), ERDD = hexRgb(mixHex(PAL.trunkD, PAL.sand[2], 0.25)), TIEF = hexRgb(mixHex(PAL.water[4], '#1c2c58', 0.35));
  // Etwas mehr als der Ausschnitt, weil das Ufer von den Nachbarn abhängt
  const X0 = Math.max(0, x0 - 1), Y0 = Math.max(0, y0 - 6), X1 = Math.min(W, x1 + 1), Y1 = Math.min(H, y1 + 3), bw = X1 - X0, bh = Y1 - Y0;
  const f = new Float32Array(bw * bh).fill(99), g = new Float32Array(bw * bh).fill(99), klein = new Uint8Array(bw * bh);
  const wob = (x, y) => (vnoise(x + 40, y + 9, 11) - 0.5) * 3.6 + (vnoise(x, y, 5) - 0.5) * 1.2;
  for (const l of w.water.list) {
    const t = l.neu ? g : f, m = l.r + 8, wm = l.klein ? 0.4 : 1;
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const [ax, ay] = l.pts[i], [bx, by] = l.pts[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const a = Math.max(X0, Math.floor(Math.min(ax, bx) - m + ex)), b = Math.min(X1, Math.ceil(Math.max(ax, bx) + m + ex)), c = Math.max(Y0, Math.floor(Math.min(ay, by) - m + ey)), e = Math.min(Y1, Math.ceil(Math.max(ay, by) + m + ey));
      for (let Y = c; Y < e; Y++) for (let X = a; X < b; X++) {
        const x = X - ex, y = Y - ey, q = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), v = Math.hypot(x - ax - q * dx, y - ay - q * dy) - l.r, k = (Y - Y0) * bw + X - X0;
        if (v - 3 * wm >= t[k]) continue;
        const u = v + wob(x, y) * wm;
        if (u < t[k]) { t[k] = u; klein[k] = l.klein ? 1 : 0; }
      }
    }
  }
  const nass = new Uint8Array(bw * bh);
  for (let k = 0; k < f.length; k++) {
    const X = X0 + k % bw, Y = Y0 + Math.floor(k / bw);
    if (f[k] < 0 || w.base.kind[Y * W + X] === 2) nass[k] = 1; else if (g[k] < 0) nass[k] = 2;
  }
  const N = (X, Y) => (X < X0 || Y < Y0 || X >= X1 || Y >= Y1 ? 1 : nass[(Y - Y0) * bw + X - X0]);
  for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
    const k = (Y - Y0) * bw + X - X0, v = f[k], q = g[k];
    if (v === 99 && q === 99) continue;
    const i = ((Y - y0) * (x1 - x0) + X - x0) * 4, x = X - ex, y = Y - ey, put = c => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
    if (w.base.kind[Y * W + X] === 2) continue;   // Meer
    if (v < 0) {
      kind[Y * W + X] = 2;
      // Oberes Ufer: eine Kante aus Erde und darunter Schatten, dadurch liegt das Wasser tiefer als die Wiese
      let u = 0;
      while (u < 5 && N(X, Y - u - 1) === 1) u++;
      // Der Bach ist schmal, da ist auch die Kante schmal
      if (klein[k]) {
        if (u < 1) put(ERD); else if (u === 1) put(ERDD); else if (u === 2) put(TIEF);
        else if (N(X, Y + 1) !== 1) put(WA[1]);
        else if (sp.snow) put(eis(x, y, v - 3, WA, SN));
        else put(waterTone(x, y, WA));
        continue;
      }
      if (u < 2) put(ERD); else if (u === 2) put(ERDD); else if (u < 5) put(TIEF);
      else if (N(X, Y + 1) !== 1 || (N(X, Y + 2) !== 1 && hash(x >> 2, y) % 3)) put(WA[1]);
      else if (v > -2.4 && hash(x >> 2, y >> 1) % 5) put(WA[1]);
      // Im Winter liegt Eis darauf: verwehter Schnee am Rand, feine Risse und helle Stellen
      else if (sp.snow) put(eis(x, y, v, WA, SN));
      else put(v < -6 && vnoise(x, y * 1.6, 22) > 0.52 ? WA[4] : waterTone(x, y, WA));
      continue;
    }
    if (q < 0) {
      // Frischer Graben: feuchte Erde, die Wand oben ist heller
      kind[Y * W + X] = 4;
      const u = !N(X, Y - 1) || !N(X, Y - 2) || !N(X, Y - 3);
      put(u ? ERD : hash(x, y) % 19 === 0 ? SA[2] : hash(x >> 1, y) % 9 === 0 ? ERD : ERDD);
      continue;
    }
    const s = Math.min(v, q);
    if (klein[k]) { if (s < 0.9) { kind[Y * W + X] = 3; put(SA[2]); } else if (s < 1.7 + (vnoise(x, y, 9) - 0.5) * 2) { kind[Y * W + X] = 3; put(SA[1]); } else if (s < 2.8) put(PSH); continue; }
    if (s < 1) { kind[Y * W + X] = 3; put(SA[2]); }
    else if (s < 2.6 + (vnoise(x, y, 9) - 0.5) * 3) { kind[Y * W + X] = 3; put(hash(x, y) % 23 === 0 ? SA[2] : SA[1]); }
    else if (s < 3.8) put(PSH);
  }
}

// ---------- Stege, Brücken, Schilf ----------
// Fußpunkt des Stegs an Ort k (side = Richtung zum Wasser): { x, y, art, z, seite }
export function dockAt(w, k, [dx, dy]) {
  const [x, y] = unkey(k), [mx, my] = mid(w, key(x + dx, y + dy));
  return dy > 0 ? { x: mx - 4, y: my - 5, z: my - 2, seite: 'u' } : dy < 0 ? { x: mx - 4, y: my + 8, z: my + 11, seite: 'o' }
    : dx > 0 ? { x: mx - 11, y: my + 5, z: my + 11, seite: 'r' } : { x: mx + 11, y: my + 5, z: my + 11, seite: 'l' };
}
// Der kleine Steg am Bach (side = Richtung zum Wasser)
function stegAt(w, k, [dx, dy]) {
  const [x, y] = unkey(k), gx = w.gx(x), gy = w.gy(y);
  return dy > 0 ? { x: gx + 5, y: gy + 27, z: gy + 25, seite: 'u' } : dy < 0 ? { x: gx + 25, y: gy - 4, z: gy - 5, seite: 'o' }
    : dx > 0 ? { x: gx + 26, y: gy + 18, z: gy + 18, seite: 'r' } : { x: gx - 2, y: gy + 18, z: gy + 18, seite: 'l' };
}

// ---------- Wasserräder ----------
// Das Rad steht am Ufer vom großen Fluss, auf der Seite, auf der die meisten Werkstätten stehen, die es antreibt (zu = ihre Felder)
function wheelSpot(w, k, zu = []) {
  const [mx, my] = mid(w, k), [x, y] = unkey(k), quer = w.water.cells[k]?.dir[0] !== 0;
  const s = Math.sign(zu.reduce((n, q) => { const [a, b] = unkey(q), d = quer ? b - y : a - x; return n + d * ((quer ? a === x : b === y) ? 1.5 : 1); }, 0)) || (quer ? -1 : 1);
  return quer ? [mx, my + (s < 0 ? 0 : 15)] : [mx + s * 12, my + 9];
}
// Bock aus dicken Balken, auf dem das Rad sitzt (gehört fest zum Bild)
const bock = (w, k, zu, put) => { const [x, y] = wheelSpot(w, k, zu); put(F.radbock(), x, y, y); };
// Wo sitzt das Zahnrad an der Werkstatt q, von der Radnabe (x, y) aus gesehen?
function gearSpot(w, q, x, y) {
  const [a, b] = unkey(q), cx = w.gx(a) + 12, cy = w.gy(b) + 12, dx = x - cx, dy = y - cy;
  // Schräg gegenüber sitzt es näher an der Hauswand, sonst schwebt es auf der Wiese
  const schief = Math.abs(dx) > 16 && dy < -8;
  return [cx + (schief ? Math.sign(dx) * 8 : Math.abs(dx) > 16 ? Math.sign(dx) * 12 : dx > 2 ? 7 : dx < -2 ? -7 : 0), dy > 8 ? cy + 9 : schief ? cy - 1 : dy < -8 ? cy - 9 : cy + 4];
}
// wheels = [{ k, eis, zu }]: Die Räder drehen sich mit der Strömung. Ein Seil läuft zu jeder Werkstatt, die das Rad antreibt, und dreht dort ein Zahnrad.
export function drawWheels(ctx, w, wheels, sec) {
  for (const { k, eis, zu } of wheels) {
    if (!w.water?.cells[k]) continue;
    const [x, y] = wheelSpot(w, k, zu), ruht = eis || calm(), b = ruht ? 0 : Math.floor(sec * 7) % 6, t = F.wasserrad(b, eis), X = Math.round(x) + w.ex, Y = Math.round(y) + w.ey;
    ctx.drawImage(t.img, X - t.ax, Y - t.ay);
    if (!eis) ctx.drawImage(F.gischt(Math.floor(sec * 5 + X) % 4), X - 12, Y - 6);
    w.drawFront(ctx, X - 14, Y - 26, X + 14, Y + 4, o => o.bridge || o.fy > Y);
    const nx = X, ny = Y - 11;
    for (const q of zu || []) {
      const [gx0, gy0] = gearSpot(w, q, x, y - 11), gx = Math.round(gx0) + w.ex, gy = Math.round(gy0) + w.ey, l = Math.hypot(gx - nx, gy - ny) || 1, ox = -(gy - ny) / l * 2, oy = (gx - nx) / l * 2;
      // zwei Stränge: einer läuft hin, einer zurück
      for (const s of [1, -1]) for (let i = 4; i < l - 3; i++) {
        const lauf = ((i * s - (ruht ? 0 : sec * 14)) % 5 + 5) % 5 < 2;
        px(ctx, lauf ? '#f4e4bc' : '#8a6844', Math.round(nx + (gx - nx) * i / l + ox * s), Math.round(ny + (gy - ny) * i / l + oy * s), 1, 1);
      }
      const z = F.zahnrad(ruht ? 0 : Math.floor(sec * 7) % 4);
      ctx.drawImage(z.img, gx - z.ax, gy - z.ay);
    }
  }
}
export function waterItems(w, list) {
  const put = (t, x, y, z, more = {}) => { const X = Math.round(x - t.ax), Y = Math.round(y - t.ay); list.push({ y: z, draw: g => g.drawImage(t.img, X, Y), occ: { img: t.img, X, Y, fy: z }, ...more }); };
  for (const [k, side] of Object.entries(w.docks || {})) {
    // Steht dort ein Wasserrad, bleibt der Steg ohne Kran (sonst sieht man das Rad nicht)
    const p = dockAt(w, k, side), [x, y] = unkey(k); put(F.steg(p.seite, !w.grid[key(x + side[0], y + side[1])]?.rad), p.x, p.y, p.z);
  }
  for (const [k, side] of Object.entries(w.stege || {})) { const p = stegAt(w, k, side); put(F.kleinsteg(p.seite), p.x, p.y, p.z); }
  // Kleine Stege, wo Wege über einen Bach führen. Die Kähne fahren darunter durch.
  for (const [x, y, dir, road] of w.planks || []) { const px0 = w.gx(x) + 12, py0 = y % 1 === 0 ? w.gy(y) + 15 : w.gy(y - 0.5) + 30; put(F.brett(dir, road), px0, py0, py0 - 12, { bridge: true }); }
  for (const [k, c] of Object.entries(w.bach || {})) {
    const o = w.water.cells[k], [x, y] = ecke(k), h = hash(x * 11 + 3, y * 7 + 5);
    if (c.neu) { if (h % 2) put(F.erdhaufen(0), o.m[0] + (o.dir[0] ? 0 : 9), o.m[1] + (o.dir[0] ? 9 : 4), o.m[1] + 9); }
    else if (o.end) put(F.schilf(h % 2), o.c[0] + 7, o.c[1] + 7, o.c[1] + 7);
  }
  for (const [k, c] of Object.entries(w.grid)) {
    if (c.type !== 'water') continue;
    const [mx, my] = mid(w, k), [x, y] = unkey(k), h = hash(x * 5 + 1, y * 9 + 2);
    if (c.bridge) { put(F.bruecke(c.bridge, 15), mx, my, my - 17, { bridge: true }); continue; }
    if (c.rad) { bock(w, k, (w.antrieb || {})[k], put); continue; }
    const quer = w.water.cells[k].dir[0] !== 0;
    if (c.neu) { const s = h % 2 ? 1 : -1; put(F.erdhaufen(h % 2), quer ? mx - 6 + h % 13 : mx + s * 17, quer ? my - 13 : my - 3, quer ? my - 13 : my - 3); continue; }
    if (h % 3 === 0 && !Object.entries(w.docks || {}).some(([q, [a, b]]) => key(...unkey(q).map((v, i) => v + [a, b][i])) === k)) put(F.schilf((h >>> 4) % 2), quer ? mx - 12 + (h >>> 5) % 24 : mx + ((h >>> 3) % 2 ? 12 : -12), quer ? my + 13 : my + (h >>> 5) % 14, my + 13, { occ: null });
  }
}

// ---------- Bewegung ----------
// Kleine Lichtstriche, die mit der Strömung treiben (nicht über Brücken, Stegen und Bäumen, siehe setOccluders)
export function drawFlow(ctx, w, sec) {
  if (w.season === 3) return;   // zugefroren
  const { W, H, ex, ey, kind } = w, still = calm(), cover = w.cover;
  for (const l of w.water.list) {
    if (l.neu || l.teich || !l.tab.length) continue;
    const L = l.tab.length, up = l.klein ? 3 : 5, n = Math.max(1, Math.round(L / (l.big ? 13 : 17))), sx = Math.round(l.pts[0][0] + l.pts[0][1] * 3);
    for (let i = 0; i < n; i++) {
      const h = hash(sx + i * 7, i + (l.big ? 90 : 5)), q = ((h % 100) / 100 - 0.5) * l.r * (l.klein ? 0.7 : 1.2), len = l.klein ? 2 + (h >>> 8) % 3 : 3 + (h >>> 8) % 4;
      const t = (i * L / n + (h >>> 12) % 9 + (still ? 0 : sec * (l.big ? 7 : 11 + (h >>> 16) % 4))) % L;
      ctx.fillStyle = (h >>> 5) % 3 ? PAL.water[3] : PAL.water[2];
      for (let j = 0; j < len; j++) {
        const p = l.tab[Math.floor(t) + j];
        if (!p) break;
        const x = Math.round(p[0] - p[3] * q) + ex, y = Math.round(p[1] + p[2] * q) + ey;
        if (x < 0 || y < 6 || x >= W || y >= H || kind[y * W + x] !== 2 || kind[(y - up) * W + x] !== 2) continue;
        if (cover?.[y * W + x]) continue;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}
// Fahrstrecke eines Floßes über die Felder way
function rail(w, way) {
  const id = way.join(' ');
  let r = w.water.ways.get(id);
  if (r) return r;
  const C = w.water.cells, near = (tab, p) => { let b = 0, m = 1e9; tab.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; b = i; } }); return b; };
  if (way.some(k => !C[k])) return null;
  const line = way.flatMap((k, i) => { const o = C[k]; return i + 1 < way.length ? o.outs[way[i + 1]] || [o.a, o.c] : (o.end || Object.values(o.outs)[0]); });
  const tab = table(line), a = near(tab, C[way[0]].m), b = near(tab, C[way[way.length - 1]].m), s = isB(way[0]) ? 7 : 14;
  r = way.length === 1 ? tab.slice(Math.max(0, a - s), a + s - 2) : tab.slice(a, b + 1);
  w.water.ways.set(id, r);
  return r;
}
// Wo ist das Floß? q = 0 bis 1, back = so viele Pixel dahinter (wenn mehrere warten)
export function raftAt(w, r) {
  const t = rail(w, r.way);
  if (!t?.length) return null;
  const [x, y, dx, dy] = t[Math.max(0, Math.min(t.length - 1, Math.round(r.q * (t.length - 1)) - (r.back || 0)))], laengs = Math.abs(dy) > Math.abs(dx);
  const tief = r.klein ? (laengs ? 5 : 2) : laengs ? 7 : 5;
  return { x: Math.round(x), y: Math.round(y) + tief, laengs, dir: (laengs ? dy : dx) < 0 ? -1 : 1 };
}

// ---------- Baumodus ----------
// plan = { cells: { Stück: { up, bridge } }, list: [Stücke], docks, stege: { Ort: Richtung }, planks, starts: [Stücke], marks: [Stücke], tool, art: 'bach' oder 'fluss' }
export function drawPlan(ctx, w, t) {
  const p = w.plan, { ex, ey } = w, puls = 0.6 + 0.4 * Math.sin(t / 260), still = calm(), hell = puls > 0.75 ? '#fff6c4' : '#ffd84a';
  const box = (k, fill, col) => { const b = w.box(...unkey(k)); ctx.fillStyle = fill; ctx.fillRect(b.x + 1, b.y + 1, b.n - 2, b.n - 2); if (col) w.corners(ctx, b.x, b.y, b.n, 0, col); };
  // Eine Ecke für den Bach: eine kleine Raute
  const raute = (k, n) => {
    const [x, y] = ort(w, k).map(Math.round), X = x + ex, Y = y + ey;
    for (const [col, m] of [[PAL.trunkD, n + 1], [hell, n], [PAL.water[1], n - 2]]) { ctx.fillStyle = col; for (let i = -m; i <= m; i++) ctx.fillRect(X - m + Math.abs(i), Y + i, (m - Math.abs(i)) * 2 + 1, 1); }
  };
  for (const k of [...(p.starts || []), ...(p.marks || [])]) if (isB(k)) raute(k, puls > 0.75 ? 6 : 5); else box(k, `rgba(255,244,170,${0.18 + 0.2 * puls})`, hell);
  if (!p.list?.length) return;
  const klein = isB(p.list[0]), R = klein ? BACH : 9;
  if (!klein) for (const k of p.list) box(k, 'rgba(255,246,196,0.24)');
  // Durchscheinendes Wasser, damit man den Verlauf schon sieht
  const seg = [];
  for (const k of p.list) { const c = ort(w, k), up = p.cells[k].up, a = up === 'fluss' ? [w.G.rx(c[1]) + RIVER - 1, c[1]] : ort(w, up); seg.push([a, c]); }
  ctx.save();
  ctx.globalAlpha = klein ? 0.8 : 0.62; ctx.fillStyle = PAL.water[1];
  const seen = new Set(), dot = (x, y) => { const q = `${x},${y}`; if (seen.has(q)) return; seen.add(q); ctx.fillRect(x * 2, y * 2, 2, 2); };
  for (const [a, b] of seg) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, xa = Math.min(a[0], b[0]) - R, xb = Math.max(a[0], b[0]) + R, ya = Math.min(a[1], b[1]) - R, yb = Math.max(a[1], b[1]) + R;
    for (let Y = Math.floor((ya + ey) / 2); Y * 2 < yb + ey; Y++) for (let X = Math.floor((xa + ex) / 2); X * 2 < xb + ex; X++) {
      const x = X * 2 + 1 - ex, y = Y * 2 + 1 - ey, q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
      if (Math.hypot(x - a[0] - q * dx, y - a[1] - q * dy) < R) dot(X, Y);
    }
  }
  ctx.restore();
  // Pfeile in Fließrichtung, sie wandern langsam mit
  const line = seg.flatMap(([a, b], i) => (i ? [b] : [a, b])), tab = table(rund(line, 2)), g = klein ? 2 : 3;
  for (let i = 8 + (still ? 0 : (t / 60) % 16); i < tab.length; i += 16) {
    const [x, y, dx, dy] = tab[Math.floor(i)], q = Math.abs(dx) > Math.abs(dy), s = Math.sign(q ? dx : dy) || 1;
    for (const [col, o] of [[PAL.trunkD, 1], ['#ffffff', 0]]) for (let k = -g; k <= g; k++) { const m = (g - Math.abs(k)) * s; px(ctx, col, Math.round(x) + ex + (q ? m : k), Math.round(y) + ey + (q ? k : m) + o, q ? 2 : 1, q ? 1 : 2); }
  }
  if (klein) raute(p.list[p.list.length - 1], 4);
  else for (const k of p.list) { const b = w.box(...unkey(k)); w.corners(ctx, b.x, b.y, b.n, 0, hell); }
  // Stege und Brücken, die danach von selbst entstehen (blass)
  ctx.globalAlpha = 0.72;
  const blass = (f, x, y) => ctx.drawImage(f.img, Math.round(x) + ex - f.ax, Math.round(y) + ey - f.ay);
  for (const k of p.list) if (p.cells[k].bridge) blass(F.bruecke(p.cells[k].bridge, 15), ...mid(w, k));
  for (const [k, side] of Object.entries(p.docks || {})) { const a = dockAt(w, k, side); blass(F.steg(a.seite), a.x, a.y); }
  for (const [k, side] of Object.entries(p.stege || {})) { const a = stegAt(w, k, side); blass(F.kleinsteg(a.seite), a.x, a.y); }
  ctx.globalAlpha = 1;
}
