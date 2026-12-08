// Stil-Vergleich: zeichnet dasselbe Dorf in 5 Varianten.
// Kachel 64x32 (doppelt so fein wie im Prototyp), Anzeige 2-fach vergrößert.
import './stile.css';

const TW = 64, TH = 32;
const W = 400, H = 236;
const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });

// ---------- Paletten ----------
const VARIANTS = [
  {
    id: 'v1', name: 'Waldtal', tag: 'nah an deinem Referenzbild',
    desc: 'Gedecktes Blaugrün, dunkle Umrisse, weiße Rasterlinien auf bebauten Feldern, dunkler Rand. Ruhig und edel.',
    ground: '#4f9b7b', groundL: '#5fae8c', groundD: '#3f8467', border: '#3f8a6c',
    tree: ['#1d4438', '#2b604d', '#3c7a61'], trunk: '#3a2a22',
    outline: '#13241e', grid: 'rgba(235,250,240,0.75)', vignette: 'rgba(10,25,22,0.55)',
    wall: '#8e9aa0', wallD: '#6c787e', roof: '#3d4954', roofD: '#2c3640', roof2: '#8a3b34', roof2D: '#6a2a25',
    field: '#88a45e', fieldD: '#6e8a48', pasture: '#6bb68e', rock: '#7d8a8a', rockL: '#a3afaf', snow: '#e8f2f0',
    clay: '#a8714f', clayD: '#8a573a', water: '#4fa3c7', waterL: '#8fd3ea', gold: '#f2c94c', dirt: '#8f8a6a', dirtD: '#77735a',
    win: '#9fe8ff', banner: '#3fb2b8', awning: ['#e8f0ee', '#3f8a8c'], pip: '#f2c94c', pipOff: 'rgba(0,0,0,0.35)', sheep: '#e8eee8',
  },
  {
    id: 'v2', name: 'Sonnenwiese', tag: 'hell und gemütlich',
    desc: 'Sattes Grün, warmes Licht, rote Dächer, cremefarbene Karten mit Holzrahmen. Freundlich wie ein Sommertag.',
    ground: '#7cc35a', groundL: '#93d46e', groundD: '#68ad4a', border: '#6db650',
    tree: ['#2c6e37', '#3f8f44', '#62b257'], trunk: '#6b4423',
    outline: '#2a3b1f', grid: 'rgba(255,255,240,0.6)', vignette: 'rgba(255,200,120,0.18)',
    wall: '#f3e6c8', wallD: '#d9c69f', roof: '#c8553d', roofD: '#a33f2c', roof2: '#d9773a', roof2D: '#b25d28',
    field: '#e8c95a', fieldD: '#ccab3e', pasture: '#a2dc76', rock: '#9aa3a8', rockL: '#c3cacd', snow: '#ffffff',
    clay: '#d0915a', clayD: '#b0743f', water: '#5fb6ea', waterL: '#a8e0ff', gold: '#ffd84a', dirt: '#d4b07a', dirtD: '#b8935c',
    win: '#ffe28a', banner: '#3f6fb5', awning: ['#ffffff', '#c8553d'], pip: '#ffd84a', pipOff: 'rgba(60,40,20,0.3)', sheep: '#ffffff',
  },
  {
    id: 'v3', name: 'Herbstlicht', tag: 'warm und golden',
    desc: 'Goldener Herbst mit orangen Bäumen, olivgrüner Wiese und Pergament-Karten. Sehr gemütlich, etwas erdiger.',
    ground: '#9fae5c', groundL: '#b3c06c', groundD: '#8a9a4c', border: '#93a254',
    tree: ['#9a3f1f', '#d06a2c', '#f0a640'], tree2: ['#2f5a36', '#3f7444', '#58904f'], trunk: '#4a2e1a',
    outline: '#33200f', grid: 'rgba(255,240,210,0.6)', vignette: 'rgba(80,30,0,0.3)',
    wall: '#ead6ae', wallD: '#cbb385', roof: '#8a4a2b', roofD: '#6b3620', roof2: '#a8452f', roof2D: '#86321f',
    field: '#e0b34a', fieldD: '#c08f30', pasture: '#b5c26a', rock: '#8e8a80', rockL: '#b4b0a5', snow: '#f6f0e4',
    clay: '#c07a48', clayD: '#9c5d33', water: '#5a9fb5', waterL: '#9ccfdc', gold: '#ffcf4a', dirt: '#b99260', dirtD: '#9a774a',
    win: '#ffc860', banner: '#a8452f', awning: ['#f6e7c4', '#a8452f'], pip: '#ffcf4a', pipOff: 'rgba(50,25,0,0.3)', sheep: '#f6efe0',
  },
  {
    id: 'v4', name: 'Dämmerung', tag: 'stimmungsvoll am Abend',
    desc: 'Blaue Abendstunde, leuchtende Fenster, dunkle Karten mit Goldrand. Wirkt magisch, ist aber dunkler.',
    ground: '#3f6470', groundL: '#4c7380', groundD: '#34565f', border: '#375a66',
    tree: ['#15262f', '#1f3a46', '#2d5160'], trunk: '#20160f',
    outline: '#0b1218', grid: 'rgba(200,220,255,0.5)', vignette: 'rgba(20,10,40,0.6)',
    wall: '#8c8aa8', wallD: '#6c6a88', roof: '#4e3a66', roofD: '#3a2a4e', roof2: '#6a3a52', roof2D: '#4e2a3c',
    field: '#7a8a5a', fieldD: '#5f6e44', pasture: '#4f7a72', rock: '#5f6a7a', rockL: '#7f8a9a', snow: '#c8d4e8',
    clay: '#7a5a5a', clayD: '#5e4444', water: '#3a6a9a', waterL: '#6aa0d0', gold: '#ffd77a', dirt: '#5e6470', dirtD: '#4c525c',
    win: '#ffcf6b', glow: true, banner: '#c9a24a', awning: ['#d8d0e8', '#6a3a52'], pip: '#ffcf6b', pipOff: 'rgba(0,0,0,0.4)', sheep: '#c8ccd8',
  },
  {
    id: 'v5', name: 'Pastell', tag: 'ganz schlicht',
    desc: 'Flache Pastellfarben ohne Umrisse und ohne Rand, weiße runde Karten. Sehr aufgeräumt und modern.',
    ground: '#bfe3b4', groundL: '#cdeac3', groundD: '#b0d8a4', border: '#b5dca9',
    tree: ['#6fae8c', '#7fbf9a', '#98d0ae'], trunk: '#b08a6a',
    outline: null, grid: null, vignette: null,
    wall: '#fff6ea', wallD: '#f0e2cf', roof: '#f2a7a0', roofD: '#e08e86', roof2: '#a7c7f2', roof2D: '#8eb0e0',
    field: '#f6dc8f', fieldD: '#ebcb74', pasture: '#d4efc0', rock: '#c9ccd6', rockL: '#e0e2ea', snow: '#ffffff',
    clay: '#efbf9a', clayD: '#e2a87e', water: '#a8d8f0', waterL: '#d0ecfa', gold: '#ffe28a', dirt: '#ead9bd', dirtD: '#dccaa8',
    win: '#fff3c0', banner: '#a7c7f2', awning: ['#ffffff', '#f2a7a0'], pip: '#f2b84a', pipOff: 'rgba(0,0,0,0.12)', sheep: '#ffffff',
  },
];

// ---------- Zeichen-Grundlagen ----------
function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}
const P = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
const hash = (x, y) => {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
function diamond(ctx, cx, cy, a, color) {
  for (let dy = -a / 2; dy < a / 2; dy++) {
    const w = Math.round(a - Math.abs(dy + 0.5) * 2);
    if (w > 0) P(ctx, color, cx - w, cy + dy, w * 2, 1);
  }
}
function diamondEdge(ctx, cx, cy, a, color) {
  for (let dy = -a / 2; dy < a / 2; dy++) {
    const w = Math.round(a - Math.abs(dy + 0.5) * 2);
    if (w > 0) { P(ctx, color, cx - w, cy + dy); P(ctx, color, cx + w - 1, cy + dy); }
  }
}
const inD = (px, py, cx, cy, a) => Math.abs(px - cx) / a + Math.abs(py - cy) / (a / 2) <= 0.9;

// Dunkler 1-Pixel-Umriss um alles Gezeichnete
function outline(c, color) {
  if (!color) return c;
  const ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data, w = c.width, h = c.height;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
  }
  for (const [x, y] of add) P(ctx, color, x, y);
  return c;
}

// Isometrischer Block: vordere Ecke bei (cx, by), halbe Breite a, Höhe h
function box(ctx, cx, by, a, h, cl, cr, ct) {
  for (let x = cx - a; x < cx; x++) P(ctx, cl, x, by - (cx - x) / 2 - h, 1, h);
  for (let x = cx; x < cx + a; x++) P(ctx, cr, x, by - (x - cx + 1) / 2 - h, 1, h);
  if (ct) diamond(ctx, cx, by - h - a / 2, a, ct);
}
// Walmdach über einem Block
function roof(ctx, cx, by, a, h, r, cl, cr) {
  const apex = by - h - a / 2 - r;
  for (let x = cx - a - 1; x <= cx + a; x++) {
    const d = Math.min(a, Math.abs(x - cx + 0.5));
    const top = apex + (d / a) * r;
    const bottom = by - h - d / 2 + 1;
    if (bottom > top) P(ctx, x < cx ? cl : cr, x, top, 1, bottom - top);
  }
}
function house(ctx, p, cx, by, a, h, alt) {
  box(ctx, cx, by, a, h, p.wall, p.wallD);
  // Fenster und Tür
  P(ctx, p.win, cx - a + 3, by - a / 2 - h + 5, 2, 3);
  if (a > 8) P(ctx, p.win, cx - a + 7, by - a / 2 - h + 7, 2, 3);
  P(ctx, '#4a2e1a', cx + 3, by - 5, 3, 4);
  P(ctx, p.win, cx + a - 4, by - a / 2 - h + 6, 2, 3);
  if (p.glow) { ctx.globalAlpha = 0.25; P(ctx, p.win, cx - a + 1, by - a / 2 - h + 3, 6, 7); ctx.globalAlpha = 1; }
  roof(ctx, cx, by, a, h, Math.round(a * 0.9), alt ? p.roof2 : p.roof, alt ? p.roof2D : p.roofD);
}
function tree(ctx, p, cx, by, h, cols) {
  const t = cols || p.tree;
  P(ctx, p.trunk, cx - 1, by - 3, 3, 4);
  const tiers = 3;
  for (let k = 0; k < tiers; k++) {
    const th = Math.round(h / 2);
    const base = by - 3 - k * Math.round(h / 3.2);
    for (let i = 0; i < th; i++) {
      const w = Math.round((i + 1) * (0.9 - k * 0.12)) + 1;
      const y = base - th + i;
      P(ctx, t[1], cx - w, y, w * 2, 1);
      P(ctx, t[2], cx - w, y, Math.max(1, Math.round(w * 0.6)), 1);
      P(ctx, t[0], cx + Math.round(w * 0.4), y, Math.max(1, w - Math.round(w * 0.4)), 1);
    }
  }
}
function peak(ctx, p, cx, by, h) {
  for (let i = 0; i < h; i++) {
    const w = Math.round(i * 0.75) + 1;
    const y = by - h + i;
    const snow = i < h * 0.28;
    P(ctx, snow ? p.snow : p.rockL, cx - w, y, w, 1);
    P(ctx, snow ? p.rockL : p.rock, cx, y, w, 1);
  }
}
function mound(ctx, cx, cy, r, c, cl) {
  for (let dy = 0; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) * 1.3);
    P(ctx, c, cx - half, cy - dy, half * 2, 1);
    P(ctx, cl, cx - half, cy - dy, Math.max(1, Math.round(half * 0.8)), 1);
  }
}
function sheep(ctx, p, x, y) {
  P(ctx, p.sheep, x, y, 6, 4);
  P(ctx, '#3b3b3b', x + 6, y, 2, 3);
  P(ctx, '#3b3b3b', x + 1, y + 4); P(ctx, '#3b3b3b', x + 4, y + 4);
}

// ---------- Sprites (64x96, Bodenmitte bei 32/80) ----------
const CX = 32, CY = 80;
function sprite(p, kind) {
  const [c, ctx] = cv(64, 96);
  // Boden
  const groundCol = { acker: p.field, weide: p.pasture, gebirge: p.rock, huegel: p.clay, wald: p.groundD }[kind];
  diamond(ctx, CX, CY, 32, p.ground);
  if (groundCol) diamond(ctx, CX, CY, 30, groundCol);
  if (kind === 'road' || kind === 'settlement' || kind === 'city') diamond(ctx, CX, CY, kind === 'road' ? 22 : 18, p.dirt);
  const r = rng(kind.length * 7 + 3);
  if (kind === 'acker') {
    for (let k = -8; k <= 8; k += 2) for (let t = -20; t <= 20; t++) {
      const x = CX + t + k * 2, y = CY + t / 2 - k;
      if (inD(x, y, CX, CY, 30)) P(ctx, p.fieldD, x, y);
    }
  }
  if (kind === 'gold') {
    for (let t = -18; t <= 18; t++) for (let k = -3; k <= 3; k++) {
      const x = CX + t, y = CY - t / 2 + k;
      if (inD(x, y, CX, CY, 32)) P(ctx, Math.abs(k) === 3 ? p.water : (k === -1 ? p.waterL : p.water), x, y);
    }
    for (let i = 0; i < 14; i++) { const x = CX - 14 + r() * 28, y = CY - 6 + r() * 12; if (inD(x, y, CX, CY, 30)) P(ctx, p.gold, x, y); }
  }
  if (kind === 'road') for (let i = 0; i < 10; i++) { const x = CX - 12 + r() * 24, y = CY - 5 + r() * 10; if (inD(x, y, CX, CY, 20)) P(ctx, p.dirtD, x, y, 2, 1); }

  // Gegenstände auf eigener Ebene (bekommen den Umriss)
  const [f, fx] = cv(64, 96);
  switch (kind) {
    case 'wald':
      tree(fx, p, 22, 79, 22, p.tree2); tree(fx, p, 42, 79, 24); tree(fx, p, 32, 74, 20, p.tree2 ? undefined : null); tree(fx, p, 32, 90, 24, p.tree2);
      break;
    case 'weide':
      for (let i = 0; i < 9; i++) P(fx, '#7a5a3a', 8 + i * 3, 75 - i * 1.5, 1, 5);
      P(fx, '#7a5a3a', 8, 76, 27, 1);
      sheep(fx, p, 20, 80); sheep(fx, p, 36, 76); sheep(fx, p, 32, 86);
      break;
    case 'gebirge':
      peak(fx, p, 24, 82, 26); peak(fx, p, 40, 84, 22); peak(fx, p, 32, 92, 14);
      break;
    case 'huegel':
      mound(fx, 22, 80, 7, p.clayD, p.clay); mound(fx, 40, 82, 8, p.clayD, p.clay);
      for (let i = 0; i < 4; i++) P(fx, i % 2 ? p.roof2D : p.roof2, 28 + (i % 2) * 2, 86 + i * 2, 10, 2);
      break;
    case 'acker':
      P(fx, '#7a5a3a', 42, 70, 1, 12); P(fx, '#7a5a3a', 38, 73, 9, 1); P(fx, p.wall, 41, 67, 3, 3);
      break;
    case 'settlement':
      house(fx, p, 23, 82, 9, 9, false);
      house(fx, p, 42, 89, 8, 8, true);
      break;
    case 'city':
      box(fx, CX, 95, 28, 6, p.wallD, p.rock, p.rockL);
      house(fx, p, 32, 80, 10, 18, false);
      house(fx, p, 18, 86, 7, 8, true);
      house(fx, p, 47, 87, 7, 9, true);
      box(fx, 7, 84, 4, 20, p.wall, p.wallD, p.rockL); roof(fx, 7, 84, 4, 20, 7, p.roof2, p.roof2D);
      box(fx, 57, 84, 4, 20, p.wall, p.wallD, p.rockL); roof(fx, 57, 84, 4, 20, 7, p.roof2, p.roof2D);
      P(fx, p.banner, 32, 44, 1, 8); P(fx, p.banner, 33, 44, 5, 3);
      break;
    case 'muehle':
      house(fx, p, 22, 86, 8, 7, true);
      box(fx, 40, 86, 6, 26, p.wall, p.wallD);
      roof(fx, 40, 86, 6, 26, 8, p.roof, p.roofD);
      for (let i = -14; i <= 14; i++) {
        P(fx, '#6b4a2a', 40 + i, 56 + i * 0.9); P(fx, '#6b4a2a', 40 + i, 56 - i * 0.9);
        if (Math.abs(i) > 3 && i % 2 === 0) { P(fx, p.awning[0], 40 + i, 57 + i * 0.9, 2, 2); P(fx, p.awning[0], 40 + i, 54 - i * 0.9, 2, 2); }
      }
      P(fx, '#4a2e1a', 39, 55, 3, 3);
      break;
    case 'markt':
      box(fx, 32, 90, 14, 6, '#8b5a2b', '#6b4423', '#a87040');
      for (let x = 16; x < 48; x++) {
        const y = 90 - Math.abs(x - 32) / 2 - 16;
        P(fx, Math.floor((x - 16) / 3) % 2 ? p.awning[0] : p.awning[1], x, y, 1, 4);
      }
      P(fx, '#6b4423', 17, 74, 1, 12); P(fx, '#6b4423', 46, 74, 1, 12);
      P(fx, p.field, 24, 79, 3, 2); P(fx, p.water, 30, 80, 3, 2); P(fx, p.roof2, 36, 79, 3, 2);
      break;
    case 'ritter':
      // Zelt
      for (let i = 0; i < 12; i++) { P(fx, p.banner, 20 - i, 70 + i, i + 1, 1); P(fx, p.awning[0], 20, 70 + i, Math.round(i * 0.8) + 1, 1); }
      // Ritter
      P(fx, '#3b3b3b', 39, 84, 2, 5); P(fx, '#3b3b3b', 43, 84, 2, 5);
      P(fx, p.rockL, 38, 75, 8, 9); P(fx, p.rock, 42, 75, 4, 9);
      P(fx, p.snow, 39, 69, 6, 6); P(fx, '#2a2a2a', 40, 71, 4, 1);
      P(fx, p.banner, 36, 76, 3, 6);
      P(fx, '#6b4a2a', 48, 56, 1, 32); P(fx, p.banner, 49, 56, 8, 6); P(fx, p.awning[0], 51, 58, 3, 2);
      break;
  }
  outline(f, p.outline);
  ctx.drawImage(f, 0, 0);
  return c;
}

// ---------- Dorf zeichnen ----------
const VILLAGE = {
  '2,3': 'settlement', '3,3': 'road', '4,3': 'city', '5,3': 'road',
  '1,2': 'wald', '3,2': 'acker', '5,2': 'gebirge', '1,4': 'weide', '3,4': 'huegel', '5,4': 'gold',
  '2,2': 'muehle', '4,2': 'markt', '4,4': 'ritter',
};
const STOCK = { '1,2': 2, '3,2': 3, '5,2': 1, '1,4': 2, '3,4': 0, '5,4': 1 };

function drawVillage(p) {
  const [c, ctx] = cv(W, H);
  const ox = W / 2, oy = H / 2 - iso(3, 3).y - 14;
  // Grundtöne
  ctx.fillStyle = p.border; ctx.fillRect(0, 0, W, H);
  const cache = {};
  const spr = k => (cache[k] ||= sprite(p, k));
  const [tr, trc] = cv(64, 96);
  tree(trc, p, 32, 82, 26);
  outline(tr, p.outline);
  const [tr2, trc2] = cv(64, 96);
  tree(trc2, p, 32, 82, 20, p.tree2);
  outline(tr2, p.outline);

  const B = 5;
  for (let s = -2 * B; s <= 12 + 2 * B; s++) {
    for (let x = -B; x <= 6 + B; x++) {
      const y = s - x;
      if (y < -B || y > 6 + B) continue;
      const { x: sx, y: sy } = iso(x, y);
      const px = ox + sx, py = oy + sy;
      const inside = x >= 0 && y >= 0 && x <= 6 && y <= 6;
      const hsh = hash(x, y);
      // Boden
      diamond(ctx, px, py, 32, inside ? p.ground : p.border);
      const rr = rng(hsh);
      for (let i = 0; i < 5; i++) {
        const gx = px - 18 + rr() * 36, gy = py - 6 + rr() * 12;
        P(ctx, rr() > 0.5 ? p.groundL : p.groundD, gx, gy, 1, 1); P(ctx, p.groundL, gx + 1, gy - 1);
      }
      const k = VILLAGE[`${x},${y}`];
      if (inside && k) {
        if (p.grid) diamondEdge(ctx, px, py, 32, p.grid);
        ctx.drawImage(spr(k), px - CX, py - CY);
        const st = STOCK[`${x},${y}`];
        if (st !== undefined) for (let i = 0; i < 3; i++) {
          P(ctx, p.outline || 'rgba(0,0,0,0.25)', px - 8 + i * 6, py + 8, 5, 5);
          P(ctx, i < st ? p.pip : p.pipOff, px - 7 + i * 6, py + 9, 3, 3);
        }
      } else if (!inside && Math.abs(x - 3) + Math.abs(y - 3) > 4 && hsh % 5 < 2) {
        ctx.drawImage(p.tree2 && hsh % 3 === 0 ? tr2 : tr, px - CX, py - CY);
      }
    }
  }
  if (p.vignette) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.65);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, p.vignette);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { canvas: c, spr };
}

// ---------- Seite aufbauen ----------
const CARDS = [
  { name: 'Getreidemühle', kind: 'muehle', type: 'green', cost: '🪵 🧱', text: 'Verdoppelt den Ertrag angrenzender Äcker.' },
  { name: 'Ritter Konrad', kind: 'ritter', type: 'green', cost: '🪨 🌾', text: 'Stärke 2 · Turnier 1' },
  { name: 'Markt', kind: 'markt', type: 'red', cost: '🐑 🌾', text: '1 Handelspunkt. Nur an eine Stadt.' },
];

const root = document.getElementById('variants');
VARIANTS.forEach((p, i) => {
  const { canvas, spr } = drawVillage(p);
  const sec = document.createElement('section');
  sec.className = `variant ${p.id}`;
  sec.innerHTML = `
    <div class="label"><span class="num">${i + 1}</span><div><h2>${p.name} <small>${p.tag}</small></h2><p>${p.desc}</p></div></div>
    <div class="stage">
      <div class="hud"><span>🪵 2</span><span>🧱 0</span><span>🐑 2</span><span>🌾 3</span><span>🪨 1</span><span>🪙 1</span><b>TAG 12</b></div>
      <div class="cards"></div>
    </div>`;
  const stage = sec.querySelector('.stage');
  canvas.className = 'world';
  stage.prepend(canvas);
  const cards = sec.querySelector('.cards');
  for (const c of CARDS) {
    const el = document.createElement('div');
    el.className = `card ${c.type}`;
    el.innerHTML = `<div class="head">${c.name}</div><div class="art"></div><div class="txt">${c.text}</div><div class="cost">${c.cost}</div>`;
    const [a, actx] = cv(48, 40);
    actx.fillStyle = p.ground; actx.fillRect(0, 0, 48, 40);
    actx.drawImage(spr(c.kind), -8, -54);
    el.querySelector('.art').appendChild(a);
    cards.appendChild(el);
  }
  root.appendChild(sec);
});
