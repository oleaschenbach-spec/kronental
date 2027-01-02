// Die kleinen Leute im Tal: runder Kopf mit zwei Augen, 7 breit und 11 hoch, sie passen also durch jede Haustür.
// Farben kommen aus leute.js (gleich wie im Porträt), der Hut zeigt den Beruf. Tragen sie etwas auf dem Kopf, haben sie keinen Hut auf.
import { px, sprite, cv } from './core.js';
import { mixHex, lookCache } from './look.js';
import { looks, APRON } from './leute.js';
import { FILL } from './werk.js';
import { drawWagon } from './hofwerk.js';

const cached = lookCache();
const LEGS = ['#6a5440', '#4a5878', '#7a6644', '#5c4634'], SHOE = '#3a2418', EYE = '#2a1820', CHEEK = '#f09078', WOOD = '#9a5e34', IRON = '#d8dce6';

// Hut des Berufs. (x, y) = linke obere Ecke der Haare, 6 breit
function hat(o, kind, x, y) {
  switch (kind) {
    case 'holz':      // grüne Mütze mit Feder
      px(o, '#4f9a3a', x, y - 1, 6, 2); px(o, '#8ad05e', x + 2, y - 2, 3, 1); px(o, '#356c26', x, y + 1, 7, 1); px(o, '#fff4d6', x, y - 3, 1, 3); break;
    case 'getreide':  // Strohhut
      px(o, '#f4d470', x - 2, y + 1, 10, 1); px(o, '#e4b848', x, y - 1, 6, 2); px(o, '#fff0a8', x + 2, y - 1, 4, 1); px(o, '#c0502a', x, y, 6, 1); break;
    case 'lehm':      // breiter brauner Hut
      px(o, '#a06a3c', x - 1, y + 1, 8, 1); px(o, '#b87e4a', x, y - 1, 6, 2); px(o, '#dca468', x + 2, y - 1, 3, 1); break;
    case 'wolle':     // Kapuze aus heller Wolle
      px(o, '#fffaf0', x - 1, y, 7, 2); px(o, '#fffaf0', x, y - 1, 6, 1); px(o, '#dccfb8', x - 1, y + 2, 1, 3); break;
    case 'erz':       // Helm mit Lampe
      px(o, '#aab0be', x, y - 1, 6, 2); px(o, '#e2e6ee', x + 2, y - 1, 3, 1); px(o, '#747a8a', x - 1, y + 1, 8, 1); px(o, '#ffe680', x + 4, y - 1, 2, 2); break;
    case 'gold':      // blaues Kopftuch
      px(o, '#3ea8f0', x, y - 1, 6, 3); px(o, '#b4e8ff', x + 2, y - 1, 3, 1); px(o, '#1e6ab0', x - 2, y + 1, 2, 1); px(o, '#1e6ab0', x - 1, y + 2, 1, 2); break;
    case 'koch':      // Kochmütze
      px(o, '#ffffff', x, y - 3, 6, 3); px(o, '#ffffff', x + 1, y, 4, 1); px(o, '#d4d8e6', x, y - 1, 2, 1); px(o, '#c4c8d8', x + 1, y + 1, 4, 1); break;
    case 'schneider': // lila Barett mit Nadel
      px(o, '#a060d8', x - 1, y - 1, 7, 2); px(o, '#c890f4', x + 1, y - 2, 4, 1); px(o, '#6e3aa4', x, y + 1, 6, 1); px(o, '#f0f4ff', x + 5, y - 4, 1, 3); break;
    case 'schreiner': // flache Mütze, Bleistift am Ohr
      px(o, '#c08548', x, y - 1, 6, 2); px(o, '#f0cc94', x + 2, y - 1, 3, 1); px(o, '#8a5a32', x + 3, y + 1, 4, 1); px(o, '#ffd84a', x, y + 2, 2, 1); break;
    case 'schmied':   // rotes Kopftuch
      px(o, '#c43c30', x, y, 6, 2); px(o, '#f07058', x + 2, y, 3, 1); px(o, '#8a2620', x - 2, y + 1, 2, 1); px(o, '#8a2620', x - 1, y + 2, 1, 2); break;
    case 'bau':       // gelber Helm
      px(o, '#f4c22a', x, y - 1, 6, 2); px(o, '#ffe680', x + 2, y - 2, 3, 1); px(o, '#c08a10', x, y + 1, 7, 1); break;
    default:          // Läufer: rote Kappe mit weißer Feder
      px(o, '#e4523e', x, y - 1, 6, 2); px(o, '#ff9a86', x + 2, y - 1, 3, 1); px(o, '#96281c', x + 3, y + 1, 4, 1); px(o, '#ffffff', x, y - 3, 1, 3);
  }
}
// Kopf (5 × 5 Gesicht), k = oberste Zeile der Haare
function head(o, x, k, p, kind, ritter) {
  const [h, hD] = p.skin;
  px(o, h, x - 2, k + 1, 5, 4); px(o, hD, x - 2, k + 4, 5, 1); px(o, h, x, k + 4, 3, 1);
  px(o, EYE, x, k + 3, 1, 1); px(o, EYE, x + 2, k + 3, 1, 1); px(o, CHEEK, x - 1, k + 4, 1, 1);
  if (ritter) { // Helm mit rotem Busch
    px(o, '#c8ccd6', x - 3, k, 6, 2); px(o, '#c8ccd6', x - 3, k + 2, 2, 3); px(o, '#9aa0ae', x - 3, k + 4, 2, 1); px(o, '#ffffff', x, k, 2, 1); px(o, '#9aa0ae', x + 2, k + 1, 1, 1); px(o, '#e4342e', x - 2, k - 2, 4, 2); px(o, '#a82020', x - 4, k - 1, 2, 2);
    return;
  }
  px(o, p.hair, x - 2, k, 5, 2); px(o, p.hair, x - 3, k + 1, 2, 3); px(o, p.hairL, x, k, 2, 1);
  if (p.long) { px(o, p.hair, x - 3, k + 2, 1, 4); px(o, p.hairL, x - 3, k + 5, 1, 1); }
  if (p.beard) { px(o, p.hair, x - 1, k + 4, 4, 1); px(o, p.hair, x, k + 5, 2, 1); }
  if (kind) hat(o, kind, x - 3, k);
}
// Was sie tragen: Holz und Bretter über der Schulter, Garben, Säcke oder eine Kiste mit der Farbe der Ware
const LONG = new Set(['holz', 'bretter', 'holzw', 'kohle']), SACK = new Set(['mehl', 'lehm', 'sand', 'wolle', 'erz', 'gold', 'edel', 'tuch']);
function burden(o, res, x, t, k) {
  const f = FILL[res] || '#ffd84a', hell = mixHex(f, '#ffffff', 0.4), dunkel = mixHex(f, '#2a1a14', 0.3);
  if (LONG.has(res)) { px(o, res === 'kohle' ? f : dunkel, x - 4, t - 1, 9, 2); px(o, res === 'holz' ? '#c88a52' : hell, x - 4, t - 1, 9, 1); px(o, res === 'kohle' ? '#6a6478' : '#f4d29a', x + 4, t - 1, 1, 2); return; }
  // Alles andere tragen sie auf dem Kopf, 7 breit, mit einer dunklen Linie darunter
  x -= 3; k -= 4;
  px(o, '#4a2c20', x + 1, k + 3, 5, 1);
  if (res === 'getreide') { px(o, '#f0c040', x, k, 7, 3); px(o, '#fff0a0', x + 4, k - 1, 3, 2); px(o, '#fff0a0', x, k - 1, 2, 1); px(o, '#c84a32', x + 3, k, 1, 3); px(o, '#b8762a', x, k + 2, 7, 1); }
  else if (SACK.has(res)) { px(o, f, x, k, 7, 3); px(o, f, x + 1, k - 1, 5, 1); px(o, hell, x + 3, k - 1, 3, 2); px(o, dunkel, x, k + 2, 7, 1); px(o, '#c84a32', x + 1, k - 1, 1, 2); }
  else { px(o, '#a8683a', x, k + 1, 7, 2); px(o, '#dca468', x, k + 1, 7, 1); px(o, '#7c4828', x + 3, k + 1, 1, 2); px(o, f, x + 1, k - 1, 5, 2); px(o, hell, x + 3, k - 1, 2, 1); }
}
// Werkzeug in der Hand: up = gehoben
function tool(o, kind, x, t, up) {
  if (kind === 'koch' || kind === 'schneider') { px(o, WOOD, x + 4, t - (up ? 2 : 0), 1, 4); px(o, kind === 'koch' ? '#dca468' : IRON, x + 3, t - (up ? 3 : 1), 3, 1); return; }
  if (kind === 'lehm') { px(o, WOOD, x + 4, t - (up ? 3 : 1), 1, 6); px(o, '#b8bece', x + 3, t + (up ? 2 : 4), 3, 2); return; }
  const kopf = kind === 'getreide' ? '#e8ecf6' : kind === 'schreiner' || kind === 'schmied' ? '#8a90a4' : IRON;
  if (up) { px(o, WOOD, x + 4, t - 4, 1, 6); px(o, kopf, x + 4, t - 5, 3, 2); } else { px(o, WOOD, x + 4, t + 2, 4, 1); px(o, kopf, x + 7, t + 1, 2, 3); }
}
// Eine Figur mit den Füßen bei (x, y)
export function person(o, x, y, look, step, res, mode = 'walk', ritter = false, kind = null, master = false) {
  const p = looks(look), [c, cD, cL] = p.cloth, [h] = p.skin, legs = ritter ? '#6a6e7a' : LEGS[(look >> 1) % LEGS.length];
  const walk = mode === 'walk', up = walk && !step ? 1 : 0, b = y - 2, t = b - 3 - up, k = t - 5, carry = res && mode !== 'work', dress = p.dress && !ritter;
  if (walk && step) { px(o, legs, x - 2, b, 1, 1); px(o, legs, x + 2, b, 1, 1); px(o, SHOE, x - 3, b + 1, 2, 1); px(o, SHOE, x + 2, b + 1, 2, 1); }
  else { px(o, legs, x - 1, b - up, 1, 1 + up); px(o, legs, x + 1, b - up, 1, 1 + up); px(o, SHOE, x - 1, b + 1, 1, 1); px(o, SHOE, x + 1, b + 1, 1, 1); }
  // Rumpf mit Gürtel oder Rock
  px(o, c, x - 2, t, 5, 3); px(o, cL, x, t, 3, 1); px(o, cD, x - 2, t + 1, 1, 2);
  if (dress) { px(o, c, x - 2, t + 2, 5, 2); px(o, cD, x - 2, t + 3, 5, 1); } else px(o, '#6a4424', x - 2, t + 2, 5, 1);
  if (ritter) { px(o, '#c8ccd6', x - 2, t, 1, 2); px(o, '#c8ccd6', x + 2, t, 1, 2); px(o, '#ffd84a', x, t + 1, 1, 1); }
  else if (APRON[kind]) px(o, APRON[kind][0], x, t + 1, 2, dress ? 3 : 2);
  if (master) { px(o, '#ffd84a', x - 2, t, 2, 1); px(o, '#ffe680', x, t + 1, 1, 1); px(o, '#ffd84a', x + 1, t + 2, 2, 1); }
  // Arme: nach oben, wenn sie etwas tragen
  const arm = ritter ? '#9aa0ae' : c;
  if (carry) { px(o, cD, x - 3, t - 1, 1, 2); px(o, arm, x + 3, t - 1, 1, 2); }
  else {
    px(o, cD, x - 3, t + 1, 1, 1); px(o, h, x - 3, t + 2 - (walk && step ? 1 : 0), 1, 1);
    if (mode !== 'work') { px(o, arm, x + 3, t + 1, 1, 1); px(o, h, x + 3, t + 2 - up, 1, 1); }
  }
  head(o, x, k, p, carry && !LONG.has(res) ? null : kind, ritter);
  if (carry) burden(o, res, x, t, k);
  if (mode === 'work') { tool(o, kind, x, t, !!step); px(o, h, x + 3, t + 1, 1, 1); }
}
const flip = (base, left) => { if (!left) return base; const [c, g] = cv(base.width, base.height); g.translate(base.width, 0); g.scale(-1, 1); g.drawImage(base, 0, 0); return c; };

// Bilder für die Welt. FOOT = Fußpunkt im Bild (24 × 24), auch gespiegelt
export const FOOT = [12, 22], CART = [16, 22];
// look = Nummer, step = 0 oder 1 (Beine), left = schaut nach links, res = was sie tragen (oder null), mode = 'walk' | 'work' | 'stand',
// ritter = Helm und Wappenrock, kind = Beruf (Hut und Schürze), master = Meister (goldene Schärpe)
export const walker = (look, step, left, res, mode = 'walk', ritter = false, kind = null, master = false) =>
  cached([look, step, left, res, mode, ritter, kind, master].join(), () => flip(sprite(24, 24, o => person(o, left ? 11 : 12, 22, look, step, res, mode, ritter, kind, master)), left));
// Träger mit Kutsche (32 × 24)
export const wagon = (look, step, left, res) => cached(['wagen', look, step, left, res].join(), () => {
  const p = looks(look), [c, cD, cL] = p.cloth;
  return flip(sprite(32, 24, o => {
    // Der Kutscher sitzt vorn auf dem Bock
    o.save(); o.translate(left ? 2 : 3, 5);
    drawWagon(o, step, res ? FILL[res] || '#ffd84a' : null);
    px(o, c, 9, 6, 5, 4); px(o, cL, 11, 6, 3, 1); px(o, cD, 9, 7, 1, 3); px(o, p.skin[0], 14, 8, 1, 1); px(o, '#5a3a1a', 15, 8, 4, 1);
    head(o, 11, 1, p, 'carry', false);
    o.restore();
  }), left);
});

// Laterne in der Hand eines Trägers (5 × 7), sie leuchtet abends (Schein zeichnet world.js)
export const lantern = on => cached(`laterne${on}`, () => sprite(7, 9, o => {
  px(o, '#3a3440', 2, 1, 3, 1); px(o, '#3a3440', 3, 0, 1, 1);
  px(o, '#5a5264', 1, 2, 5, 1); px(o, on ? '#ffe070' : '#c8b890', 2, 3, 3, 3); px(o, on ? '#fffbe0' : '#e8dcc0', 3, 3, 1, 2); px(o, '#5a5264', 1, 6, 5, 1);
}));
