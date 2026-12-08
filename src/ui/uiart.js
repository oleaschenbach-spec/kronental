// Pixel-Grafiken für die Oberfläche (Uhr, runde Knöpfe, Kartenbilder, Wolkenwand).
import { cv, px, hash, vnoise, bayer, sprite } from '../pixel/core.js';
import * as S from '../pixel/sprites.js';
import * as T from '../pixel/title.js';
import { cellArt } from '../render/world.js';
import { landSprite } from '../pixel/lands.js';

// Landschaften sehen überall aus wie im Spiel (Entwurf 1)
const LAND_RES = { wald: 'holz', huegel: 'lehm', weide: 'wolle', acker: 'getreide', gebirge: 'erz', gold: 'gold' };
const artOf = kind => (LAND_RES[kind] ? landSprite(1, LAND_RES[kind]) : cellArt(kind));

const cache = {};
const url = (k, make) => (cache[k] ||= make().toDataURL());

export const iconUrl = name => url('i' + name, () => S.icon(name));

export function clockUrl() {
  return url('clock', () => sprite(44, 44, g => {
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
      const d = Math.hypot(x - 21.5, y - 21.5);
      if (d > 20.5) continue;
      if (d > 16.5) {
        const l = (x + y) / 44;
        px(g, d > 19.5 ? '#a8700e' : l < 0.75 ? '#ffe27a' : l < 1.2 ? '#f0b42c' : '#c8861a', x, y);
        continue;
      }
      if (y < 24) px(g, (y + bayer(x, y) * 6) < 12 ? '#6cbcf6' : '#9ad6ff', x, y);
      else px(g, y < 27 && (x * 7 + y * 3) % 11 < 6 ? '#78d04e' : '#5bb838', x, y);
    }
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      px(g, '#7a4e0a', Math.round(21.5 + Math.cos(t) * 18.5), Math.round(21.5 + Math.sin(t) * 18.5), 1, 1);
    }
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) px(g, x + y < -1 ? '#fff6b0' : '#ffd84a', 14 + x, 14 + y);
  }));
}
// Zeiger der Uhr als eigenes Bild (dreht sich beim Tageswechsel)
export function handUrl() {
  return url('hand', () => {
    const [c, g] = cv(44, 44);
    for (let t = 0; t <= 1; t += 0.06) px(g, '#5a3a22', Math.round(21.5 - 9 * t), Math.round(21.5 - 9 * t), 1, 1);
    px(g, '#5a3a22', 20, 20, 3, 3); px(g, '#ffe27a', 21, 21, 1, 1);
    return c;
  });
}

export function roundButtonUrl(ic) {
  return url('rb' + ic, () => sprite(20, 20, g => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const d = Math.hypot(x - 9.5, y - 9.5);
      if (d > 9.3) continue;
      px(g, d > 7.6 ? ((x + y) < 18 ? '#ffe27a' : '#c8861a') : '#3a5a8a', x, y);
    }
    g.drawImage(S.icon(ic), 4, 4);
  }));
}

// Kleines Bild eines Feldes auf Gras (für Handkarten und Hinweise)
export function cardArtUrl(kind, w = 50, h = 30) {
  return url(`art${kind}${w}x${h}`, () => {
    const [c, g] = cv(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(g, vnoise(x + 300, y, 9) + bayer(x, y) * 0.25 > 0.6 ? S.PAL.grass[0] : S.PAL.grass[1], x, y);
    for (let i = 0; i < 14; i++) {
      const hh = hash(i, kind.length * 7 + w);
      const x = hh % (w - 2), y = (hh >>> 6) % (h - 2) + 2;
      px(g, S.PAL.grass[2], x, y); px(g, S.PAL.grass[2], x + 1, y - 1); px(g, S.PAL.grass[2], x + 2, y);
    }
    g.drawImage(artOf(kind), Math.round((w - S.CELL_W) / 2), h - (S.CELL_OY + S.CELL + 1) + Math.max(0, Math.round((h - 30) / 2)));
    return c;
  });
}

export const crestUrl = i => url('crest' + i, () => (i === 0 ? S.crest('#3e64d0', '#2a46a0') : S.crest('#d8463a', '#a83028')));
export const portraitUrl = kind => url('por' + kind, () => (kind === 'raeuber' ? S.robber() : S.herald()));
export const buildIconUrl = k => url('b' + k, () => S.buildIcon(k));
export const cardBackUrl = () => url('back', () => S.cardBack());
export const sunUrl = () => url('sun', () => S.bigSun());
export const moonUrl = () => url('moon', () => S.bigMoon());

// Startbild und Menüs
let logo = null;
export function logoArt() {
  if (!logo) {
    const l = T.titleLogo();
    logo = { ...l, url: l.art.toDataURL(), maskUrl: l.mask.toDataURL() };
  }
  return logo;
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
export function textWidth(text, size = 9, weight = 600) {
  measureCtx ||= cv(1, 1)[1];
  measureCtx.font = `${weight} ${size}px "Pixelify Sans"`;
  return Math.ceil(measureCtx.measureText(text).width);
}

// Wolkenwand für den Wechsel zwischen den Fürstentümern (eine Hälfte; side = 1 links, -1 rechts)
export function cloudWall(w, h, side) {
  const [c, g] = cv(w, h);
  const edge = side > 0 ? w - 26 : 26;
  g.fillStyle = '#ffffff';
  if (side > 0) g.fillRect(0, 0, edge, h); else g.fillRect(edge, 0, w - edge, h);
  for (let y = -10, i = 0; y < h + 20; y += 22, i++) {
    S.cloud(g, edge + side * (4 + (i % 3) * 5), y, 16 + (i % 2) * 5, 40 + i * 7 + (side > 0 ? 0 : 100));
  }
  // weiche Schatten in der Fläche
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const inner = side > 0 ? x < edge - 2 : x > edge + 2;
    if (inner && vnoise(x, y, 30) > 0.68 && (x + y) % 4 === 0) px(g, '#e8f0fa', x, y, 2, 2);
  }
  return c.toDataURL();
}
