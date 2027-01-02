// Pixel-Grafiken für die Oberfläche (Uhr, runde Knöpfe, Kartenbilder, Wolkenwand).
import { cv, px, hash, sprite } from '../pixel/core.js';
import * as S from '../pixel/sprites.js';
import * as T from '../pixel/title.js';
import { cellArt } from '../render/world.js';
import { landSprite } from '../pixel/lands.js';
import * as K from '../pixel/cards.js';
import * as X from '../pixel/extra.js';
import { cloudWallArt, cloudWallPreview } from '../pixel/clouds.js';
import * as HP from '../pixel/hof.js';
import * as WK from '../pixel/werk.js';
import * as LT from '../pixel/leute.js';
import * as FL from '../pixel/fluss.js';
import { levelSprite } from '../pixel/stufen.js';
import * as FU from '../pixel/funde.js';
import * as FG from '../pixel/figuren.js';
import { World, C } from '../render/world.js';
import { LOOK, PAL, mixHex, lookCache, withLook } from '../pixel/look.js';
import { meadow, meadowColors } from '../pixel/nature.js';
import { createGame } from '../logic/game.js';

// Landschaften sehen überall aus wie im Spiel (Entwurf 1)
const LAND_RES = { wald: 'holz', huegel: 'lehm', weide: 'wolle', acker: 'getreide', gebirge: 'erz', gold: 'gold' };
// (scheune = das Lager im Fürstenhof, im Klassischen Spiel ist das Lager ein anderes Bild)
const artOf = (kind, v) => (kind === 'scheune' ? levelSprite('lager', 1) : kind === 'fluss' ? FL.flussBild() : kind === 'bach' ? FL.bachBild() : kind === 'rad' ? FL.radBild() : kind === 'road' ? FL.wegBild() : LAND_RES[kind] ? landSprite(1, LAND_RES[kind]) : cellArt(kind, v));

// Bild als Adresse für <img> und CSS. Jeder Look hat seinen eigenen Zwischenspeicher; origin merkt sich,
// wie ein Bild entsteht, damit beim Wechsel des Looks alles auf dem Bildschirm neu gezeichnet werden kann.
const cached = lookCache(), origin = new Map();
export function url(k, make) {
  const u = cached(k, () => make().toDataURL());
  if (!origin.has(u)) origin.set(u, [k, make]);
  return u;
}
// Nach einem Wechsel des Looks: alle gezeichneten Bilder unterhalb von root austauschen
export function redrawArt(root) {
  const fresh = u => (origin.has(u) ? url(...origin.get(u)) : u);
  for (const el of [root, ...root.querySelectorAll('img, [style*="data:image"]')]) {
    if (el.tagName === 'IMG') { const u = el.getAttribute('src'); if (origin.has(u)) el.src = fresh(u); }
    const st = el.getAttribute('style');
    if (st && st.includes('data:image')) el.setAttribute('style', st.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, fresh));
  }
}
// Vorschaubild eines Looks (Einstellungen → Grafik): immer dasselbe kleine Fürstentum, in diesem Look gezeichnet
const LOOK_SCENE = {
  '5,6': { type: 'city' }, '6,6': { type: 'road' }, '7,6': { type: 'settlement' }, '4,6': { type: 'road' }, '8,6': { type: 'road' },
  '4,5': { type: 'land', res: 'getreide', stock: 2 }, '6,5': { type: 'land', res: 'holz', stock: 1 }, '8,5': { type: 'land', res: 'wolle', stock: 3 },
  '4,7': { type: 'land', res: 'erz', stock: 1 }, '6,7': { type: 'land', res: 'lehm', stock: 2 }, '8,7': { type: 'land', res: 'gold', stock: 1 },
  '5,5': { type: 'building', id: 'kirche' }, '7,5': { type: 'building', id: 'muehle' },
};
export const lookPreviewUrl = n => url('look' + n, () => withLook(n, () => {
  const w = new World(document.createElement('canvas'));
  w.theme = 1;
  w.setShift(-12, -6);
  w.resize(168, 90);
  w.setGrid(LOOK_SCENE);
  return w.scene;
}));
// Vorschaubild einer Landschaft im klassischen Spiel: die ganze Karte mit einem Fürstentum wie beim Start
export const cmapPreviewUrl = n => url('cprev' + n, () => {
  const w = new World(document.createElement('canvas'));
  w.theme = n;
  w.setShift(0, -C);
  w.resize(512, 384);
  w.setGrid(createGame({ mode: 'classic', cmap: n }).players[0].grid);
  return w.scene;
});

const anyIcon = name => (FL.FLUSS_ICONS.has(name) ? FL.icon(name) : LT.LEUTE_ICONS.has(name) ? LT.leuteIcon(name) : HP.HOF_ICONS.has(name) ? HP.icon(name) : WK.WERK_ICONS.has(name) ? WK.icon(name) : X.EXTRA_ICONS.has(name) ? X.icon(name) : S.icon(name));
export const iconUrl = name => url('i' + name, () => anyIcon(name));
// Kopf eines Einwohners mit dem Hut seines Berufs
export const faceUrl = (look, kind, o = {}) => url(`kopf${look}${kind}${!!o.ritter}${!!o.master}`, () => LT.portrait(look, kind, o));

export function clockUrl() {
  return url('clock', () => sprite(44, 44, g => {
    const [hi, mid, lo] = LOOK.ui.ring, [sky, low] = LOOK.ui.sky, G = PAL.grass, line = LOOK.css.line;
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
      const d = Math.hypot(x - 21.5, y - 21.5), l = (x + y) / 44;
      if (d > 20.5) continue;
      if (d > 16.6) px(g, d > 19.6 ? lo : l < 0.7 ? hi : l < 1.25 ? mid : lo, x, y);
      else if (d > 15.7) px(g, line, x, y);
      else {
        const hill = 25 + Math.sin(x / 5) * 1.4, far = 23 - Math.sin(x / 7 + 1) * 1.6;
        px(g, y > hill + 6 ? G[2] : y > hill ? G[1] : y > far ? mixHex(PAL.leaf[2], low, 0.45) : y < 14 ? sky : low, x, y);
      }
    }
    // zwölf Punkte auf dem Ring
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      px(g, LOOK.ui.gold[3], Math.round(21.5 + Math.cos(t) * 18.2), Math.round(21.5 + Math.sin(t) * 18.2), 1, 1);
    }
    // Sonne
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) px(g, x + y < -1 ? '#ffffff' : LOOK.ui.gold[0], 14 + x, 14 + y);
  }));
}
// Zeiger der Uhr als eigenes Bild (dreht sich beim Tageswechsel)
export function handUrl() {
  return url('hand', () => {
    const [c, g] = cv(44, 44), line = LOOK.css.line;
    for (let t = 0; t <= 1; t += 0.06) px(g, line, Math.round(21.5 - 9 * t), Math.round(21.5 - 9 * t), 1, 1);
    px(g, line, 20, 20, 3, 3); px(g, LOOK.ui.gold[1], 21, 21, 1, 1);
    return c;
  });
}

// Der Festplatz am Abend (s = Jahreszeit)
export const festUrl = s => url('festbild' + s, () => FU.festScene(s, (look, step, left) => FG.walker(look, step, left, null, 'walk')));

export function roundButtonUrl(ic) {
  return url('rb' + ic, () => sprite(20, 20, g => {
    const [hi, mid, lo] = LOOK.ui.ring, [d0, d1] = LOOK.ui.disc;
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const d = Math.hypot(x - 9.5, y - 9.5);
      if (d > 9.3) continue;
      px(g, d > 7.7 ? (x + y < 14 ? hi : x + y < 24 ? mid : lo) : y < 9 ? d0 : d1, x, y);
    }
    g.drawImage(anyIcon(ic), 4, 4);
  }));
}

// Kleines Bild eines Feldes (für Karten und Hinweise). style: 'a' auf Gras mit Büschen,
// 'c' im Medaillon mit Goldrand (Kartenbild, siehe pixel/cards.js)
// v: Bildversion des Objekts (1–3, siehe pixel/variants.js); ohne Angabe die gewählte
export function cardArtUrl(kind, w = 50, h = 30, style = 'a', v = S.artVersion(kind)) {
  return url(`art${kind}${w}x${h}${style}${v}`, () => {
    const seed = kind.length * 13 + kind.charCodeAt(0);
    let c, g;
    if (style === 'c') { c = K.medallionBack(w, h, seed); g = c.getContext('2d'); }
    else {
      [c, g] = cv(w, h);
      const M = meadowColors(PAL.grass).map(c => `rgb(${c})`), at = [...M.keys()].map(i => [i, 0, 0]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(g, M[meadow(x + 300 + seed * 9, y + seed * 5, at)[0]], x, y);
      for (let i = 0; i < 8; i++) {
        const hh = hash(i, kind.length * 7 + w);
        const x = hh % (w - 2), y = (hh >>> 6) % (h - 2) + 2;
        px(g, S.PAL.grass[2], x, y); px(g, S.PAL.grass[2], x + 1, y - 1); px(g, S.PAL.grass[2], x + 2, y);
      }
    }
    // Das Bild wird nach seinem tatsächlichen Umriss mittig gesetzt; ist es zu hoch, steht es unten auf.
    const art = artOf(kind, v), bb = bounds(art);
    const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
    const pad = style === 'c' ? 4 : 2;
    const dx = Math.round((w - bw) / 2) - bb.x0;
    const dy = bh <= h - pad ? Math.round((h - bh) / 2) - bb.y0 : h - 1 - (style === 'c' ? 2 : 0) - bb.y1;
    // Breite Bilder bekommen links und rechts etwas Grün (Büsche, Blumen, Steine)
    const room = Math.floor((w - bw) / 2) - (style === 'c' ? 3 : 0);
    if (room >= 9) {
      const deco = sprite(w, h, o => {
        for (const side of [0, 1]) {
          const hh = hash(seed, side * 7 + 3);
          const x = side ? w - 1 - Math.min(room - 2, 4 + (hh % 3)) - (style === 'c' ? 3 : 0) : Math.min(room - 2, 4 + (hh % 3)) + (style === 'c' ? 3 : 0);
          const y = h - 3 - (hh >>> 3) % 5 - (style === 'c' ? 3 : 0);
          const t = (hh >>> 7) % 4;
          if (t === 0) S.bush(o, x, y, S.PAL.leaf, 2);
          else if (t === 1 && room >= 12) S.treeRound(o, x, y, 3);
          else if (t === 2) S.rock(o, x, y, 1);
          else { px(o, '#ffd84a', x, y - 2, 1, 1); px(o, '#f2765e', x - 2, y - 1, 1, 1); px(o, '#ffffff', x + 2, y - 1, 1, 1); px(o, '#3c9234', x, y - 1, 1, 2); }
        }
      });
      g.drawImage(deco, 0, 0);
    }
    g.drawImage(art, dx, dy);
    if (style === 'c') K.medallionMask(c);
    return c;
  });
}

// Rahmen und Schmuck des Kartendesigns „Wappen“
export const cardFrameUrl = (color, w, h) => url(`frame${color}${w}x${h}`, () => K.royal(w, h, color));
export const plaqueUrl = (w, h = 11) => url(`plq${w}x${h}`, () => K.plaque(w, h));
export const pennantUrl = color => url('pen' + color, () => K.pennant(color));
export const feltUrl = (w, h) => url(`felt${w}x${h}`, () => K.felt(w, h));

// Umriss der sichtbaren Pixel eines Bildes (für das Zentrieren der Kartenbilder)
const bbCache = new WeakMap();
function bounds(cnv) {
  if (bbCache.has(cnv)) return bbCache.get(cnv);
  const { width: w, height: h } = cnv;
  const d = cnv.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const r = x0 > x1 ? { x0: 0, y0: 0, x1: w - 1, y1: h - 1 } : { x0, y0, x1, y1 };
  bbCache.set(cnv, r);
  return r;
}

// Wappen: Spieler 1 blau, Spieler 2 rot; ein Computer-Gegner hat sein eigenes (bot: 'easy' / 'medium' / 'hard')
export const crestUrl = (i, bot) => url('crest' + i + (bot || ''), () => (bot ? S.crest(...X.BOT_COLORS[bot]) : S.crest(PAL.roofs[i === 0 ? 'blue' : 'red'][1], PAL.roofs[i === 0 ? 'blue' : 'red'][2])));
// Porträts im Herold-Fenster: Herold, Räuber, Computer-Gegner ('bot-easy' usw.), Drache
export const portraitUrl = kind => url('por' + kind, () => (kind === 'raeuber' ? S.robber() : kind.startsWith('bot-') ? X.botPortrait(kind.slice(4)) : kind === 'drache' ? dragonPortrait() : S.herald()));
function dragonPortrait() {
  const [c, g] = cv(30, 30);
  px(g, '#f0c0a0', 0, 0, 30, 30);
  for (let y = 0; y < 30; y += 2) px(g, '#f6d0b4', 0, y, 30, 1);
  const h = X.dragonHead(2);
  g.save(); g.scale(1.6, 1.6); g.drawImage(h, 0, 4); g.restore();
  return c;
}
export const buildIconUrl = k => url('b' + k, () => (k === 'castle' || k === 'clear' ? X.buildIcon(k) : S.buildIcon(k)));
export const dragonHeadUrl = s => url('dh' + s, () => X.dragonHead(s));
export const pigeonUrl = f => url('pig' + f, () => X.pigeonBig(f));
export const cardBackUrl = () => url('back', () => S.cardBack());
export const sunUrl = () => url('sun', () => S.bigSun());
export const moonUrl = () => url('moon', () => S.bigMoon());

// Startbild und Menüs
export function logoArt() {
  const l = () => cached('logo', () => T.titleLogo());
  return { ...l(), url: url('logoart', () => l().art), maskUrl: url('logomask', () => l().mask) };
}
export const titleCrownUrl = () => url('tcrown', () => T.titleCrown());
export const ribbonUrl = (w, h = 14) => url(`rib${w}x${h}`, () => T.ribbon(w, h));
export const plankUrl = (w, h, kind = 'wood', seed = 1) => url(`pl${w}x${h}${kind}${seed}`, () => T.plank(w, h, kind, seed));
export const cornerUrl = rot => url('corner' + rot, () => T.cornerPiece(rot));
export const woodUrl = () => url('woodtile', () => T.woodTile());
export const sparkUrl = () => url('spark', () => T.sparkStar());
export { RIBBON_TAIL } from '../pixel/title.js';

// Breite eines Textes in der Pixel-Schrift (für Stoffbänder, die genau passen sollen)
let measureCtx = null;
export function textWidth(text, size = 9, weight = 600, font = LOOK.font) {
  measureCtx ||= cv(1, 1)[1];
  measureCtx.font = `${weight} ${size}px "${font}"`;
  return Math.ceil(measureCtx.measureText(text).width);
}

// Dasselbe für die Titelbänder (Zierschrift des Looks)
export const titleWidth = (text, size = 9) => textWidth(text, size, 600, LOOK.tfont || LOOK.font);

// Wolkendecke für den Wechsel zwischen den Fürstentümern (eine Hälfte; side = 1 links, -1 rechts; design 1–3)
export const cloudWall = (w, h, side, design = 1) => cloudWallArt(w, h, side, design).toDataURL();
export const cloudPreviewUrl = n => url('cwall' + n, () => cloudWallPreview(n));
