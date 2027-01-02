// Drei komplette Looks für das ganze Spiel (Einstellungen → Grafik). Jeder Look beschreibt:
//   pal    Farben der Welt (Gras, Bäume, Dächer, Wasser …), siehe PAL
//   tone   Farbstimmung: alle übrigen Farben im Code laufen in px() durch diese Umrechnung,
//          so passen auch Ritter, Symbole, Karten und der Fürstenhof automatisch zum Look
//   line   farbige Umrisse statt schwarzer (siehe outline() in core.js)
//   tree, gap, blossom, autumn   Form, Abstand und Mischung der Bäume
//   shade, light   Schattenwurf und Lichtstimmung über der ganzen Landschaft
//   ui     Farben der gezeichneten Oberfläche (Schriftzug, Knöpfe, Karten, Uhr)
//   css    Farben der Fenster und Texte (landen als Variablen in style.css), Formen in looks.css
// LOOK und PAL bleiben immer dieselben Objekte, useLook() füllt sie nur neu. Deshalb kann man mitten
// im Spiel umschalten; Zwischenspeicher für Bilder müssen den Look im Schlüssel haben (lookCache).

const L1 = {
  id: 1, name: 'Sonnental', text: 'Frisch, klar und warm', font: 'Crownlet Klar',
  tone: { sat: 0.96, gamma: 0.96, lift: [44, 28, 24], gain: [255, 253, 246] },
  line: { k: 0.42, m: 0.5, ink: [62, 34, 30], top: 1.12 },
  tree: 'wolke', gap: 11, blossom: 0.05, autumn: 0.14, flowers: 1,
  shade: { dx: 0.42, dy: 0.3, col: 'rgb(24,66,56)', a: 0.26 }, light: null,
  pal: {
    grass: ['#74bd50', '#80c758', '#5ea645', '#9ad86c'],
    leaf: ['#2f7a4c', '#46994c', '#6db953', '#aadc66'], leafB: ['#3a8444', '#5aa646', '#86c650', '#c2e670'],
    blossom: ['#c8587e', '#e88aa2', '#f8b4c0', '#ffe2e4'],
    leafAutumn: ['#b4602c', '#dc8a38', '#f4b64e', '#fde08a'], pine: ['#1f5c50', '#2f785a', '#469462', '#7cba70'],
    trunk: '#8a5a3c', trunkD: '#623c2c', wall: ['#fdf1d8', '#e8d0a8'], beam: '#9c6a42',
    wood: ['#dfab70', '#b8804c', '#825434'], stone: ['#f0f2f4', '#d2d7de', '#a6aebc', '#747e90'],
    roofs: {
      red: ['#f7906f', '#e4644e', '#bc4640', '#7e2e36'], blue: ['#8ab6f6', '#5c8ae0', '#4066b8', '#2a427e'],
      brown: ['#e0ac78', '#bc8454', '#905e3e', '#5c3a2c'], purple: ['#c8a0ea', '#a072d0', '#7850a4', '#4c3270'],
      slate: ['#b8c0d0', '#8e98ac', '#6a7388', '#464d62'],
    },
    sand: ['#f6e2b6', '#e9cd98', '#d2ac78'], water: ['#52b4ea', '#80d0f4', '#c8eefc', '#ffffff', '#3e9cdc'],
    wheat: ['#d0962f', '#efbd4a', '#fbda78', '#fff2ba'], clay: ['#aa623e', '#ce8456', '#e8a474', '#facaa0'],
    rock: ['#76809a', '#9ea8ba', '#ccd3de', '#ffffff'], glass: '#a4dcf4',
  },
  cloud: ['#ffffff', '#e8f3fc', '#c6def2'],
  ui: {
    logo: ['#fffdf0', '#fff4be', '#ffe88e', '#ffdc5e', '#fccc40', '#f4b430', '#e89a26'], logoHi: '#ffffff', logoLo: '#d8801e',
    depth: ['#b4601c', '#a05218', '#8a4414', '#743812'], logoLine: '#5a3018', logoRim: '#fff8e4', logoShade: 'rgba(30,50,30,0.30)',
    plank: {
      wood: { hi: '#e2ae74', top: '#c98f56', base: '#bd824b', low: '#ab713e', lo: '#87552d', line: '#4e2e1c', rim: null, grain: '#b27843' },
      royal: { hi: '#a4ccfa', top: '#6c9cea', base: '#5a8ade', low: '#4a78cc', lo: '#33569c', line: '#22356a', rim: '#ffd964', grain: null },
    },
    ribbon: ['#f08a72', '#e2604e', '#cc4c42', '#a83a38', '#7c2830', '#ffd96a'],
    tile: { base: '#bd824b', line: '#a56c3b', hi: '#cb925a', grain: '#b57a45', kind: 'holz' },
    pip: 'rgba(78,46,28,0.78)', pipOff: 'rgba(255,244,214,0.28)', gold: ['#fff2b0', '#f8cc50', '#d2962a', '#8c5c18'], ring: ['#fff0a8', '#f6c648', '#c98c28'], disc: ['#5a8ade', '#4a78cc'],
    sky: ['#8ed0f8', '#c4e8fc'], card: 'hell',
    type: { green: ['#8ccf62', '#5fae48', '#418a3c', '#2c6636'], red: ['#f58e74', '#dc5e50', '#b04444', '#7c2e38'], yellow: ['#fad468', '#e0a834', '#b07c20', '#785018'], violet: ['#c49cea', '#9a6cce', '#7450a6', '#4c3274'] },
  },
  css: {
    line: '#4e2e1c', wood: '#bd824b', 'wood-hi': '#e2ae74', 'wood-lo': '#955f35', wood2: '#a06a3c',
    g1: '#2f7a34', g2: '#7b55c0', g3: '#e0a030', g4: '#3f6fb0',   // Graphen im Warenbuch (auf Rot-Grün-Schwäche geprüft)
    paper: '#fdf0d2', 'paper-hi': '#fffaea', 'paper-lo': '#e6cc9c', paper2: '#fffaee', paper3: '#f2dcb0',
    on: '#fffaec', on2: '#ffeec4', onhl: '#fff3a0', onc: '#ffffff', onpri: '#ffffff', ink: '#472a18', ink2: '#6e4a2e', bad: '#b83426', good: '#357a2c', ongold: '#5c3808',
    ts: '0 1px 0 #5e3820', tso: '0 1px 0 #4e2e1c, 1px 0 0 #4e2e1c, -1px 0 0 #4e2e1c, 0 -1px 0 #4e2e1c', tsc: '0 1px 0 rgba(50,24,12,.55)',
    tsco: '0 1px 0 #4a2c1c, 1px 0 0 #4a2c1c, -1px 0 0 #4a2c1c, 0 -1px 0 #4a2c1c', tsp: '0 1px 0 #33569c, 1px 0 0 #33569c, -1px 0 0 #33569c, 0 -1px 0 #33569c', tsp1: '0 1px 0 #33569c', tsr: '0 1px 0 #8c3034', tsg: '0 1px 0 #fff0b0',
    sel: '#fff0a6', okbg: '#e6f4cc', cool: '#e8f1fb', badbg: '#ffdccc', lila: '#e6dcff', dark: '#5a3824',
    pri: '#5a8ade', 'pri-hi': '#a4ccfa', 'pri-lo': '#33569c', green: '#5fae48', red: '#dc5e50', yellow: '#dca232', violet: '#9a6cce',
    gold: '#f8cc50', gold2: '#f0be44', 'gold-lo': '#c08828', felt: '#4f9a62', info: '#4d78bc',
    r: '2px', r2: '1.5px', r3: '3px', drop: '0 1.5px 0 rgba(50,30,16,.35)', bg: '#1c3626', veil: '24,44,34', vig: '.36', deep: '58,34,20',
  },
};

const L2 = {
  id: 2, name: 'Bilderbuch', text: 'Zart, hell und verspielt', font: 'Crownlet Rund',
  tone: { sat: 0.8, gamma: 0.8, lift: [96, 70, 76], gain: [255, 252, 246] },
  line: { k: 0.66, m: 0.3, ink: [112, 74, 84], top: 1.06 },
  tree: 'kugel', gap: 13, blossom: 0.24, autumn: 0.06, flowers: 1.5,
  shade: { dx: 0.16, dy: 0.18, col: 'rgb(84,130,122)', a: 0.26 }, light: null,
  pal: {
    grass: ['#acdb98', '#b9e3a4', '#92c988', '#d2f0ba'],
    leaf: ['#6aab8c', '#86c398', '#a6d9a4', '#d2f1be'], leafB: ['#7cb68a', '#9acc90', '#bce09c', '#e2f6bc'],
    blossom: ['#d48aa6', '#ecaabc', '#f9c9d2', '#ffe9ea'],
    leafAutumn: ['#e09c6c', '#f2b988', '#fcd4a2', '#ffedca'], pine: ['#5a968e', '#74ae9e', '#94c8ae', '#c0e2c6'],
    trunk: '#ae806a', trunkD: '#8c6054', wall: ['#fffaf0', '#f3e0cc'], beam: '#c89878',
    wood: ['#f0cca4', '#d8a87e', '#ac7a5e'], stone: ['#fdfbf8', '#e9e5e8', '#cac6d0', '#a09aac'],
    roofs: {
      red: ['#fbb2a2', '#f08e88', '#d06e78', '#a05264'], blue: ['#b2cef6', '#8eb0e6', '#6e8ec8', '#52689e'],
      brown: ['#ecc6a0', '#d6a680', '#b28064', '#865c4e'], purple: ['#dcc0f0', '#c09ede', '#9c7abc', '#725892'],
      slate: ['#d6dae6', '#b2b8cc', '#9096b0', '#6c728c'],
    },
    sand: ['#fdf0d8', '#f5dfc0', '#e2c29e'], water: ['#9adaec', '#bceaf4', '#eafbfd', '#ffffff', '#86cce2'],
    wheat: ['#e8b86c', '#f7d58c', '#fee9b0', '#fff9e0'], clay: ['#ce8c72', '#e6ac92', '#f6c8ae', '#ffe2d0'],
    rock: ['#a49ebc', '#c2bed4', '#e2e0ec', '#ffffff'], glass: '#c0e8f4',
  },
  cloud: ['#ffffff', '#fdf0f0', '#ecd6e2'],
  ui: {
    logo: ['#ffffff', '#fff6dc', '#ffecb8', '#ffe098', '#ffd07e', '#fcbe6c', '#f6a864'], logoHi: '#ffffff', logoLo: '#ea9464',
    depth: ['#e08a78', '#d27a70', '#c26c6a', '#b06064'], logoLine: '#a8687a', logoRim: '#fffaf4', logoShade: 'rgba(110,80,110,0.24)',
    plank: {
      wood: { hi: '#ffffff', top: '#fff8ea', base: '#fdf0da', low: '#f6e2c6', lo: '#e2c09e', line: '#b98c78', rim: null, grain: null },
      royal: { hi: '#dcebff', top: '#8fb2ea', base: '#7fa5e2', low: '#7098d8', lo: '#5576b8', line: '#4c6098', rim: '#ffffff', grain: null },
    },
    ribbon: ['#ffc4c0', '#f6a0a2', '#ea8c94', '#d2747e', '#a85a6c', '#fff2d8'],
    tile: { base: '#fdf0da', line: '#f7e4c8', hi: '#fff8ea', grain: '#f9e8ce', kind: 'punkte' },
    pip: 'rgba(120,84,100,0.72)', pipOff: 'rgba(255,255,255,0.34)', gold: ['#fff4c4', '#ffce70', '#eca858', '#c07c48'], ring: ['#fffaf0', '#fbdcaa', '#e8b48c'], disc: ['#a4c4f0', '#94b6e8'],
    sky: ['#bfe6f8', '#e6f7fc'], card: 'papier',
    type: { green: ['#c8ecb4', '#9ed08e', '#7cb480', '#588e6c'], red: ['#fcc4b8', '#f09a92', '#d0787c', '#a0586a'], yellow: ['#feeab0', '#f8cf7c', '#dcaa60', '#ac8050'], violet: ['#e2ccf4', '#c4a4e2', '#a080c4', '#765c98'] },
  },
  css: {
    line: '#b98c78', wood: '#fdf0da', 'wood-hi': '#ffffff', 'wood-lo': '#ecd2b0', wood2: '#f6dfc0',
    g1: '#3f8a58', g2: '#8a66c0', g3: '#e6a84a', g4: '#5a84c4',
    paper: '#fffaf0', 'paper-hi': '#ffffff', 'paper-lo': '#f0dcc2', paper2: '#ffffff', paper3: '#faead0',
    on: '#6c4450', on2: '#96707a', onhl: '#d0607a', onc: '#ffffff', onpri: '#ffffff', ink: '#6c4450', ink2: '#85606a', bad: '#d0505a', good: '#4c9468', ongold: '#8a5438',
    ts: 'none', tso: '0 0 1px #fffaf0, 0 1px 0 #fffaf0, 1px 0 0 #fffaf0, -1px 0 0 #fffaf0, 0 -1px 0 #fffaf0', tsc: '0 1px 0 rgba(110,60,80,.45)',
    tsco: '0 1px 0 #a07886, 1px 0 0 #a07886, -1px 0 0 #a07886, 0 -1px 0 #a07886', tsp: '0 1px 0 #5576b8, 0 0 2px #5576b8', tsp1: '0 1px 0 #5576b8, 0 0 1px #5576b8', tsr: '0 1px 0 #c86a78', tsg: 'none',
    sel: '#ffeec2', okbg: '#e4f6dc', cool: '#e8f3fc', badbg: '#ffe0de', lila: '#ece2ff', dark: '#a07886',
    pri: '#7fa5e2', 'pri-hi': '#cfe2ff', 'pri-lo': '#5576b8', green: '#84c08a', red: '#ee8e90', yellow: '#f0b868', violet: '#b696da',
    gold: '#ffcf7c', gold2: '#ffdc98', 'gold-lo': '#e0a468', felt: '#b4dcb4', info: '#a6c4ec',
    r: '6px', r2: '4px', r3: '6px', drop: '0 2px 5px rgba(120,80,90,.22)', bg: '#cfe8c4', veil: '92,72,100', vig: '.16', deep: '120,84,96',
  },
};

const L3 = {
  id: 3, name: 'Abendgold', text: 'Goldene Stunde, edel und warm', font: 'Crownlet Lese', tfont: 'Crownlet Edel',
  tone: { sat: 0.98, gamma: 1.02, lift: [36, 20, 46], gain: [255, 240, 208] },
  line: { k: 0.3, m: 0.5, ink: [40, 20, 48], top: 1.7 },
  tree: 'krone', gap: 12, blossom: 0.14, autumn: 0.42, flowers: 0.8,
  shade: { dx: -0.9, dy: 0.26, col: 'rgb(46,30,72)', a: 0.32 },
  light: [['soft-light', 'rgba(255,206,110,0.75)', 'rgba(255,180,100,0.30)', 'rgba(70,30,110,0.55)'], ['source-over', 'rgba(255,190,90,0.16)', 'rgba(255,170,90,0.04)', 'rgba(70,36,110,0.14)']],
  pal: {
    grass: ['#8ba244', '#9cb14c', '#74903e', '#bcc65e'],
    leaf: ['#2e5648', '#4c7844', '#86a046', '#dcce5c'], leafB: ['#3c6040', '#658640', '#a4b04a', '#eedc6c'],
    blossom: ['#7c3040', '#b64e38', '#e2843c', '#fcc864'],
    leafAutumn: ['#8c4428', '#c8742c', '#eea63e', '#ffde7c'], pine: ['#20424a', '#336050', '#5a8250', '#b4b256'],
    trunk: '#7e4c36', trunkD: '#4e2c30', wall: ['#ffe8ba', '#dcb07c'], beam: '#86523c',
    wood: ['#e0a05e', '#ac6e42', '#6c3e32'], stone: ['#f8e6c6', '#d4bca4', '#9c8688', '#625266'],
    roofs: {
      red: ['#fa945c', '#d65844', '#9e383e', '#602238'], blue: ['#94a8e0', '#6274ba', '#444e8e', '#2c3060'],
      brown: ['#e4a468', '#b07244', '#7c4a36', '#4c2a2c'], purple: ['#c892d6', '#945cac', '#6a3e82', '#422658'],
      slate: ['#b2a6ba', '#827894', '#5c5270', '#3a324e'],
    },
    sand: ['#f8d698', '#e2b678', '#be8a54'], water: ['#4688ac', '#74aebc', '#ffdca4', '#fff2d2', '#386f96'],
    wheat: ['#bc7c28', '#e6aa3a', '#fad262', '#fff2aa'], clay: ['#924a36', '#bc6844', '#de8e58', '#f8b87e'],
    rock: ['#564e70', '#887688', '#cca692', '#fff0d0'], glass: '#ffe09a',
  },
  cloud: ['#fff6e2', '#ffdcb4', '#e2a8a4'],
  ui: {
    logo: ['#fffbe6', '#fff0b8', '#ffe48c', '#fcd468', '#f2ba48', '#dc9834', '#bc7228'], logoHi: '#fffdf2', logoLo: '#9c541e',
    depth: ['#7a3c3a', '#6a3038', '#582636', '#481e34'], logoLine: '#281436', logoRim: '#e6b45a', logoShade: 'rgba(24,8,30,0.50)',
    plank: {
      wood: { hi: '#8a5c58', top: '#6a4448', base: '#5a383e', low: '#4c2e38', lo: '#36202e', line: '#241226', rim: '#c8964a', grain: '#533339' },
      royal: { hi: '#ffeeb0', top: '#f4c860', base: '#e8b448', low: '#d69c38', lo: '#a4702a', line: '#4e2a24', rim: '#fff4c8', grain: null },
    },
    ribbon: ['#b85058', '#98364a', '#842c44', '#6a223c', '#481630', '#f0c060'],
    tile: { base: '#523440', line: '#432836', hi: '#5e3e48', grain: '#4b2f3b', kind: 'damast' },
    pip: 'rgba(42,22,40,0.80)', pipOff: 'rgba(255,220,150,0.26)', gold: ['#fff2bc', '#f2c45c', '#c08a3a', '#6e4428'], ring: ['#fff0b0', '#eebc54', '#a87030'], disc: ['#54407a', '#44326a'],
    sky: ['#f6a878', '#ffdca0'], card: 'edel',
    type: { green: ['#a8bc58', '#6c8c44', '#46683e', '#2a4438'], red: ['#ee8060', '#b8443e', '#80303e', '#521e34'], yellow: ['#fad070', '#d09a3c', '#94642c', '#5c3a28'], violet: ['#c490d8', '#885aa6', '#5e3c7e', '#3a2456'] },
  },
  css: {
    line: '#2a1628', wood: '#523440', 'wood-hi': '#c8964a', 'wood-lo': '#3a2230', wood2: '#6e4a4c',
    g1: '#3c7430', g2: '#885aa6', g3: '#dc9c30', g4: '#4a70a4',
    paper: '#fbe9c8', 'paper-hi': '#fff8e4', 'paper-lo': '#dcbc8c', paper2: '#fff4dc', paper3: '#eed4a4',
    on: '#ffedc4', on2: '#e4c290', onhl: '#ffdc7c', onc: '#fff4d8', onpri: '#48261e', ink: '#40222e', ink2: '#6e4a3c', bad: '#aa2e34', good: '#4c7030', ongold: '#48261e',
    ts: '0 1px 0 rgba(20,8,24,.7)', tso: '0 1px 0 #281436, 1px 0 0 #281436, -1px 0 0 #281436, 0 -1px 0 #281436', tsc: '0 1px 0 rgba(30,10,24,.6)',
    tsco: '0 1px 0 #281436, 1px 0 0 #281436, -1px 0 0 #281436, 0 -1px 0 #281436', tsp: '0 1px 0 #ffe6a0', tsp1: '0 1px 0 #ffe6a0', tsr: '0 1px 0 #481630', tsg: '0 1px 0 #ffe8a8',
    sel: '#ffe290', okbg: '#e6e8b8', cool: '#f0e2e4', badbg: '#fcd0b4', lila: '#dccaf0', dark: '#3a2030',
    pri: '#e8b448', 'pri-hi': '#fff0b8', 'pri-lo': '#a4702a', green: '#6c8c44', red: '#b8443e', yellow: '#cc9438', violet: '#885aa6',
    gold: '#f2c45c', gold2: '#e8b448', 'gold-lo': '#a87432', felt: '#4c6444', info: '#4e3a68',
    r: '3px', r2: '2px', r3: '3px', drop: '0 2px 4px rgba(30,10,30,.45)', bg: '#2a1c30', veil: '40,18,48', vig: '.44', deep: '36,18,36',
  },
};

// Zwei Farben mischen (t = 0 nur a, t = 1 nur b)
export const mixHex = (a, b, t) => {
  const p = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const A = p(a), B = p(b), r = '#' + A.map((v, i) => hex2(v + (B[i] - v) * t)).join('');
  map.set(r, r); // gemischte Farben gehören schon zum Look
  return r;
};

export const LOOKS = { 1: L1, 2: L2, 3: L3 };
export const PAL = {};
export const LOOK = {};

// Verschachtelte Farben in vorhandene Objekte und Listen füllen (Verweise darauf bleiben gültig)
function fill(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object') fill((dst[k] ||= Array.isArray(v) ? [] : {}), v);
    else dst[k] = v;
  }
}
function eachHex(o, fn) {
  for (const v of Object.values(o)) {
    if (v && typeof v === 'object') eachHex(v, fn);
    else if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) fn(v);
  }
}

// ---------- Farbstimmung ----------
const tones = {};
let map = new Map(), T = null;
const hex2 = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
function grade(c) {
  const h = c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c;
  const n = parseInt(h.slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  return '#' + rgb.map((v, i) => {
    const s = Math.max(0, Math.min(255, lum + (v - lum) * T.sat));
    return hex2(T.lift[i] + (T.gain[i] - T.lift[i]) * Math.pow(s / 255, T.gamma));
  }).join('');
}
// Farbe aus dem Code in die Stimmung des Looks umrechnen (Farben aus pal und ui bleiben, wie sie sind)
export function tone(c) {
  const hit = map.get(c);
  if (hit) return hit;
  const r = T && c[0] === '#' ? grade(c) : c;
  map.set(c, r);
  return r;
}

export const validLook = n => (LOOKS[n] ? n : 1);
export function useLook(n) {
  const L = LOOKS[validLook(n)];
  Object.assign(LOOK, L);
  fill(PAL, L.pal);
  T = L.tone;
  if (!tones[L.id]) {
    tones[L.id] = new Map();
    eachHex(L.pal, c => tones[L.id].set(c, c)); eachHex(L.ui, c => tones[L.id].set(c, c)); L.cloud.forEach(c => tones[L.id].set(c, c));
  }
  map = tones[L.id];
}
// Ohne Farbstimmung zeichnen (App-Symbole, tools/icons.mjs)
export function noLook() { T = null; map = new Map(); LOOK.line = null; }

// Kurz in einem anderen Look zeichnen (Vorschaubilder)
export function withLook(n, fn) {
  const cur = LOOK.id;
  useLook(n);
  try { return fn(); } finally { useLook(cur); }
}
// Zwischenspeicher, der für jeden Look eigene Bilder merkt
export function lookCache() {
  const all = {};
  return (k, make) => { const c = (all[LOOK.id] ||= {}); return (c[k] ||= make()); };
}

useLook(1);
