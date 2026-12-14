// Der Fürstenhof: eigener Spielmodus (Aufbau-Klickspiel mit Laden und Automatik, siehe INCREMENTAL.md).
// Nur Regeln, ohne Grafik und ohne DOM. Der Spielstand h ist ein einfaches Objekt (wird so gespeichert).
//
// Felder im Raster (wie im übrigen Spiel, 12 × 12):
//   { type: 'land', res, w }           Landschaft mit w Arbeitern (0 bis MAX_WORKERS)
//   { type: 'settlement' }             Siedlung (bringt Einwohner)
//   { type: 'road' }                   Straße
//   { type: 'building', id, lvl }      Gebäude aus dem Kartenspiel (id wie in cards.js), Ausbaustufe 1 bis 10
import {
  RES, SHOP, shopItem, PRICE, WORK_RATE, MAX_WORKERS, EAT_RATE, HUNGRY, BASE_CAP,
  OFFLINE_MAX, OFFLINE_SPEED, LEVEL_MAX, LEVEL_GROW, GOALS,
} from '../data/hof.js';

export const GRID = 12;
export const HOF_VERSION = 1;
export const key = (x, y) => `${x},${y}`;
export const unkey = k => k.split(',').map(Number);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
const isTown = c => !!c && (c.type === 'settlement' || c.type === 'city');

// ---------- Neues Spiel ----------
export function createHof(now = Date.now()) {
  const grid = {};
  grid[key(5, 6)] = { type: 'settlement' };
  grid[key(6, 6)] = { type: 'road' };
  grid[key(4, 5)] = { type: 'land', res: 'holz', w: 0 };
  grid[key(6, 5)] = { type: 'land', res: 'getreide', w: 0 };
  return {
    v: HOF_VERSION,
    t: now,              // Uhrzeit der letzten Rechnung (für die Zeit, in der die App zu war)
    time: 0,             // gespielte Sekunden (Spielzeit)
    res: Object.fromEntries(RES.map(r => [r, r === 'getreide' ? 30 : 0])),
    taler: 0,
    earned: 0,           // insgesamt verdiente Taler (schaltet den Laden frei)
    made: Object.fromEntries(RES.map(r => [r, 0])), // insgesamt geerntet
    sold: 0,
    taps: 0,
    bought: {},          // wie oft jede Sache aus dem Laden gekauft wurde
    grid,
    fed: true,           // haben alle Einwohner genug zu essen?
    goal: 0,             // Nummer des aktuellen Ziels (GOALS)
  };
}

// Alten oder kaputten Spielstand erkennen
export function validHof(h) {
  return !!h && h.v === HOF_VERSION && h.grid && typeof h.grid === 'object' && h.res && typeof h.taler === 'number';
}

// ---------- Werte ----------
export const cells = h => Object.entries(h.grid).map(([k, c]) => [...unkey(k), c]);
export const population = h => cells(h).reduce((n, [, , c]) => n + (c.type === 'settlement' ? 3 : c.type === 'city' ? 8 : 0), 0);
export const workers = h => cells(h).reduce((n, [, , c]) => n + (c.w || 0), 0);
export const freePeople = h => population(h) - workers(h);
export function cap(h) {
  let n = BASE_CAP;
  for (const [, , c] of cells(h)) if (c.type === 'building' && c.id === 'lager') n += 100 * c.lvl;
  return n;
}
// Verdoppler daneben (auch schräg): Stufe 1 ×2, jede weitere Stufe +50 %
export function landMult(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 0;
  let m = 1;
  for (const [a, b] of N8) {
    const n = h.grid[key(x + a, y + b)];
    if (n && n.type === 'building' && shopItem(n.id)?.boost === c.res) m += 1 + 0.5 * (n.lvl - 1);
  }
  return m;
}
// Ertrag einer Landschaft pro Sekunde (mit Arbeitern, Verdopplern und Hunger)
export const landRate = (h, x, y) => {
  const c = h.grid[key(x, y)];
  return c && c.type === 'land' ? (c.w || 0) * WORK_RATE * landMult(h, x, y) * (h.fed ? 1 : HUNGRY) : 0;
};
// Ertrag pro Sekunde je Rohstoff (ohne Essen)
export function rates(h) {
  const r = Object.fromEntries(RES.map(k => [k, 0]));
  for (const [x, y, c] of cells(h)) if (c.type === 'land') r[c.res] += landRate(h, x, y);
  return r;
}
export const eatRate = h => population(h) * EAT_RATE;

// ---------- Zeit vergeht ----------
// dt Sekunden Spielzeit: Landschaften ernten, Einwohner essen. Gibt zurück, was geerntet wurde.
export function tick(h, dt) {
  const got = Object.fromEntries(RES.map(k => [k, 0]));
  if (!(dt > 0)) return got;
  const C = cap(h), r = rates(h);
  for (const k of RES) {
    const room = Math.max(0, C - h.res[k]);
    const n = Math.min(room, r[k] * dt);
    h.res[k] += n; h.made[k] += n; got[k] = n;
  }
  const need = eatRate(h) * dt;
  if (h.res.getreide >= need) { h.res.getreide -= need; h.fed = true; }
  else { h.res.getreide = 0; h.fed = need <= 0; }
  h.time += dt;
  return got;
}

// Die App war zu: die verpasste Zeit nachholen (halb so schnell, höchstens 8 Stunden).
// Gibt eine Zusammenfassung zurück (oder null, wenn zu wenig Zeit vergangen ist).
export function catchUp(h, now = Date.now(), min = 30) {
  const away = Math.max(0, (now - (h.t ?? now)) / 1000);
  h.t = now;
  if (away < min) { tick(h, away); return null; }
  const real = Math.min(away, OFFLINE_MAX);
  let left = real * OFFLINE_SPEED;
  const got = Object.fromEntries(RES.map(k => [k, 0]));
  let hungry = false;
  while (left > 0) {
    const step = Math.min(10, left);
    const g = tick(h, step);
    for (const k of RES) got[k] += g[k];
    if (!h.fed) hungry = true;
    left -= step;
  }
  return { away, counted: real, got, hungry, full: RES.filter(k => h.res[k] >= cap(h) - 0.01 && got[k] > 0) };
}

// ---------- Antippen ----------
// Antippen einer Landschaft erntet 1 (mit Verdopplern mehr). Gibt die Menge zurück (0, wenn das Lager voll ist).
export function tapLand(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 0;
  const n = Math.min(landMult(h, x, y), Math.max(0, cap(h) - h.res[c.res]));
  h.res[c.res] += n; h.made[c.res] += n;
  h.taps++;
  return n;
}

// ---------- Markt ----------
export const sellPrice = res => PRICE[res] || 0;
// n Stück eines Rohstoffs verkaufen (höchstens, was da ist). Gibt die Taler zurück.
export function sell(h, res, n) {
  n = Math.floor(Math.min(n, h.res[res]));
  if (n <= 0 || !sellPrice(res)) return 0;
  const t = n * sellPrice(res);
  h.res[res] -= n; h.taler += t; h.earned += t; h.sold += n;
  return t;
}

// ---------- Laden ----------
export const unlocked = (h, item) => h.earned >= (item.need || 0);
// Preis für das nächste Stück (jedes weitere kostet grow-mal so viel, auf ganze Zahlen gerundet)
export function price(h, item) {
  const f = item.grow ** (h.bought[item.id] || 0);
  return Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, Math.ceil(v * f)]));
}
export const have = (h, k) => (k === 'taler' ? h.taler : h.res[k] || 0);
export const canPay = (h, cost) => Object.entries(cost).every(([k, v]) => have(h, k) >= v);
function pay(h, cost) {
  for (const [k, v] of Object.entries(cost)) { if (k === 'taler') h.taler -= v; else h.res[k] -= v; }
}

// Wo darf etwas hin?
export function targets(h, item) {
  const out = [];
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (canPlace(h, item, x, y)) out.push([x, y]);
  return out;
}
export function canPlace(h, item, x, y) {
  if (!inside(x, y) || h.grid[key(x, y)]) return false;
  const near = list => list.map(([a, b]) => h.grid[key(x + a, y + b)]);
  if (item.kind === 'road') return near(N4).some(c => c && (c.type === 'road' || isTown(c)));
  if (item.kind === 'settlement') return near(N4).some(c => c && c.type === 'road') && !near(N8).some(isTown);
  // Landschaften und Gebäude stehen neben einer Siedlung (auch schräg)
  return near(N8).some(isTown);
}

// Etwas kaufen und hinstellen. Gibt einen Fehlertext zurück, oder null, wenn es geklappt hat.
export function buy(h, id, x, y) {
  const item = shopItem(id);
  if (!item) return 'Gibt es nicht.';
  if (!unlocked(h, item)) return 'Noch nicht freigeschaltet.';
  const cost = price(h, item);
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  if (!canPlace(h, item, x, y)) return 'Dort geht das nicht.';
  pay(h, cost);
  h.bought[id] = (h.bought[id] || 0) + 1;
  h.grid[key(x, y)] = item.kind === 'land' ? { type: 'land', res: item.res, w: 0 }
    : item.kind === 'building' ? { type: 'building', id: item.card, lvl: 1 }
    : { type: item.kind };
  return null;
}

// ---------- Ausbauen ----------
// Preis für die nächste Stufe eines Gebäudes (Startpreis × 1,6 je Stufe), null bei höchster Stufe
export function upgradeCost(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'building' || c.lvl >= LEVEL_MAX) return null;
  const item = shopItem(c.id);
  const f = LEVEL_GROW ** c.lvl;
  return Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, Math.ceil(v * f)]));
}
export function upgrade(h, x, y) {
  const cost = upgradeCost(h, x, y);
  if (!cost) return 'Höchste Stufe erreicht.';
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  pay(h, cost);
  h.grid[key(x, y)].lvl++;
  return null;
}

// ---------- Arbeiter ----------
// d = +1 (Einwohner auf die Landschaft) oder -1 (zurück ins Dorf). Gibt einen Fehlertext oder null zurück.
export function setWorker(h, x, y, d) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 'Das ist keine Landschaft.';
  if (d > 0) {
    if ((c.w || 0) >= MAX_WORKERS) return `Mehr als ${MAX_WORKERS} Arbeiter passen nicht auf eine Landschaft.`;
    if (freePeople(h) <= 0) return 'Alle Einwohner arbeiten schon. Neue Siedlungen bringen mehr.';
    c.w = (c.w || 0) + 1;
  } else {
    if (!c.w) return null;
    c.w--;
  }
  return null;
}

// ---------- Ziele ----------
export const currentGoal = h => GOALS[h.goal] || null;
// Ist das aktuelle Ziel geschafft, gibt es die Belohnung und das nächste kommt. Gibt das geschaffte Ziel zurück.
export function checkGoal(h) {
  const g = currentGoal(h);
  if (!g || !g.test(h)) return null;
  h.taler += g.reward; h.earned += g.reward;
  h.goal++;
  return g;
}

export { SHOP };
