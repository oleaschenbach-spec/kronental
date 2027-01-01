// Fürstenhof: das Land. Das Raster hat 20 × 20 Felder, offen ist am Anfang nur die Lichtung (14 × 14).
// Drumherum liegen fünf Waldstücke. Sie werden eins nach dem anderen gerodet und bringen neue Felder und je einen Fund.
// (Zahlen und Texte stehen in data/hof.js: AREAS, CLEAR, FINDS.)
//
// h.rode = { done: [gerodete Stücke], given: { Ware: Menge } schon beiseite gelegt fürs nächste Stück, now: { id, p, need, n } oder null, finds: { Stück: Fund }, news: { id, find } oder null }
//   p = geschaffte Arbeitsminuten von need, n = so viele Leute roden
// Wer rodet, hat f.rode = { id, job, at, to, back } (das ist seine alte Aufgabe) und f.job = null
// Ein Fund steht als Feld im Raster: { type: 'find', id, fix } (fix = der Wachturm ist repariert)
import { GRID, OPEN, AREAS, CLEAR, CLEAR_RANK, CLEAR_WOOD, FINDS, FIND_WISSEN, TOWER_COST, WORK_FROM, WORK_TO, RANKS, MINE_PLUS } from '../data/hof.js';
import { rand, pickOne, canPay, pay, count, store, setJob, jobBlock, levelNow, resting, learn, key, unkey } from './hof.js';

export const areaAt = (x, y) => (x < OPEN && y < OPEN ? null : AREAS.find(a => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) || null);
// Nummer des Waldstücks je Feld (0 = Lichtung), damit es im Spiel schnell geht
const AREA = Uint8Array.from({ length: GRID * GRID }, (_, i) => AREAS.indexOf(areaAt(i % GRID, Math.floor(i / GRID))) + 1);
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
// Darf man hier bauen, graben und laufen?
export const isOpen = (h, x, y) => { if (!inside(x, y)) return false; const a = AREA[x + y * GRID]; return !a || !!h.rode?.done.includes(AREAS[a - 1].id); };
export const openFields = h => OPEN * OPEN + (h.rode?.done || []).reduce((n, id) => n + areaSize(AREAS.find(a => a.id === id)), 0);
export const areaSize = a => (a.x1 - a.x0 + 1) * (a.y1 - a.y0 + 1);
// Alle Felder eines Stücks in der Reihenfolge, in der sie gerodet werden: vom Tal aus nach außen, mit etwas Unordnung
const orders = {};
export function clearOrder(id) {
  return (orders[id] ||= (() => {
    const a = AREAS.find(a => a.id === id), out = [];
    for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) {
      const deep = Math.max(a.x0 >= OPEN ? x - a.x0 : 0, a.y0 >= OPEN ? y - a.y0 : 0);
      out.push([deep * 10 + (x * 7 + y * 13) % 9, x, y]);
    }
    return out.sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(([, x, y]) => [x, y]);
  })());
}

// ---------- Roden ----------
export const clearNow = h => h.rode.now;
export const rodeFolk = h => h.folk.filter(f => f.rode);
// Preis und Dauer für das nächste Stück (es kommt nur darauf an, wie viele schon gerodet sind)
export const clearPrice = h => CLEAR[h.rode.done.length] || null;
// Was davon noch fehlt: Die Waren kann man vorher schon Stück für Stück beiseite legen (Werkzeug würde sonst jede Nacht verteilt)
export const clearLeft = h => { const c = clearPrice(h); return c ? Object.fromEntries(Object.entries(c.cost).map(([g, n]) => [g, n - (h.rode.given[g] || 0)]).filter(e => e[1] > 0)) : {}; };
export function clearGive(h) {
  const got = {};
  for (const [g, n] of Object.entries(clearLeft(h))) {
    const k = g === 'taler' ? 0 : Math.min(n, Math.floor(h.res[g]));
    if (k <= 0) continue;
    h.res[g] -= k; h.rode.given[g] = (h.rode.given[g] || 0) + k; got[g] = k; count(h, 'used', g, k);
  }
  return Object.keys(got).length ? got : null;
}
// Hat man damit angefangen, lässt auch der Marktkarren den Rest liegen
export const clearNeeds = h => (Object.keys(h.rode.given).length ? clearLeft(h) : {});
// Gehört das Stück schon ans Tal? (Die Ecke erst, wenn daneben gerodet ist)
const reachable = (h, a) => !a.after || a.after.some(id => h.rode.done.includes(id));
// Warum geht es nicht? Gibt einen Grund oder null zurück
export function clearBlock(h, id) {
  const a = AREAS.find(a => a.id === id), c = clearPrice(h);
  if (!a) return 'Gibt es nicht.';
  if (h.rode.done.includes(id)) return 'Hier ist schon alles gerodet.';
  if (h.rank < CLEAR_RANK) return `Roden darfst du ab dem Rang ${RANKS[CLEAR_RANK].name}.`;
  if (h.rode.now) return h.rode.now.id === id ? 'Hier wird gerade gerodet.' : 'Deine Leute roden noch ein anderes Waldstück.';
  if (!reachable(h, a)) return `Hierher kommt noch niemand. Rode erst daneben: ${a.after.map(i => AREAS.find(o => o.id === i).name).join(' oder ')}.`;
  if (h.folk.length < c.folk + 2) return `Dafür brauchst du mindestens ${c.folk + 2} Einwohner.`;
  if (!canPay(h, clearLeft(h))) return 'Dafür reicht es noch nicht.';
  return null;
}
// Wer geht mit? Erst die Freien, dann Leute von ruhenden Feldern, dann die mit der kleinsten Stufe (vom Acker zuletzt)
export function clearCrew(h) {
  const n = clearPrice(h)?.folk || 0;
  const rank = f => (!f.job ? 0 : f.job !== 'carry' && h.grid[f.at]?.type === 'land' && resting(h, ...unkey(f.at)) ? 100 : 200 + levelNow(h, f) * 10 + (h.grid[f.at]?.res === 'getreide' ? 300 : 0));
  return h.folk.filter(f => !f.rode).map(f => [rank(f), f]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).slice(0, n).map(e => e[1]);
}
export function startClear(h, id) {
  const err = clearBlock(h, id);
  if (err) return err;
  const c = clearPrice(h), crew = clearCrew(h);
  pay(h, clearLeft(h));
  h.rode.given = {};
  for (const f of crew) {
    const old = { id, job: f.job, at: f.at, to: f.to, back: f.back || null };
    setJob(h, f, null);
    f.rode = old;
  }
  h.rode.now = { id, p: 0, need: c.days * (WORK_TO - WORK_FROM), n: crew.length };
  return null;
}
// So weit ist es (0 bis 1), und so viele Tage dauert es noch
export const clearPart = h => (h.rode.now ? Math.min(1, h.rode.now.p / h.rode.now.need) : 0);
export const clearDays = h => (h.rode.now ? Math.max(0, (h.rode.now.need - h.rode.now.p) / (WORK_TO - WORK_FROM)) : 0);
// min Arbeitsminuten vergehen
export function clearTick(h, min) {
  const now = h.rode.now;
  if (!now || !(min > 0)) return;
  now.p += min;
  // Nebenbei lernen sie das Holzfällen
  for (const f of rodeFolk(h)) learn(h, f, 'holz', min);
  if (now.p >= now.need) clearDone(h);
}
function clearDone(h) {
  const { id } = h.rode.now, a = AREAS.find(a => a.id === id);
  h.rode.now = null;
  h.rode.done.push(id);
  // Was haben sie gefunden? Jeder Fund kommt einmal vor
  const find = pickOne(h, Object.keys(FINDS).filter(f => !Object.values(h.rode.finds).includes(f)));
  h.rode.finds[id] = find;
  const at = key(a.x0 + 1 + Math.floor(rand(h) * (a.x1 - a.x0 - 1)), a.y0 + 1 + Math.floor(rand(h) * (a.y1 - a.y0 - 1)));
  h.grid[at] = { type: 'find', id: find };
  if (find === 'kloster') h.wissen = (h.wissen || 0) + FIND_WISSEN;
  // Das gefällte Holz kommt in den Vorrat
  const wood = store(h, 'holz', areaSize(a) * CLEAR_WOOD);
  h.made.holz += wood; count(h, 'made', 'holz', wood);
  h.rode.news = { id, find, at, wood };
  h.rev++;
  for (const f of rodeFolk(h)) goBack(h, f);
}
// Zurück an die alte Arbeit (wenn es die noch gibt und dort Platz ist)
function goBack(h, f) {
  const o = f.rode;
  f.rode = null;
  if (o.job && !jobBlock(h, f, o.job, o.at, o.to)) setJob(h, f, o.job, o.at, o.to);
  else if (o.back) f.back = o.back;
}

// ---------- Funde ----------
export const findOf = (h, id) => Object.entries(h.grid).find(([, c]) => c.type === 'find' && c.id === id) || null;
export const hasFind = (h, id) => h.rode.done.length > 0 && !!findOf(h, id);
// Steht neben diesem Feld (auch schräg) ein Fund, der in jeden Korb etwas dazulegt?
export function findPlus(h, x, y) {
  if (!h.rode?.done.length) return 0;
  const res = h.grid[key(x, y)]?.res;
  if (res !== 'erz' && res !== 'holz') return 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = h.grid[key(x + a, y + b)]; if (o?.type === 'find' && FINDS[o.id].res === res) return MINE_PLUS; }
  return 0;
}
// Den alten Wachturm reparieren
export function fixTower(h, k) {
  const c = h.grid[k];
  if (c?.type !== 'find' || c.id !== 'turm') return 'Hier gibt es nichts zu reparieren.';
  if (c.fix) return 'Der Wachturm steht schon wieder.';
  if (!canPay(h, TOWER_COST)) return 'Dafür reicht es noch nicht.';
  pay(h, TOWER_COST);
  c.fix = true;
  return null;
}
export const towerOk = h => !!findOf(h, 'turm')?.[1].fix;
