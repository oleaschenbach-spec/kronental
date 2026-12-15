// Der Fürstenhof: eigener Spielmodus (Aufbau in Tagen mit echter Uhrzeit, siehe INCREMENTAL.md).
// Nur Regeln, ohne Grafik und ohne DOM. Der Spielstand h ist ein einfaches Objekt (wird so gespeichert).
//
// Die Zeit läuft nur, solange gespielt wird (kein Ertrag, während die App zu ist).
// Ein Tag geht von 6 Uhr bis 2 Uhr nachts. h.clock zählt die Minuten ab 6 Uhr.
// Von 8 bis 18 Uhr arbeiten die Einwohner. In der Nacht (endDay) wird gegessen,
// der Marktkarren verkauft, Werkzeug verteilt, und neue Einwohner ziehen zu.
//
// Felder im Raster (wie im übrigen Spiel, 12 × 12):
//   { type: 'land', res, out }              Landschaft. out = { Ware: Menge }, der Stapel vor dem Feld
//   { type: 'settlement' | 'city' }         Siedlung (5 Wohnplätze) oder Stadt (10). Hier wird auch abgegeben (Vorrat).
//   { type: 'road' }                        Straße (Wege sind hier halb so lang)
//   { type: 'building', id, lvl, in, out, make }  Gebäude, Ausbaustufe 1 bis 5. Werkstätten: in = Zutaten, out = Stapel, make = Rezept
//
// Einwohner (h.folk). Jeder hat höchstens eine Aufgabe (job):
//   'both'   Arbeiten und Tragen: arbeitet bei at, bringt jeden Korb selbst nach to (holt in einer Werkstatt auch die Zutaten aus dem Vorrat)
//   'work'   Nur Arbeiten: bleibt bei at, die Körbe stapeln sich dort
//   'carry'  Nur Tragen: läuft zwischen at und to hin und her
//   null     hat nichts zu tun
// at und to sind Felder ('x,y') oder 'store' (der nächste Ort oder das nächste Lager, alles ist ein gemeinsamer Vorrat).
// s = was er gerade tut: 'work', 'go' (unterwegs), 'drop' (abgeben), 'take' (aufladen), 'fetch' (Zutaten holen), 'unpack' (Zutaten hinlegen)
// p = Fortschritt des Korbs, batch = verarbeitete Menge, load = was er trägt, why = warum es gerade nicht weitergeht
import {
  RES, ALL, LUXURY, SHOP, shopItem, PRICE, BASKET_MIN, BASKET, MAX_WORKERS, DEEDS, HELP_BASKETS, BASE_CAP, STORE, HOMES,
  LEVEL_MAX, GOALS, DAY_MIN, WORK_FROM, WORK_TO, FIRST_CLOCK, DAY_START,
  SEASON_DAYS, SEASON_MULT, SEASON_EAT, RECIPES, PUB_BEER, PUB_BEDS, WALK, CARRY, STACK, BIN,
  FOODS, FOOD_TEMPO, TOOLS, TOOL_TEMPO, TOOL_DAYS, STATUE_TEMPO, GROUPS, NAMES, CITY_COST, LEVEL_STUFF,
} from '../data/hof.js';

export const GRID = 12;
export const HOF_VERSION = 3;
export const key = (x, y) => `${x},${y}`;
export const unkey = k => k.split(',').map(Number);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
const isTown = c => !!c && (c.type === 'settlement' || c.type === 'city');
const zero = () => Object.fromEntries(ALL.map(r => [r, 0]));
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);

// ---------- Neues Spiel ----------
export function createHof() {
  const grid = {};
  grid[key(5, 6)] = { type: 'settlement' };
  grid[key(6, 6)] = { type: 'road' };
  grid[key(4, 5)] = { type: 'land', res: 'holz', out: {} };
  grid[key(6, 5)] = { type: 'land', res: 'getreide', out: {} };
  const h = {
    v: HOF_VERSION,
    day: 1,              // Tag 1 ist der erste Frühlingstag
    clock: FIRST_CLOCK,  // Minuten ab 6 Uhr
    pace: 'normal',      // Tageslänge (siehe PACES)
    time: 0,             // gespielte Sekunden (echte Zeit)
    folk: [],            // Einwohner
    nextId: 0,
    special: false,      // „Nur Arbeiten“ und „Nur Tragen“ freigeschaltet (mit der ersten Werkstatt)
    menu: [...FOODS],    // Essensliste: was zuerst gegessen wird
    prio: [...GROUPS],   // wer zuerst gutes Essen und Werkzeug bekommt
    rev: 0,              // zählt Umbauten (für die gemerkten Wege)
    deeds: DEEDS,        // so oft kann der Fürst heute noch mithelfen
    res: { ...zero(), getreide: 10 },
    cart: zero(),        // auf dem Marktkarren (wird über Nacht verkauft)
    taler: 20,
    earned: 0,           // insgesamt verdiente Taler (schaltet den Laden frei)
    made: zero(),        // insgesamt geerntet und hergestellt
    today: { got: zero(), baskets: 0 },
    sold: 0, loaded: 0, helped: 0, carried: 0,
    winterHunger: false, fedWinters: 0,
    bought: {},          // wie oft jede Sache aus dem Laden gekauft wurde
    grid,
    goal: 0,             // Nummer des aktuellen Ziels (GOALS)
  };
  for (let i = 0; i < 3; i++) addFolk(h);
  setJob(h, h.folk[0], 'both', key(6, 5), 'store');
  return h;
}

// Gespeicherten Spielstand prüfen und alte Fassungen umwandeln. Gibt den Spielstand oder null zurück.
export function loadable(h) {
  if (!h || !h.grid || typeof h.grid !== 'object' || !h.res || typeof h.taler !== 'number') return null;
  if (h.v === HOF_VERSION) return Array.isArray(h.folk) ? h : null;
  if (h.v === 1) return fromV2(fromV1(h));
  if (h.v === 2) return fromV2(h);
  return null;
}
// Fassung 1 (Echtzeit): Gebautes bleibt stehen, Zahlen werden kleiner, die Zeit beginnt am ersten Frühlingsmorgen
function fromV1(h) {
  const n = { v: 2, day: 1, clock: FIRST_CLOCK, pace: 'normal', time: 0, res: {}, made: {}, grid: {}, bought: { ...h.bought }, goal: 4 };
  for (const [k, c] of Object.entries(h.grid)) {
    n.grid[k] = c.type === 'land' ? { type: 'land', res: c.res, w: Math.min(MAX_WORKERS, c.w || 0) }
      : c.type === 'building' ? { type: 'building', id: c.id, lvl: Math.min(LEVEL_MAX, c.lvl || 1) } : { type: c.type };
  }
  n.people = homes(n);
  n.taler = Math.min(500, Math.floor(h.taler / 10));
  n.earned = Math.floor((h.earned || 0) / 10);
  for (const r of RES) n.res[r] = Math.min(cap(n), Math.floor((h.res[r] || 0) / 5));
  n.res.getreide = Math.max(n.res.getreide, Math.min(cap(n), n.people * 3));
  return n;
}
// Fassung 2 (Arbeiterzahl je Feld): aus jedem Arbeiter wird ein Einwohner mit „Arbeiten und Tragen“
const GOALS_V2 = ['help', 'worker', 'cart', 'night', 'land', 'boost', 'store', 'road', 'town', 'people', 'level', 'winter'];
function fromV2(h) {
  const n = createHof();
  for (const k of ['day', 'clock', 'pace', 'time', 'deeds', 'taler', 'earned', 'sold', 'loaded', 'helped', 'winterHunger', 'fedWinters', 'perfect']) if (h[k] !== undefined) n[k] = h[k];
  for (const k of ['res', 'made', 'cart']) n[k] = { ...zero(), ...(h[k] || {}) };
  n.today = { got: { ...zero(), ...(h.today?.got || {}) }, baskets: h.today?.baskets || 0 };
  n.bought = { ...h.bought };
  n.grid = {};
  n.folk = []; n.nextId = 0;
  const jobs = [];
  for (const [k, c] of Object.entries(h.grid)) {
    if (c.type === 'land') { n.grid[k] = { type: 'land', res: c.res, out: {} }; for (let i = 0; i < Math.min(MAX_WORKERS, c.w || 0); i++) jobs.push(k); }
    else n.grid[k] = c.type === 'building' ? newBuilding(c.id, c.lvl || 1) : { type: c.type };
  }
  for (let i = 0; i < (h.people || 3); i++) { const f = addFolk(n); if (h.hungry) f.food = 'hunger'; }
  jobs.slice(0, n.folk.length).forEach((k, i) => setJob(n, n.folk[i], 'both', k, 'store'));
  n.special = Object.values(n.grid).some(isShop);
  // Was schon geschafft war, wird bei den neuen Zielen übersprungen
  n.doneGoals = GOALS_V2.slice(0, h.goal || 0);
  skipGoals(n);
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
const buildings = (h, id) => Object.values(h.grid).filter(c => c.type === 'building' && c.id === id);
export const homes = h => Object.values(h.grid).reduce((n, c) => n + (HOMES[c.type] || 0) + (c.type === 'building' && c.id === 'wirtshaus' ? PUB_BEDS * c.lvl : 0), 0);
export const towns = h => Object.values(h.grid).filter(isTown).length;
export const population = h => h.folk.length;
export const freeFolk = h => h.folk.filter(f => !f.job);
export const freePeople = h => freeFolk(h).length;
export const workersAt = (h, k) => h.folk.filter(f => (f.job === 'both' || f.job === 'work') && f.at === k);
export const carriersOf = (h, k) => h.folk.filter(f => f.job === 'carry' && (f.at === k || f.to === k));
export const hungryPeople = h => h.folk.filter(f => f.food === 'hunger').length;
export const proud = h => buildings(h, 'denkmal').length > 0;
export const nameOf = f => NAMES[f.n % NAMES.length] + (f.n >= NAMES.length ? ` ${['II', 'III', 'IV', 'V'][Math.min(3, Math.floor(f.n / NAMES.length) - 1)]}` : '');
export function cap(h) {
  let n = BASE_CAP;
  for (const c of buildings(h, 'lager')) n += STORE * c.lvl;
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

// ---------- Werkstätten ----------
function newBuilding(id, lvl = 1) {
  if (RECIPES[id]) return { type: 'building', id, lvl, in: {}, out: {}, make: 0 };
  return id === 'wirtshaus' ? { type: 'building', id, lvl, in: {} } : { type: 'building', id, lvl };
}
export const isShop = c => !!c && c.type === 'building' && !!RECIPES[c.id];
export const recipe = c => (isShop(c) ? RECIPES[c.id][c.make || 0] : null);
// Ware, die hier entsteht
export const goodOf = c => (c?.type === 'land' ? c.res : recipe(c)?.out || null);
// So viel ist in einem Korb (Feld oder Werkstatt)
export function basketSize(h, k) {
  const c = h.grid[k];
  if (!c) return 0;
  if (c.type === 'land') return basket(h, ...unkey(k));
  const r = recipe(c);
  return r ? r.n * c.lvl : 0;
}
// So viel passt auf den Stapel davor (ein ruhendes Feld behält seinen alten Stapel)
export const stackCap = (h, k) => STACK * Math.max(1, basketSize(h, k));
export const stackOf = (h, k) => sum(h.grid[k]?.out);
// Welche Zutaten nimmt dieser Ort? { Ware: so viel passt hinein }
export function binOf(h, k) {
  const c = h.grid[k];
  if (c?.type === 'building' && c.id === 'wirtshaus') return { bier: PUB_BEER * c.lvl * 4 };
  const r = recipe(c);
  return r ? Object.fromEntries(Object.entries(r.in).map(([g, n]) => [g, n * c.lvl * BIN])) : {};
}
const isStore = (h, k) => k === 'store' || isTown(h.grid[k]) || (h.grid[k]?.type === 'building' && h.grid[k].id === 'lager');
export const asStore = (h, k) => (isStore(h, k) ? 'store' : k);
// Kann etwas von at nach to getragen werden?
export function routeOk(h, at, to) {
  if (!at || !to || at === to) return false;
  const bin = to === 'store' ? null : binOf(h, to);
  if (at === 'store') return !!bin && Object.keys(bin).length > 0;
  const c = h.grid[at];
  // Die Tischlerei kann Verschiedenes herstellen, es zählt jede ihrer Waren
  const made = c?.type === 'land' ? [c.res] : isShop(c) ? RECIPES[c.id].map(r => r.out).filter(g => g !== 'taler') : [];
  return made.length > 0 && (to === 'store' || made.some(g => g in bin));
}
// Anderes Rezept wählen (Tischlerei). Angefangene Körbe werden noch fertig, Zutaten bleiben liegen.
export function setRecipe(h, x, y, i) {
  const c = h.grid[key(x, y)];
  if (isShop(c) && RECIPES[c.id][i]) c.make = i;
}

// ---------- Wege ----------
// Kürzester Weg von einem Feld zu allen anderen (Straßen und Orte zählen halb). Wird gemerkt, bis umgebaut wird.
const ways = new WeakMap();
function waysFrom(h, k) {
  let m = ways.get(h);
  if (!m || m.rev !== h.rev) { m = { rev: h.rev, from: {} }; ways.set(h, m); }
  if (m.from[k]) return m.from[k];
  const dist = { [k]: 0 }, prev = {}, open = [k], done = new Set();
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
    const a = open.splice(bi, 1)[0];
    if (done.has(a)) continue;
    done.add(a);
    const [x, y] = unkey(a);
    for (const [dx, dy] of N8) {
      if (!inside(x + dx, y + dy)) continue;
      const b = key(x + dx, y + dy), c = h.grid[b];
      const d = dist[a] + (c && (c.type === 'road' || isTown(c)) ? 0.5 : 1);
      if (dist[b] === undefined || d < dist[b]) { dist[b] = d; prev[b] = a; open.push(b); }
    }
  }
  return (m.from[k] = { dist, prev });
}
// Wegstrecke von a nach b in Feldern. Mindestens 1, damit auch der Nachbar etwas Zeit kostet.
const way = (h, a, b) => Math.max(1, Math.max(waysFrom(h, a).dist[b] ?? 1, waysFrom(h, b).dist[a] ?? 1));
// Nächste Abgabestelle (Ort oder Lager) von einem Feld aus
export function storeNear(h, k) {
  if (isStore(h, k) && k !== 'store') return k;
  let best = null;
  for (const s of Object.keys(h.grid)) if (isStore(h, s) && (best === null || way(h, k, s) < way(h, k, best))) best = s;
  return best;
}
export function distance(h, a, b) {
  if (a === 'store') return distance(h, b, 'store');
  return way(h, a, b === 'store' ? storeNear(h, a) : b);
}
// Die Felder des Weges von a nach b (zum Zeichnen)
export function pathOf(h, a, b) {
  const { prev } = waysFrom(h, a), out = [b];
  while (out[0] !== a && prev[out[0]]) out.unshift(prev[out[0]]);
  return out;
}

// ---------- Einwohner ----------
function addFolk(h) {
  const id = h.nextId++;
  const f = { id, n: id, job: null, at: null, to: null, food: 'getreide', tool: null, s: null, p: 0, batch: 0, bm: 0, load: {}, here: null, go: null, t: null, len: null, why: null };
  h.folk.push(f);
  return f;
}
export const groupOf = (h, f) => (f.job === 'carry' ? 'carry' : f.job && isShop(h.grid[f.at]) ? 'craft' : f.job ? 'field' : null);
// Tempo in Prozent: Essen und Werkzeug werden zusammengezählt
export const tempo = (h, f) => FOOD_TEMPO[f.food] + (f.tool ? TOOL_TEMPO[f.tool.k] : 0) + (proud(h) ? STATUE_TEMPO : 0);
// Reihenfolge bei Essen und Werkzeug: nach Gruppe. Wer nichts zu tun hat, kommt zuletzt.
function ranked(h) {
  const r = f => { const g = groupOf(h, f); return g ? h.prio.indexOf(g) : 9; };
  return [...h.folk].sort((a, b) => r(a) - r(b) || a.id - b.id);
}
// Grund, warum diese Aufgabe nicht geht, oder null
export function jobBlock(h, f, job, at, to) {
  if (!job) return null;
  if (job !== 'both' && !h.special) return 'Das geht erst mit deiner ersten Werkstatt (zum Beispiel dem Sägewerk).';
  if (job === 'carry') return routeOk(h, at, to) ? null : 'Von dort nach dort gibt es nichts zu tragen.';
  const c = h.grid[at];
  if (!c || (c.type !== 'land' && !isShop(c))) return 'Hier gibt es keine Arbeit.';
  if (workersAt(h, at).filter(o => o !== f).length >= MAX_WORKERS) return `Mehr als ${MAX_WORKERS} Arbeiter passen hier nicht hin.`;
  if (job === 'both' && goodOf(c) !== 'taler' && !routeOk(h, at, to)) return 'Dort wird das nicht gebraucht.';
  return null;
}
// Aufgabe geben (job = null: nichts zu tun). Was er gerade trägt oder verarbeitet, kommt zurück.
// Gibt einen Fehlertext oder null zurück.
export function setJob(h, f, job, at = null, to = null) {
  if (at) at = asStore(h, at);
  if (to) to = asStore(h, to);
  const err = jobBlock(h, f, job, at, to);
  if (err) return err;
  const c = f.at && h.grid[f.at];
  if (f.batch && isShop(c)) for (const [g, n] of Object.entries(RECIPES[c.id][f.bm || 0].in)) c.in[g] = (c.in[g] || 0) + n * f.batch;
  for (const [g, n] of Object.entries(f.load)) h.res[g] = Math.min(cap(h), h.res[g] + n);
  Object.assign(f, { job: job || null, at: job ? at : null, to: job ? to : null, p: 0, batch: 0, load: {}, go: null, t: null, len: null, why: null, s: null, here: null });
  if (job === 'carry') { f.s = 'take'; f.here = spot(h, f, at); } else if (job) { f.s = 'work'; f.here = at; }
  return null;
}
// Echtes Feld für at oder to ('store' = nächste Abgabestelle vom anderen Ende der Strecke aus)
const spot = (h, f, k) => (k !== 'store' ? k : storeNear(h, f.at !== 'store' ? f.at : f.to));
// d = +1 (freier Einwohner an diesen Ort) oder -1 (zurück ins Dorf). Gibt einen Fehlertext oder null zurück.
export function setWorker(h, x, y, d) {
  const k = key(x, y);
  if (d > 0) {
    const f = freeFolk(h)[0];
    if (workersAt(h, k).length >= MAX_WORKERS) return `Mehr als ${MAX_WORKERS} Arbeiter passen hier nicht hin.`;
    if (!f) return 'Alle Einwohner haben schon etwas zu tun. Neue Siedlungen bringen mehr Wohnplätze.';
    // Holt hier schon ein Träger ab, kann der Neue einfach nur arbeiten
    const fetched = h.special && h.folk.some(o => o.job === 'carry' && o.at === k);
    return setJob(h, f, fetched ? 'work' : 'both', k, 'store');
  }
  const f = workersAt(h, k).pop();
  return f ? setJob(h, f, null) : null;
}
// Ungefähre Leistung eines Einwohners an einem ganzen Arbeitstag: { n: Stück, g: Ware }
export function estimate(h, f) {
  if (!f.job) return null;
  const min = (WORK_TO - WORK_FROM) * tempo(h, f) / 100;
  if (f.job === 'carry') {
    const bin = f.to === 'store' ? null : binOf(h, f.to), g = f.at === 'store' ? Object.keys(bin)[0] : goodOf(h.grid[f.at]);
    const per = f.at === 'store' ? sum(bin) / BIN * CARRY : CARRY * basketSize(h, f.at);
    return { n: Math.floor(min / (2 * WALK * distance(h, f.at, f.to)) * per), g };
  }
  const c = h.grid[f.at], g = goodOf(c);
  let cycle = BASKET_MIN;
  if (f.job === 'both') {
    if (g !== 'taler') cycle += 2 * WALK * distance(h, f.at, f.to);
    if (isShop(c)) cycle += 2 * WALK * distance(h, f.at, 'store') / CARRY;
  }
  return { n: Math.floor(min / cycle * basketSize(h, f.at)), g };
}

// ---------- Essen ----------
// Wer bekommt heute Nacht was? Geht für jeden die Essensliste von oben nach unten durch. Ändert nichts.
export function planMeals(h) {
  const left = { brot: h.res.brot, bier: h.res.bier, getreide: h.res.getreide }, use = { brot: 0, bier: 0, getreide: 0 };
  const grain = SEASON_EAT[seasonOf(h.day)], eat = {};
  const NEED = { fest: { brot: 1, bier: 1 }, brot: { brot: 1 }, getreide: { getreide: grain } };
  let hungry = 0;
  for (const f of ranked(h)) {
    const m = h.menu.find(m => Object.entries(NEED[m]).every(([g, n]) => left[g] >= n));
    const need = m ? NEED[m] : { getreide: Math.min(left.getreide, grain) }; // zu wenig: isst den Rest und bleibt hungrig
    for (const [g, n] of Object.entries(need)) { left[g] -= n; use[g] += n; }
    eat[f.id] = m || 'hunger';
    if (!m) hungry++;
  }
  return { eat, use, hungry };
}
// So viel Getreide bräuchte das ganze Tal heute, wenn es nur Getreide gäbe
export const eatNeed = h => h.folk.length * SEASON_EAT[seasonOf(h.day)];

// ---------- Zeit vergeht ----------
// In den Vorrat legen. Gibt zurück, wie viel hineingepasst hat.
function store(h, res, n) {
  const k = Math.max(0, Math.min(n, cap(h) - h.res[res]));
  h.res[res] += k; h.today.got[res] += k;
  return k;
}
// So viel darf man zum Verarbeiten aus dem Vorrat nehmen. Das Getreide für heute Abend bleibt liegen.
export function inStore(h, g) {
  return g === 'getreide' ? Math.max(0, h.res.getreide - planMeals(h).use.getreide) : h.res[g];
}
// Zutaten für den nächsten Korb nehmen. Gibt zurück, für wie viele Stufen es reicht (0 = fehlt etwas).
function startBatch(c) {
  const r = recipe(c);
  let m = c.lvl;
  for (const [g, n] of Object.entries(r.in)) m = Math.min(m, Math.floor((c.in[g] || 0) / n));
  if (m > 0) for (const [g, n] of Object.entries(r.in)) c.in[g] -= n * m;
  return m;
}
// Zutaten für den Ort k aus dem Vorrat nehmen (so viel, wie einer tragen kann und dort hineinpasst)
function pickup(h, k) {
  const bin = binOf(h, k), c = h.grid[k], load = {};
  for (const [g, max] of Object.entries(bin)) {
    const n = Math.floor(Math.min(max * CARRY / BIN, max - (c.in[g] || 0), inStore(h, g)));
    if (n > 0) { load[g] = n; h.res[g] -= n; }
  }
  return load;
}
function walk(f, to, then) { f.go = { to, then }; f.s = 'go'; f.t = null; }

// Ein Einwohner tut etwas. Hat t Minuten (schon mit dem Tempo verrechnet) und gibt zurück, was übrig bleibt (0 = fertig oder wartet).
function act(h, f, t, out) {
  const c = h.grid[f.at];
  if (f.s === 'go') {
    if (f.t === null) f.t = f.len = WALK * way(h, f.here, f.go.to);
    if (t < f.t) { f.t -= t; return 0; }
    const rest = t - f.t;
    f.here = f.go.to; f.s = f.go.then; f.go = null; f.t = null;
    return rest;
  }
  if (f.s === 'drop') {
    // Abgeben: im Vorrat oder in der Werkstatt. Passt nicht alles hinein, wartet er.
    const bin = f.to === 'store' ? null : binOf(h, f.to);
    for (const [g, n] of Object.entries(f.load)) {
      let k;
      if (!bin) {
        k = store(h, g, n);
        if (k) { const [x, y] = unkey(f.here); out.push({ x, y, res: g, n: k }); }
      } else {
        const d = h.grid[f.to];
        k = Math.max(0, Math.min(n, (bin[g] || 0) - (d.in[g] || 0)));
        if (k) d.in[g] = (d.in[g] || 0) + k;
      }
      if (f.job === 'carry') h.carried += k;
      if (k >= n) delete f.load[g]; else f.load[g] = n - k;
    }
    if (sum(f.load) > 0) { f.why = 'voll'; return 0; }
    f.why = null;
    if (f.job === 'carry') walk(f, spot(h, f, f.at), 'take');
    else walk(f, f.at, 'work');
    return t;
  }
  if (f.s === 'take') {
    // Träger: aufladen
    let load = {};
    if (f.at === 'store') load = pickup(h, f.to);
    else {
      const bin = f.to === 'store' ? null : binOf(h, f.to);
      let room = CARRY * Math.max(1, basketSize(h, f.at));
      for (const [g, n] of Object.entries(c.out)) {
        const k = bin && !(g in bin) ? 0 : Math.min(n, room);
        if (k <= 0) continue;
        load[g] = k; room -= k; c.out[g] -= k;
        if (!c.out[g]) delete c.out[g];
      }
    }
    if (!sum(load)) { f.why = 'leer'; return 0; }
    f.load = load; f.why = null;
    walk(f, spot(h, f, f.to), 'drop');
    return t;
  }
  if (f.s === 'fetch') {
    // Arbeiten und Tragen: Zutaten aus dem Vorrat holen
    f.load = pickup(h, f.at);
    walk(f, f.at, 'unpack');
    return t;
  }
  if (f.s === 'unpack') {
    for (const [g, n] of Object.entries(f.load)) c.in[g] = (c.in[g] || 0) + n;
    f.load = {};
    f.s = 'work';
    return t;
  }
  // Arbeiten
  if (c.type === 'land' && resting(h, ...unkey(f.at))) { f.why = 'ruht'; return 0; }
  if (isShop(c) && !f.batch) {
    f.batch = startBatch(c); f.bm = c.make || 0;
    if (!f.batch) {
      // Reicht es zusammen mit dem Vorrat für einen Korb? Dann selbst holen.
      const ok = Object.entries(recipe(c).in).every(([g, n]) => (c.in[g] || 0) + inStore(h, g) >= n);
      if (f.job === 'both' && ok) { f.why = null; walk(f, storeNear(h, f.at), 'fetch'); return t; }
      f.why = 'zutat';
      return 0;
    }
  }
  if (f.p < 1) {
    const need = (1 - f.p) * BASKET_MIN;
    f.why = null;
    if (t < need) { f.p += t / BASKET_MIN; return 0; }
    f.p = 1; t -= need;
  }
  // Korb fertig
  const r = isShop(c) ? RECIPES[c.id][f.bm || 0] : null;
  const g = r ? r.out : c.res, n = r ? r.n * f.batch : basket(h, ...unkey(f.at));
  if (f.job === 'work' && g !== 'taler' && stackOf(h, f.at) + n > stackCap(h, f.at)) { f.why = 'stapel'; return 0; }
  f.p = 0; f.batch = 0; f.why = null;
  if (!r) h.today.baskets++;
  if (g === 'taler') {
    h.taler += n; h.earned += n; h.today.coins = (h.today.coins || 0) + n;
    const [x, y] = unkey(f.at);
    out.push({ x, y, res: 'taler', n });
    return t;
  }
  h.made[g] += n;
  if (f.job === 'work') { c.out[g] = (c.out[g] || 0) + n; return t; }
  // Den eigenen Korb wegbringen. Liegt noch etwas auf dem Stapel, nimmt er bis zu einem Korb davon mit.
  f.load = { [g]: n };
  const k = Math.min(c.out[g] || 0, n);
  if (k) { f.load[g] += k; c.out[g] -= k; if (!c.out[g]) delete c.out[g]; }
  walk(f, spot(h, f, f.to), 'drop');
  return t;
}
// min Minuten Spielzeit vergehen (höchstens bis 2 Uhr). Gibt zurück, was angekommen ist: [{ x, y, res, n }]
export function tick(h, min) {
  const out = [];
  if (!(min > 0) || dayOver(h)) return out;
  const from = h.clock, to = Math.min(DAY_MIN, from + min);
  // Nur die Minuten innerhalb der Arbeitszeit zählen
  const work = Math.max(0, Math.min(to, WORK_TO) - Math.max(from, WORK_FROM));
  if (work > 0) {
    for (const f of h.folk) {
      if (!f.job) continue;
      let t = work * tempo(h, f) / 100;
      for (let i = 0; t > 1e-9 && i < 200; i++) t = act(h, f, t, out);
    }
  }
  h.clock = to;
  return out;
}
// Wo ist jeder gerade? Für die Welt: { f, from, to, k } (k = 0 bis 1 unterwegs) oder { f, at }
export const whereIs = f => (f.s === 'go' ? { from: f.here, to: f.go.to, k: f.t === null || !f.len ? 0 : 1 - f.t / f.len } : { at: f.here });
// Wo hakt es gerade? [{ k: Feld, why, g }] (höchstens ein Hinweis je Feld)
//   'stapel' Körbe stapeln sich   'zutat' Zutaten fehlen   'voll' Werkstatt ist voll beladen   'lager' Vorrat ist voll
export function problems(h) {
  const out = {};
  for (const [k, c] of Object.entries(h.grid)) if (c.out && stackOf(h, k) >= stackCap(h, k) * 0.8) out[k] = { k, why: 'stapel', g: Object.keys(c.out)[0] };
  for (const f of h.folk) {
    if (f.why === 'zutat') out[f.at] ||= { k: f.at, why: 'zutat', g: missing(h, f.at) };
    if (f.why === 'voll') { const k = f.to === 'store' ? f.here : f.to; out[k] ||= { k, why: f.to === 'store' ? 'lager' : 'voll', g: Object.keys(f.load)[0] }; }
  }
  return Object.values(out);
}
// Welche Zutat fehlt in dieser Werkstatt?
export function missing(h, k) {
  const c = h.grid[k], r = recipe(c);
  return r ? Object.entries(r.in).find(([g, n]) => (c.in[g] || 0) < n)?.[0] || null : null;
}

// ---------- Mithelfen ----------
// Gibt einen Grund zurück, warum es nicht geht, oder null
export function deedBlock(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 'Das ist keine Landschaft.';
  if (h.deeds <= 0) return 'Für heute hast du genug mitgeholfen. Morgen wieder!';
  if (!working(h)) return h.clock < WORK_FROM ? 'Die Arbeit beginnt um 8 Uhr.' : 'Feierabend! Morgen ab 8 Uhr wieder.';
  if (resting(h, x, y)) return 'Diese Landschaft ruht im Winter.';
  if (h.res[c.res] >= cap(h)) return 'Der Vorrat ist voll.';
  return null;
}
// Der Fürst hilft mit (Minispiel mit 0 bis 3 Sternen): die Landschaft bringt sofort 1 bis 3 Körbe.
// Er bringt sie selbst in den Vorrat. Gibt die Menge zurück (oder einen Fehlertext).
export const helpBaskets = stars => HELP_BASKETS[Math.max(0, Math.min(3, Math.floor(stars) || 0))];
export function help(h, x, y, stars = 1) {
  const err = deedBlock(h, x, y);
  if (err) return err;
  const c = h.grid[key(x, y)];
  const n = helpBaskets(stars);
  h.deeds--; h.helped++;
  h.today.baskets += n;
  if (stars >= 3) h.perfect = (h.perfect || 0) + 1;
  const got = store(h, c.res, basket(h, x, y) * n);
  h.made[c.res] += got;
  return got;
}

// ---------- Marktkarren ----------
export const sellPrice = res => PRICE[res] || 0;
export const cartValue = h => ALL.reduce((n, r) => n + h.cart[r] * sellPrice(r), 0);
// „Alles aufladen“: fertige Waren und alle Rohstoffe, die keine eigene Werkstatt braucht. Essen, Werkzeug und Zutaten bleiben da.
export function loadAll(h, keepFood) {
  const used = new Set(Object.values(h.grid).filter(isShop).flatMap(c => RECIPES[c.id].flatMap(r => Object.keys(r.in))));
  let t = 0;
  for (const r of ALL) {
    if (r === 'getreide') t += used.has(r) ? 0 : load(h, r, Math.max(0, h.res[r] - keepFood));
    else if (LUXURY.includes(r) || (RES.includes(r) && !used.has(r))) t += load(h, r, h.res[r]);
  }
  return t;
}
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
// Der Tag ist vorbei (um 2 Uhr oder „Schlafen gehen“): verkaufen, essen, Bier, Zuzug, Werkzeug, neuer Morgen.
// Gibt den Nacht-Bericht zurück.
export function endDay(h) {
  const season = seasonOf(h.day);
  const r = { day: h.day, season, got: { ...h.today.got }, coins: h.today.coins || 0, baskets: h.today.baskets, cart: { ...h.cart }, taler: 0 };
  // Marktkarren
  for (const res of ALL) {
    const n = h.cart[res];
    if (!n) continue;
    const t = n * sellPrice(res);
    h.taler += t; h.earned += t; h.sold += n; r.taler += t;
    h.cart[res] = 0;
  }
  // Essen nach der Essensliste
  const meal = planMeals(h);
  for (const [g, n] of Object.entries(meal.use)) h.res[g] -= n;
  for (const f of h.folk) f.food = meal.eat[f.id];
  r.ate = meal.use;
  r.hungry = meal.hungry;
  r.fed = !meal.hungry;
  if (season === 3 && !r.fed) h.winterHunger = true;
  // Wirtshäuser schenken Bier aus
  let pubs = 0;
  for (const c of buildings(h, 'wirtshaus')) {
    const m = Math.min(c.lvl, Math.floor((c.in.bier || 0) / PUB_BEER));
    if (m) { c.in.bier -= m * PUB_BEER; pubs += m; }
  }
  r.beer = pubs * PUB_BEER;
  // Zuzug: freie Wohnplätze und alle satt (außer im Frühling muss noch etwas Essen übrig bleiben).
  // Im Winter zieht nur jemand zu, wenn ein Wirtshaus Bier ausschenkt.
  r.space = homes(h) - h.folk.length;
  const spare = season === 0 || h.res.getreide + h.res.brot >= 2;
  const come = (season === 3 ? 0 : towns(h) + (proud(h) ? 1 : 0)) + pubs;
  r.moved = r.fed && spare ? Math.max(0, Math.min(r.space, come)) : 0;
  for (let i = 0; i < r.moved; i++) addFolk(h);
  // Werkzeug: altes nutzt sich ab, neues wird nach der Reihenfolge verteilt
  r.tools = 0; r.worn = 0;
  for (const f of h.folk) if (f.tool && f.job && --f.tool.d <= 0) { f.tool = null; r.worn++; }
  for (const f of ranked(h)) {
    if (!f.job || f.tool) continue;
    const k = TOOLS.find(k => h.res[k] >= 1);
    if (!k) break;
    h.res[k]--; f.tool = { k, d: TOOL_DAYS }; r.tools++;
  }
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
export const soldOut = (h, item) => !!item.max && (h.bought[item.id] || 0) >= item.max;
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
  if (soldOut(h, item)) return 'Das gibt es nur einmal.';
  const cost = price(h, item);
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  if (!canPlace(h, item, x, y)) return 'Dort geht das nicht.';
  pay(h, cost);
  h.bought[id] = (h.bought[id] || 0) + 1;
  h.grid[key(x, y)] = item.kind === 'land' ? { type: 'land', res: item.res, out: {} }
    : item.kind === 'building' ? newBuilding(item.card)
    : { type: item.kind };
  h.rev++;
  if (isShop(h.grid[key(x, y)])) h.special = true;
  return null;
}

// ---------- Abreißen ----------
// Landschaften, Gebäude und Straßen kann man wieder wegnehmen (damit man sich nicht zubaut). Die Hälfte der Taler gibt es zurück.
// Eine Straße nur, wenn danach noch jede Siedlung eine Straße hat.
export function removeGain(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || isTown(c)) return null;
  // Die letzte Landschaft bleibt stehen, sonst gäbe es nichts mehr zu verdienen
  if (c.type === 'land' && Object.values(h.grid).filter(o => o.type === 'land').length < 2) return null;
  if (c.type === 'road' && N4.some(([a, b]) => isTown(h.grid[key(x + a, y + b)])
    && !N4.some(([p, q]) => (p + a || q + b) && h.grid[key(x + a + p, y + b + q)]?.type === 'road'))) return null;
  const item = SHOP.find(s => (c.type === 'land' ? s.kind === 'land' && s.res === c.res : c.type === 'building' ? s.card === c.id : s.kind === 'road'));
  return Math.floor((item?.cost.taler || 0) / 2);
}
export function remove(h, x, y) {
  const gain = removeGain(h, x, y), k = key(x, y), c = h.grid[k];
  if (gain === null) return 'Das kann man nicht abreißen.';
  // Wer hier zu tun hatte, ist wieder frei. Was hier liegt, kommt in den Vorrat.
  for (const f of h.folk) if (f.at === k || f.to === k) setJob(h, f, null);
  for (const part of [c.in, c.out]) for (const [g, n] of Object.entries(part || {})) h.res[g] = Math.min(cap(h), h.res[g] + n);
  const item = SHOP.find(s => (c.type === 'land' ? s.kind === 'land' && s.res === c.res : c.type === 'building' ? s.card === c.id : s.kind === 'road'));
  if (item && h.bought[item.id] > 0) h.bought[item.id]--;
  delete h.grid[k];
  h.taler += gain;
  h.rev++;
  // Wer gerade dort vorbeikam oder abgeben wollte (Lager), fängt seinen Weg neu an
  for (const f of h.folk) if (f.job && (f.here === k || f.go?.to === k)) setJob(h, f, f.job, f.at, f.to);
  // Ohne Lager passt weniger hinein
  for (const g of ALL) h.res[g] = Math.min(h.res[g], cap(h));
  return null;
}

// ---------- Ausbauen ----------
// Preis für die nächste Stufe eines Gebäudes (oder für die Stadt aus einer Siedlung), null bei höchster Stufe.
// Taler: Jede Stufe kostet doppelt so viel wie die davor. Rohstoffe und Waren steigen ab Stufe 4 nicht weiter,
// dafür braucht es dann Baustoffe vom Bauhof.
export function upgradeCost(h, x, y) {
  const c = h.grid[key(x, y)];
  if (c?.type === 'settlement') return { ...CITY_COST };
  if (!c || c.type !== 'building' || c.lvl >= LEVEL_MAX) return null;
  const item = shopItem(c.id);
  if (item.max) return null;
  const cost = Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, v * 2 ** (k === 'taler' ? c.lvl : Math.min(2, c.lvl))]));
  if (LEVEL_STUFF[c.lvl + 1]) cost.baustoff = LEVEL_STUFF[c.lvl + 1];
  return cost;
}
export function upgrade(h, x, y) {
  const cost = upgradeCost(h, x, y);
  if (!cost) return 'Höchste Stufe erreicht.';
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  pay(h, cost);
  const c = h.grid[key(x, y)];
  if (c.type === 'settlement') { c.type = 'city'; h.rev++; } else c.lvl++;
  return null;
}

// ---------- Ziele ----------
function skipGoals(h) { while (GOALS[h.goal] && h.doneGoals?.includes(GOALS[h.goal].id)) h.goal++; }
export const currentGoal = h => GOALS[h.goal] || null;
// Ist das aktuelle Ziel geschafft, gibt es die Belohnung und das nächste kommt. Gibt das geschaffte Ziel zurück.
export function checkGoal(h) {
  const g = currentGoal(h);
  if (!g || !g.test(h)) return null;
  h.taler += g.reward; h.earned += g.reward;
  h.goal++;
  skipGoals(h);
  return g;
}

export { SHOP };
