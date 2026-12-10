// Spiellogik ohne Grafik. Alles, was hier passiert, kann später der Host
// für beide Spieler ausführen (Online-Modus).
import { CARDS, DECK, CASTLE_DECK, EVENTS, EVENT_DECK } from '../data/cards.js';

export const GRID = 12;
export const WIN_VP = 12;
export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };
export const COST = {
  road: { lehm: 2, holz: 1 },
  settlement: { holz: 1, wolle: 1, lehm: 1, getreide: 1 },
  city: { erz: 3, getreide: 2 },
  castle: { erz: 3, lehm: 2, gold: 1 },
};
// Vorrat pro Spieler. (Früher teilten sich beide einen Vorrat; war er leer, kam oft keiner mehr auf 12 Punkte.)
// Burgen gibt es nur mit dem Baustein „Burgen“ (sonst 0 im Vorrat).
export const SUPPLY = { road: 10, settlement: 5, city: 4, castle: 2 };
// Stapel der neuen Landschaften: genug für 2 Landschaften je Siedlung beider Spieler
const LAND_STACK = ['holz', 'lehm', 'wolle', 'getreide', 'erz'].flatMap(r => [r, r, r, r]).concat(['gold', 'gold']);

const N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
export const MARKET = 5; // so viele Karten liegen offen in der Auslage
// Spielarten: 'classic' = wie in den Regeln, eine Reihe aus Siedlungen und Straßen, gebaut wird nur
// nach links und rechts; 'exp' = experimentell, freie Fläche, man baut in alle Richtungen.
export const MODES = ['classic', 'exp'];
export const MODE_NAME = { classic: 'Klassisch', exp: 'Experimentell' };
export const ROW = 6; // Klassisch: die Reihe mit Siedlungen, Städten und Straßen
// Klassisch reicht die Lichtung eine Spalte weiter nach links (Spalte -1), damit auf beiden Seiten
// zwei neue Siedlungen mit ihren Landschaften Platz haben (links: Siedlung in Spalte 0, Land in Spalte -1).
export const CLASSIC_X0 = -1;
const classic = g => g.mode !== 'exp';

// ---------- Bausteine (nur Experimentell, siehe EXPERIMENTELL.md) ----------
// opp: Gegner ('human', Computer 'easy' / 'medium' / 'hard' oder 'solo' = allein, ohne Gegner)
// end: Spielende ('vp' = Siegpunkte, 'fame' = Ruhm-Ziel 30, 'endless' = nie)
// seasons, castles, tal: Jahreszeiten, Burgen, wachsendes Tal
// dragon: 'off' / 'cozy' (gemütlich) / 'danger' (gefährlich); coop: gemeinsam gegen das Tal
export const NO_RULES = { opp: 'human', end: 'vp', seasons: false, castles: false, tal: false, dragon: 'off', coop: false };
export const OPPONENTS = ['human', 'easy', 'medium', 'hard', 'solo'];
const BOT_LEVELS = ['easy', 'medium', 'hard'];
export const BOTS = {
  easy: { name: 'Müllerin Grete', title: 'Leicht', text: 'Baut, was sie bezahlen kann. Gut zum Lernen.' },
  medium: { name: 'Kaufherr Anselm', title: 'Mittel', text: 'Spart klug, mag Handel und Flotten.' },
  hard: { name: 'Herzog Raban', title: 'Schwer', text: 'Kämpft um jeden Vorteil.' },
};
export const FAME_GOAL = 30;
export function normRules(r = {}) {
  const o = { ...NO_RULES };
  if (r && typeof r === 'object') {
    if (OPPONENTS.includes(r.opp)) o.opp = r.opp;
    if (['vp', 'fame', 'endless'].includes(r.end)) o.end = r.end;
    for (const k of ['seasons', 'castles', 'tal', 'coop']) o[k] = !!r[k];
    if (['off', 'cozy', 'danger'].includes(r.dragon)) o.dragon = r.dragon;
  }
  // Allein: endlos im wachsenden Tal, ohne Gemeinsam-Modus
  if (o.opp === 'solo') { o.coop = false; o.end = 'endless'; }
  if (o.end !== 'vp') o.tal = true;            // Ruhm und endlos gibt es nur im wachsenden Tal
  if (o.coop) { o.opp = 'human'; if (o.dragon === 'off') o.dragon = 'cozy'; } // gemeinsam: zwei Menschen, mit Drache
  return o;
}
export const rules = g => g.opts || NO_RULES;
const R = rules;
// Ist dieser Spieler der Computer?
export const isBot = (g, i) => i === 1 && BOT_LEVELS.includes(R(g).opp);
export const botLevel = g => (BOT_LEVELS.includes(R(g).opp) ? R(g).opp : null);
// Allein im Tal: Es gibt nur ein Fürstentum. Spieler 2 ist ein leerer Platzhalter ohne Land und Karten,
// damit der Rest der Regeln (die mit zwei Spielern rechnen) unverändert bleibt. Er ist nie am Zug.
export const isSolo = g => R(g).opp === 'solo';
// Wer wird von Ereignissen getroffen? Allein nur der eine Spieler.
const active = g => (isSolo(g) ? [g.players[0]] : g.players);
// Tageszähler anzeigen: nur, wenn man allein spielt
export const showDays = g => isSolo(g);
// Chronik (allein im Tal): was man geschafft hat, mit Tag. Die neuesten 40 Einträge.
export const CHRONICLE_MAX = 40;
function chron(g, text) {
  if (!g.chronicle) return;
  g.chronicle.push({ day: Math.max(1, g.day), text });
  if (g.chronicle.length > CHRONICLE_MAX) g.chronicle.splice(0, g.chronicle.length - CHRONICLE_MAX);
}

// ---------- Jahreszeiten ----------
export const SEASON_LEN = 8, YEAR = 32;
export const SEASONS = [
  { id: 'fruehling', name: 'Frühling', boost: 'wolle', icon: 'bluete', text: 'Lämmer kommen zur Welt: Weiden ernten doppelt.' },
  { id: 'sommer', name: 'Sommer', boost: 'gold', icon: 'sonne', text: 'Niedriges Wasser: Goldflüsse ernten doppelt. Turniersieger bekommen 2 Rohstoffe.' },
  { id: 'herbst', name: 'Herbst', boost: 'getreide', icon: 'blatt', text: 'Erntezeit: Äcker ernten doppelt. Am letzten Herbsttag ist Erntefest.' },
  { id: 'winter', name: 'Winter', boost: 'holz', icon: 'schnee', text: 'Holzschlag: Wälder ernten doppelt. Äcker und Weiden ruhen, Räuber kommen schon ab 6 Rohstoffen.' },
];
// Jahreszeit eines Tages (0–3), -1 ohne Jahreszeiten. Vor dem ersten Tag gilt Tag 1.
export const seasonOf = (g, day = g.day) => (R(g).seasons ? Math.floor(((Math.max(1, day) - 1) % YEAR) / SEASON_LEN) : -1);
export const yearOf = (g, day = g.day) => Math.floor((Math.max(1, day) - 1) / YEAR) + 1;
// Tag innerhalb der Jahreszeit (1–8)
export const seasonDay = (g, day = g.day) => ((Math.max(1, day) - 1) % SEASON_LEN) + 1;
const WINTER = 3;

// ---------- Wachsendes Tal ----------
// Rund um die Lichtung (12 × 12) liegen Gebiete aus 4 × 4 Feldern in drei Ringen.
export const BLOCK = 4, RINGS = 3;
export const TAL_MIN = -BLOCK * RINGS, TAL_MAX = GRID + BLOCK * RINGS; // Felder -12 … 23
export const blockOf = (x, y) => [Math.floor(x / BLOCK), Math.floor(y / BLOCK)];
export const bkey = (bx, by) => `${bx},${by}`;
export const ringOf = (bx, by) => Math.max(0, -bx, bx - 2, -by, by - 2);
export const CLEAR_COST = [null, { holz: 2, getreide: 1 }, { holz: 3, getreide: 1, erz: 1 }, { holz: 3, getreide: 2, erz: 1 }];
export const FINDS = {
  leer: { n: 6, title: 'Stille Lichtung', text: 'Nur freies Land, ein schöner Platz zum Bauen.' },
  ruine: { n: 3, title: 'Alte Ruine', text: 'Zwischen den Steinen liegt eine Karte. Such dir eine aus der Auslage aus.' },
  quelle: { n: 2, title: 'Quelle', text: 'Frisches Wasser! Eine Landschaft deiner Wahl wird sofort voll.' },
  schatz: { n: 2, title: 'Vergessener Schatz', text: 'Eine alte Truhe: Such dir 2 Rohstoffe aus.' },
  lager: { n: 2, title: 'Räuberlager', text: 'Räuber hausen hier. Ab Ritterstärke 3 vertreibst du sie (+1 Ruhm, 2 Rohstoffe), dann ist das Gebiet frei.' },
  hain: { n: 1, title: 'Heiliger Hain', text: 'Ein glitzernder Goldfluss liegt schon da.' },
  baum: { n: 1, title: 'Riesenbaum', text: 'Ein uralter Baum: +1 Ruhm. Er darf nicht gefällt werden.' },
};
const FIND_STACK = Object.entries(FINDS).flatMap(([id, f]) => Array(f.n).fill(id));

// Titel im wachsenden Tal: wer etwas zuerst schafft (bringen je 1 Ruhm)
export const TITLES = [
  { id: 'entdecker', name: 'Entdecker', text: '4 Gebiete gerodet', icon: 'lupe', test: (g, p) => p.cleared.length >= 4 },
  { id: 'grossentdecker', name: 'Großer Entdecker', text: '10 Gebiete gerodet', icon: 'lupe', test: (g, p) => p.cleared.length >= 10 },
  { id: 'waelder', name: 'Herr der Wälder', text: '5 Wälder', icon: 'holz', test: (g, p) => lands(p, 'holz').length >= 5 },
  { id: 'kornkammer', name: 'Kornkammer', text: '5 Äcker', icon: 'getreide', test: (g, p) => lands(p, 'getreide').length >= 5 },
  { id: 'burgherr', name: 'Erster Burgherr', text: 'die erste Burg', icon: 'burg', need: 'castles', test: (g, p) => castleCount(p) >= 1 },
  { id: 'burgenkoenig', name: 'Burgenkönig', text: '3 Burgen', icon: 'burg', need: 'castles', test: (g, p) => castleCount(p) >= 3 },
  { id: 'raeuberschreck', name: 'Räuberschreck', text: '2 Räuberlager besiegt', icon: 'raeuber', test: (g, p) => (p.campsBeaten || 0) >= 2 },
  { id: 'reich', name: 'Reichster Fürst', text: '20 Rohstoffe auf einmal', icon: 'gold', test: (g, p) => totalStock(p) >= 20 },
  { id: 'baumeister', name: 'Baumeister', text: '15 Ausbauten', icon: 'hammer', test: (g, p) => buildings(p).length >= 15 },
  { id: 'drachentoeter', name: 'Drachentöter', text: '5 Drachenangriffe abgewehrt', icon: 'drache', need: 'dragon', test: (g, p, i) => (g.dragon?.repelled[i] || 0) >= 5 },
  { id: 'altesgeschlecht', name: 'Altes Geschlecht', text: '5 Jahre überstanden', icon: 'krone', need: 'seasons', both: true, test: g => g.day > 5 * YEAR },
];

// ---------- Drache ----------
export const DRAGON_TRACK = 10;
export const dragonPower = g => (R(g).dragon === 'cozy' ? 2 + Math.floor(g.dragon.attacks / 2) : 3 + g.dragon.attacks);

// ---------- Gemeinsam ----------
export const UNREST_MAX = 10;
export const teamGoal = g => (R(g).tal ? 50 : winTarget(g) * 2);

export const key = (x, y) => `${x},${y}`;
const d6 = () => 1 + Math.floor(Math.random() * 6);

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Hilfsfunktionen ----------
export function cellsOf(p) {
  return Object.entries(p.grid).map(([k, c]) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, c };
  });
}
const TOWN = new Set(['settlement', 'city', 'castle']);
const PATHY = new Set(['road', 'settlement', 'city', 'castle']);
export const isTown = c => !!c && TOWN.has(c.type);
const at = (p, x, y) => p.grid[key(x, y)];
const around = (x, y, dirs) => dirs.map(([dx, dy]) => [x + dx, y + dy]);
const lands = (p, res) => cellsOf(p).filter(o => o.c.type === 'land' && (!res || o.c.res === res));
const buildings = p => cellsOf(p).filter(o => o.c.type === 'building');
const cardStat = (p, stat) => buildings(p).reduce((s, o) => s + (CARDS[o.c.id][stat] || 0), 0);
const has = (p, prop) => buildings(p).some(o => CARDS[o.c.id][prop]);
// Wasserversorgung: löscht das Feuer des Drachen (Experimentell)
export const shielded = (p, ev) => ev === 'feuer' && has(p, 'water');
const countOf = (p, prop) => buildings(p).filter(o => CARDS[o.c.id][prop]).length;
// Gebäude im Sinne von Feuerteufel: alle Ausbauten außer Rittern und Handelsflotten (die sind „Einheiten“)
export const isUnit = id => !!(CARDS[id].knight || CARDS[id].fleet);
const fleetOf = (p, res) => buildings(p).some(o => CARDS[o.c.id].fleet === res);
const castleCount = p => cellsOf(p).filter(o => o.c.type === 'castle').length;
export const castles = castleCount;

export function totals(p) {
  const t = Object.fromEntries(RES.map(r => [r, 0]));
  for (const o of lands(p)) t[o.c.res] += o.c.stock;
  return t;
}
// Testmodus: alle Landschaften beider Spieler auf den Höchstvorrat (3) auffüllen
export function fillAll(g) {
  for (const p of g.players) for (const o of lands(p)) o.c.stock = 3;
}
export const totalStock = p => Object.values(totals(p)).reduce((a, b) => a + b, 0);
export const capacity = (p, res) => lands(p, res).reduce((s, o) => s + 3 - o.c.stock, 0);
export const canAfford = (p, cost) => {
  const t = totals(p);
  return Object.entries(cost).every(([r, n]) => t[r] >= n);
};
export const handLimit = p => 3 + cardStat(p, 'hand');
// Ritterstärke: Ritter zählen, mit Schmiede jeder Ritter 1 mehr, jede Burg hat eine eigene Burgwache (+1)
export const strength = p => cardStat(p, 'strength') + castleCount(p) + (has(p, 'smith') ? countOf(p, 'knight') : 0);
// Handelspunkte: mit Hafen zählt jede Handelsflotte 1 mehr
export const tradePoints = p => cardStat(p, 'trade') + countOf(p, 'harbor') * countOf(p, 'fleet');
const cityCount = p => cellsOf(p).filter(o => o.c.type === 'city' || o.c.type === 'castle').length;
// Mindestwert für Rittermacht und Handelsmacht
export const POWER_MIN = 3;

// Rohstoff abgeben: immer von der vollsten Landschaft dieser Sorte.
function take(p, res, n = 1) {
  for (let i = 0; i < n; i++) {
    const l = lands(p, res).filter(o => o.c.stock > 0).sort((a, b) => b.c.stock - a.c.stock)[0];
    if (!l) return false;
    l.c.stock--;
  }
  return true;
}
function pay(p, cost) {
  for (const [r, n] of Object.entries(cost)) take(p, r, n);
}
// Rohstoff erhalten: auf die leerste Landschaft dieser Sorte (max. 3).
function gain(p, res, n = 1) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const l = lands(p, res).filter(o => o.c.stock < 3).sort((a, b) => a.c.stock - b.c.stock)[0];
    if (!l) break;
    l.c.stock++;
    got++;
  }
  return got;
}
// Was gilt als „daneben“ für Verdoppler, Lager und Burgküche? Experimentell alle 8 Nachbarfelder.
// Klassisch wie im Original nur links und rechts in derselben Zeile: Ein Ausbau direkt über dem Ort
// grenzt an die beiden Landschaften neben ihm. Der äußere Ausbauplatz einer Stadt grenzt an keine Landschaft.
const ROW_SIDE = [[-1, 0], [1, 0]];
const sideDirs = p => (p.classic ? ROW_SIDE : N8);
export const adjacent = (p, x, y) => around(x, y, sideDirs(p)).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => o.c);
const nearCard = (p, x, y, prop, val = true) =>
  around(x, y, sideDirs(p)).some(([a, b]) => { const c = at(p, a, b); return c && c.type === 'building' && (val === true ? !!CARDS[c.id][prop] : CARDS[c.id][prop] === val); });
const isBoosted = (p, x, y, res) => nearCard(p, x, y, 'boost', res);
export const isBoostedAt = (p, x, y, res) => isBoosted(p, x, y, res);
export const isProtected = (p, x, y) => nearCard(p, x, y, 'protect');
export const hasKitchen = (p, x, y) => nearCard(p, x, y, 'kitchen');

// Ausbauplätze eines Ortes: die 8 Nachbarfelder. Eine Stadt oder Burg hat zusätzlich je ein Feld
// über und unter ihren Ausbauten (so passen wirklich 4 bzw. 6 Karten daran).
function slotCells(p, x, y) {
  const cells = around(x, y, N8);
  const t = at(p, x, y).type;
  if (t === 'city' || t === 'castle') cells.push([x, y - 2], [x, y + 2]);
  return cells;
}
function inSlots(p, t, x, y, cls) {
  // Klassisch: Ausbauten liegen direkt über und unter dem Ort, bei einer Stadt je zwei übereinander
  if (cls && x !== t.x) return false;
  if (cls && Math.abs(y - t.y) === 1) return true;
  if (!cls && Math.abs(x - t.x) <= 1 && Math.abs(y - t.y) <= 1) return true;
  // Das Feld über bzw. unter einem Ausbau (nur Stadt und Burg)
  if ((t.c.type !== 'city' && t.c.type !== 'castle') || x !== t.x || Math.abs(y - t.y) !== 2) return false;
  const mid = at(p, x, (y + t.y) / 2);
  return !!mid && mid.type === 'building';
}
// Orte, an denen ein Ausbau auf (x, y) liegt
function townsOf(p, x, y) {
  return cellsOf(p).filter(t => isTown(t.c) && inSlots(p, { x: t.x, y: t.y, c: t.c }, x, y, p.classic));
}
// Ausbauten, die an diesem Ort liegen
function slotBuildings(p, x, y) {
  return slotCells(p, x, y).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => o.c && o.c.type === 'building');
}
const isCityLike = c => !!c && (c.type === 'city' || c.type === 'castle');
// Kirche: Ritter und Flotten an einer Stadt mit Kirche sind beim Bürgerkrieg sicher
export const churchSafe = (p, x, y) => townsOf(p, x, y).some(t => isCityLike(t.c) && slotBuildings(p, t.x, t.y).some(o => CARDS[o.c.id].church));
// Seuche: Landschaften rund um eine Stadt (die 8 Nachbarfelder; klassisch sind das die 4 schrägen)
const citiesAround = (p, x, y) => around(x, y, N8).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => isCityLike(o.c));
export const plagueSafe = (p, x, y) => buildings(p).some(o => CARDS[o.c.id].plague === 'all')
  || citiesAround(p, x, y).some(t => slotBuildings(p, t.x, t.y).some(o => CARDS[o.c.id].plague === 'city'));
export const nearCity = (p, x, y) => citiesAround(p, x, y).length > 0;
// Ausbau zurück auf die Hand nehmen. Liegt darüber noch ein Ausbau (äußerer Platz einer Stadt), rutscht er nach.
function unbuild(g, p, x, y) {
  const c = at(p, x, y);
  if (!c || c.type !== 'building') return null;
  delete p.grid[key(x, y)];
  p.hand.push(c.id);
  for (const t of cellsOf(p).filter(o => isCityLike(o.c) && o.x === x && Math.abs(o.y - y) === 1)) {
    const ox = x, oy = t.y + 2 * (y - t.y), outer = at(p, ox, oy);
    if (outer && outer.type === 'building') { p.grid[key(x, y)] = outer; delete p.grid[key(ox, oy)]; }
  }
  return c.id;
}
export const neighbors = (p, x, y) => around(x, y, N8).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => o.c);
export const slotMax = c => (c.type === 'castle' ? 6 : c.type === 'city' ? 4 : 2);
export function freeSlots(p, x, y) {
  const c = at(p, x, y);
  const used = slotCells(p, x, y).filter(([a, b]) => { const d = at(p, a, b); return d && d.type === 'building'; }).length;
  return slotMax(c) - used;
}

export function vp(g, i) {
  const p = g.players[i];
  let v = 0;
  for (const o of cellsOf(p)) {
    if (o.c.type === 'settlement') v += 1;
    if (o.c.type === 'city') v += 2;
    if (o.c.type === 'castle') v += 3;
    if (o.c.type === 'building') v += CARDS[o.c.id].vp || 0;
  }
  if (g.knightOwner === i) v++;
  if (g.millOwner === i) v++;
  if (g.dragon) v += Math.floor(g.dragon.scales[i] / 3); // 3 Drachenschuppen = 1 Siegpunkt
  return v;
}
// Titel eines Spielers (Anzahl)
export const titleCount = (g, i) => Object.values(g.titles || {}).filter(o => o === i || o === 'both').length;
// Ruhm im wachsenden Tal: Siegpunkte + Titel + Ruhm aus Funden
export const fame = (g, i) => vp(g, i) + titleCount(g, i) + (g.players[i].fame || 0);
// Gemeinsam: Punkte des Teams (Siegpunkte beider, im wachsenden Tal Ruhm) und Teamvorteile
export function teamScore(g) {
  const f = R(g).tal ? fame : vp;
  return f(g, 0) + f(g, 1) + (g.team?.knight ? 1 : 0) + (g.team?.trade ? 1 : 0);
}
// Was oben in der Leiste steht: Siegpunkte, Ruhm oder Teampunkte
export function scoreOf(g, i) { return R(g).tal ? fame(g, i) : vp(g, i); }
export function goalOf(g) {
  if (R(g).coop) return teamGoal(g);
  if (R(g).end === 'fame') return FAME_GOAL;
  if (R(g).end === 'endless') return null;
  return winTarget(g);
}

// ---------- Neues Spiel ----------
// opts.names: Namen der beiden Spieler, opts.winVp: Siegpunkte zum Gewinnen (Einstellungen),
// opts.mode: Spielart, opts.rules: Bausteine (nur Experimentell)
export function createGame(opts = {}) {
  const mode = MODES.includes(opts.mode) ? opts.mode : 'classic';
  // Klassisch gibt es keine Bausteine, nur die Wahl des Gegners (Mensch oder Computer)
  const ro = mode === 'exp' ? normRules(opts.rules)
    : { ...NO_RULES, opp: BOT_LEVELS.includes(opts.rules?.opp) ? opts.rules.opp : 'human' };
  const names = [...(opts.names || ['Spieler 1', 'Spieler 2'])];
  if (BOT_LEVELS.includes(ro.opp)) names[1] = BOTS[ro.opp].name;
  if (ro.opp === 'solo') names[1] = 'Das Tal';
  // Verdeckter Stapel und offene Auslage (5 Karten), aus der man am Zugende nachzieht
  const deck = shuffle([...DECK, ...(ro.castles ? CASTLE_DECK : [])]);
  const cardTotal = deck.length;
  const landStack = shuffle([...LAND_STACK]).map(res => ({ res, num: d6() }));

  const players = names.map((name, i) => {
    const grid = {};
    grid[key(4, 6)] = { type: 'settlement' };
    grid[key(5, 6)] = { type: 'road' };
    grid[key(6, 6)] = { type: 'settlement' };
    const res = shuffle([...RES]);
    const nums = shuffle([1, 2, 3, 4, 5, 6]);
    [[3, 5], [5, 5], [7, 5], [3, 7], [5, 7], [7, 7]].forEach(([x, y], j) => {
      grid[key(x, y)] = { type: 'land', res: res[j], num: nums[j], stock: 1 };
    });
    // picks: offene Auswahlen (z. B. „such dir einen Rohstoff aus“), die der Spieler selbst trifft,
    // sobald er am Zug ist. scout: Späher wartet auf die nächste Siedlung.
    if (ro.opp === 'solo' && i === 1) {
      // Allein: der leere Platzhalter (siehe isSolo)
      const ph = { name, grid: {}, hand: [], stacks: { road: 0, settlement: 0, city: 0, castle: 0 }, picks: [], scout: false, classic: false, ghost: true };
      if (ro.tal) Object.assign(ph, { cleared: [], camps: [], finds: [], fame: 0, campsBeaten: 0 });
      return ph;
    }
    const p = { name, grid, hand: deck.splice(0, 3), stacks: { ...SUPPLY, castle: ro.castles ? SUPPLY.castle : 0 }, picks: [], scout: false, classic: mode === 'classic' };
    if (ro.tal) Object.assign(p, { cleared: [], camps: [], finds: shuffle([...FIND_STACK]), fame: 0, campsBeaten: 0 });
    return p;
  });

  const g = {
    mode,
    cmap: [1, 2, 3].includes(opts.cmap) ? opts.cmap : 1, // Landschaft im klassischen Spiel (src/render/classicmaps.js)
    players, current: 0, day: 0, phase: 'start', winVp: opts.winVp || WIN_VP,
    landStack, deck, market: deck.splice(0, MARKET), eventDeck: shuffle([...EVENT_DECK]),
    knightOwner: null, millOwner: null, winner: null,
    pendingLand: [], pendingAt: null, scoutPick: 0,
    nextRoll: null, nextRollBy: null,
    swaps: 0, refreshed: false, gifted: false, // pro Zug: Kartentausch, neue Auslage, Geschenk
    opts: ro, cardTotal, titles: {}, newTitles: [],
  };
  if (ro.opp === 'solo') g.chronicle = [];
  if (ro.dragon !== 'off') g.dragon = { pos: 0, attacks: 0, repelled: [0, 0], scales: [0, 0] };
  if (ro.coop) { g.unrest = 0; g.team = { knight: false, trade: false }; }
  return g;
}

// Auslage wieder auf 5 Karten auffüllen
function refill(g) {
  while (g.market.length < MARKET && (g.deck.length || refillDeck(g))) g.market.push(g.deck.shift());
}
// Wachsendes Tal: Ist der Kartenstapel leer, kommt ein frischer Satz Karten dazu (Königsstatue nicht).
function refillDeck(g) {
  if (!R(g).tal || g.deck.length) return false;
  const set = [...DECK, ...(R(g).castles ? CASTLE_DECK : [])].filter(id => id !== 'denkmal');
  g.deck.push(...shuffle(set));
  g.cardTotal = (g.cardTotal || 0) + set.length;
  return true;
}

// Räuber: Wer mehr als 7 Rohstoffe hat (im Winter mehr als 5), verliert alle Wolle und alles Gold (Lager schützen)
export const robberLimit = g => (seasonOf(g) === WINTER ? 5 : 7);
// Wie in der Kartenliste: Die Rohstoffe neben einem Befestigten Lager zählen nicht mit.
// Wird es trotzdem mehr als 7, gehen alle Wolle und alles Gold verloren.
export const robberCount = p => lands(p).filter(o => !isProtected(p, o.x, o.y)).reduce((s, o) => s + o.c.stock, 0);
function robbers(g, p) {
  const cnt = robberCount(p);
  const lim = robberLimit(g);
  if (cnt <= lim) return { lost: 0, line: `${p.name} ist sicher (${cnt} Rohstoffe zählen).` };
  let lost = 0;
  lands(p).filter(o => o.c.res === 'wolle' || o.c.res === 'gold').forEach(o => { lost += o.c.stock; o.c.stock = 0; });
  stat(g, g.players.indexOf(p), 'robbed', lost);
  return { lost, line: `${p.name} hatte ${cnt} Rohstoffe und verliert ${lost} Wolle/Gold.` };
}
const coop = g => R(g).coop;
// Kleine Statistik für den Rückblick am Spielende (geerntet, an Räuber verloren, Aktionskarten, Handel)
export function stat(g, i, k, n = 1) {
  if (i < 0 || !n) return;
  g.stats ||= [{}, {}];
  g.stats[i][k] = (g.stats[i][k] || 0) + n;
}
const unrest = (g, n) => { if (coop(g)) g.unrest = Math.max(0, g.unrest + n); };

// ---------- Neuer Tag: versteckte Würfel ----------
function applyEvent(g, face) {
  const P = g.players;
  const lines = [];
  const s = seasonOf(g);
  switch (face) {
    case 1: {
      const grace = R(g).seasons ? SEASON_LEN : 4; // Schonzeit: mit Jahreszeiten der ganze erste Frühling
      if (g.day <= grace) {
        return { type: 'raeuber', icon: 'raeuber', title: 'Räuber gesichtet', text: 'Die Räuber trauen sich noch nicht ins Tal (Schonzeit).', lines };
      }
      // Gemeinsam: Die Unruhe wächst, wenn die Räuber reiche Beute machen (3 oder mehr)
      const hit = active(g).map(p => robbers(g, p)).map(r => { lines.push(r.line); return r.lost >= 3; });
      if (coop(g)) { if (hit.some(Boolean)) unrest(g, 1); lines.push(`Unruhe im Tal: ${g.unrest} von ${UNREST_MAX}.`); }
      return { type: 'raeuber', icon: 'raeuber', title: 'Räuberüberfall!', text: `Wer mehr als ${robberLimit(g)} Rohstoffe hat, verliert alle Wolle und alles Gold. Was neben einem Lager liegt, zählt nicht mit.`, lines };
    }
    case 2: {
      if (coop(g)) {
        active(g).forEach(p => p.picks.push({ kind: 'swap', n: 1, why: 'Handelsvorteil' }));
        lines.push('Ihr helft euch aus: Jeder tauscht 1 Rohstoff gegen einen anderen.');
        return { type: 'handel', icon: 'handel', title: 'Handelsvorteil', text: 'Gemeinsam handelt es sich leichter.', lines };
      }
      if (isSolo(g)) {
        // Allein: Wer die Handelsmacht hat (mindestens 3 Handelspunkte), bekommt Besuch von Händlern
        if (g.millOwner === 0) { P[0].picks.push({ kind: 'gain', n: 1, why: 'Handelsvorteil' }); lines.push('Du hast die Handelsmacht und suchst dir 1 Rohstoff aus.'); }
        else lines.push(`Du hast ${tradePoints(P[0])} Handelspunkte. Ab ${POWER_MIN} hättest du die Handelsmacht.`);
        return { type: 'handel', icon: 'handel', title: 'Handelsvorteil', text: 'Händler ziehen durchs Tal. Wer die Handelsmacht hat, sucht sich 1 Rohstoff aus.', lines };
      }
      const o = g.millOwner;
      if (o === null) lines.push('Niemand hat die Handelsmacht.');
      else {
        P[o].picks.push({ kind: 'steal', n: 1, why: 'Handelsvorteil' });
        lines.push(`${P[o].name} sucht sich 1 Rohstoff von ${P[1 - o].name} aus.`);
      }
      return { type: 'handel', icon: 'handel', title: 'Handelsvorteil', text: 'Wer die Handelsmacht hat, nimmt dem Gegner einen Rohstoff seiner Wahl ab.', lines };
    }
    case 3:
      active(g).forEach(p => p.picks.push({ kind: 'gain', n: 1, why: 'Erfolgreiches Jahr' }));
      lines.push(isSolo(g) ? 'Du suchst dir 1 Rohstoff aus.' : 'Beide suchen sich 1 Rohstoff aus.');
      return { type: 'sonne', icon: 'sonne', title: 'Erfolgreiches Jahr', text: 'Jeder sucht sich einen Rohstoff aus.', lines };
    case 4: {
      if (isSolo(g)) {
        // Allein: Du gewinnst das Turnier, wenn du mindestens einen Turnierpunkt hast
        const a = cardStat(P[0], 'tourney'), n = s === 1 ? 2 : 1, what = `${n} Rohstoff${n > 1 ? 'e' : ''}`;
        if (a > 0) { P[0].picks.push({ kind: 'gain', n, why: 'Ritterturnier' }); lines.push(`Deine Ritter siegen (${a} Turnierpunkte). Du suchst dir ${what} aus.`); }
        else lines.push('Du hast noch keinen Ritter, der antreten könnte.');
        return { type: 'turnier', icon: 'turnier', title: 'Ritterturnier', text: `Hast du mindestens 1 Turnierpunkt, gewinnst du und suchst dir ${what} aus.`, lines };
      }
      const a = cardStat(P[0], 'tourney'), b = cardStat(P[1], 'tourney');
      const who = a > b ? [0] : b > a ? [1] : [0, 1];
      const n = s === 1 ? 2 : 1; // Sommer: Turniersaison
      who.forEach(i => P[i].picks.push({ kind: 'gain', n, why: 'Ritterturnier' }));
      const what = `${n} Rohstoff${n > 1 ? 'e' : ''}`;
      lines.push(a === b ? `Gleichstand (${a}:${b}): beide suchen sich ${what} aus.` : `${P[who[0]].name} gewinnt (${a}:${b}) und sucht sich ${what} aus.`);
      return { type: 'turnier', icon: 'turnier', title: 'Ritterturnier', text: `Wer die meisten Turnierpunkte hat, sucht sich ${what} aus.`, lines };
    }
    default: {
      if (!g.eventDeck.length) g.eventDeck = shuffle([...EVENT_DECK]);
      const id = g.eventDeck.pop(), e = EVENTS[id];
      let text = e.text, hurt = false;
      switch (id) {
        case 'baumeister':
          // Jeder darf sich eine Karte aus dem Stapel aussuchen und gibt dafür eine Handkarte zurück
          active(g).forEach(p => {
            if (g.deck.length) { p.picks.push({ kind: 'master', n: 1, why: e.title, card: null }); lines.push(`${p.name} darf sich eine Karte aus dem Stapel aussuchen.`); }
          });
          if (!g.deck.length) lines.push('Der Stapel ist leer.');
          break;
        case 'buergerkrieg':
          if (coop(g) || isSolo(g)) {
            // Gemeinsam und allein gibt es keinen Gegner, der aussucht: Wer nicht sicher ist, gibt 1 Rohstoff ab
            active(g).forEach(p => {
              if (strength(p) >= 3) lines.push(`${p.name} ist sicher (Ritterstärke).`);
              else if (has(p, 'church')) lines.push(`${p.name} ist sicher (Kirche).`);
              else {
                hurt = true;
                if (!totalStock(p)) lines.push(`${p.name} hat nichts abzugeben.`);
                else { p.picks.push({ kind: 'lose', n: 1, why: e.title }); lines.push(`${p.name} gibt 1 Rohstoff ab.`); }
              }
            });
            text = 'Wer weniger als 3 Ritterstärke und keine Kirche hat, gibt 1 Rohstoff ab.';
            break;
          }
          // Jeder nimmt einen Ritter oder eine Handelsflotte zurück auf die Hand, der Gegner bestimmt welche
          P.forEach((p, k) => {
            const units = unbuildOptions(p, 'unit', true);
            if (units.length) { P[1 - k].picks.push({ kind: 'unbuild', n: 1, why: e.title, who: k, what: 'unit' }); lines.push(`${P[1 - k].name} bestimmt, welche Karte ${p.name} zurücknimmt.`); }
            else lines.push(`${p.name} hat keinen Ritter und keine Handelsflotte, die es treffen kann.`);
          });
          break;
        case 'ertrag':
          // Jede Landschaft bekommt für jedes Befestigte Lager daneben 1 Rohstoff
          active(g).forEach(p => {
            let n = 0;
            lands(p).forEach(o => {
              if (s === WINTER && (o.c.res === 'wolle' || o.c.res === 'getreide')) return; // im Winter ruhen Weiden und Äcker
              const k = adjacent(p, o.x, o.y).filter(q => q.c.type === 'building' && CARDS[q.c.id].protect).length;
              const add = Math.min(k, 3 - o.c.stock);
              o.c.stock += add; n += add;
            });
            lines.push(`${p.name}: +${n} Rohstoff${n === 1 ? '' : 'e'}`);
          });
          if (s === WINTER) text = 'Jede Landschaft bekommt für jedes Lager daneben 1 Rohstoff dazu (im Winter nicht Weiden und Äcker).';
          break;
        case 'fortschritt':
          active(g).forEach(p => {
            const n = buildings(p).filter(o => o.c.id === 'kloster' || o.c.id === 'bibliothek').length;
            if (n) p.picks.push({ kind: 'gain', n, why: e.title });
            lines.push(n ? `${p.name} sucht sich ${n} Rohstoff${n > 1 ? 'e' : ''} aus.` : `${p.name} hat kein Kloster und keine Bibliothek.`);
          });
          break;
        case 'jahreswechsel':
          g.eventDeck = shuffle([...EVENT_DECK]);
          lines.push('Alle Ereigniskarten kommen zurück in den Stapel.');
          break;
        case 'konflikt': {
          if (coop(g) || isSolo(g)) {
            active(g).forEach(p => {
              if (strength(p) >= 2 || has(p, 'moat') || !totalStock(p)) lines.push(`${p.name} ist sicher.`);
              else { p.picks.push({ kind: 'lose', n: 1, why: e.title }); lines.push(`${p.name} gibt 1 Rohstoff ab.`); }
            });
            text = 'Fremde Ritter ziehen durchs Tal. Wer weniger als 2 Ritterstärke hat, gibt 1 Rohstoff ab.';
            break;
          }
          const w = g.knightOwner;
          if (w === null) lines.push('Niemand hat die Rittermacht.');
          else if (has(P[1 - w], 'moat')) lines.push(`Der Burggraben von ${P[1 - w].name} hält stand.`);
          else if (!P[1 - w].hand.length) lines.push(`${P[1 - w].name} hat keine Handkarten.`);
          else {
            P[w].picks.push({ kind: 'discard', n: Math.min(2, P[1 - w].hand.length), why: e.title });
            lines.push(`${P[w].name} hat die Rittermacht und sucht 2 Handkarten von ${P[1 - w].name} aus.`);
          }
          break;
        }
        case 'seuche':
          // Jede Landschaft an einer Stadt verliert 1 Rohstoff (Badhaus: Land an dieser Stadt, Wasserversorgung: alles)
          active(g).forEach(p => {
            const hit = lands(p).filter(o => o.c.stock > 0 && nearCity(p, o.x, o.y));
            const safe = hit.filter(o => plagueSafe(p, o.x, o.y));
            hit.filter(o => !safe.includes(o)).forEach(o => { o.c.stock--; hurt = true; });
            const lost = hit.length - safe.length;
            lines.push(lost ? `${p.name} verliert ${lost} Rohstoff${lost > 1 ? 'e' : ''}.` : safe.length ? `${p.name} ist geschützt.` : `${p.name} verliert nichts.`);
          });
          break;
      }
      if (coop(g) && ['buergerkrieg', 'seuche'].includes(id)) {
        if (hurt) unrest(g, 1);
        lines.push(`Unruhe im Tal: ${g.unrest} von ${UNREST_MAX}.`);
      }
      return { type: 'karte', icon: e.icon, title: e.title, text, lines };
    }
  }
}

function produce(g, roll) {
  const out = [];
  const s = seasonOf(g);
  g.players.forEach((p, i) => lands(p).forEach(o => {
    if (o.c.num !== roll) return;
    let amount = isBoosted(p, o.x, o.y, o.c.res) ? 2 : 1;
    let frozen = false;
    if (s >= 0) {
      if (SEASONS[s].boost === o.c.res) amount = 2;
      if (s === WINTER && (o.c.res === 'wolle' || (o.c.res === 'getreide' && !hasKitchen(p, o.x, o.y)))) { amount = 0; frozen = true; }
    }
    const before = o.c.stock;
    o.c.stock = Math.min(3, before + amount);
    out.push({ p: i, x: o.x, y: o.y, res: o.c.res, gained: o.c.stock - before, frozen });
    stat(g, i, 'harvest', o.c.stock - before);
  }));
  return out;
}

export function startTurn(g) {
  g.day++;
  const pre = [], notes = [];
  const s = seasonOf(g);
  // Eine neue Jahreszeit beginnt
  if (s >= 0 && seasonDay(g) === 1) {
    const S = SEASONS[s];
    pre.push({ type: 'season', season: s, icon: S.icon, title: `${g.day === 1 ? 'Es ist' : 'Der'} ${S.name}${g.day === 1 ? '' : ' beginnt'}`, text: S.text, lines: [`Jahr ${yearOf(g)}`] });
  }
  // Beide Würfel fallen zugleich. Wie im Original kommt der Räuber vor der Ernte,
  // alle anderen Ereignisse erst nach der Ernte (harvestFirst).
  const face = d6(), roll = d6();
  const harvestFirst = face !== 1;
  // Hat der Spieler am Zug mit dem Alchimisten seine Ernte bestimmt, gilt ihre Zahl statt des Wurfs
  const mine = g.nextRoll !== null && (g.nextRollBy === g.current || g.nextRollBy === null);
  const fixed = mine ? { by: g.nextRollBy } : null;
  let ev = harvestFirst ? null : applyEvent(g, face);
  const produced = produce(g, mine ? g.nextRoll : roll);
  if (harvestFirst) ev = applyEvent(g, face);
  if (mine) { g.nextRoll = null; g.nextRollBy = null; }
  // Erntefest am letzten Herbsttag
  if (s === 2 && seasonDay(g) === SEASON_LEN) {
    const lines = g.players.map(p => {
      const n = Math.min(2, lands(p, 'getreide').filter(o => o.c.stock >= 3).length);
      if (n) p.picks.push({ kind: 'gain', n, why: 'Erntefest' });
      return n ? `${p.name} hat ${n} volle${n > 1 ? '' : 'n'} Acker und sucht sich ${n} Rohstoff${n > 1 ? 'e' : ''} aus.` : `${p.name} hat keinen vollen Acker.`;
    });
    notes.push({ type: 'fest', icon: 'fest', title: 'Erntefest', text: 'Für jeden vollen Acker sucht sich jeder 1 Rohstoff aus (höchstens 2).', lines });
  }
  if (g.dragon) { const d = dragonStep(g); if (d) notes.push(d); }
  if (R(g).tal) g.players.forEach((p, i) => { const n = campCheck(g, i); if (n) notes.push(n); });
  g.phase = 'action';
  updateFigures(g);
  checkTitles(g);
  checkWin(g);
  return { ev, produced, fixed, pre, notes, season: s, harvestFirst };
}

// ---------- Drache ----------
// Jeden Tag rückt der Glutwurm ein Feld weiter. Am Ende der Leiste greift er an.
function dragonStep(g) {
  const D = g.dragon;
  D.pos++;
  if (D.pos < DRAGON_TRACK) return null;
  const power = dragonPower(g);
  D.pos = 0;
  D.attacks++;
  const P = g.players, lines = [];
  const s = P.map(p => strength(p));
  const ok = s.map(v => v >= power);
  active(g).forEach((p, i) => {
    if (ok[i]) {
      D.repelled[i]++;
      p.picks.push({ kind: 'gain', n: 1, why: 'Drache abgewehrt' });
      lines.push(`${p.name} wehrt ihn ab (Stärke ${s[i]}) und sucht sich 1 Rohstoff aus.`);
      return;
    }
    if (shielded(p, 'feuer')) { lines.push(`${p.name} ist zu schwach (${s[i]}), aber die Wasserversorgung löscht das Feuer.`); }
    else {
      const l = lands(p).filter(o => o.c.stock > 0 && !isProtected(p, o.x, o.y)).sort((a, b) => b.c.stock - a.c.stock)[0];
      if (l) { const n = l.c.stock; l.c.stock = 0; lines.push(`${p.name} ist zu schwach (${s[i]}): Der Drache brennt einen ${LAND_NAME[l.c.res]} leer (−${n}).`); }
      else lines.push(`${p.name} ist zu schwach (${s[i]}), aber es gibt nichts zu verbrennen.`);
    }
    if (R(g).dragon === 'danger') {
      const b = buildings(p);
      if (b.length) {
        const o = b[Math.floor(Math.random() * b.length)];
        delete p.grid[key(o.x, o.y)];
        g.deck.push(o.c.id);
        lines.push(`Er brennt auch ${CARDS[o.c.id].name} nieder.`);
      }
    }
    unrest(g, 1);
  });
  if (coop(g)) {
    if (ok[0] && ok[1]) { unrest(g, -1); lines.push('Ihr habt ihn gemeinsam vertrieben: Die Unruhe sinkt.'); }
    lines.push(`Unruhe im Tal: ${g.unrest} von ${UNREST_MAX}.`);
  } else {
    // Wer ihn abwehrt und dabei stärker ist als der andere, bekommt eine Drachenschuppe (3 = 1 Siegpunkt)
    const w = ok[0] && s[0] > s[1] ? 0 : ok[1] && s[1] > s[0] ? 1 : null;
    if (w !== null) { D.scales[w]++; lines.push(`${P[w].name} war am stärksten und bekommt eine Drachenschuppe (${D.scales[w]}; je 3 sind 1 Siegpunkt).`); }
    chron(g, ok[0] ? `Den Glutwurm abgewehrt (Stärke ${power})` : `Der Glutwurm war zu stark (Stärke ${power})`);
  }
  return { type: 'drache', icon: 'drache', title: 'Der Glutwurm greift an!', text: `Seine Stärke ist ${power}. Wer mindestens so viel Ritterstärke hat, wehrt ihn ab.`, lines, power };
}

// ---------- Wachsendes Tal ----------
// Liegt ein Feld im bebaubaren Bereich (Lichtung oder gerodetes Gebiet)?
export function inArea(g, p, x, y) {
  if (x >= (classic(g) ? CLASSIC_X0 : 0) && y >= 0 && x < GRID && y < GRID) return true;
  if (!R(g).tal) return false;
  const [bx, by] = blockOf(x, y);
  return ringOf(bx, by) <= RINGS && p.cleared.includes(bkey(bx, by));
}
// Rechteck, in dem Felder liegen können
export function areaBounds(g, p) {
  let x0 = classic(g) ? CLASSIC_X0 : 0, y0 = 0, x1 = GRID - 1, y1 = GRID - 1;
  if (R(g).tal) for (const k of p.cleared) {
    const [bx, by] = k.split(',').map(Number);
    x0 = Math.min(x0, bx * BLOCK); y0 = Math.min(y0, by * BLOCK);
    x1 = Math.max(x1, bx * BLOCK + BLOCK - 1); y1 = Math.max(y1, by * BLOCK + BLOCK - 1);
  }
  return { x0, y0, x1, y1 };
}
// Alle Gebiete des Tals (für die Grafik): Schlüssel, Ring, Zustand
export function talBlocks(p) {
  const out = [];
  for (let by = -RINGS; by <= 2 + RINGS; by++) for (let bx = -RINGS; bx <= 2 + RINGS; bx++) {
    const r = ringOf(bx, by);
    if (!r) continue;
    const k = bkey(bx, by);
    out.push({ bx, by, k, ring: r, state: p.cleared.includes(k) ? 'clear' : p.camps.includes(k) ? 'camp' : 'wild' });
  }
  return out;
}
// Gebiete, die gerodet werden dürfen: wild, höchstens Ring 3, am Rand des eigenen Tals
// (grenzt an die Lichtung oder an ein schon gerodetes Gebiet)
export function clearableBlocks(g, i) {
  const p = g.players[i];
  if (!R(g).tal) return [];
  const open = (bx, by) => ringOf(bx, by) === 0 || p.cleared.includes(bkey(bx, by));
  return talBlocks(p).filter(b => b.state === 'wild' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open(b.bx + dx, b.by + dy)));
}
export const clearCost = ring => CLEAR_COST[ring];
// Günstigste Rodung, die gerade möglich wäre (für die Bauleiste)
export function cheapestClear(g, i) {
  const r = clearableBlocks(g, i).map(b => b.ring).sort((a, b) => a - b)[0];
  return r ? CLEAR_COST[r] : CLEAR_COST[1];
}
const blockCells = (bx, by) => {
  const out = [];
  for (let y = 0; y < BLOCK; y++) for (let x = 0; x < BLOCK; x++) out.push([bx * BLOCK + x, by * BLOCK + y]);
  return out;
};
function clearBlock(g, i, bx, by) {
  const p = g.players[i], k = bkey(bx, by);
  if (!p.finds.length) p.finds = shuffle([...FIND_STACK]);
  const find = p.finds.pop();
  const f = FINDS[find];
  const res = { find, title: f.title, text: f.text, block: k };
  if (find === 'lager') {
    p.camps.push(k);
    const beaten = campCheck(g, i);
    if (beaten) res.beaten = true;
    return res;
  }
  const lane = openBlock(g, p, k);
  if (lane) res.lane = lane;
  // Mitte des Gebiets für Hain und Riesenbaum
  const spot = blockCells(bx, by).sort((a, b) => Math.hypot(a[0] - bx * BLOCK - 1.5, a[1] - by * BLOCK - 1.5) - Math.hypot(b[0] - bx * BLOCK - 1.5, b[1] - by * BLOCK - 1.5))
    .find(([x, y]) => !at(p, x, y));
  switch (find) {
    case 'ruine': if (g.market.length) p.picks.push({ kind: 'card', n: 1, why: f.title }); break;
    case 'quelle': p.picks.push({ kind: 'fill', n: 1, why: f.title }); break;
    case 'schatz': p.picks.push({ kind: 'gain', n: 2, why: f.title }); break;
    case 'hain': if (spot) { p.grid[key(...spot)] = { type: 'land', res: 'gold', num: d6(), stock: 1 }; res.cell = spot; } break;
    case 'baum': if (spot) { p.grid[key(...spot)] = { type: 'tree' }; res.cell = spot; } p.fame = (p.fame || 0) + 1; break;
  }
  return res;
}
// Gebiet wird frei: Der Vorrat wächst mit. Führt noch kein Weg hinein, lassen die Holzfäller
// einen Weg zurück (kostenlos, auf dem Feld, das dem Fürstentum am nächsten liegt).
function openBlock(g, p, k) {
  if (!p.cleared.includes(k)) p.cleared.push(k);
  const n = p.cleared.length;
  p.stacks.road += 2;
  p.stacks.settlement += 1;
  if (n % 3 === 0) p.stacks.city += 1;
  if (n % 6 === 0 && R(g).castles) p.stacks.castle += 1;
  const [bx, by] = k.split(',').map(Number);
  const cells = blockCells(bx, by);
  const path = cellsOf(p).filter(o => PATHY.has(o.c.type));
  const reached = cells.some(([x, y]) => around(x, y, N4).some(([a, b]) => PATHY.has(at(p, a, b)?.type)));
  if (!reached && path.length) {
    const dist = ([x, y]) => Math.min(...path.map(o => Math.abs(o.x - x) + Math.abs(o.y - y)));
    const spot = cells.filter(([x, y]) => !at(p, x, y)).sort((a, b) => dist(a) - dist(b))[0];
    if (spot) { p.grid[key(...spot)] = { type: 'road' }; return spot; }
  }
  return null;
}
// Räuberlager: ab Ritterstärke 3 vertreibt man die Räuber
function campCheck(g, i) {
  const p = g.players[i];
  if (!p.camps?.length || strength(p) < 3) return null;
  const n = p.camps.length;
  for (const k of p.camps) openBlock(g, p, k);
  p.camps = [];
  p.fame += n;
  p.campsBeaten += n;
  p.picks.push({ kind: 'gain', n: 2 * n, why: 'Räuberlager besiegt' });
  chron(g, n > 1 ? `${n} Räuberlager vertrieben` : 'Ein Räuberlager vertrieben');
  return { type: 'turnier', icon: 'raeuber', title: 'Räuberlager besiegt!', text: `Die Ritter von ${p.name} vertreiben die Räuber. Das Gebiet ist frei.`, lines: [`+${n} Ruhm, ${p.name} sucht sich ${2 * n} Rohstoffe aus.`] };
}

// ---------- Titel ----------
function checkTitles(g) {
  if (!R(g).tal) return;
  for (const t of TITLES) {
    if (g.titles[t.id] !== undefined) continue;
    if (t.need === 'castles' && !R(g).castles) continue;
    if (t.need === 'dragon' && !g.dragon) continue;
    if (t.need === 'seasons' && !R(g).seasons) continue;
    const who = [0, 1].filter(i => t.test(g, g.players[i], i));
    if (!who.length) continue;
    // Schaffen es beide gleichzeitig, bekommen ihn beide
    g.titles[t.id] = t.both || who.length > 1 ? 'both' : who[0];
    g.newTitles.push({ id: t.id, who: g.titles[t.id] });
    chron(g, `Titel „${t.name}“ (${t.text})`);
  }
}
export const titleById = id => TITLES.find(t => t.id === id);

// ---------- Bauen ----------
// Der letzte freie Platz für eine Straße bleibt frei: Ausbauten und Landschaften dürfen ihn nicht
// belegen. Sonst kann man sich zubauen, das Fürstentum wächst nie mehr und die Partie endet nie
// (von der Simulation gefunden). Ein Feld belegt höchstens einen Straßenplatz, darum reicht es,
// den letzten zu schützen. (Im wachsenden Tal kann man sich zwar Platz roden, die Regel gilt trotzdem.)
export function reservedRoadSpot(g, i) {
  const p = g.players[i];
  if (!p.stacks.road || !p.stacks.settlement) return null;
  const roads = targetsRaw(g, i, { kind: 'road' });
  return roads.length === 1 ? roads[0] : null;
}
// true, wenn der Schutz gerade ein Feld für diesen Bau sperrt (für den Hinweis in der Oberfläche)
export function reserveBlocks(g, i, mode) {
  const r = reservedRoadSpot(g, i);
  return !!r && (mode.kind === 'card' || mode.kind === 'land') && targetsRaw(g, i, mode).some(([x, y]) => x === r[0] && y === r[1]);
}
export function validTargets(g, i, mode) {
  const out = targetsRaw(g, i, mode);
  if (mode.kind !== 'card' && mode.kind !== 'land') return out;
  const r = reservedRoadSpot(g, i);
  return r ? out.filter(([x, y]) => x !== r[0] || y !== r[1]) : out;
}
function targetsRaw(g, i, mode) {
  const p = g.players[i];
  if (mode.kind === 'city') return cellsOf(p).filter(o => o.c.type === 'settlement').map(o => [o.x, o.y]);
  if (mode.kind === 'castle') return R(g).castles ? cellsOf(p).filter(o => o.c.type === 'city').map(o => [o.x, o.y]) : [];
  if (mode.kind === 'clear') {
    // Alle Felder der Gebiete, die man roden darf und bezahlen kann
    const t = totals(p);
    return clearableBlocks(g, i).filter(b => Object.entries(CLEAR_COST[b.ring]).every(([r, n]) => t[r] >= n))
      .flatMap(b => blockCells(b.bx, b.by));
  }
  const out = [];
  const towns = cellsOf(p).filter(o => isTown(o.c));
  const cls = classic(g);
  const card = mode.kind === 'card' ? CARDS[p.hand[mode.idx]] : null;
  if (card && card.color === 'yellow') return [];
  const { x0, y0, x1, y1 } = areaBounds(g, p);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    if (at(p, x, y) || !inArea(g, p, x, y)) continue;
    let ok = false;
    // Klassisch: Straßen und Siedlungen nur in der einen Reihe, abwechselnd nach links und rechts
    if (cls && (mode.kind === 'road' || mode.kind === 'settlement')) {
      if (y !== ROW) continue;
      // Eine Straße nur dort, wo dahinter noch eine Siedlung Platz hat (sonst führt sie ins Nichts)
      if (mode.kind === 'road') ok = [-1, 1].some(d => isTown(at(p, x - d, y)) && inArea(g, p, x + d, y) && !at(p, x + d, y));
      else ok = [at(p, x - 1, y), at(p, x + 1, y)].some(c => c && c.type === 'road');
      if (ok) out.push([x, y]);
      continue;
    }
    const n4 = around(x, y, N4).map(([a, b]) => at(p, a, b)).filter(Boolean);
    if (mode.kind === 'road') ok = n4.some(c => PATHY.has(c.type));
    else if (mode.kind === 'settlement') ok = n4.some(c => c.type === 'road') && !around(x, y, N8).some(([a, b]) => isTown(at(p, a, b)));
    else if (mode.kind === 'land') {
      // Wie im Original: Landschaften liegen schräg an der Siedlung (oder notfalls schräg an
      // einem anderen Ort), damit gerade Plätze frei bleiben für Straßen und Ausbauten.
      if (mode.anywhere || !g.pendingAt) ok = around(x, y, DIAG).some(([a, b]) => isTown(at(p, a, b)));
      else ok = Math.abs(x - g.pendingAt[0]) === 1 && Math.abs(y - g.pendingAt[1]) === 1;
    } else if (card) {
      const fits = t => card.color === 'green' || (card.color === 'red' && t.c.type !== 'settlement') || (card.color === 'violet' && t.c.type === 'castle');
      ok = towns.some(t => fits(t) && freeSlots(p, t.x, t.y) > 0 && inSlots(p, t, x, y, cls));
    }
    if (ok) out.push([x, y]);
  }
  return out;
}

export const cardOf = (g, i, idx) => CARDS[g.players[i].hand[idx]];

// Kosten einer Karte für diesen Spieler
export function cardCost(p, id) {
  return CARDS[id].cost;
}
// x, y: bei Rodungen das Feld (die Kosten hängen vom Ring ab); ohne Feld die günstigste mögliche
export function costOf(g, i, mode, x, y) {
  if (mode.kind === 'card') return cardCost(g.players[i], g.players[i].hand[mode.idx]);
  if (mode.kind === 'clear') return x === undefined ? cheapestClear(g, i) : CLEAR_COST[Math.max(1, ringOf(...blockOf(x, y)))];
  return COST[mode.kind] || {};
}

// Ergebnis: { ok, msg }, bei Rodungen zusätzlich found (was im Gebiet lag)
export function build(g, i, mode, x, y) {
  const p = g.players[i];
  if (!validTargets(g, i, mode).some(([a, b]) => a === x && b === y)) return { ok: false, msg: 'Hier geht das nicht.' };
  const cost = costOf(g, i, mode, x, y);
  if (!canAfford(p, cost)) return { ok: false, msg: 'Dir fehlen Rohstoffe.' };
  if (['road', 'settlement', 'city', 'castle'].includes(mode.kind) && !p.stacks[mode.kind]) return { ok: false, msg: 'Dein Vorrat ist leer.' };
  pay(p, cost);
  let found = null;
  switch (mode.kind) {
    case 'road': p.grid[key(x, y)] = { type: 'road' }; p.stacks.road--; break;
    case 'settlement':
      p.grid[key(x, y)] = { type: 'settlement' }; p.stacks.settlement--;
      g.pendingAt = [x, y];
      // Wachsendes Tal: Landschaften gehen nie aus
      if (R(g).tal && g.landStack.length < 2) g.landStack.push(...shuffle([...LAND_STACK]).map(res => ({ res, num: d6() })));
      if (p.scout && g.landStack.length) {
        // Späher: der Spieler sucht sich die beiden Landschaften selbst aus (scoutTake)
        p.scout = false;
        g.pendingLand = [];
        g.scoutPick = Math.min(2, g.landStack.length);
      } else {
        g.pendingLand = g.landStack.splice(0, 2);
        if (!g.pendingLand.length) g.pendingAt = null;
      }
      break;
    case 'city': at(p, x, y).type = 'city'; p.stacks.city--; break;
    case 'castle': at(p, x, y).type = 'castle'; p.stacks.castle--; p.stacks.city++; break; // die Stadt kommt zurück in den Vorrat
    case 'land': {
      const l = g.pendingLand.shift();
      p.grid[key(x, y)] = { type: 'land', res: l.res, num: l.num, stock: 0 };
      if (!g.pendingLand.length) g.pendingAt = null;
      break;
    }
    case 'card': p.grid[key(x, y)] = { type: 'building', id: p.hand[mode.idx] }; p.hand.splice(mode.idx, 1); break;
    case 'clear': found = clearBlock(g, i, ...blockOf(x, y)); break;
  }
  if (g.chronicle) {
    const n = t => cellsOf(p).filter(o => o.c.type === t).length;
    if (mode.kind === 'settlement') chron(g, `${n('settlement') + n('city') + n('castle')}. Ort gegründet`);
    if (mode.kind === 'city') chron(g, `Eine Stadt gebaut (jetzt ${n('city')})`);
    if (mode.kind === 'castle') chron(g, `Eine Burg errichtet (jetzt ${n('castle')})`);
    if (mode.kind === 'card' && (CARDS[at(p, x, y).id].vp || 0) > 0) chron(g, `${CARDS[at(p, x, y).id].name} gebaut`);
    if (mode.kind === 'clear' && found.find !== 'leer') chron(g, `Wald gerodet: ${found.title}`);
  }
  updateFigures(g);
  checkTitles(g);
  checkWin(g);
  return { ok: true, found };
}

export function discardPendingLand(g) {
  g.landStack.push(g.pendingLand.shift());
  if (!g.pendingLand.length) g.pendingAt = null;
}

// Späher: welche Landschaften liegen noch im Stapel (Sorte → Anzahl)?
export function scoutChoices(g) {
  const n = {};
  for (const l of g.landStack) n[l.res] = (n[l.res] || 0) + 1;
  return n;
}
export function scoutTake(g, res) {
  const k = g.landStack.findIndex(l => l.res === res);
  if (!g.scoutPick || k < 0) return false;
  g.pendingLand.push(g.landStack.splice(k, 1)[0]);
  g.scoutPick = g.landStack.length ? g.scoutPick - 1 : 0;
  if (!g.scoutPick) shuffle(g.landStack);
  return true;
}

// ---------- Eigene Auswahl (Rohstoff aussuchen, wegnehmen, tauschen, Karte nehmen) ----------
// Jede Auswahl liegt beim Spieler, bis er am Zug ist. options: was gerade erlaubt ist.
// card: Karte aus der Auslage (Ruine), fill: Landschaft dieser Sorte wird voll (Quelle),
// gift: Handkarte dem Partner geben (Gemeinsam, Bote), give: dem Gegner 1 Rohstoff geben (Händler),
// unbuild: Ausbau des Spielers `who` zurück auf seine Hand (what: 'building', 'knight' oder 'unit'),
// discard: Handkarte des Gegners unter den Stapel (Konflikt), search: Stapel durchsuchen (erst Karte, dann bezahlen),
// master: Baumeister (erst Karte aus dem Stapel, dann eine Handkarte zurück)
export function unbuildOptions(p, what, church = false) {
  return buildings(p).filter(o => {
    const c = CARDS[o.c.id];
    if (what === 'knight' && !c.knight) return false;
    if (what === 'unit' && !isUnit(o.c.id)) return false;
    if (what === 'building' && isUnit(o.c.id)) return false;
    return !(church && churchSafe(p, o.x, o.y));
  }).map(o => key(o.x, o.y));
}
// Spion: Ritter, Handelsflotten und Aktionskarten
export const spyable = id => isUnit(id) || CARDS[id].color === 'yellow';
export function pickOptions(g, i) {
  const p = g.players[i], op = g.players[1 - i], pk = p.picks[0];
  if (!pk) return null;
  let options = [];
  if (pk.kind === 'gain') options = RES.filter(r => capacity(p, r) > 0);
  else if (pk.kind === 'steal') { const t = totals(op); options = RES.filter(r => t[r] > 0 && capacity(p, r) > 0); }
  else if (pk.kind === 'swap') { const t = totals(p); options = RES.filter(r => t[r] > 0 && RES.some(s => s !== r && capacity(p, s) > 0)); }
  else if (pk.kind === 'lose') { const t = totals(p); options = RES.filter(r => t[r] > 0); }
  else if (pk.kind === 'give') { const t = totals(p); options = RES.filter(r => t[r] > 0 && capacity(op, r) > 0); }
  else if (pk.kind === 'spy') options = op.hand.map((_, k) => k).filter(k => isSolo(g) || coop(g) || spyable(op.hand[k]));
  else if (pk.kind === 'card') options = g.market.map((_, k) => k);
  else if (pk.kind === 'fill') options = RES.filter(r => capacity(p, r) > 0);
  else if (pk.kind === 'gift') options = p.hand.map((_, k) => k);
  else if (pk.kind === 'unbuild') options = unbuildOptions(g.players[pk.who], pk.what, pk.why === 'Bürgerkrieg');
  else if (pk.kind === 'discard') options = op.hand.map((_, k) => k);
  else if (pk.kind === 'search') {
    if (!pk.card) options = deckKinds(g);
    else { const t = totals(p); options = RES.filter(r => t[r] > 0); }
  } else if (pk.kind === 'master') options = pk.card ? p.hand.map((_, k) => k) : deckKinds(g);
  return { ...pk, options };
}
export function resolvePick(g, i, choice) {
  const p = g.players[i], op = g.players[1 - i], pk = p.picks[0];
  const o = pickOptions(g, i);
  if (!o) return false;
  switch (pk.kind) {
    case 'gain': if (!o.options.includes(choice)) return false; gain(p, choice); break;
    case 'steal': if (!o.options.includes(choice)) return false; take(op, choice); gain(p, choice); break;
    case 'lose': if (!o.options.includes(choice)) return false; take(p, choice); break;
    case 'give': if (!o.options.includes(choice)) return false; take(p, choice); gain(op, choice); break;
    case 'swap': {
      const { give, get } = choice || {};
      if (!RES.includes(give) || !RES.includes(get) || give === get || totals(p)[give] < 1 || capacity(p, get) < 1) return false;
      take(p, give); gain(p, get);
      break;
    }
    case 'spy': if (!o.options.includes(choice)) return false; p.hand.push(op.hand.splice(choice, 1)[0]); break;
    case 'card': {
      if (g.market[choice] === undefined) return false;
      p.hand.push(g.market.splice(choice, 1)[0]);
      refill(g);
      break;
    }
    case 'fill': {
      if (!o.options.includes(choice)) return false;
      const l = lands(p, choice).sort((a, b) => a.c.stock - b.c.stock)[0];
      l.c.stock = 3;
      break;
    }
    case 'gift': if (p.hand[choice] === undefined) return false; op.hand.push(p.hand.splice(choice, 1)[0]); break;
    case 'unbuild': {
      if (!o.options.includes(choice)) return false;
      unbuild(g, g.players[pk.who], ...choice.split(',').map(Number));
      break;
    }
    case 'discard': if (op.hand[choice] === undefined) return false; g.deck.push(op.hand.splice(choice, 1)[0]); break;
    case 'search': {
      if (!o.options.includes(choice)) return false;
      if (!pk.card) pk.card = choice;
      else { take(p, choice); pk.paid.push(choice); }
      if (pk.paid.length < pk.cost) return true; // noch nicht fertig bezahlt
      g.deck.splice(g.deck.indexOf(pk.card), 1);
      p.hand.push(pk.card);
      break;
    }
    case 'master': {
      if (!o.options.includes(choice)) return false;
      if (!pk.card) {
        // Karte aus dem Stapel nehmen, danach eine Handkarte zurückgeben
        g.deck.splice(g.deck.indexOf(choice), 1);
        p.hand.push(choice);
        pk.card = choice;
        return true;
      }
      g.deck.push(p.hand.splice(choice, 1)[0]); // unter den Stapel
      break;
    }
  }
  if (--pk.n <= 0) p.picks.shift();
  updateFigures(g);
  checkTitles(g);
  checkWin(g);
  return true;
}
// Auswahl überspringen. Stapel durchsuchen: Bezahltes kommt zurück. Baumeister: die genommene Karte geht zurück.
export const skipPick = (g, i) => {
  const p = g.players[i], pk = p.picks.shift();
  if (pk?.kind === 'search') pk.paid.forEach(r => gain(p, r));
  if (pk?.kind === 'master' && pk.card) {
    const k = p.hand.lastIndexOf(pk.card);
    if (k >= 0) g.deck.push(p.hand.splice(k, 1)[0]);
  }
  if (pk) { updateFigures(g); checkWin(g); }
};

// ---------- Aktionskarten (gelb): kostenlos ausspielen, danach zurück unter den Stapel ----------
// Gegeneinander sind Bischof und Kräuterhexe Abwehrkarten: Sie wirken von selbst, wenn der Gegner
// Raubzug/Feuerteufel bzw. den Schwarzen Ritter spielt. Allein und gemeinsam spielt man sie normal aus.
const vsMode = g => !coop(g) && !isSolo(g);
const isGuard = (g, c) => vsMode(g) && !!c.guard;
export function canPlayAction(g, i, idx) {
  const p = g.players[i], op = g.players[1 - i], c = CARDS[p.hand[idx]];
  if (!c || c.color !== 'yellow' || !canAfford(p, c.cost) || isGuard(g, c)) return false;
  switch (c.action) {
    case 'stars': return g.nextRoll === null && lands(p).length > 0;
    case 'swap': return totalStock(p) > 0;
    case 'herbs': return lands(p).some(o => o.c.stock === 0);
    case 'scout': return !p.scout && p.stacks.settlement > 0 && g.landStack.length > 0;
    case 'spy': return isSolo(g) ? g.market.length > 0 : coop(g) ? p.hand.length > 1 : op.hand.some(spyable);
    case 'bishop': case 'fire': case 'trader': case 'raid': case 'duel': return true;
  }
  return false;
}
// Warum geht die Karte gerade nicht? (für die Meldung in der Oberfläche)
export function actionBlocker(g, i, idx) {
  const p = g.players[i], c = CARDS[p.hand[idx]];
  if (isGuard(g, c)) return c.guard === 'bishop' ? 'Der Bischof wirkt von selbst, wenn dein Gegner Raubzug oder Feuerteufel spielt.' : 'Die Kräuterhexe wirkt von selbst, wenn dein Gegner den Schwarzen Ritter spielt.';
  if (!canAfford(p, c.cost)) return 'Dir fehlen Rohstoffe dafür.';
  switch (c.action) {
    case 'stars': return g.nextRoll !== null ? 'Die nächste Ernte ist schon bestimmt.' : 'Du hast keine Landschaft.';
    case 'swap': return 'Du hast keine Rohstoffe zum Tauschen.';
    case 'herbs': return 'Keine deiner Landschaften ist leer.';
    case 'scout': return p.scout ? 'Dein Kundschafter ist schon unterwegs.' : !p.stacks.settlement ? 'Du hast keine Siedlung mehr im Vorrat.' : 'Es gibt keine neuen Landschaften mehr.';
    case 'spy': return isSolo(g) ? 'Die Auslage ist leer.' : coop(g) ? 'Du hast keine andere Karte, die der Bote bringen könnte.' : 'Dein Gegner hat keinen Ritter, keine Flotte und keine Aktionskarte auf der Hand.';
  }
  return '';
}
// Was eine Aktionskarte allein oder gemeinsam anders macht (für das Fenster)
export function actionInfo(g, id) {
  const c = CARDS[id];
  if (isSolo(g)) {
    switch (c.action) {
      case 'spy': return 'Allein im Tal: Der Spion bringt dir eine Karte deiner Wahl aus der Auslage.';
      case 'raid': return 'Allein im Tal: Du überfällst ein Räubernest und suchst dir 2 Rohstoffe aus.';
      case 'duel': return 'Allein im Tal: Deine Ritter stellen einen fremden Ritter. Mit mindestens 1 Ritterstärke gewinnst du und suchst dir 2 Rohstoffe aus, sonst 1.';
      case 'fire': return 'Allein im Tal: Der Feuerteufel brennt Gestrüpp ab. Eine deiner leeren Landschaften bekommt 1 Rohstoff, dazu suchst du dir 1 Rohstoff aus.';
      case 'bishop': return 'Allein im Tal: Der Bischof segnet dein Fürstentum. Du suchst dir 1 Rohstoff aus.';
      case 'trader': return 'Allein im Tal: Ein Händler kommt vorbei. Du suchst dir 1 Rohstoff aus.';
      case 'herbs': return 'Allein im Tal: Bis zu 3 deiner leeren Landschaften bekommen je 1 Rohstoff.';
    }
    return c.info;
  }
  if (!coop(g)) return c.info;
  switch (c.action) {
    case 'spy': return 'Gemeinsam wird der Spion zum Boten: Du gibst deinem Partner eine deiner Handkarten.';
    case 'raid': case 'duel': return 'Gemeinsam ziehst du gegen die Räuber im Tal: Die Unruhe sinkt um 1.';
    case 'fire': return 'Gemeinsam vertreibt das Feuer die Räuber aus dem Wald: Die Unruhe sinkt um 1.';
    case 'bishop': return 'Gemeinsam segnet der Bischof das Tal: Du suchst dir 2 Rohstoffe aus.';
    case 'trader': return 'Gemeinsam: Ein Händler kommt vorbei. Du suchst dir 1 Rohstoff aus.';
    case 'herbs': return 'Gemeinsam: Bis zu 3 deiner leeren Landschaften bekommen je 1 Rohstoff.';
  }
  return c.info;
}
// Alchimist: tippbar sind alle eigenen Landschaften
export const actionTargets = (g, i) => lands(g.players[i]).map(o => [o.x, o.y]);

// Abwehrkarte des Gegners (Bischof, Kräuterhexe) von seiner Hand nehmen und unter den Stapel legen
function useGuard(g, op, guard) {
  const k = op.hand.findIndex(id => CARDS[id].guard === guard);
  if (k < 0) return null;
  const id = op.hand.splice(k, 1)[0];
  g.deck.push(id);
  return CARDS[id].name;
}

// Ergebnis: { ok, msg, roll } – msg beschreibt, was passiert ist (für die Meldung), roll: der Würfel (falls gewürfelt)
export function playAction(g, i, idx, target) {
  if (!canPlayAction(g, i, idx)) return { ok: false, msg: actionBlocker(g, i, idx) || 'Das geht gerade nicht.' };
  const p = g.players[i], op = g.players[1 - i], id = p.hand[idx], c = CARDS[id];
  let land = null, msg = '', roll;
  if (c.action === 'stars') {
    land = target && at(p, target[0], target[1]);
    if (!land || land.type !== 'land') return { ok: false, msg: 'Tippe eine deiner Landschaften.' };
  }
  pay(p, c.cost);
  p.hand.splice(idx, 1);
  g.deck.push(id);
  stat(g, i, 'actions');
  const herbs = () => {
    const t = totals(p);
    const empty = lands(p).filter(o => o.c.stock === 0).sort((a, b) => t[a.c.res] - t[b.c.res]).slice(0, 3);
    empty.forEach(o => { o.c.stock = 1; });
    return `Die Kräuterhexe lässt ${empty.length} Landschaft${empty.length > 1 ? 'en' : ''} wieder tragen.`;
  };
  if (coop(g) && ['spy', 'raid', 'duel', 'fire', 'bishop', 'trader', 'herbs'].includes(c.action)) {
    if (c.action === 'spy') { p.picks.push({ kind: 'gift', n: 1, why: 'Bote' }); msg = `Welche Karte soll der Bote zu ${op.name} bringen?`; }
    else if (c.action === 'bishop') { p.picks.push({ kind: 'gain', n: 2, why: c.name }); msg = 'Der Bischof segnet das Tal.'; }
    else if (c.action === 'trader') { p.picks.push({ kind: 'gain', n: 1, why: c.name }); msg = 'Ein Händler kommt vorbei.'; }
    else if (c.action === 'herbs') msg = herbs();
    else { unrest(g, -1); msg = `Die Räuber fliehen aus dem Tal. Unruhe: ${g.unrest} von ${UNREST_MAX}.`; }
    updateFigures(g);
    checkWin(g);
    return { ok: true, msg };
  }
  if (isSolo(g) && ['spy', 'raid', 'duel', 'fire', 'bishop', 'trader', 'herbs'].includes(c.action)) {
    // Allein: Karten gegen den Gegner wirken gegen die Wildnis und bringen dir etwas
    if (c.action === 'spy') { p.picks.push({ kind: 'card', n: 1, why: c.name }); msg = 'Der Spion bringt dir eine Karte aus der Auslage.'; }
    else if (c.action === 'raid') { p.picks.push({ kind: 'gain', n: 2, why: c.name }); msg = 'Du hebst ein Räubernest aus.'; }
    else if (c.action === 'duel') {
      const win = strength(p) >= 1;
      p.picks.push({ kind: 'gain', n: win ? 2 : 1, why: c.name });
      msg = win ? 'Deine Ritter siegen über den Schwarzen Ritter.' : 'Ohne Ritter reicht es nur für einen kleinen Lohn.';
    } else if (c.action === 'fire') {
      const l = lands(p).filter(o => o.c.stock === 0)[0];
      if (l) l.c.stock = 1;
      p.picks.push({ kind: 'gain', n: 1, why: c.name });
      msg = l ? 'Das Feuer macht Platz: Eine leere Landschaft trägt wieder.' : 'Das Feuer brennt altes Gestrüpp ab.';
    } else if (c.action === 'herbs') msg = herbs();
    else { p.picks.push({ kind: 'gain', n: 1, why: c.name }); msg = c.action === 'trader' ? 'Ein Händler kommt vorbei.' : 'Der Bischof segnet dein Fürstentum.'; }
    updateFigures(g);
    return { ok: true, msg };
  }
  // Würfelkarten: bei 1 bis 5 gewinnst du, bei 6 dein Gegner. Hat er die passende Abwehrkarte, gewinnst du nur bei 1 und 2.
  const duelRoll = guard => {
    roll = d6();
    const used = useGuard(g, op, guard);
    const win = roll <= (used ? 2 : 5);
    return { win, pre: `Gewürfelt: ${roll}.${used ? ` ${op.name} setzt ${used === 'Bischof' ? 'den Bischof' : 'die Kräuterhexe'} ein.` : ''}` };
  };
  switch (c.action) {
    case 'stars': g.nextRoll = land.num; g.nextRollBy = i; msg = 'Der Alchimist hat gesprochen: Zu Beginn deines nächsten Zugs erntet diese Zahl.'; break;
    case 'swap': p.picks.push({ kind: 'swap', n: 2, why: c.name }); break;
    case 'trader':
      p.picks.push({ kind: 'steal', n: 2, why: c.name }, { kind: 'give', n: 1, why: c.name });
      msg = `Nimm ${op.name} 2 Rohstoffe weg und gib 1 zurück.`;
      break;
    case 'scout': p.scout = true; msg = 'Dein Kundschafter zieht los: Bei deiner nächsten Siedlung wählst du die Landschaften.'; break;
    case 'spy': p.picks.push({ kind: 'spy', n: 1, why: c.name }); break;
    case 'fire': {
      const r = duelRoll('bishop');
      if (r.win) {
        if (unbuildOptions(op, 'building').length) { p.picks.push({ kind: 'unbuild', n: 1, why: c.name, who: 1 - i, what: 'building' }); msg = `${r.pre} Such dir ein Gebäude von ${op.name} aus.`; }
        else msg = `${r.pre} ${op.name} hat kein Gebäude.`;
      } else if (unbuildOptions(p, 'building').length) {
        op.picks.push({ kind: 'unbuild', n: 1, why: c.name, who: i, what: 'building' });
        msg = `${r.pre} Das Feuer schlägt zurück: ${op.name} sucht sich in seinem Zug eines deiner Gebäude aus.`;
      } else msg = `${r.pre} Das Feuer schlägt zurück, aber du hast kein Gebäude.`;
      break;
    }
    case 'raid': {
      const r = duelRoll('bishop');
      if (r.win) { p.picks.push({ kind: 'steal', n: 2, why: c.name }); msg = `${r.pre} Du nimmst ${op.name} 2 Rohstoffe weg.`; }
      else { op.picks.push({ kind: 'steal', n: 2, why: c.name }); msg = `${r.pre} Der Raubzug misslingt: ${op.name} nimmt dir in seinem Zug 2 Rohstoffe weg.`; }
      break;
    }
    case 'duel': {
      const r = duelRoll('herbs');
      if (r.win) {
        if (has(op, 'moat')) msg = `${r.pre} Aber der Burggraben von ${op.name} hält stand.`;
        else if (unbuildOptions(op, 'knight').length) { p.picks.push({ kind: 'unbuild', n: 1, why: c.name, who: 1 - i, what: 'knight' }); msg = `${r.pre} Such dir einen Ritter von ${op.name} aus.`; }
        else msg = `${r.pre} ${op.name} hat keinen Ritter.`;
      } else if (has(p, 'moat')) msg = `${r.pre} Der Schwarze Ritter verliert, aber dein Burggraben hält stand.`;
      else if (unbuildOptions(p, 'knight').length) {
        op.picks.push({ kind: 'unbuild', n: 1, why: c.name, who: i, what: 'knight' });
        msg = `${r.pre} Der Schwarze Ritter verliert: ${op.name} sucht sich in seinem Zug einen deiner Ritter aus.`;
      } else msg = `${r.pre} Der Schwarze Ritter verliert, aber du hast keinen Ritter.`;
      break;
    }
  }
  updateFigures(g);
  checkWin(g);
  return { ok: true, msg, roll };
}

// ---------- Handel und Karten ----------
// Wie viele gleiche Rohstoffe gibt man für 1 beliebigen? Normal 3, mit Handelsflotte 2, Gold mit Münzgießerei 1.
export function tradeRate(g, i, give) {
  const p = g.players[i];
  if (give === 'gold' && has(p, 'mint')) return 1;
  return fleetOf(p, give) ? 2 : 3;
}
export function bankTrade(g, give, get) {
  const p = g.players[g.current];
  const rate = tradeRate(g, g.current, give);
  if (give === get || totals(p)[give] < rate || capacity(p, get) < 1) return false;
  take(p, give, rate);
  gain(p, get, 1);
  stat(g, g.current, 'trades');
  return true;
}
// ---------- Handel zwischen den Spielern ----------
// Wer am Zug ist, bietet dem anderen Rohstoffe an (give) und wünscht sich andere dafür (get),
// z. B. { holz: 2 } gegen { erz: 1 }. Der andere sagt Ja oder Nein. Das Angebot liegt im Spielstand
// (g.offer), damit es online auf dem anderen Gerät erscheint. Es gibt kein Limit pro Zug.
export const OFFER_MAX = 4; // höchstens so viele Rohstoffe auf jeder Seite
const resSum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
const cleanRes = o => Object.fromEntries(RES.filter(r => (o?.[r] | 0) > 0).map(r => [r, Math.min(OFFER_MAX, o[r] | 0)]));
export const canDeal = g => !isSolo(g) && g.phase === 'action' && g.winner === null;
// Ist ein Angebot von i an den anderen gültig? Gibt den Grund zurück, warum nicht (sonst '').
export function offerProblem(g, i, give, get) {
  const p = g.players[i], q = g.players[1 - i], tp = totals(p), tq = totals(q);
  give = cleanRes(give); get = cleanRes(get);
  if (!resSum(give) || !resSum(get)) return 'Wähle aus, was du gibst und was du dafür möchtest.';
  if (resSum(give) > OFFER_MAX || resSum(get) > OFFER_MAX) return `Höchstens ${OFFER_MAX} Rohstoffe auf jeder Seite.`;
  if (RES.some(r => give[r] && get[r])) return 'Du kannst nicht denselben Rohstoff geben und bekommen.';
  if (RES.some(r => (give[r] || 0) > tp[r])) return 'So viel hast du nicht.';
  if (RES.some(r => (get[r] || 0) > tq[r])) return `So viel hat ${q.name} nicht.`;
  if (RES.some(r => (get[r] || 0) > capacity(p, r))) return 'Dafür hast du keinen Platz auf deinen Landschaften.';
  if (RES.some(r => (give[r] || 0) > capacity(q, r))) return `Dafür hat ${q.name} keinen Platz auf den Landschaften.`;
  return '';
}
export function makeOffer(g, give, get) {
  const i = g.current;
  if (!canDeal(g) || g.offer || offerProblem(g, i, give, get)) return false;
  g.offer = { from: i, give: cleanRes(give), get: cleanRes(get), n: (g.offerN = (g.offerN || 0) + 1) };
  return true;
}
// Der andere antwortet. Ja: Die Rohstoffe wechseln den Besitzer (wenn es noch geht).
export function answerOffer(g, yes) {
  const o = g.offer;
  if (!o) return null;
  g.offer = null;
  const ok = yes && !offerProblem(g, o.from, o.give, o.get);
  if (ok) {
    const p = g.players[o.from], q = g.players[1 - o.from];
    for (const [r, n] of Object.entries(o.give)) { take(p, r, n); gain(q, r, n); }
    for (const [r, n] of Object.entries(o.get)) { take(q, r, n); gain(p, r, n); }
    stat(g, o.from, 'deals'); stat(g, 1 - o.from, 'deals');
    updateFigures(g);
  }
  g.lastOffer = { ...o, yes: !!yes, done: ok };
  return g.lastOffer;
}

// Gemeinsam: einmal pro Zug dem Partner 1 Rohstoff schicken
export function canGift(g, res) {
  const p = g.players[g.current], op = g.players[1 - g.current];
  return coop(g) && !g.gifted && (!res || (totals(p)[res] > 0 && capacity(op, res) > 0));
}
export function giftRes(g, res) {
  if (!canGift(g, res)) return false;
  take(g.players[g.current], res);
  gain(g.players[1 - g.current], res);
  g.gifted = true;
  return true;
}

// Am Zugende bis zum Handkartenlimit aus der offenen Auslage nachziehen
export function needsDraw(g) {
  const p = g.players[g.current];
  return p.hand.length < handLimit(p) && g.market.length > 0;
}
export function drawFrom(g, mi) {
  const id = g.market[mi];
  if (id === undefined) return null;
  g.market.splice(mi, 1);
  g.players[g.current].hand.push(id);
  // Die Lücke füllt sich an derselben Stelle mit der obersten Karte des Stapels
  if (g.deck.length || refillDeck(g)) g.market.splice(mi, 0, g.deck.shift());
  return id;
}
// Einmal pro Zug: für 1 Gold kommen 5 neue Karten in die Auslage
export function canRefresh(g, i) {
  return !g.refreshed && totals(g.players[i]).gold >= 1 && g.deck.length > 0;
}
export function refreshMarket(g) {
  if (!canRefresh(g, g.current)) return false;
  take(g.players[g.current], 'gold');
  g.deck.push(...g.market);
  g.market = [];
  refill(g);
  g.refreshed = true;
  return true;
}

// Stapel durchsuchen: beim Nachziehen für 2 Rohstoffe (je Rathaus 1 weniger) eine beliebige Karte aus dem Stapel
export const SEARCH_COST = 2;
export const searchCost = (g, i) => Math.max(0, SEARCH_COST - countOf(g.players[i], 'townhall'));
export function canSearch(g, i) {
  return needsDraw(g) && g.current === i && g.deck.length > 0 && totalStock(g.players[i]) >= searchCost(g, i) && !g.players[i].picks.length;
}
export function startSearch(g) {
  const i = g.current;
  if (!canSearch(g, i)) return false;
  g.players[i].picks.push({ kind: 'search', n: 1, why: 'Stapel durchsuchen', cost: searchCost(g, i), paid: [], card: null });
  return true;
}
// Verschiedene Karten im Stapel (jede Sorte einmal, für die Auswahl)
export const deckKinds = g => [...new Set(g.deck)];

// Eine Handkarte gegen eine Karte der Auslage tauschen (einmal pro Zug)
export const swapLimit = (g, i) => 1;
export function canSwap(g, i) {
  return g.swaps < swapLimit(g, i) && g.players[i].hand.length > 0 && g.market.length > 0;
}
export function swapCard(g, idx, mi) {
  const p = g.players[g.current];
  if (!canSwap(g, g.current) || g.market[mi] === undefined || p.hand[idx] === undefined) return null;
  const out = p.hand.splice(idx, 1)[0];
  const got = g.market[mi];
  g.market[mi] = out;   // die abgegebene Karte liegt jetzt offen in der Auslage
  p.hand.push(got);
  g.swaps++;
  return got;
}

export function endTurn(g) {
  if (!isSolo(g)) g.current = 1 - g.current; // allein bleibt man immer am Zug
  g.phase = 'start';
  g.swaps = 0; g.refreshed = false; g.gifted = false;
  g.offer = null; g.lastOffer = null;
}

function updateFigures(g) {
  const [a, b] = g.players;
  const s0 = strength(a), s1 = strength(b);
  const t0 = tradePoints(a), t1 = tradePoints(b);
  if (coop(g)) {
    // Gemeinsam zählen Ritter- und Handelsmacht zusammen (mindestens 6 für je 1 Teampunkt)
    g.knightOwner = null; g.millOwner = null;
    g.team = { knight: s0 + s1 >= 6, trade: t0 + t1 >= 6 };
    return;
  }
  // Rittermacht und Handelsmacht: mehr als der andere und mindestens 3. Wie im Original bleibt sie bei
  // Gleichstand beim bisherigen Besitzer; erst wer mehr hat, nimmt sie ihm ab.
  g.knightOwner = powerOwner(g.knightOwner, s0, s1);
  g.millOwner = powerOwner(g.millOwner, t0, t1);
}
function powerOwner(owner, a, b) {
  if (a > b && a >= POWER_MIN) return 0;
  if (b > a && b >= POWER_MIN) return 1;
  if (a === b && owner !== null && a >= POWER_MIN) return owner;
  return null;
}

// Siegpunkte zum Gewinnen (in den Einstellungen wählbar, sonst 12)
export const winTarget = g => g.winVp || WIN_VP;

// Sieger: 0 oder 1; gemeinsam: -1 = gewonnen, -2 = verloren (Unruhe)
export const TEAM_WIN = -1, TEAM_LOST = -2;
function checkWin(g) {
  const ro = R(g);
  if (ro.coop) {
    if (g.unrest >= UNREST_MAX) { g.winner = TEAM_LOST; g.phase = 'over'; }
    else if (teamScore(g) >= teamGoal(g)) { g.winner = TEAM_WIN; g.phase = 'over'; }
    return;
  }
  if (ro.end === 'endless') return;
  for (let i = 0; i < 2; i++) {
    const done = ro.end === 'fame' ? fame(g, i) >= FAME_GOAL : vp(g, i) >= winTarget(g);
    if (done) { g.winner = i; g.phase = 'over'; return; }
  }
}
