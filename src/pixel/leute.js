// Pixel-Grafiken für die Einwohner im Fürstenhof: Farben der Leute, Berufskleidung (Hüte und Schürzen), Porträts
// und die Symbole für Berufe, Fähigkeiten und Eigenschaften (9 × 9 Raster wie in waren.js).
import { px, sprite } from './core.js';
import { lookCache } from './look.js';

export const CLOTH = [['#d8463a', '#a02e26'], ['#3e64d0', '#2a4498'], ['#4f9a3a', '#356c26'], ['#8a50c8', '#62369a'], ['#e0a020', '#a8740e'], ['#3aa8a0', '#267670'], ['#c8643a', '#944422'], ['#6a7a8a', '#4a5866']];
export const SKIN = [['#f2c49c', '#d8a47a'], ['#e0aa7a', '#c08a5a'], ['#b87a4e', '#966040'], ['#f6d2b0', '#dcb08e']];
export const HAIR = ['#6a3e1e', '#2a1a10', '#e0b050', '#a04a1e', '#8a8a8a', '#4a2a14'];

// Aussehen aus der Nummer: Die Vornamen wechseln sich ab (Anna, Karl, Grete, Jakob ...), gerade Nummern sind Frauen
export function looks(look) {
  const v = n => Math.floor(look / n) % 997, woman = look % 2 === 0;
  return { cloth: CLOTH[(look + (look >> 3)) % CLOTH.length], skin: SKIN[v(3) % SKIN.length], hair: HAIR[v(5) % HAIR.length], woman, long: woman && v(4) % 3 > 0, beard: !woman && v(6) % 2 === 0, dress: woman && v(2) % 3 > 0 };
}

// ---------- Hüte und Schürzen der kleinen Figuren (Kopf bei x − 1 bis x + 2, hy = oberste Zeile des Gesichts) ----------
export function hat(o, kind, x, hy) {
  switch (kind) {
    case 'holz':     // grüne Mütze mit Feder
      px(o, '#4f9a3a', x - 2, hy - 1, 5, 2); px(o, '#7ccf5a', x - 1, hy - 2, 3, 1); px(o, '#356c26', x - 2, hy, 6, 1); px(o, '#f4f0e0', x - 2, hy - 3, 1, 2); break;
    case 'getreide': // Strohhut
      px(o, '#f0d070', x - 3, hy, 8, 1); px(o, '#e0b850', x - 1, hy - 2, 4, 2); px(o, '#fff0b0', x - 1, hy - 2, 2, 1); px(o, '#a8501e', x - 1, hy - 1, 4, 1); break;
    case 'lehm':     // breiter brauner Hut
      px(o, '#8a5a32', x - 3, hy, 7, 1); px(o, '#a8703a', x - 1, hy - 2, 4, 2); px(o, '#c08a50', x - 1, hy - 2, 2, 1); break;
    case 'wolle':    // Kapuze aus heller Wolle
      px(o, '#f8f2e2', x - 2, hy - 1, 5, 2); px(o, '#ffffff', x - 1, hy - 2, 3, 1); px(o, '#e0d4bc', x - 2, hy + 1, 1, 3); px(o, '#c8b898', x - 2, hy + 3, 1, 1); break;
    case 'erz':      // Helm mit Lampe
      px(o, '#9aa0ae', x - 2, hy - 1, 5, 2); px(o, '#d8dce6', x - 1, hy - 2, 3, 1); px(o, '#6a6e7a', x - 2, hy, 6, 1); px(o, '#ffe680', x + 2, hy - 2, 2, 2); px(o, '#ffffff', x + 3, hy - 2, 1, 1); break;
    case 'gold':     // blaues Kopftuch
      px(o, '#3ea8f0', x - 1, hy - 1, 4, 2); px(o, '#b4e8ff', x - 1, hy - 1, 2, 1); px(o, '#1e6ab0', x - 3, hy, 2, 1); px(o, '#1e6ab0', x - 3, hy + 1, 1, 2); break;
    case 'koch':     // hohe Kochmütze
      px(o, '#ffffff', x - 1, hy - 4, 4, 5); px(o, '#ffffff', x - 2, hy - 4, 6, 2); px(o, '#d8dce8', x + 2, hy - 4, 1, 4); px(o, '#c4c8d8', x - 1, hy, 4, 1); break;
    case 'schneider': // lila Barett mit Nadel
      px(o, '#a060d8', x - 3, hy - 1, 7, 2); px(o, '#c890f4', x - 2, hy - 2, 4, 1); px(o, '#6e3aa4', x - 1, hy, 4, 1); px(o, '#f0f4ff', x + 3, hy - 3, 1, 3); break;
    case 'schreiner': // flache Mütze, Bleistift am Ohr
      px(o, '#c08548', x - 2, hy - 1, 5, 2); px(o, '#ecc488', x - 2, hy - 1, 3, 1); px(o, '#8a5a32', x + 2, hy, 2, 1); px(o, '#ffd84a', x - 2, hy + 1, 2, 1); break;
    case 'schmied':  // rotes Kopftuch
      px(o, '#b0342c', x - 1, hy - 1, 4, 2); px(o, '#e4604e', x - 1, hy - 1, 2, 1); px(o, '#7a1e18', x - 3, hy, 2, 1); px(o, '#7a1e18', x - 3, hy + 1, 1, 1); break;
    case 'bau':      // gelber Helm
      px(o, '#f4c22a', x - 2, hy - 1, 5, 2); px(o, '#ffe680', x - 1, hy - 2, 3, 1); px(o, '#c08a10', x - 2, hy, 6, 1); break;
    default:         // Läufer: rote Kappe mit weißer Feder
      px(o, '#e4523e', x - 2, hy - 1, 5, 2); px(o, '#ff8a78', x - 1, hy - 1, 2, 1); px(o, '#96281c', x + 2, hy, 2, 1); px(o, '#ffffff', x - 3, hy - 3, 1, 3);
  }
}
const APRON = { koch: ['#ffffff', '#d0d4e0'], schmied: ['#7a4a24', '#5a3216'], schreiner: ['#ecc488', '#b88848'], bau: ['#d87848', '#a04c2e'], schneider: ['#e8d4f8', '#b89cd4'] };
export function apron(o, kind, x, y, w, h) {
  const a = APRON[kind];
  if (a) { px(o, a[0], x, y, w, h); px(o, a[1], x, y + h - 1, w, 1); }
}

// ---------- Porträts (22 × 22 mit Umriss): Kopf und Schultern, mit dem Hut des Berufs ----------
const cached = lookCache();
export function portrait(look, kind = null, { ritter = false, master = false } = {}) {
  return cached(['kopf', look, kind, ritter, master].join(), () => sprite(22, 22, o => {
    const { cloth: [cl, clD], skin: [sk, skD], hair, woman, long, beard } = looks(look);
    const X = 6, Y = 6;   // linke obere Ecke des Gesichts (10 × 10)
    // Schultern
    px(o, cl, 3, 17, 16, 4); px(o, cl, 5, 16, 12, 1); px(o, clD, 3, 20, 16, 1); px(o, clD, 17, 17, 2, 4); px(o, 'rgba(255,255,255,0.3)', 4, 17, 5, 1);
    const a = APRON[kind];
    if (a) { px(o, a[0], 7, 18, 8, 3); px(o, a[1], 7, 17, 1, 2); px(o, a[1], 14, 17, 1, 2); px(o, a[1], 7, 20, 8, 1); }
    if (ritter) { px(o, '#c8ccd6', 3, 17, 4, 3); px(o, '#ffffff', 3, 17, 3, 1); px(o, '#9aa0ae', 15, 17, 4, 3); px(o, '#c8ccd6', 15, 17, 2, 1); }
    // lange Haare hinter dem Gesicht
    const len = long ? 11 : 8;
    if (woman) { px(o, hair, X - 2, Y + 1, 3, len); px(o, hair, X + 9, Y + 1, 3, len); px(o, 'rgba(0,0,0,0.25)', X + 11, Y + 2, 1, len - 1); }
    // Hals und Gesicht
    px(o, skD, 9, 15, 4, 2);
    px(o, sk, X, Y, 10, 9); px(o, sk, X + 1, Y + 9, 8, 1); px(o, skD, X + 9, Y + 1, 1, 8); px(o, skD, X + 1, Y + 9, 8, 1); px(o, sk, X - 1, Y + 4, 1, 2); px(o, skD, X + 10, Y + 4, 1, 2);
    // Augen, Nase, Mund, Wangen
    px(o, '#ffffff', X + 2, Y + 4, 2, 2); px(o, '#ffffff', X + 6, Y + 4, 2, 2); px(o, '#2a1a10', X + 3, Y + 4, 1, 2); px(o, '#2a1a10', X + 7, Y + 4, 1, 2);
    px(o, hair, X + 2, Y + 3, 2, 1); px(o, hair, X + 6, Y + 3, 2, 1); px(o, skD, X + 5, Y + 5, 1, 2); px(o, '#f09a86', X + 1, Y + 6, 1, 1); px(o, '#f09a86', X + 8, Y + 6, 1, 1);
    if (beard) { px(o, hair, X, Y + 6, 1, 3); px(o, hair, X + 9, Y + 6, 1, 3); px(o, hair, X + 1, Y + 7, 8, 3); px(o, hair, X + 3, Y + 10, 4, 1); px(o, '#c8463a', X + 4, Y + 8, 2, 1); px(o, 'rgba(255,255,255,0.2)', X + 2, Y + 7, 2, 1); }
    else { px(o, '#b0483a', X + 3, Y + 7, 4, 1); px(o, '#f4a090', X + 4, Y + 8, 2, 1); }
    // Haare oben
    px(o, hair, X, Y - 1, 10, 3); px(o, hair, X + 1, Y - 2, 8, 1); px(o, hair, X - 1, Y, 1, 4); px(o, hair, X + 10, Y, 1, 4); px(o, 'rgba(255,255,255,0.25)', X + 2, Y - 1, 3, 1);
    if (ritter) {
      px(o, '#c8ccd6', X - 1, Y - 3, 12, 5); px(o, '#ffffff', X, Y - 3, 5, 1); px(o, '#9aa0ae', X + 9, Y - 2, 2, 8); px(o, '#c8ccd6', X - 1, Y + 1, 1, 6); px(o, '#f4c22a', X - 1, Y + 1, 12, 1); px(o, '#e4342e', X + 3, Y - 6, 7, 3); px(o, '#a82020', X + 8, Y - 4, 4, 3); px(o, '#ff8a78', X + 4, Y - 6, 3, 1);
    } else if (kind) bigHat(o, kind, X, Y);
    // Meister: goldenes Halsband mit Stern
    if (master) { px(o, '#f4c22a', 6, 16, 10, 1); px(o, '#ffe680', 6, 16, 4, 1); px(o, '#c08a10', 10, 17, 2, 1); px(o, '#ffe680', 10, 18, 2, 1); px(o, '#f4c22a', 9, 19, 4, 1); px(o, '#f4c22a', 10, 20, 2, 1); }
  }));
}
function bigHat(o, kind, X, Y) {
  switch (kind) {
    case 'holz':
      px(o, '#4f9a3a', X - 1, Y - 2, 12, 3); px(o, '#4f9a3a', X + 1, Y - 4, 8, 2); px(o, '#7ccf5a', X + 2, Y - 4, 4, 1); px(o, '#356c26', X - 2, Y, 14, 1); px(o, '#f4f0e0', X, Y - 6, 1, 4); px(o, '#e4523e', X + 1, Y - 5, 1, 3); break;
    case 'getreide':
      px(o, '#f0d070', X - 4, Y, 18, 1); px(o, '#c89a30', X - 3, Y + 1, 16, 1); px(o, '#e8c458', X, Y - 5, 10, 5); px(o, '#fff0b0', X + 1, Y - 5, 5, 1); px(o, '#c89a30', X + 8, Y - 4, 2, 4); px(o, '#b0482a', X, Y - 1, 10, 1); break;
    case 'lehm':
      px(o, '#8a5a32', X - 3, Y, 16, 1); px(o, '#a8703a', X, Y - 4, 10, 4); px(o, '#c89058', X + 1, Y - 4, 5, 1); px(o, '#6e4422', X, Y - 1, 10, 1); break;
    case 'wolle':
      px(o, '#f8f2e2', X - 1, Y - 3, 12, 4); px(o, '#ffffff', X + 1, Y - 4, 8, 1); px(o, '#e0d4bc', X - 2, Y - 1, 2, 10); px(o, '#e0d4bc', X + 10, Y - 1, 2, 10); px(o, '#ffffff', X - 2, Y, 1, 7); for (const x of [1, 4, 7]) px(o, '#d8cab0', X + x, Y - 2, 1, 1); break;
    case 'erz':
      px(o, '#9aa0ae', X - 1, Y - 3, 12, 4); px(o, '#c8ccd6', X + 1, Y - 4, 8, 1); px(o, '#e8ecf4', X + 1, Y - 3, 3, 1); px(o, '#6a6e7a', X - 2, Y, 14, 1); px(o, '#8a5a32', X + 3, Y - 4, 4, 4); px(o, '#ffe680', X + 4, Y - 3, 2, 2); px(o, '#ffffff', X + 4, Y - 3, 1, 1); break;
    case 'gold':
      px(o, '#3ea8f0', X - 1, Y - 3, 12, 4); px(o, '#b4e8ff', X + 1, Y - 3, 5, 1); px(o, '#1e6ab0', X - 1, Y, 12, 1); px(o, '#1e6ab0', X - 3, Y, 2, 2); px(o, '#3ea8f0', X - 4, Y + 1, 2, 3); for (const x of [2, 5, 8]) px(o, '#ffffff', X + x, Y - 1, 1, 1); break;
    case 'koch':
      px(o, '#ffffff', X, Y - 2, 10, 3); px(o, '#ffffff', X - 1, Y - 5, 12, 4); px(o, '#c8ccdc', X + 3, Y - 4, 1, 3); px(o, '#c8ccdc', X + 6, Y - 4, 1, 3); px(o, '#dce0ec', X + 9, Y - 5, 2, 4); px(o, '#c4c8d8', X, Y, 10, 1); break;
    case 'schneider':
      px(o, '#a060d8', X - 3, Y - 3, 14, 3); px(o, '#c890f4', X - 2, Y - 4, 9, 1); px(o, '#6e3aa4', X - 1, Y, 12, 1); px(o, '#6e3aa4', X - 3, Y - 1, 3, 1); px(o, '#f0f4ff', X + 9, Y - 6, 1, 5); px(o, '#ffd84a', X + 9, Y - 1, 1, 1); break;
    case 'schreiner':
      px(o, '#c08548', X - 1, Y - 3, 12, 3); px(o, '#ecc488', X, Y - 3, 6, 1); px(o, '#8a5a32', X - 1, Y, 14, 1); px(o, '#ffd84a', X - 2, Y + 3, 1, 4); px(o, '#f2a0a0', X - 2, Y + 2, 1, 1); px(o, '#2a1a10', X - 2, Y + 7, 1, 1); break;
    case 'schmied':
      px(o, '#b0342c', X - 1, Y - 3, 12, 4); px(o, '#e4604e', X + 1, Y - 3, 5, 1); px(o, '#7a1e18', X - 1, Y, 12, 1); px(o, '#7a1e18', X + 11, Y, 2, 2); px(o, '#b0342c', X + 12, Y + 1, 2, 3); px(o, '#3a3a3a', X + 8, Y + 7, 1, 1); px(o, '#3a3a3a', X + 1, Y + 7, 1, 1); break;
    case 'bau':
      px(o, '#f4c22a', X - 1, Y - 3, 12, 3); px(o, '#f4c22a', X + 1, Y - 4, 8, 1); px(o, '#ffe680', X + 1, Y - 3, 4, 1); px(o, '#c08a10', X - 2, Y, 14, 1); px(o, '#c08a10', X + 4, Y - 5, 2, 4); break;
    default:
      px(o, '#e4523e', X - 1, Y - 3, 12, 3); px(o, '#ff8a78', X, Y - 3, 5, 1); px(o, '#96281c', X - 1, Y, 14, 1); px(o, '#ffffff', X - 1, Y - 6, 1, 4); px(o, '#ffffff', X, Y - 5, 1, 3); px(o, '#d0d4e0', X + 1, Y - 4, 1, 2);
  }
}

// ---------- Symbole ----------
function grid(g, x, y, rows, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (pal[row[i]]) px(g, pal[row[i]], x + i, y + j, 1, 1); }); }
const W = { b: '#8a5a32', B: '#c08548', L: '#ecc488', d: '#6e4422', S: '#c8ccd6', s: '#7a828e', w: '#ffffff', G: '#f4c22a', g: '#c08a10', Y: '#ffe680' };
const ICONS = {
  // Berufe
  job_holz: [['.wSS.....', 'wSSSs.bb.', 'SSSSSbB..', 'SSSSbB...', '.sSbB....', '..bBs....', '.bB......', 'bB.......', 'b........'], W],
  job_getreide: [['..SSSS...', '.wS..SS..', 'wS....Ss.', 'S......s.', '......Ss.', '.....Ss..', '....bB...', '...bB....', '..bB.....'], W],
  job_lehm: [['......LBb', '.......b.', '......bB.', '.....bB..', 'wSS.bB...', 'SSSbB....', 'SSSSs....', 'SSSs.....', '.ss......'], W],
  job_wolle: [['...LBB...', '..B..bB..', '......B..', '.wwww.B..', 'wwwwwwB..', 'kkwwwwB..', 'kkwwwwB..', '.wwwwWB..', '.k..k.B..'], { ...W, k: '#4a3a34', W: '#d8d0c4' }],
  job_erz: [['..wSSS...', '.wS.bSS..', 'wS..Bb.S.', 'S...Bb..s', 'S...Bb..s', '....Bb...', '....Bb...', '....Bb...', '....db...'], W],
  job_gold: [['.........', '..G...Y..', '.....G...', 'bBBBBBBBb', 'bccCcccCb', '.bcccccb.', '..bbbbb..', '...c.c...', '..c...c..'], { ...W, c: '#4ab0f8', C: '#ffe680' }],
  job_koch: [['..www.ww.', '.wwwwwwww', '.wwwwwwWw', '.wWwwWwww', '..wwwwww.', '..wWwWwW.', '..wwwwww.', '..rrrrrr.', '.........'], { w: '#ffffff', W: '#c8ccdc', r: '#d8463a' }],
  job_schneider: [['Ss.....sS', 'wSs...sSS', '.wSs.sSS.', '..wSsSS..', '...wSS...', '..rrSrr..', '.r.r.r.r.', '.r.r.r.r.', '..r...r..'], { ...W, r: '#d8463a' }],
  job_schreiner: [['......LBb', '.....LB.b', 'SSSSSBBbb', 'wSSSSSB.b', 's.wSSSSBb', '.s.s.SSSb', '...s.s.s.', '.........', '..L.L..L.'], W],
  job_schmied: [['....bB...', '.wSSbB...', '.SSSSB...', '.ssssb...', '.........', 'wSSSSSSSS', '.sSSSSss.', '...kkk...', '..kkkkk..'], { ...W, k: '#4a4e58' }],
  job_bau: [['......bB.', '.....bB..', 'wSS.s....', 'SSSSs....', 'SSSs.....', '.........', 'rrrLrrrLr', 'RRRLRRRLR', 'LrrrrLrrr'], { ...W, r: '#ec8a5c', R: '#c0562e' }],
  job_carry: [['..LLL....', '.LBBBb...', '.LBBBb...', '.dbdbd...', '.LBBBbrr.', '.dbdbdrR.', '....rrrR.', '...RrRrRR', '...RR.RR.'], { ...W, r: '#d8a060', R: '#8a4a20' }],
  // Stufen und Meister
  m_meister: [['r.......r', 'rr.YGg.rr', '.rYGGGgr.', '.YGGwGGg.', '.GGwwwGg.', '.GGGwGGg.', '.gGGGGgg.', '.Rrggg.R.', 'RR.....RR'], { ...W, r: '#e4523e', R: '#a82820' }],
  m_lehrling: [['....w....', '..bbbbb..', 'bbBBBBBbb', '.bbbbbbb.', '...bbb..Y', '..BBBBB.Y', '..wWwWw.G', '..wwwww.G', '.........'], { ...W, b: '#3e5cc0', B: '#7a9cf0', W: '#c8ccdc' }],
  // Eigenschaften
  tr_frueh: [['....Y....', '.Y..Y..Y.', '..Y...Y..', '...oOo...', 'YY.OOO.YY', '..OOOOO..', 'mMMMMMMMm', '.nnnnnnn.', '...nnn...'], { Y: '#ffe680', O: '#ffb030', o: '#ffd860', m: '#4f9a3a', M: '#7ccf5a', n: '#356c26' }],
  tr_lang: [['..YYY....', '.YGG..zzz', 'YGG.....z', 'YG.....z.', 'YG....zzz', 'YGG......', 'gGGG..G..', '.gGGGGG..', '..gggg...'], { ...W, z: '#8ab0f0' }],
  tr_vielfrass: [['.....pPP.', '....pPPPP', '...PPPPPP', '...PPPPPq', '..wPPPPq.', '..wwPqq..', '.ww......', 'www......', '.w.......'], { p: '#f0b070', P: '#c8703a', q: '#8e4418', w: '#f8f0e0' }],
  tr_genuegsam: [['....b.gg.', '....bgG..', '.rRRbRRr.', 'rwRRRRRRr', 'RwRRRRRRD', 'RRRRRRRRD', 'RRRRRRRDD', '.RRRRRDD.', '..RD.DD..'], { b: '#6e4422', g: '#7ccf5a', G: '#4f9a3a', r: '#ff8a78', R: '#e4342e', D: '#a01c1c', w: '#ffffff' }],
  tr_schlau: [['....Y....', '.bbb.bbb.', 'bwwwbwwwb', 'bwkwbwkwb', 'bwwwbwwwb', 'bwkwbwkwb', 'bwwwbwwwb', 'bbbbbbbbb', '...rr....'], { b: '#3e64d0', w: '#fff8e4', k: '#a89878', Y: '#ffe680', r: '#d8463a' }],
  tr_gesellig: [['.........', '.rr...rr.', 'rwRr.rRRr', 'rwRRRRRRD', 'rRRRRRRRD', '.RRRRRRD.', '..RRRRD..', '...RRD...', '....D....'], { r: '#ff8a98', R: '#ec3e5c', D: '#a81c3a', w: '#ffffff' }],
  tr_flink: [['....bBBb.', '....bBBb.', 'ww..bBBb.', '.wwwbBBb.', 'www.bBBb.', '.wwwbBBBb', '..w.bBBBB', '....ddddd', '...d.....'], { ...W }],
  tr_glueck: [['..GG.GG..', '.GHGGHGG.', '.GGGGGGG.', '..GGgGG..', '.GGGgGGG.', '.GHGgGHG.', '..GG.gG..', '......g..', '.......g.'], { G: '#4fae3a', H: '#a0e880', g: '#2e7020' }],
  tr_genau: [['..sSSs...', '.scccCs..', 'scwcccCs.', 'scwcccCs.', 'scccccCs.', '.scccCs..', '..ssssBb.', '......BBb', '.......bb'], { ...W, c: '#a4e4fa', C: '#62bce4' }],
  tr_ordentlich: [['.......bB', '......bB.', '.....bB..', '....bB...', '..rrB....', '.YrrR....', 'YGYGg....', 'GYGg.....', '.Gg......'], { ...W, r: '#e4523e', R: '#a82820' }],
  // Wirkungen der Fähigkeiten
  fx_more: [['.GYG.GYG.', 'BLLLBLLLb', 'BbBbBbBbb', '.bbb.bbb.', '..GYGGY..', '.BLLLLLb.', '.BbBbBbb.', '.BLBLBLb.', '..bbbbb..'], W],
  fx_free: [['....GGG..', '..GG...G.', '.G..BB..G', 'G..BLLb..', 'G..BLLb.G', '...bbbb.G', 'G......G.', '.G...GG..', '..GGG....'], { ...W, G: '#4fae3a' }],
  fx_guete: [['....Y....', '....Y....', '...YGG...', 'YYYGGGGGG', '.YGGGGGg.', '..GGGGg..', '..GGGGg..', '.GGg.Ggg.', '.Gg...gg.'], W],
  fx_tempo: [['.....YY..', '....YG...', '...YG....', '..YGGGG..', '.YGGGGg..', '....Gg...', '...Gg....', '..Gg.....', '..g......'], W],
  fx_team: [['.r.......', 'brrrr.rrr', 'bRrrrrrr.', 'bRRrRRrr.', 'brrrrrrrr', 'b.rrr.RRR', 'b........', 'b........', 'd........'], { ...W, r: '#e4523e', R: '#ffd84a' }],
  fx_winter: [['....c....', '.c..w..c.', '..c.w.c..', '...cwc...', 'cwwwwwwwc', '...cwc...', '..c.w.c..', '.c..w..c.', '....c....'], { c: '#62bce4', w: '#dcf6ff' }],
};
ICONS.fx_load = ICONS.job_carry;
ICONS.fx_walk = ICONS.tr_flink;
export const LEUTE_ICONS = new Set(Object.keys(ICONS));
export const leuteIcon = name => sprite(11, 11, g => grid(g, 1, 1, ...ICONS[name]));
// Welches Symbol passt zu einer Fähigkeit? (nach ihrer Wirkung, bei einem Fund die Ware selbst)
export const skillIcon = s => (s.fx.find ? s.fx.find[0] : `fx_${Object.keys(s.fx)[0]}`);
