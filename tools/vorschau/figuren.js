// Vorschau (noch nicht im Spiel): drei Entwürfe für neue Einwohner.
// Gezeichnet mit denselben Werkzeugen wie das Spiel (px und sprite aus core.js), damit Farben und Umriss passen.
//   A „Knuffig“: klein, runder Kopf mit zwei Augen, passt durch die Haustür
//   B „Schlank“: natürliche Maße, kleiner Kopf, lange Beine
//   C „Große Köpfe“: Sammelfiguren mit großem Gesicht
import { px, sprite, cv } from '../../src/pixel/core.js';
import { lookCache } from '../../src/pixel/look.js';

const cached = lookCache();
const KLEID = [['#e0503e', '#a8322a', '#f58a70'], ['#4a78dc', '#2e50a4', '#86aaf4'], ['#5aa844', '#3a7630', '#90d070'], ['#9a62d4', '#6a3ea2', '#c498f0'], ['#eaaa2c', '#b07814', '#ffd470'], ['#40b0a8', '#28807a', '#80dcd0']];
const HAUT = [['#f8cfa8', '#dca27c'], ['#eab88c', '#c48c62'], ['#c08454', '#965e38'], ['#fbdcbc', '#e0b090']];
const HAAR = [['#7a4622', '#a8683a'], ['#3a2418', '#604030'], ['#e8b850', '#ffe08a'], ['#b8562a', '#e08048'], ['#a8a4a8', '#d8d4d8'], ['#54321c', '#80502e']];
const HOSE = ['#6a5440', '#4a5878', '#7a6644', '#5c4634'];
const SCHUH = '#3a2418', AUGE = '#2a1820', WANGE = '#f09078';

export const BERUFE = ['holz', 'getreide', 'lehm', 'wolle', 'erz', 'koch', 'schmied', 'floesser', 'fuerst', null];

// Hut des Berufs. x = linke Kante des Kopfs, w = Breite des Kopfs, y = oberste Zeile der Haare
function hut(o, art, x, y, w) {
  const m = x + (w >> 1);
  switch (art) {
    case 'holz':     px(o, '#4f9a3a', x, y - 1, w, 2); px(o, '#8ad05e', x + 2, y - 2, w - 3, 1); px(o, '#356c26', x, y + 1, w + 1, 1); px(o, '#fff4d6', x, y - 3, 1, 3); break;
    case 'getreide': px(o, '#f4d470', x - 2, y + 1, w + 4, 1); px(o, '#e4b848', x, y - 1, w, 2); px(o, '#fff0a8', x + 2, y - 1, w - 2, 1); px(o, '#c0502a', x, y, w, 1); break;
    case 'lehm':     px(o, '#a06a3c', x - 1, y + 1, w + 2, 1); px(o, '#b87e4a', x, y - 1, w, 2); px(o, '#dca468', x + 2, y - 1, w - 3, 1); break;
    case 'wolle':    px(o, '#fffaf0', x - 1, y, w + 1, 2); px(o, '#fffaf0', x, y - 1, w, 1); px(o, '#dccfb8', x - 1, y + 2, 1, 3); break;
    case 'erz':      px(o, '#aab0be', x, y - 1, w, 2); px(o, '#e2e6ee', x + 2, y - 1, w - 3, 1); px(o, '#747a8a', x - 1, y + 1, w + 2, 1); px(o, '#ffe680', x + w - 2, y - 1, 2, 2); break;
    case 'koch':     px(o, '#ffffff', x, y - 3, w, 3); px(o, '#ffffff', x + 1, y, w - 2, 1); px(o, '#d4d8e6', x, y - 1, 2, 1); px(o, '#c4c8d8', x + 1, y + 1, w - 2, 1); break;
    case 'schmied':  px(o, '#c43c30', x, y, w, 2); px(o, '#f07058', x + 2, y, w - 3, 1); px(o, '#8a2620', x - 2, y + 1, 2, 1); px(o, '#8a2620', x - 1, y + 2, 1, 2); break;
    case 'floesser': px(o, '#f4e8c8', x, y, w, 2); px(o, '#3e78c8', x, y + 1, w, 1); px(o, '#ffffff', x + 2, y - 1, w - 3, 1); px(o, '#3e78c8', m, y - 2, 1, 1); break;
    case 'fuerst':   px(o, '#f4c22a', x, y, w, 2); px(o, '#ffe680', x, y - 2, 1, 2); px(o, '#ffe680', m, y - 3, 1, 3); px(o, '#ffe680', x + w - 1, y - 2, 1, 2); px(o, '#e8343a', m, y, 1, 1); break;
  }
}
const SCHURZE = { koch: '#ffffff', schmied: '#8a5630', getreide: '#f4e0b0', wolle: '#e8dcc4' };

// Traglast über der Schulter (A und C) oder auf dem Rücken
function last(o, was, x, y) {
  if (was === 'holz') { px(o, '#9a5e34', x, y, 9, 2); px(o, '#c88a52', x, y, 9, 1); px(o, '#f4d29a', x + 8, y, 1, 2); }
  else if (was === 'getreide') { px(o, '#f0c040', x, y - 1, 5, 4); px(o, '#fff0a0', x + 2, y - 2, 3, 2); px(o, '#b8762a', x, y + 1, 5, 1); }
  else if (was) { px(o, '#f4e6c4', x, y - 1, 5, 4); px(o, '#fffaf0', x + 2, y - 1, 2, 2); px(o, '#c8a878', x, y + 2, 5, 1); }
}

function A(o, x, y, p, schritt, art, was, tat) {
  // 7 breit, 11 hoch
  const [k, kD, kL] = p.kleid, [h, hD] = p.haut, [r, rL] = p.haar, hoch = tat === 'gehen' && !schritt ? 1 : 0;
  const b = y - 2, t = b - 3 - hoch, kopf = t - 5;
  // Beine
  if (tat === 'gehen' && schritt) { px(o, p.hose, x - 2, b, 1, 1); px(o, p.hose, x + 2, b, 1, 1); px(o, SCHUH, x - 3, b + 1, 2, 1); px(o, SCHUH, x + 2, b + 1, 2, 1); }
  else { px(o, p.hose, x - 1, b - hoch, 1, 1 + hoch); px(o, p.hose, x + 1, b - hoch, 1, 1 + hoch); px(o, SCHUH, x - 1, b + 1, 1, 1); px(o, SCHUH, x + 1, b + 1, 1, 1); }
  // Rumpf
  px(o, k, x - 2, t, 5, 3); px(o, kL, x, t, 3, 1); px(o, kD, x - 2, t + 1, 1, 2);
  if (p.frau) { px(o, k, x - 2, t + 2, 5, 2); px(o, kD, x - 2, t + 3, 5, 1); } else px(o, '#6a4424', x - 2, t + 2, 5, 1);
  if (SCHURZE[art]) px(o, SCHURZE[art], x, t + 1, 2, p.frau ? 3 : 2);
  // Arme: Ärmel und Hand
  const traegt = was && tat !== 'arbeit';
  if (traegt) { px(o, kD, x - 3, t - 1, 1, 2); px(o, k, x + 3, t - 1, 1, 2); }
  else {
    px(o, kD, x - 3, t + 1, 1, 1); px(o, h, x - 3, t + 2 - (schritt && tat === 'gehen' ? 1 : 0), 1, 1);
    if (tat !== 'arbeit') { px(o, k, x + 3, t + 1, 1, 1); px(o, h, x + 3, t + 2 - (!schritt && tat === 'gehen' ? 1 : 0), 1, 1); }
  }
  // Kopf
  px(o, h, x - 2, kopf + 1, 5, 4); px(o, hD, x - 2, kopf + 4, 5, 1); px(o, h, x, kopf + 4, 3, 1);
  px(o, AUGE, x, kopf + 3, 1, 1); px(o, AUGE, x + 2, kopf + 3, 1, 1); px(o, WANGE, x - 1, kopf + 4, 1, 1);
  px(o, r, x - 2, kopf, 5, 2); px(o, r, x - 3, kopf + 1, 2, 3); px(o, rL, x, kopf, 2, 1);
  if (p.frau) { px(o, r, x - 3, kopf + 2, 1, 4); px(o, rL, x - 3, kopf + 5, 1, 1); }
  if (p.bart && !p.frau) { px(o, r, x - 1, kopf + 4, 4, 1); px(o, r, x, kopf + 5, 2, 1); }
  if (art) hut(o, art, x - 3, kopf, 6);
  if (traegt) last(o, was, x - (was === 'holz' ? 4 : 2), was === 'holz' ? t - 1 : kopf - 3);
  if (tat === 'arbeit') { if (schritt) { px(o, '#9a5e34', x + 4, t - 4, 1, 6); px(o, '#d8dce6', x + 4, t - 5, 3, 2); } else { px(o, '#9a5e34', x + 4, t + 2, 4, 1); px(o, '#d8dce6', x + 7, t + 1, 2, 3); } px(o, h, x + 3, t + 1, 1, 1); }
  if (tat === 'graben') { px(o, h, x + 3, t + 1, 1, 1); px(o, '#9a5e34', x + 4, t - 2, 1, 6); px(o, '#c8ccd8', x + 3, t + 3, 3, 2); px(o, '#eef0f6', x + 3, t + 3, 1, 2); }
}

function B(o, x, y, p, schritt, art, was, tat) {
  // 5 breit, 15 hoch
  const [k, kD, kL] = p.kleid, [h, hD] = p.haut, [r, rL] = p.haar;
  const geh = tat === 'gehen';
  if (p.frau) {
    px(o, k, x - 1, y - 7, 3, 2); px(o, k, x - 2, y - 5, 5, 3); px(o, kD, x - 2, y - 5, 1, 3); px(o, kD, x - 2, y - 2, 5, 1); px(o, SCHUH, x - 1 - (geh && schritt ? 1 : 0), y - 1, 1, 1); px(o, SCHUH, x + 1 + (geh && schritt ? 1 : 0), y - 1, 1, 1);
  } else if (geh && schritt) { px(o, p.hose, x - 1, y - 6, 3, 2); px(o, p.hose, x - 2, y - 4, 1, 3); px(o, p.hose, x + 2, y - 4, 1, 3); px(o, SCHUH, x - 3, y - 1, 2, 1); px(o, SCHUH, x + 2, y - 1, 2, 1); }
  else { px(o, p.hose, x - 1, y - 6, 3, 2); px(o, p.hose, x - 1, y - 4, 1, 3); px(o, p.hose, x + 1, y - 4, 1, 3); px(o, SCHUH, x - 1, y - 1, 1, 1); px(o, SCHUH, x + 1, y - 1, 2, 1); }
  const t = y - 11;
  px(o, k, x - 1, t, 3, 5); px(o, kL, x + 1, t, 1, 3); px(o, kD, x - 1, t + 1, 1, 4); px(o, '#6a4424', x - 1, t + 4, 3, 1);
  if (SCHURZE[art]) px(o, SCHURZE[art], x, t + 2, 2, 4);
  px(o, kD, x - 2, t + 1, 1, 3); px(o, h, x - 2, t + 4, 1, 1);
  if (tat !== 'arbeit') { px(o, k, x + 2, t + 1, 1, 3); px(o, h, x + 2, t + 4, 1, 1); }
  px(o, h, x - 1, t - 3, 3, 3); px(o, hD, x - 1, t - 1, 2, 1); px(o, AUGE, x + 1, t - 2, 1, 1); px(o, r, x - 1, t - 4, 3, 1); px(o, r, x - 2, t - 4, 1, p.frau ? 5 : 3); px(o, rL, x, t - 4, 1, 1);
  if (p.bart && !p.frau) px(o, r, x, t - 1, 2, 1);
  if (art) hut(o, art, x - 2, t - 4, 5);
  if (was) last(o, was, x - 5, t - (was === 'holz' ? 0 : 1));
  if (tat === 'arbeit') { if (schritt) { px(o, '#9a5e34', x + 3, t - 4, 1, 6); px(o, '#d8dce6', x + 3, t - 5, 3, 2); } else { px(o, '#9a5e34', x + 3, t + 3, 4, 1); px(o, '#d8dce6', x + 6, t + 2, 2, 3); } px(o, h, x + 2, t + 2, 1, 1); }
}

function C(o, x, y, p, schritt, art, was, tat) {
  // 9 breit, 14 hoch
  const [k, kD, kL] = p.kleid, [h, hD] = p.haut, [r, rL] = p.haar, hoch = tat === 'gehen' && !schritt ? 1 : 0;
  const b = y - 2, t = b - 4 - hoch, kopf = t - 7;
  if (tat === 'gehen' && schritt) { px(o, p.hose, x - 3, b, 2, 1); px(o, p.hose, x + 1, b, 2, 1); px(o, SCHUH, x - 4, b + 1, 3, 1); px(o, SCHUH, x + 1, b + 1, 3, 1); }
  else { px(o, p.hose, x - 2, b - hoch, 2, 1 + hoch); px(o, p.hose, x + 1, b - hoch, 2, 1 + hoch); px(o, SCHUH, x - 2, b + 1, 2, 1); px(o, SCHUH, x + 1, b + 1, 2, 1); }
  px(o, k, x - 2, t, 5, 4); px(o, kL, x, t, 3, 1); px(o, kD, x - 2, t + 1, 1, 3);
  if (p.frau) { px(o, k, x - 3, t + 2, 7, 2); px(o, kD, x - 3, t + 3, 7, 1); } else { px(o, '#6a4424', x - 2, t + 3, 5, 1); px(o, '#ffd84a', x, t + 3, 1, 1); }
  if (SCHURZE[art]) px(o, SCHURZE[art], x - 1, t + 1, 3, 3);
  px(o, kD, x - 3, t + 1, 1, 2); px(o, h, x - 3, t + 3, 1, 1);
  if (tat !== 'arbeit') { px(o, k, x + 3, t + 1, 1, 2); px(o, h, x + 3, t + 3, 1, 1); }
  px(o, h, x - 3, kopf + 1, 7, 6); px(o, h, x - 2, kopf + 6, 5, 1); px(o, hD, x - 2, kopf + 6, 5, 1);
  px(o, AUGE, x, kopf + 3, 1, 2); px(o, AUGE, x + 3, kopf + 3, 1, 2); px(o, '#ffffff', x, kopf + 3, 1, 1); px(o, '#ffffff', x + 3, kopf + 3, 1, 1); px(o, WANGE, x - 1, kopf + 5, 1, 1); px(o, WANGE, x + 3, kopf + 5, 1, 1);
  px(o, r, x - 3, kopf, 7, 2); px(o, r, x - 4, kopf + 1, 2, 4); px(o, r, x - 2, kopf - 1, 5, 1); px(o, rL, x, kopf - 1, 3, 1); px(o, r, x + 3, kopf + 1, 1, 1);
  if (p.frau) { px(o, r, x - 4, kopf + 2, 1, 6); px(o, r, x - 5, kopf + 5, 1, 3); px(o, rL, x - 5, kopf + 7, 1, 1); }
  if (p.bart && !p.frau) { px(o, r, x - 2, kopf + 5, 6, 1); px(o, r, x - 1, kopf + 6, 4, 1); }
  if (art) hut(o, art, x - 4, kopf, 8);
  if (was) last(o, was, x - 5, was === 'holz' ? t : kopf - 3);
  if (tat === 'arbeit') { if (schritt) { px(o, '#9a5e34', x + 4, t - 3, 1, 5); px(o, '#d8dce6', x + 4, t - 5, 4, 2); } else { px(o, '#9a5e34', x + 4, t + 2, 4, 1); px(o, '#d8dce6', x + 7, t + 1, 2, 3); } px(o, h, x + 3, t + 1, 1, 1); }
}

export function person(nr) {
  const v = n => Math.floor(nr / n);
  return { kleid: KLEID[nr % 6], haut: HAUT[v(2) % 4 === 2 && nr % 3 ? 0 : v(2) % 4], haar: HAAR[(nr * 5 + v(3)) % 6], hose: HOSE[v(2) % 4], frau: nr % 2 === 0, bart: nr % 4 === 1 };
}
// stil = 'A' | 'B' | 'C', tat = 'gehen' | 'stehen' | 'arbeit', was = Traglast ('holz', 'getreide', 'sack') oder null. Fußpunkt bei (11, 21)
export function figur(stil, nr, { schritt = 0, links = false, art = null, was = null, tat = 'stehen' } = {}) {
  return cached(['fig', stil, nr, schritt, links, art, was, tat].join(), () => {
    const b = sprite(24, 24, o => ({ A, B, C })[stil](o, 11, 22, person(nr), schritt, art, was, tat));
    if (!links) return b;
    const [c, g] = cv(24, 24);
    g.translate(24, 0); g.scale(-1, 1); g.drawImage(b, 0, 0);
    return c;
  });
}
