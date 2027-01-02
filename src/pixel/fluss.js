// Fürstenhof, Flussbau: Flöße mit ihrer Ladung, Stege mit Ladekran, Brücken und Erdhaufen (Pixel-Art im Code).
// Jedes Bild kommt als { img, ax, ay }: (ax, ay) ist der Fußpunkt im Bild.
import { px, sprite, cv, hash } from './core.js';
import { PAL, mixHex, lookCache } from './look.js';
import { FILL } from './werk.js';

const cached = lookCache();
const bild = (k, w, h, ax, ay, draw, umriss) => cached(k, () => ({ img: sprite(w, h, draw, umriss), ax, ay }));

// ---------- Ladung ----------
// Welche Form hat welche Ware? Alles andere fährt in Kisten mit einem Band in der Farbe der Ware.
const FORM = {
  holz: 'stamm', kohle: 'stamm', bretter: 'bretter', holzw: 'kiste', getreide: 'sack', mehl: 'sack', sand: 'sack', lehm: 'sack',
  erz: 'stein', gold: 'stein', edel: 'stein', eisen: 'barren', feinstahl: 'barren', ziegel: 'ziegel', baustoff: 'ziegel',
  wolle: 'ballen', tuch: 'ballen', teppich: 'ballen', kleider: 'ballen', pracht: 'ballen',
  milch: 'fass', bier: 'fass', fassbier: 'fass', fass: 'fass', oel: 'fass', met: 'fass', honig: 'fass', brot: 'brot', kuchen: 'brot', kaese: 'brot', moebel: 'moebel', standuhr: 'moebel', truhe: 'moebel',
};
// (x, y) = Mitte unten, etwa 14 breit und 9 hoch. n = 1 bis 3: wie viel daliegt
export function ladung(o, was, x, y, n = 3) {
  const f = FILL[was] || '#c08548', hell = mixHex(f, '#ffffff', 0.45), dunkel = mixHex(f, '#2a1a14', 0.4);
  const teile = (list, draw) => list.slice(0, n >= 3 ? list.length : n === 2 ? Math.ceil(list.length * 0.67) : 1).forEach(([dx, dy]) => draw(x + dx, y + dy));
  switch (FORM[was] || 'kiste') {
    case 'stamm': {
      const [r, h, l] = was === 'kohle' ? ['#241c26', '#4a4454', '#6a6478'] : ['#7c4828', '#f0c488', '#fff0c8'];
      teile([[-7, 0], [-2, 0], [3, 0], [-5, -4], [0, -4]], (a, b) => { px(o, r, a, b - 4, 5, 5); px(o, h, a + 1, b - 3, 3, 3); px(o, l, a + 2, b - 3, 2, 1); px(o, was === 'kohle' ? '#322a38' : '#c08850', a + 2, b - 2, 1, 1); });
      break;
    }
    case 'bretter': {
      const k = n >= 3 ? 4 : n + 1;
      for (let i = 0; i < k; i++) { px(o, i % 2 ? '#f0c480' : '#ffe0a4', x - 7 + (i % 2), y - 1 - i * 2, 14, 2); px(o, '#b8824a', x - 7 + (i % 2), y - i * 2, 14, 1); }
      for (const dx of [-4, 4]) px(o, '#c8453a', x + dx, y + 1 - k * 2, 1, k * 2);
      break;
    }
    case 'sack': {
      const [a, b, c, z] = was === 'mehl' ? ['#f4ead4', '#ffffff', '#c8b48e', '#c84a32'] : was === 'getreide' ? ['#e8b03c', '#ffe88a', '#a8701e', '#fff6c0'] : [f, hell, dunkel, '#f4e4bc'];
      teile([[-7, 0], [-1, 0], [-4, -4]], (X, Y) => { px(o, a, X, Y - 4, 6, 5); px(o, b, X + 2, Y - 4, 3, 2); px(o, c, X, Y, 6, 1); px(o, c, X, Y - 3, 1, 3); px(o, z, X + 2, Y - 5, 2, 1); });
      break;
    }
    case 'moebel': // Schrank und Stuhl
      px(o, '#a8683a', x - 7, y - 9, 7, 10); px(o, '#e4ac6c', x - 6, y - 8, 5, 4); px(o, '#e4ac6c', x - 6, y - 3, 5, 3); px(o, '#ffd84a', x - 4, y - 5, 1, 1); px(o, '#6c3e26', x - 7, y - 4, 7, 1);
      if (n > 1) { px(o, '#c08548', x + 2, y - 7, 1, 8); px(o, '#c08548', x + 6, y - 3, 1, 4); px(o, '#f0c488', x + 2, y - 3, 5, 1); px(o, '#e0a868', x + 3, y - 7, 2, 3); }
      break;
    case 'ziegel': {
      const [a, b] = was === 'baustoff' ? ['#8a8ea2', '#c4c8d8'] : ['#c8503a', '#f89a72'];
      for (let r = 0; r < n + 1; r++) for (let i = 0; i < 3; i++) { px(o, a, x - 7 + i * 5 + (r & 1), y - r * 2 - 1, 4, 2); px(o, b, x - 7 + i * 5 + (r & 1), y - r * 2 - 1, 3, 1); }
      break;
    }
    case 'fass':
      teile([[-7, 0], [0, 0]], (a, b) => { px(o, '#a0602f', a, b - 7, 6, 8); px(o, '#e0a866', a + 3, b - 7, 2, 8); px(o, '#544450', a, b - 6, 6, 1); px(o, '#544450', a, b - 1, 6, 1); if (was !== 'fass') px(o, hell, a, b - 8, 6, 1); });
      break;
    case 'stein':
      teile([[-7, 0], [0, 0], [-4, -4]], (a, b) => { const e = was === 'erz' ? ['#666a82', '#a4a8bc', '#e8ecf8'] : [dunkel, f, hell]; px(o, e[0], a, b - 3, 7, 4); px(o, e[1], a + 2, b - 3, 4, 2); px(o, e[2], a + 4, b - 3, 2, 1); });
      break;
    case 'barren':
      teile([[-7, 0], [0, 0], [-4, -3]], (a, b) => { px(o, '#6a7088', a, b - 2, 7, 3); px(o, '#c4cce0', a + 1, b - 2, 5, 1); px(o, '#ffffff', a + 4, b - 2, 2, 1); });
      break;
    case 'ballen': {
      const [a, c, z] = was === 'wolle' ? ['#fff8ec', '#d8c8b8', '#c84a5a'] : [f, dunkel, '#ffd84a'];
      teile([[-7, 0], [0, 0], [-4, -4]], (X, Y) => { px(o, a, X, Y - 4, 7, 5); px(o, c, X, Y, 7, 1); px(o, c, X, Y - 3, 1, 3); px(o, z, X + 3, Y - 4, 1, 5); });
      break;
    }
    case 'brot': {
      const [a, b] = was === 'kaese' ? ['#e8a820', '#ffe27a'] : was === 'kuchen' ? ['#d87a8a', '#ffe0e8'] : ['#c87c30', '#fcd08a'];
      px(o, '#9c6236', x - 7, y - 3, 14, 4); px(o, '#d8a066', x - 7, y - 3, 14, 1); px(o, '#6c3e26', x - 7, y - 1, 14, 1);
      for (const dx of [-6, -2, 2].slice(0, n)) { px(o, a, x + dx, y - 6, 4, 3); px(o, b, x + dx + 1, y - 6, 3, 1); }
      break;
    }
    default: // Kisten
      teile([[-7, 0], [0, 0], [-4, -5]], (a, b) => { px(o, '#9c6236', a, b - 5, 7, 6); px(o, '#dca468', a + 1, b - 4, 5, 4); px(o, '#f0c488', a + 1, b - 5, 5, 1); px(o, f, a, b - 3, 7, 2); px(o, hell, a + 1, b - 3, 4, 1); });
  }
}
// Ein einzelnes kleines Stück Ladung für den Kahn, 6 breit. (x, y) = links unten
function stueck(o, was, x, y) {
  const f = FILL[was] || '#c08548', hell = mixHex(f, '#ffffff', 0.45), dunkel = mixHex(f, '#2a1a14', 0.4), q = (c, a, b, w, h) => px(o, c, x + a, y - b, w, h);
  switch (FORM[was] || 'kiste') {
    case 'stamm': case 'bretter': { const [a, b, c] = was === 'kohle' ? ['#241c26', '#4a4454', '#6a6478'] : was === 'holz' ? ['#7c4828', '#f0c488', '#fff0c8'] : ['#a06a3e', '#dca468', '#f6d8a8']; for (const [i, j] of [[0, 2], [3, 2], [1, 4]]) { q(a, i, j, 3, 2); q(b, i + 1, j, 2, 1); q(c, i + 2, j, 1, 1); } break; }
    case 'sack': q(dunkel, 0, 4, 6, 4); q(f, 0, 4, 5, 3); q(f, 1, 5, 4, 1); q(hell, 1, 4, 2, 2); q('#8a5a34', 2, 6, 2, 1); break;
    case 'stein': q(dunkel, 0, 2, 6, 2); q(f, 0, 3, 5, 2); q(f, 1, 4, 3, 1); q(hell, 1, 4, 2, 1); q(hell, 4, 3, 1, 1); break;
    case 'barren': case 'ziegel': for (const [i, j] of [[0, 2], [3, 2], [1, 4]]) { q(dunkel, i, j, 3, 2); q(f, i, j, 2, 2); q(hell, i, j, 2, 1); } break;
    case 'ballen': q(dunkel, 0, 4, 6, 4); q(f, 0, 5, 5, 4); q(hell, 0, 5, 4, 1); q('#f4e4bc', 2, 5, 1, 5); break;
    case 'fass': q('#8a5434', 1, 5, 4, 5); q('#c08548', 1, 5, 2, 5); q('#e8b878', 2, 5, 1, 5); q('#5a5a6a', 1, 4, 4, 1); q('#5a5a6a', 1, 1, 4, 1); q(f, 1, 6, 4, 1); break;
    case 'brot': { const [a, b] = was === 'kaese' ? ['#e8a820', '#ffe27a'] : was === 'kuchen' ? ['#d87a8a', '#ffe0e8'] : ['#c87c30', '#fcd08a']; q('#9c6236', 0, 2, 6, 2); q(a, 0, 4, 6, 2); q(b, 1, 4, 3, 1); break; }
    default: q('#9c6236', 0, 5, 6, 5); q('#dca468', 1, 4, 4, 3); q('#f0c488', 0, 5, 5, 1); q(f, 0, 3, 6, 2); q(hell, 1, 3, 3, 1);
  }
}
// Nur die Ladung (liegt auf dem Steg)
export const last = (was, n) => bild(`last${was}${n}`, 22, 18, 11, 15, o => ladung(o, was, 11, 14, n));

// ---------- Floß ----------
// Quer (fährt nach rechts oder links) und längs (fährt nach unten oder oben). Rumpf und Ladung haben je einen eigenen Umriss.
const wimpel = was => (was === 'holz' ? '#4f9a3a' : was === 'mehl' ? '#ffffff' : FILL[was] || '#e8443a');
export const floss = (was, laengs = false, n = 3) => cached(`floss${was}${laengs}${n}`, () => {
  const [c, g] = cv(34, 40), mx = laengs ? 10 : 6, my = laengs ? 6 : 7, w = wimpel(was);
  g.drawImage(sprite(34, 40, o => {
    if (!laengs) {
      for (let i = 0; i < 4; i++) { px(o, i % 2 ? '#9c6238' : '#b0744a', 5, 23 + i * 2, 23, 2); px(o, i % 2 ? '#c08852' : '#d49c62', 5, 23 + i * 2, 23, 1); px(o, '#f0cc94', 27 + (i % 2), 23 + i * 2, 2, 2); px(o, '#6c3e26', 4 - (i % 2), 23 + i * 2, 2, 2); }
      px(o, '#6c3e26', 5, 31, 23, 1);
      for (const x of [8, 24]) px(o, '#f4e4bc', x, 23, 1, 8);
    } else {
      for (let i = 0; i < 6; i++) { px(o, i % 2 ? '#9c6238' : '#b0744a', 10 + i * 2, 15, 2, 18); px(o, i % 2 ? '#c08852' : '#d49c62', 11 + i * 2, 15, 1, 18); px(o, '#f0cc94', 10 + i * 2, 33, 2, 1 + (i % 2)); }
      for (const y of [18, 31]) px(o, '#f4e4bc', 10, y, 12, 1);
    }
    px(o, PAL.wood[2], mx, my, 1, laengs ? 12 : 17);
    px(o, w, mx - 5, my, 5, 1); px(o, w, mx - 6, my + 1, 6, 1); px(o, w, mx - 4, my + 2, 4, 1);
  }), 0, 0);
  if (was) g.drawImage(sprite(34, 40, o => ladung(o, was, laengs ? 16 : 17, laengs ? 28 : 27, n)), 0, 0);
  return { img: c, ax: 17, ay: 31 };
});
// ---------- Kahn ----------
// Kleines Boot für den Bach: Es passen höchstens zwei Körbe hinein, und genau die liegen darin
export const kahn = (was, laengs = false, n = 2) => cached(`kahn${was}${laengs}${n}`, () => {
  const [c, g] = cv(26, 28);
  g.drawImage(sprite(26, 28, o => {
    if (!laengs) {
      px(o, '#7c4828', 4, 19, 18, 1); px(o, '#a86a3a', 4, 17, 18, 2); px(o, '#d49c62', 3, 16, 20, 1); px(o, '#6c3e26', 5, 20, 16, 1);
      px(o, '#d49c62', 3, 15, 1, 2); px(o, '#d49c62', 22, 15, 1, 2);
    } else {
      px(o, '#8a5434', 9, 9, 8, 12); px(o, '#6c3e26', 10, 10, 6, 9); px(o, '#d49c62', 9, 10, 1, 10); px(o, '#a86a3a', 16, 10, 1, 10);
      px(o, '#d49c62', 10, 8, 6, 1); px(o, '#a86a3a', 10, 20, 6, 2); px(o, '#7c4828', 11, 22, 4, 1);
    }
  }), 0, 0);
  if (was) for (let i = 0; i < n; i++) g.drawImage(sprite(26, 28, o => (laengs ? stueck(o, was, 10, n === 1 ? 17 : 14 + i * 5) : stueck(o, was, n === 1 ? 10 : 6 + i * 7, 17))), 0, 0);
  return { img: c, ax: 13, ay: 19 };
});
// Bugwelle und Spur hinter dem Kahn, (20, 20) liegt auf dem Fußpunkt
export const kahnwelle = (laengs, dir) => cached(`kwelle${laengs}${dir}`, () => {
  const [c, g] = cv(40, 40), w = (a, x, y, l, h = 1) => { g.fillStyle = `rgba(255,240,206,${a})`; g.fillRect(x, y, l, h); };
  if (dir < 0) { if (laengs) { g.translate(0, 40); g.scale(1, -1); } else { g.translate(40, 0); g.scale(-1, 1); } }
  if (!laengs) { w(0.9, 30, 18, 1, 3); w(0.6, 6, 19, 5); w(0.5, 3, 17, 5); w(0.6, 12, 21, 12); } else { w(0.9, 18, 23, 4); w(0.6, 17, 4, 1, 6); w(0.5, 22, 2, 1, 6); }
  return c;
});
// Bugwelle und Spur hinter dem Floß, (28, 30) liegt auf dem Fußpunkt. dir = 1: nach rechts oder unten, -1: nach links oder oben
export const welle = (laengs, dir) => cached(`welle${laengs}${dir}`, () => {
  const [c, g] = cv(56, 56), w = (a, x, y, l, h = 1) => { g.fillStyle = `rgba(255,240,206,${a})`; g.fillRect(x, y, l, h); };
  if (dir < 0) { if (laengs) { g.translate(0, 56); g.scale(1, -1); } else { g.translate(56, 0); g.scale(-1, 1); } }
  if (!laengs) { w(0.95, 41, 23, 1, 7); w(0.8, 42, 24, 1, 5); w(0.8, 39, 31, 2); w(0.8, 17, 33, 20); w(0.5, 13, 34, 9); w(0.7, 6, 25, 8); w(0.5, 2, 28, 9); w(0.6, 7, 31, 6); }
  else { w(0.95, 23, 35, 9); w(0.8, 25, 36, 5); w(0.7, 20, 14, 1, 16); w(0.7, 34, 14, 1, 16); w(0.6, 24, 6, 1, 7); w(0.6, 29, 4, 1, 8); }
  return c;
});

// ---------- Stege ----------
const kran = (o, x, y, links) => { // Ladekran: Pfosten bei x, Fuß bei y, der Ausleger zeigt nach rechts oder links
  const H = PAL.wood, d = links ? -1 : 1, q = (a, w) => (links ? x + 2 - a - w : x + a);
  px(o, H[2], x, y - 16, 2, 16); px(o, H[0], x + 1, y - 16, 1, 16); px(o, H[2], x - 1, y - 1, 4, 1);
  px(o, H[1], q(-2, 13), y - 17, 13, 2); px(o, H[0], q(-2, 13), y - 17, 13, 1);
  for (let i = 0; i < 4; i++) px(o, H[1], q(2 + i, 1), y - 12 - i, 1, 1);
  px(o, '#f4e4bc', q(9, 1), y - 15, 1, 5); px(o, '#aab0be', q(9, 1), y - 10, 1, 1); px(o, '#aab0be', q(d > 0 ? 8 : 9, 2), y - 9, 2, 1);
};
// seite: wo das Wasser liegt, vom Haus aus gesehen ('u' unten, 'o' oben, 'r' rechts, 'l' links). Fußpunkt: Mitte des Stegs.
export const steg = (seite, mitKran = true) => cached(`steg${seite}${mitKran ? '' : 'o'}`, () => {
  const H = PAL.wood, [c, g] = cv(44, 48), quer = seite === 'r' || seite === 'l', x0 = quer ? 14 : 13, y0 = 25, b = quer ? 15 : 16, h = quer ? 12 : 11;
  g.drawImage(sprite(44, 48, o => {
    const pf = quer ? [[seite === 'r' ? x0 + b - 2 : x0, y0 + h]] : [[x0, y0 + h], [x0 + b - 2, y0 + h]];
    for (const [x, y] of pf) { px(o, H[2], x, y, 2, 3); px(o, H[1], x + 1, y, 1, 3); }
    if (quer) for (let i = 0; i < h - 1; i += 2) { px(o, (i / 2) % 2 ? '#c88c54' : '#dca468', x0, y0 + i, b, 2); px(o, '#a06a3e', x0, y0 + i + 1, b, 1); if (hash(i, 9) % 2) px(o, '#f0c488', x0 + 2 + hash(i, 4) % 8, y0 + i, 3, 1); }
    else for (let i = 0; i < b; i += 2) { px(o, (i / 2) % 2 ? '#c88c54' : '#dca468', x0 + i, y0, 2, h - 1); px(o, '#a06a3e', x0 + i, y0, 1, h - 1); if (hash(i, 9) % 2) px(o, '#f0c488', x0 + i + 1, y0 + 2 + hash(i, 4) % 6, 1, 2); }
    px(o, '#74452a', x0, y0 + h - 1, b, 1); px(o, H[2], x0, y0 + h, b, 1);
  }), 0, 0);
  if (mitKran) g.drawImage(sprite(44, 48, o => kran(o, seite === 'l' ? x0 - 1 : x0 + b - 1, y0 + 7, seite === 'l')), 0, 0);
  return { img: c, ax: x0 + (b >> 1), ay: y0 + 6 };
});

// Kleiner Steg am Bach: ein paar Bretter und ein Pfosten. seite wie bei steg, Fußpunkt: Mitte
export const kleinsteg = seite => bild(`ksteg${seite}`, 20, 18, 10, 10, o => {
  const H = PAL.wood, quer = seite === 'r' || seite === 'l', b = quer ? 7 : 8, h = quer ? 6 : 5, x0 = 10 - (b >> 1), y0 = 10 - (h >> 1);
  if (quer) for (let i = 0; i < h - 1; i += 2) { px(o, (i / 2) % 2 ? '#c88c54' : '#dca468', x0, y0 + i, b, 2); px(o, '#a06a3e', x0, y0 + i + 1, b, 1); }
  else for (let i = 0; i < b; i += 2) { px(o, (i / 2) % 2 ? '#c88c54' : '#dca468', x0 + i, y0, 2, h - 1); px(o, '#a06a3e', x0 + i, y0, 1, h - 1); }
  px(o, '#74452a', x0, y0 + h - 1, b, 1);
  const pf = seite === 'l' ? x0 : x0 + b - 2; px(o, H[2], pf, y0 - 4, 2, h + 3); px(o, H[0], pf, y0 - 4, 1, h + 2); px(o, '#f4e4bc', pf, y0 - 2, 2, 1);
});
// Steg über den Bach. 'v' = man läuft von oben nach unten darüber, 'h' = von links nach rechts. breit = eine Straße führt darüber
export const brett = (dir, breit) => bild(`brett${dir}${breit ? 1 : 0}`, 24, 24, 12, 12, o => {
  const H = PAL.wood, q = breit ? 10 : 5, a = 12 - (q >> 1);
  if (dir === 'v') {
    for (let i = 0; i < 14; i += 2) { px(o, i % 4 ? '#c88c54' : '#dca468', a, 5 + i, q, 2); px(o, '#a06a3e', a, 6 + i, q, 1); }
    if (breit) for (const x of [a - 1, a + q]) { px(o, H[1], x, 4, 1, 15); px(o, H[0], x, 4, 1, 1); px(o, H[2], x, 11, 1, 2); px(o, H[2], x, 18, 1, 2); }
  } else {
    for (let i = 0; i < 14; i += 2) { px(o, i % 4 ? '#c88c54' : '#dca468', 5 + i, a, 2, q); px(o, '#a06a3e', 6 + i, a, 1, q); }
    px(o, '#74452a', 5, a + q - 1, 14, 1);
    if (breit) for (const y of [a - 2, a + q - 1]) { px(o, H[1], 4, y, 16, 1); px(o, H[0], 4, y - 1, 16, 1); for (const x of [4, 11, 18]) px(o, H[2], x, y - 1, 2, 3); }
  }
});

// ---------- Wasserrad ----------
// Bock aus Balken, auf dem das Rad sitzt. Fußpunkt wie beim Rad.
export const radbock = () => bild('radbock', 34, 32, 17, 27, o => {
  const H = PAL.wood;
  for (const [x, d] of [[3, 1], [29, -1]]) { px(o, H[2], x, 12, 2, 17); px(o, H[0], x, 12, 1, 16); for (let i = 0; i < 6; i++) px(o, H[1], x + d * (i + 1), 24 - i, 1, 2); }
  px(o, H[1], 2, 15, 30, 2); px(o, H[0], 2, 15, 30, 1);
  px(o, '#8e96a8', 1, 28, 6, 2); px(o, '#c4cad8', 1, 27, 5, 1); px(o, '#8e96a8', 27, 28, 6, 2); px(o, '#c4cad8', 27, 27, 5, 1);
});
// Zahnrad an der Werkstatt, vier Bilder für einen Zahn
export const zahnrad = b => bild('zrad' + b, 15, 15, 7, 7, o => {
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    const r = Math.hypot(x, y), a = ((Math.atan2(y, x) / (Math.PI / 4) - b / 4) % 1 + 1) % 1;
    if (r <= 3.6 || (r <= 5.3 && Math.abs(a - 0.5) > 0.24)) px(o, r < 1.2 ? '#5c3820' : r > 3.6 ? '#d09a30' : x + y < 0 ? '#ffd860' : '#e0ac38', 7 + x, 7 + y, 1, 1);
  }
});
// Das Rad selbst, 6 Bilder für eine Achteldrehung. Fußpunkt: Mitte unten. eis = im Winter steht es still
export const wasserrad = (b, eis = false) => bild(`wrad${b}${eis ? 'e' : ''}`, 30, 32, 15, 27, o => {
  const H = PAL.wood, cx = 15, cy = 16, d0 = b / 6 * Math.PI / 4;
  px(o, H[2], cx - 1, cy, 3, 12); px(o, H[1], cx - 1, cy, 1, 12);                          // Bock hinter dem Rad
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
    const r = Math.hypot(x, y), a = ((Math.atan2(y, x) - d0) / (Math.PI / 4) % 1 + 1) % 1, off = Math.min(a, 1 - a) * Math.PI / 4 * r;
    let c = null;
    if (r <= 10.2 && r > 7.4 && off < 1.25) c = off < 0.7 ? '#dca468' : H[1];               // Schaufeln
    if (r <= 8.2 && r > 6.2) c = x + y < 0 ? '#e0a868' : '#a06a3e';                         // Kranz
    if (r <= 6.2 && off < 0.75) c = H[1];                                                   // Speichen
    if (r <= 2.3) c = r < 1.1 ? '#f4c22a' : H[2];
    if (c && y > 6) c = eis ? null : mixHex(c, PAL.water[1], 0.45);                         // unten im Wasser
    if (c) px(o, c, cx + x, cy + y, 1, 1);
  }
  if (eis) { for (const [x, y, n] of [[-6, -8, 4], [-9, -3, 2], [3, -8, 3], [-4, 5, 3], [5, 2, 2]]) px(o, '#f4faff', cx + x, cy + y, n, 1); for (const [x, n] of [[-6, 2], [-2, 3], [3, 2], [6, 1]]) px(o, '#c8ecff', cx + x, cy + 7, 1, n); }
});
// Schaum am Rad: kleine Spritzer, sie wechseln mit dem Bild b
export const gischt = b => cached('gischt' + b, () => { const [c, g] = cv(24, 10); for (let i = 0; i < 9; i++) { const h = hash(i, b); px(g, i % 3 ? '#ffffff' : PAL.water[3], 1 + h % 22, 3 + (h >>> 6) % 6 - (i % 4 === 0 ? 3 : 0), 1 + (h >>> 10) % 2, 1); } return c; });

// ---------- Brücken ----------
// 'v' = der Weg läuft von oben nach unten über einen waagrechten Fluss, 'h' = von links nach rechts. n = halbe Länge
export const bruecke = (dir, n = 14) => (dir === 'v'
  ? bild('brv' + n, 24, n * 2 + 14, 12, n + 6, o => {
    const H = PAL.wood, y0 = 6;
    for (let i = 0; i < n * 2; i += 2) { px(o, i % 4 ? H[1] : H[0], 5, y0 + i, 14, 2); px(o, H[2], 5, y0 + i + 1, 14, 1); if (hash(i, 3) % 3 === 0) px(o, H[1], 8 + hash(i, 5) % 7, y0 + i, 2, 1); }
    for (const x of [4, 18]) { px(o, H[1], x, y0 - 3, 2, n * 2 + 3); px(o, H[0], x, y0 - 3, 1, n * 2 + 3); for (let i = 0; i <= n * 2; i += 7) { px(o, H[2], x, y0 - 4 + i, 2, 4); px(o, H[0], x, y0 - 5 + i, 2, 1); } }
  })
  : bild('brh' + n, n * 2 + 8, 26, n + 4, 13, o => {
    const H = PAL.wood;
    for (let i = 0; i < n * 2; i += 2) { px(o, i % 4 ? H[1] : H[0], 4 + i, 6, 2, 13); px(o, H[2], 5 + i, 6, 1, 13); }
    for (const y of [3, 16]) { px(o, H[1], 3, y, n * 2 + 2, 2); px(o, H[0], 3, y, n * 2 + 2, 1); for (let i = 0; i <= n * 2; i += 7) { px(o, H[2], 3 + i, y - 1, 2, 5); px(o, H[0], 3 + i, y - 2, 2, 1); } }
  }));

// ---------- Rund um den Fluss ----------
// Erdhaufen neben einem frischen Graben
export const erdhaufen = v => bild('erde' + v, 24, 16, 11, 14, o => {
  const r = 3 + v, a = mixHex(PAL.sand[2], PAL.trunkD, 0.35), b = mixHex(PAL.trunkD, PAL.sand[2], 0.25);
  for (let i = 0; i <= r + 1; i++) { const h = Math.round(Math.sqrt(1 - ((r + 1 - i) / (r + 2)) ** 2) * (r + 3)); px(o, b, 11 - h, 13 - r + i, h * 2 + 1, 1); px(o, a, 11, 13 - r + i, h, 1); }
});
export const schilf = v => bild('schilf' + v, 20, 16, 10, 14, g => {
  for (let i = 0; i < 5 + v * 3; i++) { const x = 6 + i + (i % 2) - v, h = 4 + hash(i, v + 2) % 6; px(g, PAL.leaf[1], x, 14 - h, 1, h); px(g, PAL.leaf[2], x, 14 - h, 1, h - 2); if (i % 3 === 1) px(g, '#9a5e34', x, 12 - h, 1, 3); else px(g, PAL.leafB[3], x, 14 - h, 1, 1); }
}, null);
// Kleine Zeichen für Knöpfe und Tafeln (11 × 11 wie alle anderen): Schaufel, Erdhügel, Brücke, Floß, Fluss, Bach, Kahn
export const FLUSS_ICONS = new Set(['graben', 'zuschuetten', 'bruecke', 'floss', 'fluss', 'bach', 'kahn']);
export const icon = name => sprite(11, 11, g => {
  const W = PAL.water, w = (y, a) => { px(g, W[1], 1, y, 9, 3); for (const x of a) px(g, W[3], x, y + 1, 2, 1); };
  if (name === 'graben') {
    for (let i = 0; i < 5; i++) { px(g, '#a86a3a', 8 - i, 1 + i, 2, 1); px(g, '#e0a868', 9 - i, 1 + i, 1, 1); }
    px(g, '#aab0be', 1, 5, 4, 4); px(g, '#eef0f8', 2, 5, 2, 3); px(g, '#7a8094', 1, 8, 3, 1); px(g, '#7a8094', 1, 9, 1, 1);
  } else if (name === 'zuschuetten') {
    for (let i = 0; i < 4; i++) { px(g, '#a05c34', 5 - i, 2 + i, i * 2 + 1, 1); px(g, '#d09058', 5, 2 + i, i + 1, 1); }
    w(6, [2, 6]); px(g, '#a05c34', 2, 6, 7, 1); px(g, '#6c3e26', 3, 7, 5, 1);
  } else if (name === 'bruecke') {
    w(6, [1, 7]);
    for (let i = 0; i < 9; i++) { const y = [5, 4, 3, 3, 3, 3, 3, 4, 5][i]; px(g, '#c08548', 1 + i, y, 1, 2); px(g, '#f0c488', 1 + i, y - (i % 2 ? 1 : 2), 1, i % 2 ? 1 : 2); }
  } else if (name === 'bach') {
    // schmales Wasser zwischen zwei kleinen Häusern
    for (const [i, x] of [4, 4, 5, 5, 5, 4, 4, 5, 5].entries()) { px(g, W[1], x, 1 + i, 3, 1); px(g, i % 3 ? W[0] : W[3], x + 1, 1 + i, 1, 1); }
    for (const [x, y] of [[1, 2], [8, 5]]) { px(g, '#d85a40', x, y, 3, 2); px(g, '#ff9a78', x, y, 2, 1); px(g, '#f4e4bc', x, y + 2, 3, 2); px(g, '#7c4828', x + 1, y + 3, 1, 1); }
  } else if (name === 'kahn') {
    w(8, [1, 7]);
    px(g, '#d49c62', 1, 6, 9, 1); px(g, '#a86a3a', 2, 7, 7, 1); px(g, '#7c4828', 3, 8, 5, 1);
    px(g, '#dca468', 2, 3, 3, 3); px(g, '#fff0c8', 2, 3, 2, 1); px(g, '#e0b070', 6, 3, 3, 3); px(g, '#fff0c8', 6, 3, 2, 1);
  } else if (name === 'floss') {
    w(7, [1, 7]);
    px(g, '#a86a3a', 1, 6, 9, 2); px(g, '#e0b070', 1, 6, 9, 1); px(g, '#5c3820', 3, 1, 1, 5); px(g, '#e8443a', 4, 1, 3, 1); px(g, '#e8443a', 4, 2, 2, 1); px(g, '#dca468', 6, 4, 3, 2); px(g, '#fff0c8', 6, 4, 3, 1);
  } else {
    for (const [i, x] of [1, 2, 3, 3, 2, 2, 3, 4, 4].entries()) { px(g, W[1], x, 1 + i, 5, 1); px(g, i % 3 ? W[0] : W[3], x + 1, 1 + i, 3, 1); }
  }
});
// Bild für den Laden: ein Stück Fluss mit einem Floß
export const flussBild = () => cached('flussbild', () => sprite(36, 26, o => {
  const W = PAL.water;
  px(o, PAL.sand[1], 1, 4, 34, 18); px(o, '#8a5434', 1, 5, 34, 2); px(o, W[4], 1, 7, 34, 2); px(o, W[1], 1, 9, 34, 11); px(o, W[2], 1, 19, 34, 1);
  for (const [x, y, l] of [[3, 11, 4], [26, 10, 5], [29, 16, 4], [2, 17, 5]]) px(o, W[3], x, y, l, 1);
  const f = floss('holz').img; o.drawImage(f, 0, 0, 34, 40, 2, -13, 34, 40);
}));
// Bild für den Laden: ein schmaler Bach mit einem Kahn, oben und unten je ein Dach
export const bachBild = () => cached('bachbild', () => sprite(36, 26, o => {
  const W = PAL.water, L = PAL.leaf;
  px(o, L[1], 1, 1, 34, 24); for (let i = 0; i < 9; i++) px(o, L[i % 2 ? 0 : 2], 2 + hash(i, 3) % 31, 2 + hash(i, 8) % 21, 2, 1);
  px(o, PAL.sand[1], 1, 10, 34, 9); px(o, '#8a5434', 1, 11, 34, 1); px(o, W[4], 1, 12, 34, 1); px(o, W[1], 1, 13, 34, 5);
  for (const [x, y, l] of [[3, 14, 4], [28, 13, 4], [25, 16, 3]]) px(o, W[3], x, y, l, 1);
  for (const [x, y] of [[4, 1], [22, 1]]) { px(o, '#f4e4bc', x + 1, y + 5, 8, 4); px(o, '#7c4828', x + 4, y + 6, 2, 3); px(o, '#b04838', x, y + 2, 10, 4); px(o, '#e87858', x + 1, y + 1, 8, 2); }
  const f = kahn('holz').img; o.drawImage(f, 0, 0, 26, 28, 5, -2, 26, 28);
}));
// Bild für den Laden: das Wasserrad im Fluss
export const radBild = () => cached('radbild', () => sprite(36, 30, o => {
  const W = PAL.water;
  px(o, '#8a5434', 1, 19, 34, 2); px(o, W[4], 1, 21, 34, 1); px(o, W[1], 1, 22, 34, 7); for (const [x, y, l] of [[3, 24, 4], [27, 23, 5], [25, 27, 4], [5, 27, 3]]) px(o, W[3], x, y, l, 1);
  const b = radbock(), f = wasserrad(1); o.drawImage(b.img, 18 - b.ax, 25 - b.ay); o.drawImage(f.img, 18 - f.ax, 25 - f.ay);
}));
// Bild für den Laden: ein Stück Straße mit Laterne
export const wegBild = () => cached('wegbild', () => sprite(38, 26, o => {
  const D = PAL.sand;
  for (let x = 1; x < 37; x++) {
    const y = 11 + Math.round(Math.sin(x / 6) * 1.6);
    px(o, D[2], x, y - 1, 1, 11); px(o, D[0], x, y, 1, 9); if (x % 5 === 1) px(o, D[1], x, y + 2 + (x * 7) % 5, 2, 1);
  }
  px(o, '#5c3820', 8, 3, 2, 8); px(o, '#3a2a20', 6, 1, 6, 5); px(o, '#ffd860', 7, 2, 4, 3); px(o, '#fff4c0', 8, 2, 2, 1);
  for (const [x, y] of [[26, 7], [30, 22]]) { px(o, '#8e96a8', x, y, 4, 2); px(o, '#c4cad8', x, y - 1, 3, 1); }
}));
