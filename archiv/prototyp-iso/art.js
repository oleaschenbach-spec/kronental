// Platzhalter-Pixel-Art, direkt im Code gezeichnet.
// Bodenkacheln: 32x16 Raute. Objekte: 32x48, Boden-Raute ab y=28 (Mitte bei y=36).
import { CARDS } from './data/cards.js';

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
const P = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const hw = r => (r < 8 ? (r + 1) * 2 : (16 - r) * 2);
const inDiamond = (x, y) => Math.abs(x - 15.5) / 16 + Math.abs(y - 7.5) / 8 <= 0.82;

function diamond(ctx, top, c, inset = 0) {
  for (let r = 0; r < 16; r++) {
    const h = hw(r) - inset;
    if (h > 0) P(ctx, c, 16 - h, top + r, h * 2, 1);
  }
}
function diamondEdge(ctx, top, c) {
  for (let r = 0; r < 16; r++) { const h = hw(r); P(ctx, c, 16 - h, top + r); P(ctx, c, 15 + h, top + r); }
}
function speckle(ctx, top, colors, n, rand) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rand() * 32), y = Math.floor(rand() * 16);
    if (inDiamond(x, y)) P(ctx, colors[i % colors.length], x, top + y);
  }
}
function shade(hex, f = 0.75) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}
function tree(ctx, cx, by, h, dark = '#2f6b3a', light = '#4c8a45') {
  P(ctx, '#5a3a22', cx - 1, by - 3, 2, 3);
  for (let i = 0; i < h; i++) {
    const w = 1 + Math.floor(i * 0.45);
    const y = by - 3 - h + i;
    P(ctx, dark, cx - w, y, w * 2, 1);
    P(ctx, light, cx - w, y, Math.max(1, w - 1), 1);
  }
}
function house(ctx, cx, by, w, h, wall, wallD, roof, roofD) {
  P(ctx, wall, cx - w, by - h, w, h);
  P(ctx, wallD, cx, by - h, w, h);
  for (let i = 0; i <= w; i++) {
    const y = by - h - 1 - i;
    P(ctx, roof, cx - w - 1 + i, y, w + 1 - i, 1);
    P(ctx, roofD, cx, y, w + 1 - i, 1);
  }
  P(ctx, '#5a3a22', cx + Math.floor(w / 2) - 1, by - 3, 2, 3);
  if (w >= 4) P(ctx, '#ffd96b', cx - w + 1, by - h + 2, 2, 2);
}
function mound(ctx, cx, cy, r, c, cl) {
  for (let dy = 0; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    P(ctx, c, cx - half, cy - dy, half * 2, 1);
    P(ctx, cl, cx - half, cy - dy, Math.max(1, half - 1), 1);
  }
}
function peak(ctx, cx, by, h) {
  for (let i = 0; i < h; i++) {
    const w = Math.floor(i * 0.7) + 1;
    const y = by - h + i;
    P(ctx, i < 3 ? '#f4f6f8' : '#a3acb5', cx - w, y, w, 1);
    P(ctx, i < 3 ? '#d6dbe0' : '#7c8590', cx, y, w, 1);
  }
}
function sheep(ctx, x, y) {
  P(ctx, '#f4f1e8', x, y, 4, 3);
  P(ctx, '#d9d4c5', x, y + 2, 4, 1);
  P(ctx, '#3b3b3b', x + 4, y, 2, 2);
  P(ctx, '#3b3b3b', x, y + 3); P(ctx, '#3b3b3b', x + 3, y + 3);
}

function make(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  t.refresh();
}
const obj = (scene, key, draw) => make(scene, key, 32, 48, draw);
const G0 = 28; // Oberkante der Objekt-Bodenraute

export function makeTextures(scene) {
  // ---- Boden ----
  for (let v = 0; v < 3; v++) {
    make(scene, 'grass' + v, 32, 20, ctx => {
      diamond(ctx, 4, '#7a5a3a');
      diamond(ctx, 2, '#5c8f45');
      diamond(ctx, 0, '#79b85f');
      speckle(ctx, 0, ['#8cc96f', '#6aa553'], 14 + v * 5, rng(11 + v));
      if (v === 2) speckle(ctx, 0, ['#fff2a8', '#f6b8cc', '#ffffff'], 6, rng(99));
    });
  }
  make(scene, 'border', 32, 20, ctx => {
    diamond(ctx, 4, '#5d4430');
    diamond(ctx, 0, '#4f8a49');
    speckle(ctx, 0, ['#5e9a52', '#447d40'], 18, rng(5));
  });
  make(scene, 'hl', 32, 16, ctx => {
    ctx.globalAlpha = 0.5; diamond(ctx, 0, '#fff3a0'); ctx.globalAlpha = 1; diamondEdge(ctx, 0, '#fffbe0');
  });
  make(scene, 'pip_on', 3, 3, ctx => { P(ctx, '#7a5a10', 0, 0, 3, 3); P(ctx, '#ffd84a', 0, 0, 2, 2); });
  make(scene, 'pip_off', 3, 3, ctx => { P(ctx, 'rgba(40,30,20,0.5)', 0, 0, 3, 3); });

  // ---- Deko am Rand ----
  obj(scene, 'deco_tree', ctx => { tree(ctx, 16, 40, 16, '#2b5f35', '#3f7c40'); });
  obj(scene, 'deco_tree2', ctx => { tree(ctx, 11, 38, 12, '#2b5f35', '#3f7c40'); tree(ctx, 21, 42, 14, '#2f6b3a', '#4c8a45'); });
  obj(scene, 'deco_bush', ctx => { mound(ctx, 16, 40, 4, '#3f7c40', '#5a9a50'); P(ctx, '#f6b8cc', 14, 37); P(ctx, '#f6b8cc', 18, 38); });
  obj(scene, 'deco_rock', ctx => { mound(ctx, 16, 40, 3, '#8a8f94', '#b5babf'); tree(ctx, 23, 41, 9); });

  // ---- Straße, Siedlung, Stadt ----
  obj(scene, 'obj_road', ctx => {
    diamond(ctx, G0, '#c9a26b', 4);
    speckle(ctx, G0, ['#a8865a', '#e0c08a'], 14, rng(21));
  });
  obj(scene, 'obj_settlement', ctx => {
    diamond(ctx, G0, '#c9a26b', 8);
    house(ctx, 11, 39, 5, 6, '#f1e2c0', '#d8c49c', '#c8553d', '#a33f2c');
    house(ctx, 21, 43, 5, 5, '#f1e2c0', '#d8c49c', '#d9773a', '#b25d28');
    P(ctx, '#8b6a45', 4, 44, 6, 1); P(ctx, '#8b6a45', 4, 43); P(ctx, '#8b6a45', 9, 43);
  });
  obj(scene, 'obj_city', ctx => {
    diamond(ctx, G0, '#b9b3a6', 2);
    house(ctx, 16, 33, 5, 9, '#e6dccb', '#cbbfa9', '#c8553d', '#a33f2c');
    house(ctx, 10, 38, 4, 5, '#efe2c4', '#d6c7a3', '#3f6fb5', '#2f5590');
    house(ctx, 22, 38, 4, 6, '#efe2c4', '#d6c7a3', '#3f6fb5', '#2f5590');
    P(ctx, '#c4beb1', 4, 40, 12, 5); P(ctx, '#a7a194', 16, 40, 12, 5);
    for (let x = 4; x < 28; x += 2) P(ctx, '#c4beb1', x, 39);
    P(ctx, '#cfc9bc', 2, 33, 4, 12); P(ctx, '#b0aa9d', 4, 33, 2, 12); P(ctx, '#c8553d', 1, 31, 6, 2);
    P(ctx, '#cfc9bc', 26, 33, 4, 12); P(ctx, '#b0aa9d', 28, 33, 2, 12); P(ctx, '#c8553d', 25, 31, 6, 2);
    P(ctx, '#5a3a22', 15, 42, 3, 3);
    P(ctx, '#ffd84a', 16, 21, 1, 2); P(ctx, '#ffd84a', 17, 21);
  });

  // ---- Landschaften ----
  obj(scene, 'land_holz', ctx => {
    diamond(ctx, G0, '#5f9e4f');
    tree(ctx, 9, 39, 11); tree(ctx, 23, 39, 12); tree(ctx, 16, 45, 13);
  });
  obj(scene, 'land_lehm', ctx => {
    diamond(ctx, G0, '#c98a55');
    speckle(ctx, G0, ['#b5764a', '#dba06a'], 16, rng(31));
    mound(ctx, 10, 38, 5, '#a8643a', '#c27a4a'); mound(ctx, 21, 40, 6, '#a8643a', '#c27a4a');
    for (let r = 0; r < 3; r++) P(ctx, r % 2 ? '#8e3a28' : '#a8452f', 14 + (r % 2), 42 + r, 6, 1);
  });
  obj(scene, 'land_wolle', ctx => {
    diamond(ctx, G0, '#9ad26e');
    speckle(ctx, G0, ['#b2e08a', '#86c060'], 14, rng(41));
    for (let i = 0; i < 6; i++) P(ctx, '#8b6a45', 4 + i * 2, 36 - i, 1, 3);
    sheep(ctx, 9, 37); sheep(ctx, 19, 34); sheep(ctx, 16, 41);
  });
  obj(scene, 'land_getreide', ctx => {
    diamond(ctx, G0, '#e3c35a');
    for (let r = 1; r < 16; r += 3) { const h = hw(r) - 3; if (h > 0) P(ctx, '#c9a53e', 16 - h, G0 + r, h * 2, 1); }
    speckle(ctx, G0, ['#f3dc84'], 12, rng(51));
    P(ctx, '#8b6a45', 22, 32, 1, 7); P(ctx, '#8b6a45', 20, 34, 5, 1); P(ctx, '#e7d0a0', 21, 30, 3, 2);
  });
  obj(scene, 'land_erz', ctx => {
    diamond(ctx, G0, '#8f9a8c');
    peak(ctx, 11, 40, 14); peak(ctx, 21, 42, 12); peak(ctx, 16, 45, 8);
  });
  obj(scene, 'land_gold', ctx => {
    diamond(ctx, G0, '#7fbf62');
    for (let r = 0; r < 16; r++) {
      for (let k = 0; k < 6; k++) {
        const x = Math.round(4 + r * 1.5 + k);
        if (inDiamond(x, r)) P(ctx, k === 0 || k === 5 ? '#3d86bd' : '#5fb3e6', x, G0 + r);
      }
    }
    speckle(ctx, G0, ['#ffd84a', '#fff3a0'], 40, rng(61));
  });

  // ---- Ausbauten ----
  for (const [id, card] of Object.entries(CARDS)) {
    obj(scene, 'bld_' + id, ctx => drawBuilding(ctx, id, card));
  }
}

function drawBuilding(ctx, id, card) {
  diamond(ctx, G0, '#86c066');
  const wall = '#efe2c4', wallD = '#d6c7a3';
  const roofs = { saegewerk: '#8b5a2b', ziegelei: '#b5492f', weberei: '#c98bbf', muehle: '#e0b84c', giesserei: '#555c66', kloster: '#6b6f78' };
  if (card.strength !== undefined) {
    // Ritter: kleines Zelt und eine Figur mit Banner
    P(ctx, '#f1e2c0', 6, 36, 8, 1);
    for (let i = 0; i < 6; i++) { P(ctx, card.banner, 10 - i, 31 + i, i + 1, 1); P(ctx, shade(card.banner), 10, 31 + i, i + 1, 1); }
    P(ctx, '#3b3b3b', 18, 42, 1, 3); P(ctx, '#3b3b3b', 21, 42, 1, 3);
    P(ctx, '#b8c0c8', 17, 36, 6, 6); P(ctx, '#8d96a0', 20, 36, 3, 6);
    P(ctx, '#d8dee4', 18, 32, 4, 4); P(ctx, '#3b3b3b', 19, 33, 3, 1);
    P(ctx, '#5a3a22', 24, 26, 1, 18);
    P(ctx, card.banner, 25, 26, 5, 4); P(ctx, shade(card.banner), 25, 29, 5, 1);
    return;
  }
  switch (id) {
    case 'lager':
      for (let x = 5; x < 28; x += 2) P(ctx, x % 4 ? '#8b5a2b' : '#a87040', x, 38 - Math.abs(x - 16) / 3, 2, 7);
      house(ctx, 16, 41, 4, 3, '#e8d9b0', '#cdbd92', '#a87040', '#8b5a2b');
      return;
    case 'markt':
      P(ctx, '#8b5a2b', 8, 38, 16, 5); P(ctx, '#6b4423', 16, 38, 8, 5);
      for (let i = 0; i < 8; i++) P(ctx, i % 2 ? '#ffffff' : '#c8553d', 7 + i * 2, 33, 2, 4);
      P(ctx, '#e3c35a', 10, 37, 2, 1); P(ctx, '#7fbf62', 13, 37, 2, 1); P(ctx, '#c8553d', 19, 37, 2, 1);
      return;
    case 'handelshaus':
      house(ctx, 15, 43, 6, 11, wall, wallD, '#2f8a5a', '#236b45');
      P(ctx, '#a87040', 23, 40, 4, 4); P(ctx, '#8b5a2b', 25, 40, 2, 4);
      return;
    case 'rathaus':
      house(ctx, 16, 43, 8, 9, wall, wallD, '#3f6fb5', '#2f5590');
      P(ctx, '#ffffff', 15, 27, 3, 3); P(ctx, '#3b3b3b', 16, 28);
      return;
    case 'kapelle':
      house(ctx, 13, 43, 6, 7, '#f6f3ea', '#ddd8cc', '#8a5a3a', '#6b4423');
      P(ctx, '#f6f3ea', 20, 27, 5, 16); P(ctx, '#ddd8cc', 22, 27, 3, 16);
      for (let i = 0; i < 4; i++) P(ctx, '#8a5a3a', 22 - i, 23 + i, i * 2 + 1, 1);
      P(ctx, '#ffd84a', 21, 31, 2, 2);
      return;
    default: {
      const roof = roofs[id] || '#8b5a2b';
      house(ctx, 14, 43, 7, 7, wall, wallD, roof, shade(roof));
      if (id === 'muehle') {
        for (let i = -5; i <= 5; i++) { P(ctx, '#f3ead6', 24 + i, 30 + i); P(ctx, '#f3ead6', 24 + i, 30 - i); }
        P(ctx, '#8b5a2b', 23, 29, 3, 3);
      } else if (id === 'saegewerk') {
        for (let i = 0; i < 3; i++) P(ctx, i % 2 ? '#a87040' : '#8b5a2b', 21, 40 + i, 8, 1);
      } else if (id === 'ziegelei') {
        for (let i = 0; i < 3; i++) P(ctx, '#a8452f', 22 + (i % 2), 40 + i, 6, 1);
        P(ctx, '#555c66', 9, 28, 3, 6);
      } else if (id === 'weberei') {
        P(ctx, '#f4f1e8', 22, 40, 5, 3); P(ctx, '#d9d4c5', 22, 42, 5, 1);
      } else if (id === 'giesserei') {
        P(ctx, '#555c66', 18, 26, 3, 9); P(ctx, '#c9ccd1', 17, 23, 3, 2); P(ctx, '#dfe2e6', 19, 21, 3, 2);
      } else if (id === 'kloster') {
        P(ctx, '#d9d4c8', 21, 28, 5, 15); P(ctx, '#bdb7aa', 23, 28, 3, 15);
        for (let i = 0; i < 4; i++) P(ctx, '#6b6f78', 23 - i, 24 + i, i * 2 + 1, 1);
        P(ctx, '#ffd84a', 22, 31, 2, 2);
      }
    }
  }
}
