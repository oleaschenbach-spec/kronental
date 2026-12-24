// Natur in den drei Looks: Bäume, Büsche, Felsen, Berge, Wolken und der Boden.
// Form der Bäume je Look (LOOK.tree): 'wolke' = fluffige Bäusche, 'kugel' = glatt und rund wie im Bilderbuch,
// 'krone' = breite Krone mit goldenem Lichtrand von rechts.
import { px, rng, hash, vnoise, hexRgb } from './core.js';
import { LOOK, PAL, mixHex } from './look.js';

// Mehrere runde Bäusche übereinander malen (der letzte liegt vorne). shade(nx, ny, i) gibt die Farbstufe 0 bis 3.
function puffs(ctx, list, cols, shade) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y, r] of list) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
  const W = Math.max(1, x1 - x0), H = Math.max(1, y1 - y0);
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    for (let i = list.length - 1; i >= 0; i--) {
      const [bx, by, r] = list[i], dx = x - bx, dy = y - by;
      if (dx * dx + dy * dy > r * r + r * 0.7) continue;
      px(ctx, cols[shade(dx / r, dy / r, (x - x0) / W, (y - y0) / H, i)], x, y);
      break;
    }
  }
}
// Licht von oben links: jeder Bausch und die ganze Krone werden nach unten rechts dunkler
const fluffy = (nx, ny, gx, gy) => {
  const l = -ny * 0.75 - nx * 0.45 - (gy - 0.42) * 1.1 - (gx - 0.5) * 0.5;
  return l > 0.72 ? 3 : l > 0.02 ? 2 : l > -0.72 ? 1 : 0;
};
// Abendsonne von rechts: schmaler, heller Lichtrand, große ruhige Schattenseite
const evening = (nx, ny, gx, gy) => {
  const l = -ny * 0.55 + nx * 0.75 - (gy - 0.35) * 1.0 + (gx - 0.5) * 0.9;
  return l > 0.95 ? 3 : l > 0.3 ? 2 : l > -0.45 ? 1 : 0;
};
// Bilderbuch: eine Fläche, ein Schatten unten, ein Lichtfleck
const flat = (nx, ny, gx, gy) => {
  if (Math.hypot(gx - 0.34, (gy - 0.28) * 1.1) < 0.16) return 3;
  return Math.hypot(gx - 0.4, gy - 0.38) > 0.56 ? 1 : 2;
};
const SHADE = { wolke: fluffy, krone: evening, kugel: flat };

export function treeRound(ctx, x, y, r = 6, cols = PAL.leaf) {
  const t = LOOK.tree, big = r >= 5;
  if (t === 'kugel') {
    // Runde oder eiförmige Krone auf schlankem Stamm, darin helle Tupfen
    const H = 2 * r + 2, W = r + 1.6, egg = (x * 7 + r) % 2;
    px(ctx, PAL.trunk, x - 1, y - 6, 2, 6); px(ctx, PAL.trunkD, x, y - 5, 1, 5);
    const cy = y - 4 - H / 2 - (egg ? 1 : 0), hy = H / 2 + (egg ? 2 : 0.6);
    for (let yy = Math.floor(cy - hy); yy <= Math.ceil(cy + hy); yy++) for (let xx = Math.floor(x - W); xx <= Math.ceil(x + W); xx++) {
      const nx = (xx - x) / W, ny = (yy - cy) / hy;
      if (nx * nx + ny * ny > 1.02) continue;
      px(ctx, cols[flat(nx, ny, (nx + 1) / 2, (ny + 1) / 2)], xx, yy);
    }
    if (big) for (const [dx, dy] of [[2, -1], [-3, 2], [1, 3], [4, 2]]) px(ctx, cols[dy > 2 ? 2 : 3], x + dx, cy + dy, 1, 1);
    return;
  }
  px(ctx, PAL.trunk, x - 1, y - 5, 3, 5); px(ctx, PAL.trunkD, x + (t === 'krone' ? -1 : 1), y - 5, 1, 5);
  if (t === 'krone') {
    // breite, flache Krone aus drei Lagen
    puffs(ctx, [[x, y - 2 * r - 3, r * 0.95], [x - r + 0.5, y - r - 2, r * 0.8], [x + r - 0.5, y - r - 2.5, r * 0.82], [x, y - r - 2, r * 0.92]], cols, evening);
    return;
  }
  const s = r < 5 ? 0.92 : 1;
  puffs(ctx, [[x, y - 2 * r - 3, r * 0.84 * s], [x - r + 1, y - r - 4, r * 0.72 * s], [x + r - 1, y - r - 4, r * 0.72 * s],
    [x - r * 0.45, y - r - 1.5, r * 0.74 * s], [x + r * 0.5, y - r - 1.2, r * 0.7 * s], [x, y - r - 4.5, r * 0.82 * s]], cols, fluffy);
}

export function pine(ctx, x, y, h = 16, cols = PAL.pine) {
  const t = LOOK.tree;
  px(ctx, PAL.trunk, x - 1, y - 3, 3, 3); px(ctx, PAL.trunkD, x + (t === 'krone' ? -1 : 1), y - 3, 1, 3);
  if (t === 'kugel') {
    // weicher Kegel mit runder Spitze, zwei Schneisen aus Licht
    const H = h - 2, W = Math.round(h * 0.3);
    for (let i = 0; i < H; i++) {
      const k = i / (H - 1), half = Math.max(0, Math.round(W * Math.pow(k, 0.72) * (k > 0.93 ? 0.86 : 1)));
      const yy = y - 2 - H + i;
      px(ctx, cols[2], x - half, yy, half * 2 + 1, 1);
      px(ctx, cols[1], x + Math.max(0, Math.round(half * 0.25)), yy, half - Math.max(0, Math.round(half * 0.25)) + 1, 1);
      if (i % 5 === 3 && half > 1) px(ctx, cols[3], x - half + 1, yy, Math.max(1, Math.round(half * 0.7)), 1);
    }
    return;
  }
  // Tanne aus drei Stufen, jede unten gezackt; Licht links (Sonnental) oder rechts (Abendgold)
  const right = t === 'krone', tiers = 3, slim = right ? 0.86 : 1;
  for (let k = 0; k < tiers; k++) {
    const bottom = y - 3 - (tiers - 1 - k) * Math.round(h * 0.23), th = Math.round(h * 0.36) + k, wmax = Math.round((3 + k * 1.8) * slim);
    for (let i = 0; i < th; i++) {
      const w = Math.max(0, Math.round((i / (th - 1)) * wmax)), yy = bottom - th + i;
      for (let xx = -w; xx <= w; xx++) {
        const e = right ? xx : -xx, last = i === th - 1;
        if (last && Math.abs(xx) % 2 === 1 && Math.abs(xx) < wmax) { px(ctx, cols[0], x + xx, yy); continue; }
        const l = w ? e / w : 0;
        px(ctx, cols[last ? 0 : l > 0.62 && i > 1 ? (right ? 3 : 2) : l > -0.1 ? (right ? 1 : 2) : right ? 0 : 1], x + xx, yy);
      }
    }
    if (!right) px(ctx, cols[3], x - Math.max(1, Math.round(wmax * 0.55)), bottom - Math.round(th * 0.45), 2, 1);
  }
}

export function bush(ctx, x, y, cols = PAL.leaf, r = 3) {
  puffs(ctx, [[x, y - r - 1.6, r * 0.95], [x - r + 0.6, y - r + 0.4, r * 0.85], [x + r - 0.6, y - r + 0.4, r * 0.85]], cols, SHADE[LOOK.tree]);
}

export function haystack(ctx, x, y) {
  const W = PAL.wheat, right = LOOK.tree === 'krone';
  for (let i = 0; i < 8; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((7 - i) / 8) ** 2)) * 5), yy = y - 8 + i;
    px(ctx, W[2], x - half, yy, half * 2 + 1, 1);
    const lit = Math.max(1, Math.round(half * 0.7));
    px(ctx, W[3], right ? x + half - lit + 1 : x - half, yy, i < 6 ? lit : 1, 1);
    px(ctx, W[1], right ? x - half : x + half - 1, yy, 2, 1);
    if (i === 7) px(ctx, W[1], x - half, yy, half * 2 + 1, 1);
  }
  px(ctx, W[0], x - 5, y - 4, 11, 1); px(ctx, W[1], x - 4, y - 4, 4, 1); // Strohband
}

export function rock(ctx, x, y, s = 3) {
  const S = PAL.stone, right = LOOK.tree === 'krone', d = right ? -1 : 1;
  for (let i = 0; i <= s + 1; i++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((s + 1 - i) / (s + 2)) ** 2)) * (s + 1)), yy = y - s - 1 + i;
    for (let xx = -half; xx <= half; xx++) {
      const l = -xx * d / (half + 1) + (s - i) / (s + 1);
      px(ctx, l > 0.75 ? S[0] : l > -0.1 ? S[1] : S[2], x + xx, yy);
    }
  }
}

// Berg mit klaren Flächen: Lichtseite, Schattenseite, Schneekappe und ein paar Rinnen
export function peak(ctx, x, y, h = 26, w = 15) {
  const [d, m, l, snow] = PAL.rock, right = LOOK.tree === 'krone', seed = h * 31 + w;
  const cap = LOOK.tree === 'krone' ? 0.3 : 0.38;
  for (let i = 0; i < h; i++) {
    const t = (i + 1) / h, wob = Math.round((hash(i >> 1, seed) % 3) - 1);
    const L = Math.max(0, Math.round(t * w + (i > 3 ? wob : 0))), R = Math.max(0, Math.round(t * w + (i > 3 ? Math.round((hash(i >> 1, seed + 9) % 3) - 1) : 0)));
    const foot = Math.max(0, i - h + 3); // unten abgerundet, damit der Berg im Boden steht
    const ridge = Math.round(Math.sin(i * 0.32 + seed) * 1.6 + i * (right ? -0.12 : 0.12)), yy = y - h + i;
    for (let xx = -L + foot * 2; xx <= R - foot * 2; xx++) {
      const lit = right ? xx > ridge : xx < ridge;
      const out = Math.abs(xx - ridge) / (w * t + 1);
      let c = lit ? l : m;
      if (!lit && out > 0.55) c = d;
      if (lit && out > 0.7) c = m;
      const line = h * cap + ((xx * 5 + seed) % 7 + 7) % 7 - 3 + (lit ? 1 : -1);
      if (i < line) c = lit ? snow : LOOK.tree === 'kugel' ? '#eeeaf6' : l;
      px(ctx, c, x + xx, yy);
    }
  }
}

// ---------- Wolke ----------
export function cloud(ctx, cx, cy, s, seed = 1) {
  const R = rng(seed), [hi, mid, lo] = LOOK.cloud, right = LOOK.tree === 'krone';
  const n = 4 + Math.floor(R() * 2), blobs = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    blobs.push([cx + t * s * 3, cy + s * 0.15, s * (0.5 + R() * 0.25) * (1 - Math.abs(t) * 0.5)]);
  }
  for (let i = 0; i < 3; i++) blobs.push([cx + (i - 1) * s * 0.75 + (R() - 0.5) * s * 0.4, cy - s * (0.35 + R() * 0.2), s * (0.5 + R() * 0.25)]);
  const base = cy + s * 0.55; // flache Unterseite
  for (let y = Math.floor(cy - s * 1.5); y <= base; y++) for (let x = Math.floor(cx - s * 2.6); x <= Math.ceil(cx + s * 2.6); x++) {
    let best = -9;
    for (const [bx, by, br] of blobs) {
      const dx = (x - bx) / br, dy = (y - by) / br;
      if (dx * dx + dy * dy > 1) continue;
      best = Math.max(best, -dy * 0.9 + dx * (right ? 0.4 : -0.35));
    }
    if (best < -8) continue;
    const g = (y - cy) / s;
    const v = best - Math.max(0, g) * 1.6;
    px(ctx, v > -0.15 ? hi : v > -0.85 ? mid : lo, x, y);
  }
}

// ---------- Boden ----------
// Ruhige Wiese: eine Grundfarbe mit wenigen großen, weich geformten Flecken (kein Punktmuster).
// G = Farben der Wiese als [r, g, b]
export function meadow(x, y, G) {
  const v = vnoise(x, y * 1.35, 38) * 0.68 + vnoise(x + 611, y * 1.3 + 97, 15) * 0.32;
  if (LOOK.id === 3) return v > 0.63 ? G[3] : v > 0.53 ? G[1] : G[0];
  return v > 0.6 ? G[1] : v < 0.33 ? G[0] : G[4];
}
// Wiesenfarben für meadow(): zwischen Grundfarbe und Fleck liegt eine Zwischenstufe
export function meadowColors(hexes) {
  const G = hexes.map(hexRgb), mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  if (LOOK.id === 3) return [G[0], mix(G[0], G[1], 0.7), G[2], mix(G[1], G[3], 0.35), G[1]];
  return [mix(G[0], G[1], 0.25), mix(G[1], G[3], 0.35), G[2], G[3], G[1]];
}
// Wasser: ruhige Fläche, tiefere Stellen etwas dunkler, wenige kurze Lichtstriche
export function waterTone(x, y, WA) {
  const h = hash(x >> 3, y);
  if (y % 7 === 0 && h % 7 === 0 && (x & 7) > (h >>> 5) % 4 && (x & 7) < 5 + (h >>> 8) % 3) return WA[2];
  return vnoise(x, y * 1.6, 26) > 0.6 ? WA[4] : WA[0];
}
// Grasbüschel in der Farbe des Looks
export function tuft(ctx, x, y, c, kind) {
  if (LOOK.tree === 'kugel') { px(ctx, c, x, y - 1, 1, 2); px(ctx, c, x + 2, y - 1, 1, 2); return; }
  px(ctx, c, x, y - 1, 1, 1); px(ctx, c, x + 1, y, 1, 1); px(ctx, c, x + 2, y - 1 - (kind & 1), 1, 1 + (kind & 1));
}
// Farben für Ufer und Wasser als [r, g, b]. sp = Farben der Jahreszeit (seasonPal)
export function bankPal(sp) {
  const rgb = a => a.map(hexRgb);
  const [d, m, l] = PAL.rock;
  // RO: Felsboden (Rand, Fläche, heller Fleck, dunkler Fleck)
  return { RO: rgb([mixHex(d, sp.grass[2], 0.25), mixHex(m, l, 0.25), mixHex(m, l, 0.6), mixHex(m, d, 0.25)]), WA: rgb(sp.water), SA: rgb(sp.sand || PAL.sand), EDGE: hexRgb(mixHex(sp.grass[2], sp.sand ? sp.sand[2] : PAL.sand[2], 0.35)) };
}
