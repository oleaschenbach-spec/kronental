// Vorschau (noch nicht im Spiel): alles für den Flussbau. Flöße mit Waren, Stege mit Ladekran, Brücken,
// Wasserrad, Weiche und Handelsschiff. Fußpunkt jeweils unten in der Mitte (siehe bild()).
import { px, sprite, cv, hash } from '../../src/pixel/core.js';
import { PAL, lookCache } from '../../src/pixel/look.js';
import * as S from '../../src/pixel/sprites.js';

const cached = lookCache();
const H = PAL.wood, STEIN = PAL.stone;
// Bild mit Ankerpunkt: { img, ax, ay }
const bild = (k, w, h, ax, ay, draw, umriss) => cached(k, () => ({ img: sprite(w, h, draw, umriss), ax, ay }));

// ---------- Ladung ----------
// x, y = Mitte unten, etwa 14 breit und 9 hoch
export function ladung(o, was, x, y) {
  switch (was) {
    case 'holz': // Stämme von vorn: Rinde außen, helles Holz mit Ring innen
      for (const [dx, dy] of [[-7, 0], [-2, 0], [3, 0], [-5, -4], [0, -4]]) { px(o, '#7c4828', x + dx, y + dy - 4, 5, 5); px(o, '#f0c488', x + dx + 1, y + dy - 3, 3, 3); px(o, '#fff0c8', x + dx + 2, y + dy - 3, 2, 1); px(o, '#c08850', x + dx + 2, y + dy - 2, 1, 1); }
      break;
    case 'bretter':
      for (let i = 0; i < 4; i++) { px(o, i % 2 ? '#f0c480' : '#ffe0a4', x - 7 + (i % 2), y - 1 - i * 2, 14, 2); px(o, '#b8824a', x - 7 + (i % 2), y - i * 2, 14, 1); }
      for (const dx of [-4, 4]) px(o, '#c8453a', x + dx, y - 7, 1, 8);
      break;
    case 'getreide': case 'mehl': {
      const [a, b, c] = was === 'mehl' ? ['#f4ead4', '#ffffff', '#c8b48e'] : ['#e8b03c', '#ffe88a', '#a8701e'];
      for (const [dx, dy] of [[-7, 0], [-1, 0], [-4, -4]]) { px(o, a, x + dx, y + dy - 4, 6, 5); px(o, b, x + dx + 2, y + dy - 4, 3, 2); px(o, c, x + dx, y + dy, 6, 1); px(o, c, x + dx, y + dy - 3, 1, 3); px(o, was === 'mehl' ? '#c84a32' : '#fff6c0', x + dx + 2, y + dy - 5, 2, 1); }
      break;
    }
    case 'moebel': // Schrank und Stuhl
      px(o, '#a8683a', x - 7, y - 9, 7, 10); px(o, '#e4ac6c', x - 6, y - 8, 5, 4); px(o, '#e4ac6c', x - 6, y - 3, 5, 3); px(o, '#ffd84a', x - 4, y - 5, 1, 1); px(o, '#6c3e26', x - 7, y - 4, 7, 1);
      px(o, '#c08548', x + 2, y - 7, 1, 8); px(o, '#c08548', x + 6, y - 3, 1, 4); px(o, '#f0c488', x + 2, y - 3, 5, 1); px(o, '#e0a868', x + 3, y - 7, 2, 3);
      break;
    case 'ziegel':
      for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { px(o, '#c8503a', x - 7 + i * 5 + (r & 1), y - r * 2 - 1, 4, 2); px(o, '#f89a72', x - 7 + i * 5 + (r & 1), y - r * 2 - 1, 3, 1); }
      break;
    case 'fass':
      for (const dx of [-7, 0]) { px(o, '#a0602f', x + dx, y - 7, 6, 8); px(o, '#e0a866', x + dx + 3, y - 7, 2, 8); px(o, '#544450', x + dx, y - 6, 6, 1); px(o, '#544450', x + dx, y - 1, 6, 1); }
      break;
    case 'erz':
      for (const [dx, dy, w] of [[-7, 0, 7], [0, 0, 7], [-4, -4, 7]]) { px(o, '#666a82', x + dx, y + dy - 3, w, 4); px(o, '#a4a8bc', x + dx + 2, y + dy - 3, w - 3, 2); px(o, '#e8ecf8', x + dx + 4, y + dy - 3, 2, 1); }
      break;
    case 'wolle':
      for (const [dx, dy] of [[-7, 0], [0, 0], [-4, -4]]) { px(o, '#fff8ec', x + dx, y + dy - 4, 7, 5); px(o, '#d8c8b8', x + dx, y + dy, 7, 1); px(o, '#d8c8b8', x + dx, y + dy - 3, 1, 3); px(o, '#c84a5a', x + dx + 3, y + dy - 4, 1, 5); }
      break;
    case 'brot':
      px(o, '#9c6236', x - 7, y - 3, 14, 4); px(o, '#d8a066', x - 7, y - 3, 14, 1); px(o, '#6c3e26', x - 7, y - 1, 14, 1);
      for (const dx of [-6, -2, 2]) { px(o, '#c87c30', x + dx, y - 6, 4, 3); px(o, '#fcd08a', x + dx + 1, y - 6, 3, 1); }
      break;
  }
}
const WIMPEL = { holz: '#4f9a3a', bretter: '#e0a040', getreide: '#ffd84a', mehl: '#ffffff', moebel: '#c8643a', ziegel: '#d8463a', erz: '#8a92a8', wolle: '#f4f0ff', brot: '#eeb060', fass: '#e0982a' };

// Floß quer (fährt nach rechts oder links) und längs (fährt nach unten oder oben). Rumpf und Ladung haben je einen eigenen Umriss
export const floss = (was, laengs = false) => cached(`floss${was}${laengs}`, () => {
  const [c, g] = cv(34, 40);
  const mx = laengs ? 10 : 6, my = laengs ? 6 : 7, w = WIMPEL[was] || '#e8443a';
  g.drawImage(sprite(34, 40, o => {
    if (!laengs) {
      for (let i = 0; i < 4; i++) { px(o, i % 2 ? '#9c6238' : '#b0744a', 5, 23 + i * 2, 23, 2); px(o, i % 2 ? '#c08852' : '#d49c62', 5, 23 + i * 2, 23, 1); px(o, '#f0cc94', 27 + (i % 2), 23 + i * 2, 2, 2); px(o, '#6c3e26', 4 - (i % 2), 23 + i * 2, 2, 2); }
      px(o, '#6c3e26', 5, 31, 23, 1);
      for (const x of [8, 24]) { px(o, '#f4e4bc', x, 23, 1, 8); }
    } else {
      for (let i = 0; i < 6; i++) { px(o, i % 2 ? '#9c6238' : '#b0744a', 10 + i * 2, 15, 2, 18); px(o, i % 2 ? '#c08852' : '#d49c62', 11 + i * 2, 15, 1, 18); px(o, '#f0cc94', 10 + i * 2, 33, 2, 1 + (i % 2)); }
      for (const y of [18, 31]) px(o, '#f4e4bc', 10, y, 12, 1);
    }
    px(o, PAL.wood[2], mx, my, 1, laengs ? 12 : 17);
    px(o, w, mx - 5, my, 5, 1); px(o, w, mx - 6, my + 1, 6, 1); px(o, w, mx - 4, my + 2, 4, 1); px(o, 'rgba(255,255,255,0.5)', mx - 3, my, 3, 1);
  }), 0, 0);
  if (was) g.drawImage(sprite(34, 40, o => ladung(o, was, laengs ? 16 : 17, laengs ? 28 : 27)), 0, 0);
  return { img: c, ax: 17, ay: 31 };
});

// ---------- Steg ----------
// seite 'n' = das Gebäude steht oberhalb des Wassers (Steg ragt nach unten), 's' = unterhalb. Fußpunkt: Mitte am Ufer.
// was = Ware, die auf dem Steg liegt; kran = Ladekran dazu
export const steg = (seite, was = null, kran = true) => cached(`steg${seite}${was}${kran}`, () => {
  const [c, g] = cv(44, 48), oben = seite === 'n' ? 25 : 15, h = 11, x0 = 12, b = 16;
  g.drawImage(sprite(44, 48, o => {
    // Pfosten im Wasser, darüber die Bretter
    for (const x of [x0, x0 + b - 2]) { px(o, H[2], x, oben + h, 2, 3); px(o, H[1], x + 1, oben + h, 1, 3); }
    for (let i = 0; i < b; i += 2) { px(o, (i / 2) % 2 ? '#c88c54' : '#dca468', x0 + i, oben, 2, h - 1); px(o, '#a06a3e', x0 + i, oben, 1, h - 1); if (hash(i, 9) % 2) px(o, '#f0c488', x0 + i + 1, oben + 2 + hash(i, 4) % 6, 1, 2); }
    px(o, '#74452a', x0, oben + h - 1, b, 1); px(o, H[2], x0, oben + h, b, 1);
  }), 0, 0);
  if (kran) g.drawImage(sprite(44, 48, o => {
    const y = oben + 7, x = x0 + b - 1;
    px(o, H[2], x, y - 16, 2, 16); px(o, H[0], x + 1, y - 16, 1, 16); px(o, H[2], x - 1, y - 1, 4, 1);
    px(o, H[1], x - 2, y - 17, 13, 2); px(o, H[0], x - 2, y - 17, 13, 1);
    for (let i = 0; i < 4; i++) px(o, H[1], x + 2 + i, y - 12 - i, 1, 1);
    px(o, '#f4e4bc', x + 9, y - 15, 1, 5); px(o, '#aab0be', x + 9, y - 10, 1, 1); px(o, '#aab0be', x + 8, y - 9, 2, 1);
  }), 0, 0);
  if (was) g.drawImage(sprite(44, 48, o => ladung(o, was, x0 + 7, oben + 6)), 0, 0);
  return { img: c, ax: x0 + 8, ay: 27 };
});

// ---------- Brücken ----------
// Weg läuft von oben nach unten über einen waagrechten Fluss (n = halbe Länge)
export const brueckeHolz = (n = 14) => bild('brh' + n, 24, n * 2 + 14, 12, n * 2 + 10, o => {
  const y0 = 6;
  for (let i = 0; i < n * 2; i += 2) { px(o, i % 4 ? H[1] : H[0], 5, y0 + i, 14, 2); px(o, H[2], 5, y0 + i + 1, 14, 1); if (hash(i, 3) % 3 === 0) px(o, H[1], 8 + hash(i, 5) % 7, y0 + i, 2, 1); }
  for (const x of [4, 18]) { px(o, H[1], x, y0 - 3, 2, n * 2 + 3); px(o, H[0], x, y0 - 3, 1, n * 2 + 3); for (let i = 0; i <= n * 2; i += 7) { px(o, H[2], x, y0 - 4 + i, 2, 4); px(o, H[0], x, y0 - 5 + i, 2, 1); } }
});
export const brueckeStein = (n = 15) => bild('brs' + n, 28, n * 2 + 14, 14, n * 2 + 10, o => {
  const y0 = 6;
  px(o, STEIN[1], 5, y0, 18, n * 2);
  for (let r = 0; r < n * 2; r += 3) for (let i = 0; i < 4; i++) { const k = hash(r, i + 7); px(o, k % 3 ? STEIN[0] : STEIN[2], 7 + i * 4 - ((r / 3) & 1) * 2, y0 + r, 3, 2); }
  for (const x of [3, 21]) { px(o, STEIN[2], x, y0 - 2, 4, n * 2 + 3); px(o, STEIN[0], x, y0 - 2, 3, n * 2 + 1); for (let i = 0; i < n * 2; i += 4) px(o, STEIN[2], x, y0 + i, 3, 1); for (const i of [0, n * 2 - 2]) { px(o, STEIN[1], x - 1, y0 - 5 + i, 5, 6); px(o, STEIN[0], x - 1, y0 - 6 + i, 5, 2); } }
});
// Weg läuft von links nach rechts über einen senkrechten Fluss
export const brueckeQuer = (n = 15) => bild('brq' + n, n * 2 + 8, 26, n + 4, 20, o => {
  for (let i = 0; i < n * 2; i += 2) { px(o, i % 4 ? H[1] : H[0], 4 + i, 6, 2, 13); px(o, H[2], 5 + i, 6, 1, 13); }
  for (const y of [3, 16]) { px(o, H[1], 3, y, n * 2 + 2, 2); px(o, H[0], 3, y, n * 2 + 2, 1); for (let i = 0; i <= n * 2; i += 7) { px(o, H[2], 3 + i, y - 1, 2, 5); px(o, H[0], 3 + i, y - 2, 2, 1); } }
});

// ---------- Wasserrad ----------
export const wasserrad = (r = 8) => bild('rad' + r, r * 2 + 12, r * 2 + 12, r + 6, r * 2 + 8, o => {
  const c = r + 6;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r + 0.3 && d > r - 2.2) px(o, d > r - 0.9 ? H[1] : H[0], c + x, c + y); }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; for (let i = 1; i < r; i++) px(o, H[2], Math.round(c + Math.cos(a) * i), Math.round(c + Math.sin(a) * i)); px(o, H[0], Math.round(c + Math.cos(a) * (r + 1)) - 1, Math.round(c + Math.sin(a) * (r + 1)) - 1, 3, 3); px(o, H[2], Math.round(c + Math.cos(a) * (r + 1)), Math.round(c + Math.sin(a) * (r + 1)), 1, 1); }
  px(o, STEIN[2], c - 2, c - 2, 4, 4); px(o, STEIN[0], c - 1, c - 2, 2, 2);
});

// ---------- Weiche: Schwenktor an einer Gabelung ----------
export const weiche = () => bild('weiche', 26, 30, 13, 26, o => {
  for (const x of [3, 20]) { px(o, H[2], x, 6, 3, 20); px(o, H[1], x + 1, 6, 1, 20); px(o, '#ffd84a', x, 4, 3, 2); px(o, '#fff0a0', x + 1, 3, 1, 1); }
  for (let i = 0; i < 14; i++) { px(o, i % 3 ? H[1] : H[0], 6 + i, 12 + Math.round(i * 0.35), 1, 9); px(o, H[2], 6 + i, 14 + Math.round(i * 0.35), 1, 1); px(o, H[2], 6 + i, 18 + Math.round(i * 0.35), 1, 1); }
});

// ---------- Handelsschiff ----------
export const schiff = (farbe = '#3e64d0', farbeD = '#2a46a0') => bild('schiff' + farbe, 62, 66, 31, 58, o => {
  // Rumpf mit hohem Bug und Achterdeck
  for (let i = 0; i < 11; i++) { const l = 6 + Math.round(i * i * 0.07), r = 54 - Math.round(i * i * 0.1); px(o, i < 2 ? H[0] : i % 4 === 3 ? H[2] : H[1], l, 46 + i, r - l, 1); }
  for (let i = 0; i < 7; i++) { px(o, i < 1 ? H[0] : H[1], 5 - (i < 3 ? 1 : 0), 39 + i, 13, 1); px(o, i < 1 ? H[0] : H[1], 46 + (i < 4 ? 2 : 0), 41 + i, 10 - (i < 4 ? 0 : 2), 1); }
  px(o, '#f4c22a', 5, 46, 50, 1); px(o, '#ffe680', 30, 46, 24, 1);
  for (const x of [8, 13]) { px(o, '#2a1a20', x, 41, 2, 3); px(o, '#ffd86a', x, 41, 2, 2); }
  for (const x of [20, 26, 32, 38, 44]) { px(o, '#2a1a20', x, 50, 2, 2); }
  // Mast, Rah und Segel
  px(o, H[2], 30, 6, 2, 41); px(o, H[1], 31, 6, 1, 41);
  for (let i = 0; i < 24; i++) { const b = 14 + Math.round(Math.sin(i / 23 * Math.PI) * 3); px(o, i % 12 < 6 ? '#fff6e0' : farbe, 31 - b, 12 + i, b * 2, 1); px(o, i % 12 < 6 ? '#dcc8a8' : farbeD, 31 - b, 12 + i, 7, 1); }
  px(o, H[1], 15, 11, 33, 2); px(o, H[0], 15, 11, 33, 1); px(o, H[1], 17, 36, 29, 1);
  // Krone auf dem Segel
  px(o, '#f4c22a', 27, 24, 9, 4); for (const x of [27, 31, 35]) px(o, '#ffe680', x, 21, 1, 3); px(o, '#e8343a', 31, 25, 1, 1); px(o, '#ffe680', 27, 24, 9, 1);
  px(o, '#e8443a', 32, 3, 9, 2); px(o, '#a82a22', 32, 5, 6, 1);
  S.crates(o, 21, 47); S.barrel(o, 40, 47);
});
