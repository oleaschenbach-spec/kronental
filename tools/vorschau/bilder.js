// Vorschau (noch nicht im Spiel): die Szenen der fünf Vorschaubilder.
// BILDER[n] = { s: Gerätepixel je Bildpunkt, szene(): Szene oder fertiges Bild, licht: Uhrzeit oder nichts }
import { Szene, F, auf, S, px, sprite, cv, hash, PAL } from './szene.js';
import { walker } from '../../src/pixel/werk.js';
import { mixHex } from '../../src/pixel/look.js';

const holzfaeller = { art: 'holz', tat: 'arbeit', schritt: 1 };
const berge = (s, liste) => { for (const [x, y, v] of liste) s.baum('berg', x, y, v); };

// 1: So sieht das Tal mit viel Platz aus
export function bild1() {
  const s = new Szene(512, 384, { streu: 27, streuN: 44, meer: y => 456 + 5 * Math.sin(y / 21) + 3 * Math.sin(y / 8 + 1) });
  s.fluss([[92, -10], [92, 60], [70, 110], [70, 200], [92, 260], [80, 400]], 10);
  const f = s.fluss([[72, 150], [176, 150], [176, 226], [316, 226], [316, 180], [490, 180]], 10);
  // Wege
  s.weg([[120, 100], [250, 100], [420, 100], [436, 100]], 4).weg([[250, 100], [250, 300]], 4).weg([[120, 300], [250, 300], [424, 300]], 4).weg([[396, 100], [396, 300]], 4);
  s.weg([[212, 214], [212, 200], [250, 200]], 2.5).weg([[340, 276], [340, 300]], 2.5).weg([[180, 300], [180, 284]], 2.5).weg([[300, 92], [300, 100]], 2.5).weg([[352, 160], [352, 146], [396, 146]], 2.5).weg([[396, 240], [430, 240]], 2.5);
  berge(s, [[16, 40, 2], [48, 52, 1], [28, 74, 2], [6, 92, 1], [44, 96, 0], [130, 34, 1], [22, 118, 1]]);
  for (let i = 0; i < 40; i++) { const h = hash(i, 5), x = h % 56, y = 130 + (h >>> 7) % 260; s.baum(['tanne', 'baum', 'tanne', 'herbst', 'baumB'][h % 5], x, y, (h >>> 4) % 3); }
  for (let i = 0; i < 26; i++) { const h = hash(i, 15); s.baum(['tanne', 'baum', 'herbst', 'tanne'][h % 4], 150 + (h >>> 3) % 280, 24 + (h >>> 9) % 26, (h >>> 4) % 3); }
  // Oben: Dorf an der Straße
  s.haus('settlement', 160, 90).haus('city', 204, 92).haus('wirtshaus', 300, 88, 3).haus('settlement', 350, 90).haus('schneiderei', 420, 90, 2);
  s.wald(122, 128, 8, 3).steg('n', 130, 142, 'holz');
  s.acker(296, 142, 44, 26).acker(350, 142, 34, 24);
  // Mitte: Werkstätten am Fluss
  s.haus('saegewerk', 212, 210, 3).teil(F.wasserrad(7), 208, 226, { schatten: false, z: 3 }).steg('n', 234, 218, 'bretter');
  s.haus('muehle', 290, 210, 2);
  s.weide(122, 214, 44, 28);
  s.haus('lager', 352, 164, 3).steg('n', 358, 172, 'moebel').haus('markt', 428, 162, 2);
  s.haus('tischlerei', 286, 272, 2).steg('s', 304, 240, 'moebel');
  s.haus('baeckerei', 350, 228, 2).haus('brauhaus', 424, 230, 2).steg('s', 424, 195, 'fass');
  // Unten: Dorf und Felder
  s.haus('settlement', 180, 280).haus('schmiede', 340, 272, 3).haus('settlement', 214, 330).haus('kaeserei', 300, 332, 2).haus('settlement', 424, 286);
  s.land('lehm', 130, 270).weide(142, 340, 46, 28).acker(370, 336, 48, 28);
  // Brücken
  s.teil(F.brueckeHolz(13), 250, 240, { schatten: false, z: -10 }).teil(F.brueckeHolz(13), 396, 194, { schatten: false, z: -10 });
  // Flöße und ein Schiff
  for (const [w, t] of [['holz', 92], ['getreide', 122], ['bretter', 238], ['mehl', 326], ['moebel', 448]]) { const a = auf(f, t), l = Math.abs(a[3]) > 0.7; s.floss(w, a[0], a[1] + 4, l); }
  s.teil(F.schiff(), 482, 264, { schatten: false });
  // Leute
  [[1, 104, 132, holzfaeller], [2, 146, 128, { art: 'holz', was: 'holz', tat: 'gehen', schritt: 1 }], [3, 232, 100, { was: 'sack', tat: 'gehen' }], [4, 268, 102, { art: 'koch' }], [5, 278, 101, { links: true }], [6, 376, 101, { tat: 'gehen', schritt: 1, was: 'getreide' }],
    [7, 252, 164, { art: 'schmied', tat: 'gehen', links: true, schritt: 1 }], [8, 306, 136, { art: 'getreide', tat: 'arbeit', schritt: 1 }], [9, 344, 138, { art: 'getreide', tat: 'arbeit' }], [10, 372, 162, { art: 'floesser' }], [11, 392, 262, { tat: 'gehen' }],
    [12, 402, 128, { tat: 'gehen', was: 'sack', links: true, schritt: 1 }], [13, 252, 282, { art: 'fuerst' }], [14, 262, 286, { links: true }], [15, 312, 300, { tat: 'gehen', schritt: 1, art: 'lehm' }], [16, 206, 302, { tat: 'gehen', was: 'getreide', links: true }], [17, 382, 324, { art: 'getreide', tat: 'arbeit', schritt: 1 }], [18, 444, 166, { links: true }], [19, 412, 165, {}], [20, 128, 206, { art: 'wolle' }]]
    .forEach(([n, x, y, o]) => s.wer(n, x, y, o));
  for (const [x, y] of [[240, 110], [262, 192], [408, 110], [386, 210], [240, 290], [406, 292], [330, 112]]) s.lampe(x, y);
  return s;
}

// 2: vier Kästen, überall dieselben Leute: heute und drei neue Stile
export const KASTEN = [[1, 22], [129, 22], [1, 108], [129, 108]], KW = 126, KH = 83;
export function bild2() {
  const [c, g] = cv(256, 192);
  g.fillStyle = PAL.trunkD; g.fillRect(0, 0, 256, 192);
  [null, 'A', 'B', 'C'].forEach((stil, i) => {
    const s = new Szene(KW, KH, { streu: 26, streuN: 0, stil: stil || 'A' });
    s.weg([[-10, 66], [140, 66]], 6).weg([[24, 40], [24, 66]], 3);
    s.haus('saegewerk', 26, 44, 2).baum('baum', 116, 34, 2).baum('tanne', 102, 28, 1).baum('busch', 52, 26, 1).baum('herbst', 86, 25, 0);
    const leute = [[1, 45, 46, holzfaeller, 'holz'], [6, 48, 70, { art: 'getreide', was: 'getreide', tat: 'gehen', schritt: 1 }, 'getreide'], [5, 64, 50, { art: 'koch' }, 'koch'], [3, 68, 72, { was: 'holz', tat: 'gehen', schritt: 0 }, null], [7, 88, 70, { art: 'schmied', tat: 'gehen', schritt: 1 }, 'schmied'], [2, 82, 50, { links: true }, null], [8, 106, 71, { art: 'fuerst', links: true }, null], [10, 99, 50, { art: 'floesser' }, 'gold'], [4, 28, 72, { art: 'holz', tat: 'gehen', schritt: 1, links: true }, 'holz']];
    for (const [n, x, y, o, alt] of leute) {
      if (stil) s.wer(n, x, y, o);
      else s.ding(walker(n * 7 + 3, o.schritt || 0, !!o.links, o.was || null, { arbeit: 'work', gehen: 'walk' }[o.tat] || 'stand', false, alt), x, y, 8, 17);
    }
    g.drawImage(s.malen(), KASTEN[i][0], KASTEN[i][1]);
  });
  return c;
}

// 3: Fluss graben. Raster der Felder: 40 Punkte
export const Z3 = [[142, 122], [182, 122], [222, 122], [222, 162], [262, 162]];
export function bild3() {
  const s = new Szene(342, 256, { streu: 30, streuN: 42 });
  s.fluss([[40, -10], [40, 60], [52, 120], [40, 190], [48, 270]], 12);
  s.fluss([[50, 122], [118, 122]], 10);
  s.weg([[300, -10], [300, 88], [300, 130], [300, 270]], 4).weg([[300, 206], [214, 206], [150, 206], [110, 206]], 4).weg([[182, 78], [182, 92], [300, 92]], 3);
  s.sperre = [[60, 96, 290, 184]];
  // Frisch ausgehoben: ein trockener Graben mit Erdhaufen
  const graben = cv(48, 40), G = graben[1], E = [mixHex(PAL.sand[2], PAL.trunkD, 0.35), mixHex(PAL.trunkD, PAL.sand[2], 0.25), mixHex(PAL.sand[2], PAL.trunkD, 0.1)];
  for (let x = 0; x < 48; x++) { const w = 1.6 * Math.sin(x / 5) + (hash(x, 3) % 2), o = Math.round(9 - w + (x > 41 ? (x - 41) * 1.2 : 0)), u = Math.round(29 + 1.4 * Math.sin(x / 4 + 1) - (x > 40 ? (x - 40) * 1.6 : 0)); if (x > 45) continue; px(G, PAL.sand[2], x, o - 1, 1, 1); px(G, E[0], x, o, 1, 3); px(G, E[1], x, o + 3, 1, u - o - 3); px(G, PAL.sand[2], x, u, 1, 1); if (hash(x, 8) % 3 === 0) px(G, E[0], x, o + 5 + hash(x, 9) % 12, 2, 1); if (hash(x, 11) % 7 === 0) px(G, PAL.stone[2], x, o + 6 + hash(x, 2) % 10, 2, 1); }
  s.ding(graben[0], 120, 142, 0, 40, { schatten: false, z: -40 });
  for (const [x, y, r] of [[128, 104, 4], [152, 108, 3], [140, 152, 4]]) s.ding(sprite(24, 16, o => { for (let i = 0; i <= r + 1; i++) { const h = Math.round(Math.sqrt(1 - ((r + 1 - i) / (r + 2)) ** 2) * (r + 3)); px(o, E[1], 11 - h, 13 - r + i, h * 2 + 1, 1); px(o, E[0], 11, 13 - r + i, h, 1); } }), x, y, 11, 15);
  s.wer(1, 138, 132, { tat: 'graben', art: 'lehm' }).wer(3, 156, 126, { tat: 'graben', art: 'lehm', links: true }).wer(4, 122, 164, { was: 'sack', tat: 'gehen', schritt: 1, art: 'lehm' }).wer(9, 122, 100, { tat: 'gehen', links: true, was: 'sack' });
  s.wald(98, 86, 9, 3).steg('n', 96, 113, 'holz').wer(5, 74, 88, holzfaeller);
  s.floss('holz', 72, 128);
  s.haus('settlement', 182, 74).haus('baeckerei', 266, 138, 2).haus('muehle', 238, 206 - 8, 1);
  s.dinge.pop(); s.haus('settlement', 150, 196).haus('muehle', 216, 202, 2).acker(200, 244, 50, 26).acker(262, 244, 46, 26);
  s.haus('lager', 330, 196, 3).haus('wirtshaus', 254, 80, 2).wer(8, 286, 126, { art: 'fuerst', links: true }).wer(6, 214, 92, { tat: 'gehen', schritt: 1 }).wer(7, 182, 208, { tat: 'gehen', was: 'getreide', art: 'getreide' }).wer(2, 304, 170, { tat: 'gehen', schritt: 1 });
  s.lampe(290, 100).lampe(312, 200);
  // Geplante Felder: durchscheinendes Wasser mit Pfeilen in Fließrichtung und goldenen Ecken
  s.oben.push(g => {
    const dir = [null, [1, 0], [0, 1], [1, 0], [1, 0]];
    Z3.forEach(([cx, cy], i) => {
      if (!i) return;
      const x = cx - 20, y = cy - 20, letzt = i === Z3.length - 1;
      g.fillStyle = letzt ? 'rgba(255,246,196,0.42)' : 'rgba(255,244,190,0.22)'; g.fillRect(x + 1, y + 1, 38, 38);
    });
    const [w, wg] = cv(342, 256); wg.fillStyle = PAL.water[1];
    const L = [[162, 122], [222, 122], [222, 162], [278, 162]];
    for (let i = 0; i + 1 < L.length; i++) { const [ax, ay] = L[i], [bx, by] = L[i + 1]; wg.fillRect(Math.min(ax, bx) - (ay === by ? 0 : 9), Math.min(ay, by) - (ax === bx ? 0 : 9), Math.abs(bx - ax) + (ay === by ? 0 : 18), Math.abs(by - ay) + (ax === bx ? 0 : 18)); }
    wg.fillRect(213, 113, 18, 18); wg.fillRect(213, 153, 18, 18);
    g.globalAlpha = 0.62; g.drawImage(w, 0, 0); g.globalAlpha = 1;
    const pfeil = (x, y, [dx, dy]) => { for (const [f, o] of [[PAL.trunkD, 1], ['#ffffff', 0]]) for (let k = -3; k <= 3; k++) { const a = 3 - Math.abs(k); px(g, f, x + (dx ? a * dx : k) + (dx ? 0 : o), y + (dy ? a * dy : k) + (dy ? 0 : 0) + o, dx ? 2 : 1, dy ? 2 : 1); } };
    for (const [x, y, d] of [[176, 122, [1, 0]], [190, 122, [1, 0]], [206, 122, [1, 0]], [222, 136, [0, 1]], [222, 149, [0, 1]], [238, 162, [1, 0]], [252, 162, [1, 0]]]) pfeil(x, y, d);
    Z3.forEach(([cx, cy], i) => { if (!i) return; const x = cx - 20, y = cy - 20, n = 40; for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const bx = ax ? x + n - 8 : x, by = ay ? y + n - 8 : y; px(g, '#20180f', bx - 1, ay ? by + 5 : by - 1, 10, 4); px(g, '#20180f', ax ? bx + 5 : bx - 1, by - 1, 4, 10); px(g, '#ffd84a', bx, ay ? by + 6 : by, 8, 2); px(g, '#ffd84a', ax ? bx + 6 : bx, by, 2, 8); } });
    // Stege, die danach von selbst entstehen (blass)
    g.globalAlpha = 0.75; const a = F.steg('n', null, true), b = F.steg('s', null, false); g.drawImage(a.img, 254 - a.ax, 153 - a.ay); g.drawImage(b.img, 214 - b.ax, 174 - b.ay); g.globalAlpha = 1;
    // Finger
    g.drawImage(sprite(26, 30, o => { px(o, '#ffe0bc', 8, 2, 5, 14); px(o, '#ffffff', 9, 2, 3, 2); px(o, '#ffe0bc', 8, 11, 16, 11); px(o, '#ffe0bc', 4, 13, 5, 7); px(o, '#ffe0bc', 9, 21, 13, 3); px(o, '#dca27c', 13, 11, 1, 5); px(o, '#dca27c', 17, 11, 1, 4); px(o, '#dca27c', 21, 12, 1, 4); px(o, '#4a78dc', 9, 24, 14, 5); px(o, '#86aaf4', 9, 24, 14, 1); }), 268, 166);
  });
  return s;
}

// 4: Waren treiben von selbst (nah dran)
export function bild4() {
  const s = new Szene(342, 256, { streu: 30, streuN: 46 });
  s.sperre = [[0, 190, 342, 256]];
  const f = s.fluss([[-20, 112], [62, 112], [104, 136], [226, 136], [262, 122], [370, 122]], 12);
  s.weg([[150, 116], [150, 102], [212, 102], [300, 102], [300, 106]], 3).weg([[212, 102], [212, 40], [212, -10]], 4).weg([[218, 196], [218, 206], [120, 206], [40, 206], [-10, 206]], 4);
  s.wald(44, 88, 9, 3); s.wald(16, 76, 5, 5);
  s.steg('n', 48, 103, 'holz').wer(1, 22, 98, holzfaeller).wer(0, 74, 96, { art: 'holz', was: 'holz', tat: 'gehen', schritt: 1, links: true });
  s.haus('saegewerk', 140, 120, 3).steg('n', 164, 126, 'bretter').teil(F.wasserrad(7), 137, 136, { schatten: false, z: 3 });
  s.wer(3, 184, 118, { art: 'holz' });
  s.haus('tischlerei', 222, 188, 2).steg('s', 214, 151, 'moebel').wer(5, 192, 188, { was: 'holz', tat: 'gehen' }).wer(4, 246, 178, { was: 'sack', tat: 'gehen', schritt: 1 });
  s.haus('lager', 306, 106, 3).steg('n', 300, 114, 'moebel').wer(8, 270, 105, { art: 'fuerst' });
  s.haus('settlement', 70, 194, 2).wer(6, 98, 196).wer(7, 107, 197, { links: true });
  s.acker(150, 192, 46, 28).haus('settlement', 244, 74).haus('settlement', 176, 70).wer(2, 214, 66, { tat: 'gehen', schritt: 1 }).acker(116, 70, 40, 26).weide(296, 186, 46, 28);
  for (const [w, t] of [['holz', 100], ['bretter', 214], ['moebel', 275]]) { const a = auf(f, t); s.floss(w, a[0], a[1] + 4); }
  s.floss('holz', 6, 116);
  s.lampe(186, 100).lampe(256, 110);
  return s;
}

// 5: später im Spiel, am Abend
export function bild5() {
  const s = new Szene(410, 308, { streu: 28, streuN: 40, meer: y => 356 + 5 * Math.sin(y / 21) + 3 * Math.sin(y / 8 + 1) });
  const f = s.fluss([[-20, 130], [90, 130], [120, 146], [160, 146]], 11);
  const o = s.fluss([[156, 146], [186, 146], [186, 92], [380, 92]], 10), u = s.fluss([[156, 146], [186, 146], [186, 204], [380, 204]], 10);
  s.weg([[-10, 170], [70, 170], [140, 184], [140, 250], [240, 250], [330, 250]], 4).weg([[262, 40], [262, 250]], 4).weg([[262, 148], [330, 148]], 4).weg([[60, 170], [60, 100], [60, -10]], 4);
  s.sperre = [[0, 256, 410, 308], [330, 0, 410, 308]];
  s.haus('castle', 262, 58).haus('city', 306, 68).haus('goldschmiede', 220, 66, 4).haus('wirtshaus', 104, 72, 4);
  s.wald(24, 104, 9, 3).steg('n', 28, 120, 'holz').haus('saegewerk', 96, 118, 4).teil(F.wasserrad(8), 92, 132, { schatten: false, z: 3 }).steg('n', 118, 128, 'bretter');
  s.haus('tischlerei', 222, 142, 3).steg('s', 222, 106, 'moebel').haus('markt', 306, 140, 3).haus('uhrmacher', 226, 190, 3);
  s.haus('muehle', 302, 194, 3).steg('n', 300, 195, 'mehl').haus('baeckerei', 218, 243, 3).haus('settlement', 96, 206).haus('settlement', 176, 244).haus('settlement', 296, 240);
  s.haus('kathedrale', 24, 214, 1).acker(98, 246, 40, 24);
  s.teil(F.brueckeStein(15), 60, 146, { schatten: false, z: -12 }).teil(F.brueckeStein(14), 262, 107, { schatten: false, z: -12 }).teil(F.brueckeStein(14), 262, 219, { schatten: false, z: -12 });
  s.teil(F.weiche(), 186, 158, { z: 0 });
  // Kai am Meer
  s.teil({ img: sprite(60, 34, k => { for (let i = 0; i < 50; i += 2) { px(k, i % 4 ? '#c88c54' : '#dca468', 3 + i, 6, 2, 17); px(k, '#a06a3e', 3 + i, 6, 1, 17); } px(k, '#74452a', 3, 22, 50, 2); for (const x of [4, 20, 36, 50]) { px(k, PAL.wood[2], x, 24, 3, 6); px(k, PAL.wood[1], x + 1, 24, 1, 6); } S.crates(k, 10, 15); S.barrel(k, 30, 14); S.barrel(k, 35, 15); S.sacks(k, 22, 21); }), ax: 10, ay: 20 }, 348, 152, { schatten: false, z: -8 });
  s.teil(F.schiff(), 378, 190, { schatten: false, z: 10 });
  for (const [w, t, l] of [['holz', 56, f], ['bretter', 158, f], ['moebel', 176, o], ['fass', 236, o], ['mehl', 98, u], ['getreide', 52, u]]) { const a = auf(l, t); s.floss(w, a[0], a[1] + 4, Math.abs(a[3]) > 0.7); }
  [[1, 8, 112, holzfaeller], [2, 44, 170, { tat: 'gehen', was: 'sack', schritt: 1 }], [8, 250, 66, { art: 'fuerst' }], [5, 272, 68, { art: 'schmied', links: true }], [3, 264, 164, { tat: 'gehen', schritt: 1 }], [4, 326, 150, { tat: 'gehen', was: 'sack' }], [6, 284, 150, {}], [7, 292, 151, { links: true }], [9, 202, 140, { art: 'holz' }], [10, 336, 162, { art: 'floesser', links: true }], [11, 142, 216, { tat: 'gehen', schritt: 1 }], [12, 116, 170, { tat: 'gehen', links: true }], [13, 236, 251, { tat: 'gehen', was: 'getreide', schritt: 1, art: 'koch' }], [14, 126, 74, { links: true }], [15, 80, 76, {}]].forEach(([n, x, y, q]) => s.wer(n, x, y, q));
  for (const [x, y] of [[44, 116], [76, 158], [246, 80], [278, 80], [246, 190], [278, 190], [246, 122], [330, 138], [334, 178], [152, 192], [150, 132], [204, 160], [318, 82], [128, 162]]) s.lampe(x, y);
  return s;
}

export const BILDER = { 1: { s: 4, szene: bild1 }, 2: { s: 8, szene: bild2 }, 3: { s: 6, szene: bild3 }, 4: { s: 6, szene: bild4 }, 5: { s: 5, szene: bild5, licht: 20.7 } };
