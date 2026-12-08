// Fantasy-Stilproben: 2x isometrisch, 1x Ansicht von oben.
import './stile.css';
import './stile2.css';

const W = 400, H = 236;

// ---------- Grundlagen ----------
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
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 2111, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
const noise = (x, y, s) => (hash(Math.floor(x / s), Math.floor(y / s)) % 1000) / 1000;
const grassCol = (pal, x, y) => {
  const n = noise(x, y, 2) * 0.55 + noise(x + 50, y, 5) * 0.45;
  const g = pal.grass;
  return n < 0.28 ? g[0] : n < 0.55 ? g[1] : n < 0.82 ? g[2] : g[3];
};

function outline(c, color) {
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
function layer(w, h, pal, draw) {
  const [c, ctx] = cv(w, h);
  draw(ctx);
  return outline(c, pal.outline);
}
function circle(ctx, cx, cy, r, fn) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y <= r * r + r * 0.6) fn(cx + x, cy + y, x, y, r);
  }
}

// ---------- Gemeinsame Bauteile ----------
function roundTree(ctx, pal, cx, by, s, cols) {
  const t = cols || pal.tree;
  P(ctx, pal.trunk, cx - 1, by - 4, 3, 5);
  P(ctx, pal.trunkD, cx + 1, by - 4, 1, 5);
  const blobs = [[0, -s * 1.1, s], [-s * 0.7, -s * 0.75, s * 0.7], [s * 0.7, -s * 0.75, s * 0.7], [0, -s * 1.75, s * 0.65]];
  const r = rng(cx * 31 + by * 7);
  for (const [bx, bdy, br] of blobs) {
    circle(ctx, cx + bx, by - 4 + bdy, Math.round(br), (x, y, dx, dy, rr) => {
      const k = (dx + dy) / rr;
      P(ctx, k < -0.6 ? t[3] : k < -0.1 ? t[2] : k < 0.6 ? t[1] : t[0], x, y);
    });
  }
  for (let i = 0; i < s * 3; i++) P(ctx, t[3], cx - s + r() * s * 1.6, by - 4 - s * 2.2 + r() * s * 1.8);
}
function pine(ctx, pal, cx, by, h) {
  const t = pal.pine;
  P(ctx, pal.trunk, cx - 1, by - 3, 3, 4);
  for (let k = 0; k < 4; k++) {
    const th = Math.round(h * 0.42);
    const base = by - 3 - k * Math.round(h / 4.2);
    for (let i = 0; i < th; i++) {
      const w = Math.round((i + 1) * (0.85 - k * 0.12)) + 1;
      const y = base - th + i;
      P(ctx, t[1], cx - w, y, w * 2, 1);
      P(ctx, t[2], cx - w, y, Math.max(1, Math.round(w * 0.55)), 1);
      P(ctx, t[0], cx + Math.round(w * 0.45), y, Math.max(1, w - Math.round(w * 0.45)), 1);
    }
  }
}
function sheep(ctx, x, y) {
  P(ctx, '#ffffff', x, y, 6, 4); P(ctx, '#e4e4ec', x, y + 3, 6, 1);
  P(ctx, '#3b3b3b', x + 6, y, 2, 3); P(ctx, '#3b3b3b', x + 1, y + 4); P(ctx, '#3b3b3b', x + 4, y + 4);
}
function flag(ctx, x, y, col, len = 7) {
  P(ctx, '#5a3a22', x, y, 1, len + 4);
  P(ctx, col, x + 1, y, 5, 3); P(ctx, col, x + 1, y + 3, 3, 1);
}

// ---------- Isometrische Bauteile ----------
const TW = 64, TH = 32;
const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });
function diamond(ctx, cx, cy, a, color) {
  for (let dy = -a / 2; dy < a / 2; dy++) {
    const w = Math.round(a - Math.abs(dy + 0.5) * 2);
    if (w > 0) P(ctx, color, cx - w, cy + dy, w * 2, 1);
  }
}
function box(ctx, cx, by, a, h, cl, cr, ct) {
  for (let x = cx - a; x < cx; x++) P(ctx, cl, x, by - (cx - x) / 2 - h, 1, h);
  for (let x = cx; x < cx + a; x++) P(ctx, cr, x, by - (x - cx + 1) / 2 - h, 1, h);
  if (ct) diamond(ctx, cx, by - h - a / 2, a, ct);
}
function roof(ctx, cx, by, a, h, r, cl, cr) {
  const apex = by - h - a / 2 - r;
  for (let x = cx - a - 1; x <= cx + a; x++) {
    const d = Math.min(a, Math.abs(x - cx + 0.5));
    const top = apex + (d / a) * r;
    const bottom = by - h - d / 2 + 1;
    if (bottom > top) {
      P(ctx, x < cx ? cl : cr, x, top, 1, bottom - top);
      P(ctx, x < cx ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.15)', x, bottom - 1, 1, 1);
    }
  }
}
function cone(ctx, cx, baseY, a, hgt, cl, cr) {
  for (let i = 0; i <= hgt; i++) {
    const w = Math.round((i / hgt) * (a + 1));
    P(ctx, cl, cx - w, baseY - hgt + i, w, 1);
    P(ctx, cr, cx, baseY - hgt + i, Math.max(1, w), 1);
  }
}
function isoHouse(ctx, pal, cx, by, a, h, roofIdx) {
  box(ctx, cx, by, a, h, pal.wall[0], pal.wall[1]);
  // Fachwerk
  for (let x = cx - a; x < cx; x += 4) P(ctx, pal.beam, x, by - (cx - x) / 2 - h, 1, h);
  for (let x = cx + 3; x < cx + a; x += 4) P(ctx, pal.beam, x, by - (x - cx + 1) / 2 - h, 1, h);
  P(ctx, pal.win, cx - a + 2, by - a / 2 - h + 4, 2, 3);
  P(ctx, '#5a3a22', cx + 2, by - 6, 3, 5);
  const [rl, rr] = pal.roofs[roofIdx % pal.roofs.length];
  roof(ctx, cx, by, a, h, Math.round(a * 1.0), rl, rr);
  // Schornstein
  box(ctx, cx + Math.round(a * 0.45), by - h - Math.round(a * 0.4), 2, Math.round(a * 0.7), pal.stone[1], pal.stone[2]);
}
function isoTower(ctx, pal, cx, by, a, h, roofIdx) {
  box(ctx, cx, by, a, h, pal.stone[0], pal.stone[1]);
  for (let y = 0; y < h; y += 4) P(ctx, pal.stone[2], cx - a, by - a / 2 - h + y + 2, a * 2, 1);
  P(ctx, pal.win, cx - 2, by - h + 2, 2, 3);
  const [rl, rr] = pal.roofs[roofIdx % pal.roofs.length];
  cone(ctx, cx, by - h - a / 2 + 2, a, Math.round(a * 2.6), rl, rr);
  flag(ctx, cx, by - h - a / 2 - Math.round(a * 2.6) - 9, pal.banner);
}

// ---------- Isometrische Sprites (64x100, Bodenmitte 32/84) ----------
const SX = 32, SY = 84;
function isoSprite(pal, kind) {
  return layer(64, 100, pal, ctx => {
    const r = rng(kind.length * 13 + 5);
    switch (kind) {
      case 'wald':
        pine(ctx, pal, 20, 82, 24); roundTree(ctx, pal, 42, 82, 8); roundTree(ctx, pal, 30, 94, 9);
        break;
      case 'weide':
        for (let i = 0; i < 10; i++) P(ctx, '#8a5a32', 6 + i * 3, 80 - i * 1.5, 1, 5);
        for (let i = 0; i < 30; i++) P(ctx, '#8a5a32', 6 + i, 81 - i / 2);
        sheep(ctx, 22, 85); sheep(ctx, 38, 80); sheep(ctx, 33, 92);
        break;
      case 'gebirge':
        for (const [x, y, h] of [[22, 88, 30], [42, 88, 24], [32, 98, 16]]) {
          for (let i = 0; i < h; i++) {
            const w = Math.round(i * 0.75) + 1, snow = i < h * 0.3;
            P(ctx, snow ? '#ffffff' : pal.stone[0], x - w, y - h + i, w, 1);
            P(ctx, snow ? '#d8e4f0' : pal.stone[1], x, y - h + i, w, 1);
            if (!snow && i % 5 === 2) P(ctx, pal.stone[2], x + 1, y - h + i, Math.max(1, w - 2), 1);
          }
        }
        break;
      case 'huegel':
        for (const [x, y, rr] of [[22, 86, 7], [40, 88, 8]]) circle(ctx, x, y, rr, (px, py, dx, dy) => { if (dy <= 0) P(ctx, dx + dy < -3 ? pal.clay[2] : dx > 2 ? pal.clay[0] : pal.clay[1], px, py); });
        for (let i = 0; i < 4; i++) P(ctx, i % 2 ? '#8e3a28' : '#b54a32', 28 + (i % 2) * 2, 90 + i * 2, 10, 2);
        break;
      case 'acker':
        for (let i = 0; i < 26; i++) { const x = 14 + r() * 36, y = 78 + r() * 12; P(ctx, pal.wheat[1], x, y, 1, 3); P(ctx, pal.wheat[2], x, y, 1, 1); }
        P(ctx, '#7a5a3a', 46, 70, 1, 14); P(ctx, '#7a5a3a', 42, 73, 9, 1); P(ctx, pal.roofs[1][0], 45, 67, 3, 3);
        break;
      case 'gold':
        for (let i = 0; i < 4; i++) {
          const x = 24 + i * 6, y = 86 - (i % 2) * 4;
          for (let k = 0; k < 7; k++) { P(ctx, pal.crystal[0], x, y - k, 2, 1); P(ctx, pal.crystal[1], x + 2, y - k, 1, 1); }
          P(ctx, '#ffffff', x, y - 7);
        }
        break;
      case 'settlement':
        isoHouse(ctx, pal, 22, 86, 9, 10, 1);
        isoHouse(ctx, pal, 42, 93, 8, 9, 0);
        break;
      case 'city':
        box(ctx, SX, 99, 28, 7, pal.stone[1], pal.stone[2], pal.stone[0]);
        for (let x = 6; x < 58; x += 3) P(ctx, pal.stone[0], x, 99 - Math.abs(x - 32) / 2 - 15, 2, 2);
        isoHouse(ctx, pal, 20, 88, 7, 8, 2);
        isoHouse(ctx, pal, 45, 89, 7, 9, 1);
        isoTower(ctx, pal, 32, 84, 8, 24, 0);
        isoTower(ctx, pal, 8, 88, 4, 18, 0);
        isoTower(ctx, pal, 56, 88, 4, 18, 0);
        P(ctx, '#4a2e1a', 30, 92, 4, 5);
        break;
      case 'muehle':
        isoHouse(ctx, pal, 22, 90, 8, 7, 3);
        box(ctx, 40, 90, 6, 26, pal.wall[0], pal.wall[1]);
        roof(ctx, 40, 90, 6, 26, 9, pal.roofs[1][0], pal.roofs[1][1]);
        for (let i = -15; i <= 15; i++) {
          P(ctx, '#6b4a2a', 40 + i, 58 + i * 0.9); P(ctx, '#6b4a2a', 40 + i, 58 - i * 0.9);
          if (Math.abs(i) > 3 && i % 2 === 0) { P(ctx, '#fff6e0', 40 + i, 59 + i * 0.9, 2, 2); P(ctx, '#fff6e0', 40 + i, 56 - i * 0.9, 2, 2); }
        }
        break;
      case 'markt':
        for (const [x, y, ci] of [[22, 90, 1], [42, 92, 0]]) {
          box(ctx, x, y, 8, 5, '#9a6a3a', '#7a4a2a', '#b88050');
          const col = pal.roofs[ci][0];
          for (let xx = x - 9; xx <= x + 8; xx++) P(ctx, Math.floor((xx - x + 9) / 3) % 2 ? '#ffffff' : col, xx, y - Math.abs(xx - x) / 2 - 15, 1, 4);
          P(ctx, '#6b4423', x - 9, y - 15, 1, 11); P(ctx, '#6b4423', x + 8, y - 15, 1, 11);
          P(ctx, pal.wheat[1], x - 4, y - 9, 3, 2); P(ctx, '#d84a3a', x + 1, y - 9, 3, 2);
        }
        break;
      case 'ritter': {
        const [tc] = pal.roofs[0];
        cone(ctx, 22, 88, 11, 18, tc, '#ffffff');
        P(ctx, '#3a2a1a', 21, 81, 3, 7);
        flag(ctx, 22, 60, pal.banner);
        P(ctx, '#3b3b3b', 40, 90, 2, 5); P(ctx, '#3b3b3b', 44, 90, 2, 5);
        P(ctx, '#d8dee8', 39, 80, 8, 10); P(ctx, '#a8b0bc', 43, 80, 4, 10);
        P(ctx, pal.banner, 39, 84, 8, 2);
        P(ctx, '#eef2f8', 40, 73, 6, 7); P(ctx, '#2a2a2a', 41, 76, 4, 1); P(ctx, '#d84a3a', 42, 70, 2, 3);
        P(ctx, '#c9ccd4', 48, 66, 1, 22); P(ctx, '#ffd84a', 47, 80, 3, 1);
        break;
      }
    }
  });
}
// Boden-Untergrund einer Landschaft
const LAND_GROUND = { acker: 'field', huegel: 'clayG', gebirge: 'rockG', gold: 'goldG' };

const VILLAGE = {
  '2,3': 'settlement', '3,3': 'road', '4,3': 'city', '5,3': 'road', '6,3': 'road',
  '1,2': 'wald', '3,2': 'acker', '5,2': 'gebirge', '1,4': 'weide', '3,4': 'huegel', '5,4': 'gold',
  '2,2': 'muehle', '4,2': 'markt', '4,4': 'ritter',
};
const STOCK = { '1,2': 2, '3,2': 3, '5,2': 1, '1,4': 2, '3,4': 0, '5,4': 1 };
const PATHY = new Set(['road', 'settlement', 'city']);

function drawIso(pal) {
  const [c, ctx] = cv(W, H);
  const ox = W / 2, oy = H / 2 - iso(3, 3).y - 14;
  const cache = {};
  const spr = k => (cache[k] ||= isoSprite(pal, k));
  const trees = [
    layer(64, 100, pal, t => roundTree(t, pal, 32, 86, 10)),
    layer(64, 100, pal, t => pine(t, pal, 32, 86, 30)),
    layer(64, 100, pal, t => { roundTree(t, pal, 24, 82, 8, pal.tree2); pine(t, pal, 40, 88, 24); }),
  ];
  const isWater = (x, y) => x - y < -6 || (x <= -1 && y >= 6);

  // 1. Boden mit Textur, Wasser, Wegen
  const B = 6;
  const tiles = [];
  for (let s = -2 * B; s <= 12 + 2 * B; s++) for (let x = -B; x <= 6 + B; x++) {
    const y = s - x;
    if (y < -B || y > 6 + B) continue;
    tiles.push([x, y]);
  }
  for (const [x, y] of tiles) {
    const { x: sx, y: sy } = iso(x, y);
    const px = ox + sx, py = oy + sy;
    const k = VILLAGE[`${x},${y}`];
    const water = isWater(x, y);
    const shores = water ? [] : [[-1, 0], [0, 1], [1, 0], [0, -1]].filter(([a, b]) => isWater(x + a, y + b))
      .map(([a, b]) => { const e = iso(a, b); return [Math.sign(e.x), Math.sign(e.y)]; });
    for (let dy = -8; dy < 8; dy++) {
      const w = Math.round(32 - Math.abs(dy + 0.5) * 4);
      for (let dx = -w; dx < w; dx++) {
        const wx = px + dx, wy = py + dy * 2;
        for (let r2 = 0; r2 < 2; r2++) {
          let col = grassCol(pal, wx, wy + r2);
          const dyy = dy * 2 + r2;
          if (shores.some(([sx2, sy2]) => dx * sx2 / 32 + dyy * sy2 / 16 > 0.78)) col = pal.sand;
          else if (water) col = noise(wx, wy + r2, 3) > 0.85 ? pal.water[2] : noise(wx + 9, wy, 6) > 0.5 ? pal.water[1] : pal.water[0];
          else if (k && LAND_GROUND[k]) {
            const g = pal[LAND_GROUND[k]];
            col = noise(wx, wy + r2, 2) > 0.6 ? g[1] : g[0];
            if (k === 'acker' && (Math.round(wx / 2 + (wy + r2)) % 4 === 0)) col = g[2];
          }
          P(ctx, col, wx, wy + r2);
        }
      }
    }
    // Blumen
    if (!water && !k) {
      const rr = rng(hash(x, y));
      const n = Math.floor(rr() * pal.flowerDensity);
      for (let i = 0; i < n; i++) {
        const fx = px - 20 + rr() * 40, fy = py - 6 + rr() * 12;
        const col = pal.flowers[Math.floor(rr() * pal.flowers.length)];
        P(ctx, col, fx, fy); P(ctx, col, fx + 1, fy + 1); P(ctx, pal.grass[0], fx, fy + 1);
      }
    }
  }
  // Wege zwischen Straßen, Siedlungen und Stadt
  const stamp = (x, y, a, col) => diamond(ctx, Math.round(x), Math.round(y), a, col);
  for (const [x, y] of tiles) {
    const k = VILLAGE[`${x},${y}`];
    if (!PATHY.has(k)) continue;
    const { x: sx, y: sy } = iso(x, y);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!PATHY.has(VILLAGE[`${x + a},${y + b}`])) continue;
      const n = iso(x + a, y + b);
      for (let t = 0; t <= 1; t += 0.05) stamp(ox + sx + (n.x - sx) * t * 0.5, oy + sy + (n.y - sy) * t * 0.5, 10, pal.dirt[0]);
    }
    stamp(ox + sx, oy + sy, 12, pal.dirt[0]);
  }
  for (const [x, y] of tiles) {
    const k = VILLAGE[`${x},${y}`];
    if (!PATHY.has(k)) continue;
    const { x: sx, y: sy } = iso(x, y);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!PATHY.has(VILLAGE[`${x + a},${y + b}`])) continue;
      const n = iso(x + a, y + b);
      for (let t = 0; t <= 1; t += 0.05) stamp(ox + sx + (n.x - sx) * t * 0.5, oy + sy + (n.y - sy) * t * 0.5, 7, pal.dirt[1]);
    }
    stamp(ox + sx, oy + sy, 9, pal.dirt[1]);
    const rr = rng(hash(x, y) + 3);
    for (let i = 0; i < 6; i++) P(ctx, pal.dirt[2], ox + sx - 6 + rr() * 12, oy + sy - 3 + rr() * 6, 2, 1);
  }

  // 2. Objekte von hinten nach vorne
  for (const [x, y] of tiles) {
    const { x: sx, y: sy } = iso(x, y);
    const px = ox + sx, py = oy + sy;
    const k = VILLAGE[`${x},${y}`];
    const inside = x >= 0 && y >= 0 && x <= 6 && y <= 6;
    const h = hash(x, y);
    if (k && k !== 'road') {
      ctx.drawImage(spr(k), px - SX, py - SY);
      const st = STOCK[`${x},${y}`];
      if (st !== undefined) for (let i = 0; i < 3; i++) {
        P(ctx, pal.outline, px - 9 + i * 6, py + 8, 5, 5);
        P(ctx, i < st ? '#ffd84a' : '#5a4a3a', px - 8 + i * 6, py + 9, 3, 3);
        if (i < st) P(ctx, '#fff3b0', px - 8 + i * 6, py + 9);
      }
    } else if (!isWater(x, y) && !k && (!inside || (Math.abs(x - 3) + Math.abs(y - 3) > 3 && h % 4 === 0))) {
      const far = Math.abs(x - 3) + Math.abs(y - 3);
      if (far > 4 && h % 10 < pal.treeDensity) ctx.drawImage(trees[h % 3], px - SX, py - SY);
    }
  }
  // Glühwürmchen / Lichter
  if (pal.fireflies) {
    const rr = rng(77);
    for (let i = 0; i < 40; i++) {
      const x = rr() * W, y = rr() * H;
      ctx.globalAlpha = 0.35; P(ctx, '#fff6a0', x - 1, y - 1, 3, 3); ctx.globalAlpha = 1; P(ctx, '#ffffd0', x, y);
    }
  }
  if (pal.vignette) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.68);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, pal.vignette);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { canvas: c, art: k => { const [a, actx] = cv(48, 40); actx.fillStyle = pal.grass[1]; actx.fillRect(0, 0, 48, 40); actx.drawImage(spr(k), -8, -58); return a; } };
}

// ---------- Ansicht von oben (3/4-Perspektive) ----------
const T = 26; // Kachelgröße
function topHouse(ctx, pal, x, y, w, roofIdx) {
  const [rl, rr] = pal.roofs[roofIdx % pal.roofs.length];
  P(ctx, pal.wall[0], x, y + 8, w, 7); P(ctx, pal.wall[1], x + w - 2, y + 8, 2, 7);
  P(ctx, '#5a3a22', x + Math.floor(w / 2) - 1, y + 10, 3, 5);
  P(ctx, pal.win, x + 2, y + 10, 2, 2); P(ctx, pal.win, x + w - 4, y + 10, 2, 2);
  for (let i = 0; i < 9; i++) { P(ctx, i < 5 ? rl : rr, x - 1, y + i, w + 2, 1); }
  P(ctx, 'rgba(255,255,255,0.35)', x - 1, y, w + 2, 1);
  P(ctx, rr, x - 1, y + 8, w + 2, 1);
}
function topTower(ctx, pal, x, y, roofIdx) {
  const [rl, rr] = pal.roofs[roofIdx % pal.roofs.length];
  P(ctx, pal.stone[0], x, y + 8, 8, 12); P(ctx, pal.stone[1], x + 6, y + 8, 2, 12);
  for (let i = 0; i < 9; i++) { const w = Math.round(i * 0.6) + 1; P(ctx, rl, x + 4 - w, y + i, w, 1); P(ctx, rr, x + 4, y + i, w, 1); }
  P(ctx, pal.win, x + 3, y + 12, 2, 3);
  flag(ctx, x + 4, y - 9, pal.banner);
}
function topSprite(pal, kind) {
  return layer(T * 2, T * 2, pal, ctx => {
    const o = T / 2; // Kachel beginnt bei (o, o)
    const r = rng(kind.length * 9 + 1);
    switch (kind) {
      case 'wald': pine(ctx, pal, o + 6, o + 22, 20); roundTree(ctx, pal, o + 18, o + 18, 6); roundTree(ctx, pal, o + 11, o + 27, 6); break;
      case 'weide':
        for (let i = 0; i < T; i += 4) { P(ctx, '#8a5a32', o + i, o + 3, 1, 4); }
        P(ctx, '#8a5a32', o, o + 4, T, 1);
        sheep(ctx, o + 4, o + 12); sheep(ctx, o + 15, o + 9); sheep(ctx, o + 11, o + 18);
        break;
      case 'gebirge':
        for (const [x, y, h] of [[o + 8, o + 22, 18], [o + 18, o + 24, 15], [o + 13, o + 27, 10]]) for (let i = 0; i < h; i++) {
          const w = Math.round(i * 0.7) + 1, snow = i < h * 0.3;
          P(ctx, snow ? '#ffffff' : pal.stone[0], x - w, y - h + i, w, 1); P(ctx, snow ? '#d8e4f0' : pal.stone[1], x, y - h + i, w, 1);
        }
        break;
      case 'huegel':
        circle(ctx, o + 8, o + 16, 6, (px, py, dx, dy) => { if (dy <= 1) P(ctx, dx < -1 ? pal.clay[2] : pal.clay[1], px, py); });
        circle(ctx, o + 18, o + 19, 6, (px, py, dx, dy) => { if (dy <= 1) P(ctx, dx < -1 ? pal.clay[2] : pal.clay[1], px, py); });
        for (let i = 0; i < 3; i++) P(ctx, i % 2 ? '#8e3a28' : '#b54a32', o + 9 + (i % 2), o + 21 + i * 2, 8, 2);
        break;
      case 'acker':
        for (let i = 0; i < 24; i++) { const x = o + 2 + r() * (T - 4), y = o + 3 + r() * (T - 6); P(ctx, pal.wheat[1], x, y, 1, 3); P(ctx, pal.wheat[2], x, y); }
        P(ctx, '#7a5a3a', o + 18, o + 4, 1, 12); P(ctx, '#7a5a3a', o + 15, o + 7, 7, 1); P(ctx, pal.roofs[1][0], o + 17, o + 2, 3, 3);
        break;
      case 'gold':
        for (let i = 0; i < 4; i++) { const x = o + 5 + i * 5, y = o + 18 - (i % 2) * 4; for (let k = 0; k < 7; k++) { P(ctx, pal.crystal[0], x, y - k, 2, 1); P(ctx, pal.crystal[1], x + 2, y - k); } P(ctx, '#ffffff', x, y - 7); }
        break;
      case 'settlement': topHouse(ctx, pal, o + 2, o + 2, 10, 1); topHouse(ctx, pal, o + 14, o + 9, 10, 0); break;
      case 'city':
        P(ctx, pal.stone[1], o - 2, o + 6, T + 4, 18); P(ctx, pal.stone[0], o - 2, o + 6, T + 4, 3);
        for (let x = o - 2; x < o + T + 2; x += 3) P(ctx, pal.stone[0], x, o + 4, 2, 2);
        topHouse(ctx, pal, o + 6, o - 4, 14, 2);
        topTower(ctx, pal, o - 4, o + 0, 0); topTower(ctx, pal, o + T - 4, o + 0, 0);
        P(ctx, '#4a2e1a', o + 10, o + 17, 6, 7);
        break;
      case 'muehle':
        topHouse(ctx, pal, o + 1, o + 10, 10, 3);
        P(ctx, pal.wall[0], o + 15, o + 4, 7, 18); P(ctx, pal.wall[1], o + 20, o + 4, 2, 18);
        for (let i = 0; i < 5; i++) P(ctx, pal.roofs[1][0], o + 18 - i, o - 1 + i, i * 2 + 1, 1);
        for (let i = -11; i <= 11; i++) { P(ctx, '#6b4a2a', o + 18 + i, o + 5 + i); P(ctx, '#6b4a2a', o + 18 + i, o + 5 - i); }
        break;
      case 'markt':
        for (const [x, ci] of [[o + 1, 1], [o + 14, 0]]) {
          P(ctx, '#9a6a3a', x, o + 14, 11, 6);
          for (let i = 0; i < 11; i++) P(ctx, Math.floor(i / 2) % 2 ? '#ffffff' : pal.roofs[ci][0], x + i, o + 8, 1, 5);
          P(ctx, pal.wheat[1], x + 2, o + 14, 3, 2); P(ctx, '#d84a3a', x + 6, o + 14, 3, 2);
        }
        break;
      case 'ritter':
        for (let i = 0; i < 12; i++) { const w = Math.round(i * 0.7) + 1; P(ctx, pal.roofs[0][0], o + 8 - w, o + 6 + i, w, 1); P(ctx, '#ffffff', o + 8, o + 6 + i, w, 1); }
        flag(ctx, o + 8, o - 4, pal.banner);
        P(ctx, '#d8dee8', o + 17, o + 11, 6, 8); P(ctx, '#eef2f8', o + 18, o + 6, 5, 5); P(ctx, '#2a2a2a', o + 19, o + 8, 3, 1);
        P(ctx, '#3b3b3b', o + 18, o + 19, 1, 3); P(ctx, '#3b3b3b', o + 21, o + 19, 1, 3); P(ctx, pal.banner, o + 17, o + 14, 6, 2);
        break;
    }
  });
}
function drawTop(pal) {
  const [c, ctx] = cv(W, H);
  const ox = Math.round(W / 2 - 3.5 * T), oy = Math.round(H / 2 - 3.5 * T) - 8;
  // Boden
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P(ctx, grassCol(pal, x, y), x, y);
  // Fluss links
  for (let y = 0; y < H; y++) {
    const cx = 34 + Math.sin(y / 22) * 10;
    for (let x = cx - 16; x < cx + 16; x++) {
      const edge = Math.abs(x - cx) > 13;
      P(ctx, edge ? pal.sand : noise(x, y, 3) > 0.86 ? pal.water[2] : noise(x + 5, y, 7) > 0.5 ? pal.water[1] : pal.water[0], x, y);
    }
  }
  // Brücke
  // Blumen
  const fr = rng(5);
  for (let i = 0; i < pal.flowerDensity * 60; i++) {
    const x = 60 + fr() * (W - 60), y = fr() * H;
    const col = pal.flowers[Math.floor(fr() * pal.flowers.length)];
    P(ctx, col, x, y); P(ctx, col, x + 1, y + 1);
  }
  const key = (x, y) => `${x},${y}`;
  const tx = x => ox + x * T, ty = y => oy + y * T;
  // Felder-Untergrund
  for (const [k, v] of Object.entries(VILLAGE)) {
    const [x, y] = k.split(',').map(Number);
    const g = LAND_GROUND[v] && pal[LAND_GROUND[v]];
    if (g) for (let yy = 0; yy < T - 2; yy++) for (let xx = 0; xx < T - 2; xx++) {
      let col = noise(xx + x * 50, yy, 2) > 0.6 ? g[1] : g[0];
      if (v === 'acker' && yy % 4 === 0) col = g[2];
      P(ctx, col, tx(x) + 1 + xx, ty(y) + 1 + yy);
    }
  }
  // Wege
  const PATH = Object.entries(VILLAGE).filter(([, v]) => PATHY.has(v)).map(([k]) => k.split(',').map(Number));
  const road = (x1, y1, x2, y2, w, col) => {
    const xa = Math.min(x1, x2), ya = Math.min(y1, y2);
    P(ctx, col, xa - w / 2, ya - w / 2, Math.abs(x2 - x1) + w, Math.abs(y2 - y1) + w);
  };
  for (const [w, col] of [[10, pal.dirt[0]], [7, pal.dirt[1]]]) {
    for (const [x, y] of PATH) {
      const cx = tx(x) + T / 2, cy = ty(y) + T / 2;
      for (const [a, b] of [[1, 0], [0, 1]]) if (PATHY.has(VILLAGE[key(x + a, y + b)])) road(cx, cy, cx + a * T, cy + b * T, w, col);
      road(cx, cy, cx, cy, w + 2, col);
    }
    // Weg vom Dorf zum Fluss und nach unten
    road(tx(2) + T / 2, ty(3) + T / 2, 50, ty(3) + T / 2, w, col);
    road(tx(4) + T / 2, ty(3) + T / 2, tx(4) + T / 2, H, w, col);
  }
  // Brücke über den Fluss
  for (let i = 0; i < 26; i += 3) { P(ctx, '#8a5a32', 22 + i, ty(3) + T / 2 - 6, 2, 12); P(ctx, '#b07a48', 22 + i, ty(3) + T / 2 - 6, 1, 12); }
  P(ctx, '#5a3a22', 22, ty(3) + T / 2 - 7, 28, 1); P(ctx, '#5a3a22', 22, ty(3) + T / 2 + 6, 28, 1);
  // Bäume und Objekte (von oben nach unten)
  const cache = {};
  const spr = k => (cache[k] ||= topSprite(pal, k));
  const trees = [layer(40, 40, pal, t => roundTree(t, pal, 20, 36, 7)), layer(40, 40, pal, t => pine(t, pal, 20, 37, 24)), layer(40, 40, pal, t => roundTree(t, pal, 20, 36, 6, pal.tree2))];
  const items = [];
  for (const [k, v] of Object.entries(VILLAGE)) {
    const [x, y] = k.split(',').map(Number);
    if (v !== 'road') items.push({ y: ty(y) + T, draw: () => ctx.drawImage(spr(v), tx(x) - T / 2, ty(y) - T / 2) });
    const st = STOCK[k];
    if (st !== undefined) items.push({ y: ty(y) + T + 1, draw: () => { for (let i = 0; i < 3; i++) { P(ctx, pal.outline, tx(x) + 4 + i * 6, ty(y) + T - 5, 5, 5); P(ctx, i < st ? '#ffd84a' : '#5a4a3a', tx(x) + 5 + i * 6, ty(y) + T - 4, 3, 3); } } });
  }
  const tr = rng(11);
  for (let i = 0; i < 70; i++) {
    const x = 62 + tr() * (W - 70), y = tr() * (H + 20);
    const inVillage = x > ox - 18 && x < ox + 7 * T + 10 && y > oy + T && y < oy + 5.5 * T;
    if (inVillage) continue;
    const t = trees[Math.floor(tr() * 3)];
    items.push({ y, draw: () => ctx.drawImage(t, x - 20, y - 36) });
  }
  items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  if (pal.vignette) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, pal.vignette);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { canvas: c, art: k => { const [a, actx] = cv(48, 40); actx.fillStyle = pal.grass[1]; actx.fillRect(0, 0, 48, 40); actx.drawImage(spr(k), -2, -6, 52, 52); return a; } };
}

// ---------- Paletten ----------
const BASE = {
  outline: '#1f2a16', trunk: '#7a4a2a', trunkD: '#5a3420', beam: '#8a5a32', win: '#ffd76a',
  wall: ['#f6e8c8', '#dcc79c'], stone: ['#d4d0c6', '#a6a298', '#7c786f'],
  water: ['#2f86e0', '#4aa3f0', '#b8e6ff'], sand: '#ecd9a0',
  dirt: ['#b08350', '#dcb57a', '#c49a62'], field: ['#e6c656', '#f0d670', '#c9a83a'],
  clayG: ['#d0915a', '#dca06a'], rockG: ['#9aa098', '#adb2aa'], goldG: ['#6fd04f', '#86e05e'],
  clay: ['#9a5a32', '#b8703e', '#d48a52'], wheat: ['#c9a030', '#ffd84a', '#fff0a0'], crystal: ['#5fc8ff', '#2a8ad8'],
  roofs: [['#3f74e0', '#2a55b0'], ['#e04a3a', '#b0342a'], ['#9a52d8', '#7238a8'], ['#f0a830', '#c08020']],
  banner: '#e04a3a',
};
const VARIANTS = [
  {
    ...BASE, id: 'f1', mode: 'iso', name: 'Märchenreich', tag: 'schräg von oben, kräftig und bunt',
    desc: 'Leuchtendes Grün mit Blumen, verbundene Sandwege, ein See, bunte Dächer und Burg mit blauen Spitztürmen.',
    grass: ['#3f9c32', '#4fb53c', '#62c84a', '#7ed85a'], tree: ['#1b5e28', '#2a8034', '#45a840', '#72cc58'], tree2: ['#2a6a2a', '#3e8a34', '#62a83e', '#9ccc56'],
    pine: ['#14482a', '#1f6638', '#2f844a'], flowers: ['#ff5f8f', '#ffd447', '#ffffff', '#7fb8ff'], flowerDensity: 5, treeDensity: 8, vignette: 'rgba(0,0,0,0.18)',
  },
  {
    ...BASE, id: 'f2', mode: 'top', name: 'Königreich von oben', tag: 'Ansicht wie in deinem zweiten Bild',
    desc: 'Fast senkrecht von oben, Häuser von vorne zu sehen, Fluss mit Brücke und lange Sandwege. Übersichtlich wie eine Karte.',
    grass: ['#46a83a', '#55bb44', '#64c84e', '#78d65c'], tree: ['#1b5e28', '#2a8034', '#45a840', '#72cc58'], tree2: ['#c08a20', '#e0a830', '#f0c040', '#ffe070'],
    pine: ['#14482a', '#1f6638', '#2f844a'], flowers: ['#ff5f8f', '#ffd447', '#ffffff', '#ff8a3a'], flowerDensity: 4, treeDensity: 8, vignette: null,
  },
  {
    ...BASE, id: 'f3', mode: 'iso', name: 'Zauberwald', tag: 'üppig wie dein erstes Bild',
    desc: 'Dichter dunkler Waldrand, gelbgrüne Lichtung voller Blumen, Glühwürmchen und leuchtende Kristalle. Verträumt und magisch.',
    grass: ['#5a9a2a', '#72b434', '#8cc844', '#a8dc5a'], tree: ['#163e22', '#25602a', '#468e34', '#86c64a'], tree2: ['#1a4a3a', '#2a6a4a', '#3e8a5a', '#6ab07a'],
    pine: ['#0f3226', '#18503c', '#267050'], flowers: ['#ff8fc0', '#ffe66b', '#ffffff', '#b8a4ff', '#ff9a5a'], flowerDensity: 11, treeDensity: 10,
    vignette: 'rgba(8,24,10,0.6)', fireflies: true, roofs: [['#5a7ae0', '#3e58b0'], ['#d8584a', '#a83e34'], ['#8a5ad0', '#6a3ea8'], ['#e0a040', '#b07a28']],
  },
];

// ---------- Seite ----------
const CARDS = [
  { name: 'Getreidemühle', kind: 'muehle', type: 'green', cost: ['🪵', '🧱'], text: 'Verdoppelt angrenzende Äcker.' },
  { name: 'Ritter Konrad', kind: 'ritter', type: 'green', cost: ['🪨', '🌾'], text: 'Stärke 2 · Turnier 1' },
  { name: 'Markt', kind: 'markt', type: 'red', cost: ['🐑', '🌾'], text: '1 Handelspunkt. Nur an eine Stadt.' },
];
const HUD = `
  <div class="bar"><span class="slot">🪵<b>2</b></span><span class="slot">🧱<b>0</b></span><span class="slot">🐑<b>2</b></span><span class="slot">🌾<b>3</b></span><span class="slot">🪨<b>1</b></span><span class="slot">🪙<b>1</b></span></div>
  <div class="bar"><span class="slot">👑<b>7</b></span><span class="slot">⚔️<b>2</b></span></div>`;
const DIAL = `<div class="dial"><div class="face"><div class="sun">☀️</div></div><div class="daynum">Tag 12</div></div>`;

const root = document.getElementById('variants');
VARIANTS.forEach((pal, i) => {
  const { canvas, art } = pal.mode === 'top' ? drawTop(pal) : drawIso(pal);
  const sec = document.createElement('section');
  sec.className = `variant fantasy ${pal.id}`;
  sec.innerHTML = `
    <div class="label"><span class="num">${String.fromCharCode(65 + i)}</span><div><h2>${pal.name} <small>${pal.tag}</small></h2><p>${pal.desc}</p></div></div>
    <div class="stage"><div class="fhud">${HUD}</div>${DIAL}<div class="quest">☐ Baue eine Siedlung</div><div class="cards"></div></div>`;
  const stage = sec.querySelector('.stage');
  canvas.className = 'world';
  stage.prepend(canvas);
  const cards = sec.querySelector('.cards');
  for (const c of CARDS) {
    const el = document.createElement('div');
    el.className = `card ${c.type}`;
    el.innerHTML = `<div class="head">${c.name}</div><div class="art"></div><div class="txt">${c.text}</div><div class="cost">${c.cost.map(x => `<span class="slot">${x}<b>1</b></span>`).join('')}</div>`;
    el.querySelector('.art').appendChild(art(c.kind));
    cards.appendChild(el);
  }
  root.appendChild(sec);
});
