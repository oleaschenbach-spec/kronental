// Pixel-Grafiken für die Werkstätten im Fürstenhof: neue Gebäude, Symbole für alle Waren und Körbe.
// Gleicher Stil wie sprites.js: von oben, kleine Pixel, dunkler Umriss (sprite() setzt ihn).
import { px, hash, sprite, cv } from './core.js';
import * as S from './sprites.js';
import { lookCache } from './look.js';
import { WAREN_ICONS, WAREN_FILL, drawWare, addonArt } from './waren.js';
import { HOFWERK, HOFWERK_WINDOWS, MEISTER_WINDOWS, hofwerk } from './hofwerk.js';

const { PAL } = S;
const ST = PAL.stone;
const X = S.CELL_OX, Y = S.CELL_OY; // Zelle beginnt bei (6, 28) im 36 × 54 großen Bild

// Eigene Dachfarben (hell, mittel, dunkel, Traufe)
const ROOF = {
  ocker: ['#f6cf78', '#e0a440', '#b47a22', '#74480f'],
  gruen: ['#7cc65a', '#4f9a3a', '#34702a', '#1e4a18'],
  rosa: ['#f2a0bc', '#d86c94', '#a84870', '#6e2846'],
  lehm: ['#f0a074', '#d0704a', '#a04c2e', '#68281a'],
  gold: ['#8ab0f0', '#4a72d0', '#2e4e9c', '#1c3268'],
  kaese: ['#fff0a8', '#f0cc50', '#c89a2c', '#7a5610'],
  glas: ['#a4e8e0', '#4cb4b0', '#2e8086', '#1a5058'],
  uhr: ['#c49af0', '#8a5cc8', '#5e3a98', '#382060'],
  wachs: ['#ffc078', '#ec8434', '#b65a1c', '#74340c'],
  rauch: ['#8aa4c0', '#587694', '#3c5470', '#223448'],
  stroh: ['#f4e4b0', '#d4b670', '#a48444', '#64481e'],
  eisen: ['#a8b4c8', '#74849c', '#505e76', '#2c3648'],
  olive: ['#d4d878', '#a4ac3c', '#767e26', '#464c12'],
};

// ---------- Kleinteile ----------
function loaf(o, x, y) { px(o, '#c87a2c', x, y - 3, 6, 3); px(o, '#eeb060', x, y - 3, 5, 1); px(o, '#fbe0a0', x + 1, y - 3, 1, 1); px(o, '#8e4e16', x + 2, y - 2, 1, 1); px(o, '#8e4e16', x + 4, y - 2, 1, 1); }
function mug(o, x, y) { px(o, '#e0982a', x, y - 4, 3, 4); px(o, '#ffffff', x, y - 5, 3, 1); px(o, '#f4c860', x, y - 4, 1, 3); px(o, '#a8a49c', x + 3, y - 3, 1, 2); }
function vase(o, x, y, c = '#c8623a', l = '#ec9468', band = '#ffe0a0') {
  px(o, c, x + 1, y - 6, 2, 1); px(o, c, x, y - 4, 4, 3); px(o, c, x + 1, y - 5, 2, 5); px(o, l, x, y - 4, 1, 2); px(o, band, x, y - 3, 4, 1);
}
function table(o, x, y, w) { px(o, PAL.wood[0], x, y - 5, w, 1); px(o, PAL.wood[1], x, y - 4, w, 1); px(o, PAL.wood[2], x + 1, y - 3, 1, 3); px(o, PAL.wood[2], x + w - 2, y - 3, 1, 3); }
export function planks(o, x, y, n = 3) {
  for (let i = 0; i < n; i++) { px(o, i % 2 ? '#d8a868' : '#ecc488', x + (i % 2), y - 2 - i * 2, 9, 2); px(o, '#a87840', x + (i % 2), y - 1 - i * 2, 9, 1); px(o, '#fff0c8', x + (i % 2) + 8, y - 2 - i * 2, 1, 1); }
}
function shirt(o, x, y, c, d) { px(o, c, x, y, 5, 2); px(o, c, x + 1, y + 2, 3, 3); px(o, d, x + 3, y + 1, 1, 4); px(o, d, x + 4, y, 1, 2); }
export function smoke(o, x, y) { for (const [dx, dy, w] of [[0, 0, 3], [1, -3, 4], [-1, -6, 4], [1, -9, 3]]) { px(o, '#a8a8b0', x + dx, y + dy, w, 2); px(o, '#d0d0d8', x + dx, y + dy, w - 1, 1); } }
// Schild an einem Pfosten: draw zeichnet das Zeichen darauf
function sign(o, x, y, draw) {
  px(o, PAL.wood[2], x, y - 17, 1, 17); px(o, PAL.wood[2], x, y - 17, 8, 1);
  px(o, PAL.wood[0], x + 2, y - 15, 7, 7); px(o, PAL.wood[2], x + 2, y - 9, 7, 1); px(o, '#f0cc94', x + 2, y - 15, 7, 1);
  draw(x + 3, y - 14);
}

// Fisch, der am Schwanz hängt
function hung(o, x, y, c, l) { px(o, '#f4e8c8', x + 1, y - 1, 1, 1); px(o, c, x, y, 3, 1); px(o, c, x + 1, y + 1, 1, 1); px(o, c, x, y + 2, 3, 4); px(o, l, x, y + 2, 1, 3); px(o, c, x + 1, y + 6, 1, 1); px(o, '#20140c', x + 2, y + 5, 1, 1); }

// ---------- Gebäude ----------
export const WERK_KINDS = new Set(['baeckerei', 'brauhaus', 'wirtshaus', 'schneiderei', 'toepferei', 'koehlerei', 'tischlerei', 'bauhof', 'goldschmiede', 'kaeserei', 'glashuette', 'uhrmacher', 'kerzenzieherei', 'raeucherei', 'papiermuehle', 'hammerwerk', 'oelmuehle', ...HOFWERK]);
const GROUND = {
  koehlerei: ['#5a4a3a', '#6e5a46', '#463828'],
  bauhof: PAL.sand, wirtshaus: PAL.sand,
};
export function cellSprite(kind) {
  const [c, g] = cv(S.CELL_W, S.CELL_H);
  const G = GROUND[kind];
  if (G) S.patch(g, X, Y + 9, X + 23, Y + 23, 4, (x, y, e) => (e ? G[2] : hash(x, y) % 7 === 0 ? G[1] : G[0]));
  const obj = sprite(S.CELL_W, S.CELL_H, o => {
    switch (kind) {
      case 'baeckerei':
        // Haus mit Backofen, Dampf und einem Tisch voller Brote
        S.house(o, X + 1, Y + 16, ROOF.ocker, { w: 13, chimney: false });
        S.kiln(o, X + 19, Y + 14); px(o, '#f08a20', X + 18, Y + 11, 3, 2); px(o, '#ffd84a', X + 19, Y + 12, 1, 1);
        S.steam(o, X + 18, Y + 3);
        table(o, X + 3, Y + 24, 16); loaf(o, X + 4, Y + 19); loaf(o, X + 11, Y + 19);
        S.sacks(o, X + 19, Y + 24);
        break;
      case 'brauhaus':
        // Haus mit kupfernem Braukessel und Fässern
        S.house(o, X, Y + 17, ROOF.gruen, { w: 14, wh: 8, rh: 8 });
        px(o, '#6e3416', X + 16, Y + 16, 8, 2); px(o, '#f08a20', X + 18, Y + 16, 4, 1); px(o, '#ffd84a', X + 19, Y + 16, 2, 1);
        px(o, '#c8702c', X + 15, Y + 8, 9, 8); px(o, '#f0a860', X + 16, Y + 8, 2, 7); px(o, '#8e4416', X + 22, Y + 9, 2, 7);
        px(o, '#c8702c', X + 17, Y + 6, 5, 2); px(o, '#f0a860', X + 17, Y + 6, 2, 1); px(o, '#8e4416', X + 15, Y + 11, 9, 1);
        S.steam(o, X + 18, Y + 4);
        for (const bx of [X + 2, X + 7, X + 12]) S.barrel(o, bx, Y + 25);
        S.sacks(o, X + 17, Y + 25);
        break;
      case 'wirtshaus':
        // großes Gasthaus mit Schild und Gästen vor der Tür
        S.house(o, X, Y + 17, PAL.roofs.red, { w: 17, wh: 10, rh: 9, door: 10 });
        px(o, '#5a3418', X + 1, Y + 8, 5, 3); px(o, '#ffd76a', X + 2, Y + 9, 3, 1);
        for (let i = 0; i < 5; i++) px(o, ['#e8443a', '#ffd84a', '#f28ab0'][i % 3], X + 1 + i, Y + 14, 1, 1);
        sign(o, X + 17, Y + 24, (sx, sy) => mug(o, sx + 1, sy + 6));
        table(o, X + 4, Y + 25, 10); mug(o, X + 5, Y + 20); mug(o, X + 10, Y + 20);
        S.villager(o, X + 1, Y + 25, '#8a50c8', '#2a1a10');
        S.villager(o, X + 16, Y + 26, '#4f9a3a', '#e0b050');
        break;
      case 'schneiderei':
        // Haus, Wäscheleine mit bunten Hemden und ein Kleid auf der Puppe
        S.house(o, X + 1, Y + 14, ROOF.rosa, { w: 13 });
        px(o, PAL.wood[2], X, Y + 14, 1, 11); px(o, PAL.wood[2], X + 17, Y + 14, 1, 11); px(o, '#f4e8c8', X, Y + 15, 18, 1);
        shirt(o, X + 2, Y + 16, '#3e64d0', '#2a46a0'); shirt(o, X + 7, Y + 16, '#ffd84a', '#d09a20'); shirt(o, X + 12, Y + 16, '#e8443a', '#a82a22');
        px(o, PAL.wood[2], X + 21, Y + 22, 1, 3); px(o, PAL.wood[0], X + 21, Y + 11, 1, 2);
        px(o, '#8a50c8', X + 20, Y + 13, 3, 4); for (let i = 0; i < 5; i++) px(o, i % 2 ? '#a874e0' : '#8a50c8', X + 20 - (i >> 1), Y + 17 + i, 3 + (i >> 1) * 2, 1);
        px(o, '#ffd84a', X + 20, Y + 16, 3, 1);
        break;
      case 'toepferei':
        // Haus, Brennofen und eine Reihe Töpfe
        S.house(o, X + 1, Y + 15, ROOF.lehm, { w: 12, chimney: false });
        S.kiln(o, X + 18, Y + 15); px(o, '#f08a20', X + 17, Y + 12, 3, 2); smoke(o, X + 17, Y + 4);
        vase(o, X + 1, Y + 24); vase(o, X + 6, Y + 25, '#3e64d0', '#7a9af0', '#ffffff'); vase(o, X + 11, Y + 24, '#e0a440', '#f8d488', '#8e3e1e');
        S.claymound(o, X + 19, Y + 24, 3);
        break;
      case 'koehlerei':
        // rauchender Kohlenmeiler, Holz und ein kleiner Haufen Kohle
        for (let i = 0; i < 13; i++) {
          const half = Math.round(Math.sqrt(Math.max(0, 1 - ((12 - i) / 13) ** 2)) * 9);
          for (let xx = -half; xx <= half; xx++) { const h = hash(xx * 3, i * 7) % 9; px(o, h === 0 ? '#f08a20' : xx < -half * 0.2 ? (h < 4 ? '#6a5a4c' : '#58483c') : h < 4 ? '#463a30' : '#362c24', X + 9 + xx, Y + 6 + i); }
        }
        px(o, '#1a120c', X + 8, Y + 15, 4, 4); px(o, '#f08a20', X + 9, Y + 16, 2, 3); px(o, '#ffd84a', X + 9, Y + 18, 2, 1);
        smoke(o, X + 8, Y + 3); smoke(o, X + 14, Y + 7);
        S.logs(o, X + 14, Y + 24);
        for (const [cx, cy] of [[0, 0], [3, 0], [6, 0], [2, -2], [5, -2]]) { px(o, '#24242c', X + 2 + cx, Y + 23 + cy, 3, 2); px(o, '#62626e', X + 2 + cx, Y + 23 + cy, 1, 1); }
        break;
      case 'tischlerei':
        // Haus mit Werkbank, Säge, Brettern und einem fertigen Stuhl
        S.house(o, X + 1, Y + 15, PAL.roofs.brown, { w: 13 });
        planks(o, X + 14, Y + 15, 4);
        table(o, X + 1, Y + 24, 13); px(o, '#ecc488', X + 2, Y + 17, 9, 2); px(o, '#c8ccd6', X + 6, Y + 15, 6, 2); px(o, '#8e929e', X + 6, Y + 16, 6, 1); px(o, '#c8453a', X + 12, Y + 14, 2, 3);
        px(o, '#c08548', X + 17, Y + 16, 1, 9); px(o, '#c08548', X + 22, Y + 20, 1, 5); px(o, '#e6b072', X + 17, Y + 20, 6, 2); px(o, '#c08548', X + 20, Y + 16, 1, 5); px(o, '#e6b072', X + 17, Y + 16, 4, 1); px(o, '#e6b072', X + 17, Y + 18, 4, 1);
        break;
      case 'bauhof':
        // Kran mit Last, Ziegel, Bretter und ein halbfertiger Dachstuhl
        for (let i = 0; i < 8; i++) { px(o, PAL.wood[1], X + 1 + i, Y + 12 - i, 1, 2); px(o, PAL.wood[1], X + 15 - i, Y + 12 - i, 1, 2); }
        px(o, PAL.wood[0], X + 1, Y + 13, 15, 2); for (const bx of [X + 2, X + 8, X + 14]) { px(o, PAL.wood[2], bx, Y + 8, 1, 10); px(o, PAL.wood[0], bx, Y + 14, 1, 4); }
        S.crane(o, X + 20, Y + 18);
        S.brickstack(o, X + 1, Y + 25); planks(o, X + 14, Y + 25, 3);
        S.villager(o, X + 8, Y + 21, '#e0a020', '#6a3e1e');
        break;
      case 'goldschmiede':
        // feines Haus mit Ring auf dem Schild, Schmuck auf einem Samttisch
        S.house(o, X + 1, Y + 16, ROOF.gold, { w: 14, wh: 8, rh: 8 });
        px(o, '#ffd84a', X + 3, Y, 10, 1); px(o, '#ffe680', X + 7, Y - 2, 2, 2);
        sign(o, X + 16, Y + 23, (sx, sy) => { px(o, '#f4c22a', sx + 1, sy + 1, 3, 4); px(o, PAL.wood[0], sx + 2, sy + 2, 1, 2); px(o, '#6ad0ff', sx + 2, sy, 1, 1); });
        px(o, '#8a2e54', X + 2, Y + 19, 12, 3); px(o, '#b8487a', X + 2, Y + 19, 12, 1); px(o, PAL.wood[2], X + 3, Y + 22, 1, 3); px(o, PAL.wood[2], X + 12, Y + 22, 1, 3);
        px(o, '#ffd84a', X + 3, Y + 17, 3, 2); px(o, '#e8343a', X + 4, Y + 17, 1, 1); px(o, '#6ad0ff', X + 8, Y + 17, 2, 2); px(o, '#ffffff', X + 8, Y + 17, 1, 1); px(o, '#ffd84a', X + 11, Y + 18, 2, 1);
        S.nugget(o, X + 20, Y + 25);
        break;
      case 'kaeserei':
        // Haus mit Käselaiben auf dem Tisch, Milchkannen und einem Käse auf dem Schild
        S.house(o, X + 1, Y + 16, ROOF.kaese, { w: 14 });
        sign(o, X + 16, Y + 23, (sx, sy) => { px(o, '#ffd85a', sx, sy + 1, 5, 3); px(o, '#fff2b0', sx + 2, sy, 3, 1); px(o, '#c0801a', sx + 1, sy + 2, 1, 1); px(o, '#c0801a', sx + 3, sy + 3, 1, 1); });
        table(o, X + 1, Y + 25, 13);
        for (const [cx, cy] of [[X + 2, Y + 18], [X + 8, Y + 18], [X + 5, Y + 15]]) { px(o, '#ffd85a', cx, cy, 5, 2); px(o, '#fff2b0', cx, cy - 1, 5, 1); px(o, '#d89a20', cx + 4, cy, 1, 2); px(o, '#c0801a', cx + 2, cy, 1, 1); }
        for (const cx of [X + 16, X + 20]) { px(o, '#c8ccd6', cx, Y + 21, 3, 4); px(o, '#ffffff', cx, Y + 21, 1, 3); px(o, '#7a828e', cx + 2, Y + 21, 1, 4); px(o, '#9aa0ae', cx, Y + 19, 3, 1); px(o, '#7a828e', cx + 1, Y + 20, 1, 1); }
        break;
      case 'glashuette':
        // Haus, dahinter der glühende Kuppelofen mit hohem Schornstein, davor Flaschen und Fenster
        S.bricks(o, X + 18, Y - 3, 4, 14, PAL.stone[0], PAL.stone[1], PAL.stone[2]); px(o, '#3a3a3a', X + 18, Y - 3, 4, 1); smoke(o, X + 18, Y - 6);
        S.house(o, X, Y + 15, ROOF.glas, { w: 13, chimney: false });
        for (let i = 0; i < 9; i++) { const h = Math.round(Math.sqrt(1 - ((8 - i) / 9) ** 2) * 6); px(o, '#c8623a', X + 18 - h, Y + 8 + i, h * 2, 1); px(o, '#f08a5a', X + 18 - h, Y + 8 + i, Math.max(1, h >> 1), 1); }
        px(o, '#5a2410', X + 15, Y + 12, 6, 5); px(o, '#f08a20', X + 16, Y + 13, 4, 4); px(o, '#ffe27a', X + 17, Y + 14, 2, 3);
        table(o, X, Y + 25, 13);
        for (const [cx, a, b] of [[X + 1, '#a4e4fa', '#3a8cb4'], [X + 5, '#8af0a0', '#1c7c40'], [X + 9, '#ffc0e4', '#a82c74']]) { px(o, a, cx, Y + 16, 3, 4); px(o, a, cx + 1, Y + 14, 1, 2); px(o, b, cx + 2, Y + 16, 1, 4); px(o, '#ffffff', cx, Y + 16, 1, 2); }
        S.claymound(o, X + 19, Y + 25, 3);
        break;
      case 'uhrmacher':
        // schmales, hohes Haus mit großer Uhr im Giebel, Zahnrad auf dem Schild und einer Standuhr vor der Tür
        S.house(o, X + 1, Y + 17, ROOF.uhr, { w: 14, wh: 11, rh: 9, chimney: false });
        for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const d = Math.hypot(xx, yy); if (d <= 4.3) px(o, d > 3.3 ? '#f4c22a' : '#fffaf0', X + 8 + xx, Y + 2 + yy, 1, 1); }
        px(o, '#20180f', X + 8, Y, 1, 3); px(o, '#20180f', X + 8, Y + 2, 3, 1); px(o, '#ffd84a', X + 7, Y - 6, 3, 2);
        sign(o, X + 16, Y + 23, (sx, sy) => { px(o, '#5a6472', sx + 1, sy, 3, 5); px(o, '#5a6472', sx, sy + 1, 5, 3); px(o, '#e2e6ee', sx + 1, sy + 1, 2, 1); px(o, '#ffd84a', sx + 2, sy + 2, 1, 1); });
        px(o, '#6e4422', X + 1, Y + 14, 6, 12); px(o, '#c08548', X + 2, Y + 14, 4, 11); px(o, '#ecc488', X + 2, Y + 13, 4, 1); px(o, '#fffaf0', X + 2, Y + 15, 4, 4); px(o, '#20180f', X + 4, Y + 15, 1, 2); px(o, '#20180f', X + 4, Y + 17, 2, 1);
        px(o, '#4a2c14', X + 3, Y + 20, 2, 4); px(o, '#f4c22a', X + 3, Y + 20, 1, 2); px(o, '#f4c22a', X + 3, Y + 22, 2, 1);
        S.crates(o, X + 9, Y + 25);
        break;
      case 'kerzenzieherei':
        // Haus mit Kerze auf dem Schild, Gestell mit gezogenen Kerzen und ein Kessel mit heißem Wachs
        S.house(o, X + 1, Y + 16, ROOF.wachs, { w: 13 });
        sign(o, X + 16, Y + 22, (sx, sy) => { px(o, '#fff2d0', sx + 2, sy + 2, 2, 4); px(o, '#e0a848', sx + 3, sy + 3, 1, 3); px(o, '#ff7a20', sx + 2, sy, 1, 2); px(o, '#ffe680', sx + 3, sy + 1, 1, 1); });
        px(o, PAL.wood[2], X + 1, Y + 17, 1, 9); px(o, PAL.wood[2], X + 13, Y + 17, 1, 9); px(o, PAL.wood[0], X, Y + 16, 15, 1); px(o, PAL.wood[1], X, Y + 17, 15, 1);
        for (let i = 0; i < 5; i++) { const c = ['#fff2d0', '#ffd070', '#fff2d0', '#f08a78', '#fff2d0'][i]; px(o, '#8a6a40', X + 3 + i * 2, Y + 18, 1, 1); px(o, c, X + 3 + i * 2, Y + 19, 1, 5 - (i % 2)); }
        px(o, '#f08a20', X + 17, Y + 24, 5, 1); px(o, '#ffd84a', X + 18, Y + 24, 2, 1); px(o, '#4a4e58', X + 16, Y + 19, 7, 5); px(o, '#8a8e9a', X + 16, Y + 19, 1, 4); px(o, '#2e3038', X + 17, Y + 23, 5, 1); px(o, '#f4b83c', X + 17, Y + 19, 5, 1); px(o, '#ffe9a8', X + 18, Y + 19, 2, 1);
        S.steam(o, X + 18, Y + 13);
        break;
      case 'raeucherei':
        // kleines Haus, daneben der hohe Räucherofen mit Rauch, davor ein Gestell voller Fische
        S.bricks(o, X + 15, Y - 1, 8, 18, '#d07a58', '#b05c40', '#843c28'); px(o, '#5a2818', X + 15, Y - 1, 8, 1); px(o, '#e89a78', X + 15, Y, 1, 16);
        px(o, '#2a1a12', X + 17, Y + 9, 4, 7); px(o, '#6a4a34', X + 18, Y + 10, 2, 3); px(o, '#f08a20', X + 17, Y + 14, 4, 2); px(o, '#ffd84a', X + 18, Y + 15, 2, 1);
        smoke(o, X + 17, Y - 3); smoke(o, X + 20, Y - 7);
        S.house(o, X, Y + 15, ROOF.rauch, { w: 13, chimney: false });
        px(o, PAL.wood[2], X, Y + 16, 1, 10); px(o, PAL.wood[2], X + 14, Y + 16, 1, 10); px(o, PAL.wood[0], X - 1, Y + 16, 17, 1); px(o, PAL.wood[1], X - 1, Y + 17, 17, 1);
        hung(o, X + 2, Y + 18, '#c87a2c', '#f4bc68'); hung(o, X + 6, Y + 18, '#5a9cd0', '#c8ecff'); hung(o, X + 10, Y + 18, '#c87a2c', '#f4bc68');
        S.logs(o, X + 16, Y + 25);
        break;
      case 'papiermuehle':
        // Haus mit Strohdach, Bogen auf der Leine, Bütte mit Papierbrei und ein Stapel Papier
        S.house(o, X + 1, Y + 15, ROOF.stroh, { w: 15, wh: 8, rh: 8, chimney: false });
        px(o, '#ffffff', X + 7, Y + 8, 3, 4); px(o, '#8a7a68', X + 8, Y + 9, 1, 1); px(o, '#8a7a68', X + 8, Y + 11, 1, 1);
        px(o, PAL.wood[2], X, Y + 15, 1, 11); px(o, PAL.wood[2], X + 15, Y + 15, 1, 11); px(o, '#f4e8c8', X, Y + 16, 16, 1);
        for (let i = 0; i < 3; i++) { const a = X + 2 + i * 5; px(o, '#fffdf4', a, Y + 17, 4, 5); px(o, '#d8ccb0', a + 3, Y + 18, 1, 4); px(o, '#c8453a', a + 1, Y + 16, 1, 1); }
        px(o, PAL.wood[1], X + 17, Y + 15, 7, 4); px(o, PAL.wood[0], X + 17, Y + 15, 1, 4); px(o, PAL.wood[2], X + 17, Y + 17, 7, 1); px(o, '#eef2e8', X + 18, Y + 14, 5, 2); px(o, '#c4d4d8', X + 20, Y + 15, 3, 1);
        for (let i = 0; i < 4; i++) { px(o, i % 2 ? '#e4d8bc' : '#fffdf4', X + 17 + (i % 2), Y + 24 - i, 6, 1); px(o, '#b8a684', X + 22 + (i % 2), Y + 24 - i, 1, 1); } px(o, PAL.wood[2], X + 16, Y + 25, 8, 1);
        break;
      case 'hammerwerk':
        // Schieferdach, hohe Esse mit Funken, davor der schwere Wasserhammer auf seinem Amboss und frischer Stahl
        S.bricks(o, X + 17, Y - 5, 5, 18, ST[0], ST[1], ST[2]); px(o, '#3a3a3a', X + 17, Y - 5, 5, 1); smoke(o, X + 18, Y - 8);
        S.house(o, X, Y + 14, ROOF.eisen, { w: 15, wh: 7, rh: 8, chimney: false });
        px(o, '#3a2418', X + 16, Y + 8, 7, 7); px(o, '#f08a20', X + 17, Y + 9, 5, 5); px(o, '#ffd84a', X + 18, Y + 10, 3, 3); px(o, '#fff4b8', X + 19, Y + 11, 1, 1);
        px(o, PAL.wood[2], X + 13, Y + 14, 2, 11); px(o, PAL.wood[0], X + 13, Y + 14, 1, 10);
        for (let i = 0; i < 13; i++) { px(o, '#dca468', X + 3 + i, Y + 16 + (i < 5 ? 0 : i < 10 ? 1 : 2), 1, 1); px(o, PAL.wood[1], X + 3 + i, Y + 17 + (i < 5 ? 0 : i < 10 ? 1 : 2), 1, 1); }
        px(o, '#8a92a2', X + 1, Y + 14, 5, 6); px(o, '#e2e6ee', X + 1, Y + 14, 1, 6); px(o, '#c0c6d2', X + 1, Y + 14, 5, 1); px(o, '#525a6a', X + 5, Y + 15, 1, 5);
        px(o, '#ff9a30', X + 1, Y + 20, 6, 1); px(o, '#ffe27a', X + 2, Y + 20, 3, 1); px(o, '#5a6272', X, Y + 21, 8, 2); px(o, '#a4acba', X, Y + 21, 7, 1); px(o, '#3e4452', X + 2, Y + 23, 4, 2); px(o, '#5a6272', X + 1, Y + 25, 6, 1);
        px(o, '#ffd84a', X + 8, Y + 19, 1, 1); px(o, '#ff9a30', X + 9, Y + 17, 1, 1); px(o, '#ffd84a', X - 1, Y + 18, 1, 1);
        for (const [cx, cy] of [[16, 23], [20, 23], [18, 21]]) { px(o, '#8ca0bc', X + cx, Y + cy, 4, 2); px(o, '#e4eefa', X + cx, Y + cy, 3, 1); px(o, '#566a86', X + cx + 3, Y + cy + 1, 1, 1); }
        break;
      case 'oelmuehle':
        // Olivgrünes Dach, davor der runde Kollergang mit stehendem Mahlstein, Ölkrüge und ein Bund Flachs
        S.house(o, X + 1, Y + 14, ROOF.olive, { w: 14, chimney: false });
        sign(o, X + 16, Y + 15, (sx, sy) => { px(o, '#e8c030', sx + 2, sy, 1, 1); px(o, '#e8c030', sx + 1, sy + 1, 3, 1); px(o, '#e8c030', sx, sy + 2, 5, 2); px(o, '#c8940e', sx + 1, sy + 4, 3, 1); px(o, '#fff2a0', sx + 1, sy + 2, 1, 1); });
        px(o, ST[2], X + 1, Y + 23, 15, 2); px(o, ST[1], X, Y + 20, 17, 3); px(o, ST[0], X + 1, Y + 19, 15, 1); px(o, '#a8912c', X + 2, Y + 20, 13, 1); px(o, '#e0c24a', X + 3, Y + 20, 5, 1);
        px(o, PAL.wood[2], X + 8, Y + 12, 2, 9); px(o, PAL.wood[0], X + 8, Y + 12, 1, 8);
        for (let yy = -4; yy <= 4; yy++) for (let xx = -3; xx <= 3; xx++) if (Math.hypot(xx * 1.3, yy) <= 4.4) px(o, xx < -1 ? '#eef0f4' : xx > 1 ? '#8a8e9a' : '#bcc0ca', X + 4 + xx, Y + 17 + yy, 1, 1);
        px(o, '#6e4422', X + 4, Y + 16, 1, 2); px(o, PAL.wood[0], X + 5, Y + 16, 12, 1); px(o, PAL.wood[2], X + 5, Y + 17, 12, 1);
        for (const [cx, cy] of [[19, 25], [14, 26]]) { px(o, '#b0703a', X + cx, Y + cy - 6, 4, 6); px(o, '#dca06a', X + cx, Y + cy - 6, 1, 5); px(o, '#7a4620', X + cx + 3, Y + cy - 5, 1, 5); px(o, '#b0703a', X + cx + 1, Y + cy - 8, 2, 2); px(o, '#f4d040', X + cx + 1, Y + cy - 8, 2, 1); px(o, '#f4d040', X + cx + 1, Y + cy - 4, 2, 2); }
        px(o, '#d8b868', X + 20, Y + 16, 3, 1); px(o, '#a88a3c', X + 19, Y + 14, 5, 2); px(o, '#7aa8ff', X + 18, Y + 12, 2, 1); px(o, '#7aa8ff', X + 21, Y + 11, 2, 1); px(o, '#5a8ae8', X + 20, Y + 13, 3, 1);
        break;
      default: hofwerk(o, kind); break;
    }
  });
  g.drawImage(obj, 0, 0);
  return c;
}
// Zeichen für den Anbau (über das fertige Bild gelegt)
export const addonSprite = id => sprite(S.CELL_W, S.CELL_H, o => addonArt(o, id));
// Fenster, die abends leuchten (Abstand zur linken oberen Ecke des Feldes, Breite, Höhe)
export const WERK_WINDOWS = {
  baeckerei: [[3, 11, 3, 2], [18, 11, 3, 2]], brauhaus: [[2, 12, 3, 2], [18, 16, 4, 1]], wirtshaus: [[2, 12, 3, 2], [2, 9, 3, 1]],
  schneiderei: [[3, 9, 3, 2]], toepferei: [[3, 10, 3, 2], [17, 12, 3, 2]], koehlerei: [[9, 16, 2, 3]], tischlerei: [[3, 10, 3, 2]],
  goldschmiede: [[3, 11, 3, 2]], kaeserei: [[3, 11, 3, 2]], glashuette: [[2, 10, 3, 2], [16, 13, 4, 4]], uhrmacher: [[3, 12, 3, 2], [6, 0, 5, 5]],
  kerzenzieherei: [[3, 11, 3, 2], [17, 24, 5, 1]], raeucherei: [[2, 10, 3, 2], [17, 14, 4, 2]], papiermuehle: [[3, 10, 3, 2]], hammerwerk: [[2, 9, 3, 2], [17, 9, 5, 5]], oelmuehle: [[3, 9, 3, 2]], schreibstube: [[4, 7, 1, 4], [20, 7, 1, 4]],
  ...HOFWERK_WINDOWS, ...MEISTER_WINDOWS,
};

// Höhe des Fensters im oberen Stock (ab Stufe 3): je nach Wandhöhe des Hauses (siehe house in sprites.js)
export const upperWindow = (id, dy) => dy - ({ brauhaus: 7, goldschmiede: 7, wirtshaus: 9, uhrmacher: 10, ausstatter: 7, waffenkammer: 7, hofkueche: 7, papiermuehle: 7, hammerwerk: 7 }[id] || 6);

// ---------- Symbole (9 × 9 im 11 × 11 großen Bild, wie S.icon) ----------
export const WERK_ICONS = new Set(['mehl', 'brot', 'bier', 'tuch', 'kleider', 'geschirr', 'bretter', 'moebel', 'ziegel', 'baustoff', 'kohle', 'eisen', 'holzw', 'eisenw', 'schmuck',
  'traeger', 'arbeiter', 'beides', 'warnung', 'fest', 'abriss', 'hammer', ...WAREN_ICONS]);
// Hammer und Säge über Kreuz: a = Kopf hell, b = Kopf dunkel
function tools(g, o, a, b) {
  for (let i = 0; i < 7; i++) { px(g, '#8a5a32', o + 2 + i, o + 8 - i, 1, 1); px(g, '#c08548', o + 1 + i, o + 8 - i, 1, 1); }
  for (let i = 0; i < 6; i++) px(g, '#8a5a32', o + 2 + i, o + 2 + i, 1, 2);
  px(g, b, o + 5, o, 4, 3); px(g, a, o + 5, o, 3, 2); px(g, '#ffffff', o + 5, o, 1, 1);
  px(g, b, o, o, 4, 2); px(g, a, o, o, 3, 1); px(g, a, o, o + 2, 2, 1);
}
export function icon(name, size = 9) {
  return sprite(size + 2, size + 2, g => {
    const o = 1;
    switch (name) {
      case 'mehl':
        // weißer Sack mit Ähre
        px(g, '#f8f2e2', o + 1, o + 3, 7, 6); px(g, '#f8f2e2', o + 2, o + 1, 5, 2); px(g, '#d0c4a4', o + 6, o + 3, 2, 6); px(g, '#c84a32', o + 2, o + 2, 5, 1);
        px(g, '#ffffff', o + 3, o, 3, 1); px(g, '#e0a020', o + 4, o + 4, 1, 4); px(g, '#e0a020', o + 3, o + 5, 1, 1); px(g, '#e0a020', o + 5, o + 4, 1, 1); px(g, '#e0a020', o + 3, o + 7, 3, 1);
        break;
      case 'brot':
        px(g, '#c87a2c', o, o + 3, 9, 5); px(g, '#eeb060', o + 1, o + 2, 7, 3); px(g, '#fbe0a0', o + 2, o + 2, 3, 1); px(g, '#8e4e16', o, o + 7, 9, 1);
        for (const x of [2, 4, 6]) { px(g, '#8e4e16', o + x, o + 4, 1, 1); px(g, '#8e4e16', o + x + 1, o + 3, 1, 1); }
        break;
      case 'bier':
        px(g, '#e0982a', o + 1, o + 2, 5, 7); px(g, '#f8d060', o + 2, o + 3, 1, 5); px(g, '#b06a10', o + 5, o + 3, 1, 6);
        px(g, '#ffffff', o, o, 7, 2); px(g, '#ffffff', o + 1, o + 2, 2, 1); px(g, '#e4e0d8', o + 5, o + 1, 2, 1);
        px(g, '#c8c4bc', o + 6, o + 3, 2, 1); px(g, '#c8c4bc', o + 8, o + 4, 1, 3); px(g, '#c8c4bc', o + 6, o + 7, 2, 1);
        break;
      case 'tuch':
        // blauer Stoffballen
        px(g, '#4a72d0', o, o + 2, 9, 5); px(g, '#8ab0f0', o, o + 2, 9, 1); px(g, '#2e4e9c', o, o + 6, 9, 1);
        px(g, '#f4e8c8', o + 7, o + 3, 2, 3); px(g, '#c8a868', o + 8, o + 4, 1, 1);
        px(g, '#4a72d0', o + 1, o + 7, 5, 2); px(g, '#8ab0f0', o + 1, o + 7, 1, 2); px(g, '#ffd84a', o + 2, o + 4, 1, 1); px(g, '#ffd84a', o + 5, o + 4, 1, 1);
        break;
      case 'kleider':
        // rotes Kleid
        px(g, '#e8443a', o + 2, o, 5, 3); px(g, '#e8443a', o, o + 1, 9, 2); px(g, '#f4c49c', o + 4, o, 1, 1);
        px(g, '#e8443a', o + 3, o + 3, 3, 2); for (let i = 0; i < 4; i++) px(g, '#e8443a', o + 3 - Math.min(2, i), o + 5 + i, 3 + Math.min(2, i) * 2, 1);
        px(g, '#a82a22', o + 5, o + 5, 2, 4); px(g, '#ffd84a', o + 3, o + 4, 3, 1); px(g, '#ff8a78', o + 2, o + 1, 1, 1); px(g, '#ffd84a', o + 1, o + 8, 7, 1);
        break;
      case 'geschirr':
        // bemalter Krug
        px(g, '#c8623a', o + 2, o, 4, 2); px(g, '#c8623a', o + 1, o + 2, 6, 6); px(g, '#c8623a', o + 2, o + 8, 4, 1); px(g, '#ec9468', o + 1, o + 2, 2, 4);
        px(g, '#8e3e1e', o + 6, o + 3, 1, 5); px(g, '#ffe0a0', o + 1, o + 4, 6, 1); px(g, '#3e64d0', o + 2, o + 5, 1, 1); px(g, '#3e64d0', o + 4, o + 5, 1, 1);
        px(g, '#8e3e1e', o + 7, o + 1, 1, 1); px(g, '#8e3e1e', o + 8, o + 2, 1, 3); px(g, '#8e3e1e', o + 7, o + 5, 1, 1);
        break;
      case 'bretter':
        for (let i = 0; i < 3; i++) { px(g, i % 2 ? '#d8a868' : '#ecc488', o + (i % 2), o + 1 + i * 3, 8, 2); px(g, '#a87840', o + (i % 2), o + 2 + i * 3, 8, 1); px(g, '#fff0c8', o + (i % 2) + 1, o + 1 + i * 3, 2, 1); }
        break;
      case 'moebel':
        // Stuhl mit rotem Polster
        px(g, '#c08548', o + 1, o, 1, 9); px(g, '#c08548', o + 5, o, 1, 5); px(g, '#e6b072', o + 1, o, 5, 1); px(g, '#e6b072', o + 1, o + 2, 5, 1);
        px(g, '#d8463a', o + 1, o + 4, 7, 2); px(g, '#f2765e', o + 1, o + 4, 7, 1); px(g, '#8a5a32', o + 7, o + 6, 1, 3); px(g, '#8a5a32', o + 4, o + 6, 1, 2);
        break;
      case 'ziegel':
        for (let r = 0; r < 3; r++) for (let b = 0; b < 3; b++) {
          const x = b * 4 - (r % 2) * 2, x0 = Math.max(0, x), w = Math.min(9, x + 3) - x0;
          if (w > 0) { px(g, '#c84a32', o + x0, o + 1 + r * 3, w, 2); px(g, '#f08468', o + x0, o + 1 + r * 3, w, 1); }
        }
        break;
      case 'baustoff':
        // Balken, Ziegel und Kelle
        px(g, '#ecc488', o, o + 6, 9, 1); px(g, '#a87840', o, o + 7, 9, 2); px(g, '#c84a32', o, o + 3, 4, 3); px(g, '#f08468', o, o + 3, 4, 1); px(g, '#c84a32', o + 5, o + 3, 4, 3); px(g, '#f08468', o + 5, o + 3, 4, 1);
        px(g, '#d8dce6', o + 2, o, 4, 2); px(g, '#9aa0ae', o + 3, o + 2, 2, 1); px(g, '#8a5a32', o + 6, o, 3, 1);
        break;
      case 'kohle':
        px(g, '#24242c', o + 1, o + 5, 7, 4); px(g, '#24242c', o + 3, o + 2, 4, 3); px(g, '#4a4a56', o + 1, o + 5, 3, 2); px(g, '#4a4a56', o + 3, o + 2, 2, 2); px(g, '#8a8a98', o + 3, o + 2, 1, 1);
        px(g, '#8a8a98', o + 1, o + 5, 1, 1); px(g, '#4a4a56', o + 5, o + 6, 2, 1); px(g, '#f08a20', o + 4, o + 5, 1, 1);
        break;
      case 'eisen':
        // zwei Barren
        px(g, '#9aa0ae', o, o + 5, 8, 3); px(g, '#e2e6ee', o + 1, o + 4, 7, 1); px(g, '#6a6e7a', o, o + 8, 8, 1); px(g, '#6a6e7a', o + 8, o + 4, 1, 4);
        px(g, '#9aa0ae', o + 2, o + 2, 5, 2); px(g, '#f4f6fa', o + 3, o + 1, 4, 1); px(g, '#6a6e7a', o + 7, o + 1, 1, 3);
        break;
      case 'holzw':
        // ein dicker Holzhammer (damit er sich klar vom Eisenwerkzeug unterscheidet)
        px(g, '#8a5a32', o + 4, o + 4, 2, 5); px(g, '#c08548', o + 4, o + 4, 1, 5);
        px(g, '#b07a40', o, o, 9, 4); px(g, '#ecc488', o + 1, o, 7, 2); px(g, '#fbe6b8', o + 1, o, 3, 1); px(g, '#8a5a32', o, o + 3, 9, 1);
        break;
      case 'eisenw': tools(g, o, '#d8dce6', '#7a828e'); break;
      case 'schmuck':
        // Ring mit blauem Stein
        for (const [x, y] of [[2, 4], [1, 5], [1, 6], [2, 7], [3, 8], [4, 8], [5, 8], [6, 7], [7, 6], [7, 5], [6, 4]]) px(g, '#f4c22a', o + x, o + y, 1, 1);
        for (const [x, y] of [[3, 4], [2, 5], [2, 6], [5, 4], [6, 5], [6, 6]]) px(g, '#ffe680', o + x, o + y, 1, 1);
        px(g, '#3ea8f0', o + 2, o + 1, 5, 2); px(g, '#3ea8f0', o + 3, o, 3, 4); px(g, '#b4e8ff', o + 3, o, 2, 2); px(g, '#1e6ab0', o + 5, o + 2, 1, 2);
        break;
      case 'traeger':
        // Einwohner mit Korb auf dem Rücken
        px(g, '#f2c79a', o + 4, o, 3, 3); px(g, '#6a3e1e', o + 4, o, 3, 1); px(g, '#4f9a3a', o + 3, o + 3, 5, 4); px(g, '#34702a', o + 6, o + 3, 2, 4);
        px(g, '#4a2c14', o + 4, o + 7, 1, 2); px(g, '#4a2c14', o + 7, o + 7, 1, 2); px(g, '#c08548', o, o + 3, 3, 4); px(g, '#e6b072', o, o + 3, 3, 1); px(g, '#ffd84a', o, o + 2, 3, 1);
        break;
      case 'arbeiter': case 'hammer':
        // Hammer auf Amboss
        px(g, '#6a6e7a', o, o + 6, 8, 1); px(g, '#9aa0ae', o, o + 5, 9, 1); px(g, '#4a4e58', o + 2, o + 7, 4, 2);
        px(g, '#8a5a32', o + 5, o + 1, 4, 1); px(g, '#8a929e', o + 2, o, 3, 4); px(g, '#d8dce6', o + 2, o, 1, 3); px(g, '#ffd84a', o, o + 3, 1, 1); px(g, '#ffd84a', o + 6, o + 3, 1, 1);
        break;
      case 'beides':
        // zwei Pfeile im Kreis: arbeiten und tragen
        px(g, '#4f9a3a', o + 1, o + 2, 5, 2); px(g, '#4f9a3a', o + 5, o, 1, 6); px(g, '#4f9a3a', o + 6, o + 1, 1, 4); px(g, '#4f9a3a', o + 7, o + 2, 1, 2); px(g, '#8ada6a', o + 1, o + 2, 5, 1);
        px(g, '#e0a020', o + 3, o + 6, 5, 2); px(g, '#e0a020', o + 3, o + 5, 1, 4); px(g, '#e0a020', o + 2, o + 5, 1, 4); px(g, '#e0a020', o + 1, o + 6, 1, 2); px(g, '#ffe27a', o + 3, o + 6, 5, 1);
        break;
      case 'warnung':
        for (let y = 0; y < 8; y++) px(g, '#f0b42c', o + 4 - (y >> 1), o + y, 1 + (y >> 1) * 2, 1);
        px(g, '#f0b42c', o, o + 8, 9, 1); px(g, '#ffe27a', o + 4, o, 1, 2); px(g, '#4a2c14', o + 4, o + 2, 1, 3); px(g, '#4a2c14', o + 4, o + 6, 1, 1);
        break;
      case 'fest':
        // Brot und Bier zusammen
        px(g, '#e0982a', o + 5, o + 2, 3, 6); px(g, '#f8d060', o + 5, o + 2, 1, 5); px(g, '#ffffff', o + 5, o, 3, 2); px(g, '#c8c4bc', o + 8, o + 3, 1, 3);
        px(g, '#c87a2c', o, o + 5, 6, 3); px(g, '#eeb060', o, o + 4, 5, 2); px(g, '#fbe0a0', o + 1, o + 4, 1, 1); px(g, '#8e4e16', o + 2, o + 6, 1, 1); px(g, '#8a5a32', o, o + 8, 9, 1);
        break;
      case 'abriss':
        // Spitzhacke
        for (let i = 0; i < 7; i++) px(g, '#8a5a32', o + 1 + i, o + 8 - i, 2, 1);
        px(g, '#9aa0ae', o + 2, o, 5, 2); px(g, '#d8dce6', o + 2, o, 4, 1); px(g, '#9aa0ae', o, o + 1, 2, 1); px(g, '#9aa0ae', o + 7, o + 2, 2, 5); px(g, '#6a6e7a', o + 8, o + 3, 1, 4);
        break;
      default: drawWare(g, o, name); break;
    }
  });
}
// Symbol für jeden Rohstoff und jede Ware (Rohstoffe kommen aus sprites.js)
export const wareIcon = name => (WERK_ICONS.has(name) ? icon(name) : S.icon(name));

// ---------- Körbe ----------
// Farbe der Waren (in Körben, auf Flößen und auf den Schultern der Leute, siehe figuren.js und fluss.js)
export const FILL = {
  holz: '#a8703a', lehm: '#c8623a', wolle: '#ffffff', getreide: '#f0c040', erz: '#8a8e9a', gold: '#ffd84a', mehl: '#f8f2e2', brot: '#d88a3a', bier: '#e0982a', tuch: '#4a72d0', kleider: '#e8443a',
  geschirr: '#e08a5a', bretter: '#ecc488', moebel: '#c08548', ziegel: '#d85a40', baustoff: '#c87a5a', kohle: '#2a2a32', eisen: '#b8bec8', holzw: '#d8a868', eisenw: '#d8dce6', schmuck: '#6ad0ff', ...WAREN_FILL,
};
const cached = lookCache();
// Stapel vor einem Feld: 1 bis 3 Körbe mit der Ware darin
export function pile(res, n) {
  const k = `pile${res}${n}`;
  return cached(k, () => sprite(16, 12, o => {
    for (const [x, y] of [[1, 11], [7, 11], [4, 7]].slice(0, n)) {
      px(o, '#8a5a32', x, y - 4, 6, 4); px(o, '#c08548', x, y - 3, 6, 1); px(o, '#c08548', x, y - 1, 6, 1);
      px(o, FILL[res] || '#ffd84a', x, y - 6, 6, 2); px(o, 'rgba(255,255,255,0.45)', x + 1, y - 6, 2, 1);
    }
  }));
}
// Haufen im Bild des Marktkarrens
export function wareHeap(o, res, x, y) {
  px(o, '#8a5a32', x, y - 4, 8, 4); px(o, '#c08548', x, y - 3, 8, 1); px(o, '#6e4422', x, y - 1, 8, 1);
  px(o, FILL[res] || '#ffd84a', x, y - 6, 8, 2); px(o, 'rgba(255,255,255,0.45)', x + 1, y - 6, 3, 1);
}
