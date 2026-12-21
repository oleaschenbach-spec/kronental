// Die Welt von oben: eine Lichtung mit dem Fürstentum, drumherum Wald, Fluss, Berge und Meer.
// Die Karte hat einen festen Kern (512 x 384). Ist der Bildschirm breiter oder höher,
// wächst die Landschaft einfach weiter (mehr Wald, mehr Meer).
//
// Damit das Neuzeichnen auf dem iPad schnell bleibt, wird alles, was sich nie ändert
// (Gelände, Wald oberhalb und unterhalb der Lichtung, Wolken), nur einmal gezeichnet.
import { cv, px, hash, vnoise, bayer, sprite, hexRgb } from '../pixel/core.js';
import * as S from '../pixel/sprites.js';
import { landSprite } from '../pixel/lands.js';
import { GRID, key, TAL_MIN, TAL_MAX, BLOCK, CLASSIC_X0 } from '../logic/game.js';
import { CMAPS, CLASSIC_CLEAR } from './classicmaps.js';
import * as XA from '../pixel/extra.js';
import * as WK from '../pixel/werk.js';
import { levelSprite, LEVEL_OWN } from '../pixel/stufen.js';

export const C = S.CELL;                 // 24 Pixel pro Feld
export const MAP_W = 512, MAP_H = 384;
export const OX = 112, OY = 48;          // linke obere Ecke der Lichtung (Kartenkoordinaten)
const N = GRID;

// Fürstenhof: Tageslicht. [Stunde, Abdunkeln (Rot, Grün, Blau), Farbschleier (Rot, Grün, Blau, Stärke), Fensterlicht, Nebel]
const DAYLIGHT = [
  [6, 130, 120, 175, 80, 60, 150, 0.18, 0.9, 0.8],
  [6.8, 215, 175, 195, 255, 140, 170, 0.14, 0.5, 0.7],
  [7.6, 255, 225, 215, 255, 190, 170, 0.08, 0.1, 0.4],
  [8.5, 255, 255, 255, 255, 220, 180, 0, 0, 0],
  [16, 255, 255, 255, 255, 180, 100, 0, 0, 0],
  [17.5, 255, 232, 195, 255, 150, 60, 0.10, 0, 0],
  [19, 235, 180, 165, 230, 90, 80, 0.12, 0.3, 0],
  [20, 165, 150, 200, 80, 50, 150, 0.16, 0.7, 0],
  [21.5, 110, 120, 185, 20, 30, 110, 0.22, 1, 0],
  [26, 100, 110, 180, 15, 25, 100, 0.24, 1, 0],
];
// Fenster in den Bildern (Abstand zur linken oberen Ecke des Feldes, Breite, Höhe), leuchten abends
const WINDOWS = {
  settlement: [[2, 10, 3, 2], [13, 17, 3, 2]], city: [[12, 4, 1, 2], [2, 8, 1, 3], [22, 8, 1, 3]],
  saegewerk: [[3, 12, 3, 2]], weberei: [[3, 12, 3, 2]], ziegelei: [[3, 11, 3, 2]], giesserei: [[3, 11, 3, 2]], schmiede: [[3, 11, 3, 2]],
  muehle: [[12, 12, 1, 1]], lager: [[6, 18, 1, 1]], ...WK.WERK_WINDOWS,
};
// Kleiner Kreis für den Fortschritt eines Korbs: [dx, dy, Anteil im Uhrzeigersinn ab oben, Rand?]
const RING = (() => {
  const out = [];
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.hypot(x + 0.5, y + 0.5);
    if (d > 4.3 || d < 1.5) continue;
    const a = (Math.atan2(x + 0.5, -(y + 0.5)) / (Math.PI * 2) + 1) % 1;
    out.push([x, y, a, d > 3.4 || d < 2.2]);
  }
  return out;
})();

const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };
const PATHY = new Set(['road', 'settlement', 'city', 'castle']);

export function kindOf(c) {
  if (c.type === 'land') return LAND_KIND[c.res];
  if (c.type === 'building') return c.id;
  return c.type;
}

// ---------- Gelände ----------
const ry = OY + 6 * C + 12;                                            // Höhe des Pfads zur Brücke
const rx = y => OX - 46 + 8 * Math.sin(y / 41) + 3 * Math.sin(y / 13); // Fluss-Mitte
const shoreX = y => OX + N * C + 18 + 5 * Math.sin(y / 21) + 3 * Math.sin(y / 8 + 1);
const inClearing = (x, y, m = 0) => x >= OX - m && x < OX + N * C + m && y >= OY - m && y < OY + N * C + m;
const isMountain = (x, y) => (y < 150 && x < rx(y) - 8) || (y < 38 && x < OX + 44);
// Alles in der Lichtung hat seinen Fußpunkt zwischen diesen Höhen (Kartenkoordinaten)
const CLEAR_MIN_Y = OY + 8, CLEAR_MAX_Y = OY + N * C + 4;

function segDist(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2)) : 0;
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(20,60,10,0.25)';
  for (let dy = -1; dy <= 1; dy++) {
    const ww = Math.round(w * (dy === 0 ? 1 : 0.7));
    ctx.fillRect(Math.round(x - ww), Math.round(y + dy), ww * 2, 1);
  }
}

const cache = {};
const cached = (k, make) => (cache[k] ||= make());

// Winzige Pixel-Ziffern (3 × 5) für Schilder in der Welt
const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111',
  6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', '/': '001001010100100' };
function digits(o, text, x, y, col) {
  for (const ch of text) {
    const g = DIG[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') px(o, col, x + (i % 3), y + Math.floor(i / 3), 1, 1);
    x += 4;
  }
}
// Schild über einem Haus: Männchen und „Bewohner/Plätze“ (grün = Platz frei, gold = voll)
function homeTag(n, max) {
  return cached(`home${n}/${max}`, () => {
    const t = `${n}/${max}`, w = 9 + t.length * 4;
    return sprite(w, 9, o => {
      const full = n >= max;
      px(o, full ? '#e8b030' : '#f4dcaa', 1, 1, w - 2, 7);
      px(o, full ? '#ffd86a' : '#fff4d6', 1, 1, w - 2, 1);
      px(o, full ? '#a8701a' : '#c8a070', 1, 7, w - 2, 1);
      // Männchen
      px(o, '#f2c49c', 3, 2, 2, 2); px(o, '#6a3e1e', 3, 2, 2, 1); px(o, full ? '#7a3a10' : '#3e64d0', 2, 4, 4, 3);
      digits(o, t, 8, 2, '#20180f');
    });
  });
}
// Jahreszeit der Welt (0–3, -1 = keine): färbt Bäume, Felder und Gebäude (siehe pixel/extra.js)
let SEASON = -1;
const seasonal = (k, make) => (SEASON < 0 || SEASON === 1 ? cached(k, make) : cached(`${k}~s${SEASON}`, () => XA.seasonize(cached(k, make), SEASON)));
// Wachsendes Tal: so groß ist die Welt (Kartenkoordinaten), damit alle drei Ringe hineinpassen
export const BIG_W = 1008, BIG_H = 1008;
// v: Bildversion des Objekts (1–3); ohne Angabe die in den Einstellungen gewählte
export const cellArt = (kind, v = S.artVersion(kind)) => cached(`cell${kind}_${v}`, () => (kind === 'kathedrale' ? levelSprite(kind) : XA.EXTRA_KINDS.has(kind) ? XA.cellSprite(kind) : WK.WERK_KINDS.has(kind) ? WK.cellSprite(kind) : S.cellSprite(kind, v)));

function treeSprite(type, v) {
  return seasonal(`t${type}${v}`, () => sprite(36, 46, g => {
    if (type === 'pine') S.pine(g, 18, 43, 15 + v * 2);
    else if (type === 'autumn') S.treeRound(g, 18, 43, 5 + v, S.PAL.leafAutumn);
    else if (type === 'abush') S.bush(g, 18, 43, S.PAL.leafAutumn, 3 + v);
    else if (type === 'bush') S.bush(g, 18, 43, S.PAL.leaf, 2 + v);
    else if (type === 'hay') S.haystack(g, 18, 43);
    else if (type === 'rock') S.rock(g, 18, 43, 2 + v);
    else if (type === 'peak') S.peak(g, 18, 43, 14 + v * 2, 8 + v);
    else S.treeRound(g, 18, 43, 5 + v);
  }));
}
const treeItem = (x, y, type, v, sh = 0) => ({ y, draw: g => { if (sh) shadow(g, x, y, sh); g.drawImage(treeSprite(type, v), x - 18, y - 43); } });

const SHIRTS = [['#d8463a', '#6a3e1e'], ['#3e64d0', '#e0b050'], ['#4f9a3a', '#2a1a10'], ['#8a50c8', '#6a3e1e'], ['#e0a020', '#2a1a10']];
const villager = i => cached('v' + i, () => sprite(12, 14, o => S.villager(o, 6, 12, SHIRTS[i][0], SHIRTS[i][1])));

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = null;
    this.grid = {};
    this.targets = [];
    this.targetSet = new Set();
    this.hide = null;
    this.pop = null;
    this.parts = [];
    this.groundKey = null;
    this.sceneKey = null;
    this.theme = 'free'; // 'free' = freie Fläche (Experimentell), 1–4 = Hintergründe für Klassisch (classicmaps.js)
    this.season = -1;    // Jahreszeit (Experimentell, Baustein „Jahreszeiten“)
    this.big = false;    // wachsendes Tal: die Welt ist größer als der Bildschirm
    this.tal = null;     // wachsendes Tal: { blocks, cleared } des angezeigten Spielers
  }

  // Jahreszeit setzen; ändert sich etwas, wird alles neu gezeichnet
  setSeason(s) {
    if (s === this.season) return;
    this.season = s; SEASON = s;
    this.cloudArt = null;
    if (this.W) this.resize(this.vw, this.vh);
  }
  // Wachsendes Tal an/aus (die Welt wird groß, siehe BIG_W)
  setBig(on) {
    if (on === this.big) return false;
    this.big = on;
    return true;
  }
  // Gebiete des wachsenden Tals (aus game.talBlocks)
  setTal(blocks) {
    if (!blocks) { this.tal = null; return; }
    const cleared = new Set(blocks.filter(b => b.state === 'clear').map(b => b.k));
    this.tal = { blocks, cleared, key: blocks.map(b => b.k + b.state[0]).join(';') };
  }
  // Liegt das Feld im bebaubaren Bereich (Lichtung oder gerodet)?
  inArea(x, y) {
    if (x >= (this.T ? CLASSIC_X0 : 0) && y >= 0 && x < N && y < N) return true;
    return !!this.tal && this.tal.cleared.has(`${Math.floor(x / BLOCK)},${Math.floor(y / BLOCK)}`);
  }

  // Hintergrund wechseln; danach wird alles neu gezeichnet
  setTheme(t) {
    if (t === this.theme) return;
    this.theme = t;
    if (this.W) this.resize(this.W, this.H);
  }

  // Verschiebung der ganzen Landschaft (Startbild: Platz für Schriftzug und Knöpfe).
  // Gibt true zurück, wenn sich etwas geändert hat; danach resize() aufrufen.
  setShift(dx, dy) {
    if (dx === (this.sx || 0) && dy === (this.sy || 0)) return false;
    this.sx = dx; this.sy = dy;
    return true;
  }

  // Bildschirmgröße in logischen Pixeln (im wachsenden Tal ist die Welt größer, siehe BIG_W)
  resize(w, h) {
    this.vw = w; this.vh = h;
    if (this.big) { w = Math.max(w, BIG_W); h = Math.max(h, BIG_H); }
    this.W = w; this.H = h;
    this.canvas.width = w; this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.ex = Math.floor((w - MAP_W) / 2) + (this.sx || 0);
    this.ey = Math.floor((h - MAP_H) / 2) + (this.sy || 0);
    const [sc, sctx] = cv(w, h);
    this.scene = sc; this.sctx = sctx;
    this.groundKey = null;
    this.sceneKey = null;
    this.buildBase();
    this.buildOuter();
    this.rebuild();
  }

  setGrid(grid, { targets = [], hide = null } = {}) {
    if (this.big && !this.tal) this.tal = { blocks: [], cleared: new Set(), key: '' };
    this.grid = grid;
    this.targets = targets;
    this.hide = hide;
    this.targetSet = new Set(targets.map(([x, y]) => key(x, y)));
    this.rebuild();
  }

  // ---------- Umrechnung ----------
  cellAt(lx, ly) {
    const cx = Math.floor((lx - this.ex - OX) / C), cy = Math.floor((ly - this.ey - OY) / C);
    const [lo, hi] = this.big ? [TAL_MIN, TAL_MAX] : [0, N];
    const xlo = this.T ? CLASSIC_X0 : lo; // klassisch eine Spalte mehr links
    return cx >= xlo && cy >= lo && cx < hi && cy < hi ? [cx, cy] : null;
  }
  cellPos(cx, cy) { return { x: this.ex + OX + cx * C, y: this.ey + OY + cy * C }; }

  // ---------- Grundgelände (nur einmal je Bildschirmgröße): Gras, Fluss, Meer ----------
  buildBase() {
    const { W, H, ex, ey } = this;
    this.T = CMAPS[this.theme] || null;
    if (this.T) return this.buildBaseClassic();
    const img = new ImageData(W, H);
    const d = img.data, kind = new Uint8Array(W * H);
    const sp = XA.seasonPal(this.season);
    const G = sp.grass.map(hexRgb), WA = sp.water.map(hexRgb), SA = S.PAL.sand.map(hexRgb);
    const EDGE = hexRgb(this.season === 3 ? '#a8bccc' : '#2e6a22');
    const big = this.big;
    const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const water = (x, y) => {
      if (y % 5 === 0 && hash(x >> 2, y) % 6 === 0) return WA[2];
      return vnoise(x, y, 18) + bayer(x, y) * 0.3 > 0.62 ? WA[4] : WA[0];
    };
    for (let cy = 0; cy < H; cy++) {
      const y = cy - ey;
      const sx = big ? 1e9 : shoreX(y), rv = big ? -1e9 : rx(y);   // nur einmal pro Zeile berechnen
      for (let cx = 0; cx < W; cx++) {
        const x = cx - ex;
        const i = (cy * W + cx) * 4, k = cy * W + cx;
        const sd = x - sx;
        if (sd >= -1) {
          kind[k] = 2;
          put(i, sd < 0 ? EDGE : sd < 3 ? SA[0] : sd < 4 ? WA[3] : sd < 7 ? WA[1] : water(x, y));
          continue;
        }
        const rd = Math.abs(x - rv);
        if (rd < 7.5) {
          kind[k] = 2;
          put(i, rd >= 6.5 ? EDGE : rd >= 5.5 ? WA[3] : rd >= 4 ? WA[1] : water(x, y));
          continue;
        }
        const v = vnoise(x, y, 22) + bayer(x, y) * 0.22;
        put(i, v > 0.6 ? G[0] : G[1]);
      }
    }
    this.base = { data: d, kind };
  }

  // Klassisch: Boden aus dem gewählten Hintergrund (classicmaps.js)
  buildBaseClassic() {
    const { W, H, ex, ey, T } = this;
    const img = new ImageData(W, H);
    const d = img.data, kind = new Uint8Array(W * H);
    const rgb = a => a.map(hexRgb);
    const G = rgb(S.PAL.grass);
    const P = {
      WA: rgb(S.PAL.water), SA: rgb(S.PAL.sand), EDGE: hexRgb('#2e6a22'), HEDGE: hexRgb('#3c8a2c'),
      WH: rgb(S.PAL.wheat), CROP: rgb(S.PAL.leaf), SOIL: [hexRgb('#8a5a32'), hexRgb('#a8743e')],
    };
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
      const x = cx - ex, y = cy - ey, i = (cy * W + cx) * 4;
      const r = T.base(x, y, P);
      let c;
      if (r) { kind[cy * W + cx] = r[0]; c = r[1]; }
      else c = vnoise(x, y, 22) + bayer(x, y) * 0.22 > 0.6 ? G[0] : G[1];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    this.base = { data: d, kind };
  }

  // ---------- Boden mit Wegen, Halmen und Blumen (neu, wenn sich das Fürstentum ändert) ----------
  drawGround() {
    const { W, H, ex, ey } = this;
    const grid = this.grid;
    const gk = Object.entries(grid).map(([k, c]) => k + c.type[0]).sort().join(';');
    if (gk === this.groundKey) return;
    this.groundKey = gk;

    const img = new ImageData(new Uint8ClampedArray(this.base.data), W, H);
    const d = img.data;
    const kind = this.kind = new Uint8Array(this.base.kind);
    const sp = XA.seasonPal(this.season);
    const SA = (this.season === 3 ? ['#e2dccc', '#cfc6b2', '#b8ae98'] : S.PAL.sand).map(hexRgb), PSH = hexRgb(this.season === 3 ? '#c8d6e6' : this.season === 2 ? '#8a9a34' : '#4c9e2e');
    const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };

    // Wege: Abstand zum nächsten Wegstück, nur rund um die Wege berechnet
    const segs = [];
    for (const [k, c] of Object.entries(grid)) {
      if (!PATHY.has(c.type)) continue;
      const [x, y] = k.split(',').map(Number);
      const cx = OX + x * C + 12, cy = OY + y * C + 14;
      if (c.type === 'road') segs.push([cx, cy, cx, cy, 4.5]);
      for (const [a, b] of [[1, 0], [0, 1]]) {
        const n = grid[key(x + a, y + b)];
        if (n && PATHY.has(n.type)) segs.push([cx, cy, OX + (x + a) * C + 12, OY + (y + b) * C + 14, 4.5]);
      }
    }
    if (this.T) segs.push(...this.T.paths({ X0: -ex - 12, X1: W - ex + 12, Y0: -ey - 12, Y1: H - ey + 12 }));
    else if (!this.big) segs.push([OX - 3, ry, rx(ry), ry, 3.5], [rx(ry), ry, -ex - 12, ry + 6, 3.5]);
    const pv = new Float32Array(W * H).fill(99);
    const touched = [];
    for (const [x1, y1, x2, y2, r] of segs) {
      const minX = Math.max(0, Math.floor(Math.min(x1, x2) - r - 3 + ex)), maxX = Math.min(W - 1, Math.ceil(Math.max(x1, x2) + r + 3 + ex));
      const minY = Math.max(0, Math.floor(Math.min(y1, y2) - r - 3 + ey)), maxY = Math.min(H - 1, Math.ceil(Math.max(y1, y2) + r + 3 + ey));
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const k = y * W + x;
        if (kind[k] === 2) continue;
        const v = segDist(x - ex, y - ey, x1, y1, x2, y2) - r;
        if (v < pv[k]) { if (pv[k] === 99) touched.push(k); pv[k] = v; }
      }
    }
    for (const k of touched) {
      const p = pv[k];
      if (p >= 2) continue;
      const x = (k % W) - ex, y = Math.floor(k / W) - ey;
      if (p < 1) { kind[k] = 1; put(k * 4, p >= 0 ? SA[2] : hash(x, y) % 9 === 0 ? SA[1] : SA[0]); }
      else put(k * 4, PSH);
    }
    const [gc, ctx] = cv(W, H);
    ctx.putImageData(img, 0, 0);

    // Grashalme und Blumen
    const isGrass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === 0;
    const g0 = (-ex % 6 + 6) % 6, g1 = (-ey % 6 + 6) % 6;
    for (let gy = g1; gy < H; gy += 6) for (let gx = g0; gx < W; gx += 6) {
      const h = hash(gx - ex, gy - ey);
      if (h % 3) continue;
      const x = gx + (h % 5), y = gy + ((h >>> 4) % 5);
      if (!isGrass(x, y) || !isGrass(x + 2, y)) continue;
      const c = (h >>> 8) % 4 === 0 ? sp.grass[3] : sp.grass[2];
      px(ctx, c, x, y); px(ctx, c, x + 1, y - 1); px(ctx, c, x + 2, y);
    }
    const FL = [['#ffffff', '#ffd84a'], ['#ffd84a', '#f08a20'], ['#ff7aa8', '#ffffff'], ['#8ab8ff', '#ffffff'], ['#ff5a4a', '#ffd84a']];
    const f0 = (-ex % 11 + 11) % 11, f1 = (-ey % 11 + 11) % 11;
    for (let gy = f1 + 2; gy < H; gy += 11) for (let gx = f0 + 2; gx < W; gx += 11) {
      const h = hash((gx - ex) * 3, (gy - ey) * 7);
      if (h % 4 || (h >>> 13) % 100 >= sp.flowers * 100) continue;
      const x = gx + (h % 7), y = gy + ((h >>> 5) % 7);
      if (!isGrass(x - 1, y) || !isGrass(x + 1, y) || !isGrass(x, y - 1) || !isGrass(x, y + 1)) continue;
      const cell = this.cellAt(x, y);
      if (cell && grid[key(...cell)]) continue;
      const [p, c] = FL[(h >>> 9) % FL.length];
      px(ctx, p, x - 1, y); px(ctx, p, x + 1, y); px(ctx, p, x, y - 1); px(ctx, sp.grass[2], x, y + 1); px(ctx, c, x, y);
    }
    this.ground = gc;
  }

  // ---------- Landschaft außerhalb der Lichtung (nur einmal je Bildschirmgröße) ----------
  // Was ganz oberhalb oder unterhalb der Lichtung steht, wird fest vorgezeichnet;
  // nur der Wald links und rechts daneben wird mit dem Dorf zusammen sortiert.
  buildOuter() {
    const { ex, ey } = this;
    const list = [];
    const add = (x, y, type, v, sh = 0) => list.push(treeItem(x, y, type, v, sh));
    const X0 = -ex - 20, X1 = this.W - ex + 20, Y0 = -ey - 6, Y1 = this.H - ey + 46;
    if (this.T) this.T.outer({ X0, X1, Y0, Y1 }, add, o => list.push(o));
    else if (this.big) this.outerTal(add, { X0, X1, Y0, Y1 });
    else this.outerFree(list, add, { X0, X1, Y0, Y1 });
    list.sort((a, b) => a.y - b.y);

    // Aufteilen: hinten (immer hinter dem Dorf), Mitte (mit dem Dorf sortiert), vorne (immer davor)
    const lo = this.T ? CLASSIC_CLEAR.min : CLEAR_MIN_Y, hi = this.T ? CLASSIC_CLEAR.max : CLEAR_MAX_Y;
    const back = list.filter(o => o.y < lo);
    const front = list.filter(o => o.y > hi);
    this.outerMid = list.filter(o => o.y >= lo && o.y <= hi);
    const layer = items => {
      const [c, g] = cv(this.W, this.H);
      g.translate(ex, ey);
      for (const o of items) o.draw(g);
      return [c, g];
    };
    this.backLayer = layer(back)[0];
    const [fc, fg] = layer(front);
    fg.setTransform(1, 0, 0, 1, 0, 0);
    this.drawEdgeClouds(fg);
    this.frontLayer = fc;
  }

  // Wachsendes Tal: hinter dem dritten Ring Berge und dichter Wald
  outerTal(add, { X0, X1, Y0, Y1 }) {
    const L = OX + TAL_MIN * C - 4, R = OX + TAL_MAX * C + 4, T = OY + TAL_MIN * C - 4, B = OY + TAL_MAX * C + 10;
    const sx = Math.floor(X0 / 10) * 10, sy = Math.floor(Y0 / 10) * 10;
    for (let gy = sy; gy < Y1; gy += 10) for (let gx = sx; gx < X1; gx += 10) {
      const h = hash(gx, gy + 555);
      const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
      if (x > L && x < R && y > T && y < B) continue;
      const far = Math.max(L - x, x - R, T - y, y - B);
      const n = vnoise(x, y, 40);
      if (y < T && far > 30 && n > 0.45) add(x, y, 'peak', (h >>> 9) % 3);
      else add(x, y, n < 0.5 ? 'pine' : 'tree', (h >>> 12) % 3, 6);
    }
  }

  // Freie Fläche (Experimentell): Berge oben links, Wald, Fluss mit Brücke, Meer rechts
  outerFree(list, add, { X0, X1, Y0, Y1 }) {
    // Berge oben links
    for (let y = 6 - Math.ceil((6 - Y0) / 10) * 10; y < 150; y += 10) {
      const row = Math.round((y - 6) / 10);
      for (let x = X0 + (row & 1) * 7; x < rx(y) - 13; x += 14) add(x, y, 'peak', hash(x, y) % 3);
    }
    for (let y = 4 - Math.ceil((4 - Y0) / 10) * 10; y < 34; y += 10) {
      const row = Math.round((y - 4) / 10);
      for (let x = rx(y) + 16 + (row & 1) * 7; x < OX + 40; x += 14) add(x, y, 'peak', hash(Math.round(x), y) % 3);
    }
    // Wald, Wiese, Deko
    const sx = Math.floor(X0 / 9) * 9, sy = Math.floor(Y0 / 9) * 9;
    for (let gy = sy; gy < Y1; gy += 9) for (let gx = sx; gx < X1; gx += 9) {
      const h = hash(gx, gy + 999);
      const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
      if (inClearing(x, y + 8, 4)) continue;
      if (x > shoreX(y) - 9 || Math.abs(x - rx(y)) < 12) continue;
      if (x < OX + 4 && x > rx(ry) - 30 && Math.abs(y - ry) < 11) continue;
      if (x <= rx(ry) - 30 && Math.abs(y - (ry + 3)) < 11) continue;
      if (isMountain(x, y)) continue;
      const r = (h >>> 7) % 100;
      const n = vnoise(x, y, 46);
      let type = null;
      if (y > OY + N * C + 4) {
        if (r < 18) type = 'autumn'; else if (r < 30) type = 'abush'; else if (r < 36) type = 'hay'; else if (r < 44) type = 'tree'; else if (r < 50) type = 'bush';
      } else if (x < OX) {
        if (r < 88) type = n < 0.55 ? 'pine' : (n > 0.72 ? 'autumn' : 'tree');
      } else if (y < OY) {
        if (r < 80) type = n > 0.62 ? 'autumn' : n < 0.38 ? 'pine' : 'tree';
      } else if (r < 30) type = r < 12 ? 'bush' : r < 20 ? 'tree' : 'rock';
      if (!type) continue;
      add(x, y, type, (h >>> 12) % 3, ['tree', 'autumn', 'pine'].includes(type) ? 6 : 0);
    }
    // Brücke und ein Wanderer auf dem Pfad
    const bx = Math.round(rx(ry));
    list.push({ y: ry + 6, draw: g => g.drawImage(cached('bridge', () => sprite(30, 20, o => S.bridge(o, 15, 10))), bx - 15, ry - 10) });
    list.push({ y: ry + 2, draw: g => g.drawImage(villager(4), OX - 26, ry - 10) });
  }

  // ---------- Szene zusammensetzen ----------
  rebuild() {
    if (!this.scene) return;
    // Nichts geändert? Dann bleibt das fertige Bild stehen.
    const sk = JSON.stringify(this.grid) + '|' + [...this.targetSet].join(';') + '|' + this.hide + '|' + (this.tal?.key || '');
    if (sk === this.sceneKey) return;
    this.sceneKey = sk;
    this.drawGround();
    const g = this.sctx;
    g.clearRect(0, 0, this.W, this.H);
    g.drawImage(this.ground, 0, 0);
    g.drawImage(this.backLayer, 0, 0);
    g.save();
    g.translate(this.ex, this.ey);

    const list = this.outerMid.slice();
    const add = (x, y, type, v, sh = 0) => list.push(treeItem(x, y, type, v, sh));
    const grid = this.grid;

    // Deko in leeren Feldern der Lichtung (nicht auf leuchtenden Bauplätzen).
    // Klassisch ist die Lichtung nur das Band der Zeilen 3 bis 9, der Rest gehört zur Landschaft.
    const [r0, r1] = this.T ? [3, 9] : this.big ? [TAL_MIN, TAL_MAX - 1] : [0, N - 1];
    const [c0, c1] = this.big ? [TAL_MIN, TAL_MAX - 1] : [this.T ? CLASSIC_X0 : 0, N - 1];
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const k = key(cx, cy);
      if (grid[k] || this.targetSet.has(k)) continue;
      if (this.big && !this.inArea(cx, cy)) continue;
      const h = hash(cx * 7 + 3, cy * 13 + 5);
      const border = this.big ? [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !this.inArea(cx + a, cy + b))
        : cx === c0 || cy === r0 || cx === N - 1 || cy === r1;
      const x = OX + cx * C + 6 + (h % 12), y = OY + cy * C + 10 + ((h >>> 4) % 12);
      if (border && h % 3 === 0) add(x, y, h % 2 ? 'tree' : 'pine', (h >>> 6) % 2, 6);
      else if (h % 5 === 0) add(x, y, 'bush', (h >>> 6) % 2);
      else if (h % 7 === 0) add(x, y, 'rock', 0);
      else if (h % 11 === 0) add(x, y, 'hay', 0);
    }

    // Felder des Fürstentums
    for (const [k, c] of Object.entries(grid)) {
      if (c.type === 'road' || k === this.hide) continue;
      const [cx, cy] = k.split(',').map(Number);
      const x0 = OX + cx * C, y0 = OY + cy * C;
      list.push({
        y: y0 + C, draw: ctx => {
          ctx.drawImage(this.artFor(c), x0 - S.CELL_OX, y0 - S.CELL_OY);
          if (c.type === 'land' || (c.type === 'building' && c.stock >= 0)) this.drawPips(ctx, x0, y0, c.stock);
        },
      });
    }
    // Leute auf den Wegen
    for (const [k, c] of Object.entries(grid)) {
      if (c.type !== 'road') continue;
      const [cx, cy] = k.split(',').map(Number);
      const h = hash(cx * 31, cy * 17);
      if (h % 3 === 0 || this.day) continue; // im Fürstenhof laufen echte Einwohner herum
      const x = OX + cx * C + 5 + (h % 12), y = OY + cy * C + 16 + ((h >>> 5) % 3);
      list.push({ y, draw: ctx => ctx.drawImage(villager((h >>> 8) % 4), x - 6, y - 12) });
    }

    if (this.big && this.tal) this.addWild(list, add);

    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw(g);
    if (this.big && this.tal) this.drawFog(g);
    g.restore();
    g.drawImage(this.frontLayer, 0, 0);
  }

  // Wachsendes Tal: dichter Wald auf allen ungerodeten Gebieten, Räuberlager
  addWild(list, add) {
    for (const b of this.tal.blocks) {
      if (b.state === 'clear') continue;
      const x0 = OX + b.bx * BLOCK * C, y0 = OY + b.by * BLOCK * C, S4 = BLOCK * C;
      if (b.state === 'camp') {
        const art = cached('camp', () => XA.robberCamp(S4 - 8, S4 - 14));
        list.push({ y: y0 + S4 - 8, draw: g => g.drawImage(art, x0 + 4, y0 + 8) });
        for (const [dx, dy] of [[4, 10], [S4 - 6, 12], [6, S4 - 2], [S4 - 8, S4]]) add(x0 + dx, y0 + dy, 'pine', 1, 6);
        continue;
      }
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
        const h = hash(b.bx * 97 + i * 7, b.by * 89 + j * 11);
        const x = x0 + 6 + i * 10 + (h % 5) - 2, y = y0 + 12 + j * 10 + ((h >>> 4) % 5) - 2;
        const t = (h >>> 9) % 10;
        add(x, y, t < 4 ? 'pine' : t < 8 ? 'tree' : t < 9 ? 'autumn' : 'bush', (h >>> 13) % 3, t < 8 ? 6 : 0);
      }
    }
  }
  // Nebelschleier über der Wildnis (je weiter draußen, desto dichter)
  drawFog(g) {
    const k = [this.tal.key, this.season, this.W, this.H, this.ex, this.ey].join('|');
    if (this.fogKey !== k) {
      this.fogKey = k;
      const [c, f] = cv(this.W, this.H);
      const fogCol = this.season === 3 ? [236, 242, 250] : [232, 240, 236];
      const img = f.createImageData(this.W, this.H), d = img.data;
      // in 2 × 2 Pixeln (passt zur Pixel-Art und geht schneller); je weiter vom Fürstentum, desto dichter
      for (let Y = 0; Y < this.H; Y += 2) for (let X = 0; X < this.W; X += 2) {
        const cx = (X - this.ex - OX) / C, cy = (Y - this.ey - OY) / C;
        if (this.inArea(Math.floor(cx), Math.floor(cy))) continue;
        const dist = Math.max(0, -cx, cx - N, -cy, cy - N);
        const n = vnoise(X, Y, 30) + bayer(X >> 1, Y >> 1) * 0.2;
        const a = Math.max(0, Math.min(0.62, 0.04 + dist * 0.022 + (n - 0.5) * 0.4));
        if (a < 0.06) continue;
        for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          if (X + ox >= this.W || Y + oy >= this.H) continue;
          const i = ((Y + oy) * this.W + X + ox) * 4;
          d[i] = fogCol[0]; d[i + 1] = fogCol[1]; d[i + 2] = fogCol[2]; d[i + 3] = Math.round(a * 255);
        }
      }
      f.putImageData(img, 0, 0);
      this.fogLayer = c;
    }
    g.drawImage(this.fogLayer, -this.ex, -this.ey);
  }

  // Bild für ein Feld. Landschaften kommen aus Entwurf 1 (lands.js); landArt kann sie ersetzen (Vergleichsseite).
  artFor(c) {
    // Fürstenhof: Gebäude wachsen mit ihrer Stufe (lvl)
    if (c.lvl) return seasonal(`lvl${c.id}_${c.lvl}_${S.artVersion(c.id)}`, () => levelSprite(c.id, c.lvl));
    if (c.type !== 'land') { const k = kindOf(c), v = S.artVersion(k); return seasonal(`cell${k}_${v}`, () => cellArt(k, v)); }
    return this.landArt ? this.landArt(c.res) : seasonal(`land${c.res}`, () => landSprite(1, c.res));
  }

  // Goldene Punkte: so viele Rohstoffe liegen auf der Landschaft (0 bis 3)
  drawPips(ctx, x0, y0, stock) {
    px(ctx, '#20180f', x0 + C - 15, y0 + C - 6, 14, 6);
    px(ctx, '#5a3a22', x0 + C - 14, y0 + C - 5, 12, 4);
    for (let i = 0; i < 3; i++) {
      px(ctx, i < stock ? '#ffd84a' : '#2e2016', x0 + C - 13 + i * 4, y0 + C - 4, 2, 2);
      if (i < stock) px(ctx, '#fff6c0', x0 + C - 13 + i * 4, y0 + C - 4, 1, 1);
    }
  }

  drawEdgeClouds(g) {
    const { W, H } = this;
    const list = [[W - 34, 18, 20, 3], [W, H * 0.4, 24, 5], [W - 42, H + 8, 30, 7], [40, H + 8, 28, 9], [-14, H * 0.6, 20, 11], [W * 0.58, H + 16, 18, 13], [10, -6, 16, 15]];
    for (const [x, y, s, seed] of list) S.cloud(g, Math.round(x), Math.round(y), s, seed);
  }

  // ---------- Effekte ----------
  // Vorher setGrid(..., { hide: k }) aufrufen, damit das Feld nicht doppelt erscheint.
  popCell(k, c) {
    this.pop = { k, art: this.artFor(c), t0: performance.now() };
    const [cx, cy] = k.split(',').map(Number);
    const { x, y } = this.cellPos(cx, cy);
    this.dust(x + 12, y + 18, '#e8d9b0', 12);
  }
  dust(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.parts.push({ x, y, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.5 - 0.2, life: 30 + (i % 3) * 6, col });
    }
  }
  sparkle(cx, cy) {
    const { x, y } = this.cellPos(cx, cy);
    for (let i = 0; i < 8; i++) {
      this.parts.push({ x: x + C - 9 + (i % 4) - 2, y: y + C - 4, vx: (i - 3.5) * 0.15, vy: -0.6 - (i % 3) * 0.25, life: 34, col: i % 2 ? '#ffd84a' : '#fff6c0' });
    }
  }

  // Startbild: Wolken und ihre Schatten ziehen langsam über das Tal, ab und zu funkelt eine Landschaft.
  drawAmbient(ctx, t) {
    const { W, H } = this;
    if (!this.cloudArt) {
      this.cloudArt = [5, 9, 13].map(seed => {
        const [c, g] = cv(120, 64);
        S.cloud(g, 60, 34, 17, seed);
        const [s, sg] = cv(120, 64);
        sg.drawImage(c, 0, 0);
        sg.globalCompositeOperation = 'source-in';
        sg.fillStyle = 'rgba(10,40,20,0.17)';
        sg.fillRect(0, 0, 120, 64);
        return { c, s };
      });
    }
    const span = W + 180, sec = t / 1000;
    const drift = [
      { art: 0, speed: 5, off: 40, y: Math.round(H * 0.24), shadowOnly: true },
      { art: 1, speed: 3.5, off: 260, y: Math.round(H * 0.6), shadowOnly: true },
      { art: 2, speed: 7, off: 500, y: Math.round(H * 0.06) },
    ];
    for (const d of drift) {
      const x = Math.round(((sec * d.speed + d.off) % span) - 150);
      const a = this.cloudArt[d.art];
      ctx.drawImage(a.s, x + 14, d.y + (d.shadowOnly ? 0 : 46));
      if (!d.shadowOnly) ctx.drawImage(a.c, x, d.y);
    }
    this.drawLife(ctx, sec);
    if (t - (this.lastSparkle || 0) > 1100) {
      this.lastSparkle = t;
      const lands = Object.entries(this.grid).filter(([, c]) => c.type === 'land' && c.stock > 0);
      if (lands.length) {
        const [k] = lands[Math.floor(Math.random() * lands.length)];
        this.sparkle(...k.split(',').map(Number));
      }
    }
  }

  // Startbild: Schmetterlinge über der Lichtung, fallende Herbstblätter, ab und zu ein Vogelschwarm
  drawLife(ctx, sec) {
    const { W, H } = this;
    const mx = this.ex + OX + (N * C) / 2, my = this.ey + OY + (N * C) / 2;
    // Schmetterlinge
    const BF = [['#ffffff', '#d0d6e4'], ['#ffe680', '#e0a020'], ['#9ac0ff', '#3e64d0']];
    BF.forEach(([a, b], i) => {
      const ph = i * 2.1;
      const x = Math.round(mx + Math.sin(sec * 0.31 + ph) * 70 + Math.sin(sec * 1.7 + ph * 3) * 8);
      const y = Math.round(my + Math.cos(sec * 0.23 + ph * 1.3) * 52 + Math.sin(sec * 2.3 + ph) * 5);
      px(ctx, 'rgba(20,60,10,0.25)', x, y + 6, 2, 1);
      if (Math.floor(sec * 9 + i * 3) % 2) { px(ctx, a, x - 2, y, 2, 2); px(ctx, a, x + 1, y, 2, 2); px(ctx, b, x - 1, y + 2, 1, 1); px(ctx, b, x + 1, y + 2, 1, 1); }
      else { px(ctx, a, x - 1, y, 1, 2); px(ctx, a, x + 1, y, 1, 2); }
      px(ctx, '#20180f', x, y, 1, 3);
    });
    // Herbstblätter, die langsam durchs Bild treiben
    const LEAF = [['#f2c23a', '#b0700c'], ['#dc9c1e', '#8a5208'], ['#f08a4a', '#a8401c'], ['#ffe680', '#c08a10']];
    for (let i = 0; i < 9; i++) {
      const h = hash(i, 4242);
      const span = W + 60, spanY = H + 60;
      const x = Math.round(((h % span) + sec * (7 + (h >>> 5) % 6)) % span - 30 + Math.sin(sec * 1.3 + i) * 7);
      const y = Math.round((((h >>> 10) % spanY) + sec * (11 + (h >>> 15) % 7)) % spanY - 30);
      const [c, d] = LEAF[i % LEAF.length];
      if (Math.sin(sec * 3 + i * 1.7) > 0) { px(ctx, c, x, y, 2, 1); px(ctx, d, x + 1, y + 1, 2, 1); }
      else { px(ctx, c, x + 1, y, 1, 2); px(ctx, d, x, y + 1, 1, 1); }
    }
    // Vogelschwarm: alle 26 Sekunden einmal quer über das Tal
    if (!this.birdArt) {
      const frame = up => sprite(11, 8, g => {
        const pts = up ? [[1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 4], [7, 3], [8, 2], [9, 1]] : [[1, 4], [2, 3], [3, 3], [4, 3], [5, 4], [6, 3], [7, 3], [8, 3], [9, 4]];
        for (const [x, y] of pts) px(g, x === 5 ? '#e4ecf6' : '#ffffff', x, y);
        px(g, '#f4a020', 5, up ? 5 : 5);
      });
      this.birdArt = [frame(true), frame(false)];
    }
    const cyc = sec % 26;
    if (cyc < 12) {
      const k = cyc / 12;
      const bx = -40 + k * (W + 80), by = H * 0.78 - k * H * 0.62;
      [[0, 0], [-9, -5], [-10, 6], [-19, -9], [-20, 11]].forEach(([dx, dy], i) => {
        const x = Math.round(bx + dx), y = Math.round(by + dy);
        ctx.fillStyle = 'rgba(10,40,20,0.18)';
        ctx.fillRect(x + 14, y + 34, 5, 1);
        ctx.drawImage(this.birdArt[Math.floor(sec * 5 + i * 1.5) % 2], x - 5, y - 4);
      });
    }
  }

  // Jahreszeit im Spiel: Blüten im Frühling, Laub im Herbst, Schnee im Winter
  drawSeasonFx(ctx, sec) {
    const { W, H } = this, s = this.season;
    const n = s === 3 ? Math.round(W * H / 5000) : Math.round(W * H / 14000);
    const COL = s === 0 ? [['#ffb0d0', '#ffffff'], ['#ffffff', '#ffd0e4']] : s === 2 ? [['#f2c23a', '#b0700c'], ['#dc6a1e', '#8a4a10'], ['#f08a4a', '#a8401c']] : [['#ffffff', '#e4eef8']];
    for (let i = 0; i < n; i++) {
      const h = hash(i, 777 + s);
      const sp = s === 3 ? 9 + (h >>> 5) % 8 : 6 + (h >>> 5) % 6;
      const x = Math.round(((h % (W + 40)) + sec * sp * (s === 3 ? 0.3 : 0.8)) % (W + 40) - 20 + Math.sin(sec * 1.1 + i) * 6);
      const y = Math.round((((h >>> 10) % (H + 40)) + sec * (s === 3 ? sp : sp * 1.6)) % (H + 40) - 20);
      const [a, b] = COL[i % COL.length];
      if (s === 3) { px(ctx, a, x, y, (h >>> 3) % 3 === 0 ? 2 : 1, (h >>> 3) % 3 === 0 ? 2 : 1); continue; }
      if (Math.sin(sec * 3 + i * 1.7) > 0) { px(ctx, a, x, y, 2, 1); px(ctx, b, x + 1, y + 1, 1, 1); }
      else { px(ctx, a, x, y, 1, 2); px(ctx, b, x + 1, y, 1, 1); }
    }
  }

  // ---------- Fürstenhof: Tageszeit ----------
  // d = { hour (6 bis 26), season (0 bis 3), rings: { 'x,y': Fortschritt 0 bis 1 }, rest: Set der ruhenden Felder,
  //       folk: [{ x, y (Feld, auch Zwischenwerte), dx, dy (Pixel), look, left, res, mode }], piles: [{ k, res, n }], warn: ['x,y'] }
  // oder null (übriges Spiel, immer heller Tag)
  setDay(d) { this.day = d; }

  // Licht zur Uhrzeit: Farbe zum Abdunkeln (multiplizieren), Fensterlicht (0 bis 1), Nebel (0 bis 1)
  static light(hour, season) {
    // Im Winter wird es abends 1,5 Stunden früher dunkel, im Sommer 1 Stunde später
    let h = hour;
    if (h > 12) h = Math.min(26, h + (season === 3 ? 1.5 : season === 1 ? -1 : 0));
    const K = DAYLIGHT;
    let i = 0;
    while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const [h0, ...a] = K[i], [h1, ...b] = K[i + 1];
    const k = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
    const v = a.map((x, j) => x + (b[j] - x) * k);
    return { rgb: v.slice(0, 3).map(Math.round), over: v.slice(3, 6).map(Math.round), overA: v[6], glow: v[7], fog: v[8] };
  }

  // Körbe vor den Feldern und die Einwohner bei der Arbeit und unterwegs
  drawFolk(ctx, sec) {
    const d = this.day;
    for (const p of d.piles || []) {
      const { x, y } = this.cellPos(...p.k.split(',').map(Number));
      ctx.drawImage(WK.pile(p.res, p.n), x - 2, y + C - 11);
    }
    for (const f of [...(d.folk || [])].sort((a, b) => a.y - b.y || a.x - b.x)) {
      const { x, y } = this.cellPos(f.x, f.y);
      const step = Math.floor(sec * (f.mode === 'work' ? 2.2 : 5) + f.look * 0.37) % 2;
      const X = Math.round(x + C / 2 + (f.dx || 0)), Y = Math.round(y + C - 3 + (f.dy || 0));
      shadow(ctx, X, Y - 1, 3);
      ctx.drawImage(WK.walker(f.look, step, f.left, f.res, f.mode), X - 8, Y - 15);
    }
  }
  // Wege der Leute am angetippten Feld: wandernde Punkte von Feldmitte zu Feldmitte (Gold = Träger, Weiß = Arbeiter)
  drawRoutes(ctx, sec) {
    for (const r of this.day.routes || []) {
      const pts = r.path.map(([cx, cy]) => { const p = this.cellPos(cx, cy); return [p.x + C / 2, p.y + C / 2]; });
      let off = (sec * 10) % 6;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay);
        for (let d = off; d < len; d += 6) {
          const x = Math.round(ax + (bx - ax) * d / len), y = Math.round(ay + (by - ay) * d / len);
          ctx.fillStyle = '#20180f'; ctx.fillRect(x - 1, y - 1, 4, 4);
          ctx.fillStyle = r.carry ? '#ffd84a' : '#fff4d6'; ctx.fillRect(x, y, 2, 2);
        }
        off = (off - len % 6 + 6) % 6;
      }
      const [ex, ey] = pts[pts.length - 1];
      ctx.fillStyle = '#20180f'; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) - 3, 7, 7);
      ctx.fillStyle = r.carry ? '#ffd84a' : '#fff4d6'; ctx.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 5, 5);
    }
  }
  // Wie viele in den Häusern wohnen (Schild oben rechts am Feld)
  drawHomes(ctx) {
    for (const p of this.day.homes || []) {
      const { x, y } = this.cellPos(...p.k.split(',').map(Number));
      const t = homeTag(p.n, p.max);
      ctx.drawImage(t, x + C - t.width + 3, y - 4);
    }
  }
  // Warnzeichen über Feldern, bei denen es hakt (hüpft leicht)
  drawWarn(ctx, sec) {
    for (const k of this.day.warn || []) {
      const { x, y } = this.cellPos(...k.split(',').map(Number));
      ctx.drawImage(cached('warn', () => WK.icon('warnung')), x + 6, y - 8 - (Math.sin(sec * 5) > 0.3 ? 1 : 0));
    }
  }

  drawDay(ctx, sec) {
    const { W, H } = this, d = this.day, grid = this.grid || {};
    this.drawFolk(ctx, sec);
    const L = World.light(d.hour, d.season);
    const [r, g, b] = L.rgb;
    // Abdunkeln und einfärben (Morgenrot, Abendgold, Nachtblau)
    if (r < 255 || g < 255 || b < 255) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (L.overA > 0.005) {
      const [a, b2, c2] = L.over;
      ctx.fillStyle = `rgba(${a},${b2},${c2},${L.overA})`;
      ctx.fillRect(0, 0, W, H);
    }
    // Morgennebel über den Wiesen (weiche, gestufte Schwaden)
    if (L.fog > 0.02) {
      for (let i = 0; i < 10; i++) {
        const hh = hash(i, 911);
        const w = 70 + hh % 80, y = Math.round((hh >>> 7) % H);
        const x = Math.round(((hh >>> 3) % (W + w) + sec * (2 + i % 3)) % (W + w) - w);
        for (const [dy, inset, hgt] of [[-4, 24, 1], [-3, 14, 1], [-2, 6, 5], [3, 14, 1], [4, 24, 1]]) {
          ctx.fillStyle = `rgba(255,246,252,${0.09 * L.fog})`;
          ctx.fillRect(x + inset, y + dy, w - inset * 2, hgt);
        }
        ctx.fillStyle = `rgba(255,250,255,${0.08 * L.fog})`;
        ctx.fillRect(x + 20, y - 1, w - 40, 3);
      }
    }
    // Laternen an den Straßen (am Tag aus, abends warmes Licht)
    for (const [k, c] of Object.entries(grid)) {
      if (c.type !== 'road') continue;
      const [cx, cy] = k.split(',').map(Number);
      const { x, y } = this.cellPos(cx, cy);
      const lx = x + 3, ly = y + 3;
      if (L.glow > 0.05) this.halo(ctx, lx + 1, ly + 1, L.glow);
      px(ctx, '#20180f', lx, ly + 2, 3, 8); px(ctx, '#5a3a22', lx + 1, ly + 3, 1, 7);
      px(ctx, '#20180f', lx - 1, ly - 1, 5, 4);
      px(ctx, L.glow > 0.05 ? '#ffe27a' : '#b8c8d0', lx, ly, 3, 2);
      if (L.glow > 0.05) px(ctx, '#fffbe0', lx + 1, ly, 1, 1);
    }
    // Fenster leuchten
    if (L.glow > 0.05) {
      for (const [k, c] of Object.entries(grid)) {
        const win = WINDOWS[c.type === 'building' ? c.id : c.type];
        if (!win) continue;
        const [cx, cy] = k.split(',').map(Number);
        const { x, y } = this.cellPos(cx, cy);
        // Ab Stufe 3 haben die Häuser oben noch ein Stockwerk mit Fenster
        const up = c.lvl >= 3 && !LEVEL_OWN.has(c.id) ? win.filter(f => f[2] === 3 && f[3] === 2 && f[0] < 5).slice(0, 1).map(([dx, dy, w, h]) => [dx, WK.upperWindow(c.id, dy), w, h]) : [];
        for (const [dx, dy, w, h] of LEVEL_OWN.has(c.id) && c.lvl >= 3 ? [] : [...win, ...up]) {
          this.halo(ctx, x + dx + (w >> 1), y + dy + (h >> 1), L.glow * 0.8);
          ctx.fillStyle = `rgba(255,216,74,${Math.min(1, L.glow * 1.2)})`;
          ctx.fillRect(x + dx, y + dy, w, h);
          if (w > 1) { ctx.fillStyle = `rgba(255,250,210,${L.glow})`; ctx.fillRect(x + dx, y + dy, 1, 1); }
        }
      }
      // Glühwürmchen in Sommernächten
      if (d.season === 1 && L.glow > 0.5) {
        for (let i = 0; i < 16; i++) {
          const hh = hash(i, 515);
          if (Math.sin(sec * (1.3 + (hh % 7) / 5) + i) < 0.2) continue;
          const fx = Math.round((hh % W) + Math.sin(sec * 0.4 + i) * 10), fy = Math.round(((hh >>> 9) % H) + Math.cos(sec * 0.33 + i * 2) * 8);
          ctx.fillStyle = 'rgba(220,255,120,0.25)'; ctx.fillRect(fx - 1, fy - 1, 3, 3);
          px(ctx, '#eaff9a', fx, fy, 1, 1);
        }
      }
    }
    // Fortschritt der Körbe (kleiner Kreis oben rechts auf jeder Landschaft mit Arbeitern)
    for (const [k, p] of Object.entries(d.rings || {})) {
      const [cx, cy] = k.split(',').map(Number);
      const { x, y } = this.cellPos(cx, cy);
      const ox = x + C - 6, oy = y + 5, rest = d.rest && d.rest.has(k);
      for (const [dx, dy, a, edge] of RING) {
        const on = !rest && a < p;
        ctx.fillStyle = edge ? '#20180f' : on ? (a < p - 0.12 ? '#ffd84a' : '#fff2a0') : rest ? '#9ab0c8' : '#3a2a1a';
        ctx.fillRect(ox + dx, oy + dy, 1, 1);
      }
    }
    this.drawRoutes(ctx, sec); this.drawHomes(ctx); this.drawWarn(ctx, sec);
  }
  // Weiches, gestuftes Licht um einen Punkt (Pixel-Stil)
  halo(ctx, x, y, a) {
    ctx.fillStyle = `rgba(255,190,80,${0.10 * a})`;
    ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillRect(x - 3, y - 5, 6, 10);
    ctx.fillStyle = `rgba(255,210,110,${0.16 * a})`;
    ctx.fillRect(x - 3, y - 2, 6, 4); ctx.fillRect(x - 2, y - 3, 4, 6);
  }

  // Ein Bild pro Bildschirm-Aktualisierung
  frame(t) {
    const ctx = this.ctx;
    if (!this.scene) return;
    ctx.drawImage(this.scene, 0, 0);
    if (this.ambient) this.drawAmbient(ctx, t);
    else if (this.season === 0 || this.season === 2 || this.season === 3) this.drawSeasonFx(ctx, t / 1000);
    if (this.day) this.drawDay(ctx, t / 1000);

    // Leuchtende Bauplätze (pulsieren sanft)
    if (this.targets.length) {
      const a = 0.6 + 0.4 * Math.sin(t / 260);
      for (const [cx, cy] of this.targets) {
        const { x, y } = this.cellPos(cx, cy);
        ctx.fillStyle = `rgba(255,250,200,${0.22 + 0.16 * a})`;
        ctx.fillRect(x + 1, y + 1, C - 2, C - 2);
        ctx.fillStyle = `rgba(255,248,200,${0.55 + 0.45 * a})`;
        for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const bx = x + (ax ? C - 5 : 0), by = y + (ay ? C - 5 : 0);
          ctx.fillRect(bx + (ax ? 1 : 0), by + (ay ? 4 : 0), 4, 1);
          ctx.fillRect(bx + (ax ? 4 : 0), by, 1, 5);
        }
      }
    }

    // Angetipptes Feld (Info-Fenster): goldener Rahmen, dazugehörige Felder leuchten leicht
    if (this.focus) {
      for (const [cx, cy] of this.focus.rel || []) {
        const { x, y } = this.cellPos(cx, cy);
        ctx.fillStyle = 'rgba(255,236,140,0.28)';
        ctx.fillRect(x + 1, y + 1, C - 2, C - 2);
      }
      const { x, y } = this.cellPos(...this.focus.cell);
      const a = 0.75 + 0.25 * Math.sin(t / 300);
      ctx.fillStyle = '#20180f';
      ctx.fillRect(x - 1, y - 1, C + 2, 1); ctx.fillRect(x - 1, y + C, C + 2, 1); ctx.fillRect(x - 1, y, 1, C); ctx.fillRect(x + C, y, 1, C);
      ctx.fillStyle = `rgba(255,216,74,${a})`;
      ctx.fillRect(x, y, C, 1); ctx.fillRect(x, y + C - 1, C, 1); ctx.fillRect(x, y + 1, 1, C - 2); ctx.fillRect(x + C - 1, y + 1, 1, C - 2);
    }

    // Neu gebautes Feld springt hervor
    if (this.pop) {
      const p = this.pop;
      const k = Math.min(1, (t - p.t0) / 380);
      const s1 = 1.70158, e = 1 + (s1 + 1) * Math.pow(k - 1, 3) + s1 * Math.pow(k - 1, 2);
      const sc = 0.35 + 0.65 * e;
      const [cx, cy] = p.k.split(',').map(Number);
      const { x, y } = this.cellPos(cx, cy);
      // Skaliert um den Fußpunkt der Zelle (Mitte unten)
      const ax = S.CELL_OX + C / 2, ay = S.CELL_OY + C;
      const fx = Math.round(x + C / 2 - ax * sc), fy = Math.round(y + C - ay * sc);
      ctx.drawImage(p.art, fx, fy, Math.round(S.CELL_W * sc), Math.round(S.CELL_H * sc));
      if (k >= 1) {
        this.pop = null;
        this.hide = null;
        this.rebuild();
      }
    }

    // Staub und Funken
    if (this.parts.length) {
      for (const q of this.parts) {
        q.x += q.vx; q.y += q.vy; q.life--;
        ctx.fillStyle = q.col;
        ctx.fillRect(Math.round(q.x), Math.round(q.y), q.life > 12 ? 2 : 1, q.life > 12 ? 2 : 1);
      }
      this.parts = this.parts.filter(q => q.life > 0);
    }
  }
}
