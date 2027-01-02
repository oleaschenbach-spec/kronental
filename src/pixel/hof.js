// Pixel-Symbole für den Fürstenhof (9 × 9 im 11 × 11 großen Bild, mit dunklem Umriss wie S.icon)
import { px, sprite, cv, hash } from './core.js';
import { PAL, house, figure, flag, horse, logs, brickstack, woolbale, sacks, rock, nugget, bush } from './sprites.js';
import { wareHeap, wareIcon } from './werk.js';

export const HOF_ICONS = new Set(['taler', 'leute', 'laden', 'stufe', 'hunger', 'korb', 'karren', 'hand', 'bett', 'uhr']);

export function icon(name, size = 9) {
  return sprite(size + 2, size + 2, g => {
    const o = 1;
    switch (name) {
      case 'taler': {
        // Silbermünze mit kleiner Krone
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4);
          if (d > 4.4) continue;
          px(g, d > 3.4 ? (x + y < 8 ? '#f4f6fa' : '#8a94a8') : x + y < 7 ? '#dfe4ee' : '#b8c0d0', o + x, o + y);
        }
        px(g, '#f0b42c', o + 2, o + 4, 5, 2); px(g, '#f0b42c', o + 2, o + 3, 1, 1); px(g, '#f0b42c', o + 4, o + 2, 1, 2); px(g, '#f0b42c', o + 6, o + 3, 1, 1);
        px(g, '#ffe27a', o + 2, o + 4, 2, 1);
        break;
      }
      case 'leute':
        // zwei Einwohner (blaues und rotes Hemd)
        for (const [x, c, d] of [[0, '#3e64d0', '#2a4a90'], [4, '#d8463a', '#a8302a']]) {
          px(g, '#f2c79a', o + x + 1, o + 1, 3, 3); px(g, '#6a3e1e', o + x + 1, o + 1, 3, 1);
          px(g, c, o + x, o + 4, 5, 3); px(g, d, o + x + 4, o + 4, 1, 3);
          px(g, '#4a2c14', o + x + 1, o + 7, 1, 2); px(g, '#4a2c14', o + x + 3, o + 7, 1, 2);
        }
        break;
      case 'laden':
        // Marktstand mit gestreiftem Dach
        for (let x = 0; x < 9; x++) px(g, x % 2 ? '#fff4d6' : '#c8453a', o + x, o, 1, 3);
        px(g, '#a8302a', o, o + 3, 9, 1);
        px(g, '#8a5a32', o + 1, o + 4, 1, 5); px(g, '#8a5a32', o + 7, o + 4, 1, 5);
        px(g, '#c08548', o, o + 6, 9, 2); px(g, '#e6b072', o, o + 6, 9, 1);
        px(g, '#f0b42c', o + 2, o + 5, 2, 1); px(g, '#4f9a3a', o + 5, o + 5, 2, 1);
        break;
      case 'stufe':
        // Pfeil nach oben (ausbauen)
        for (let y = 0; y < 4; y++) px(g, '#4f9a3a', o + 4 - y, o + y, y * 2 + 1, 1);
        px(g, '#7ccf5a', o + 4, o, 1, 1);
        px(g, '#4f9a3a', o + 3, o + 4, 3, 5); px(g, '#7ccf5a', o + 3, o + 4, 1, 5);
        break;
      case 'hunger':
        // leere Schüssel
        px(g, '#8a5a32', o, o + 4, 9, 2); px(g, '#c08548', o + 1, o + 6, 7, 1); px(g, '#8a5a32', o + 2, o + 7, 5, 1);
        px(g, '#e6b072', o, o + 4, 9, 1); px(g, '#4a2c14', o + 1, o + 3, 7, 1);
        break;
      case 'korb':
        // geflochtener Korb mit Henkel
        px(g, '#8a5a32', o + 2, o, 5, 1); px(g, '#8a5a32', o + 1, o + 1, 1, 3); px(g, '#8a5a32', o + 7, o + 1, 1, 3);
        px(g, '#c08548', o, o + 4, 9, 4); px(g, '#8a5a32', o + 1, o + 8, 7, 1);
        for (let x = 0; x < 9; x++) px(g, x % 2 ? '#e6b072' : '#a8703a', o + x, o + 5, 1, 1);
        for (let x = 0; x < 9; x++) px(g, x % 2 ? '#a8703a' : '#e6b072', o + x, o + 7, 1, 1);
        px(g, '#e6b072', o, o + 4, 9, 1);
        break;
      case 'karren':
        // Marktkarren mit Säcken
        px(g, '#f2e2b8', o + 1, o + 1, 3, 3); px(g, '#d8c08a', o + 3, o + 2, 1, 2);
        px(g, '#4f9a3a', o + 4, o + 2, 3, 2); px(g, '#7ccf5a', o + 4, o + 2, 1, 1);
        px(g, '#c08548', o, o + 4, 8, 2); px(g, '#8a5a32', o, o + 5, 8, 1); px(g, '#8a5a32', o + 7, o + 3, 2, 1);
        px(g, '#4a2c14', o + 1, o + 6, 3, 3); px(g, '#c8c4bc', o + 2, o + 7, 1, 1);
        px(g, '#4a2c14', o + 5, o + 6, 3, 3); px(g, '#c8c4bc', o + 6, o + 7, 1, 1);
        break;
      case 'hand':
        // helfende Hand (Mithelfen)
        px(g, '#f2c79a', o + 1, o + 1, 1, 4); px(g, '#f2c79a', o + 3, o, 1, 5); px(g, '#f2c79a', o + 5, o, 1, 5); px(g, '#f2c79a', o + 7, o + 1, 1, 5);
        px(g, '#f2c79a', o + 1, o + 4, 7, 4); px(g, '#d89a6a', o + 2, o + 7, 6, 1); px(g, '#d89a6a', o + 7, o + 5, 1, 2);
        px(g, '#3e64d0', o + 2, o + 8, 6, 1);
        break;
      case 'bett':
        // Bett mit Mond (schlafen gehen)
        px(g, '#8a5a32', o, o + 3, 1, 6); px(g, '#8a5a32', o + 8, o + 5, 1, 4);
        px(g, '#fff4d6', o + 1, o + 4, 2, 2); px(g, '#3e64d0', o + 3, o + 5, 5, 2); px(g, '#6a8ae0', o + 3, o + 5, 5, 1);
        px(g, '#c08548', o + 1, o + 7, 7, 1);
        px(g, '#ffe27a', o + 5, o, 3, 1); px(g, '#ffe27a', o + 6, o + 1, 2, 1); px(g, '#ffe27a', o + 5, o + 2, 3, 1);
        break;
      case 'uhr':
        // Sanduhr
        px(g, '#8a5a32', o + 1, o, 7, 1); px(g, '#8a5a32', o + 1, o + 8, 7, 1);
        px(g, '#dfe8f0', o + 2, o + 1, 5, 2); px(g, '#dfe8f0', o + 3, o + 3, 3, 1); px(g, '#dfe8f0', o + 4, o + 4, 1, 1);
        px(g, '#dfe8f0', o + 3, o + 5, 3, 1); px(g, '#dfe8f0', o + 2, o + 6, 5, 2);
        px(g, '#f0b42c', o + 3, o + 2, 3, 1); px(g, '#f0b42c', o + 4, o + 4, 1, 2); px(g, '#f0b42c', o + 2, o + 7, 5, 1); px(g, '#f0b42c', o + 3, o + 6, 3, 1);
        break;
      default: break;
    }
  });
}

// ---------- Marktkarren: Bild mit Lager (links) und beladenem Karren (rechts), 144 × 44 ----------
// stock / cart: Menge je Rohstoff. Je mehr, desto größer der Haufen (höchstens 4 Stück je Rohstoff).
const PILE = {
  holz: (o, x, y) => logs(o, x, y), lehm: (o, x, y) => brickstack(o, x, y), wolle: (o, x, y) => woolbale(o, x, y),
  getreide: (o, x, y) => sacks(o, x, y), erz: (o, x, y) => { rock(o, x + 3, y, 2); rock(o, x + 7, y, 1); }, gold: (o, x, y) => { nugget(o, x, y); nugget(o, x + 4, y); },
};
const pieces = n => (n <= 0 ? 0 : n < 10 ? 1 : n < 25 ? 2 : n < 50 ? 3 : 4);
const heap = (o, r, x, y) => (PILE[r] ? PILE[r](o, x, y) : wareHeap(o, r, x, y));
// Die größten Haufen zuerst (es passt nicht alles ins Bild)
const biggest = (m, n) => Object.entries(m).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]);
export function cartScene(stock, cart) {
  const W = 144, H = 44;
  const [c, g] = cv(W, H);
  // Wiese und Weg
  const G = PAL.grass;
  px(g, G[0], 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = hash(x, y * 5) % 41; if (v === 0) px(g, G[1], x, y); else if (v === 1) px(g, G[3], x, y); else if (v === 2) px(g, G[2], x, y); }
  px(g, PAL.sand[1], 0, 34, W, 8); px(g, PAL.sand[0], 0, 35, W, 6);
  for (let x = 0; x < W; x += 5) px(g, PAL.sand[2], x + (hash(x, 3) % 3), 36 + (hash(x, 4) % 4), 2, 1);
  const art = sprite(W, H, o => {
    // Lager links
    house(o, 3, 30, PAL.roofs.brown, { w: 22, wh: 10, rh: 9 });
    bush(o, 32, 30, PAL.leaf, 2);
    // Ware im Lager (vor dem Haus)
    let lx = 2;
    for (const r of biggest(stock, 5)) {
      for (let i = 0; i < Math.min(2, pieces(stock[r])); i++) heap(o, r, lx, 38 - i * 3);
      lx += 9;
    }
    // Pferd und Karren rechts
    horse(o, 133, 38);
    px(o, PAL.wood[2], 112, 31, 16, 1);
    // Karrenkasten
    px(o, PAL.wood[1], 66, 24, 48, 8); px(o, PAL.wood[0], 66, 24, 48, 2); px(o, PAL.wood[2], 66, 30, 48, 2);
    for (let x = 70; x < 112; x += 8) px(o, PAL.wood[2], x, 26, 1, 4);
    px(o, PAL.wood[2], 64, 20, 2, 12); px(o, PAL.wood[2], 114, 20, 2, 12);
    // Räder
    for (const wx of [74, 104]) {
      px(o, '#4a2c14', wx - 5, 31, 11, 11); px(o, PAL.wood[1], wx - 4, 32, 9, 9); px(o, '#4a2c14', wx - 2, 34, 5, 5);
      px(o, PAL.wood[0], wx - 1, 35, 3, 3); px(o, '#4a2c14', wx, 32, 1, 9); px(o, '#4a2c14', wx - 4, 36, 9, 1);
    }
    // Ware auf dem Karren (nebeneinander, Haufen wachsen nach oben)
    let cx = 68;
    for (const r of biggest(cart, 4)) {
      const n = pieces(cart[r]);
      for (let i = 0; i < n; i++) heap(o, r, cx + (i % 2) * 2, 24 - i * 3);
      cx += 11;
    }
    // Händler neben dem Karren
    figure(o, 56, 40, { robe: '#3e8a3a', robeD: '#2a6a28', hat: 'cap', hatC: '#8a5a32', belt: '#6a3e1e' });
  });
  g.drawImage(art, 0, 0);
  return c;
}

// Sturm über dem Tal (Bild im Ereignis-Fenster)
export function stormPic() {
  const W = 90, H = 44, [c, g] = cv(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(g, y < 30 ? ['#5a6478', '#667088', '#727c94'][Math.min(2, Math.floor(y / 11))] : hash(x, y) % 7 === 0 ? '#3a7a32' : '#479a3a', x, y);
  // Matschweg mit Pfützen
  for (let y = 33; y < 41; y++) px(g, y === 33 || y === 40 ? '#5a3e26' : '#7a5636', 0, y, W, 1);
  for (const [x, w] of [[10, 9], [36, 12], [66, 8]]) { px(g, '#8ab0d0', x, 36, w, 2); px(g, '#c8e0f0', x + 1, 36, 3, 1); }
  g.drawImage(sprite(W, H, s => {
    house(s, 14, 32, PAL.roofs.red, { w: 13 });
    // Baum, der sich im Wind biegt
    for (let i = 0; i < 9; i++) px(s, PAL.trunk, 62 + (i > 5 ? 2 : i > 2 ? 1 : 0), 31 - i, 2, 1);
    for (const [x, y, w] of [[60, 16, 14], [62, 13, 15], [65, 19, 13], [66, 10, 9]]) { px(s, PAL.leaf[1], x, y, w, 4); px(s, PAL.leaf[2], x, y, w - 4, 1); }
    // dunkle Wolken
    for (const [x, y, w] of [[2, 2, 26], [8, 0, 14], [34, 4, 30], [40, 1, 16], [70, 1, 18]]) { px(s, '#3a4256', x, y, w, 5); px(s, '#4e586e', x, y, w - 5, 2); }
  }), 0, 0);
  for (let i = 0; i < 70; i++) { const x = hash(i, 5) % W, y = 7 + hash(i, 9) % 34; px(g, '#c8dcf0', x, y); px(g, '#a0b8d4', x - 1, y + 1); px(g, '#a0b8d4', x - 2, y + 2); }
  px(g, '#ffe680', 52, 9, 2, 4); px(g, '#ffe680', 50, 13, 3, 2); px(g, '#ffe680', 50, 15, 1, 5);
  for (const [x, y] of [[44, 24], [80, 28], [33, 20]]) { px(g, '#dc9c1e', x, y, 2, 1); px(g, '#b0700c', x + 2, y + 1); }
  return c;
}

// ---------- Besuch im Tal (Bilder für die Ereignisse, 90 × 44) ----------
function hofScene(draw, over) {
  const W = 90, H = 44, [c, g] = cv(W, H), G = PAL.grass;
  px(g, G[0], 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = hash(x + 3, y * 7) % 37; if (v < 3) px(g, G[v === 0 ? 1 : v === 1 ? 3 : 2], x, y); }
  px(g, PAL.sand[1], 0, 33, W, 8); px(g, PAL.sand[0], 0, 34, W, 6);
  for (let x = 0; x < W; x += 5) px(g, PAL.sand[2], x + (hash(x, 3) % 3), 35 + (hash(x, 4) % 4), 2, 1);
  g.drawImage(sprite(W, H, draw), 0, 0);
  over?.(g);
  return c;
}
// Der Wandergeselle mit Hut, Wanderstab und Bündel vor einem Haus
export const gesellPic = () => hofScene(o => {
  house(o, 8, 31, PAL.roofs.red, { w: 18, wh: 9, rh: 9 }); house(o, 68, 29, PAL.roofs.blue, { w: 14 }); bush(o, 34, 30, PAL.leaf, 2);
  px(o, '#8a5a32', 55, 16, 1, 22); px(o, '#c08548', 55, 16, 1, 9);
  px(o, '#e8443a', 41, 24, 6, 5); px(o, '#ff8a78', 41, 24, 4, 1); px(o, '#a82a22', 45, 25, 2, 4); px(o, '#f4e8c8', 43, 22, 2, 2);
  figure(o, 50, 38, { robe: '#4a3a34', robeD: '#2e2420', belt: '#f4c22a', hat: 'cap', hatC: '#2a2230', feather: '#e8443a' });
  px(o, '#2a2230', 46, 24, 9, 1);
});
// Zwei Nachbarn, die sich streiten
export const streitPic = () => hofScene(o => {
  house(o, 5, 31, PAL.roofs.red, { w: 17, wh: 9, rh: 9 }); house(o, 67, 31, PAL.roofs.blue, { w: 17, wh: 9, rh: 9, door: 3 });
  figure(o, 36, 38, { robe: '#c8453a', robeD: '#8e2a22', apron: '#f4ecd8', hair: '#6a3e1e' });
  figure(o, 54, 38, { robe: '#3e64d0', robeD: '#2a46a0', apron: '#f4ecd8', hair: '#e0b050' });
  px(o, '#f2c49c', 40, 28, 4, 1); px(o, '#f2c49c', 47, 28, 4, 1);
}, g => { for (const [x, y] of [[40, 15], [47, 13], [54, 16]]) { px(g, '#4a2c14', x - 1, y - 1, 4, 8); px(g, '#ffd84a', x, y, 2, 4); px(g, '#ffd84a', x, y + 5, 2, 1); } });
// Der Prüfer des Königs mit Federhut und Schriftrolle, daneben die Ware auf einem Samttisch
export const prueferPic = good => hofScene(o => {
  flag(o, 12, 10, '#3e64d0'); px(o, PAL.wood[2], 12, 18, 1, 16); house(o, 66, 30, PAL.roofs.blue, { w: 16, wh: 9, rh: 9 });
  figure(o, 32, 38, { robe: '#6a3a8a', robeD: '#4a2468', belt: '#ffd84a', hat: 'cap', hatC: '#6a3a8a', feather: '#ffffff' });
  px(o, '#fff8e8', 36, 29, 6, 7); px(o, '#c8b898', 36, 29, 6, 1); px(o, '#a89878', 37, 31, 4, 1); px(o, '#a89878', 37, 33, 3, 1); px(o, '#d8463a', 40, 35, 2, 2);
  px(o, '#8a2e54', 47, 32, 15, 3); px(o, '#b8487a', 47, 32, 15, 1); px(o, PAL.wood[2], 48, 35, 1, 4); px(o, PAL.wood[2], 60, 35, 1, 4);
}, g => g.drawImage(wareIcon(good), 49, 21));
