// Der Fürstenhof: eigener Spielmodus (Aufbau in Tagen mit echter Uhrzeit, siehe INCREMENTAL.md).
// Nur Regeln, ohne Grafik und ohne DOM. Der Spielstand h ist ein einfaches Objekt (wird so gespeichert).
//
// Die Zeit läuft nur, solange gespielt wird (kein Ertrag, während die App zu ist).
// Ein Tag geht von 6 Uhr bis 2 Uhr nachts. h.clock zählt die Minuten ab 6 Uhr.
// Von 8 bis 18 Uhr arbeiten die Einwohner. In der Nacht (endDay) wird gegessen,
// der Marktkarren verkauft, Werkzeug verteilt, und neue Einwohner ziehen zu.
//
// Felder im Raster (20 × 20, offen sind am Anfang 14 × 14, siehe hofland.js):
//   { type: 'land', res, out, alt }         Landschaft. out = { Ware: Menge }, der Stapel vor dem Feld. alt = liefert ihre zweite Ware (LAND_ALT)
//   { type: 'settlement' | 'city' }         Siedlung (5 Wohnplätze) oder Stadt (10). Hier wird nur gewohnt, abgegeben wird im Lager (building 'lager').
//   { type: 'road' }                        Straße (Wege sind hier halb so lang)
//   { type: 'water', up, neu, bridge, road, rad, t }  ein Feld vom großen Fluss (siehe hoffluss.js)
// h.bach = { 'b3,4': { up, neu, t } } die Bäche in den Lücken zwischen den Feldern (siehe hoffluss.js)
//   { type: 'building', id, lvl, in, out, make, plan, add }  Gebäude, Ausbaustufe 1 bis 5. Werkstätten: in = Zutaten, out = Stapel,
//                                           make = Rezept, das gerade läuft, plan = Produktionsliste [{ i, on, max }], add = Anbau (ADDONS)
//   { type: 'find', id, fix }               Fund aus einem gerodeten Waldstück (siehe hofland.js)
//   { type: 'deko', id }                    Festschmuck (siehe hoffest.js)
// An jedem Feld können noch stehen: schwung = heute mit drei Sternen mitgeholfen (alle arbeiten dort schneller bis zum Abend), heute = { Ware: Menge }, heute gebaut und so viel bezahlt (bis zum Abend gibt es alles zurück), umzug = heute versetzt
// h.licht = abends Kerzen anzünden (Werkstätten arbeiten bis 20 Uhr), f.late = heute Abend arbeitet er weiter, f.laterne = Träger mit Laterne, f.stiefel = so viele Tage halten seine Filzstiefel
// An der Schreibstube steht noch brille = so viele Gelehrte haben eine Brille. lob = so viele Tage strengt sich eine Werkstatt besonders an (Streit unter Nachbarn)
// h.siegel = { g, d } der Prüfer des Königs hat diese Ware gelobt (doppelter Preis, noch d Tage), h.gunst = Gunst des Königs (0 bis 5 Herzen)
// h.tech, h.wahl, h.chronik, h.wissen: der Forschungsbaum (siehe hofbaum.js)
// h.hist = { n, made, used, sold, taler, spent, folk } die letzten Tage für die Kurven im Warenbuch (Listen, der letzte Eintrag ist gestern)
// h.floss = [{ g, n, a, b, way, t, klein }] die Flöße und Kähne: Ware, Menge, Start, Ziel, Wasser dazwischen, Minuten seit dem Ablegen, klein = Kahn auf einem Bach mit 1 oder 2 Körben
// h.q = { Ware: 0 bis 100 } die Güte der Waren im Tal, h.schatz = so viele Schatztruhen stehen im Vorrat
//
// Einwohner (h.folk). Jeder hat höchstens eine Aufgabe (job):
//   'both'   Arbeiten und Tragen: arbeitet bei at, bringt jeden Korb selbst nach to (holt in einer Werkstatt auch die Zutaten aus dem Vorrat)
//   'work'   Nur Arbeiten: bleibt bei at, die Körbe stapeln sich dort
//   'carry'  Nur Tragen: läuft zwischen at und to hin und her
//   null     hat nichts zu tun (oder rodet gerade, dann steht es in f.rode, siehe hofland.js)
// at und to sind Felder ('x,y') oder 'store' (das nächste Lager, alle Lager zusammen sind ein gemeinsamer Vorrat).
// s = was er gerade tut: 'work', 'go' (unterwegs), 'drop' (abgeben), 'take' (aufladen), 'fetch' (Zutaten holen), 'unpack' (Zutaten hinlegen)
// p = Fortschritt des Korbs, batch = verarbeitete Menge, bm = Rezept dazu, used = dafür genommene Zutaten, load = was er trägt,
// why = warum es gerade nicht weitergeht, wagen = hat eine Kutsche (hilft nur beim Tragen), ritter = zum Ritter geschlagen
// Können: talent = Beruf, der ihm liegt, xp = { Beruf: Arbeitsminuten } (daraus ergibt sich die Stufe), trait = Eigenschaft (TRAITS),
// skill = { Beruf: [Wahl auf Stufe 5, Wahl auf Stufe 10] } mit 0, 1 oder null (noch nicht gewählt), acc = angesammelte Anteile für doppelte und geschenkte Körbe
import {
  RES, RAW, ALL, GOODS, LUXURY, SHOP, shopItem, PRICE, BASKET_MIN, BASKET, MAX_WORKERS, DEEDS, HELP_BASKETS, BASE_CAP, STORE, HOMES,
  LEVEL_MAX, GOALS, DAY_MIN, WORK_FROM, WORK_TO, FIRST_CLOCK, DAY_START,
  SEASON_DAYS, SEASON_MULT, SEASON_EAT, EVENING, BOOT_WALK, BOOT_DAYS, MET_BEER, BOOK_WISSEN, PAPER_WISSEN, GLASSES_WISSEN, WHEEL, MILLS, DRIVEN, BY_HAND, WHEEL_COST, SEIFE_FOR, SEIFE_TEMPO, BACH_RAFT, BACH_GAP, LAUTEN,
  FORK_FOLK, FORK_GUEST, FORK_RAFT, FORK_LOAD, FORK_TOOL, GOAL_WISSEN, RANK_WISSEN, CHRONIK, TEE, STREIT_TEMPO, STREIT_DAYS, SIEGEL_DAYS, SIEGEL_PRICE,
  GESELL_LEVEL, GESELL_COST, GESELL_WISSEN, FAMILIE_LEVEL, GUNST_MAX, GUNST_START, GUNST_GOOD, GUNST_PAY, GUNST_BAD, RECIPES, PUB_BEER, PUB_BEDS, WALK, CARRY, STACK, BIN,
  FOODS, FOOD_TEMPO, TOOLS, TOOL_TEMPO, TOOL_DAYS, STATUE_TEMPO, GROUPS, NAMES, CITY_COST, LEVEL_STUFF,
  MARKET_BONUS, BATH_TEMPO, HALL_BONUS, DOM_TEMPO, DOM_MOVE, RANKS, WISH_FROM, WISH_DAYS, WISH_PAUSE, WISH_PAY, CARRY_PLUS,
  SAT, SAT_DROP, SAT_MIN, SAT_BACK, TREND, SEASON_PRICE, EVENT_FROM, CHEER_DAYS, CHEER_TEMPO, ILL_TEMPO, MUD,
  isTech, nodeOf, WISSEN, KINDS, TRADE, XP_LEVELS, LEVEL_TEMPO, MASTER, PICK_AT, TALENT_START, TALENT_LEARN, MASTER_LEARN, RELEARN, SKILLS, TRAITS,
  LAND_ALT, MADE_IN, LIMITS, ADD_FROM, ADDONS, ADD_COST, ADD_TIME, ADD_USE, ADD_GUETE, GUETE_LEVEL, GUETE_IN, GUETE_PRICE, GUETE_DAYS, GUETE_NAME, ZUNFT_GUETE, FOOD_NEED, PINS, PINS_QUIET, QUIET_FROM, QUIET_WALK,
  DIG, BRIDGE, WADE, RAFT, RAFT_MIN, RAFT_GAP, RAFT_KEEP, RAFT_REST, RAFT_LOAD, MOVE_MAX, MOVE_COST, MOVE_MIN, GOALS_OPEN, HIST_DAYS,
  GRID, CLEAR_RANK, KLOSTER_WISSEN, SCHWUNG, DEKO, DEKO_TEMPO, FESTE,
  MEISTER, KEEP_USED, WAGEN, SCHATZ_CAP, SCHATZ_MAX, BAND_POP, LOOT, CLOCK_MIN, WISH_PAY_KUTSCHE, KING_TEMPO, CRAFTS,
} from '../data/hof.js';
import { isRoad, route, trails, planks, along, GATE } from './hofwege.js';
import {
  SOURCE, BRIDGE_ROW, isWater, waterMap, atWater, floatWay, downFrom, upFrom, digBlock, digPlan, digCost, digCount, digNext, digEndsWell, digStarts, isEnd, fillGain, bridgeBlock, bridgeDir,
  isBach, bachKey, waterPos, waterAt, narrow, bachBlock, bachPlan, bachStarts, bachCount, bachNext, wheelBlock,
} from './hoffluss.js';

import { isOpen, clearTick, clearNeeds, findPlus, hasFind, towerOk } from './hofland.js';
import { newFest, festNight, festNeeds, festToday } from './hoffest.js';
import { chose, known, nodeVisible, recipesOf, trendSize, forkPrice, forkGuete, gainWissen } from './hofbaum.js';

export { GRID };
export const HOF_VERSION = 14;
const STUBE_AUSGLEICH = 30;   // (so viel Wissen nachträglich, siehe toV12)
export const key = (x, y) => `${x},${y}`;
export const unkey = k => k.split(',').map(Number);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
const isTown = c => !!c && (c.type === 'settlement' || c.type === 'city');
const zero = () => Object.fromEntries(ALL.map(r => [r, 0]));
// Zufall mit Gedächtnis (h.seed): Neu laden ändert nichts an dem, was kommt, und die Simulation spielt immer gleich
export function rand(h) { h.seed = (Math.imul(h.seed, 1664525) + 1013904223) >>> 0; return h.seed / 4294967296; }
export const pickOne = (h, a) => a[Math.floor(rand(h) * a.length)];
// Was ab Fassung 4 dazukam (Ränge, Preise, Ereignisse)
const fresh4 = () => ({
  seed: Math.floor(Math.random() * 4294967296),
  rank: 0, given: {},            // Rang (Nummer in RANKS) und was für seine Aufträge schon geliefert ist: { Auftrag: { Ware: Menge } }
  wishes: 0, wish: null, nextWish: WISH_FROM,  // erfüllte Wünsche, der aktuelle { give, given, by, pay } und wann der nächste kommt
  mood: {},                      // Marktpreise: 1 = normal, weniger = gerade zu viel davon verkauft
  trend: [],                     // gefragte Waren in dieser Jahreszeit
  event: null, lastEvent: null,  // Ereignis von heute
  cheer: 0,                      // so viele Tage hält die gute Laune vom Dorffest noch
  berta: false, konrad: false,   // Verwalter eingeschaltet?
  tech: {},                      // im Forschungsbaum erforscht: { Eintrag: true }
  wissen: 0,                     // Wissen aus der Schreibstube
  autoSkill: false,              // Fähigkeiten sucht sich jeder selbst aus
});
// Was ab Fassung 13 dazukam (Bäche, Seife fürs Badhaus)
const fresh13 = () => ({ bach: {}, seife: false });
// Was ab Fassung 12 dazukam (Forschungsbaum mit Weggabelungen, Kerzen, Gunst des Königs)
const fresh12 = () => ({ wahl: {}, chronik: { n: 0, platz: 0, preis: 0, wohnen: 0 }, licht: true, gunst: GUNST_START, siegel: null });
// Was ab Fassung 11 dazukam (Roden, Feste)
const fresh11 = () => ({ rode: { done: [], given: {}, now: null, finds: {}, news: null }, fest: null, feste: { n: 0, best: 0, full: 0 }, deko: {} });
const newHist = () => ({ n: 0, made: {}, used: {}, sold: {}, taler: [], spent: [], folk: [] });
const newDay = () => ({ got: zero(), baskets: 0, made: {}, used: {} });
export const count = (h, part, g, n) => { const t = (h.today[part] ||= {}); t[g] = (t[g] || 0) + n; };
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);

// ---------- Neues Spiel ----------
export function createHof() {
  const grid = {};
  grid[key(5, 6)] = { type: 'settlement' };
  grid[key(5, 5)] = { type: 'building', id: 'lager', lvl: 1 };   // hier wird alles abgegeben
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
    today: newDay(),
    last: null,          // gestern: { made, used } für das Warenbuch
    hist: newHist(),     // die letzten Tage für die Kurven im Warenbuch
    q: {},               // Güte der Waren: { Ware: 0 bis 100 }
    pins: null,          // Waren in der Leiste oben (null = wie vorgeschlagen)
    floss: [],           // Flöße, die gerade unterwegs sind
    geflossen: 0,        // so viele Stück sind schon mit dem Floß angekommen
    schatz: 0,           // aufgestellte Schatztruhen (mehr Platz im Vorrat)
    sold: 0, loaded: 0, helped: 0, carried: 0,
    winterHunger: false, fedWinters: 0,
    bought: {},          // wie oft jede Sache aus dem Laden gekauft wurde
    grid,
    doneGoals: [],       // geschaffte Ziele (GOALS), die nächsten drei stehen im Bild
    ...fresh4(),
    ...fresh11(),
    ...fresh12(),
    ...fresh13(),
  };
  h.tech.lager = true;
  for (let i = 0; i < 3; i++) addFolk(h);
  setJob(h, h.folk[0], 'both', key(6, 5), 'store');
  return h;
}

// Gespeicherten Spielstand prüfen und alte Fassungen umwandeln. Gibt den Spielstand oder null zurück.
export function loadable(h) {
  if (!h || !h.grid || typeof h.grid !== 'object' || !h.res || typeof h.taler !== 'number') return null;
  if (h.v === HOF_VERSION) return Array.isArray(h.folk) ? h : null;
  let n = null;
  // Fassung 3 (Werkstätten und Träger): es kommen nur Felder dazu
  const STEPS = { 5: toV6, 6: toV7, 7: toV8, 8: toV9, 9: toV10, 10: toV11, 11: toV12, 12: toV13, 13: toV14 }, up = o => { while (STEPS[o.v]) o = STEPS[o.v](o); return o; };
  if (STEPS[h.v]) return Array.isArray(h.folk) ? up(h) : null;
  if (h.v === 4) n = Array.isArray(h.folk) ? h : null;
  else if (h.v === 3) n = Array.isArray(h.folk) ? { ...fresh4(), ...h, nextWish: h.day + 2, news: 4 } : null;
  else if (h.v === 1) n = fromV2(fromV1(h));
  else if (h.v === 2) n = fromV2(h);
  return n && up(toV5(n));
}
// Fassung 4 -> 5: Fähigkeitenbaum und Talente. Was schon im Laden war, bleibt freigeschaltet.
function toV5(h) {
  h.v = 5;
  h.tech ||= {};
  for (const it of SHOP) if (isTech(it) && (h.earned >= (it.need || 0) || h.bought[it.id])) h.tech[it.id] = true;
  h.wissen ||= 0;
  for (const f of h.folk) { f.talent ||= KINDS[numberFor(h, f.id) % KINDS.length]; f.xp ||= {}; }
  return h;
}
// Fassung 5 -> 6: neue Waren, Produktionslisten, Güte und Anbauten. Jede Werkstatt macht erst einmal genau das weiter, was sie gerade macht.
function toV6(h) {
  const old = h.day > 1;
  h.v = 6;
  for (const k of ['res', 'cart', 'made']) h[k] = { ...zero(), ...h[k] };
  h.today = { ...newDay(), ...h.today, got: { ...zero(), ...h.today?.got } };
  h.last ||= null; h.q ||= {}; h.pins ||= null;
  if (!h.menu.includes('mahl')) h.menu.unshift('mahl');
  for (const c of Object.values(h.grid)) if (isShop(c) && !c.plan) c.plan = RECIPES[c.id].map((_, i) => ({ i, on: i === (c.make || 0), max: 0 }));
  // Der letzte Bauabschnitt der Kathedrale braucht jetzt Fenster statt Bretter: Wer die Bretter schon geliefert hat, ist fertig
  const dom = h.given?.dom3;
  if (dom?.bretter) { if (dom.bretter >= 150) dom.fenster = 20; h.res.bretter = Math.min(cap(h), h.res.bretter + (dom.bretter < 150 ? dom.bretter : 0)); delete dom.bretter; }
  if (old && !h.news && !h.migrated) h.news = 6;
  return h;
}
// Fassung 6 -> 7: Hofwaren und Meisterwerke. Neue Rezepte sind erst einmal aus (planOf ergänzt sie), das Festbankett steht oben auf der Essensliste.
function toV7(h) {
  h.v = 7;
  for (const k of ['res', 'cart', 'made']) h[k] = { ...zero(), ...h[k] };
  h.today = { ...newDay(), ...h.today, got: { ...zero(), ...h.today?.got } };
  h.schatz ||= 0;
  if (!h.menu.includes('bankett')) h.menu.unshift('bankett');
  if (h.day > 1 && !h.news && !h.migrated) h.news = 7;
  return h;
}
// Fassung 7 -> 8: Berufe mit zehn Stufen statt drei Sterne. Aus einem Stern wird Stufe 3, aus zwei Stufe 6, aus drei Stufe 9.
// „Handwerker“ gibt es nicht mehr: Wer in einer Werkstatt steht, bekommt sein Können im Beruf dieser Werkstatt, alle anderen in einem der fünf.
const STARS_V7 = [1800, 6000, 15000], LEVEL_V7 = [0, 3, 6, 9];
function toV8(h) {
  h.v = 8;
  h.autoSkill ||= false;
  for (const f of h.folk) {
    const xp = f.xp || {}, had = f.trait !== undefined, trade = TRADE[h.grid[f.at]?.id] || CRAFTS[numberFor(h, f.id + 5) % CRAFTS.length];
    f.trait ??= traitFor(h, f.id); f.skill ||= {}; f.acc ||= {};
    if (had) continue;
    const old = f.talent, name = k => (k === 'werk' ? trade : k);
    f.talent = old ? name(old) : null; f.xp = {};
    for (const k of new Set([...Object.keys(xp), ...(old ? [old] : [])])) {
      const stars = Math.min(3, (old === k ? 1 : 0) + STARS_V7.filter(m => (xp[k] || 0) >= m).length);
      f.xp[name(k)] = Math.max(f.xp[name(k)] || 0, xp[k] || 0, stars ? XP_LEVELS[LEVEL_V7[stars] - 1] : 0);
    }
  }
  // Neue Ziele stehen mitten in der Liste: Was schon geschafft war, wird übersprungen
  h.doneGoals = [...new Set([...(h.doneGoals || []), ...GOALS.filter(g => !g.since).slice(0, h.goal || 0).map(g => g.id)])];
  h.goal = 0;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 8;
  return h;
}
// Fassung 8 -> 9: mehr Platz im Tal, neue Leute, Flussbau. Gebautes bleibt, wo es ist. Es kommen nur Felder und zwei Ziele dazu.
function toV9(h) {
  h.v = 9;
  h.floss ||= []; h.geflossen ||= 0;
  h.doneGoals = [...new Set([...(h.doneGoals || []), ...GOALS.filter(g => (g.since || 0) < 9).slice(0, h.goal || 0).map(g => g.id)])];
  h.goal = 0;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 9;
  return h;
}
// Fassung 9 -> 10: Kurven im Warenbuch, drei Ziele auf einmal, Versetzen, der Fluss friert im Winter zu. Gebautes bleibt, wie es ist.
function toV10(h) {
  h.v = 10;
  // (gezählt in der Liste von damals, ohne die Ziele, die erst später dazukamen)
  const list = GOALS.filter(g => (g.since || 0) < 10), had = h.doneGoals || [], open = list.filter(g => !had.includes(g.id));
  // Bisher gab es eine Nummer (h.goal): Alles davor ist geschafft
  const at = list[h.goal || 0];
  h.doneGoals = [...new Set([...had, ...(at ? open.filter(g => list.indexOf(g) < list.indexOf(at)) : open).map(g => g.id)])];
  delete h.goal;
  h.hist ||= newHist();
  if (h.last && !h.hist.n) note(h, h.last, null, null);
  h.hist.t0 = h.taler; h.hist.e0 = h.earned;
  h.rev = (h.rev || 0) + 1;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 10;
  return h;
}
// Fassung 10 -> 11: Waldstücke zum Roden und die vier Feste. Das Raster ist größer, alles steht noch auf seinem Feld.
function toV11(h) {
  h.v = 11;
  for (const [k, v] of Object.entries(fresh11())) h[k] ??= v;
  // Ist die Woche schon halb vorbei, kommt das erste Fest erst in der nächsten Jahreszeit
  if (dayInSeason(h.day) <= 4) newFest(h);
  h.rev = (h.rev || 0) + 1;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 11;
  return h;
}
// Fassung 11 -> 12: der neue Forschungsbaum und 15 neue Waren. Alles Freigeschaltete bleibt. Für geschaffte Ziele und Ränge gibt es das Wissen nachträglich.
function toV12(h) {
  h.v = 12;
  for (const k of ['res', 'cart', 'made']) h[k] = { ...zero(), ...h[k] };
  h.today = { ...newDay(), ...h.today, got: { ...zero(), ...h.today?.got } };
  for (const [k, v] of Object.entries(fresh12())) h[k] ??= v;
  if (!h.menu.includes('raeucher')) h.menu.splice(Math.max(0, h.menu.indexOf('getreide')), 0, 'raeucher');
  gainWissen(h, GOAL_WISSEN * h.doneGoals.length + RANK_WISSEN * h.rank);
  // Die Schreibstube stand bisher unter einem falschen Namen im Tal und hat nachts nichts gebracht: umbenennen und einen Ausgleich geben
  for (const c of Object.values(h.grid)) if (c.type === 'building' && c.id === 'bibliothek') { c.id = 'schreibstube'; gainWissen(h, STUBE_AUSGLEICH); }
  // Die neuen Familien von heute sind nach den alten Regeln schon eingezogen
  if (h.event?.type === 'familie') h.event = null;
  h.rev = (h.rev || 0) + 1;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 12;
  return h;
}
// Fassung 12 -> 13: kleine Bäche zwischen den Häusern, Wasserräder zum Hinstellen, Stahl und Seife. Gegrabene Flüsse bleiben, wie sie sind.
function toV13(h) {
  h.v = 13;
  for (const k of ['res', 'cart', 'made']) h[k] = { ...zero(), ...h[k] };
  h.today = { ...newDay(), ...h.today, got: { ...zero(), ...h.today?.got } };
  for (const [k, v] of Object.entries(fresh13())) h[k] ??= v;
  // Wer schon einen Fluss gegraben hat, darf das weiter
  if (Object.values(h.grid).some(isWater)) h.tech.fluss = true;
  h.rev = (h.rev || 0) + 1;
  // Bisher drehte sich an Mühle, Sägewerk und Papiermühle von selbst ein Rad. Jetzt steht dort ein richtiges, geschenkt.
  for (const [k, c] of Object.entries(h.grid)) {
    if (c.type !== 'building' || !['muehle', 'saegewerk', 'papiermuehle'].includes(c.id) || nextWheel(h, k)) continue;
    const at = (waterMap(h).dock[k] || []).find(w => !isBach(w));
    if (at) h.grid[at].rad = true;
  }
  h.rev++;
  if (h.day > 1 && !h.news && !h.migrated) h.news = 13;
  return h;
}
// Fassung 13 -> 14: In Siedlungen wird nur noch gewohnt, abgegeben wird im Lager. Jedes alte Tal bekommt eins geschenkt (es ersetzt
// den Platz, den es bisher ohne Lager gab). Wären die Wege damit viel länger als vorher, kommen noch weitere dazu.
function toV14(h) {
  const before = storeWays(h, Object.keys(h.grid).filter(k => isTown(h.grid[k]) || h.grid[k].id === 'lager')), most = Math.max(1, towns(h));
  h.v = HOF_VERSION;
  h.tech.lager = true;
  for (let i = 0; i < most; i++) {
    const at = storeSpot(h);
    if (!at || (i && (at.gain < 6 || storeWays(h) <= before * 1.15))) break;
    h.grid[at.k] = newBuilding('lager');
    h.rev = (h.rev || 0) + 1;
  }
  // Wer gerade zu einer Siedlung unterwegs war, fängt seinen Weg neu an
  for (const k of Object.keys(h.grid)) if (isTown(h.grid[k])) rewalk(h, k);
  raftsCheck(h);
  if (h.day > 1 && !h.news && !h.migrated) h.news = 14;
  return h;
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
  n.today = { ...newDay(), got: { ...zero(), ...(h.today?.got || {}) }, baskets: h.today?.baskets || 0 };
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
  n.goal = 0;
  n.migrated = true;
  return n;
}
export const validHof = h => !!loadable(h);

// ---------- Kalender ----------
export const seasonOf = day => Math.floor((day - 1) / SEASON_DAYS) % 4;
export const dayInSeason = day => ((day - 1) % SEASON_DAYS) + 1;
// Im Winter ist der gegrabene Fluss zugefroren: keine Flöße, dafür kann man einfach darüberlaufen
export const frozen = h => seasonOf(h.day) === 3;
export const yearOf = day => Math.floor((day - 1) / (4 * SEASON_DAYS)) + 1;
// Uhrzeit als Stunde (6 bis 26) und als Text „14:20“
export const hourOf = h => DAY_START + h.clock / 60;
export function clockText(h) {
  const m = Math.floor(h.clock / 10) * 10 + DAY_START * 60;
  return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
}
// Arbeitsbeginn: 8 Uhr, mit der Turmuhr schon um 7
// Mit f zählt auch die Eigenschaft (Frühaufsteher, Langschläfer)
export const workFrom = (h, f = null) => Math.max(0, WORK_FROM - (level(h, 'turmuhr') ? CLOCK_MIN : 0) - (f ? fxOf(h, f).start : 0));
// Abends arbeitet nur weiter, wer eine Kerze oder Laterne hat (f.late)
export const working = (h, f = null) => h.clock >= workFrom(h, f) && h.clock < (f?.late ? EVENING : WORK_TO);
export const canSleep = h => h.clock >= WORK_TO;
export const dayOver = h => h.clock >= DAY_MIN;

// ---------- Werte ----------
export const cells = h => Object.entries(h.grid).map(([k, c]) => [...unkey(k), c]);
const buildings = (h, id) => Object.values(h.grid).filter(c => c.type === 'building' && c.id === id);
export const homesIn = (h, c) => (HOMES[c.type] || 0) + (c.type === 'city' ? CHRONIK.wohnen.n * (h.chronik?.wohnen || 0) : 0) + (c.type === 'building' && c.id === 'wirtshaus' ? PUB_BEDS * c.lvl : 0);
export const homes = h => Object.values(h.grid).reduce((n, c) => n + homesIn(h, c), 0);
export const towns = h => Object.values(h.grid).filter(isTown).length;
export const population = h => h.folk.length;
export const freeFolk = h => h.folk.filter(f => !f.job && !f.rode);
export const freePeople = h => freeFolk(h).length;
export const workersAt = (h, k) => h.folk.filter(f => (f.job === 'both' || f.job === 'work') && f.at === k);
export const carriersOf = (h, k) => h.folk.filter(f => f.job === 'carry' && (f.at === k || f.to === k));
export const hungryPeople = h => h.folk.filter(f => f.food === 'hunger').length;
// Stufe des (einzigen) Gebäudes id, 0 = gibt es nicht. Wird sehr oft gefragt, deshalb ohne Zwischenliste.
export const level = (h, id) => { for (const k in h.grid) if (h.grid[k].id === id) return h.grid[k].lvl || 0; return 0; };
export const proud = h => level(h, 'denkmal') > 0;
export const nameOf = f => NAMES[f.n % NAMES.length] + (f.n >= NAMES.length ? ` ${['II', 'III', 'IV', 'V'][Math.min(3, Math.floor(f.n / NAMES.length) - 1)]}` : '');
export function cap(h) {
  // (alte Fassungen hatten diesen Platz auch ohne Lager)
  let n = (h.v < 14 || !hasStore(h) ? BASE_CAP : 0) + SCHATZ_CAP * (h.schatz || 0) + CHRONIK.platz.n * (h.chronik?.platz || 0);
  for (const c of buildings(h, 'lager')) n += STORE * c.lvl;
  return n;
}
export const seasonMult = (h, res) => SEASON_MULT[seasonOf(h.day)][res] ?? 1;
// Dasselbe für ein bestimmtes Feld (Honig und Fisch haben ihre eigenen Jahreszeiten)
export const cropMult = (h, c) => (c.alt && LAND_ALT[c.res]?.mult ? LAND_ALT[c.res].mult[seasonOf(h.day)] : seasonMult(h, c.res));
// Wintersaat: So voll sind die Körbe dann auf dem Acker, auch wenn er eigentlich ruht
const saat = (h, c) => (c.res === 'getreide' && chose(h, 'feld', 1) ? 0.5 : 0);
export const resting = (h, x, y) => { const c = h.grid[key(x, y)]; return !!c && c.type === 'land' && cropMult(h, c) === 0 && !saat(h, c); };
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
// Zweite Ernte: Weide, Hügelland und Gebirge können auch Milch, Sand oder Edelsteine liefern
export const altOf = (h, c) => { const a = c?.type === 'land' && LAND_ALT[c.res]; return a && known(h, a.need) ? a : null; };
export const cropOf = c => (c.alt && LAND_ALT[c.res] ? LAND_ALT[c.res].good : c.res);
export function setCrop(h, x, y, alt) {
  const c = h.grid[key(x, y)];
  if (!altOf(h, c)) return 'Das geht hier noch nicht.';
  if (alt) c.alt = true; else delete c.alt;
  return null;
}
// Aufforsten: jeder Wald 1 mehr. Fruchtwechsel: ein Acker neben einer anderen Landschaft 1 mehr.
export function forkPlus(h, x, y) {
  const c = h.grid[key(x, y)];
  if (c.res === 'holz') return chose(h, 'forst', 0) ? 1 : 0;
  if (c.res !== 'getreide' || !chose(h, 'feld', 0)) return 0;
  return N8.some(([a, b]) => { const o = h.grid[key(x + a, y + b)]; return o?.type === 'land' && o.res !== c.res; }) ? 1 : 0;
}
// So viel ist in einem Korb dieser Landschaft (mit Gebäuden daneben und Jahreszeit)
// winter: so voll ist er auf einem ruhenden Feld (nur mit der passenden Fähigkeit, sonst 0)
export function basket(h, x, y, winter = 0) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 0;
  const m = cropMult(h, c);
  const full = BASKET + boostOf(h, x, y) + (c.alt ? 0 : findPlus(h, x, y)) + forkPlus(h, x, y);
  winter = Math.max(winter, saat(h, c));
  if (!m) return winter ? Math.max(1, Math.floor(full * winter)) : 0;
  const n = full * m * (h.event?.type === 'ernte' && !h.event.pick && h.event.res === c.res ? 2 : 1);
  return c.alt && n ? Math.max(1, Math.floor(n * (LAND_ALT[c.res]?.part || 1))) : n;
}

// ---------- Werkstätten ----------
function newBuilding(id, lvl = 1) {
  if (RECIPES[id]) return { type: 'building', id, lvl, in: {}, out: {}, make: 0, plan: newPlan(id) };
  return id === 'wirtshaus' ? { type: 'building', id, lvl, in: {} } : { type: 'building', id, lvl };
}
// Meisterwerke macht eine Werkstatt immer einzeln, alles andere je Ausbaustufe einmal mehr
export const mult = (c, r) => (r.one ? 1 : c.lvl);
export const isShop = c => !!c && c.type === 'building' && !!RECIPES[c.id];
// Das Rezept, das gerade läuft (oder als Nächstes drankommt)
// (mit h so, wie es in diesem Tal gilt, siehe Weggabelungen in hofbaum.js)
export const recipe = (c, h = null) => (isShop(c) ? (h ? recipesOf(h, c.id) : RECIPES[c.id])[c.make || 0] : null);
// Ware, die hier gerade entsteht
export const goodOf = c => (c?.type === 'land' ? cropOf(c) : recipe(c)?.out || null);
// ---------- Produktionsliste ----------
// Eine Werkstatt geht ihre Liste von oben nach unten durch und macht das Erste, was eingeschaltet ist, noch gebraucht wird
// (Grenze max, 0 = immer weiter) und wofür die Zutaten reichen.
function newPlan(id) { return RECIPES[id].map((r, i) => ({ i, on: !r.lvl, max: r.max || 0 })); }
// Ein Meisterwerk gibt es nur einmal im Leben. busy: Jemand baut gerade daran.
export const workDone = (h, r) => !!r.one && h.made[r.out] > 0;
const workBusy = (h, c, i) => h.folk.some(f => f.batch && (f.bm || 0) === i && h.grid[f.at]?.id === c.id);
// Die Liste, immer mit allen Rezepten (falls später neue dazukommen)
export function planOf(c) {
  c.plan ||= newPlan(c.id);
  const list = RECIPES[c.id];
  if (c.plan.length !== list.length) for (let i = 0; i < list.length; i++) if (!c.plan.some(p => p.i === i)) c.plan.push({ i, on: false, max: list[i].max || 0 });
  return c.plan;
}
// Kann diese Werkstatt das Rezept schon? Mit h zählt auch der Rang.
export const recipeOpen = (c, i, h = null) => { const r = RECIPES[c.id][i]; return c.lvl >= (r.lvl || 1) && (!h || (h.rank >= (r.rank || 0) && (!r.tech || known(h, r.out)))); };
// Eingeschaltete Rezepte in ihrer Reihenfolge
export const active = c => (isShop(c) ? planOf(c).filter(p => p.on && recipeOpen(c, p.i)) : []);
// Genug im Vorrat? Dann macht die Werkstatt damit Pause.
export function enough(h, c, p) {
  const r = RECIPES[c.id][p.i], g = r.out;
  if (r.one) return workDone(h, r) || workBusy(h, c, p.i);
  return p.max > 0 && g !== 'taler' && h.res[g] + (c.out[g] || 0) >= p.max;
}
// Was hier noch gemacht werden soll
export const todo = (h, c) => active(c).filter(p => !enough(h, c, p));
// Nach jeder Änderung: das oberste Rezept gilt als „gerade“
function replan(h, c) { const p = todo(h, c)[0] || active(c)[0]; if (p) c.make = p.i; }
export function planSwitch(h, k, i) {
  const c = h.grid[k], p = isShop(c) && planOf(c).find(p => p.i === i);
  if (!p) return 'Gibt es nicht.';
  if (!recipeOpen(c, i)) return `Das geht erst ab Stufe ${RECIPES[c.id][i].lvl}.`;
  if (RECIPES[c.id][i].tech && !known(h, RECIPES[c.id][i].out)) return 'Das musst du erst im Forschungsbaum erforschen.';
  if (!recipeOpen(c, i, h)) return `Das geht erst ab dem Rang ${RANKS[RECIPES[c.id][i].rank].name}.`;
  if (!p.on && workDone(h, RECIPES[c.id][i])) return 'Dieses Meisterwerk gibt es nur einmal, und du hast es schon.';
  if (p.on && active(c).length < 2) return 'Mindestens ein Rezept muss an bleiben. Soll hier Pause sein, nimm die Arbeiter weg.';
  p.on = !p.on;
  replan(h, c);
  return null;
}
export function planUp(h, k, i) {
  const c = h.grid[k], l = planOf(c), j = l.findIndex(p => p.i === i);
  if (j > 0) [l[j - 1], l[j]] = [l[j], l[j - 1]];
  replan(h, c);
}
// Nächste Grenze: immer, 10, 25, 50 ...
export function planLimit(h, k, i, d = 1) {
  const c = h.grid[k], p = planOf(c).find(p => p.i === i);
  p.max = LIMITS[(LIMITS.indexOf(p.max) + d + LIMITS.length) % LIMITS.length];
  replan(h, c);
}
// ---------- Anbauten ----------
export function addBlock(h, k, id) {
  const c = h.grid[k];
  if (!isShop(c) || !ADDONS[id]) return 'Hier geht das nicht.';
  if (c.lvl < ADD_FROM) return `Einen Anbau gibt es ab Stufe ${ADD_FROM}.`;
  if (c.add === id) return 'Den hat diese Werkstatt schon.';
  if (id === 'meister' && RECIPES[c.id].every(r => r.out === 'taler')) return 'Münzen haben keine Güte.';
  if (!canPay(h, ADD_COST)) return 'Dafür reicht es noch nicht.';
  return null;
}
export function setAddon(h, k, id) {
  const err = addBlock(h, k, id);
  if (err) return err;
  pay(h, ADD_COST);
  h.grid[k].add = id;
  return null;
}
// So lange dauert hier ein Korb (bei 100 % Tempo), und so viel braucht er für m Stufen
export const basketMin = (c, r = recipe(c)) => BASKET_MIN * (r?.time || 1) * (c?.add === 'rad' ? ADD_TIME : 1);
export const needOf = (c, r, m = mult(c, r)) => Object.fromEntries(Object.entries(r.in).map(([g, n]) => [g, Math.ceil(n * m * (c.add === 'spar' ? ADD_USE : 1))]));
// ---------- Güte ----------
export const gueteOf = (h, g) => Math.round(h.q?.[g] || 0);
export const gueteStars = q => GUETE_NAME.filter(e => q >= e[0]).length - 1;
export const gueteName = q => GUETE_NAME[gueteStars(q)][1];
// Güte eines Korbs aus dieser Werkstatt: { all, skill, inp, add, zunft }. pts = Punkte durch das Können (siehe skillPoints)
export function gueteParts(h, c, r, pts) {
  const inp = Object.entries(r.in).filter(([g]) => GOODS.includes(g)), n = inp.reduce((s, e) => s + e[1], 0);
  const p = {
    skill: Math.round(pts), inp: n ? Math.round(inp.reduce((s, [g, m]) => s + (h.q[g] || 0) * m, 0) / n * GUETE_IN) : 0,
    add: c.add === 'meister' ? ADD_GUETE : 0, zunft: h.rank >= 6 ? ZUNFT_GUETE : 0, fork: forkGuete(h, c.id),
  };
  return { ...p, all: Math.min(100, p.skill + p.inp + p.add + p.zunft + p.fork) };
}
// Neue Ware mischt sich unter das, was schon da ist
function mixGuete(h, g, n, q) {
  const old = Math.min(60, h.res[g] + h.cart[g]);
  h.q[g] = ((h.q[g] || 0) * old + q * n) / (old + n);
}
export const guetePrice = (h, g) => 1 + GUETE_PRICE * (h.q?.[g] || 0) / 100;
// So viel ist in einem Korb (Feld oder Werkstatt)
export function basketSize(h, k) {
  const c = h.grid[k];
  if (!c) return 0;
  if (c.type === 'land') return basket(h, ...unkey(k));
  const r = recipe(c, h);
  return r ? r.n * mult(c, r) : 0;
}
// So viel passt auf den Stapel davor (auf einem ruhenden Feld so viel wie mit halb vollen Körben)
const pileSize = (h, k) => Math.max(1, basketSize(h, k) || basket(h, ...unkey(k), 0.5));
export const stackCap = (h, k) => STACK * pileSize(h, k);
export const stackOf = (h, k) => sum(h.grid[k]?.out);
// Welche Zutaten nimmt dieser Ort? { Ware: so viel passt hinein }
export const binOf = (h, k) => Object.fromEntries(Object.entries(bins(h, k)).map(([g, b]) => [g, b[0]]));
// Dasselbe mit der Zahl der Körbe dazu: { Ware: [Menge, Körbe] }. Von teuren Zutaten liegt weniger herum.
function bins(h, k) {
  const c = h.grid[k];
  if (c?.type === 'building' && c.id === 'wirtshaus') return { bier: [PUB_BEER * c.lvl * 4, BIN], ...(known(h, 'met') ? { met: [Math.ceil(PUB_BEER * c.lvl * 4 / MET_BEER), BIN] } : {}) };
  const bin = {};
  for (const p of active(c)) {
    const r = recipesOf(h, c.id)[p.i], b = r.bin || BIN;
    for (const [g, n] of Object.entries(r.in)) { const m = n * mult(c, r) * b; if (!(bin[g]?.[0] >= m)) bin[g] = [m, b]; }
  }
  return bin;
}
const storeMem = new WeakMap();
// Steht überhaupt ein Lager? (gemerkt bis zum nächsten Umbau)
function hasStore(h) {
  let m = storeMem.get(h.grid);
  if (!m || m.rev !== h.rev) storeMem.set(h.grid, m = { rev: h.rev, yes: level(h, 'lager') > 0 });
  return m.yes;
}
// Abgegeben wird im Lager. Nur wenn es gar keins gibt, stellt man die Sachen notfalls in der Siedlung ab.
const isStore = (h, k) => k === 'store' || (h.grid[k]?.type === 'building' && h.grid[k].id === 'lager') || (isTown(h.grid[k]) && !hasStore(h));
export const asStore = (h, k) => (isStore(h, k) ? 'store' : k);
// Kann etwas von at nach to getragen werden?
export function routeOk(h, at, to) {
  if (!at || !to || at === to) return false;
  const bin = to === 'store' ? null : binOf(h, to);
  if (at === 'store') return !!bin && Object.keys(bin).length > 0;
  const c = h.grid[at];
  // Eine Werkstatt kann Verschiedenes herstellen, es zählt jede ihrer Waren
  const made = c?.type === 'land' ? [cropOf(c)] : isShop(c) ? RECIPES[c.id].map(r => r.out).filter(g => g !== 'taler') : [];
  return made.length > 0 && (to === 'store' || made.some(g => g in bin));
}
// Nur dieses eine Rezept machen. Angefangene Körbe werden noch fertig, Zutaten bleiben liegen.
export function setRecipe(h, x, y, i) {
  const c = h.grid[key(x, y)];
  if (!isShop(c) || !RECIPES[c.id][i] || !recipeOpen(c, i, h) || workDone(h, RECIPES[c.id][i])) return;
  for (const p of planOf(c)) { p.on = p.i === i; if (p.on) p.max = 0; }
  c.make = i;
}

// ---------- Wege ----------
// Wie weit ist es von einem Feld zu allen anderen? (Straßen und Orte zählen halb, durchs Wasser dauert es lange.)
// Wird gemerkt, bis umgebaut wird. Das ist nur die Laufzeit: Wo die Leute im Bild entlanglaufen, steht in hofwege.js.
// Gerechnet wird in Sechsteln eines Felds mit Feldnummern (x + y * GRID), das geht auch in einem großen Tal schnell genug.
// (Wiese 6, Straße und Ort 3, mit Pflasterwegen 2)
const FIELD = 6;
const ways = new WeakMap();
const NEXT = Array.from({ length: GRID * GRID }, (_, i) => N8.map(([dx, dy]) => [i % GRID + dx, Math.floor(i / GRID) + dy]).filter(([x, y]) => inside(x, y)).map(([x, y]) => x + y * GRID));
const cellNo = k => { const [x, y] = unkey(k); return inside(x, y) ? x + y * GRID : -1; };
function waysOf(h) {
  let m = ways.get(h);
  if (m && m.rev === h.rev && m.src === h.grid) return m;
  m = { rev: h.rev, src: h.grid, from: {}, near: {}, cost: new Uint8Array(GRID * GRID).fill(FIELD) };
  const road = chose(h, 'weg', 0) ? FIELD / 3 : FIELD / 2;
  // (0 = hier steht noch Wald, da kommt niemand durch)
  for (let i = 0; i < GRID * GRID; i++) if (!isOpen(h, i % GRID, Math.floor(i / GRID))) m.cost[i] = 0;
  for (const [k, c] of Object.entries(h.grid)) m.cost[cellNo(k)] = isRoad(c) || isTown(c) ? road : isWater(c) && !c.neu && !frozen(h) ? WADE * FIELD : FIELD;
  ways.set(h, m);
  return m;
}
function waysFrom(h, k) {
  const m = waysOf(h);
  if (m.from[k]) return m.from[k];
  const dist = new Uint16Array(GRID * GRID).fill(65535), s = cellNo(k), rounds = [[s]];
  if (s >= 0) dist[s] = 0; else rounds.length = 0;
  for (let d = 0; d < rounds.length; d++) for (const a of rounds[d] || []) {
    if (dist[a] !== d) continue;
    for (const b of NEXT[a]) { const n = d + m.cost[b]; if (m.cost[b] && n < dist[b]) { dist[b] = n; (rounds[n] ||= []).push(b); } }
  }
  return (m.from[k] = dist);
}
const far = (h, a, b) => { const n = cellNo(b), d = n < 0 ? 65535 : waysFrom(h, a)[n]; return d === 65535 ? 1 : d / FIELD; };
// Wegstrecke von a nach b in Feldern. Mindestens 1, damit auch der Nachbar etwas Zeit kostet.
export const way = (h, a, b) => Math.max(1, far(h, a, b), far(h, b, a));
// Wie weit laufen alle zusammen zum nächsten Lager? (stores: andere Abgabestellen annehmen) Wer am Wasser darüber liegt, schickt ein Boot.
const producers = h => Object.keys(h.grid).filter(k => h.grid[k].type === 'land' || isShop(h.grid[k]));
function storeWays(h, stores = Object.keys(h.grid).filter(k => isStore(h, k))) {
  return producers(h).reduce((n, k) => { const down = downFrom(h, k); return n + Math.min(20, ...stores.map(s => (down.includes(s) ? 0.5 : Math.max(1, far(h, k, s))))); }, 0);
}
// Bester freier Platz für ein neues Lager: { k, gain = so viele Felder Weg sparen alle zusammen } oder null
export function storeSpot(h, ok = () => true) {
  const open = [];
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (isOpen(h, x, y) && !h.grid[key(x, y)] && ok(x, y)) open.push(key(x, y));
  const item = shopItem('lager'), near = open.filter(k => canPlace(h, item, ...unkey(k))), list = near.length ? near : open;
  if (!list.length) return null;
  // Alle Plätze auf einmal probeweise bebauen, dann zeigt die Wasserkarte, wer wohin ein Boot schicken könnte
  const probe = { ...h, grid: { ...h.grid, ...Object.fromEntries(list.map(k => [k, { type: 'building', id: 'lager', lvl: 1 }])) } };
  const stores = Object.keys(h.grid).filter(k => h.grid[k].id === 'lager'), sum = Object.fromEntries(list.map(k => [k, 0]));
  for (const p of producers(h)) {
    const down = new Set(frozen(h) ? [] : downFrom(probe, p)), len = s => (down.has(s) ? 0.5 : Math.max(1, far(h, p, s))), now = Math.min(20, ...stores.map(len));
    for (const k of list) sum[k] += Math.max(0, now - len(k));
  }
  const k = list.reduce((a, b) => (sum[b] > sum[a] ? b : a));
  return { k, gain: sum[k] };
}
// Nächste Abgabestelle (das nächste Lager) von einem Feld aus
export function storeNear(h, k) {
  if (isStore(h, k) && k !== 'store') return k;
  const { near } = waysOf(h);
  if (near[k] !== undefined) return near[k];
  let best = null;
  for (const s of Object.keys(h.grid)) if (isStore(h, s) && (best === null || way(h, k, s) < way(h, k, best))) best = s;
  return (near[k] = best);
}
export function distance(h, a, b) {
  if (a === 'store') return distance(h, b, 'store');
  return way(h, a, b === 'store' ? storeNear(h, a) : b);
}
// Der Weg von a nach b fürs Bild: [[x, y, w]] in Feldern (a = GATE: von der Brücke links), dazu die Trampelpfade und der Punkt nach einem Anteil des Weges
const wayOpt = h => ({ size: GRID, gate: BRIDGE_ROW, ice: frozen(h), storeNear: k => storeNear(h, k), open: (x, y) => isOpen(h, x, y), bach: bachWays(h) });
// Die Bäche als Linien fürs Wegenetz: [[x1, y1, x2, y2]] in Feldern (ein frischer Graben zählt noch nicht)
const bachWays = h => Object.entries(h.bach).filter(([, c]) => !c.neu).map(([k, c]) => { const [x, y] = waterPos(k); return [...(c.up === SOURCE ? [x - 1, y] : waterPos(c.up)), x, y]; });
export const pathOf = (h, a, b) => route(h, a, b, wayOpt(h));
export const trailsOf = h => trails(h, wayOpt(h));
// Kleine Stege, wo Wege und Trampelpfade über einen Bach führen
export const planksOf = h => planks(h, wayOpt(h));

// ---------- Einwohner ----------
// Eine Zufallszahl, die sich aus der Nummer ergibt (gleich auf allen Geräten)
function numberFor(h, id) {
  let x = ((h.seed || 7) ^ (id * 2654435761)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  return (x ^ (x >>> 13)) >>> 0;
}
const TRAIT_IDS = Object.keys(TRAITS);
const traitFor = (h, id) => TRAIT_IDS[numberFor(h, id * 31 + 17) % TRAIT_IDS.length];
export function addFolk(h) {
  const id = h.nextId++, talent = KINDS[numberFor(h, id) % KINDS.length], start = chose(h, 'zuzug', 0) ? FORK_FOLK : TALENT_START;
  const f = {
    id, n: id, talent, trait: traitFor(h, id), xp: { [talent]: XP_LEVELS[start - 1] }, skill: {}, acc: {},
    job: null, at: null, to: null, food: 'getreide', tool: null, s: null, p: 0, batch: 0, bm: 0, load: {}, here: null, go: null, t: null, len: null, why: null,
  };
  h.folk.push(f);
  return f;
}
// Ein Handwerker zieht zu, der diesen Beruf schon auf Stufe lvl kann
function addMaster(h, kind, lvl) { const f = addFolk(h); f.talent = kind; f.xp = { [kind]: XP_LEVELS[lvl - 1] }; return f; }
// ---------- Können: Berufe, Stufen, Fähigkeiten ----------
// Welcher Beruf wird an diesem Ort gebraucht? (null = hier arbeitet niemand)
export const kindAt = c => (c?.type === 'land' ? c.res : TRADE[c?.id] || null);
// Welchen Beruf übt jemand gerade aus?
export const workKind = (h, f) => (!f.job ? null : f.job === 'carry' ? 'carry' : kindAt(h.grid[f.at]));
export const levelIn = (f, kind) => { const x = f.xp?.[kind] || 0; let n = 0; while (n < XP_LEVELS.length && x >= XP_LEVELS[n]) n++; return n; };
export const levelNow = (h, f) => { const k = workKind(h, f); return k ? levelIn(f, k) : 0; };
export const isMaster = (f, kind) => levelIn(f, kind) >= MASTER;
// Berufe, in denen er schon etwas kann, der beste zuerst
export const kindsOf = f => KINDS.filter(k => k === f.talent || (f.xp?.[k] || 0) > 0).sort((a, b) => (f.xp?.[b] || 0) - (f.xp?.[a] || 0));
// Alle Wirkungen zusammen: Eigenschaft und gewählte Fähigkeiten in diesem Beruf. Wird gemerkt (es gibt nur wenige Kombinationen).
const fxMemo = new Map();
export function fxFor(f, kind) {
  const [a = null, b = null] = (kind && f.skill?.[kind]) || [], id = `${f.trait}|${kind}|${a}|${b}`;
  let x = fxMemo.get(id);
  if (x) return x;
  x = { more: 0, free: 0, guete: 0, tempo: 0, team: 0, load: 0, walk: 0, winter: 0, find: null, start: 0, eat: 1, learn: 0, wear: 1 };
  const parts = [TRAITS[f.trait]?.fx, a !== null && SKILLS[kind][0][a].fx, b !== null && SKILLS[kind][1][b].fx];
  for (const p of parts) for (const [k, v] of Object.entries(p || {})) x[k] = k === 'find' || k === 'eat' || k === 'wear' ? v : k === 'team' ? Math.max(x.team, v) : x[k] + v;
  fxMemo.set(id, x);
  return x;
}
export const fxOf = (h, f) => fxFor(f, workKind(h, f));
// Punkte Güte durch das Können in diesem Beruf
export const skillPoints = (f, kind) => levelIn(f, kind) * GUETE_LEVEL + fxFor(f, kind).guete;
// Im Durchschnitt aller, die an diesem Ort arbeiten
export function pointsAt(h, k) { const l = workersAt(h, k), kind = kindAt(h.grid[k]); return l.length ? l.reduce((n, f) => n + skillPoints(f, kind), 0) / l.length : 0; }
// Die Leute an einem Ort arbeiten zusammen (Träger mit den anderen Trägern vom selben Ort). Je Ort: { team: Prozent für alle, masters: wie viele Meister }
const crewKey = f => (f.job === 'carry' ? `t${f.at === 'store' ? f.to : f.at}` : f.at);
function crews(h, only = null) {
  const out = {};
  for (const f of h.folk) {
    if (!f.job) continue;
    const k = crewKey(f);
    if (only !== null && k !== only) continue;
    const kind = workKind(h, f), c = (out[k] ||= { team: 0, masters: 0 });
    c.team = Math.max(c.team, fxFor(f, kind).team);
    if (isMaster(f, kind)) c.masters++;
  }
  return out;
}
export const crewOf = (h, f) => (f.job ? crews(h, crewKey(f))[crewKey(f)] : { team: 0, masters: 0 });
// So schnell lernt er gerade (1 = normal)
export function learnRate(h, f, crew = crewOf(h, f)) {
  const k = workKind(h, f);
  if (!k) return 0;
  const ernte = h.event?.type === 'ernte' && h.event.pick && f.job !== 'carry' && h.grid[f.at]?.res === h.event.res ? 3 : 1;
  return ernte * (f.talent === k ? TALENT_LEARN : 1) * (1 + fxFor(f, k).learn / 100) * (crew.masters && !isMaster(f, k) ? MASTER_LEARN : 1);
}
// Offene Entscheidungen: [{ f, kind, tier }]. tier 0 = Stufe 5, 1 = Stufe 10
export const openPicks = f => kindsOf(f).flatMap(kind => PICK_AT.map((lvl, tier) => ({ f, kind, tier, lvl })).filter(p => levelIn(f, kind) >= p.lvl && (f.skill?.[kind]?.[p.tier] ?? null) === null));
export const allPicks = h => h.folk.flatMap(openPicks);
// Eine Fähigkeit aussuchen (i = 0 oder 1). Später tauschen kostet Taler. Gibt einen Fehlertext oder null zurück.
export function pickSkill(h, f, kind, tier, i) {
  if (!SKILLS[kind]?.[tier]?.[i]) return 'Gibt es nicht.';
  if (levelIn(f, kind) < PICK_AT[tier]) return `Das geht erst ab Stufe ${PICK_AT[tier]}.`;
  const now = f.skill?.[kind]?.[tier] ?? null;
  if (now === i) return 'Das kann er schon.';
  if (now !== null) { if (h.taler < RELEARN) return `Umlernen kostet ${RELEARN} Taler.`; h.taler -= RELEARN; }
  f.skill ||= {};
  (f.skill[kind] ||= [null, null])[tier] = i;
  return null;
}
// Was wäre hier sinnvoll? Schaut, was am selben Ort noch fehlt.
export function bestPick(h, f, kind, tier) {
  const mates = h.folk.filter(o => o !== f && workKind(h, o) === kind), near = f.job && workKind(h, f) === kind ? mates.filter(o => crewKey(o) === crewKey(f)) : [];
  const has = (l, i) => l.filter(o => o.skill?.[kind]?.[tier] === i).length;
  // Stufe 10: einer am Ort führt die anderen an, der Rest wird selbst besser
  if (tier === 1) return kind !== 'carry' && near.length && !has(near, 1) ? 1 : 0;
  // Auf Acker und Weide soll jeder Dritte auch im Winter arbeiten, im Gebirge und am Fluss sucht jeder Dritte Edelsteine
  if (SKILLS[kind][0][1].fx.winter) return has(mates, 1) * 3 < mates.length + 1 ? 1 : 0;
  if (SKILLS[kind][0][1].fx.find) return has(mates, 1) * 4 < mates.length - 1 ? 1 : 0;
  // Werkstätten: Bei teuren Waren lohnt sich die Güte, bei einfachen das Sparen. Träger: abwechselnd
  if (kind === 'carry') return has(mates, 1) < has(mates, 0) ? 1 : 0;
  const g = goodOf(h.grid[f.at] || null);
  return near.length || f.job ? (g !== 'taler' && (PRICE[g] || 0) >= 15 ? 1 : 0) : 0;
}
// Alle offenen Fähigkeiten auf einmal aussuchen. Gibt zurück, wie viele es waren.
export function pickAll(h, folk = h.folk) {
  let n = 0;
  for (const f of folk) for (const p of openPicks(f)) if (!pickSkill(h, f, p.kind, p.tier, bestPick(h, f, p.kind, p.tier))) n++;
  return n;
}
// Erfahrung dazu. Neue Stufen 5 und 10 stehen im Nacht-Bericht.
export function learn(h, f, kind, xp) {
  const lvl = levelIn(f, kind);
  f.xp[kind] = (f.xp[kind] || 0) + xp;
  if (lvl >= MASTER || f.xp[kind] < XP_LEVELS[lvl]) return;
  if (PICK_AT.includes(lvl + 1)) { (h.today.grown ||= []).push({ id: f.id, kind, lvl: lvl + 1 }); if (h.autoSkill) pickAll(h, [f]); }
}
// Wie gut passt jemand auf eine Aufgabe? Ungefähr in Prozent Tempo. land = Feld, das gerade ruht
export function fit(f, kind, rests = false) {
  if (!kind) return 0;
  const x = fxFor(f, kind), sort = kind === 'carry' ? 'carry' : CRAFTS.includes(kind) ? 'craft' : 'field';
  if (rests && !x.winter) return -50;
  return levelIn(f, kind) * LEVEL_TEMPO + (f.talent === kind ? 6 : 0) + x.tempo * 0.3 + x.more * (sort === 'carry' ? 0 : 0.6) + x.free * 0.4 + (sort === 'craft' ? x.guete * 0.3 : 0)
    + x.load * 4 + x.walk * (sort === 'carry' ? 0.5 : 0.1) + x.team + (x.find ? 10 : 0) + (rests ? 60 : 0);
}
export const groupOf = (h, f) => (f.rode ? 'field' : f.job === 'carry' ? 'carry' : f.job && isShop(h.grid[f.at]) ? 'craft' : f.job ? 'field' : null);
// Tempo in Prozent: Essen, Werkzeug und alles andere werden zusammengezählt
// Was für alle im Tal gilt: [[Grund, Prozent]]
export const tempoAll = h => [
  ['Königsstatue', proud(h) ? STATUE_TEMPO : 0], ['Badhaus', BATH_TEMPO * level(h, 'badhaus')], ['Seife im Badhaus', h.seife ? SEIFE_TEMPO * level(h, 'badhaus') : 0], ['Kathedrale', level(h, 'kathedrale') ? DOM_TEMPO : 0], ['Gute Laune vom Fest', h.cheer ? CHEER_TEMPO : 0],
  ['Rang König', h.rank >= 7 ? KING_TEMPO : 0],
].filter(t => t[1]);
const allTempo = h => tempoAll(h).reduce((n, t) => n + t[1], 0);
// Was nur an diesem einen Ort gilt: Festschmuck direkt daneben, und der Schwung, wenn der Fürst dort mit drei Sternen mitgeholfen hat
const schmuck = new WeakMap();
export function dekoNear(h, k) {
  let m = schmuck.get(h);
  if (!m || m.rev !== h.rev || m.src !== h.grid) {
    m = { rev: h.rev, src: h.grid, at: new Set() };
    schmuck.set(h, m);
    for (const [q, c] of Object.entries(h.grid)) if (c.type === 'deko') { const [x, y] = unkey(q); for (const [a, b] of N8) m.at.add(key(x + a, y + b)); }
  }
  return m.at.has(k);
}
// Steht direkt neben diesem Feld (auch schräg) ein Wasserrad? Gibt das Feld mit dem Rad zurück.
export const nextWheel = (h, k) => { const [x, y] = unkey(k), d = N8.find(([a, b]) => h.grid[key(x + a, y + b)]?.rad); return d ? key(x + d[0], y + d[1]) : null; };
// Diese Werkstatt wird gerade von einem Wasserrad angetrieben (im Winter steht es still)
export const wheelAt = (h, k) => (MILLS.has(h.grid[k]?.id) || DRIVEN.has(h.grid[k]?.id)) && !frozen(h) && !!nextWheel(h, k);
// Hammerwerk und Ölmühle: 1 = das Rad dreht sich, BY_HAND = im Winter drehen die Leute selbst, 0 = es fehlt ein Rad
export const drive = (h, k) => (!DRIVEN.has(h.grid[k]?.id) ? 1 : !nextWheel(h, k) ? 0 : frozen(h) ? BY_HAND : 1);
export const placeTempo = (h, k) => [
  ['Schwung', h.grid[k]?.schwung ? SCHWUNG : 0], ['Festschmuck', dekoNear(h, k) ? DEKO_TEMPO : 0], ['Wasserrad', MILLS.has(h.grid[k]?.id) && wheelAt(h, k) ? WHEEL : 0], ['Stolz auf dein Lob', h.grid[k]?.lob ? STREIT_TEMPO : 0],
].filter(t => t[1]);
export const tempoHere = (h, f) => { if (!f.job || f.job === 'carry') return 0; const c = h.grid[f.at]; return (c?.schwung ? SCHWUNG : 0) + (dekoNear(h, f.at) ? DEKO_TEMPO : 0) + (c?.lob ? STREIT_TEMPO : 0) + (MILLS.has(c?.id) && wheelAt(h, f.at) ? WHEEL : 0); };
// crew und all nur, damit in einer Minute nicht für jeden alles neu gezählt wird
export const tempo = (h, f, crew = crewOf(h, f), all = allTempo(h)) => Math.max(20, FOOD_TEMPO[f.food] + (f.tool ? TOOL_TEMPO[f.tool.k] : 0) - (f.ill ? ILL_TEMPO : 0) + LEVEL_TEMPO * levelNow(h, f) + fxOf(h, f).tempo + crew.team + all + tempoHere(h, f)) * (f.job && DRIVEN.has(h.grid[f.at]?.id) && f.job !== 'carry' ? drive(h, f.at) || 1 : 1);
// So viele Körbe nimmt ein Träger auf einmal mit, und so lange dauert ein Feld Weg
export const carry = (h, f = null) => (CARRY + (h.rank >= 3 ? CARRY_PLUS : 0) + (f?.job === 'carry' ? fxFor(f, 'carry').load : 0)) * (f?.wagen && f.job === 'carry' ? WAGEN : 1);
export const walkMin = (h, f = null) => WALK * (h.event?.type === 'sturm' ? MUD : 1) / (1 + (f ? fxOf(h, f).walk + (f.stiefel ? BOOT_WALK : 0) : 0) / 100) / (f?.job === 'carry' && seasonOf(h.day) === 3 && chose(h, 'winter', 1) ? 2 : 1);
// Reihenfolge bei Essen und Werkzeug: nach Gruppe. Wer nichts zu tun hat, kommt zuletzt.
function ranked(h) {
  const r = f => { const g = groupOf(h, f); return g ? h.prio.indexOf(g) : 9; };
  return [...h.folk].sort((a, b) => r(a) - r(b) || a.id - b.id);
}
// Grund, warum diese Aufgabe nicht geht, oder null
export function jobBlock(h, f, job, at, to) {
  if (!job) return null;
  if (f.rode) return `${nameOf(f)} rodet gerade den Wald.`;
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
  if (f.batch && isShop(c)) for (const [g, n] of Object.entries(usedBy(c, f))) { c.in[g] = (c.in[g] || 0) + n; count(h, 'used', g, -n); }
  for (const [g, n] of Object.entries(f.load)) h.res[g] = Math.min(cap(h), h.res[g] + n);
  f.back = null;
  Object.assign(f, { job: job || null, at: job ? at : null, to: job ? to : null, p: 0, batch: 0, used: null, load: {}, go: null, t: null, len: null, why: null, s: null, here: null });
  if (job === 'carry') { f.s = 'take'; f.here = spot(h, f, at); } else if (job) { f.s = 'work'; f.here = at; }
  return null;
}
// Zutaten im angefangenen Korb (alte Spielstände haben f.used noch nicht)
export const usedBy = (c, f) => (!f.batch ? {} : f.used || Object.fromEntries(Object.entries(RECIPES[c.id][f.bm || 0].in).map(([g, n]) => [g, n * f.batch])));
// Echtes Feld für at oder to ('store' = nächste Abgabestelle vom anderen Ende der Strecke aus)
const spot = (h, f, k) => (k !== 'store' ? k : storeNear(h, f.at !== 'store' ? f.at : f.to));
// Wer aus dieser Liste kann das am besten?
const bestOf = (l, kind, rests = false) => l.reduce((a, f) => (!a || fit(f, kind, rests) > fit(a, kind, rests) ? f : a), null);
// d = +1 (freier Einwohner an diesen Ort) oder -1 (zurück ins Dorf). Gibt einen Fehlertext oder null zurück.
export function setWorker(h, x, y, d) {
  const k = key(x, y);
  if (d > 0) {
    // Wer das am besten kann, kommt zuerst
    const f = bestOf(freeFolk(h), kindAt(h.grid[k]), resting(h, x, y));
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
  const min = (WORK_TO - workFrom(h, f)) * tempo(h, f) / 100, x = fxOf(h, f);
  if (f.job === 'carry') {
    const bin = f.to === 'store' ? null : binOf(h, f.to), g = f.at === 'store' ? Object.keys(bin)[0] : goodOf(h.grid[f.at]);
    const per = f.at === 'store' ? Math.max(1, sum(bin) / BIN) * carry(h, f) : carry(h, f) * pileSize(h, f.at);
    return { n: Math.floor(min / (2 * walkMin(h, f) * distance(h, f.at, f.to)) * per), g };
  }
  const c = h.grid[f.at], g = goodOf(c);
  let cycle = basketMin(c, recipe(c, h));
  if (f.job === 'both') {
    if (g !== 'taler') cycle += byRaft(h, f, g) ? raftLoad(h) : 2 * walkMin(h, f) * distance(h, f.at, f.to);
    if (isShop(c) && (frozen(h) || !upFrom(h, f.at).some(k => isStore(h, k)))) cycle += 2 * walkMin(h, f) * distance(h, f.at, 'store') / carry(h);
  }
  return { n: Math.floor(min / cycle * (basketSize(h, f.at) || basket(h, ...unkey(f.at), x.winter)) * (1 + x.more / 100)), g };
}

// ---------- Essen ----------
// So viel Getreide isst jeder am Tag (im Winter doppelt so viel, außer mit warmen Stuben)
export const grainPer = (h, season = seasonOf(h.day)) => (season === 3 && chose(h, 'winter', 0) ? 1 : SEASON_EAT[season]);
// Wer bekommt heute Nacht was? Geht für jeden die Essensliste von oben nach unten durch. Ändert nichts.
export function planMeals(h) {
  const EAT = ['bankett', 'brot', 'bier', 'kaese', 'raeucher', 'getreide'], left = Object.fromEntries(EAT.map(g => [g, h.res[g]])), use = Object.fromEntries(EAT.map(g => [g, 0]));
  const grain = grainPer(h), eat = {};
  const NEED = { ...FOOD_NEED, getreide: { getreide: grain } };
  let hungry = 0;
  for (const f of ranked(h)) {
    // Vielfraße essen doppelt, Genügsame nur jeden zweiten Tag (dann sind sie auch ohne Essen satt)
    const e = fxFor(f, null).eat, skip = e < 1 && (h.day + f.id) % 2 === 0, k = Math.max(1, e);
    const m = h.menu.find(m => Object.entries(NEED[m]).every(([g, n]) => left[g] >= n * k));
    if (skip) { eat[f.id] = m || 'getreide'; continue; }
    const need = m ? NEED[m] : { getreide: Math.min(left.getreide, grain * k) }; // zu wenig: isst den Rest und bleibt hungrig
    for (const [g, n] of Object.entries(need)) { left[g] -= m ? n * k : n; use[g] += m ? n * k : n; }
    eat[f.id] = m || 'hunger';
    if (!m) hungry++;
  }
  return { eat, use, hungry };
}
// So viel Getreide bräuchte das ganze Tal heute, wenn es nur Getreide gäbe
// Mit so vielen Mündern: Vielfraße zählen doppelt, Genügsame halb
export const mouths = h => Math.ceil(h.folk.reduce((n, f) => n + fxFor(f, null).eat, 0));
export const eatNeed = h => mouths(h) * grainPer(h);

// ---------- Zeit vergeht ----------
// In den Vorrat legen. Gibt zurück, wie viel hineingepasst hat.
export function store(h, res, n) {
  const k = Math.max(0, Math.min(n, cap(h) - h.res[res]));
  h.res[res] += k; h.today.got[res] += k;
  return k;
}
// So viel darf man zum Verarbeiten aus dem Vorrat nehmen. Das Getreide für heute Abend bleibt liegen.
export function inStore(h, g) {
  return g === 'getreide' ? Math.max(0, h.res.getreide - planMeals(h).use.getreide) : h.res[g];
}
// Was liegt in der Werkstatt bereit? (Die eigenen Waren auf dem Stapel zählen mit: Aus Tuch wird dort gleich ein Teppich.)
const ready = (c, g) => (c.in[g] || 0) + (c.out[g] || 0);
// Für wie viele Stufen reichen die Zutaten? extra(g) = was noch dazukommen könnte (aus dem Vorrat)
function batches(c, r, extra = () => 0) {
  for (let m = mult(c, r); m > 0; m--) if (Object.entries(needOf(c, r, m)).every(([g, n]) => ready(c, g) + extra(g) >= n)) return m;
  return 0;
}
// „Jeder vierte Korb“ und so weiter: sammelt Anteile und gibt true zurück, wenn es wieder so weit ist. look = nur nachsehen
function lucky(f, what, pct, look = false) {
  if (!pct) return false;
  const n = (f.acc?.[what] || 0) + pct;
  const now = n >= 100 - 1e-6;
  if (!look) (f.acc ||= {})[what] = now ? Math.max(0, n - 100) : n;
  return now;
}
// Zutaten für den nächsten Korb nehmen: das erste Rezept der Liste, für das sie reichen. Gibt true zurück, wenn es losgeht.
function startBatch(h, f, c, list) {
  for (const p of list) {
    const r = recipesOf(h, c.id)[p.i], m = batches(c, r);
    // Wer selbst holt, holt lieber für das obere Rezept, als mit dem unteren anzufangen
    if (!m) { if (f.job === 'both' && batches(c, r, g => inStore(h, g))) return false; continue; }
    f.batch = m; f.bm = p.i; f.used = needOf(c, r, m); c.make = p.i;
    // Geschenkter Korb: Die Zutaten müssen da sein, werden aber nicht verbraucht (Meisterwerke ausgenommen)
    if (!r.one && lucky(f, 'free', fxOf(h, f).free)) f.used = {};
    for (const [g, n] of Object.entries(f.used)) {
      const a = Math.min(n, c.in[g] || 0);
      if (a) c.in[g] -= a;
      if (n > a) { c.out[g] -= n - a; if (!c.out[g]) delete c.out[g]; }
      count(h, 'used', g, n);
    }
    return true;
  }
  return false;
}
// Zutaten für den Ort k aus dem Vorrat nehmen (so viel, wie einer tragen kann und dort hineinpasst)
function pickup(h, k, f) {
  const c = h.grid[k], load = {};
  for (const [g, [max, baskets]] of Object.entries(bins(h, k))) {
    const n = Math.floor(Math.min(max * Math.min(1, carry(h, f) / baskets), max - (c.in[g] || 0), inStore(h, g)));
    if (n > 0) { load[g] = n; h.res[g] -= n; }
  }
  return load;
}
function walk(f, to, then) { f.go = { to, then }; f.s = 'go'; f.t = null; }

// Ein Einwohner tut etwas. Hat t Minuten (schon mit dem Tempo verrechnet) und gibt zurück, was übrig bleibt (0 = fertig oder wartet).
function act(h, f, t, out) {
  const c = h.grid[f.at];
  if (f.s === 'go') {
    if (f.t === null) f.t = f.len = walkMin(h, f) * way(h, f.here, f.go.to);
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
    if (f.at === 'store') load = pickup(h, f.to, f);
    else {
      const bin = f.to === 'store' ? null : binOf(h, f.to);
      let room = carry(h, f) * pileSize(h, f.at);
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
    f.load = pickup(h, f.at, f);
    walk(f, f.at, 'unpack');
    return t;
  }
  if (f.s === 'unpack') {
    for (const [g, n] of Object.entries(f.load)) c.in[g] = (c.in[g] || 0) + n;
    f.load = {};
    f.s = 'work';
    return t;
  }
  // Arbeiten (am Tag nach dem Versetzen wird erst eingerichtet)
  if (c.umzug) { f.why = 'umzug'; return 0; }
  // Sturm: Die Feldleute sammeln heute umgestürzte Bäume
  if (c.type === 'land' && h.event?.type === 'sturm' && h.event.pick) { f.why = 'sturm'; return 0; }
  const x = fxOf(h, f);
  if (c.type === 'land' && !x.winter && resting(h, ...unkey(f.at))) { f.why = 'ruht'; return 0; }
  if (!drive(h, f.at)) { f.why = 'rad'; return 0; }
  if (isShop(c) && !f.batch) {
    const list = todo(h, c);
    if (!list.length) { f.why = 'genug'; return 0; }
    if (!startBatch(h, f, c, list)) {
      // Reicht es zusammen mit dem Vorrat für einen Korb? Dann selbst holen.
      if (f.job === 'both' && list.some(p => batches(c, recipesOf(h, c.id)[p.i], g => inStore(h, g)))) {
        // Ist gleich ein Floß mit Zutaten da, wartet er darauf
        if (h.floss.some(r => r.b === f.at && raftTime(r) - r.t < 40)) { f.why = 'floss'; return 0; }
        f.why = null; walk(f, storeNear(h, f.at), 'fetch'); return t;
      }
      c.make = list[0].i;
      f.why = 'zutat';
      return 0;
    }
  }
  if (f.p < 1) {
    const len = basketMin(c, isShop(c) ? recipesOf(h, c.id)[f.bm || 0] : null), need = (1 - f.p) * len;
    f.why = null;
    if (t < need) { f.p += t / len; return 0; }
    f.p = 1; t -= need;
  }
  // Korb fertig
  const r = isShop(c) ? recipesOf(h, c.id)[f.bm || 0] : null;
  const more = r?.one ? 0 : x.more, g = r ? r.out : cropOf(c), n = (r ? r.n * f.batch : basket(h, ...unkey(f.at), x.winter)) * (lucky(f, 'more', more, true) ? 2 : 1);
  // Am Fluss trägt niemand: Der Korb kommt auf den Steg, solange dort Platz ist
  const raft = f.job === 'both' && g !== 'taler' && byRaft(h, f, g) && stackOf(h, f.at) + n <= stackCap(h, f.at);
  if (f.job === 'work' && g !== 'taler' && stackOf(h, f.at) + n > stackCap(h, f.at)) { f.why = 'stapel'; return 0; }
  f.p = 0; f.batch = 0; f.used = null; f.why = null;
  lucky(f, 'more', more);
  if (!r) h.today.baskets++;
  // Fund am Wegrand: kommt gleich in den Vorrat
  if (!r && x.find && lucky(f, 'find', x.find[2])) {
    const [z, m] = x.find, k = store(h, z, m), [a, b] = unkey(f.at);
    if (k) { h.made[z] += k; count(h, 'made', z, k); out.push({ x: a, y: b, res: z, n: k }); }
  }
  count(h, 'made', g, n);
  if (g === 'taler') {
    h.taler += n; h.earned += n; h.today.coins = (h.today.coins || 0) + n;
    const [x, y] = unkey(f.at);
    out.push({ x, y, res: 'taler', n });
    return t;
  }
  h.made[g] += n;
  if (r) mixGuete(h, g, n, gueteParts(h, c, r, skillPoints(f, kindAt(c))).all);
  if (r?.one) endWork(h, c, r);
  // (Auf das Floß laden dauert ein bisschen: So lange ist der nächste Korb noch „unter null“)
  if (f.job === 'work' || raft) { c.out[g] = (c.out[g] || 0) + n; if (raft) f.p = -raftLoad(h) / basketMin(c, r); return t; }
  // Den eigenen Korb wegbringen. Liegt noch etwas auf dem Stapel, nimmt er bis zu einem Korb davon mit.
  f.load = { [g]: n };
  const k = Math.min(c.out[g] || 0, n);
  if (k) { f.load[g] += k; c.out[g] -= k; if (!c.out[g]) delete c.out[g]; }
  walk(f, spot(h, f, f.to), 'drop');
  return t;
}
// Ein Meisterwerk ist fertig: Das Rezept geht aus, übrige Zutaten kommen zurück in den Vorrat, die Werkstatt macht mit etwas anderem weiter
function endWork(h, c, r) {
  for (const p of planOf(c)) if (RECIPES[c.id][p.i] === r) p.on = false;
  if (!active(c).length) planOf(c).find(p => p.i === 0).on = true;
  const keep = new Set(active(c).flatMap(p => Object.keys(RECIPES[c.id][p.i].in)));
  for (const g of Object.keys(r.in)) if (c.in[g] && !keep.has(g)) { const n = Math.min(c.in[g], cap(h) - h.res[g]); h.res[g] += n; c.in[g] -= n; if (!c.in[g]) delete c.in[g]; }
  replan(h, c);
}
// ---------- Flöße ----------
// Was am Steg liegt, fährt von selbst los: mit der Strömung zur nächsten Werkstatt, die es braucht, sonst zu einem Lager am Wasser.
// Liegt ein Lager weiter oben am Fluss, schickt es den Werkstätten dahinter Zutaten aus dem Vorrat.
// Auf dem Bach fahren kleine Kähne, auf dem großen Fluss Flöße.
const onWay = (h, b, g) => h.floss.reduce((n, r) => n + (r.g === g && (b === 'store' ? isStore(h, r.b) : r.b === b) ? r.n : 0), 0);
const busyAt = (h, k) => h.grid[k].id === 'wirtshaus' || workersAt(h, k).length > 0;
// Liegt weiter unten am Fluss ein Lager? Dann kommt von hier alles von selbst in den Vorrat.
export const toStore = (h, k) => !frozen(h) && downFrom(h, k).some(b => isStore(h, b));
// Nimmt das Floß diesem Einwohner das Tragen ab? Ohne Lager weiter unten nur, solange dort eine Werkstatt die Ware gerade brauchen kann.
// (Soll er in eine bestimmte Werkstatt liefern, muss genau die am Fluss liegen.)
const byRaft = (h, f, g) => (f.to === 'store' ? toStore(h, f.at) || !!raftGoal(h, f.at, g) : !frozen(h) && !!floatWay(h, f.at, f.to));
// Ziel für ein Floß ab k: { b, room } oder null, wenn gerade nirgends Platz ist
function raftGoal(h, k, g) {
  if (frozen(h)) return null;
  const down = downFrom(h, k), shop = [];
  for (const b of down) {
    if (isStore(h, b) || !busyAt(h, b)) continue;
    const max = binOf(h, b)[g];
    if (!max || (isShop(h.grid[b]) && !todo(h, h.grid[b]).length)) continue;
    const got = (h.grid[b].in[g] || 0) + onWay(h, b, g);
    if (got < max) shop.push({ b, room: max - got, full: got / max });
  }
  const s = down.find(b => isStore(h, b)), room = s ? cap(h) - h.res[g] - onWay(h, 'store', g) : 0, home = room > 0 ? { b: s, room } : null;
  // Fehlt noch Getreide fürs Abendessen, geht das vor
  if (home && g === 'getreide' && h.res.getreide + onWay(h, 'store', g) < eatNeed(h)) return home;
  // Zuerst bekommt jede Werkstatt genug für die nächsten Körbe, dann füllt sich der Vorrat, dann die Werkstätten ganz.
  // Liegt im Vorrat kaum noch etwas, fährt jedes zweite Floß dorthin, damit man auch noch bauen kann.
  const s0 = shop.sort((a, b) => a.full - b.full)[0];
  if (home && s0 && h.grid[k].shopLast && h.res[g] + onWay(h, 'store', g) < cap(h) * RAFT_KEEP) return home;
  return (s0?.full < 0.5 ? s0 : home) || s0 || null;
}
// So viele Körbe passen auf ein Boot. Führt auch nur ein Stück über einen Bach, ist es ein Kahn.
export const raftSize = (h, way = []) => (narrow(way) ? BACH_RAFT : chose(h, 'weg', 1) ? FORK_RAFT : RAFT);
const raftLoad = h => (chose(h, 'weg', 1) ? FORK_LOAD : RAFT_LOAD);
const castOff = (h, g, n, a, b, korb) => { const way = floatWay(h, a, b); h.floss.push({ g, n, a, b, way, t: 0, ...(narrow(way) ? { klein: n > korb ? 2 : 1 } : {}) }); };
export const raftTime = r => Math.max(1, r.way.length) * RAFT_MIN;
// Ein Floß legt an: abladen, was passt. Gibt zurück, was übrig bleibt.
function unload(h, r, out) {
  if (isStore(h, r.b)) {
    const k = store(h, r.g, r.n), [x, y] = unkey(r.b);
    if (k) out.push({ x, y, res: r.g, n: k });
    h.geflossen += k;
    return r.n - k;
  }
  const c = h.grid[r.b], k = Math.max(0, Math.min(r.n, (binOf(h, r.b)[r.g] || 0) - (c.in[r.g] || 0)));
  if (k) c.in[r.g] = (c.in[r.g] || 0) + k;
  h.geflossen += k;
  return r.n - k;
}
// Hat sich etwas geändert (Fluss zugeschüttet, Ziel abgerissen, Rezept aus), kommt die Ladung in den Vorrat
function raftsCheck(h) {
  h.floss = h.floss.filter(r => {
    const c = h.grid[r.b], ok = c && r.way.every(k => waterAt(h, k)) && (isStore(h, r.b) || r.g in binOf(h, r.b));
    if (!ok) h.res[r.g] = Math.min(cap(h), h.res[r.g] + r.n);
    return ok;
  });
}
function drift(h, min, out, load = true) {
  const m = waterMap(h);
  if (h.floss.length) {
    raftsCheck(h);
    for (const r of h.floss) { r.t += min; if (r.t >= raftTime(r)) r.n = unload(h, r, out); }
    h.floss = h.floss.filter(r => r.n > 0);
  }
  if (!load || !m.wet.length || frozen(h)) return;
  const free = k => !h.floss.some(r => r.a === k && r.t < (r.klein ? BACH_GAP : RAFT_GAP));
  for (const k of Object.keys(m.dock)) {
    const c = h.grid[k];
    if (!c.out || !free(k)) continue;
    for (const [g, n] of Object.entries(c.out)) {
      const to = raftGoal(h, k, g);
      if (!to) continue;
      const load = Math.min(n, to.room, raftSize(h, floatWay(h, k, to.b)) * pileSize(h, k));
      if (!(load > 0)) continue;
      castOff(h, g, load, k, to.b, pileSize(h, k));
      c.shopLast = !isStore(h, to.b);
      if (n > load) c.out[g] -= load; else delete c.out[g];
      break;
    }
  }
  // Nachschub aus dem Vorrat. Ein Rest bleibt immer liegen, damit man auch noch bauen kann.
  const keep = Math.round(cap(h) * RAFT_REST);
  for (const k of Object.keys(m.dock)) {
    const c = h.grid[k];
    if (isStore(h, k) || !c.in || !busyAt(h, k) || (isShop(c) && !todo(h, c).length)) continue;
    const from = upFrom(h, k).find(s => isStore(h, s));
    if (!from) continue;
    for (const [g, [max, baskets]] of Object.entries(bins(h, k))) {
      const got = (c.in[g] || 0) + onWay(h, k, g);
      if (!free(from) || (baskets > 3 && got > max / 2)) continue;
      // (ein Korb Zutaten ist das, was die Werkstatt für einen Korb Ware braucht)
      const way = floatWay(h, from, k), n = Math.min(max - got, inStore(h, g) - keep, narrow(way) ? BACH_RAFT * Math.ceil(max / baskets) : 1e9);
      if (n > 0) { h.res[g] -= n; castOff(h, g, n, from, k, Math.ceil(max / baskets)); }
    }
  }
}

// So viel früher als alle anderen fängt höchstens jemand an
const EARLY = Math.max(...Object.values(TRAITS).map(t => t.fx.start || 0));
// min Minuten Spielzeit vergehen (höchstens bis 2 Uhr). Gibt zurück, was angekommen ist: [{ x, y, res, n }]
export function tick(h, min) {
  const out = [];
  if (!(min > 0) || dayOver(h)) return out;
  // Um 18 Uhr gehen die Kerzen an: bis dahin und danach getrennt rechnen
  if (h.clock < WORK_TO && h.clock + min > WORK_TO) { const a = WORK_TO - h.clock; return [...tick(h, a), ...tick(h, min - a)]; }
  const from = h.clock, to = Math.min(DAY_MIN, from + min);
  // Nur die Minuten innerhalb der Arbeitszeit zählen (Frühaufsteher fangen eher an)
  const start = workFrom(h);
  const late = from >= WORK_TO && from < EVENING;
  if ((from < WORK_TO && to > start - EARLY) || (late && h.folk.some(f => f.late))) {
    const crew = crews(h), all = allTempo(h);
    for (const f of h.folk) {
      if (!f.job || (late && !f.late)) continue;
      const kind = workKind(h, f), work = Math.min(to, late ? EVENING : WORK_TO) - Math.max(from, Math.max(0, start - fxFor(f, kind).start)), team = crew[crewKey(f)];
      if (work <= 0) continue;
      let t = work * tempo(h, f, team, all) / 100;
      for (let i = 0; t > 1e-9 && i < 200; i++) t = act(h, f, t, out);
      // Erfahrung gibt es nur fürs Arbeiten, nicht fürs Warten
      if (kind && !f.why) learn(h, f, kind, work * learnRate(h, f, team));
    }
  }
  if (h.rode.now) clearTick(h, Math.min(to, WORK_TO) - Math.max(from, start));
  drift(h, to - from, out, from < WORK_TO);
  h.clock = to;
  // Marktfrau Berta belädt zum Feierabend den Karren
  if (from < WORK_TO && to >= WORK_TO) { lightUp(h); if (h.berta && h.rank >= 1) bertaLoad(h); }
  return out;
}
// Was davon nicht für den König, ein Fest oder fürs Roden gebraucht wird
const spare = (h, g, king = kingNeeds(h)) => Math.max(0, h.res[g] - (king[g] || 0));
// Feierabend: Wer eine Kerze bekommt (Werkstatt, 1 je Arbeiter) oder eine Laterne hat (Träger), arbeitet bis 20 Uhr weiter.
// Die Kerzen gehen zuerst an die teuersten Waren. Am Festabend feiern alle.
export const wantsLight = (h, f) => f.job && f.job !== 'carry' && isShop(h.grid[f.at]) && !f.why;
function lightUp(h) {
  if (festToday(h)) return;
  for (const f of h.folk) if (f.job === 'carry' && f.laterne) f.late = true;
  let n = h.licht === false ? 0 : spare(h, 'kerzen');
  if (n < 1) return;
  const worth = f => { const c = h.grid[f.at], r = recipesOf(h, c.id)[f.batch ? f.bm || 0 : c.make || 0]; return (PRICE[r.out] || 1) * r.n * h.grid[f.at].lvl; };
  for (const f of h.folk.filter(f => wantsLight(h, f)).sort((a, b) => worth(b) - worth(a) || a.id - b.id)) {
    if (n < 1) break;
    n--; h.res.kerzen--; f.late = true; count(h, 'used', 'kerzen', 1);
    h.today.licht = (h.today.licht || 0) + 1;
  }
}
// Wo ist jeder gerade? Für die Welt: { f, from, to, k } (k = 0 bis 1 unterwegs) oder { f, at }
export const whereIs = f => (f.s === 'go' ? { from: f.here, to: f.go.to, k: f.t === null || !f.len ? 0 : 1 - f.t / f.len } : { at: f.here });
// Wo hakt es gerade? [{ k: Feld, why, g }] (höchstens ein Hinweis je Feld)
//   'stapel' Körbe stapeln sich   'zutat' Zutaten fehlen   'voll' Werkstatt ist voll beladen   'lager' Vorrat ist voll   'ziel' der Träger kommt am Ziel nicht weiter
export function problems(h) {
  const out = {};
  for (const [k, c] of Object.entries(h.grid)) {
    if (!c.out || stackOf(h, k) < stackCap(h, k) * 0.8) continue;
    // Ist schon ein Träger da und kommt nur nicht weiter, liegt es am Ziel (das steht unten)
    const stuck = h.folk.find(f => f.job === 'carry' && f.at === k && f.why === 'voll');
    const g0 = Object.keys(c.out)[0];
    // Am Fluss fehlt kein Träger, da ist dann überall weiter unten alles voll
    if (!stuck && toStore(h, k)) { if (!raftGoal(h, k, g0)) out[k] = { k, why: 'lager', g: g0 }; continue; }
    out[k] = stuck ? { k, why: stuck.to === 'store' ? 'lager' : 'ziel', g: Object.keys(stuck.load)[0] || Object.keys(c.out)[0], to: stuck.to } : { k, why: 'stapel', g: Object.keys(c.out)[0] };
  }
  for (const f of h.folk) {
    // Die Werkstatt macht absichtlich Pause (genug im Vorrat): kein Hinweis
    if (f.why === 'voll' && f.to !== 'store' && isShop(h.grid[f.to]) && !todo(h, h.grid[f.to]).length) continue;
    if (f.why === 'rad') out[f.at] ||= { k: f.at, why: 'rad', g: null };
    if (f.why === 'zutat') out[f.at] ||= { k: f.at, why: 'zutat', g: missing(h, f.at) };
    if (f.why === 'voll') { const k = f.to === 'store' ? f.here : f.to; out[k] ||= { k, why: f.to === 'store' ? 'lager' : 'voll', g: Object.keys(f.load)[0] }; }
  }
  return Object.values(out);
}
// ---------- Aufgeräumtes Tal ----------
// Leben viele Leute im Tal, zeigt das Bild nur noch das Wichtigste (h.showAll = der Spieler möchte trotzdem alles sehen)
export const quiet = h => !h.showAll && h.folk.length >= QUIET_FROM;
// Wer ist dann zu sehen? Je Landschaft einer, dazu ein paar Leute auf den Wegen (je Art von Ort einer, höchstens QUIET_WALK). Am angetippten Ort (sel) alle.
// Die Auswahl hängt nur an den Aufgaben, damit niemand mitten auf dem Weg verschwindet.
export function shownFolk(h, sel = null) {
  const best = {}, walk = {}, out = new Set();
  // Wer am Platz bleibt, steht vorn. Bei den Trägern sind es die mit einer Kutsche.
  const rank = f => (f.job === 'carry' ? (f.wagen ? 0 : 1) : f.job === 'work' ? 0 : 1);
  for (const f of h.folk) {
    if (!f.job) continue;
    if (sel && (f.at === sel || f.to === sel)) out.add(f.id);
    if (f.job !== 'carry' && resting(h, ...unkey(f.at))) continue;
    const c = h.grid[f.at === 'store' ? f.to : f.at], field = f.job !== 'carry' && c.type === 'land', l = field ? best : walk, k = field ? f.at : c.id || c.res, b = l[k];
    if (!b || rank(f) < rank(b) || (rank(f) === rank(b) && f.id < b.id)) l[k] = f;
  }
  for (const f of [...Object.values(best), ...Object.values(walk).sort((a, b) => rank(a) - rank(b) || a.id - b.id).slice(0, QUIET_WALK)]) out.add(f.id);
  return out;
}
// Warnzeichen im aufgeräumten Tal: jedes Problem nur einmal. Ein voller Vorrat steht schon oben in der Leiste.
export function mainProblems(h) {
  const seen = new Set();
  return problems(h).filter(p => p.why !== 'lager' && p.why !== 'voll' && !seen.has(p.why + p.g) && seen.add(p.why + p.g));
}

// Welche Zutat fehlt in dieser Werkstatt?
export function missing(h, k) {
  const c = h.grid[k], r = recipe(c, h);
  return r ? Object.entries(needOf(c, r, 1)).find(([g, n]) => ready(c, g) < n)?.[0] || null : null;
}

// ---------- Lohnt sich ein Träger? ----------
// Tagesmenge an einer Landschaft, wenn alle selbst tragen (now) oder einer trägt und die anderen nur arbeiten (then)
export function teamGain(h, k) {
  const c = h.grid[k];
  if (!h.special || c?.type !== 'land' || resting(h, ...unkey(k)) || h.folk.some(f => f.job === 'carry' && f.at === k)) return null;
  const ws = workersAt(h, k), n = ws.length;
  if (n < 2 || ws.some(f => f.job !== 'both') || toStore(h, k)) return null;
  const min = WORK_TO - workFrom(h), trip = 2 * WALK * distance(h, k, 'store'), size = basketSize(h, k), t = ws.reduce((s, f) => s + tempo(h, f), 0) / n / 100;
  const now = n * min * t / (BASKET_MIN + trip) * size, then = Math.min((n - 1) * min * t / BASKET_MIN, trip ? min * t / trip * carry(h) : Infinity) * size;
  return { now, then, g: cropOf(c), ok: then > now * 1.1 };
}
// Das Feld, bei dem ein Träger am meisten bringt (oder null)
export function bestTeam(h) {
  const l = Object.keys(h.grid).map(k => [k, teamGain(h, k)]).filter(e => e[1]?.ok).sort((a, b) => b[1].then / b[1].now - a[1].then / a[1].now);
  return l.length ? l[0][0] : null;
}
// Einer wird Träger, die anderen arbeiten nur noch
export function makeTeam(h, k) {
  if (!teamGain(h, k)) return 'Hier braucht es keinen Träger.';
  // Wer am besten läuft und am wenigsten von der Feldarbeit versteht, trägt
  const kind = kindAt(h.grid[k]), ws = workersAt(h, k), f = ws.reduce((a, o) => (fit(o, 'carry') - fit(o, kind) >= fit(a, 'carry') - fit(a, kind) ? o : a)), rest = ws.filter(o => o !== f), err = setJob(h, f, 'carry', k, f.to || 'store');
  if (err) return err;
  for (const o of rest) setJob(h, o, 'work', k, 'store');
  return null;
}

// Arbeitsbeginn als Uhrzeit (7 oder 8)
export const startHour = h => DAY_START + workFrom(h) / 60;
// ---------- Mithelfen ----------
// Gibt einen Grund zurück, warum es nicht geht, oder null
export function deedBlock(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || c.type !== 'land') return 'Das ist keine Landschaft.';
  if (h.deeds <= 0) return 'Für heute hast du genug mitgeholfen. Morgen wieder!';
  if (!working(h)) return h.clock < WORK_FROM ? `Die Arbeit beginnt um ${startHour(h)} Uhr.` : `Feierabend! Morgen ab ${startHour(h)} Uhr wieder.`;
  if (resting(h, x, y)) return 'Diese Landschaft ruht im Winter.';
  if (h.res[cropOf(c)] >= cap(h)) return 'Der Vorrat ist voll.';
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
  // Drei Sterne machen Mut: Auf diesem Feld arbeiten heute alle schneller
  if (stars >= 3) { h.perfect = (h.perfect || 0) + 1; c.schwung = true; }
  const g = cropOf(c), got = store(h, g, basket(h, x, y) * n);
  h.made[g] += got; count(h, 'made', g, got);
  return got;
}

// ---------- Marktkarren ----------
// Der Grundpreis steht in PRICE. Dazu kommen: gefragte Waren und die Jahreszeit, der Marktplatz und die Stimmung
// (h.mood): Verkauft man viel vom Gleichen, fällt der Preis und erholt sich in den nächsten Nächten wieder.
export const sells = res => (PRICE[res] || 0) > 0 && !MEISTER.includes(res);
export const moodOf = (h, res) => h.mood[res] ?? 1;
export const wanted = (h, res) => (h.trend.includes(res) ? TREND : 1) * (SEASON_PRICE[seasonOf(h.day)][res] || 1);
const basePrice = (h, res) => (PRICE[res] || 0) * wanted(h, res) * (h.siegel?.g === res ? SIEGEL_PRICE : 1) * forkPrice(h, res) * (1 + MARKET_BONUS * level(h, 'markt') / 100) * guetePrice(h, res);
const moodDrop = (h, res) => SAT_DROP * (PRICE[res] || 0) / (SAT * (1 + 0.5 * level(h, 'markt')));  // je verkauftes Stück
export const sellPrice = (h, res) => Math.round(basePrice(h, res) * moodOf(h, res) * 10) / 10;
// So viele Taler bringen n Stück auf einmal (der Preis fällt schon beim Verkaufen)
export function saleValue(h, res, n) {
  const m = moodOf(h, res), d = moodDrop(h, res);
  if (!n || !d) return 0;
  const k = Math.min(n, Math.max(0, Math.floor((m - SAT_MIN) / d)));
  return Math.floor(basePrice(h, res) * (k * m - d * k * (k - 1) / 2 + (n - k) * SAT_MIN) + 1e-6);
}
export const cartValue = h => ALL.reduce((n, r) => n + saleValue(h, r, h.cart[r]), 0);
// So viel Getreide soll beim Aufladen liegen bleiben: Essen für 2 Tage, ab Herbst für den ganzen Winter
export function keepFood(h) {
  const s = seasonOf(h.day), n = mouths(h);
  if (s === 3) return n * grainPer(h, 3) * (SEASON_DAYS - dayInSeason(h.day) + 1);
  return s === 2 ? n * grainPer(h, 3) * (SEASON_DAYS + 1) : eatNeed(h) * 2;
}
// Alles, was gerade in einer Werkstatt gebraucht wird (nur eingeschaltete Rezepte)
export const usedGoods = h => new Set(Object.values(h.grid).flatMap(c => active(c).flatMap(p => Object.keys(recipesOf(h, c.id)[p.i].in))));
// „Alles aufladen“: fertige Waren und alle Rohstoffe, die keine eigene Werkstatt braucht. Essen, Werkzeug und Zutaten bleiben da.
// Was der König gerade haben möchte, bleibt auch da.
export function loadAll(h) {
  const king = kingNeeds(h);
  let t = 0;
  for (const r of ALL) {
    const q = bertaDefault(h, r), n = Math.max(0, h.res[r] - q.keep - (king[r] || 0) - ownUse(h, r) - (r === 'getreide' ? keepFood(h) : 0));
    if (q.on) t += load(h, r, n);
  }
  return t;
}
// Das behält man besser selbst: Kutschen und Laternen für Träger ohne, Brillen und Bücher für die Gelehrten, Lauten fürs Fest, Ausrüstung für die Ritter, die gegen Räuber noch fehlen, und Schatztruhen, solange Platz dafür ist
export const ownUse = (h, g) => (g === 'kutsche' ? h.folk.filter(f => f.job === 'carry' && !f.wagen).length
  : g === 'ritter' ? Math.max(0, Math.max(bandOf(h), h.rank === 6 ? 8 : 0) - knights(h)) : g === 'schatz' ? SCHATZ_MAX - (h.schatz || 0)
  : g === 'laterne' ? h.folk.filter(f => f.job === 'carry' && !f.laterne).length : g === 'brille' ? glassesRoom(h) : g === 'buecher' ? (level(h, 'schreibstube') ? 3 : 0) : g === 'laute' ? LAUTEN : 0);
const glassesRoom = h => { const c = buildings(h, 'schreibstube')[0]; return c ? c.lvl - (c.brille || 0) : 0; };
// Marktfrau Berta: eigene Regeln pro Ware in h.bertaRules = { Ware: { on, keep, min } }.
// on: verkaufen ja/nein, keep: so viel bleibt immer im Lager, min: nur ab diesem Preis (Prozent vom Grundpreis, 0 = immer).
// Ohne Regel macht sie dasselbe wie „Alles aufladen“.
export const BERTA_MIN = [0, 100, 130];
export function bertaDefault(h, r) {
  const lux = LUXURY.includes(r), used = usedGoods(h).has(r);
  // Rohstoffe für die eigenen Werkstätten bleiben ganz da, von fertigen Waren ein Vorrat
  return { on: lux || (RAW.includes(r) && !used), keep: lux && used ? KEEP_USED : 0, min: 0 };
}
export const bertaRule = (h, r) => h.bertaRules?.[r] || bertaDefault(h, r);
export function bertaLoad(h) {
  const king = kingNeeds(h);
  let t = 0;
  for (const r of ALL) {
    if (!sells(r)) continue;
    const q = bertaRule(h, r);
    if (!q.on) continue;
    if (q.min && sellPrice(h, r) < PRICE[r] * q.min / 100) continue;
    const n = h.res[r] - Math.max(q.keep || 0, king[r] || 0, h.bertaRules?.[r] ? 0 : ownUse(h, r), r === 'getreide' ? keepFood(h) : 0);
    if (n > 0) t += load(h, r, n);
  }
  return t;
}
export function setBertaRule(h, r, patch) {
  h.bertaRules ||= {};
  h.bertaRules[r] = { ...bertaRule(h, r), ...patch };
  h.bertaRules[r].keep = Math.max(0, Math.min(999, h.bertaRules[r].keep | 0));
}
// n Stück auf den Karren legen (n < 0: zurück ins Lager). Gibt die bewegte Menge zurück.
export function load(h, res, n) {
  if (!sells(res)) return 0;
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

export const toolDays = (h, k) => (k === 'eisenw' && chose(h, 'stahl', 1) ? FORK_TOOL : TOOL_DAYS) + Math.round(GUETE_DAYS * (h.q[k] || 0) / 100);

// ---------- Die Nacht ----------
// Der Tag ist vorbei (um 2 Uhr oder „Schlafen gehen“): verkaufen, essen, Bier, Zuzug, Werkzeug, neuer Morgen.
// Gibt den Nacht-Bericht zurück.
export function endDay(h) {
  const season = seasonOf(h.day);
  // Geht der Fürst früher schlafen, arbeiten die Leute mit Kerzen und Laternen trotzdem bis 20 Uhr
  if (h.clock >= WORK_TO && h.clock < EVENING && h.folk.some(f => f.late)) tick(h, EVENING - h.clock);
  // Flöße, die noch unterwegs sind, kommen in der Nacht an
  drift(h, 9999, [], false);
  const r = { day: h.day, season, got: { ...h.today.got }, coins: h.today.coins || 0, baskets: h.today.baskets, cart: { ...h.cart }, taler: 0 };
  festNight(h, r);
  // Marktkarren
  for (const res of ALL) {
    const n = h.cart[res];
    if (!n) continue;
    const t = saleValue(h, res, n);
    h.taler += t; h.earned += t; h.sold += n; r.taler += t;
    h.cart[res] = 0;
    h.mood[res] = Math.max(SAT_MIN, moodOf(h, res) - moodDrop(h, res) * n);
  }
  nightWissen(h, r);
  // Im Kloster wird auch weiter geschrieben
  if (hasFind(h, 'kloster')) r.kloster = gainWissen(h, KLOSTER_WISSEN);
  // Die Preise erholen sich
  for (const res of Object.keys(h.mood)) { h.mood[res] += SAT_BACK * (chose(h, 'handel', 0) ? 2 : 1); if (h.mood[res] >= 1) delete h.mood[res]; }
  // Räuber: holen sich die Hälfte von allem, was über der Grenze liegt
  if (h.event?.type === 'raeuber' && !h.event.done) {
    // Jeder Ritter vertreibt einen Räuber. Sind es genug, kommt gar keiner durch, und die Bande lässt ihre Beute liegen.
    const band = h.event.band || bandOf(h), k = Math.min(band, knights(h));
    r.knights = k; r.band = band;
    if (k === band) { r.loot = band * LOOT; h.taler += r.loot; h.earned += r.loot; }
    r.stolen = {};
    for (const res of ALL) { const n = raidLoss(h, h.event, res); if (n > 0) { h.res[res] -= n; r.stolen[res] = n; } }
  }
  // Essen nach der Essensliste
  const meal = planMeals(h);
  for (const [g, n] of Object.entries(meal.use)) { h.res[g] -= n; if (n) count(h, 'used', g, n); }
  for (const f of h.folk) f.food = meal.eat[f.id];
  r.ate = meal.use;
  r.hungry = meal.hungry;
  r.fed = !meal.hungry;
  if (season === 3 && !r.fed) h.winterHunger = true;
  // Wirtshäuser schenken Bier aus
  let pubs = 0;
  for (const c of buildings(h, 'wirtshaus')) {
    // (ein Met zählt wie zwei Bier)
    const m = Math.min(c.lvl, Math.floor(((c.in.bier || 0) + (c.in.met || 0) * MET_BEER) / PUB_BEER));
    if (!m) continue;
    const met = Math.min(c.in.met || 0, Math.max(Math.floor(m * PUB_BEER / MET_BEER), Math.ceil((m * PUB_BEER - (c.in.bier || 0)) / MET_BEER))), beer = Math.max(0, m * PUB_BEER - met * MET_BEER);
    if (met) { c.in.met -= met; count(h, 'used', 'met', met); r.met = (r.met || 0) + met; }
    if (beer) { c.in.bier -= beer; count(h, 'used', 'bier', beer); r.beer = (r.beer || 0) + beer; }
    pubs += m;
  }
  r.grown = h.today.grown || [];
  // Zuzug: freie Wohnplätze und alle satt (außer im Frühling muss noch etwas Essen übrig bleiben).
  // Im Winter zieht nur jemand zu, wenn ein Wirtshaus Bier ausschenkt.
  r.space = homes(h) - h.folk.length;
  const spareFood = season === 0 || h.res.getreide + h.res.brot + h.res.raeucher >= 2;
  // Je höher dein Rang, desto mehr Leute hören von deinem Tal. Am Anfang kommt nur jede zweite Nacht jemand.
  const max = MOVE_MAX[h.rank], own = Math.min(towns(h), Math.floor((h.day + 1) * max) - Math.floor(h.day * max));
  const come = (season === 3 ? 0 : own + (proud(h) ? 1 : 0) + level(h, 'rathaus') + (chose(h, 'zuzug', 1) ? FORK_GUEST : 0)) + pubs + (level(h, 'kathedrale') ? DOM_MOVE : 0) + (level(h, 'thron') ? 1 : 0) + (hasFind(h, 'quelle') ? 1 : 0);
  r.slow = own < Math.min(1, towns(h));
  r.moved = r.fed && spareFood ? Math.max(0, Math.min(r.space, come)) : 0;
  for (let i = 0; i < r.moved; i++) addFolk(h);
  // Werkzeug: altes nutzt sich ab, neues wird nach der Reihenfolge verteilt
  r.tools = 0; r.worn = 0;
  for (const f of h.folk) if (f.tool && f.job && (f.tool.d -= fxFor(f, null).wear) <= 0) { f.tool = null; r.worn++; }
  for (const f of ranked(h)) {
    if (!f.job || f.tool) continue;
    const k = TOOLS.find(k => h.res[k] >= 1);
    if (!k) break;
    // Gutes Werkzeug hält länger
    h.res[k]--; f.tool = { k, d: toolDays(h, k) }; r.tools++; count(h, 'used', k, 1);
  }
  // Kutschen: Wer nicht mehr trägt, stellt seine zurück. Dann bekommt jeder Träger eine, solange welche da sind.
  for (const f of h.folk) if (f.wagen && f.job !== 'carry') { f.wagen = false; h.res.kutsche = Math.min(cap(h), h.res.kutsche + 1); }
  r.wagen = 0;
  for (const f of ranked(h)) if (f.job === 'carry' && !f.wagen && h.res.kutsche >= 1) { h.res.kutsche--; f.wagen = true; r.wagen++; count(h, 'used', 'kutsche', 1); }
  // Laternen für die Träger, genauso wie die Kutschen
  for (const f of h.folk) if (f.laterne && f.job !== 'carry') { f.laterne = false; h.res.laterne = Math.min(cap(h), h.res.laterne + 1); }
  const need = kingNeeds(h);
  r.laterne = 0;
  for (const f of ranked(h)) if (f.job === 'carry' && !f.laterne && spare(h, 'laterne', need) >= 1) { h.res.laterne--; f.laterne = true; r.laterne++; count(h, 'used', 'laterne', 1); }
  // Filzstiefel: die alten laufen sich ab, neue bekommen zuerst die Träger
  r.stiefel = 0;
  for (const f of h.folk) if (f.stiefel && f.job) f.stiefel--;
  const walks = f => (f.job === 'carry' ? 0 : f.job === 'both' ? 1 : 2);
  for (const f of [...h.folk].filter(f => f.job && !f.stiefel).sort((a, b) => walks(a) - walks(b) || a.id - b.id)) { if (spare(h, 'stiefel', need) < 1) break; h.res.stiefel--; f.stiefel = BOOT_DAYS; r.stiefel++; count(h, 'used', 'stiefel', 1); }
  // Seife fürs Badhaus: Reicht sie für alle, sind morgen alle noch etwas flotter
  const bath = level(h, 'badhaus') ? Math.ceil(h.folk.length / SEIFE_FOR) : 0;
  h.seife = bath > 0 && spare(h, 'seife', need) >= bath;
  if (h.seife) { h.res.seife -= bath; count(h, 'used', 'seife', bath); }
  r.seife = h.seife ? bath : 0;
  // Gegrabene Stücke füllen sich mit Wasser
  const dug = [...Object.values(h.grid), ...Object.values(h.bach)].filter(c => c.neu);
  for (const c of dug) delete c.neu;
  if (dug.length) { h.rev++; r.dug = dug.length; }
  // Was heute gebaut oder versetzt wurde, gehört ab jetzt fest dazu
  for (const c of Object.values(h.grid)) { delete c.heute; delete c.umzug; delete c.schwung; if (c.lob && --c.lob <= 0) delete c.lob; }
  for (const f of h.folk) delete f.late;
  if (h.siegel && --h.siegel.d <= 0) h.siegel = null;
  eventNight(h, r);
  // Neuer Morgen
  h.day++;
  h.clock = 0;
  h.deeds = deedsPerDay(h);
  r.licht = h.today.licht || 0;
  h.last = { made: h.today.made || {}, used: h.today.used || {} };
  note(h, { ...h.last, sold: r.cart }, ...dayMoney(h));
  h.hist.t0 = h.taler; h.hist.e0 = h.earned;
  h.today = newDay();
  r.newSeason = seasonOf(h.day) !== season ? seasonOf(h.day) : null;
  if (season === 3 && r.newSeason !== null && !h.winterHunger) { h.fedWinters++; r.fedWinter = true; }
  if (r.newSeason === 3) h.winterHunger = false;
  // Zugefroren oder wieder aufgetaut: Die gemerkten Wege stimmen dann nicht mehr
  if (r.newSeason !== null && (r.newSeason === 3 || season === 3)) {
    if (digCount(h) || bachCount(h)) r.ice = r.newSeason === 3 ? 'zu' : 'auf';
    // Was noch auf dem Wasser war, kommt in den Vorrat
    for (const f of h.floss) h.res[f.g] = Math.min(cap(h), h.res[f.g] + f.n);
    h.floss = [];
    h.rev++;
  }
  if (r.newSeason !== null || !h.trend.length) rollTrend(h);
  if (h.cheer) h.cheer--;
  kingMorning(h, r);
  if (r.newSeason !== null) r.newFest = newFest(h);
  rollEvent(h);
  r.event = h.event;
  if (h.konrad && h.rank >= 2) r.konrad = konradMorning(h);
  return r;
}

// Die Schreibstube in der Nacht: je Stufe 2 Wissen, mit Papier 2 mehr, mit Brillen noch 1. Dazu lesen die Gelehrten ein Buch.
export function wissenNight(h) {
  const c = buildings(h, 'schreibstube')[0], lvl = c?.lvl || 0, need = lvl ? kingNeeds(h) : {};
  const papier = Math.min(lvl, Math.floor(spare(h, 'papier', need))), brille = Math.min(lvl, c?.brille || 0), buch = lvl && spare(h, 'buecher', need) >= 1 ? 1 : 0;
  return { lvl, papier, brille, buch, n: WISSEN * lvl + PAPER_WISSEN * papier + GLASSES_WISSEN * brille + BOOK_WISSEN * buch };
}
function nightWissen(h, r) {
  const c = buildings(h, 'schreibstube')[0];
  if (!c) return;
  // Neue Brillen halten für immer
  while ((c.brille || 0) < c.lvl && spare(h, 'brille') >= 1) { h.res.brille--; c.brille = (c.brille || 0) + 1; count(h, 'used', 'brille', 1); r.brille = (r.brille || 0) + 1; }
  const w = wissenNight(h);
  if (w.papier) { h.res.papier -= w.papier; count(h, 'used', 'papier', w.papier); }
  if (w.buch) { h.res.buecher--; count(h, 'used', 'buecher', 1); r.buch = BOOK_WISSEN; }
  r.papier = w.papier;
  r.wissen = gainWissen(h, w.n);
}

// ---------- Aufzeichnungen für das Warenbuch ----------
// Einen Tag an alle Listen anhängen. Gemerkt werden nur Waren, von denen es in der Zeit überhaupt etwas gab.
function note(h, day, taler, spent) {
  const s = h.hist;
  s.n = Math.min(HIST_DAYS, s.n + 1);
  const push = (l, v) => { l.push(v); while (l.length > HIST_DAYS) l.shift(); };
  for (const part of ['made', 'used', 'sold']) for (const g of ALL) {
    const n = Math.max(0, Math.round(day[part]?.[g] || 0));
    if (!n && !s[part][g]) continue;
    push((s[part][g] ||= []), n);
    if (!s[part][g].some(Boolean)) delete s[part][g];
  }
  push(s.taler, taler); push(s.spent, spent); push(s.folk, h.folk.length);
}
// Heute eingenommen und ausgegeben
const dayMoney = h => { const got = Math.max(0, h.earned - (h.hist.e0 ?? 0)); return [got, Math.max(0, (h.hist.t0 ?? 20) + got - h.taler)]; };
// Die letzten Tage als Zahlen, heute ganz rechts: [{ day, now, made, used, sold }] oder für what = 'taler' { taler, spent } und 'folk' { folk }.
// goods = eine Ware, eine Liste von Waren oder nichts (alle zusammen)
export function history(h, days, goods = null) {
  const s = h.hist, l = goods ? [].concat(goods) : ALL, [got, spent] = dayMoney(h), out = [];
  const at = (a, back) => a?.[a.length - back] ?? 0, all = (t, back) => l.reduce((n, g) => n + at(t[g], back), 0), now = t => l.reduce((n, g) => n + Math.max(0, t?.[g] || 0), 0);
  for (let i = Math.min(days - 1, s.n); i > 0; i--) out.push({ day: h.day - i, made: all(s.made, i), used: all(s.used, i), sold: all(s.sold, i), taler: at(s.taler, i), spent: at(s.spent, i), folk: at(s.folk, i) });
  out.push({ day: h.day, now: true, made: now(h.today.made), used: now(h.today.used), sold: 0, taler: got, spent, folk: h.folk.length });
  return out;
}

// Die Waren eines Tages, was am meisten bewegt wurde zuerst (back = vor so vielen Tagen, 0 = heute)
export function dayGoods(h, back) {
  const from = part => g => (back ? h.hist[part][g]?.[h.hist[part][g].length - back] || 0 : Math.max(0, h.today[part]?.[g] || 0)), [made, used, sold] = ['made', 'used', 'sold'].map(from);
  return ALL.map(g => ({ g, made: made(g), used: used(g), sold: back ? sold(g) : 0 })).filter(o => o.made + o.used + o.sold > 0).sort((a, b) => b.made + b.used + b.sold - a.made - a.used - a.sold);
}

// ---------- Ritter und Schatztruhen ----------
export const knights = h => h.folk.filter(f => f.ritter).length;
// So viel von einer Ware nehmen die Räuber heute Nacht mit (die Hälfte von allem über der Grenze, weniger mit Rittern)
export function raidLoss(h, e, g) {
  const band = e.band || bandOf(h);
  return Math.max(0, Math.floor((h.res[g] - e.limit) / (towerOk(h) ? 4 : 2) * (1 - Math.min(band, knights(h)) / band)));
}
export const bandOf = h => Math.max(2, Math.ceil(h.folk.length / BAND_POP));
// Jemanden zum Ritter schlagen (ohne f: wer am längsten arbeitet). Gibt den Ritter oder einen Fehlertext zurück.
export function makeKnight(h, f = null) {
  const xp = o => sum(o.xp);
  f ||= h.folk.filter(o => !o.ritter).sort((a, b) => !!b.job - !!a.job || xp(b) - xp(a))[0];
  if (!f || f.ritter) return f ? 'Das ist schon ein Ritter.' : 'Alle Einwohner sind schon Ritter.';
  if (h.res.ritter < 1) return 'Dafür brauchst du eine Ritterausrüstung aus der Waffenkammer.';
  h.res.ritter--; f.ritter = true; count(h, 'used', 'ritter', 1);
  return f;
}
// Eine Schatztruhe im Vorrat aufstellen: für immer mehr Platz. Gibt einen Fehlertext oder null zurück.
export function placeChest(h) {
  if ((h.schatz || 0) >= SCHATZ_MAX) return `Mehr als ${SCHATZ_MAX} Schatztruhen passen nicht hinein.`;
  if (h.res.schatz < 1) return 'Dafür brauchst du eine Schatztruhe aus der Goldschmiede.';
  h.res.schatz--; h.schatz = (h.schatz || 0) + 1; count(h, 'used', 'schatz', 1);
  return null;
}

// ---------- Der König: Ränge, Aufträge und Wünsche ----------
export const deedsPerDay = h => DEEDS + (h.rank >= 2 ? 1 : 0);
export const rankOf = h => RANKS[h.rank];
const missingOf = (give, given = {}) => Object.fromEntries(Object.entries(give).map(([g, n]) => [g, n - (given[g] || 0)]).filter(e => e[1] > 0));
// Stand eines Auftrags: { done, have, need } (bei Lieferungen zählt der Wert aller Teile, left = was noch fehlt)
export function orderState(h, o) {
  if (!o.give) { const have = Math.min(o.need, o.get(h)); return { done: have >= o.need, have, need: o.need }; }
  const left = missingOf(o.give, h.given[o.id]), need = sum(o.give);
  return { done: !Object.keys(left).length, have: need - sum(left), need, left };
}
// Was noch gebraucht wird: für die Aufträge und den Wunsch des Königs, für das nächste Fest und fürs Roden (ohne Taler)
export function kingNeeds(h) {
  const out = {}, add = l => { for (const [g, n] of Object.entries(l)) if (g !== 'taler') out[g] = (out[g] || 0) + n; };
  for (const o of rankOf(h).orders) if (o.give) add(orderState(h, o).left);
  if (h.wish) add(missingOf(h.wish.give, h.wish.given));
  add(festNeeds(h));
  add(clearNeeds(h));
  return out;
}
export const wishLeft = h => (h.wish ? missingOf(h.wish.give, h.wish.given) : {});
// Alles abgeben, was da ist. id = Auftrag oder 'wish'. Gibt { got: { Ware: Menge }, done, taler } oder einen Fehlertext zurück.
export function deliver(h, id) {
  const o = id === 'wish' ? h.wish : rankOf(h).orders.find(o => o.id === id);
  if (!o?.give) return 'Hier gibt es nichts zu liefern.';
  const given = id === 'wish' ? h.wish.given : (h.given[id] ||= {}), got = {};
  for (const [g, n] of Object.entries(missingOf(o.give, given))) {
    const k = Math.min(n, Math.floor(have(h, g)));
    if (k <= 0) continue;
    got[g] = k; given[g] = (given[g] || 0) + k;
    if (g === 'taler') h.taler -= k; else { h.res[g] -= k; count(h, 'used', g, k); }
  }
  if (!sum(got)) return 'Davon ist gerade nichts im Vorrat.';
  const done = !Object.keys(missingOf(o.give, given)).length;
  let taler = 0;
  if (done && id === 'wish') {
    // Für gute Ware legt der König etwas drauf
    const gs = Object.keys(o.give);
    taler = Math.round(h.wish.pay * gs.reduce((n, g) => n + guetePrice(h, g), 0) / gs.length);
    h.taler += taler; h.earned += taler;
    h.wishes++; h.wish = null; h.nextWish = h.day + WISH_PAUSE;
    h.gunst = Math.min(GUNST_MAX, h.gunst + 1);
  }
  return { got, done, taler };
}
// Sind alle Aufträge geschafft, steigt man auf. Gibt den neuen Rang zurück (oder null).
export function checkRank(h) {
  const r = rankOf(h);
  if (!r.orders.length || !r.orders.every(o => orderState(h, o).done)) return null;
  h.rank++; h.given = {};
  const n = rankOf(h);
  h.taler += n.taler; h.earned += n.taler;
  gainWissen(h, RANK_WISSEN);
  if (h.rank === 2) h.deeds++;
  return n;
}
export const wishPay = h => (level(h, 'hofkutsche') ? WISH_PAY_KUTSCHE : WISH_PAY);
// Der König ist enttäuscht. Bei null Herzen schickt er zwei Wochen lang keinen Boten.
function loseFavor(h) { h.gunst = Math.max(0, h.gunst - 1); if (!h.gunst && !h.wish) h.nextWish = Math.max(h.nextWish, h.day + GUNST_BAD); }
// So viel Mal den normalen Preis legt er bei guter Gunst noch drauf
export const gunstPay = h => (h.gunst >= GUNST_GOOD ? GUNST_PAY : 1);
// Morgens: ein Wunsch läuft ab, oder ein neuer kommt
function kingMorning(h, r) {
  if (h.wish && h.day > h.wish.by) {
    // Zu spät: Was schon geliefert ist, bezahlt der König zum normalen Preis
    const t = Object.entries(h.wish.given).reduce((s, [g, n]) => s + Math.floor((PRICE[g] || 0) * n), 0);
    h.taler += t; h.earned += t;
    r.wishLost = { taler: t }; h.wish = null; h.nextWish = h.day + WISH_PAUSE;
    loseFavor(h);
  }
  if (h.wish || h.day < h.nextWish) return;
  // Nach der Schmollpause gibt der König dir eine neue Chance
  h.gunst = Math.max(1, h.gunst);
  // Etwas, das im Tal wirklich entsteht. Höhere Ränge: lieber Waren als Rohstoffe
  const busy = g => Object.keys(h.grid).some(k => (h.grid[k].type === 'land' ? cropOf(h.grid[k]) === g && cropMult(h, h.grid[k]) > 0 : active(h.grid[k]).some(p => RECIPES[h.grid[k].id][p.i].out === g)));
  const goods = GOODS.filter(g => sells(g) && h.made[g] >= 4 && busy(g)), raw = RAW.filter(g => sells(g) && h.made[g] >= 10 && busy(g) && (g !== 'getreide' || seasonOf(h.day) < 2));
  const pool = goods.length && rand(h) < 0.5 + 0.15 * h.rank ? goods : raw.length ? raw : goods;
  if (!pool.length) return;
  const g = pickOne(h, pool), worth = 25 + 45 * h.rank ** 1.6 + Math.min(1500, h.earned * 0.012);
  // Nie mehr, als bisher schon einmal hergestellt wurde (sonst wäre es nicht zu schaffen)
  const round = x => (x >= 20 ? Math.round(x / 5) * 5 : Math.max(3, Math.round(x)));
  const n = round(Math.min(40 + 35 * h.rank, worth * (0.8 + rand(h) * 0.5) / PRICE[g], Math.max(PRICE[g] > 100 ? 3 : 6, h.made[g] * 0.4)));
  h.wish = { give: { [g]: n }, given: {}, by: h.day + WISH_DAYS, pay: Math.ceil(n * PRICE[g] * wishPay(h) * gunstPay(h) * (1 + HALL_BONUS * level(h, 'rathaus') / 100)) + 5 };
  r.wish = h.wish;
}

// ---------- Gefragte Waren und Ereignisse ----------
// Jede Jahreszeit sind ein Rohstoff und zwei Waren gefragt (mit Fernhandel vier). Es sind Dinge, die man schon herstellt (oder bald herstellen kann).
function rollTrend(h) {
  const raw = RAW.filter(g => sells(g) && (h.made[g] > 0 || g === 'holz'));
  h.trend = [pickOne(h, raw)];
  fillTrend(h);
}
export function fillTrend(h) {
  const goods = GOODS.filter(g => sells(g) && h.made[g] > 0 && !h.trend.includes(g));
  while (h.trend.length < trendSize(h) && goods.length) h.trend.push(goods.splice(Math.floor(rand(h) * goods.length), 1)[0]);
}
// Wegen des Wetters und der Leute: an etwa jedem zweiten Tag passiert etwas
function rollEvent(h) {
  const last = h.event?.type, spread = last === 'krank' && !h.event.done && !h.event.again;
  for (const f of h.folk) f.ill = false;
  h.event = null;
  // Ohne Tee hat sich noch jemand angesteckt
  if (spread && !level(h, 'badhaus')) { const n = makeIll(h, 2); if (n) { h.event = { type: 'krank', n, again: true, pay: n * TEE }; return; } }
  if (h.day < EVENT_FROM || rand(h) > (last ? 0.3 : 0.6)) return;
  const pop = h.folk.length, free = homes(h) - pop, s = seasonOf(h.day), limit = Math.max(30, Math.floor(cap(h) / 2));
  const lands = [...new Set(Object.entries(h.grid).filter(([k, c]) => c.type === 'land' && !resting(h, ...unkey(k)) && workersAt(h, k).length).map(([, c]) => c.res))];
  const deals = SHOP.filter(i => i.kind === 'building' && i.cost.taler >= 30 && !i.max && unlocked(h, i));
  // Werkstätten, in denen gerade gearbeitet wird, und feine Waren, die teuersten zuerst
  const crafts = Object.keys(h.grid).filter(k => isShop(h.grid[k]) && workersAt(h, k).length);
  const fine = GOODS.filter(g => sells(g) && h.res[g] >= 1 && gueteOf(h, g) >= 50).sort((a, b) => PRICE[b] - PRICE[a]);
  const treat = ['brot', 'bier', 'getreide'].find(g => h.res[g] >= Math.ceil(pop / 2) + (g === 'getreide' ? eatNeed(h) : 0));
  const pool = [
    [4, 'ernte', () => { if (!lands.length) return null; const res = pickOne(h, lands); return { res, good: Object.values(h.grid).filter(c => c.type === 'land' && c.res === res).every(c => c.alt) ? LAND_ALT[res].good : res }; }],
    [3, 'baumeister', () => deals.length && { item: pickOne(h, deals).id }],
    [4, 'haendler', () => ({ offers: rollOffers(h) })],
    [free >= 1 && s !== 3 ? 3 : 0, 'familie', () => ({ n: Math.min(free, 1 + Math.floor(rand(h) * Math.min(3, 1 + h.rank))), kind: lackKind(h) })],
    [free >= 1 && h.rank >= 1 && lackKind(h) ? 2 : 0, 'gesell', () => ({ kind: lackKind(h) })],
    [h.rank >= 1 && crafts.length >= 2 ? 3 : 0, 'streit', () => { const a = pickOne(h, crafts); return { at: [a, pickOne(h, crafts.filter(k => k !== a))] }; }],
    [h.rank >= 2 && fine.length ? 3 : 0, 'pruefer', () => ({ goods: fine.slice(0, 3) })],
    [treat && pop >= 8 && !h.cheer ? 3 : 0, 'fest', () => ({ res: treat, n: Math.ceil(pop / 2) })],
    [s === 0 || s === 2 ? 4 : 1, 'sturm', () => ({})],
    [pop >= 8 && !level(h, 'badhaus') ? (s === 3 ? 5 : 2) : 0, 'krank', () => { const n = Math.ceil(pop / 5); return { n, pay: n * TEE }; }],
    [h.rank >= 1 && ALL.some(g => h.res[g] > limit + 10) ? 4 : 0, 'raeuber', () => ({ limit, band: bandOf(h), pay: 10 + pop * 2 })],
  ].filter(e => e[0] && e[1] !== h.lastEvent);
  let w = rand(h) * pool.reduce((n, e) => n + e[0], 0);
  const e = pool.find(e => (w -= e[0]) < 0) || pool[0], data = e[2]();
  if (!data) return;
  h.event = { type: e[1], ...data };
  h.lastEvent = e[1];
  if (e[1] === 'krank') { h.event.n = makeIll(h, data.n); h.event.pay = h.event.n * TEE; if (!h.event.n) h.event = null; }
}
// So viele Leute werden krank (wer Filzstiefel trägt, bleibt gesund). Gibt zurück, wie viele es sind.
function makeIll(h, n) {
  const left = h.folk.filter(f => !f.stiefel), k = Math.min(n, left.length);
  for (let i = 0; i < k; i++) left.splice(Math.floor(rand(h) * left.length), 1)[0].ill = true;
  return k;
}
// Welcher Beruf fehlt gerade am meisten? (Werkstatt, deren bester Arbeiter noch am wenigsten kann)
export function lackKind(h) {
  const kinds = [...new Set(Object.values(h.grid).filter(isShop).map(c => TRADE[c.id]))], best = k => Math.max(0, ...h.folk.map(f => levelIn(f, k)));
  return kinds.sort((a, b) => best(a) - best(b) || KINDS.indexOf(a) - KINDS.indexOf(b))[0] || null;
}
// So viel Sturmholz könnten die Feldleute heute noch sammeln: etwa so viel, wie sie sonst geerntet hätten
export function stormWood(h) {
  const left = (WORK_TO - Math.max(h.clock, WORK_FROM)) / (WORK_TO - WORK_FROM);
  return left <= 0 ? 0 : Math.floor(h.folk.filter(f => f.job && f.job !== 'carry' && h.grid[f.at]?.type === 'land').reduce((n, f) => n + estimate(h, f).n, 0) * left);
}
// Muss der Fürst heute noch etwas entscheiden? (Wer nichts sagt, bekommt die erste Möglichkeit oder gar nichts)
export const eventOpen = h => !!h.event && !h.event.done && h.event.type !== 'baumeister' && (h.event.type !== 'haendler' || h.event.offers.some(o => !o.done)) && (h.event.type !== 'sturm' || stormWood(h) > 0) && !h.event.sold;
// Was am Ende des Tages von selbst passiert, wenn niemand geantwortet hat
function eventNight(h, r) {
  const e = h.event;
  if (!e || e.done) return;
  if (e.type === 'familie') { r.familie = Math.min(e.n, Math.max(0, homes(h) - h.folk.length)); for (let i = 0; i < r.familie; i++) addFolk(h); }
  if (e.type === 'gesell') r.gesell = gainWissen(h, GESELL_WISSEN);
  if (e.type === 'pruefer') { loseFavor(h); r.pruefer = true; }
}
// Drei Angebote des Wanderhändlers: gegen Taler (günstig), gegen etwas, das man viel hat, und er kauft etwas teuer
function rollOffers(h) {
  const known = ALL.filter(g => g !== 'gold' && sells(g) && (h.made[g] > 0 || PRICE[g] < 25)), own = known.filter(g => h.res[g] >= 5), out = [], size = 12 + h.rank * 25 + h.folk.length;
  const amount = (g, v) => Math.max(2, Math.round(v / PRICE[g]));
  const a = pickOne(h, known), n = amount(a, size);
  out.push({ give: { taler: Math.ceil(n * PRICE[a] * 0.8) }, get: { [a]: n } });
  if (own.length) {
    const g = pickOne(h, own), k = Math.min(h.res[g], amount(g, size)), b = pickOne(h, known.filter(x => x !== g));
    out.push({ give: { [g]: k }, get: { [b]: Math.max(1, Math.round(k * PRICE[g] * 1.2 / PRICE[b])) } });
    const c = pickOne(h, own), m = Math.min(h.res[c], amount(c, size));
    out.push({ give: { [c]: m }, get: { taler: Math.ceil(m * PRICE[c] * 1.6) } });
  }
  return out;
}
// Räuber in der Nähe: alles über der Grenze zum halben Grundpreis verkaufen { goods, n, taler }
export function quickSale(h, e = h.event) {
  const goods = Object.fromEntries(ALL.filter(g => sells(g) && h.res[g] > e.limit).map(g => [g, Math.floor(h.res[g] - e.limit)])), n = sum(goods);
  return { goods, n, taler: Math.floor(Object.entries(goods).reduce((t, [g, k]) => t + k * PRICE[g] / 2, 0)) };
}
// Auf das Ereignis antworten: i = Nummer der Möglichkeit (oder des Angebots). Gibt einen Fehlertext oder null zurück.
export function answerEvent(h, i = 0) {
  const e = h.event;
  if (!e) return 'Heute ist nichts Besonderes.';
  if (e.type === 'haendler') {
    const o = e.offers[i];
    if (!o || o.done) return 'Dieses Angebot ist schon weg.';
    if (!canPay(h, o.give)) return 'Das hast du gerade nicht.';
    for (const [g, n] of Object.entries(o.get)) if (g !== 'taler' && h.res[g] - (o.give[g] || 0) + n > cap(h)) return 'So viel passt nicht in den Vorrat.';
    pay(h, o.give);
    for (const [g, n] of Object.entries(o.get)) { if (g === 'taler') { h.taler += n; h.earned += n; } else h.res[g] += n; }
    o.done = true;
    return null;
  }
  if (e.done) return 'Das ist schon erledigt.';
  if (e.type === 'fest') {
    if (h.res[e.res] < e.n) return 'Dafür reicht der Vorrat nicht.';
    h.res[e.res] -= e.n; count(h, 'used', e.res, e.n); h.cheer = CHEER_DAYS; e.done = true;
    return null;
  }
  if (e.type === 'raeuber') {
    if (i === 1) {
      // Alles über der Grenze schnell zum halben Preis verkaufen
      const l = quickSale(h, e);
      if (!l.n) return 'Gerade liegt nirgends zu viel.';
      for (const [g, n] of Object.entries(l.goods)) { h.res[g] -= n; h.sold += n; }
      h.taler += l.taler; h.earned += l.taler; e.sold = l.taler;
      return null;
    }
    if (h.taler < e.pay) return 'Dafür reichen die Taler nicht.';
    h.taler -= e.pay; e.done = true;
    return null;
  }
  const room = homes(h) - h.folk.length;
  if (e.type === 'ernte') { e.pick = i; e.done = true; return null; }
  if (e.type === 'sturm') {
    const n = stormWood(h);
    if (!n) return 'Heute ist es dafür zu spät.';
    const k = store(h, 'holz', n);
    h.made.holz += k; count(h, 'made', 'holz', k);
    Object.assign(e, { pick: 1, wood: k, done: true });
    return null;
  }
  if (e.type === 'krank') {
    if (h.taler < e.pay) return 'Dafür reichen die Taler nicht.';
    h.taler -= e.pay; e.done = true;
    for (const f of h.folk) f.ill = false;
    return null;
  }
  if (e.type === 'familie') {
    if (room < 1) return 'Gerade ist kein Wohnplatz frei.';
    if (i === 1 && !e.kind) return 'Gibt es nicht.';
    if (i === 1) addMaster(h, e.kind, FAMILIE_LEVEL); else for (let j = 0; j < Math.min(e.n, room); j++) addFolk(h);
    e.pick = i; e.done = true;
    return null;
  }
  if (e.type === 'gesell') {
    if (i === 1) gainWissen(h, GESELL_WISSEN);
    else {
      if (room < 1) return 'Gerade ist kein Wohnplatz frei.';
      if (h.taler < GESELL_COST) return 'Dafür reichen die Taler nicht.';
      h.taler -= GESELL_COST; addMaster(h, e.kind, GESELL_LEVEL);
    }
    e.pick = i; e.done = true;
    return null;
  }
  if (e.type === 'streit') {
    const c = h.grid[e.at[i]];
    if (!isShop(c)) return 'Diese Werkstatt gibt es nicht mehr.';
    c.lob = STREIT_DAYS; e.pick = i; e.done = true;
    return null;
  }
  if (e.type === 'pruefer') {
    const g = e.goods[i];
    if (!g || h.res[g] < 1) return 'Davon ist gerade nichts im Vorrat.';
    h.res[g]--; count(h, 'used', g, 1);
    h.siegel = { g, d: SIEGEL_DAYS }; e.pick = i; e.done = true;
    return null;
  }
  return 'Da kannst du nichts tun.';
}

// ---------- Freie Leute verteilen ----------
// Gibt allen, die nichts zu tun haben, eine sinnvolle Arbeit: erst genug Essen, dann volle Stapel abholen, dann das, was am meisten bringt.
// Gibt zurück, wer wohin ging: [{ f, at }]
export function autoAssign(h) {
  const out = [], king = kingNeeds(h), winter = seasonOf(h.day) === 3;
  const day = k => (WORK_TO - workFrom(h)) * 0.7 / (BASKET_MIN + 2 * WALK * distance(h, k, 'store')) * basketSize(h, k);
  const fits = k => workersAt(h, k).length < MAX_WORKERS;
  const keys = Object.keys(h.grid);
  // Wie viel Getreide kommt schon jeden Tag? Im Herbst wird für den Winter vorgesorgt.
  const grain = () => keys.filter(k => h.grid[k].res === 'getreide').reduce((n, k) => n + day(k) * workersAt(h, k).length, 0);
  const wantGrain = () => (winter ? 0 : eatNeed(h) * 1.2 + Math.max(0, keepFood(h) - h.res.getreide) / SEASON_DAYS);
  const used = usedGoods(h);
  const value = k => {
    const c = h.grid[k];
    if (c.type !== 'land' && !isShop(c)) return -1;
    if (!fits(k) || (c.type === 'land' && resting(h, ...unkey(k)))) return -1;
    let g = goodOf(c), v;
    if (c.type === 'land') v = (PRICE[g] || (used.has('gold') ? 5 : 0.1)) * day(k);
    else {
      // Nur, wenn die Zutaten für ein paar Körbe reichen (auch für die, die hier schon arbeiten)
      const n = workersAt(h, k).length + 1;
      const r = todo(h, c).map(p => recipesOf(h, c.id)[p.i]).find(r => Object.entries(r.in).every(([i, m]) => (c.in[i] || 0) + inStore(h, i) >= m * mult(c, r) * 2 * n));
      if (!r) return -1;
      g = r.out;
      v = Math.max(2, (g === 'taler' ? r.n : PRICE[g] * r.n) - Object.entries(r.in).reduce((s, [i, m]) => s + (PRICE[i] || 3) * m * 0.5, 0)) * c.lvl * 5;
    }
    if (g === 'taler') return v;
    // Was der König möchte oder was fast leer ist, zuerst. Wovon mehr als genug da ist, zuletzt.
    if ((king[g] || 0) > h.res[g]) v = v * 2 + 30;
    else if (h.res[g] < 10) v = v * 1.5 + 5;
    if (h.res[g] >= cap(h) * 0.8) v *= 0.1;
    return v / (1 + workersAt(h, k).length * 0.2);
  };
  // Im Winter: Wer auch auf ruhenden Feldern arbeiten kann, geht zuerst dorthin
  if (winter) for (const f of freeFolk(h)) {
    const k = keys.filter(k => h.grid[k].type === 'land' && resting(h, ...unkey(k)) && fits(k) && fxFor(f, h.grid[k].res).winter).sort((a, b) => boostOf(h, ...unkey(b)) - boostOf(h, ...unkey(a)))[0];
    if (k && !setJob(h, f, 'both', k, 'store')) out.push({ f, at: k });
  }
  for (let left = freeFolk(h); left.length; left = freeFolk(h)) {
    let k = null, job = null;
    if (grain() < wantGrain()) k = keys.filter(k => h.grid[k].res === 'getreide' && value(k) >= 0).sort((a, b) => day(b) - day(a))[0] || null;
    if (!k && h.special) {
      const full = problems(h).find(p => p.why === 'stapel' && !h.folk.some(o => o.job === 'carry' && o.at === p.k));
      if (full) { k = full.k; job = 'carry'; }
    }
    if (!k) { const best = keys.map(k => [value(k), k]).filter(e => e[0] >= 0).sort((a, b) => b[0] - a[0])[0]; k = best ? best[1] : null; }
    if (!k) break;
    if (!job) job = h.special && h.folk.some(o => o.job === 'carry' && o.at === k) ? 'work' : 'both';
    // Von allen Freien geht, wer das am besten kann
    const f = bestOf(left, job === 'carry' ? 'carry' : kindAt(h.grid[k]));
    if (setJob(h, f, job, k, 'store')) break;
    out.push({ f, at: k });
  }
  return out;
}
// Alle nach Können verteilen: Die Aufgaben bleiben, wie sie sind, aber jede bekommt, wer sie am besten kann (auch Freie tauschen mit).
// Danach bekommen die übrigen Freien eine Arbeit. Gibt { moved: [{ f, at }], added } zurück.
const STAY = 5;   // so viel besser muss ein Tausch insgesamt sein, sonst bleibt alles, wie es ist
export function sortFolk(h) {
  const folk = h.folk.filter(f => !f.rode), n = folk.length;
  const slots = folk.map(f => (f.job ? { job: f.job, at: f.at, to: f.to, kind: workKind(h, f), wagen: !!f.wagen, rests: f.job !== 'carry' && resting(h, ...unkey(f.at)) } : null));
  const val = (i, s) => (slots[s] ? fit(folk[i], slots[s].kind, slots[s].rests) : 0);
  const at = folk.map((_, i) => i);   // at[i] = Aufgabe von Person i
  for (let again = true, r = 0; again && r < 12; r++) {
    again = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (slots[at[i]] === slots[at[j]] || slots[at[i]]?.kind === slots[at[j]]?.kind && slots[at[i]]?.rests === slots[at[j]]?.rests) continue;
      if (val(i, at[j]) + val(j, at[i]) > val(i, at[i]) + val(j, at[j]) + STAY) { [at[i], at[j]] = [at[j], at[i]]; again = true; }
    }
  }
  const change = folk.map((f, i) => [f, slots[at[i]]]).filter(([, s], i) => s !== slots[i]);
  for (const [f] of change) { f.wagen = false; setJob(h, f, null); }
  const moved = [];
  for (const [f, s] of change) if (s) { if (!setJob(h, f, s.job, s.at, s.to)) moved.push({ f, at: s.at === 'store' ? s.to : s.at }); f.wagen = s.wagen; }
  return { moved, added: autoAssign(h).length };
}
// Vogt Konrad am Morgen: holt die Leute im Winter von den ruhenden Feldern, schickt sie im Frühling zurück und verteilt alle Freien
function konradMorning(h) {
  for (const f of h.folk) {
    const b = f.back;
    if (b && h.grid[b.at] && !resting(h, ...unkey(b.at)) && !jobBlock(h, f, b.job, b.at, b.to)) setJob(h, f, b.job, b.at, b.to);
  }
  const moved = [];
  for (const f of h.folk) {
    if (!f.job || f.at === 'store' || h.grid[f.at].type !== 'land' || !resting(h, ...unkey(f.at)) || stackOf(h, f.at) || fxOf(h, f).winter) continue;
    const back = { job: f.job, at: f.at, to: f.to };
    setJob(h, f, null); moved.push([f, back]);
  }
  const n = autoAssign(h).length;
  for (const [f, back] of moved) f.back = back;
  return n;
}

// ---------- Laden ----------
// Dinge aus dem Forschungsbaum gibt es, sobald sie erforscht sind, alles andere ab einem Rang oder von Anfang an
export const visible = (h, item) => { const n = nodeOf(item.id); return n ? known(h, n.id) || nodeVisible(h, n) : h.earned >= (item.need || 0) && h.rank >= (item.rank || 0); };
export const researched = (h, item) => !isTech(item) || known(h, item.id);
export const unlocked = (h, item) => visible(h, item) && researched(h, item);
export const soldOut = (h, item) => !!item.max && (h.bought[item.id] || 0) >= item.max;
// Preis für das nächste Stück (jedes weitere kostet etwas mehr, auf ganze Zahlen gerundet)
export function price(h, item) {
  if (item.kind === 'bach' || item.kind === 'fluss') return { taler: Math.ceil(item.kind === 'bach' ? bachNext(h) : digNext(h)) };
  const f = 1 + (item.add || 0) * (h.bought[item.id] || 0);
  const half = h.event?.type === 'baumeister' && h.event.item === item.id ? 0.5 : 1;
  return Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, Math.ceil(v * f * (k === 'taler' ? half : 1))]).filter(e => e[1] > 0));
}
export const have = (h, k) => (k === 'taler' ? h.taler : h.res[k] || 0);
export const canPay = (h, cost) => Object.entries(cost).every(([k, v]) => have(h, k) >= v);
export function pay(h, cost) {
  for (const [k, v] of Object.entries(cost)) { if (k === 'taler') h.taler -= v; else { h.res[k] -= v; count(h, 'used', k, v); } }
}

// Wo darf etwas hin?
export function targets(h, item) {
  const out = [];
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (canPlace(h, item, x, y)) out.push([x, y]);
  return out;
}
export function canPlace(h, item, x, y) {
  if (!isOpen(h, x, y) || h.grid[key(x, y)] || ['fluss', 'bach', 'rad', 'roden'].includes(item.kind)) return false;
  // Hammerwerk und Ölmühle brauchen ein Wasserrad direkt daneben (auch schräg)
  if (item.wheel && !nextWheel(h, key(x, y))) return false;
  const near = list => list.map(([a, b]) => h.grid[key(x + a, y + b)]);
  if (item.kind === 'road') return near(N4).some(c => isRoad(c) || isTown(c));
  if (item.kind === 'settlement') return near(N4).some(isRoad) && !near(N8).some(isTown);
  if (item.kind === 'deko') return near(N8).some(c => c && c.type !== 'find' && c.type !== 'water');
  // Ein Lager darf auch einfach an der Straße stehen, dann nimmt es den Feldern keinen Platz weg
  if (item.id === 'lager' && near(N4).some(isRoad)) return true;
  // Landschaften und Gebäude stehen neben einer Siedlung (auch schräg) oder direkt am großen Fluss,
  // Hofwerkstätten und Meisterwerke auch am Rand: neben irgendetwas Gebautem
  return near(N8).some(c => isTown(c) || (atEdge(item) && c && c.type !== 'find')) || near(N4).some(isWater);
}
// Das Tal ist beim Rang Herzog oft schon voll: Diese Gebäude dürfen deshalb auch weiter draußen stehen
export const atEdge = item => !!item.work || (item.tab === 'werk' && !!item.rank);

// Etwas kaufen und hinstellen. Gibt einen Fehlertext zurück, oder null, wenn es geklappt hat.
export function buy(h, id, x, y) {
  const item = shopItem(id);
  if (!item) return 'Gibt es nicht.';
  if (!unlocked(h, item)) return 'Noch nicht freigeschaltet.';
  if (soldOut(h, item)) return 'Das gibt es nur einmal.';
  if (item.kind === 'deko' && !(h.deko[id] > 0)) return `Das gibt es nur beim ${FESTE[item.fest].name}, mit drei Sternen.`;
  const cost = price(h, item);
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  if (!canPlace(h, item, x, y)) return 'Dort geht das nicht.';
  pay(h, cost);
  h.bought[id] = (h.bought[id] || 0) + 1;
  if (item.kind === 'deko') h.deko[id]--;
  h.grid[key(x, y)] = item.kind === 'deko' ? { type: 'deko', id } : item.kind === 'land' ? { type: 'land', res: item.res, out: {} }
    : item.kind === 'building' ? newBuilding(item.id)
    : { type: item.kind };
  h.grid[key(x, y)].heute = cost;
  h.rev++;
  if (isShop(h.grid[key(x, y)])) h.special = true;
  return null;
}

// ---------- Abreißen, zurücknehmen und versetzen ----------
// Der Eintrag im Laden, zu dem ein Feld gehört
export const itemOf = c => SHOP.find(s => (c.type === 'land' ? s.kind === 'land' && s.res === c.res : c.type === 'deko' ? s.id === c.id : c.type === 'building' ? s.id === c.id : s.kind === (c.type === 'city' ? 'settlement' : c.type)));
const plus = (a, b) => { const o = { ...a }; for (const [g, n] of Object.entries(b)) o[g] = (o[g] || 0) + n; return o; };
// Was in einem Feld steckt: Kaufpreis, alle Ausbaustufen und der Anbau
function worth(c) {
  const item = itemOf(c);
  let cost = { ...item.cost };
  for (let l = 1; c.type === 'building' && l < c.lvl; l++) cost = plus(cost, stepCost(item, l));
  return c.add ? plus(cost, ADD_COST) : cost;
}
// Was gibt es beim Abreißen zurück? { Ware: Menge } oder null, wenn es nicht geht. Die Hälfte von allem, oder alles, wenn es heute erst gebaut wurde.
// Eine Straße geht nur weg, wenn danach noch jede Siedlung eine Straße hat.
export function removeGain(h, x, y) {
  const c = h.grid[key(x, y)];
  if (!c || (isTown(c) && !(c.heute && c.type === 'settlement')) || isWater(c) || c.id === 'kathedrale' || c.type === 'find') return null;
  // Das letzte Lager bleibt stehen, sonst wüsste niemand, wohin mit den Sachen
  if (c.id === 'lager' && byId(h, 'lager').length < 2) return null;
  if (c.type === 'deko') return {};
  // Die letzte Landschaft bleibt stehen, sonst gäbe es nichts mehr zu verdienen
  if (c.type === 'land' && Object.values(h.grid).filter(o => o.type === 'land').length < 2) return null;
  if (c.type === 'road' && N4.some(([a, b]) => isTown(h.grid[key(x + a, y + b)])
    && !N4.some(([p, q]) => (p + a || q + b) && isRoad(h.grid[key(x + a + p, y + b + q)])))) return null;
  if (itemOf(c).work) return {};
  return c.heute ? { ...c.heute } : Object.fromEntries(Object.entries(worth(c)).map(([g, n]) => [g, Math.floor(n / 2)]).filter(e => e[1] > 0));
}
export function remove(h, x, y) {
  const gain = removeGain(h, x, y), k = key(x, y), c = h.grid[k];
  if (!gain) return 'Das kann man nicht abreißen.';
  // Im Wirtshaus wohnen Leute: Sie brauchen erst einen anderen Platz
  if (c.id === 'wirtshaus' && homes(h) - PUB_BEDS * c.lvl < h.folk.length) return 'Im Wirtshaus wohnen noch Leute. Baue erst andere Wohnplätze.';
  // Wer hier zu tun hatte, ist wieder frei. Was hier liegt, kommt in den Vorrat.
  for (const f of h.folk) if (f.at === k || f.to === k) setJob(h, f, null);
  for (const part of [c.in, c.out]) for (const [g, n] of Object.entries(part || {})) h.res[g] = Math.min(cap(h), h.res[g] + n);
  const item = itemOf(c);
  if (h.bought[item.id] > 0) h.bought[item.id]--;
  // Ein Meisterwerk kommt zurück in den Vorrat und kann woanders wieder aufgestellt werden
  if (item.work) h.res[item.id]++;
  if (c.type === 'deko') h.deko[c.id] = (h.deko[c.id] || 0) + 1;
  delete h.grid[k];
  for (const [g, n] of Object.entries(gain)) { if (g === 'taler') h.taler += n; else { h.res[g] += n; if (c.heute) count(h, 'used', g, -n); } }
  h.rev++;
  rewalk(h, k);
  // Mit einem Lager weniger passt weniger hinein
  for (const g of ALL) h.res[g] = Math.min(h.res[g], cap(h));
  return null;
}
// Wer gerade bei k vorbeikam oder abgeben wollte (Ort, Lager), fängt seinen Weg neu an
function rewalk(h, k) { for (const f of h.folk) if (f.job && (f.here === k || f.go?.to === k)) setJob(h, f, f.job, f.at, f.to); }

// Versetzen: Haus, Feld oder Siedlung an einen anderen Platz. Stufe, Anbau, Vorräte und Leute ziehen mit, gearbeitet wird dort erst am nächsten Morgen.
// Preis in Talern (was heute erst gebaut wurde, zieht umsonst um) oder null, wenn es nicht geht (Straßen und Fluss)
export function moveCost(h, k) {
  const c = h.grid[k];
  if (!c || c.type === 'road' || c.type === 'find' || isWater(c)) return null;
  return c.heute || c.type === 'deko' || itemOf(c).work ? 0 : Math.max(MOVE_MIN, Math.round(((itemOf(c).cost.taler || 0) + (c.type === 'city' ? CITY_COST.taler : 0)) * MOVE_COST / 5) * 5);
}
export function moveTargets(h, k) {
  const c = h.grid[k];
  if (moveCost(h, k) === null) return [];
  // So tun, als wäre der alte Platz schon leer (dorthin zurück geht es aber nicht)
  const { [k]: _, ...grid } = h.grid, item = itemOf(c);
  return targets({ ...h, grid }, item).filter(([x, y]) => key(x, y) !== k);
}
export function moveTo(h, k, to) {
  const cost = moveCost(h, k), c = h.grid[k];
  if (cost === null) return 'Das kann man nicht versetzen.';
  if (!moveTargets(h, k).some(([x, y]) => key(x, y) === to)) return 'Dort geht das nicht.';
  if (h.taler < cost) return 'Dafür reicht es noch nicht.';
  h.taler -= cost;
  // Alle, die hier zu tun haben, lassen kurz los und bekommen am neuen Platz dieselbe Aufgabe
  const swap = p => (p === k ? to : p), crew = h.folk.filter(f => f.job && (f.at === k || f.to === k)).map(f => [f, f.job, swap(f.at), swap(f.to)]);
  for (const [f] of crew) setJob(h, f, null);
  delete h.grid[k];
  h.grid[to] = c;
  if (!c.heute && (c.type === 'land' || isShop(c))) c.umzug = true;
  h.rev++;
  for (const [f, job, at, b] of crew) setJob(h, f, job, at, b);
  for (const f of h.folk) {
    if (f.back) f.back = { ...f.back, at: swap(f.back.at), to: swap(f.back.to) };
    if (f.rode) f.rode = { ...f.rode, at: swap(f.rode.at), to: swap(f.rode.to), back: f.rode.back && { ...f.rode.back, at: swap(f.rode.back.at), to: swap(f.rode.back.to) } };
  }
  if (h.lessonAt === k) h.lessonAt = to;
  rewalk(h, k);
  raftsCheck(h);
  return null;
}

// ---------- Flussbau ----------
const openAt = h => (x, y) => isOpen(h, x, y);
export const digReason = (h, k, from, plan) => (isBach(k) ? bachBlock : digBlock)(h, openAt(h), k, from, plan);
// art = 'bach' oder 'fluss'
export const planDig = (h, from, list, art = 'fluss') => (art === 'bach' ? bachPlan : digPlan)(h, openAt(h), from, list);
export const digSpots = (h, art = 'fluss') => (art === 'bach' ? bachStarts(h, openAt(h)) : digStarts(h, openAt(h), GRID));
// Den Plan graben (kostet sofort, das Wasser kommt am nächsten Morgen). Gibt einen Fehlertext oder null zurück.
export function dig(h, from, list, art = 'fluss') {
  if (!unlocked(h, shopItem(art))) return 'Noch nicht freigeschaltet.';
  const plan = planDig(h, from, list, art);
  if (!plan.list.length || plan.list.length < list.length) return art === 'bach' ? 'So geht der Bach nicht weiter.' : 'So geht der Fluss nicht weiter.';
  if (!digEndsWell(plan)) return 'Unter der Brücke muss es noch weitergehen.';
  const cost = digCost(plan);
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  pay(h, cost);
  for (const [k, c] of Object.entries(plan.cells)) (art === 'bach' ? h.bach : h.grid)[k] = { ...c, neu: true };
  h.bought[art] = (h.bought[art] || 0) + plan.list.length;
  h.rev++;
  return null;
}
// Das letzte Stück zuschütten. Frisch Gegrabenes gibt alles zurück, sonst die Hälfte.
export function fillIn(h, k) {
  const c = waterAt(h, k);
  if (!c) return 'Hier ist kein Wasser.';
  if (!isEnd(h, k)) return `Schütte den ${isBach(k) ? 'Bach' : 'Fluss'} vom Ende her zu.`;
  if (c.rad) return 'Hier steht ein Wasserrad. Baue es erst ab.';
  // Nach einer Brücke, die über eine Straße führt, bleibt die Straße
  if (c.bridge && !c.road && !bridgeFree(h, k)) return 'An dieser Brücke hängt noch eine Siedlung.';
  h.taler += fillGain(c);
  if (isBach(k)) delete h.bach[k]; else if (c.road) h.grid[k] = { type: 'road' }; else delete h.grid[k];
  h.rev++;
  raftsCheck(h);
  return null;
}
// Wasserräder: hinstellen und wieder abbauen (die Hälfte kommt zurück, am selben Tag alles)
export const wheelSpots = h => Object.keys(h.grid).filter(k => isWater(h.grid[k]) && !wheelBlock(h, k));
export function buildWheel(h, k) {
  if (!unlocked(h, shopItem('wasserrad'))) return 'Noch nicht freigeschaltet.';
  const err = wheelBlock(h, k);
  if (err) return err;
  if (!canPay(h, WHEEL_COST)) return 'Dafür reicht es noch nicht.';
  pay(h, WHEEL_COST);
  h.grid[k].rad = true;
  h.bought.wasserrad = (h.bought.wasserrad || 0) + 1;
  h.rev++;
  return null;
}
export const wheelGain = () => Object.fromEntries(Object.entries(WHEEL_COST).map(([g, n]) => [g, Math.floor(n / 2)]));
export function removeWheel(h, k) {
  if (!h.grid[k]?.rad) return 'Hier steht kein Wasserrad.';
  delete h.grid[k].rad;
  for (const [g, n] of Object.entries(wheelGain())) { if (g === 'taler') h.taler += n; else h.res[g] = Math.min(cap(h), h.res[g] + n); }
  h.rev++;
  return null;
}
// Was treibt dieses Rad an? [Feld, ...]
export const wheelDrives = (h, k) => { const [x, y] = unkey(k); return N8.map(([a, b]) => key(x + a, y + b)).filter(q => MILLS.has(h.grid[q]?.id) || DRIVEN.has(h.grid[q]?.id)); };
// Ohne diese Brücke hätte noch jede Siedlung eine Straße?
function bridgeFree(h, k) {
  const [x, y] = unkey(k);
  return !N4.some(([a, b]) => isTown(h.grid[key(x + a, y + b)]) && !N4.some(([p, q]) => (p + a || q + b) && isRoad(h.grid[key(x + a + p, y + b + q)])));
}
export const fillSpots = h => [...Object.keys(h.grid), ...Object.keys(h.bach)].filter(k => isEnd(h, k));
export const bridgeSpots = h => Object.keys(h.grid).filter(k => isWater(h.grid[k]) && !bridgeBlock(h, k));
export function buildBridge(h, k) {
  const err = bridgeBlock(h, k);
  if (err) return err;
  if (!canPay(h, BRIDGE)) return 'Dafür reicht es noch nicht.';
  pay(h, BRIDGE);
  h.grid[k].bridge = bridgeDir(h, k);
  h.rev++;
  return null;
}
// Woran erkennt man im Bild, was der Fluss hier bringt? Für das Info-Fenster: { out: [Waren, die wegfahren], from: Vorrat schickt Zutaten }
export function dockInfo(h, k) {
  if (!atWater(h, k)) return null;
  const c = h.grid[k], g = goodOf(c), down = downFrom(h, k), up = upFrom(h, k);
  return {
    store: isStore(h, k),
    to: !g || g === 'taler' ? [] : down.filter(b => isStore(h, b) || g in binOf(h, b)),
    from: up.filter(a => (isStore(h, a) ? !isStore(h, k) && !!c.in : goodOf(h.grid[a]) in binOf(h, k) || isStore(h, k))),
  };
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
  return item.max && !item.grow ? null : stepCost(item, c.lvl);
}
// Preis für den Schritt von Stufe lvl auf die nächste
function stepCost(item, lvl) {
  const cost = Object.fromEntries(Object.entries(item.cost).map(([k, v]) => [k, v * 2 ** (k === 'taler' ? lvl : Math.min(2, lvl))]));
  for (const [g, n] of Object.entries(LEVEL_STUFF[lvl + 1] || {})) cost[g] = Math.max(cost[g] || 0, n);
  return cost;
}
export function upgrade(h, x, y) {
  const cost = upgradeCost(h, x, y);
  if (!cost) return 'Höchste Stufe erreicht.';
  if (!canPay(h, cost)) return 'Dafür reicht es noch nicht.';
  pay(h, cost);
  const c = h.grid[key(x, y)];
  if (c.heute) c.heute = plus(c.heute, cost);
  if (c.type === 'settlement') { c.type = 'city'; h.rev++; } else c.lvl++;
  return null;
}

// ---------- Warenbuch: Wie steht es um eine Ware, und wo hakt die Kette? ----------
const byId = (h, id) => Object.keys(h.grid).filter(k => h.grid[k].type === 'building' && h.grid[k].id === id);
// Welche Landschaft liefert diesen Rohstoff? { res, alt }
export const landFor = g => { const e = Object.entries(LAND_ALT).find(([, a]) => a.good === g); return e ? { res: e[0], alt: true } : RES.includes(g) ? { res: g, alt: false } : null; };
// Stand einer Ware: { g, stock, made, used (gestern), shop, i (Rezept), at: [Orte], n (Arbeiter), state, miss }
//   state: 'gut' es läuft   'genug' Grenze erreicht   'ruht' Winter   'voll' Vorrat voll   'ort' Gebäude oder Landschaft fehlt   'forschung' noch nicht freigeschaltet
//          'rang' erst ab einem höheren Rang (miss = Rang)   'stufe' Werkstatt ist zu klein   'aus' Rezept ist ausgeschaltet   'leute' niemand arbeitet   'zutat' miss fehlt   'dran' läuft gerade etwas anderes
export function wareState(h, g) {
  const s = { g, stock: h.res[g], made: h.last?.made[g] || 0, used: h.last?.used[g] || 0, at: [], n: 0, state: 'gut', miss: null };
  const land = landFor(g);
  if (land) {
    const all = Object.keys(h.grid).filter(k => h.grid[k].type === 'land' && h.grid[k].res === land.res);
    s.land = land.res;
    s.at = all.filter(k => cropOf(h.grid[k]) === g);
    s.n = s.at.reduce((n, k) => n + workersAt(h, k).length, 0);
    const need = land.alt ? LAND_ALT[land.res].need : null, item = shopItem(`land_${land.res}`);
    s.state = need && !known(h, need) ? 'forschung' : !unlocked(h, item) && !all.length ? 'forschung' : !all.length ? 'ort' : !s.at.length ? 'aus'
      : s.at.every(k => resting(h, ...unkey(k))) ? 'ruht' : !s.n ? 'leute' : h.res[g] >= cap(h) ? 'voll' : 'gut';
    if (s.state === 'forschung') s.miss = need && !known(h, need) ? need : item.id;
    return s;
  }
  const [id, i] = MADE_IN[g];
  Object.assign(s, { shop: id, i, at: byId(h, id) });
  const rank = Math.max(shopItem(id).rank || 0, RECIPES[id][i].rank || 0);
  if (h.rank < rank) { s.state = 'rang'; s.miss = rank; return s; }
  if (workDone(h, RECIPES[id][i])) { s.state = 'fertig'; return s; }
  if (RECIPES[id][i].tech && !known(h, g) && (unlocked(h, shopItem(id)) || s.at.length)) { s.state = 'forschung'; s.miss = g; return s; }
  if (!s.at.length) { s.state = unlocked(h, shopItem(id)) ? 'ort' : 'forschung'; s.miss = id; return s; }
  const open = s.at.filter(k => recipeOpen(h.grid[k], i));
  if (!open.length) { s.state = 'stufe'; return s; }
  const on = open.filter(k => active(h.grid[k]).some(p => p.i === i));
  if (!on.length) { s.state = 'aus'; return s; }
  s.at = on;
  if (on.every(k => enough(h, h.grid[k], planOf(h.grid[k]).find(p => p.i === i)))) { s.state = 'genug'; return s; }
  s.n = on.reduce((n, k) => n + workersAt(h, k).length, 0);
  if (!s.n) { s.state = 'leute'; return s; }
  if (h.res[g] >= cap(h)) { s.state = 'voll'; return s; }
  if (on.some(k => h.folk.some(f => f.at === k && f.batch && f.bm === i))) return s;
  // Was fehlt? Zählt alles, was in der Werkstatt und im Vorrat liegt
  const lack = Object.entries(recipesOf(h, id)[i].in).find(([z, m]) => on.every(k => ready(h.grid[k], z) + inStore(h, z) < m));
  if (lack) { s.state = 'zutat'; s.miss = lack[0]; return s; }
  if (on.every(k => todo(h, h.grid[k])[0]?.i !== i)) s.state = 'dran';
  return s;
}
// Die ganze Kette hinter einer Ware als Baum: { ...wareState, kids: [Zutaten] }
export function chainOf(h, g, seen = []) {
  const s = wareState(h, g), r = s.shop ? recipesOf(h, s.shop)[s.i] : null;
  return { ...s, kids: r ? Object.entries(r.in).filter(([z]) => !seen.includes(z)).map(([z, n]) => ({ ...chainOf(h, z, [...seen, g]), need: n })) : [] };
}
// Der Engpass: die tiefste Stelle, an der es hakt und die gerade jemand braucht (oder null, wenn alles läuft)
const FINE = new Set(['gut', 'genug', 'dran', 'voll', 'fertig']);
export function bottleneck(h, g) {
  const find = t => {
    if (t.state === 'rang' || t.state === 'forschung' || t.state === 'ort' || t.state === 'stufe' || t.state === 'aus') return t;
    // Zutaten zuerst: Ist eine davon knapp, liegt es an ihr
    for (const z of t.kids) if (z.stock < Math.max(4, z.need * 2) || t.miss === z.g) { const b = find(z); if (b) return b; }
    return FINE.has(t.state) ? null : t;
  };
  return find(chainOf(h, g));
}
// Wofür wird eine Ware gebraucht? (Rezepte)
export const usesOf = g => Object.entries(MADE_IN).filter(([, [id, i]]) => RECIPES[id][i].in[g]).map(([o]) => o);
// Was steht oben in der Leiste?
const pinsOf = h => h.pins || (quiet(h) ? PINS_QUIET : PINS);
export const pinned = (h, g) => pinsOf(h).includes(g);
export function setPin(h, g) { const l = [...pinsOf(h)]; h.pins = l.includes(g) ? l.filter(x => x !== g) : [...l, g]; }

// ---------- Ziele ----------
// Die nächsten drei, die noch nicht geschafft sind, stehen gleichzeitig da. So hängt niemand lange an einem fest.
export const openGoals = h => GOALS.filter(g => !h.doneGoals.includes(g.id)).slice(0, GOALS_OPEN);
export const currentGoal = h => openGoals(h)[0] || null;
// Ist eins davon geschafft, gibt es die Belohnung, und das nächste rückt nach. Gibt das geschaffte Ziel zurück.
export function checkGoal(h) {
  const g = openGoals(h).find(g => g.test(h));
  if (!g) return null;
  h.taler += g.reward; h.earned += g.reward;
  gainWissen(h, GOAL_WISSEN);
  h.doneGoals.push(g.id);
  return g;
}

export * from './hofland.js';
export * from './hoffest.js';
export * from './hofbaum.js';
export { SHOP, RANKS, SOURCE, BRIDGE_ROW, BRIDGE, DIG, digCount, digNext, GATE, along, isRoad, isWater, isBach, bachKey, waterPos, waterAt, bachNext, bachCount, WHEEL_COST, waterMap, atWater, floatWay, downFrom, upFrom, digCost, digEndsWell, isEnd };
