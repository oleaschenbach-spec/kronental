// Die Welt von oben: eine Lichtung mit dem Fürstentum, drumherum Wald, Fluss, Berge und Meer.
// Die Karte hat einen festen Kern (512 x 384). Ist der Bildschirm breiter oder höher,
// wächst die Landschaft einfach weiter (mehr Wald, mehr Meer).
//
// Damit das Neuzeichnen auf dem iPad schnell bleibt, wird alles, was sich nie ändert
// (Gelände, Wald oberhalb und unterhalb der Lichtung, Wolken), nur einmal gezeichnet.
import { cv, px, hash, vnoise, bayer, sprite, hexRgb, castShadow, OUT } from '../pixel/core.js';
import { LOOK, PAL, tone, mixHex, lookCache } from '../pixel/look.js';
import { meadow, meadowColors, waterTone, tuft, bankPal } from '../pixel/nature.js';
import * as S from '../pixel/sprites.js';
import { landSprite } from '../pixel/lands.js';
import { GRID, key, TAL_MIN, TAL_MAX, BLOCK, CLASSIC_X0 } from '../logic/game.js';
import { CMAPS, CLASSIC_CLEAR } from './classicmaps.js';
import * as XA from '../pixel/extra.js';
import * as WK from '../pixel/werk.js';
import * as FG from '../pixel/figuren.js';
import { levelSprite, LEVEL_OWN, GREAT } from '../pixel/stufen.js';
import { altArt } from '../pixel/waren.js';
import { calm } from '../ui/feel.js';
import { GRID as HOF_N, AREAS } from '../data/hof.js';
import { clearOrder } from '../logic/hofland.js';
import * as FU from '../pixel/funde.js';
import { floss, kahn, kahnwelle, bruecke, welle } from '../pixel/fluss.js';
import { RIVER, course, waterSigs, paintWater, waterItems, drawFlow, raftAt, drawPlan, drawWheels } from './flusslauf.js';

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
  muehle: [[12, 12, 1, 1]], lager: [[6, 18, 1, 1]], ...WK.WERK_WINDOWS, ...FU.FUND_WINDOWS,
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
const TOWNY = new Set(['settlement', 'city']);

export function kindOf(c) {
  if (c.type === 'land') return LAND_KIND[c.res];
  if (c.type === 'building') return S.artKind(c.id);
  if (c.type === 'find') return `f_${c.id}${c.fix ? 'ok' : ''}`;
  if (c.type === 'deko') return `d_${c.id}`;
  return c.type;
}

// ---------- Gelände ----------
// Maße der freien Fläche: P = Abstand der Felder, N = Felder je Seite, pad = Rand im Feld um das 24er-Bild, W × H = Kern der Karte,
// ry = Höhe des Pfads zur Brücke, rx = Mitte des Flusses links, shoreX = Küste rechts, rr = halbe Breite des Flusses, way = Radius der Wege
const NORMAL = { P: C, N, pad: 0, W: MAP_W, H: MAP_H, ry: OY + 6 * C + 12, rr: 7.5, way: 4.5,
  rx: y => OX - 46 + 8 * Math.sin(y / 41) + 3 * Math.sin(y / 13),
  shoreX: y => OX + N * C + 18 + 5 * Math.sin(y / 21) + 3 * Math.sin(y / 8 + 1) };
// Fürstenhof: Zwischen den Häusern ist Platz für Wege, Gärten und Flüsse. Die Karte ist größer als der Bildschirm.
const HOF_P = 40;
const HOF = { P: HOF_P, N: HOF_N, pad: (HOF_P - C) / 2, W: OX * 2 + HOF_N * HOF_P, H: OY * 2 + HOF_N * HOF_P, ry: OY + 6 * HOF_P + 22, rr: RIVER, way: 5,
  rx: y => OX - 50 + 7 * Math.sin(y / 53) + 3 * Math.sin(y / 19),
  shoreX: y => OX + HOF_N * HOF_P + 22 + 5 * Math.sin(y / 27) + 3 * Math.sin(y / 9 + 1) };

function segDist(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2)) : 0;
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(24,50,34,0.24)';
  for (let dy = -1; dy <= 1; dy++) {
    const ww = Math.round(w * (dy === 0 ? 1 : 0.7));
    ctx.fillRect(Math.round(x - ww), Math.round(y + dy), ww * 2, 1);
  }
}

const cached = lookCache(); // jedes Bild wird je Look einmal gezeichnet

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
export const cellArt = (kind, v = S.artVersion(kind)) => cached(`cell${kind}_${v}`, () => (FU.FUND_KINDS.has(kind) ? FU.cellSprite(kind) : GREAT.has(kind) ? levelSprite(kind) : XA.EXTRA_KINDS.has(kind) ? XA.cellSprite(kind) : WK.WERK_KINDS.has(kind) ? WK.cellSprite(kind) : S.cellSprite(kind, v)));

// Fürstenhof: Weide, Hügelland oder Gebirge mit ihrer zweiten Ernte (Milch, Sand, Edelsteine)
export const altLand = (res, good) => cached(`land${res}_${good}`, () => {
  const land = landSprite(1, res), [c, g] = cv(land.width, land.height);
  g.drawImage(land, 0, 0);
  g.drawImage(sprite(land.width, land.height, o => altArt(o, good)), 0, 0);
  return c;
});

// Bilder für Bäume, Büsche, Felsen und Berge: 64 x 64, der Fußpunkt liegt bei (32, 58)
function treeSprite(type, v) {
  // Berge ohne Linie am Fuß, sie gehen in den Felsboden über
  const fin = c => { if (type === 'peak') c.getContext('2d').clearRect(0, 58, 64, 6); return c; };
  return seasonal(`t${type}${v}`, () => fin(sprite(64, 64, g => {
    if (type === 'stump' || type === 'log') g.drawImage((type === 'log' ? FU.logSprite : FU.stumpSprite)(v), 0, 0);
    else if (type === 'pine') S.pine(g, 32, 58, 16 + v * 3);
    else if (type === 'autumn') S.treeRound(g, 32, 58, 5 + v, PAL.leafAutumn);
    else if (type === 'blossom') S.treeRound(g, 32, 58, 5 + (v >> 1), PAL.blossom);
    else if (type === 'treeB') S.treeRound(g, 32, 58, 5 + v, PAL.leafB);
    else if (type === 'abush') S.bush(g, 32, 58, PAL.leafAutumn, 3 + (v >> 1));
    else if (type === 'bush') S.bush(g, 32, 58, v ? PAL.leaf : PAL.leafB, 2 + v);
    else if (type === 'hay') S.haystack(g, 32, 58);
    else if (type === 'rock') S.rock(g, 32, 58, 2 + v);
    else if (type === 'peak') S.peak(g, 32, 58, 18 + v * 9, 11 + v * 4);
    else S.treeRound(g, 32, 58, 5 + v);
  })));
}
// Einzelne Laubbäume wechseln je nach Look die Farbe: helleres Grün, Blüten, Herbstlaub
function mixTree(x, y, type) {
  if (type !== 'tree') return type;
  const h = hash(Math.round(x) + 71, Math.round(y) - 13), r = (h % 1000) / 1000;
  if (r < LOOK.blossom) return 'blossom';
  if (r < LOOK.blossom + LOOK.autumn * (vnoise(x, y, 60) > 0.5 ? 1.5 : 0.4)) return 'autumn';
  return (h >>> 12) % 5 < 2 ? 'treeB' : 'tree';
}
// Schattenwurf eines Bildes, dessen linke obere Ecke bei (x, y) liegt (gesammelt gezeichnet, siehe drawShades)
const shadeFor = (k, img, foot, x, y) => {
  const s = cached(`shade${k}`, () => castShadow(img, foot));
  return g => g.drawImage(s.c, x + s.ox, y + s.oy);
};
const treeItem = (x, y, kind, v) => {
  const type = mixTree(x, y, kind), X = Math.round(x) - 32, Y = Math.round(y) - 58, img = treeSprite(type, v);
  return { x, y, occ: { img, X, Y, fy: y }, draw: g => g.drawImage(img, X, Y), shade: shadeFor(`t${type}${v}`, img, 58, X, Y) };
};

// ---------- Fürstenhof: die Waldstücke ringsum ----------
// Jedes Stück hat seine eigene Mischung: [Tannen, Büsche, Felsen] in Prozent, der Rest sind Laubbäume
const WILD = { no: [18, 14, 2], o: [6, 8, 3], sw: [74, 5, 3], s: [40, 18, 8], so: [62, 4, 6] };
// Bäume eines Waldstücks, nach Feldern sortiert: Map(Feld → [[x, y, Art, Größe]]), je Look einmal berechnet
const wilds = lookCache();
const wildTrees = id => wilds(`wild${id}`, () => {
  const a = AREAS.find(a => a.id === id), P = HOF.P, G = LOOK.gap, out = new Map(), [pine, bush, rock] = WILD[id];
  for (let gy = a.y0 * P; gy < (a.y1 + 1) * P; gy += G) for (let gx = a.x0 * P; gx < (a.x1 + 1) * P; gx += G) {
    const h = hash(gx + 77, gy + 1555), x = gx + 5 + (h % 7) - 3, y = gy + 6 + ((h >>> 3) % 7) - 3, cx = Math.floor(x / P), cy = Math.floor(y / P);
    if (cx < a.x0 || cx > a.x1 || cy < a.y0 || cy > a.y1) continue;
    const r = (h >>> 7) % 100 + (vnoise(x, y, 46) - 0.5) * 50, t = r < pine ? 'pine' : r < pine + bush ? 'bush' : r < pine + bush + rock ? 'rock' : 'tree', k = key(cx, cy);
    if (!out.has(k)) out.set(k, []);
    out.get(k).push([OX + x, OY + y, t, t === 'bush' || t === 'rock' ? (h >>> 12) % 2 : (h >>> 12) % 3, y - cy * P]);
  }
  return out;
});
// So weit ist das Roden je Feld: 0 = Wald, 1 bis 3 = ein Teil ist gefällt, 4 = alles gefällt (part = 0 bis 1 für das ganze Stück)
const FELL = 4;
const felled = (id, part) => { const o = clearOrder(id), p = part * o.length; return new Map(o.map(([x, y], i) => [key(x, y), Math.max(0, Math.min(FELL, Math.floor((p - i) * FELL + 1e-6)))])); };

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
    this.tap = null;     // angetipptes Feld (leuchtet sofort auf)
    this.bad = null;     // Feld, auf dem etwas nicht geht (wackelt kurz rot)
    this.ghost = null;   // Vorschau: { cell, art } so sähe das Gebäude hier aus
    this.dirty = true;   // die Welt hat sich geändert, nächstes Bild sofort zeichnen
    this.targetsAt = 0; this.targetWait = []; this.targetKey = '';
    this.lastT = 0;
    this.groundSet = null; // Was auf dem Boden schon gemalt ist (Feld → Art), null = alles neu
    this.sceneSet = null;  // Was in der Szene schon gemalt ist (Feld → Kennung), null = alles neu
    this.sceneKey = null;
    this.theme = 'free'; // 'free' = freie Fläche (Experimentell), 1–4 = Hintergründe für Klassisch (classicmaps.js)
    this.season = -1;    // Jahreszeit (Experimentell, Baustein „Jahreszeiten“)
    this.big = false;    // wachsendes Tal: die Welt ist größer als der Bildschirm
    this.tal = null;     // wachsendes Tal: { blocks, cleared } des angezeigten Spielers
    this.G = NORMAL;     // Maße der Karte
    this.plan = null;    // Fürstenhof: geplanter Fluss (siehe drawPlan in flusslauf.js)
    this.land = { done: AREAS.map(a => a.id), now: null, wood: new Map() }; // Fürstenhof: welche Waldstücke schon gerodet sind (siehe setLand)
    this.occ = new Map(); // Fürstenhof: ausgeschnittene Bilder, hinter denen Leute verschwinden
  }
  // Feld -> linke obere Ecke des Bilds (24 × 24) auf der Karte, ohne ex und ey
  gx(x) { return OX + x * this.G.P + this.G.pad; }
  gy(y) { return OY + y * this.G.P + this.G.pad; }
  // Ganzes Feld auf dem Bildschirm (für Leuchten und Rahmen)
  box(x, y) { const n = this.G.P, g = n > C ? 1 : 0; return { x: this.ex + OX + x * n + g, y: this.ey + OY + y * n + g, n: n - g * 2 }; }
  // Ist die Welt größer als der Bildschirm (dann kann man sie verschieben)?
  get wide() { return this.big || this.G === HOF; }
  get hof() { return this.G === HOF; }
  // Fürstenhof an/aus: danach resize() aufrufen
  setHof(on) { const G = on ? HOF : NORMAL; if (G !== this.G) this.stale = true; this.G = G; this.plan = null; this.trails = []; this.docks = {}; this.stege = {}; this.bach = {}; this.planks = []; this.antrieb = {}; this.occ.clear(); }

  // Jahreszeit setzen; ändert sich etwas, wird alles neu gezeichnet
  // (later: Es folgt gleich ein resize, dann hier nicht schon einmal malen)
  setSeason(s, later = false) {
    if (s === this.season) return;
    this.season = s; SEASON = s;
    this.cloudArt = null;
    this.stale = true;
    if (this.W && !later) this.resize(this.vw, this.vh);
  }
  // Der Look wurde gewechselt (Einstellungen → Grafik): alles neu zeichnen
  relook() {
    this.cloudArt = null; this.birdArt = null; this.fogKey = null;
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
    if (x >= (this.T ? CLASSIC_X0 : 0) && y >= 0 && x < this.G.N && y < this.G.N) return true;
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
    else if (this.hof) { w = Math.max(w, HOF.W); h = Math.max(h, HOF.H); }
    this.W = w; this.H = h;
    this.canvas.width = w; this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.ex = Math.floor((w - this.G.W) / 2) + (this.sx || 0);
    this.ey = Math.floor((h - this.G.H) / 2) + (this.sy || 0);
    const [sc, sctx] = cv(w, h);
    this.scene = sc; this.sctx = sctx;
    this.groundSet = null;
    this.sceneSet = null;
    this.sceneKey = null;
    this.dirty = true; this.stale = false;
    this.buildBase();
    this.buildOuter();
    this.rebuild();
  }

  // Fürstenhof: gerodete Waldstücke und wie weit das nächste ist (now = { id, part } oder null). Danach setGrid aufrufen.
  setLand(done, now) {
    const sig = done.join() + (now ? `|${now.id}${Math.floor(now.part * clearOrder(now.id).length * FELL)}` : '');
    if (sig === this.landSig) return false;
    this.landSig = sig;
    // wood: Feld → wie viel gefällt ist (nur Felder, auf denen noch Wald steht oder gerade gerodet wird)
    const wood = new Map();
    for (const a of AREAS) if (!done.includes(a.id)) { if (now?.id === a.id) for (const [k, n] of felled(a.id, now.part)) wood.set(k, n); else for (const [x, y] of clearOrder(a.id)) wood.set(key(x, y), 0); }
    this.land = { done, now, wood };
    // Felder, hinter deren Bäumen jemand stehen kann: neben offenem Land oder neben gefällten Bäumen
    const wild = k => this.land.wood.get(k) === 0;
    this.woodEdge = new Set([...wood.keys()].filter(k => { const [x, y] = k.split(',').map(Number); return !wild(k) || [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < HOF_N && y + b < HOF_N && !wild(key(x + a, y + b))); }));
    return true;
  }
  // Die Bäume der Waldstücke. r = Ausschnitt, der neu gemalt wird (außerhalb zählen nur Bäume, hinter denen jemand stehen kann)
  woodItems(list, r) {
    const { wood } = this.land, { P } = this.G, mx = 46, x0 = r.x - this.ex - mx, x1 = r.x + r.w - this.ex + mx, y0 = r.y - this.ey - 8, y1 = r.y + r.h - this.ey + 70;
    for (const a of AREAS) {
      if (this.land.done.includes(a.id)) continue;
      for (const [k, trees] of wildTrees(a.id)) {
        const n = wood.get(k), edge = this.woodEdge.has(k), [cx, cy] = k.split(',').map(Number), X = OX + cx * P, Y = OY + cy * P, seen = X + P > x0 && X < x1 && Y + P > y0 && Y < y1;
        if (!seen && !edge) continue;
        // Ist das Feld darüber offen, bleibt ein Streifen frei, damit die Kronen nichts verdecken
        const gap = cy > 0 && !wood.has(key(cx, cy - 1)) ? 13 : 0;
        trees.forEach(([x, y, type, v, dy], i) => {
          if (dy < gap) return;
          if (i * FELL < n * trees.length) { // schon gefällt: Stümpfe und Stämme
            const h = hash(Math.round(x) + 9, Math.round(y)) % 10;
            if (h < 7) list.push(treeItem(x, y, h < 2 ? 'log' : 'stump', h % 2));
            return;
          }
          const t = treeItem(x, y, type, v);
          if (!edge) t.occ = null;
          list.push(t);
        });
      }
    }
  }

  // Nur im Fürstenhof: docks = { Ort: Richtung zum Steg am Fluss }, stege = dasselbe am Bach, trails = Trampelpfade [[x1, y1, x2, y2]] in Feldern,
  // bach = { 'b3,4': { up, neu } }, planks = Stege über den Bach [[x, y, Richtung, Straße]], antrieb = { Feld mit Wasserrad: [Werkstätten] }
  setGrid(grid, { targets = [], hide = null, docks = {}, trails = [], stege = {}, bach = {}, planks = [], antrieb = {} } = {}) {
    if (this.big && !this.tal) this.tal = { blocks: [], cleared: new Set(), key: '' };
    this.grid = grid;
    this.docks = docks; this.trails = trails; this.stege = stege; this.bach = bach; this.planks = planks; this.antrieb = antrieb;
    // Neue Bauplätze: Sie tauchen als kleine Welle auf (siehe frame)
    const tk = targets.map(([x, y]) => key(x, y)).join(';');
    if (tk !== this.targetKey) {
      this.targetKey = tk; this.targetsAt = performance.now();
      const n = targets.length || 1, mx = targets.reduce((a, t) => a + t[0], 0) / n, my = targets.reduce((a, t) => a + t[1], 0) / n;
      this.targetWait = targets.map(([x, y]) => Math.min(170, Math.hypot(x - mx, y - my) * 32));
      if (!targets.length) this.ghost = null;
    }
    this.targets = targets;
    // Federt gerade ein Gebäude ein, bleibt sein Feld verdeckt, auch wenn dazwischen etwas anderes passiert
    if (this.pop && this.popSig(grid[this.pop.k]) !== this.pop.sig) this.pop = null;
    this.hide = hide || this.pop?.k || null;
    this.targetSet = new Set(targets.map(([x, y]) => key(x, y)));
    this.dirty = true;
    this.rebuild();
  }

  // ---------- Umrechnung ----------
  cellAt(lx, ly) {
    const P = this.G.P, cx = Math.floor((lx - this.ex - OX) / P), cy = Math.floor((ly - this.ey - OY) / P);
    const [lo, hi] = this.big ? [TAL_MIN, TAL_MAX] : [0, this.G.N];
    const xlo = this.T ? CLASSIC_X0 : lo; // klassisch eine Spalte mehr links
    return cx >= xlo && cy >= lo && cx < hi && cy < hi ? [cx, cy] : null;
  }
  // Die genaue Stelle in Feldern (mit Kommastellen), auch außerhalb des Rasters (der Strom liegt links davon)
  rawCell(lx, ly) { const P = this.G.P; return [(lx - this.ex - OX) / P, (ly - this.ey - OY) / P]; }
  cellPos(cx, cy) { return { x: this.ex + this.gx(cx), y: this.ey + this.gy(cy) }; }

  // ---------- Grundgelände (nur einmal je Bildschirmgröße): Gras, Fluss, Meer ----------
  buildBase() {
    const { W, H, ex, ey } = this;
    this.T = CMAPS[this.theme] || null;
    if (this.T) return this.buildBaseClassic();
    const img = new ImageData(W, H);
    const d = img.data, kind = new Uint8Array(W * H);
    const sp = XA.seasonPal(this.season);
    const G = meadowColors(sp.grass), P = bankPal(sp);
    const big = this.big;
    const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    for (let cy = 0; cy < H; cy++) {
      const y = cy - ey;
      const sx = big ? 1e9 : this.G.shoreX(y), rv = big || this.hof ? -1e9 : this.G.rx(y);   // nur einmal pro Zeile berechnen (im Fürstenhof malt flusslauf.js den Fluss)
      for (let cx = 0; cx < W; cx++) {
        const x = cx - ex;
        const i = (cy * W + cx) * 4, k = cy * W + cx;
        const sd = x - sx;
        if (sd >= -1) {
          kind[k] = 2;
          put(i, sd < 0 ? P.EDGE : sd < 4 ? P.SA[0] : sd < 5 ? P.SA[1] : sd < 6 ? P.WA[3] : sd < 9 ? P.WA[1] : waterTone(x, y, P.WA));
          continue;
        }
        const rd = Math.abs(x - rv);
        if (rd < 7.5) {
          kind[k] = 2;
          put(i, rd >= 6.5 ? P.EDGE : rd >= 5.5 ? P.SA[1] : rd >= 4.6 ? P.WA[2] : rd >= 3.4 ? P.WA[1] : waterTone(x, y, P.WA));
          continue;
        }
        put(i, meadow(x, y, G));
      }
    }
    this.base = { data: d, kind };
  }

  // Klassisch: Boden aus dem gewählten Hintergrund (classicmaps.js)
  buildBaseClassic() {
    const { W, H, ex, ey, T } = this;
    const img = new ImageData(W, H);
    const d = img.data, kind = new Uint8Array(W * H);
    const sp = XA.seasonPal(this.season), G = meadowColors(sp.grass), P = bankPal(sp);
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
      const x = cx - ex, y = cy - ey, i = (cy * W + cx) * 4;
      const r = T.base(x, y, P);
      let c;
      if (r) { kind[cy * W + cx] = r[0]; c = r[1]; }
      else c = meadow(x, y, G);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    this.base = { data: d, kind };
  }

  // ---------- Boden mit Wegen, Halmen und Blumen ----------
  // Beim ersten Mal wird alles gemalt. Danach nur noch die Umgebung der Felder, die sich geändert haben
  // (das spart beim Bauen den größten Teil der Arbeit).
  drawGround() {
    const now = this.groundSigs(), old = this.groundSet;
    this.groundSet = now;
    const changed = old ? [...new Set([...old.keys(), ...now.keys()])].filter(k => old.get(k) !== now.get(k)) : null;
    if (changed && !changed.length) return;
    if (!changed || changed.length > (this.hof ? 24 : 14)) {
      const [gc, ctx] = cv(this.W, this.H);
      this.ground = gc; this.gctx = ctx;
      this.kind = new Uint8Array(this.W * this.H);
      this.paintGround(0, 0, this.W, this.H);
      return;
    }
    // Ein Wegstück reicht bis in die Mitte der Nachbarfelder: ein Feld Rand rundherum
    for (const k of changed) {
      const r = this.reach(k, this.hof ? 27 : C + 10);
      if (r) this.paintGround(r.x, r.y, r.x + r.w, r.y + r.h);
    }
  }
  // Kennung je Feld: Was liegt hier auf dem Boden (Weg, Fluss, Trampelpfad)?
  groundSigs() {
    const now = new Map(Object.entries(this.grid).map(([k, c]) => [k, this.isPath(k, c) ? c.type[0] : '#']));
    if (!this.hof) return now;
    const more = (k, v) => now.set(k, (now.get(k) || '') + v);
    for (const [k, v] of Object.entries(waterSigs(this.grid, this.bach))) more(k, v);
    for (const p of this.trails) more(key(Math.round((p[0] + p[2]) / 2), Math.round((p[1] + p[3]) / 2)), 't' + p.join());
    return now;
  }
  // Ausschnitt rund um ein Feld (m = Rand). Am Rand des Tals reicht ein Fluss bis zum großen Fluss oder ins Meer.
  reach(k, m) {
    const [cx, cy] = k.split(',').map(Number), { P, N } = this.G, x = this.ex + OX + cx * P, y = this.ey + OY + cy * P;
    const x0 = Math.max(0, x - m - (this.hof && cx <= 0 ? 60 : 0)), y0 = Math.max(0, y - m), x1 = Math.min(this.W, x + P + m + (this.hof && cx >= N - 1 ? 50 : 0)), y1 = Math.min(this.H, y + P + m);
    return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }

  // Führt hier ein Weg entlang? (Eine Straße, die gerade erst gebaut wird, noch nicht)
  isPath(k, c) { return (PATHY.has(c.type) || (c.type === 'water' && !!c.bridge)) && !(c.type === 'road' && k === this.hide); }

  // Einen Ausschnitt des Bodens malen (von x0, y0 bis vor x1, y1)
  paintGround(x0, y0, x1, y1) {
    const { W, H, ex, ey, kind } = this;
    const grid = this.grid, w = x1 - x0, hgt = y1 - y0;
    const img = new ImageData(w, hgt), d = img.data, base = this.base;
    for (let y = y0; y < y1; y++) {
      d.set(base.data.subarray((y * W + x0) * 4, (y * W + x1) * 4), (y - y0) * w * 4);
      kind.set(base.kind.subarray(y * W + x0, y * W + x1), y * W + x0);
    }
    const sp = XA.seasonPal(this.season);
    const SA = (sp.sand || PAL.sand).map(hexRgb), PSH = hexRgb(sp.grass[2]);
    const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };

    if (this.hof) paintWater(this, d, x0, y0, x1, y1, sp);

    // Wege: Abstand zum nächsten Wegstück, nur rund um die Wege berechnet
    const segs = [];
    for (const [k, c] of Object.entries(grid)) {
      if (!this.isPath(k, c)) continue;
      const [x, y] = k.split(',').map(Number);
      const cx = this.gx(x) + 12, cy = this.gy(y) + 14, way = this.G.way;
      if (c.type === 'road') segs.push([cx, cy, cx, cy, way]);
      for (const [a, b] of [[1, 0], [0, 1]]) {
        const nk = key(x + a, y + b), n = grid[nk];
        // Über eine Brücke nur längs, und zwischen zwei Häusern ist im Fürstenhof kein Weg, wenn keine Straße dabei ist
        if (!n || !this.isPath(nk, n) || (this.hof && TOWNY.has(c.type) && TOWNY.has(n.type)) || (c.bridge && c.bridge !== (a ? 'h' : 'v')) || (n.bridge && n.bridge !== (a ? 'h' : 'v'))) continue;
        segs.push([cx, cy, this.gx(x + a) + 12, this.gy(y + b) + 14, way]);
      }
    }
    // Trampelpfade: schmal und nur ein bisschen ausgetreten
    const foot = this.hof ? this.trails.map(([ax, ay, bx, by]) => [this.gx(ax) + 12, this.gy(ay) + 14, this.gx(bx) + 12, this.gy(by) + 14, 1.7]) : [];
    if (this.T) segs.push(...this.T.paths({ X0: -ex - 12, X1: W - ex + 12, Y0: -ey - 12, Y1: H - ey + 12 }));
    else if (!this.big) { const { ry, rx } = this.G; segs.push([OX - 3, ry, rx(ry), ry, 3.5], [rx(ry), ry, -ex - 12, ry + 6, 3.5]); }
    const near = list => {
      const pv = new Float32Array(w * hgt).fill(99), touched = [];
      for (const [ax, ay, bx, by, r] of list) {
        const minX = Math.max(x0, Math.floor(Math.min(ax, bx) - r - 3 + ex)), maxX = Math.min(x1 - 1, Math.ceil(Math.max(ax, bx) + r + 3 + ex));
        const minY = Math.max(y0, Math.floor(Math.min(ay, by) - r - 3 + ey)), maxY = Math.min(y1 - 1, Math.ceil(Math.max(ay, by) + r + 3 + ey));
        for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
          if (kind[y * W + x] === 2 || kind[y * W + x] === 4) continue;
          const k = (y - y0) * w + x - x0, v = segDist(x - ex, y - ey, ax, ay, bx, by) - r;
          if (v < pv[k]) { if (pv[k] === 99) touched.push(k); pv[k] = v; }
        }
      }
      return [pv, touched];
    };
    if (foot.length) {
      const [pv, touched] = near(foot), edge = hexRgb(mixHex(sp.grass[2], (sp.sand || PAL.sand)[2], 0.3)), way = hexRgb(mixHex((sp.sand || PAL.sand)[2], sp.grass[1], 0.28));
      for (const k of touched) {
        const X = x0 + (k % w), Y = y0 + Math.floor(k / w), x = X - ex, y = Y - ey, p = pv[k] + (vnoise(x, y, 4) - 0.5) * 2.4;
        if (p >= 1.3) continue;
        if (p < 0.3 && hash(x, y) % 9) { kind[Y * W + X] = 1; put(k * 4, way); } else put(k * 4, edge);
      }
    }
    const [pv, touched] = near(segs);
    for (const k of touched) {
      const X = x0 + (k % w), Y = y0 + Math.floor(k / w), x = X - ex, y = Y - ey;
      // Weich ausgetretener Weg: heller in der Mitte, zum Rand dunkler, der Rand leicht unruhig
      const p = pv[k] + (vnoise(x, y, 5) - 0.5) * 1.5;
      if (p >= 1.7) continue;
      if (p < 0.8) { kind[Y * W + X] = 1; put(k * 4, p >= -0.2 ? SA[2] : p > -2.4 || hash(x, y) % 41 === 0 ? SA[1] : SA[0]); }
      else if (kind[Y * W + X] !== 1) put(k * 4, PSH);
    }
    const ctx = this.gctx;
    ctx.putImageData(img, x0, y0);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, w, hgt); ctx.clip();

    // Grashalme und Blumen stehen in kleinen Gruppen, dazwischen bleibt die Wiese ruhig
    const isGrass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === 0;
    const free = (x, y) => isGrass(x - 1, y) && isGrass(x + 2, y) && isGrass(x, y - 1) && isGrass(x, y + 1);
    const start = (off, step) => ((-off % step) + step) % step - step;
    for (let gy = start(ey, 8); gy < H; gy += 8) for (let gx = start(ex, 8); gx < W; gx += 8) {
      if (gx + 14 < x0 || gx - 8 > x1 || gy + 14 < y0 || gy - 8 > y1) continue;
      const h = hash(gx - ex, gy - ey);
      if (vnoise(gx - ex, gy - ey, 26) < 0.56 || h % 5 < 2) continue;
      const x = gx + (h % 6), y = gy + ((h >>> 4) % 6);
      if (free(x, y)) tuft(ctx, x, y, (h >>> 8) % 4 === 0 ? sp.grass[3] : sp.grass[2], h >>> 11);
    }
    const FL = [['#ffffff', '#ffd24a'], ['#ffdc58', '#e88a28'], ['#ff94b4', '#ffffff'], ['#ffffff', '#ffd24a'], ['#a08af0', '#ffe9a0']];
    const patch = Math.round(34 / Math.sqrt(LOOK.flowers));
    for (let gy = start(ey, patch); gy < H + patch; gy += patch) for (let gx = start(ex, patch); gx < W + patch; gx += patch) {
      if (gx + patch + 12 < x0 || gx - 12 > x1 || gy + patch + 9 < y0 || gy - 9 > y1) continue;
      const h = hash((gx - ex) * 3, (gy - ey) * 7);
      if (h % 100 >= 46 * Math.min(2, sp.flowers)) continue;
      const [p, c] = FL[(h >>> 9) % FL.length], n = 2 + (h >>> 13) % 4;
      const mx = gx + (h >>> 3) % patch, my = gy + (h >>> 6) % patch;
      for (let i = 0; i < n; i++) {
        const q = hash(mx - ex + i * 17, my - ey + i * 5), x = mx + (q % 17) - 8, y = my + ((q >>> 5) % 11) - 5;
        if (!free(x, y)) continue;
        const cell = this.cellAt(x, y);
        if (cell && grid[key(...cell)]) continue;
        if ((q >>> 9) % 3) { px(ctx, p, x - 1, y); px(ctx, p, x + 1, y); px(ctx, p, x, y - 1); px(ctx, sp.grass[2], x, y + 1); px(ctx, c, x, y); }
        else { px(ctx, p, x, y); px(ctx, sp.grass[2], x, y + 1); }
      }
    }
    ctx.restore();
  }

  // ---------- Landschaft außerhalb der Lichtung (nur einmal je Bildschirmgröße) ----------
  // Was ganz oberhalb oder unterhalb der Lichtung steht, wird fest vorgezeichnet;
  // nur der Wald links und rechts daneben wird mit dem Dorf zusammen sortiert.
  buildOuter() {
    const { ex, ey } = this;
    const list = [];
    const add = (x, y, type, v) => list.push(treeItem(x, y, type, v));
    const X0 = -ex - 20, X1 = this.W - ex + 20, Y0 = -ey - 6, Y1 = this.H - ey + 46;
    if (this.T) this.T.outer({ X0, X1, Y0, Y1 }, add, o => list.push(o));
    else if (this.big) this.outerTal(add, { X0, X1, Y0, Y1 });
    else this.outerFree(list, add, { X0, X1, Y0, Y1 });
    list.sort((a, b) => a.y - b.y);

    // Aufteilen: hinten (immer hinter dem Dorf), Mitte (mit dem Dorf sortiert), vorne (immer davor)
    const lo = this.T ? CLASSIC_CLEAR.min : OY + 8, hi = this.T ? CLASSIC_CLEAR.max : OY + this.G.N * this.G.P + 4; // hier liegen alle Fußpunkte in der Lichtung
    const back = list.filter(o => o.y < lo);
    const front = list.filter(o => o.y > hi);
    this.outerMid = list.filter(o => o.y >= lo && o.y <= hi);
    const layer = items => {
      const [c, g] = cv(this.W, this.H);
      g.translate(ex, ey);
      this.drawShades(g, items);
      for (const o of items) o.draw(g);
      return [c, g];
    };
    this.backLayer = layer(back)[0];
    this.frontLayer = layer(front)[0];
    this.findGlints(list);
  }

  // ---------- Fürstenhof: Platz zwischen den Häusern ----------
  // Steht hier (Kartenkoordinaten) ein Baum einem gegrabenen Fluss im Weg?
  nearCanal(x, y) {
    if (x > OX + 14 && x < OX + this.G.N * this.G.P - 14) return false;
    // (nur der Fluss am linken und rechten Rand des Rasters zählt, einmal je Umbau herausgesucht)
    if (this.endsOf !== this.grid) {
      this.endsOf = this.grid;
      this.ends = Object.keys(this.grid).filter(k => this.grid[k].type === 'water').map(k => k.split(',').map(Number)).filter(([cx]) => cx === 0 || cx === this.G.N - 1);
      for (const [k, c] of Object.entries(this.bach)) { const [cx, cy] = k.slice(1).split(',').map(Number); if (c.up === 'fluss') this.ends.push([0, cy + 0.4]); else if (cx === this.G.N - 2 && c.up === `b${cx - 1},${cy}`) this.ends.push([cx + 1, cy + 0.4]); }
    }
    for (const [cx, cy] of this.ends) {
      const d = y - this.gy(cy) - 14;
      if (d > -14 && d < 27 && (cx === 0 ? x <= OX + 14 && x > this.G.rx(y) : cx === this.G.N - 1 && x > OX + 14)) return true;
    }
    return false;
  }
  // Büsche, Bäume und Steine auf der freien Wiese (nicht auf Wegen, am Wasser und an Häusern)
  hofDeco(add) {
    const { P, N } = this.G, { W, H, ex, ey, kind, grid } = this, { wood } = this.land, step = 20, len = N * P;
    const grass = (x, y) => { const X = Math.round(x) + ex, Y = Math.round(y) + ey; return X >= 0 && Y >= 0 && X < W && Y < H && kind[Y * W + X] === 0; };
    for (let gy = 0; gy < len; gy += step) for (let gx = 0; gx < len; gx += step) {
      const h = hash(gx * 7 + 3, gy * 13 + 5), c0 = Math.floor(gx / P), r0 = Math.floor(gy / P);
      if (wood.has(key(c0, r0))) continue;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => c0 + a < 0 || r0 + b < 0 || c0 + a >= N || r0 + b >= N || wood.has(key(c0 + a, r0 + b)));
      if (h % 100 >= (edge ? 40 : 21)) continue;
      const x = OX + gx + 4 + (h >>> 7) % 13, y = OY + gy + 6 + (h >>> 11) % 13, cx = Math.floor((x - OX) / P), cy = Math.floor((y - OY) / P), k = key(cx, cy);
      if (this.targetSet.has(k) || wood.has(k)) continue;
      const c = grid[k], under = grid[key(cx, cy + 1)], built = o => o && o.type !== 'road' && o.type !== 'water';
      if (built(c) && x > this.gx(cx) - 6 && x < this.gx(cx) + 30 && y > this.gy(cy) - 2) continue;
      if (built(under) && y > this.gy(cy + 1) - 6) continue;
      if (c && y > this.gy(cy) + 22) continue;
      if (![[0, 0], [-8, 0], [8, 0], [0, -6], [0, 4], [-6, -5], [6, -5]].every(([a, b]) => grass(x + a, y + b))) continue;
      const t = (h >>> 15) % 20, v = (h >>> 20) % 2;
      // Neben Häusern nur Kleines, damit nichts verdeckt wird
      if (c || under || grid[key(cx, cy - 1)]) add(x, y, t < 13 ? 'bush' : t < 16 ? 'rock' : 'tree', t < 16 ? v : 0);
      else if (edge) add(x, y, t < 12 ? 'tree' : 'pine', v);
      else add(x, y, t < 7 ? 'tree' : t < 10 ? 'pine' : t < 17 ? 'bush' : t < 19 ? 'rock' : 'hay', v);
    }
  }
  // Alles, hinter dem Leute und Flöße verschwinden können. Der Ausschnitt r wurde gerade neu gemalt.
  setOccluders(list, r) {
    this.items = list.filter(o => o.occ).map(o => ({ ...o.occ, X: o.occ.X + this.ex, Y: o.occ.Y + this.ey, fy: o.occ.fy + this.ey, w: o.occ.img.width, h: o.occ.img.height, bridge: o.bridge, k: o.k }));
    for (const [id, c] of this.occ) if (c.X < r.x + r.w && c.X + c.w > r.x && c.Y < r.y + r.h && c.Y + c.h > r.y) this.occ.delete(id);
    // Wo etwas über dem Wasser steht, sieht man keine Strömung
    const { W, H } = this, m = this.cover = new Uint8Array(W * H);
    for (const o of this.items) {
      const tree = o.w === 64, x0 = Math.max(0, tree ? o.X + 21 : o.X), x1 = Math.min(W, tree ? o.X + 43 : o.X + o.w), y0 = Math.max(0, tree ? o.Y + 34 : o.Y), y1 = Math.min(H, tree ? o.Y + 60 : o.Y + o.h);
      for (let y = y0; y < y1; y++) m.fill(1, y * W + x0, y * W + Math.max(x0, x1));
    }
  }
  // Was vor (x, y) steht, noch einmal darüber malen: aus der fertigen Szene ausgeschnitten, damit Licht und Farben stimmen.
  // (x0, y0, x1, y1) = Fläche der Figur, test = steht dieses Ding davor?
  drawFront(ctx, x0, y0, x1, y1, test) {
    for (const o of this.items || []) {
      if (o.X >= x1 || o.X + o.w <= x0 || o.Y >= y1 || o.Y + o.h <= y0 || !test(o)) continue;
      const id = `${o.X},${o.Y}`;
      let c = this.occ.get(id);
      if (!c || c.img !== o.img) {
        const [cut, g] = cv(o.w, o.h);
        g.drawImage(o.img, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.drawImage(this.scene, -o.X, -o.Y);
        this.occ.set(id, c = { cut, img: o.img, X: o.X, Y: o.Y, w: o.w, h: o.h });
      }
      ctx.drawImage(c.cut, o.X, o.Y);
    }
  }
  // Fußpunkt auf dem Bildschirm zu Feldkoordinaten (auch Zwischenwerte)
  foot(x, y) { return [this.ex + this.gx(x) + 12, this.ey + this.gy(y) + 16]; }

  // Schatten aller Objekte in einer Schicht, damit sie sich nicht gegenseitig verdunkeln
  // (r = nur dieser Ausschnitt { x, y, w, h })
  drawShades(g, items, r = { x: 0, y: 0, w: this.W, h: this.H }) {
    const [c, s] = this.shadeCv && this.shadeCv[0].width === this.W && this.shadeCv[0].height === this.H ? this.shadeCv : (this.shadeCv = cv(this.W, this.H));
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(r.x, r.y, r.w, r.h);
    s.translate(this.ex, this.ey);
    for (const o of items) o.shade?.(s);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = LOOK.shade.a;
    g.drawImage(c, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
    g.restore();
  }

  // Stellen im Wasser, an denen es glitzert (nicht unter Brücken, Booten und Bäumen)
  findGlints(list) {
    const { W, H, ex, ey } = this, kind = this.base.kind;
    this.glints = [];
    if (this.season === 3) return;
    const things = list.map(o => [o.x ?? o.draw.x, o.y]).filter(o => o[0] !== undefined);
    for (let gy = 6; gy < H - 4; gy += 15) for (let gx = 8; gx < W - 8; gx += 21) {
      const h = hash(gx, gy + 31), x = gx + (h % 13) - 6, y = gy + ((h >>> 5) % 9) - 4;
      if ((h >>> 9) % 3 === 0) continue;
      const wet = (a, b) => a >= 0 && b >= 0 && a < W && b < H && kind[b * W + a] === 2;
      if (![[-3, 0], [5, 0], [0, -6], [0, 6]].every(([a, b]) => wet(x + a, y + b))) continue;
      if (things.some(([tx, ty]) => Math.abs(tx + ex - x) < 18 && y - ty - ey < 5 && y - ty - ey > -42)) continue;
      this.glints.push([x, y, (h >>> 12) % 100 / 16, 2 + (h >>> 17) % 3]);
    }
  }

  // Wachsendes Tal: hinter dem dritten Ring Berge und dichter Wald
  outerTal(add, { X0, X1, Y0, Y1 }) {
    const L = OX + TAL_MIN * C - 4, R = OX + TAL_MAX * C + 4, T = OY + TAL_MIN * C - 4, B = OY + TAL_MAX * C + 10;
    const G = LOOK.gap, sx = Math.floor(X0 / G) * G, sy = Math.floor(Y0 / G) * G;
    for (let gy = sy; gy < Y1; gy += G) for (let gx = sx; gx < X1; gx += G) {
      const h = hash(gx, gy + 555);
      const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
      if (x > L && x < R && y > T && y < B) continue;
      const far = Math.max(L - x, x - R, T - y, y - B);
      const n = vnoise(x, y, 40);
      if (y < T && far > 30 && n > 0.45) { if ((Math.round(gx / G) + Math.round(gy / G)) % 2 === 0) add(x, y, 'peak', (h >>> 9) % 3); } else add(x, y, n < 0.5 ? 'pine' : 'tree', (h >>> 12) % 3);
    }
  }

  // Freie Fläche (Experimentell): Berge oben links, Wald, Fluss mit Brücke, Meer rechts
  outerFree(list, add, { X0, X1, Y0, Y1 }) {
    const { rx, ry, shoreX, rr } = this.G, len = this.G.N * this.G.P;
    const isMountain = (x, y) => (y < 150 && x < rx(y) - 8) || (y < 38 && x < OX + 44);
    const inClearing = (x, y, m) => x >= OX - m && x < OX + len + m && y >= OY - m && y < OY + len + m;
    // Berge oben links (nur zwei bis drei klare Reihen am Rand, davor Wald)
    const mtn = (x, y) => isMountain(x, y) && (x < rx(y) - 26 ? y < 96 + 14 * Math.sin(x / 23) : y < 38);
    for (let y = 14 - Math.ceil((14 - Y0) / 17) * 17; y < 112; y += 17) {
      const row = Math.round((y - 14) / 17);
      for (let x = Math.floor(X0 / 27) * 27 + (row & 1) * 13; x < OX + 40; x += 27) if (mtn(x, y) && Math.abs(x - rx(y)) > rr + 15) add(x, y, 'peak', hash(x, y) % 3);
    }
    // Wald, Wiese, Deko
    const G = LOOK.gap, sx = Math.floor(X0 / G) * G, sy = Math.floor(Y0 / G) * G;
    for (let gy = sy; gy < Y1; gy += G) for (let gx = sx; gx < X1; gx += G) {
      const h = hash(gx, gy + 999);
      const x = gx + (h % 7) - 3, y = gy + ((h >>> 3) % 7) - 3;
      if (inClearing(x, y + 8, 4)) continue;
      if (x > shoreX(y) - 9 || Math.abs(x - rx(y)) < rr + (this.hof ? 9 : 5.5)) continue;
      if (x < OX + 4 && x > rx(ry) - 30 && Math.abs(y - ry) < 11) continue;
      if (x <= rx(ry) - 30 && Math.abs(y - (ry + 3)) < 11) continue;
      if (mtn(x, y - 6)) continue;
      const r = (h >>> 7) % 100;
      const n = vnoise(x, y, 46);
      let type = null;
      if (y > OY + len + 4) {
        if (r < 34) type = n < 0.4 ? 'pine' : 'tree'; else if (r < 42) type = 'bush'; else if (r < 45) type = 'hay';
      } else if (x < OX) {
        if (r < 88) type = n < 0.52 ? 'pine' : 'tree';
      } else if (y < OY) {
        if (r < 80) type = n < 0.4 ? 'pine' : 'tree';
      } else if (r < 22) type = r < 9 ? 'bush' : r < 18 ? 'tree' : 'rock';
      if (!type) continue;
      add(x, y, type, (h >>> 12) % 3);
    }
    // Brücke und ein Wanderer auf dem Pfad
    const bx = Math.round(rx(ry));
    if (this.hof) { const b = bruecke('h', 18); list.push({ x: bx, y: ry + 6, bridge: true, occ: { img: b.img, X: bx - b.ax, Y: ry - b.ay, fy: ry + 6 }, draw: g => g.drawImage(b.img, bx - b.ax, ry - b.ay) }); return; }
    list.push({ x: bx, y: ry + 6, draw: g => g.drawImage(cached('bridge', () => sprite(30, 20, o => S.bridge(o, 15, 10))), bx - 15, ry - 10) });
    list.push({ y: ry + 2, draw: g => g.drawImage(villager(4), OX - 26, ry - 10) });
  }

  // ---------- Szene zusammensetzen ----------
  rebuild() {
    if (!this.scene) return;
    // Nichts geändert? Dann bleibt das fertige Bild stehen.
    const sk = JSON.stringify(this.grid) + '|' + [...this.targetSet].join(';') + '|' + this.hide + '|' + (this.tal?.key || '') + '|' + !!this.day + (this.hof ? '|' + this.landSig + JSON.stringify([this.docks, this.trails, this.stege, this.bach, this.planks, this.antrieb]) : '');
    if (sk === this.sceneKey) return;
    this.sceneKey = sk;
    if (this.hof) this.water = course(this);
    this.dirty = true;
    const r = this.changedArea();
    if (!r) return;
    this.drawGround();
    const g = this.sctx, cut = (img, x = 0, y = 0) => g.drawImage(img, r.x, r.y, r.w, r.h, r.x + x, r.y + y, r.w, r.h);
    g.save();
    g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.clearRect(r.x, r.y, r.w, r.h);
    cut(this.ground);
    cut(this.backLayer);
    g.save();
    g.translate(this.ex, this.ey);

    const list = this.hof ? this.outerMid.filter(o => o.bridge || !this.nearCanal(o.x, o.y)) : this.outerMid.slice();
    const add = (x, y, type, v) => list.push(treeItem(x, y, type, v));
    const grid = this.grid;
    if (this.hof) { this.hofDeco(add); this.woodItems(list, r); }

    // Deko in leeren Feldern der Lichtung (nicht auf leuchtenden Bauplätzen).
    // Klassisch ist die Lichtung nur das Band der Zeilen 3 bis 9, der Rest gehört zur Landschaft.
    const [r0, r1] = this.T ? [3, 9] : this.big ? [TAL_MIN, TAL_MAX - 1] : [0, N - 1];
    const [c0, c1] = this.big ? [TAL_MIN, TAL_MAX - 1] : [this.T ? CLASSIC_X0 : 0, N - 1];
    if (!this.hof) for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const k = key(cx, cy);
      if (grid[k] || this.targetSet.has(k)) continue;
      if (this.big && !this.inArea(cx, cy)) continue;
      const h = hash(cx * 7 + 3, cy * 13 + 5);
      const border = this.big ? [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !this.inArea(cx + a, cy + b))
        : cx === c0 || cy === r0 || cx === N - 1 || cy === r1;
      const x = OX + cx * C + 6 + (h % 12), y = OY + cy * C + 10 + ((h >>> 4) % 12);
      if (border && h % 3 === 0) add(x, y, h % 2 ? 'tree' : 'pine', (h >>> 6) % 2);
      else if (h % 7 === 0) add(x, y, 'bush', (h >>> 6) % 2);
      else if (h % 17 === 0) add(x, y, 'rock', 0);
      else if (h % 23 === 0) add(x, y, 'hay', 0);
    }

    // Felder des Fürstentums
    for (const [k, c] of Object.entries(grid)) {
      if (c.type === 'road' || c.type === 'water' || k === this.hide) continue;
      const [cx, cy] = k.split(',').map(Number);
      const x0 = this.gx(cx), y0 = this.gy(cy), img = this.artFor(c);
      list.push({
        k, occ: { img, X: x0 - S.CELL_OX, Y: y0 - S.CELL_OY, fy: y0 + 12 },
        // Gebäude werfen einen Schatten (bei Landschaften steckt er schon im Bild, siehe build() in lands.js)
        shade: c.type === 'land' ? null : shadeFor(`c${this.artKey(c)}`, img, S.CELL_OY + C - 1, x0 - S.CELL_OX, y0 - S.CELL_OY),
        y: y0 + C, draw: ctx => {
          ctx.drawImage(img, x0 - S.CELL_OX, y0 - S.CELL_OY);
          if (c.type === 'land' || (c.type === 'building' && c.stock >= 0)) this.drawPips(ctx, x0, y0, c.stock);
        },
      });
    }
    // Leute auf den Wegen
    for (const [k, c] of Object.entries(grid)) {
      if (c.type !== 'road' || k === this.hide) continue;
      const [cx, cy] = k.split(',').map(Number);
      const h = hash(cx * 31, cy * 17);
      if (h % 3 === 0 || this.day) continue; // im Fürstenhof laufen echte Einwohner herum
      const x = this.gx(cx) + 5 + (h % 12), y = this.gy(cy) + 16 + ((h >>> 5) % 3);
      list.push({ y, draw: ctx => ctx.drawImage(villager((h >>> 8) % 4), x - 6, y - 12) });
    }

    if (this.big && this.tal) this.addWild(list, add);
    if (this.hof) waterItems(this, list);

    list.sort((a, b) => a.y - b.y);
    // Beim Teilbild alles weglassen, was sicher darüber oder darunter liegt
    const top = r.y - this.ey - 4, low = r.y + r.h - this.ey + 70;
    const near = r.h < this.H || r.w < this.W ? list.filter(o => o.y > top && o.y < low && (o.x === undefined || (o.x > r.x - this.ex - 60 && o.x < r.x + r.w - this.ex + 60))) : list;
    this.drawShades(g, near, r);
    for (const d of near) d.draw(g);
    if (this.big && this.tal) this.drawFog(g);
    g.restore();
    cut(this.frontLayer);
    this.drawLight(g);
    g.restore();
    if (this.hof) this.setOccluders(list, r);
  }

  // Welcher Ausschnitt der Szene muss neu gemalt werden? Alles beim ersten Mal, sonst nur rund um die Felder,
  // die sich geändert haben (null = nichts zu tun)
  changedArea() {
    const all = { x: 0, y: 0, w: this.W, h: this.H }, tag = `${this.tal?.key || ''}|${!!this.day}`;
    const now = new Map(Object.entries(this.grid).map(([k, c]) => [k, JSON.stringify(c)]));
    if (this.hide) now.set(this.hide, '-');
    if (this.hof) {
      const more = (k, v) => now.set(k, (now.get(k) || '') + v);
      for (const [k, v] of this.groundSigs()) more(k, v);
      for (const [k, v] of Object.entries(this.docks)) more(k, 'd' + v);
      for (const [k, v] of Object.entries(this.stege)) more(k, 's' + v);
      for (const [x, y, d, road] of this.planks) more(key(Math.floor(x), Math.floor(y)), 'p' + x + y + d + road);
      for (const [k, v] of Object.entries(this.antrieb)) more(k, 'a' + v);
      for (const [k, n] of this.land.wood) more(k, 'w' + n);
    }
    for (const k of this.targetSet) now.set(k, (now.get(k) || '') + '*');
    const old = this.sceneSet;
    this.sceneSet = now; now.tag = tag;
    if (!old || old.tag !== tag || this.big) return all;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const k of new Set([...old.keys(), ...now.keys()])) {
      if (old.get(k) === now.get(k)) continue;
      const p = this.hof ? this.reach(k, 0) : { ...this.cellPos(...k.split(',').map(Number)), w: C, h: C };
      if (p) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.h); }
    }
    if (x1 < x0) return null;
    // Platz für hohe Dächer (oben), Schatten und Bäume (seitlich), Wege in die Nachbarfelder
    x0 = Math.max(0, x0 - 52); y0 = Math.max(0, y0 - 64); x1 = Math.min(this.W, x1 + 52); y1 = Math.min(this.H, y1 + 40);
    return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }

  // Lichtstimmung über der ganzen Landschaft (Look „Abendgold“: tiefe Sonne von rechts oben)
  drawLight(g) {
    const L = LOOK.light;
    if (!L) return;
    g.save();
    for (const [mode, from, mid, to] of L) {
      const lg = g.createLinearGradient(this.W, 0, this.W * 0.12, this.H);
      lg.addColorStop(0, from); lg.addColorStop(0.45, mid); lg.addColorStop(1, to);
      g.globalCompositeOperation = mode;
      g.fillStyle = lg;
      g.fillRect(0, 0, this.W, this.H);
    }
    g.restore();
  }

  // Wachsendes Tal: dichter Wald auf allen ungerodeten Gebieten, Räuberlager
  addWild(list, add) {
    for (const b of this.tal.blocks) {
      if (b.state === 'clear') continue;
      const x0 = OX + b.bx * BLOCK * C, y0 = OY + b.by * BLOCK * C, S4 = BLOCK * C;
      if (b.state === 'camp') {
        const art = cached('camp', () => XA.robberCamp(S4 - 8, S4 - 14));
        list.push({ y: y0 + S4 - 8, draw: g => g.drawImage(art, x0 + 4, y0 + 8) });
        for (const [dx, dy] of [[4, 10], [S4 - 6, 12], [6, S4 - 2], [S4 - 8, S4]]) add(x0 + dx, y0 + dy, 'pine', 1);
        continue;
      }
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
        const h = hash(b.bx * 97 + i * 7, b.by * 89 + j * 11);
        const x = x0 + 6 + i * 10 + (h % 5) - 2, y = y0 + 12 + j * 10 + ((h >>> 4) % 5) - 2;
        const t = (h >>> 9) % 10;
        add(x, y, t < 4 ? 'pine' : t < 9 ? 'tree' : 'bush', (h >>> 13) % 3);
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
  artKey(c) { return c.lvl ? `lvl${c.id}_${c.lvl}${c.add || ''}_${S.artVersion(S.artKind(c.id))}` : `cell${kindOf(c)}_${S.artVersion(kindOf(c))}`; }
  artFor(c) {
    // Fürstenhof: Gebäude wachsen mit ihrer Stufe (lvl)
    if (c.lvl) return seasonal(this.artKey(c), () => levelSprite(c.id, c.lvl, c.add));
    if (c.type !== 'land') { const k = kindOf(c), v = S.artVersion(k); return seasonal(this.artKey(c), () => cellArt(k, v)); }
    if (c.alt) return seasonal(`land${c.res}_${c.alt}`, () => altLand(c.res, c.alt));
    return this.landArt ? this.landArt(c.res) : seasonal(`land${c.res}`, () => landSprite(1, c.res));
  }

  // Goldene Punkte: so viele Rohstoffe liegen auf der Landschaft (0 bis 3)
  drawPips(ctx, x0, y0, stock) {
    const x = x0 + C - 15, y = y0 + C - 6, [G0, G1, , G3] = LOOK.ui.gold;
    px(ctx, LOOK.ui.pip, x + 1, y, 12, 6); px(ctx, LOOK.ui.pip, x, y + 1, 14, 4);
    for (let i = 0; i < 3; i++) {
      const X0 = x + 2 + i * 4;
      if (i >= stock) { px(ctx, LOOK.ui.pipOff, X0, y + 2, 2, 2); continue; }
      px(ctx, G1, X0, y + 1, 2, 4); px(ctx, G1, X0 - 1, y + 2, 4, 2);
      px(ctx, G0, X0, y + 1, 1, 2); px(ctx, G3, X0 + 1, y + 4, 1, 1);
    }
  }

  // ---------- Effekte ----------
  // Neu Gebautes fällt ein kleines Stück herab, landet mit Staub und federt nach (siehe drawPop).
  // Vorher setGrid(..., { hide: k }) aufrufen, damit das Feld nicht doppelt erscheint.
  // wait: so lange (ms) steht dort erst die blasse Vorschau (z. B. bis Karte oder Rohstoffe angekommen sind)
  popCell(k, c, { wait = 0, cheer = false } = {}) {
    this.pop = { k, sig: this.popSig(c), road: c.type === 'road', art: c.type === 'road' ? null : this.artFor(c), t0: performance.now() + wait, cheer, land: c.type === 'land' };
    this.ghost = null;
  }
  popSig(c) { return c ? `${c.type}${c.id || c.res || ''}${c.lvl || ''}${c.add || ''}${c.alt || ''}` : ''; }
  dust(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = 0.75 + (i % 3) * 0.22;
      this.parts.push({ x, y, vx: Math.cos(a) * v * 1.3, vy: Math.sin(a) * v * 0.6 - 0.25, life: 26 + (i % 4) * 5, drag: 0.93, col });
    }
  }
  sparkle(cx, cy) {
    const { x, y } = this.cellPos(cx, cy);
    for (let i = 0; i < 8; i++) {
      this.parts.push({ x: x + C - 9 + (i % 4) - 2, y: y + C - 4, vx: (i - 3.5) * 0.15, vy: -0.6 - (i % 3) * 0.25, life: 34, col: i % 2 ? '#ffd84a' : '#fff6c0' });
    }
  }
  // Goldene Funken im Kreis (Städte, Burgen, alles mit Siegpunkten)
  burst(cx, cy, n = 16) {
    const { x, y } = this.cellPos(cx, cy);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2, v = i % 2 ? 1.5 : 1;
      this.parts.push({ x: x + C / 2, y: y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 0.7, g: 0.045, drag: 0.97, life: 34 + (i % 4) * 5, col: ['#fff6c0', '#ffd84a', '#ffffff', '#f0a030'][i % 4] });
    }
  }
  // Finger liegt auf einem Feld: Es leuchtet sofort auf (up = losgelassen, dann läuft ein Ring nach außen)
  touch(cell) { this.tap = cell ? { cell, t0: performance.now(), up: 0 } : null; this.dirty = true; }
  release(ring = true) { if (!this.tap) return; if (ring) this.tap.up = performance.now(); else this.tap = null; this.dirty = true; }
  // Hier geht es nicht: Feld wackelt kurz rot
  deny(cell) { this.bad = { cell, t0: performance.now() }; this.dirty = true; }
  // Blasse Vorschau auf einem Bauplatz (c: Feld wie im Spielstand, null = keine)
  setGhost(cell, c) {
    const k = cell ? key(...cell) + (c?.type || '') + (c?.id || c?.res || '') : null;
    if (k === (this.ghost?.k ?? null)) return false;
    this.ghost = cell ? { k, cell, road: c?.type === 'road', art: c && c.type !== 'road' ? this.artFor(c) : null } : null;
    this.dirty = true;
    return true;
  }
  // Bewegt sich gerade etwas, das flüssig aussehen muss? Sonst reichen halb so viele Bilder (spart Akku).
  live(t) { return this.dirty || !!this.pop || !!this.tap || !!this.bad || this.parts.length > 0 || (this.targets.length > 0 && t - this.targetsAt < 420) || !!this.plan; }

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
  //       folk: [{ x, y (Feld, auch Zwischenwerte), dx, dy (Pixel), look, left, res, mode, kind (Beruf), master, ritter, wagen }], piles: [{ k, res, n }], warn: ['x,y'], puffs: ['x,y'] (Rauch über Werkstätten),
  //       wheels: [{ k, eis }] (Wasserräder) }
  // oder null (übriges Spiel, immer heller Tag)
  setDay(d) { const was = !!this.day; this.day = d; if (was !== !!d) this.rebuild(); }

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
    // Auf Schnee sieht oranges Abendlicht nach Wüste aus: im Winter ist es kühler und rosa
    if (season === 3 && v[0] > v[2]) { v[2] += (v[0] - v[2]) * 0.7; v[4] = Math.max(v[4], 175); v[5] = Math.max(v[5], 190); }
    return { rgb: v.slice(0, 3).map(Math.round), over: v.slice(3, 6).map(Math.round), overA: v[6], glow: v[7], fog: v[8] };
  }

  // Hier wird drinnen gearbeitet: kleine Rauchwolken steigen auf (nur im aufgeräumten Tal, dort steht niemand vor der Tür)
  drawPuffs(ctx, sec) {
    if (calm()) return;
    for (const k of this.day.puffs || []) {
      const [cx, cy] = k.split(',').map(Number), { x, y } = this.cellPos(cx, cy);
      for (let i = 0; i < 2; i++) {
        const t = (sec * 0.45 + i / 2 + (hash(cx, cy) % 97) / 97) % 1, w = t < 0.35 ? 2 : t < 0.7 ? 3 : 4;
        const X = Math.round(x + C - 6 + Math.sin(t * 5 + i) * 1.5), Y = Math.round(y + 1 - t * 12);
        ctx.fillStyle = `rgba(255,250,240,${0.7 * (1 - t)})`; ctx.fillRect(X, Y, w, w);
        ctx.fillStyle = `rgba(150,140,150,${0.5 * (1 - t)})`; ctx.fillRect(X, Y + w - 1, w, 1);
      }
    }
  }
  // Körbe vor den Feldern und die Einwohner bei der Arbeit und unterwegs
  drawFolk(ctx, sec) {
    const d = this.day;
    this.drawPuffs(ctx, sec);
    for (const p of d.piles || []) {
      const { x, y } = this.cellPos(...p.k.split(',').map(Number));
      ctx.drawImage(WK.pile(p.res, p.n), x - 2, y + C - 11);
    }
    if (d.wheels?.length) drawWheels(ctx, this, d.wheels, sec);
    // Erst die Flöße (sie fahren unter den Brücken durch), dann die Leute, jeweils von hinten nach vorn
    const rafts = (d.rafts || []).map(r => ({ ...r, ...raftAt(this, r) })).filter(r => r.x !== undefined).sort((a, b) => a.y - b.y);
    for (const r of rafts) {
      const X = r.x + this.ex, Y = r.y + this.ey - (!calm() && Math.sin(sec * 2.6 + X) > 0.75 ? 1 : 0), f = r.klein ? kahn(r.g, r.laengs, r.n) : floss(r.g, r.laengs, r.n);
      if (r.klein) {
        if (r.go) ctx.drawImage(kahnwelle(r.laengs, r.dir), X - 20, r.y + this.ey - 20);
        ctx.drawImage(f.img, X - f.ax, Y - f.ay);
        this.drawFront(ctx, X - 14, Y - 20, X + 14, Y + 10, o => o.bridge || o.fy > Y + 3);
        continue;
      }
      if (r.go) ctx.drawImage(welle(r.laengs, r.dir), X - 28, r.y + this.ey - 30);
      ctx.drawImage(f.img, X - f.ax, Y - f.ay);
      this.drawFront(ctx, X - 24, Y - 28, X + 24, Y + 9, o => o.bridge || o.fy > Y + 1);
    }
    const folk = (d.folk || []).map(f => { const [x, y] = this.foot(f.x, f.y); return { f, X: Math.round(x + (f.dx || 0)), Y: Math.round(y + (f.dy || 0)) }; }).sort((a, b) => a.Y - b.Y || a.X - b.X);
    const lamps = this.lamps = [], L0 = World.light(d.hour, d.season).glow;
    for (const { f, X, Y } of folk) {
      const step = Math.floor(sec * (f.mode === 'work' ? 2.2 : 5) + f.look * 0.37) % 2;
      shadow(ctx, X, Y - 1, 3);
      if (f.wagen && f.mode === 'walk') ctx.drawImage(FG.wagon(f.look, step, f.left, f.res), X - FG.CART[0], Y - FG.CART[1]);
      else ctx.drawImage(FG.walker(f.look, step, f.left, f.res, f.mode, f.ritter, f.kind, f.master), X - FG.FOOT[0], Y - FG.FOOT[1]);
      // Laterne in der Hand: Der Schein kommt später, wenn es dunkel ist (drawNight)
      if (f.licht) { const lx = X + (f.left ? -7 : 5) * (f.wagen && f.mode === 'walk' ? 2 : 1), on = (L0 > 0.05 ? 1 : 0); ctx.drawImage(FG.lantern(on), lx - 1, Y - 11); if (on) lamps.push([lx + 2, Y - 7]); }
      this.drawFront(ctx, X - 7, Y - 17, X + 7, Y, o => !o.bridge && o.fy > Y && (!f.k || o.k !== f.k));
    }
  }
  // Wege der Leute am angetippten Feld: wandernde Punkte auf dem Weg, den sie laufen (Gold = Träger, Weiß = Arbeiter)
  drawRoutes(ctx, sec) {
    for (const r of this.day.routes || []) {
      const pts = r.path.map(([x, y]) => { const p = this.foot(x, y); return [p[0], p[1] - 2]; });
      let off = (sec * 10) % 6;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay);
        for (let d = off; d < len; d += 6) {
          const x = Math.round(ax + (bx - ax) * d / len), y = Math.round(ay + (by - ay) * d / len);
          ctx.fillStyle = tone('#20180f'); ctx.fillRect(x - 1, y - 1, 4, 4);
          ctx.fillStyle = tone(r.carry ? '#ffd84a' : '#fff4d6'); ctx.fillRect(x, y, 2, 2);
        }
        off = (off - len % 6 + 6) % 6;
      }
      const [ex, ey] = pts[pts.length - 1];
      ctx.fillStyle = tone('#20180f'); ctx.fillRect(Math.round(ex) - 3, Math.round(ey) - 3, 7, 7);
      ctx.fillStyle = tone(r.carry ? '#ffd84a' : '#fff4d6'); ctx.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 5, 5);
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
    // Laternen der Träger
    if (L.glow > 0.05) for (const [x, y] of this.lamps || []) { this.halo(ctx, x, y, L.glow); px(ctx, '#ffe27a', x - 1, y - 1, 3, 3); px(ctx, '#fffbe0', x, y - 1, 1, 2); }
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
        ctx.fillStyle = tone(edge ? '#20180f' : on ? (a < p - 0.12 ? '#ffd84a' : '#fff2a0') : rest ? '#9ab0c8' : '#3a2a1a');
        ctx.fillRect(ox + dx, oy + dy, 1, 1);
      }
    }
    if (d.fest) this.drawFest(ctx, sec, d.fest);
    this.drawRoutes(ctx, sec); this.drawHomes(ctx); this.drawWarn(ctx, sec);
  }
  // Fest am Abend: Lichterketten zwischen vier Masten rund um eine Siedlung, bei drei Sternen auch ein Feuerwerk.
  // fest = { k: Feld, stars }
  drawFest(ctx, sec, fest) {
    const [cx, cy] = fest.k.split(',').map(Number), { x, y } = this.cellPos(cx, cy), L = x - 30, R = x + C + 30, T = y - 14, B = y + C + 26, still = calm();
    const COL = ['#ffe27a', '#ff9a7a', '#9ae0ff', '#c8ff9a'];
    const line = (x0, y0, x1, y1, sag) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) {
        const k = i / n, X = Math.round(x0 + (x1 - x0) * k), Y = Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag);
        ctx.fillStyle = 'rgba(40,24,20,0.7)'; ctx.fillRect(X, Y, 1, 1);
        if (i % 8 !== 4) continue;
        const j = Math.floor(i / 8), on = still || Math.sin(sec * 2.2 + j * 1.9 + x0) > -0.6;
        if (on) this.halo(ctx, X, Y + 2, 0.55);
        ctx.fillStyle = on ? COL[j % 4] : '#a08060'; ctx.fillRect(X, Y + 1, 2, 2);
      }
    };
    line(L, T, R, T, 7); line(L, T, L, B - 16, 0); line(R, T, R, B - 16, 0); line(L, B - 16, R, B - 16, 7);
    for (const [px0, py0] of [[L, T], [R, T], [L, B - 16], [R, B - 16]]) { px(ctx, '#20180f', px0 - 1, py0 - 2, 3, 19); px(ctx, '#9a6838', px0, py0 - 1, 1, 17); this.halo(ctx, px0, py0 - 2, 0.9); px(ctx, '#ffe27a', px0 - 1, py0 - 3, 3, 2); }
    // Feuerwerk über den Dächern
    if (fest.stars < 3 || still || sec - (this.boomAt || 0) < 1.3) return;
    this.boomAt = sec;
    const h = hash(Math.floor(sec * 10), 71), bx = x + 12 + (h % 150) - 75, by = y - 26 - (h >>> 9) % 44, [a, b] = [['#ffe27a', '#ffffff'], ['#ff8a7a', '#ffd0a0'], ['#8ad8ff', '#ffffff'], ['#b8ff8a', '#ffffa0'], ['#f0a0ff', '#ffe0ff']][(h >>> 15) % 5];
    for (let i = 0; i < 22; i++) { const w = (i / 22) * Math.PI * 2, v = i % 2 ? 1.5 : 0.9; this.parts.push({ x: bx, y: by, vx: Math.cos(w) * v, vy: Math.sin(w) * v, g: 0.018, drag: 0.965, life: 42 + (i % 5) * 5, col: i % 3 ? a : b }); }
  }
  // Weiches, gestuftes Licht um einen Punkt (Pixel-Stil)
  halo(ctx, x, y, a) {
    ctx.fillStyle = `rgba(255,190,80,${0.10 * a})`;
    ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillRect(x - 3, y - 5, 6, 10);
    ctx.fillStyle = `rgba(255,210,110,${0.16 * a})`;
    ctx.fillRect(x - 3, y - 2, 6, 4); ctx.fillRect(x - 2, y - 3, 4, 6);
  }

  // Goldene Ecken um ein Feld (size = Kantenlänge, g = Abstand nach außen)
  corners(ctx, x, y, size, g, col) {
    x -= g; y -= g;
    const n = size + g * 2;
    for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const bx = ax ? x + n - 7 : x, by = ay ? y + n - 7 : y;
      ctx.fillStyle = tone('#20180f');
      ctx.fillRect(bx - 1, ay ? by + 4 : by - 1, 9, 4); ctx.fillRect(ax ? bx + 4 : bx - 1, by - 1, 4, 9);
      ctx.fillStyle = col;
      ctx.fillRect(bx, ay ? by + 5 : by, 7, 2); ctx.fillRect(ax ? bx + 5 : bx, by, 2, 7);
    }
  }
  // Bild eines Felds, gestaucht oder gestreckt um die Mitte der Unterkante, dy = Höhe über dem Boden
  drawArt(ctx, art, x, y, sx, sy, dy = 0, a = 1) {
    const ax = S.CELL_OX + C / 2, ay = S.CELL_OY + C;
    if (a < 1) ctx.globalAlpha = a;
    ctx.drawImage(art, Math.round(x + C / 2 - ax * sx), Math.round(y + C - ay * sy + dy), Math.round(S.CELL_W * sx), Math.round(S.CELL_H * sy));
    if (a < 1) ctx.globalAlpha = 1;
  }
  // Vorschau einer Straße: ein runder Fleck Weg
  drawRoadGhost(ctx, x, y, a) {
    ctx.globalAlpha = a;
    ctx.fillStyle = PAL.sand[1]; ctx.fillRect(x + 7, y + 8, 10, 12); ctx.fillRect(x + 6, y + 9, 12, 10);
    ctx.fillStyle = PAL.sand[0]; ctx.fillRect(x + 8, y + 9, 8, 9); ctx.fillRect(x + 7, y + 10, 10, 7);
    ctx.globalAlpha = 1;
  }
  // Neu Gebautes: blasse Vorschau, kurzer Fall, Landung mit Staub, Nachfedern
  drawPop(ctx, t) {
    const p = this.pop, d = t - p.t0, FALL = 120, SPRING = 380;
    const [cx, cy] = p.k.split(',').map(Number), { x, y } = this.cellPos(cx, cy);
    if (p.road) {
      // Der Weg gehört zum Boden: Beim Aufkommen der Steine staubt es, dann ist er da
      if (d < 0) { this.drawRoadGhost(ctx, x, y, 0.6); return; }
      this.dust(x + 12, y + 14, '#f4e0b0', 14);
      this.touch([cx, cy]); this.release();
      this.pop = null; this.hide = null; this.rebuild();
      return;
    }
    if (d < 0) { this.drawArt(ctx, p.art, x, y, 1, 1, 0, 0.45); return; }
    if (d < FALL) {
      const k = d / FALL, h = p.land ? 8 : 15;
      ctx.fillStyle = `rgba(20,30,10,${0.1 + 0.2 * k})`;
      const w = Math.round(8 + 10 * k); ctx.fillRect(x + 12 - (w >> 1), y + C - 4, w, 3);
      this.drawArt(ctx, p.art, x, y, 0.94, 1.08, -h * (1 - k * k), Math.min(1, 0.45 + k));
      return;
    }
    if (!p.landed) {
      p.landed = true;
      this.dust(x + 12, y + 19, '#e8d9b0', 14);
      if (p.cheer) this.burst(cx, cy);
    }
    // Gedämpfte Feder: erst gestaucht, dann ein kleines Stück gestreckt, dann ruhig
    const k = Math.min(1, (d - FALL) / SPRING), q = Math.exp(-4.2 * k) * Math.cos(k * 11) * (1 - k);
    this.drawArt(ctx, p.art, x, y, 1 + 0.17 * q, 1 - 0.22 * q);
    if (k >= 1) { this.pop = null; this.hide = null; this.rebuild(); }
  }

  // Ein Bild zeichnen
  frame(t) {
    const ctx = this.ctx;
    if (!this.scene) return;
    // Vergangene Zeit in sechzigstel Sekunden, damit Staub auf jedem Gerät gleich schnell fliegt
    const step = Math.min(3, Math.max(0, (t - this.lastT) / 16.67));
    this.lastT = t; this.dirty = false;
    ctx.drawImage(this.scene, 0, 0);
    // Wasser glitzert: kurze Lichtstriche, die auf- und abtauchen
    for (const [x, y, ph, w] of this.glints || []) {
      const v = Math.sin(t / 900 + ph);
      if (v < 0.35) continue;
      ctx.fillStyle = v > 0.8 ? PAL.water[3] : PAL.water[2];
      ctx.fillRect(x - (v > 0.8 ? 1 : 0), y, w + (v > 0.8 ? 2 : 0), 1);
    }
    if (this.ambient) this.drawAmbient(ctx, t);
    else if (this.season === 0 || this.season === 2 || this.season === 3) this.drawSeasonFx(ctx, t / 1000);
    if (this.hof) drawFlow(ctx, this, t / 1000);
    if (this.day) this.drawDay(ctx, t / 1000);
    if (this.plan) drawPlan(ctx, this, t);

    // Leuchtende Bauplätze: erscheinen als Welle von der Mitte aus und pulsieren dann sanft
    if (this.targets.length) {
      const a = 0.6 + 0.4 * Math.sin(t / 260), gk = this.ghost && key(...this.ghost.cell);
      this.targets.forEach(([cx, cy], i) => {
        const k = Math.max(0, Math.min(1, (t - this.targetsAt - this.targetWait[i]) / 190));
        if (!k) return;
        const { x, y, n } = this.box(cx, cy), on = gk === key(cx, cy), e = 1 - (1 - k) * (1 - k);
        ctx.fillStyle = `rgba(255,244,170,${(on ? 0.62 : 0.3 + 0.22 * a) * e})`;
        ctx.fillRect(x + 1, y + 1, n - 2, n - 2);
        // Goldene Ecken mit dunklem Rand, damit sie auf jeder Wiese auffallen
        this.corners(ctx, x, y, n, on ? 1 : k < 1 ? -Math.round(5 * (1 - e)) : 0, on || a > 0.72 ? '#fff6c4' : '#ffd84a');
      });
    }
    // So sähe es hier aus (Finger oder gezogene Karte über dem Bauplatz)
    if (this.ghost) {
      const { x, y } = this.cellPos(...this.ghost.cell);
      if (this.ghost.art) this.drawArt(ctx, this.ghost.art, x, y, 1, 1, -2 + Math.round(Math.sin(t / 170)), 0.72);
      else if (this.ghost.road) this.drawRoadGhost(ctx, x, y, 0.85);
    }

    // Angetipptes Feld (Info-Fenster): goldener Rahmen, dazugehörige Felder leuchten leicht
    if (this.focus) {
      for (const [cx, cy] of this.focus.rel || []) {
        const { x, y, n } = this.box(cx, cy);
        ctx.fillStyle = 'rgba(255,236,140,0.28)';
        ctx.fillRect(x + 1, y + 1, n - 2, n - 2);
      }
      const { x, y, n } = this.box(...this.focus.cell);
      const a = 0.75 + 0.25 * Math.sin(t / 300);
      ctx.fillStyle = tone('#20180f');
      ctx.fillRect(x - 1, y - 1, n + 2, 1); ctx.fillRect(x - 1, y + n, n + 2, 1); ctx.fillRect(x - 1, y, 1, n); ctx.fillRect(x + n, y, 1, n);
      ctx.fillStyle = `rgba(255,216,74,${a})`;
      ctx.fillRect(x, y, n, 1); ctx.fillRect(x, y + n - 1, n, 1); ctx.fillRect(x, y + 1, 1, n - 2); ctx.fillRect(x + n - 1, y + 1, 1, n - 2);
    }

    if (this.pop) this.drawPop(ctx, t);

    // Finger auf einem Feld: heller Schein, beim Loslassen ein Ring nach außen
    if (this.tap) {
      const { x, y, n: size } = this.box(...this.tap.cell), k = this.tap.up ? (t - this.tap.up) / 240 : 0;
      if (k >= 1) this.tap = null;
      else {
        const f = 1 - Math.max(0, k), g = Math.round(Math.max(0, k) * 6);
        ctx.fillStyle = `rgba(255,255,255,${0.26 * f})`;
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = `rgba(255,250,214,${0.85 * f})`;
        const n = size + g * 2, X = x - g, Y = y - g;
        ctx.fillRect(X + 2, Y, n - 4, 1); ctx.fillRect(X + 2, Y + n - 1, n - 4, 1); ctx.fillRect(X, Y + 2, 1, n - 4); ctx.fillRect(X + n - 1, Y + 2, 1, n - 4);
        ctx.fillRect(X + 1, Y + 1, 1, 1); ctx.fillRect(X + n - 2, Y + 1, 1, 1); ctx.fillRect(X + 1, Y + n - 2, 1, 1); ctx.fillRect(X + n - 2, Y + n - 2, 1, 1);
      }
    }
    if (this.bad) {
      const { x, y, n } = this.box(...this.bad.cell), k = Math.max(0, (t - this.bad.t0) / 320);
      if (k >= 1) this.bad = null;
      else {
        const dx = Math.round(Math.sin(k * 20) * 2.4 * (1 - k));
        ctx.fillStyle = `rgba(214,60,44,${0.42 * (1 - k)})`;
        ctx.fillRect(x + 1 + dx, y + 1, n - 2, n - 2);
        ctx.fillStyle = `rgba(255,214,200,${0.8 * (1 - k)})`;
        ctx.fillRect(x + dx, y, n, 1); ctx.fillRect(x + dx, y + n - 1, n, 1); ctx.fillRect(x + dx, y, 1, n); ctx.fillRect(x + n - 1 + dx, y, 1, n);
      }
    }

    // Staub und Funken
    if (this.parts.length) {
      for (const q of this.parts) {
        const dr = q.drag ? q.drag ** step : 1;
        q.vx *= dr; q.vy = q.vy * dr + (q.g || 0) * step;
        q.x += q.vx * step; q.y += q.vy * step; q.life -= step;
        ctx.fillStyle = tone(q.col);
        ctx.fillRect(Math.round(q.x), Math.round(q.y), q.life > 12 ? 2 : 1, q.life > 12 ? 2 : 1);
      }
      this.parts = this.parts.filter(q => q.life > 0);
    }
  }
}
