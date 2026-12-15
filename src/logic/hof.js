// Der Fürstenhof: eigener Spielmodus (Aufbau in Tagen mit echter Uhrzeit, siehe INCREMENTAL.md).
// Nur Regeln, ohne Grafik und ohne DOM. Der Spielstand h ist ein einfaches Objekt (wird so gespeichert).
//
// Die Zeit läuft nur, solange gespielt wird (kein Ertrag, während die App zu ist).
// Ein Tag geht von 6 Uhr bis 2 Uhr nachts. h.clock zählt die Minuten ab 6 Uhr.
// Von 8 bis 18 Uhr arbeiten die Einwohner und füllen Körbe. In der Nacht (endDay) wird gegessen,
// der Marktkarren verkauft, und neue Einwohner ziehen zu.
//
// Felder im Raster (wie im übrigen Spiel, 12 × 12):
//   { type: 'land', res, w, p }        Landschaft mit w Arbeitern (0 bis MAX_WORKERS), p = Fortschritt des Korbs (0 bis 1)
//   { type: 'settlement' }             Siedlung (5 Wohnplätze)
//   { type: 'road' }                   Straße
//   { type: 'building', id, lvl }      Gebäude aus dem Kartenspiel (id wie in cards.js), Ausbaustufe 1 bis 5
import {
  RES, SHOP, shopItem, PRICE, BASKET_MIN, BASKET, MAX_WORKERS, DEEDS, HELP_BASKETS, HUNGRY, BASE_CAP, STORE, HOMES,
  LEVEL_MAX, GOALS, DAY_MIN, WORK_FROM, WORK_TO, FIRST_CLOCK, DAY_START,
  SEASON_DAYS, SEASON_MULT, SEASON_EAT,
} from '../data/hof.js';

export const GRID = 12;
export const HOF_VERSION = 2;
export const key = (x, y) => `${x},${y}`;
export const unkey = k => k.split(',').map(Number);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
const isTown = c => !!c && (c.type === 'settlement' || c.type === 'city');
const zero = () => Object.fromEntries(RES.map(r => [r, 0]));

// ---------- Neues Spiel ----------
export function createHof() {
  const grid = {};
  grid[key(5, 6)] = { type: 'settlement' };
  grid[key(6, 6)] = { type: 'road' };
  grid[key(4, 5)] = { type: 'land', res: 'holz', w: 0, p: 0 };
  grid[key(6, 5)] = { type: 'land', res: 'getreide', w: 1, p: 0 };
  return {
    v: HOF_VERSION,
    day: 1,              // Tag 1 ist der erste Frühlingstag
    clock: FIRST_CLOCK,  // Minuten ab 6 Uhr
    pace: 'normal',      // Tageslänge (siehe PACES)
    time: 0,             // gespielte Sekunden (echte Zeit)
    people: 3,           // Einwohner
    hungry: false,       // letzte Nacht gab es nicht genug Essen: heute halbe Arbeit
    deeds: DEEDS,        // so oft kann der Fürst heute noch mithelfen
    res: { ...zero(), getreide: 10 },
    cart: zero(),        // auf dem Marktkarren (wird über Nacht verkauft)
    taler: 20,
    earned: 0,           // insgesamt verdiente Taler (schaltet den Laden frei)
    made: zero(),        // insgesamt geerntet
    today: { got: zero(), baskets: 0 },
    sold: 0, loaded: 0, helped: 0,
    winterHunger: false, fedWinters: 0,
    bought: {},          // wie oft jede Sache aus dem Laden gekauft wurde
    grid,
    goal: 0,             // Nummer des aktuellen Ziels (GOALS)
  };
}

// Gespeicherten Spielstand prüfen und alte Fassungen umwandeln. Gibt den Spielstand oder null zurück.
export function loadable(h) {
  if (!h || !h.grid || typeof h.grid !== 'object' || !h.res || typeof h.taler !== 'number') return null;
  if (h.v === HOF_VERSION) return h;
  if (h.v !== 1) return null;
  // Fassung 1 (Echtzeit): Gebautes bleibt stehen, Zahlen werden kleiner, die Zeit beginnt am ersten Frühlingsmorgen
  const n = createHof();
  n.grid = {};
  for (const [k, c] of Object.entries(h.grid)) {
    if (c.type === 'land') n.grid[k] = { type: 'land', res: c.res, w: Math.min(MAX_WORKERS, c.w || 0), p: 0 };
    else if (c.type === 'building') n.grid[k] = { type: 'building', id: c.id, lvl: Math.min(LEVEL_MAX, c.lvl || 1) };
    else n.grid[k] = { type: c.type };
  }
  n.bought = { ...h.bought };
  n.people = homes(n);
  n.taler = Math.min(500, Math.floor(h.taler / 10));
  n.earned = Math.floor((h.earned || 0) / 10);
  for (const r of RES) n.res[r] = Math.min(cap(n), Math.floor((h.res[r] || 0) / 5));
  n.res.getreide = Math.max(n.res.getreide, Math.min(cap(n), n.people * 3));
  // Mehr Arbeiter als Einwohner? Dann zurück ins Dorf
  for (const c of Object.values(n.grid)) while (c.type === 'land' && c.w > 0 && freePeople(n) < 0) c.w--;
  n.goal = 4;  // die ersten Ziele erklären nur die neue Bedienung
  n.migrated = true;
  return n;
}
export const validHof = h => !!loadable(h);

// ---------- Kalender ----------
export const seasonOf = day => Math.floor((day - 1) / SEASON_DAYS) % 4;
export const dayInSeason = day => ((day - 1) % SEASON_DAYS) + 1;
export const yearOf = day => Math.floor((day - 1) / (4 * SEASON_DAYS)) + 1;
// Uhrzeit als Stunde (6 bis 26) und als Text „14:20“
export const hourOf = h => DAY_START + h.clock / 60;
export function clockText(h) {
  const m = Math.floor(h.clock / 10) * 10 + DAY_START * 60;
  return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
}
export const working = h => h.clock >= WORK_FROM && h.clock < WORK_TO;
export const canSleep = h => h.clock >= WORK_TO;
export const dayOver = h => h.clock >= DAY_MIN;

// ---------- Werte ----------
export const cells = h => Object.entries(h.grid).map(([k, c]) => [...unkey(k), c]);
export const homes = h => cells(h).reduce((n, [, , c]) => n + (HOMES[c.type] || 0), 0);
export const towns = h => cells(h).filter(([, , c]) => isTown(c)).length;
export const population = h => h.people;
export const workers = h => cells(h).reduce((n, [, , c]) => n + (c.type === 'land' ? c.w || 0 : 0), 0);
export const freePeople = h => h.people - workers(h);
export function cap(h) {
  let n = BASE_CAP;
  for (const [, , c] of cells(h)) if (c.type === 'building' && c.id === 'lager') n += STORE * c.lvl;
  return n;
}
export const seasonMult = (h, res) => SEASON_MULT[seasonOf(h.day)][res] ?? 1;
export const resting = (h, x, y) => { const c = h.grid[key(x, y)]; return !!c && c.type === 'land' && seasonMult(h, c.res) === 0; };
// Gebäude daneben (auch schräg), das in jeden Korb etwas dazulegt: Stufe 1 +1, Stufe 2 +2 ...
// Stehen mehrere passende Gebäude daneben, zählt nur das beste (damit die Zahlen klein bleiben).
export function boostOf(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 0;
  let n = 0;
  for (const [a, b] of N8) {
    const o = h.grid[key(x + a, y + b)];
    if (o && o.type === 'building' && shopItem(o.id)?.boost === c.res) n = Math.max(n, o.lvl);
  }
  return n;
}
// So viel ist in einem Korb dieser Landschaft (mit Gebäuden daneben und Jahreszeit)
export function basket(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 0;
  return (BASKET + boostOf(h, x, y)) * seasonMult(h, c.res);
}
// Körbe pro Arbeitstag (10 Stunden) auf einer Landschaft
export const basketsPerDay = (h, x, y) => {
  const c = h.grid[key(x, y)];
  return c && c.type === 'land' ? (c.w || 0) * (WORK_TO - WORK_FROM) / BASKET_MIN * (h.hungry ? HUNGRY : 1) : 0;
};
// Ertrag eines ganzen Arbeitstags je Rohstoff (ohne Mithelfen)
export function perDay(h) {
  const r = zero();
  for (const [x, y, c] of cells(h)) if (c.type === 'land') r[c.res] += basketsPerDay(h, x, y) * basket(h, x, y);
  return r;
}
export const eatNeed = h => h.people * SEASON_EAT[seasonOf(h.day)];

// ---------- Zeit vergeht ----------
function store(h, res, n) {
  const k = Math.max(0, Math.min(n, cap(h) - h.res[res]));
  h.res[res] += k; h.made[res] += k; h.today.got[res] += k;
  return k;
}
// min Minuten Spielzeit vergehen (höchstens bis 2 Uhr). Gibt die fertigen Körbe zurück: [{ x, y, res, n, full }]
export function tick(h, min) {
  const out = [];
  if (!(min > 0) || dayOver(h)) return out;
  const from = h.clock, to = Math.min(DAY_MIN, from + min);
  // Nur die Minuten innerhalb der Arbeitszeit zählen
  const work = Math.max(0, Math.min(to, WORK_TO) - Math.max(from, WORK_FROM));
  if (work > 0) {
    const speed = (h.hungry ? HUNGRY : 1) / BASKET_MIN;
    for (const [x, y, c] of cells(h)) {
      if (c.type !== 'land' || !c.w || resting(h, x, y)) continue;
      c.p = (c.p || 0) + c.w * speed * work;
      while (c.p >= 1) {
        c.p -= 1;
        const n = basket(h, x, y), got = store(h, c.res, n);
        h.today.baskets++;
        out.push({ x, y, res: c.res, n: got, full: got < n });
      }
    }
  }
  h.clock = to;
  return out;
}

// ---------- Mithelfen ----------
// Gibt einen Grund zurück, warum es nicht geht, oder null
export function deedBlock(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 'Das ist keine Landschaft.';
  if (h.deeds <= 0) return 'Für heute hast du genug mitgeholfen. Morgen wieder!';
  if (!working(h)) return h.clock < WORK_FROM ? 'Die Arbeit beginnt um 8 Uhr.' : 'Feierabend! Morgen ab 8 Uhr wieder.';
  if (resting(h, x, y)) return 'Diese Landschaft ruht im Winter.';
  if (h.res[c.res] >= cap(h)) return 'Das Lager ist voll.';
  return null;
}
// Der Fürst hilft mit (Minispiel mit 0 bis 3 Sternen): die Landschaft bringt sofort 1 bis 3 Körbe.
// Gibt die Menge zurück (oder einen Fehlertext).
export const helpBaskets = stars => HELP_BASKETS[Math.max(0, Math.min(3, Math.floor(stars) || 0))];
export function help(h, x, y, stars = 1) {
  const err = deedBlock(h, x, y);
  if (err) return err;
  const c = h.grid[key(x, y)];
  const n = helpBaskets(stars);
  h.deeds--; h.helped++;
  h.today.baskets += n;
  if (stars >= 3) h.perfect = (h.perfect || 0) + 1;
  return store(h, c.res, basket(h, x, y) * n);
}

// ---------- Marktkarren ----------
export const sellPrice = res => PRICE[res] || 0;
export const cartValue = h => RES.reduce((n, r) => n + h.cart[r] * sellPrice(r), 0);
// n Stück auf den Karren legen (n < 0: zurück ins Lager). Gibt die bewegte Menge zurück.
export function load(h, res, n) {
  if (!sellPrice(res)) return 0;
  if (n >= 0) {
    n = Math.floor(Math.min(n, h.res[res]));
    if (n <= 0) return 0;
    h.res[res] -= n; h.cart[res] += n; h.loaded += n;
    return n;
  }
  n = Math.floor(Math.min(-n, h.cart[res], cap(h) - h.res[res]));
  if (n <= 0) return 0;
  h.cart[res] -= n; h.res[res] += n; h.loaded -= n;
  return -n;
}

// ---------- Die Nacht ----------
// Der Tag ist vorbei (um 2 Uhr oder „Schlafen gehen“): verkaufen, essen, Zuzug, neuer Morgen.
// Gibt den Nacht-Bericht zurück.
export function endDay(h) {
  const season = seasonOf(h.day);
  const r = { day: h.day, season, got: { ...h.today.got }, baskets: h.today.baskets, cart: { ...h.cart }, taler: 0 };
  // Marktkarren
  for (const res of RES) {
    const n = h.cart[res];
    if (!n) continue;
    const t = n * sellPrice(res);
    h.taler += t; h.earned += t; h.sold += n; r.taler += t;
    h.cart[res] = 0;
  }
  // Essen
  r.need = eatNeed(h);
  r.ate = Math.min(r.need, Math.floor(h.res.getreide));
  h.res.getreide -= r.ate;
  r.fed = r.ate >= r.need;
  h.hungry = !r.fed;
  if (season === 3 && !r.fed) h.winterHunger = true;
  // Zuzug: freie Wohnplätze und satt (außer im Frühling muss noch etwas Getreide übrig bleiben). Im Winter zieht niemand zu.
  r.space = homes(h) - h.people;
  r.moved = r.fed && season !== 3 && (season === 0 || h.res.getreide >= 2) ? Math.max(0, Math.min(r.space, towns(h))) : 0;
  h.people += r.moved;
  // Neuer Morgen
  h.day++;
  h.clock = 0;
  h.deeds = DEEDS;
  h.today = { got: zero(), baskets: 0 };
  r.newSeason = seasonOf(h.day) !== season ? seasonOf(h.day) : null;
  if (season === 3 && r.newSeason !== null && !h.winterHunger) { h.fedWinters++; r.fedWinter = true; }
  if (r.newSeason === 3) h.winterHunger = false;
  return r;
}

// ---------- Laden ----------
export const unlocked = (h, item) => h.earned >= (item.need || 0);
// Preis für das nächste Stück (jedes weitere kostet etwas mehr, auf ganze Zahlen gerundet)
export function price(h, item) {
  const f = 1 + (item.add || 0) * (h.bought[item.id] || 0);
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
  h.grid[key(x, y)] = item.kind === 'land' ? { type: 'land', res: item.res, w: 0, p: 0 }
    : item.kind === 'building' ? { type: 'building', id: item.card, lvl: 1 }
    : { type: item.kind };
  return null;
}

// ---------- Ausbauen ----------
// Preis für die nächste Stufe eines Gebäudes, null bei höchster Stufe.
// Jede Stufe kostet doppelt so viel wie die davor: Stufe 2 den doppelten Startpreis, Stufe 3 das 4-Fache ... Stufe 5 das 16-Fache.
export function upgradeCost(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'building' || c.lvl >= LEVEL_MAX) return null;
  const item = shopItem(c.id);
  return Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, v * 2 ** c.lvl]));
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
    if (freePeople(h) <= 0) return 'Alle Einwohner arbeiten schon. Neue Siedlungen bringen mehr Wohnplätze.';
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
