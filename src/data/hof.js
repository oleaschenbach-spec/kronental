// Der Fürstenhof (eigener Modus, siehe INCREMENTAL.md): Tage, Laden, Preise und Ziele.
// Alle Zahlen sind erste Werte und werden mit tools/hofsim.mjs eingestellt.
import { CARDS } from './cards.js';

export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };

// So viele Taler bringt 1 Rohstoff auf dem Marktkarren (Gold wird später in der Münzgießerei geprägt)
export const PRICE = {
  holz: 1, lehm: 2, wolle: 2, getreide: 1, erz: 3, gold: 0,
  mehl: 1, brot: 2, bier: 3, tuch: 6, kleider: 20, geschirr: 3, bretter: 3, moebel: 12, ziegel: 5, baustoff: 10,
  kohle: 3, eisen: 8, holzw: 8, eisenw: 18, schmuck: 24,
};

// ---------- Waren (entstehen in den Werkstätten) ----------
export const GOODS = ['mehl', 'brot', 'bier', 'tuch', 'kleider', 'geschirr', 'bretter', 'moebel', 'ziegel', 'baustoff', 'kohle', 'eisen', 'holzw', 'eisenw', 'schmuck'];
export const ALL = [...RES, ...GOODS];
Object.assign(RES_NAME, {
  mehl: 'Mehl', brot: 'Brot', bier: 'Bier', tuch: 'Tuch', kleider: 'Kleider', geschirr: 'Geschirr', bretter: 'Bretter', moebel: 'Möbel',
  ziegel: 'Ziegel', baustoff: 'Baustoffe', kohle: 'Holzkohle', eisen: 'Eisen', holzw: 'Holzwerkzeug', eisenw: 'Eisenwerkzeug', schmuck: 'Schmuck',
});
// „Alles aufladen“ am Marktkarren nimmt nur Rohstoffe und diese fertigen Waren (kein Essen, kein Werkzeug, nichts zum Weiterverarbeiten)
export const LUXURY = ['kleider', 'geschirr', 'moebel', 'schmuck'];

// Was eine Werkstatt auf Stufe 1 aus einem Korb macht. Jede Stufe verarbeitet noch einmal so viel je Korb.
// Mehrere Einträge: im Fenster der Werkstatt wählbar. 'taler' geht direkt in die Kasse.
export const RECIPES = {
  muehle: [{ in: { getreide: 4 }, out: 'mehl', n: 4 }],
  baeckerei: [{ in: { mehl: 4 }, out: 'brot', n: 4 }],
  brauhaus: [{ in: { getreide: 3 }, out: 'bier', n: 3 }],
  weberei: [{ in: { wolle: 4 }, out: 'tuch', n: 2 }],
  schneiderei: [{ in: { tuch: 2 }, out: 'kleider', n: 1 }],
  toepferei: [{ in: { lehm: 3 }, out: 'geschirr', n: 3 }],
  saegewerk: [{ in: { holz: 4 }, out: 'bretter', n: 2 }],
  tischlerei: [{ in: { bretter: 2 }, out: 'holzw', n: 1 }, { in: { bretter: 2 }, out: 'moebel', n: 1 }],
  ziegelei: [{ in: { lehm: 4 }, out: 'ziegel', n: 2 }],
  bauhof: [{ in: { bretter: 2, ziegel: 2 }, out: 'baustoff', n: 2 }],
  koehlerei: [{ in: { holz: 4 }, out: 'kohle', n: 2 }],
  giesserei: [{ in: { erz: 4 }, out: 'eisen', n: 2 }],
  schmiede: [{ in: { eisen: 1, kohle: 1 }, out: 'eisenw', n: 1 }],
  muenze: [{ in: { gold: 3 }, out: 'taler', n: 15 }],
  goldschmiede: [{ in: { gold: 2, kohle: 1 }, out: 'schmuck', n: 1 }],
};
// Wirtshaus: trinkt jeden Abend so viel Bier je Stufe. Dafür zieht je Stufe 1 Einwohner mehr zu (auch im Winter).
export const PUB_BEER = 3;
export const PUB_BEDS = 2;      // Gästezimmer: Wohnplätze je Stufe

// ---------- Tragen ----------
export const WALK = 17;         // Minuten für ein Feld Weg (bei 100 % Tempo). Straßen und Orte zählen halb.
export const CARRY = 4;         // „Nur Tragen“: so viele Körbe auf einmal
export const STACK = 6;         // so viele Körbe passen vor ein Feld oder eine Werkstatt
export const BIN = 8;           // Zutaten für so viele Körbe passen in eine Werkstatt

// ---------- Tempo: Essen und Werkzeug (in Prozent, werden zusammengezählt) ----------
export const FOODS = ['fest', 'brot', 'getreide'];
export const FOOD_NAME = { fest: 'Festessen', brot: 'Brot', getreide: 'Getreide', hunger: 'Hunger' };
export const FOOD_TEMPO = { fest: 110, brot: 100, getreide: 70, hunger: 50 };
export const TOOLS = ['eisenw', 'holzw'];
export const TOOL_TEMPO = { eisenw: 25, holzw: 10 };
export const TOOL_DAYS = 7;     // so viele Tage hält ein Werkzeug
export const STATUE_TEMPO = 5;  // Königsstatue: alle sind stolz

// Wer bekommt zuerst gutes Essen und Werkzeug? (Reihenfolge im Fenster „Leute“ einstellbar)
export const GROUPS = ['carry', 'craft', 'field'];
export const GROUP_NAME = { carry: 'Träger', craft: 'Handwerker', field: 'Feldarbeiter' };
export const JOB_NAME = { both: 'Arbeiten und Tragen', work: 'Nur Arbeiten', carry: 'Nur Tragen' };

// Vornamen der Einwohner (danach geht es mit „Anna II“ weiter)
export const NAMES = ['Anna', 'Karl', 'Grete', 'Jakob', 'Lene', 'Hannes', 'Marie', 'Veit', 'Ida', 'Konrad', 'Frieda', 'Lorenz', 'Klara', 'Anton', 'Rosa', 'Michel',
  'Elsa', 'Georg', 'Berta', 'Kaspar', 'Hedwig', 'Simon', 'Agnes', 'Wendel', 'Johanna', 'Paul', 'Martha', 'Emil', 'Luise', 'Gustav', 'Käthe', 'Oskar',
  'Barbara', 'Ludwig', 'Trude', 'Albert', 'Helene', 'Fritz', 'Magda', 'Bruno', 'Sophie', 'Ulrich', 'Dora', 'Franz', 'Elise', 'Valentin', 'Gerda', 'Otto'];

// ---------- Der Tag ----------
// Die Uhr zählt Minuten im Spiel ab 6 Uhr morgens. Ein Tag geht bis 2 Uhr nachts (20 Stunden).
export const DAY_START = 6;           // Uhr
export const DAY_MIN = 20 * 60;       // Minuten von 6 bis 2 Uhr
export const WORK_FROM = 2 * 60;      // 8 Uhr: Arbeitsbeginn
export const WORK_TO = 12 * 60;       // 18 Uhr: Feierabend (ab jetzt „Schlafen gehen“)
export const FIRST_CLOCK = 90;        // ein neues Spiel beginnt um 7:30
// Echte Sekunden für einen ganzen Tag (Einstellung im Menü des Fürstenhofs)
export const PACES = [['gemuetlich', 'Gemütlich', 480], ['normal', 'Normal', 300], ['flott', 'Flott', 180]];
export const paceSec = id => (PACES.find(p => p[0] === id) || PACES[1])[2];

export const BASKET_MIN = 50;   // so viele Minuten braucht ein Korb bei 100 % Tempo. Mit Getreide (70 %) und kurzem Heimweg sind es 2 Stunden je Korb.
export const BASKET = 1;        // so viel ist in einem Korb (ein Gebäude daneben legt etwas dazu)
export const MAX_WORKERS = 3;   // so viele Arbeiter passen auf eine Landschaft oder in eine Werkstatt
export const DEEDS = 3;         // so oft kann der Fürst pro Tag mithelfen
// Mithelfen ist ein kleines Minispiel (src/ui/minigame.js). So viele Körbe gibt es für 0, 1, 2 oder 3 Sterne:
export const HELP_BASKETS = [1, 1, 2, 3];
export const BASE_CAP = 50;     // so viel passt am Anfang von jedem Rohstoff ins Lager
export const STORE = 50;        // jede Stufe eines Lagers fasst so viel mehr
export const HOMES = { settlement: 5, city: 10 };  // Wohnplätze
export const LEVEL_MAX = 5;     // höchste Ausbaustufe eines Gebäudes

// ---------- Jahreszeiten ----------
export const SEASON_DAYS = 7;
export const SEASON_NAME = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
// Korb-Faktor je Jahreszeit (0 = die Landschaft ruht)
export const SEASON_MULT = [{ wolle: 2 }, { gold: 2 }, { getreide: 2 }, { holz: 2, getreide: 0, wolle: 0 }];
export const SEASON_EAT = [1, 1, 1, 2];  // so viel Getreide isst jeder Einwohner pro Tag (von Brot reicht immer 1)
export const SEASON_TEXT = [
  'Die Weiden geben doppelt so viel Wolle (Lämmer), und neue Einwohner ziehen leichter zu.',
  'Lange helle Abende. Goldflüsse geben doppelt so viel.',
  'Die Äcker geben doppelt so viel Getreide. Lege Vorräte für den Winter an!',
  'Die Wälder geben doppelt so viel Holz. Äcker und Weiden ruhen, jeder Einwohner isst 2 Getreide am Tag (von Brot reicht 1), und niemand zieht zu.',
];

// ---------- Laden ----------
// tab: Reiter. kind: was gestellt wird. cost: Startpreis, add: jedes weitere Stück kostet so viel (Anteil) mehr.
// need: freigeschaltet ab so vielen insgesamt verdienten Talern.
const land = (res, taler, need = 0) => ({
  id: `land_${res}`, tab: 'land', kind: 'land', res, name: LAND_NAME[res], cost: { taler }, add: 0.5, need,
  text: `Bringt ${RES_NAME[res]}. Muss neben einer Siedlung liegen.`,
});
// Werkstatt: { Zutaten } werden zu einer Ware
const menge = r => Object.entries(r.in).map(([k, v]) => `${v} ${RES_NAME[k]}`).join(' und ') + ` ergeben ${r.n} ${r.out === 'taler' ? 'Taler' : RES_NAME[r.out]}`;
const werk = (card, name, taler, extra, need, text) => ({
  id: card, tab: 'werk', kind: 'building', card, name, cost: { taler, ...extra }, add: 0.5, need,
  text: `${text} ${RECIPES[card].map(menge).join(', oder ')}.`,
});
const boost = (card, res, taler, extra, need) => ({
  id: card, tab: 'bau', kind: 'building', card, name: CARDS[card].name, cost: { taler, ...extra }, add: 0.5, need, boost: res,
  text: `Jede Landschaft mit ${RES_NAME[res]} direkt daneben (auch schräg) bekommt +1 in jeden Korb, je Stufe +1 mehr. Mit Arbeitern ist es auch eine Werkstatt: ${menge(RECIPES[card][0])}.`,
});

export const SHOP = [
  land('holz', 15),
  land('getreide', 15),
  land('lehm', 25, 30),
  land('wolle', 30, 80),
  land('erz', 60, 300),
  land('gold', 120, 700),
  { id: 'road', tab: 'orte', kind: 'road', name: 'Straße', cost: { taler: 15, holz: 5, lehm: 5 }, add: 0.25, need: 100,
    text: 'Verbindet dein Fürstentum. Neue Siedlungen brauchen eine Straße.' },
  { id: 'settlement', tab: 'orte', kind: 'settlement', name: 'Siedlung', cost: { taler: 60, holz: 15, lehm: 15, wolle: 5, getreide: 10 }, add: 1, need: 100,
    text: '5 Wohnplätze und viel Platz für Landschaften und Gebäude. Jede Nacht zieht 1 Einwohner ein, wenn genug Essen da ist. Muss an einer Straße liegen.' },
  boost('saegewerk', 'holz', 30, { holz: 10 }, 30),
  boost('muehle', 'getreide', 30, { holz: 10, getreide: 10 }, 30),
  boost('ziegelei', 'lehm', 50, { holz: 10, lehm: 10 }, 100),
  boost('weberei', 'wolle', 70, { holz: 10, wolle: 10 }, 150),
  boost('giesserei', 'erz', 100, { holz: 15, lehm: 10, erz: 10 }, 300),
  { id: 'lager', tab: 'bau', kind: 'building', card: 'lager', name: CARDS.lager.name, cost: { taler: 40, holz: 10, lehm: 5 }, add: 0.5, need: 60, store: STORE,
    text: `Fasst ${STORE} mehr von allem, jede Ausbaustufe noch ${STORE} mehr. Hier kann man auch Waren abgeben, das spart Wege.` },
  { id: 'denkmal', tab: 'bau', kind: 'building', card: 'denkmal', name: CARDS.denkmal.name, cost: { taler: 400, gold: 25, ziegel: 20 }, add: 1, need: 1200, max: 1,
    text: `Alle sind stolz: ${STATUE_TEMPO} % mehr Tempo für jeden, und jede Nacht zieht 1 Einwohner mehr zu. Nur einmal.` },
  werk('baeckerei', 'Bäckerei', 60, { holz: 15, lehm: 10 }, 120, `Brot macht satt: ${FOOD_TEMPO.brot} % Tempo statt ${FOOD_TEMPO.getreide} %.`),
  werk('toepferei', 'Töpferei', 50, { holz: 10, lehm: 15 }, 120, 'Geschirr verkauft sich gut.'),
  werk('tischlerei', 'Tischlerei', 80, { holz: 20, bretter: 5 }, 200, 'Holzwerkzeug macht schneller, Möbel bringen Taler.'),
  werk('brauhaus', 'Brauhaus', 80, { holz: 15, lehm: 10, getreide: 15 }, 300, 'Bier für das Wirtshaus und das Festessen.'),
  werk('schneiderei', 'Schneiderei', 100, { holz: 15, tuch: 5 }, 350, 'Kleider sind teuer.'),
  { id: 'wirtshaus', tab: 'werk', kind: 'building', card: 'wirtshaus', name: 'Wirtshaus', cost: { taler: 120, bretter: 10, ziegel: 5 }, add: 0.5, need: 400,
    text: `${PUB_BEDS} Wohnplätze. Stehen abends ${PUB_BEER} Bier bereit, zieht 1 Einwohner mehr zu, auch im Winter. Braucht keinen Arbeiter, nur jemanden, der Bier bringt.` },
  werk('koehlerei', 'Köhlerei', 70, { holz: 20, lehm: 10 }, 400, 'Holzkohle für Schmiede und Goldschmiede.'),
  werk('schmiede', CARDS.schmiede.name, 140, { ziegel: 10, eisen: 5 }, 500, `Eisenwerkzeug: ${TOOL_TEMPO.eisenw} % mehr Tempo.`),
  werk('bauhof', 'Bauhof', 150, { bretter: 10, ziegel: 10 }, 500, 'Baustoffe für Städte und die Ausbaustufen 4 und 5.'),
  werk('muenze', CARDS.muenze.name, 180, { bretter: 10, ziegel: 10 }, 700, 'Prägt Gold sofort zu Geld, ganz ohne Marktkarren.'),
  werk('goldschmiede', 'Goldschmiede', 220, { ziegel: 10, eisen: 5 }, 900, 'Schmuck ist die teuerste Ware.'),
];
export const shopItem = id => SHOP.find(s => s.id === id);
export const TABS = [['land', 'Land'], ['orte', 'Orte'], ['bau', 'Gebäude'], ['werk', 'Werkstätten']];
// Aus einer Siedlung wird eine Stadt
export const CITY_COST = { taler: 200, baustoff: 12, getreide: 20 };
// Für die hohen Ausbaustufen braucht es Baustoffe vom Bauhof (Stufe: Menge)
export const LEVEL_STUFF = { 4: 6, 5: 12 };

// Ziele für die ersten Tage (der Herold gibt eine kleine Belohnung in Talern)
export const GOALS = [
  { id: 'help', text: 'Tippe auf den Wald und hilf mit („Mithelfen“).', test: h => h.helped >= 1, reward: 5 },
  { id: 'worker', text: 'Setze einen Einwohner auf den Wald (Wald antippen, dann „+“).', test: h => h.folk.some(f => f.at && h.grid[f.at]?.res === 'holz'), reward: 5 },
  { id: 'cart', text: 'Lege Holz auf den Marktkarren (Knopf Markt). Er verkauft über Nacht.', test: h => h.loaded >= 5, reward: 5 },
  { id: 'night', text: 'Erlebe deinen ersten Abend. Ab 18 Uhr kannst du schlafen gehen.', test: h => h.day >= 2, reward: 5 },
  { id: 'land', text: 'Kaufe im Laden eine neue Landschaft.', test: h => Object.keys(h.bought).some(k => k.startsWith('land_')), reward: 10 },
  { id: 'boost', text: 'Kaufe ein Sägewerk und stelle es neben deine Wälder.', test: h => (h.bought.saegewerk || 0) >= 1, reward: 15 },
  { id: 'store', text: 'Baue ein Befestigtes Lager für mehr Platz.', test: h => (h.bought.lager || 0) >= 1, reward: 15 },
  { id: 'planks', text: 'Setze jemanden ins Sägewerk (antippen, dann „+“) und mache die ersten Bretter.', test: h => h.made.bretter >= 1, reward: 20 },
  { id: 'road', text: 'Baue eine Straße an deine Siedlung.', test: h => (h.bought.road || 0) >= 1, reward: 15 },
  { id: 'town', text: 'Gründe eine zweite Siedlung an der Straße.', test: h => (h.bought.settlement || 0) >= 1, reward: 30 },
  { id: 'people', text: 'Dein Tal wächst: Erreiche 10 Einwohner.', test: h => h.folk.length >= 10, reward: 30 },
  { id: 'bread', text: 'Besseres Essen: Baue Getreidemühle und Bäckerei und backe das erste Brot.', test: h => h.made.brot >= 1, reward: 40 },
  { id: 'carry', text: 'Gib jemandem die Aufgabe „Nur Tragen“ (Knopf Leute) und lass 20 Stück tragen.', test: h => h.carried >= 20, reward: 30 },
  { id: 'level', text: 'Baue ein Gebäude auf Stufe 3 aus (Gebäude antippen).', test: h => Object.values(h.grid).some(c => c.type === 'building' && c.lvl >= 3), reward: 40 },
  { id: 'tool', text: 'Stelle das erste Werkzeug her (Tischlerei oder Schmiede).', test: h => h.made.holzw + h.made.eisenw >= 1, reward: 50 },
  { id: 'city', text: 'Baue eine Siedlung zur Stadt aus (Baustoffe vom Bauhof, dann Siedlung antippen).', test: h => Object.values(h.grid).some(c => c.type === 'city'), reward: 100 },
  { id: 'winter', text: 'Bringe dein Tal ohne Hunger durch einen Winter.', test: h => h.fedWinters >= 1, reward: 60 },
  { id: 'iron', text: 'Schmiede Eisenwerkzeug (Eisengießerei, Köhlerei und Schmiede).', test: h => h.made.eisenw >= 1, reward: 100 },
  { id: 'statue', text: 'Errichte die Königsstatue.', test: h => (h.bought.denkmal || 0) >= 1, reward: 200 },
];
