// Der Fürstenhof (eigener Modus, siehe INCREMENTAL.md): Tage, Laden, Preise und Ziele.
// Alle Zahlen sind erste Werte und werden mit tools/hofsim.mjs eingestellt.
import { CARDS } from './cards.js';

export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };

// So viele Taler bringt 1 Rohstoff auf dem Marktkarren (Gold wird später in der Münzgießerei geprägt)
export const PRICE = { holz: 1, lehm: 2, wolle: 2, getreide: 1, erz: 3, gold: 0 };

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

export const BASKET_MIN = 120;  // ein Arbeiter füllt alle 2 Stunden einen Korb
export const BASKET = 1;        // so viel ist in einem Korb (ein Gebäude daneben legt etwas dazu)
export const MAX_WORKERS = 3;   // so viele Arbeiter passen auf eine Landschaft
export const DEEDS = 3;         // so oft kann der Fürst pro Tag mithelfen
// Mithelfen ist ein kleines Minispiel (src/ui/minigame.js). So viele Körbe gibt es für 0, 1, 2 oder 3 Sterne:
export const HELP_BASKETS = [1, 1, 2, 3];
export const HUNGRY = 0.5;      // nach einer Nacht mit Hunger wird nur halb so schnell gearbeitet
export const BASE_CAP = 50;     // so viel passt am Anfang von jedem Rohstoff ins Lager
export const STORE = 50;        // jede Stufe eines Lagers fasst so viel mehr
export const HOMES = { settlement: 5, city: 10 };  // Wohnplätze
export const LEVEL_MAX = 5;     // höchste Ausbaustufe eines Gebäudes

// ---------- Jahreszeiten ----------
export const SEASON_DAYS = 7;
export const SEASON_NAME = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
// Korb-Faktor je Jahreszeit (0 = die Landschaft ruht)
export const SEASON_MULT = [{ wolle: 2 }, { gold: 2 }, { getreide: 2 }, { holz: 2, getreide: 0, wolle: 0 }];
export const SEASON_EAT = [1, 1, 1, 2];  // so viel Getreide isst jeder Einwohner pro Tag
export const SEASON_TEXT = [
  'Die Weiden geben doppelt so viel Wolle (Lämmer), und neue Einwohner ziehen leichter zu.',
  'Lange helle Abende. Goldflüsse geben doppelt so viel.',
  'Die Äcker geben doppelt so viel Getreide. Lege Vorräte für den Winter an!',
  'Die Wälder geben doppelt so viel Holz. Äcker und Weiden ruhen, jeder Einwohner isst 2 Getreide am Tag, und niemand zieht zu.',
];

// ---------- Laden ----------
// tab: Reiter. kind: was gestellt wird. cost: Startpreis, add: jedes weitere Stück kostet so viel (Anteil) mehr.
// need: freigeschaltet ab so vielen insgesamt verdienten Talern.
const land = (res, taler, need = 0) => ({
  id: `land_${res}`, tab: 'land', kind: 'land', res, name: LAND_NAME[res], cost: { taler }, add: 0.5, need,
  text: `Bringt ${RES_NAME[res]}. Muss neben einer Siedlung liegen.`,
});
const boost = (card, res, taler, extra, need) => ({
  id: card, tab: 'bau', kind: 'building', card, name: CARDS[card].name, cost: { taler, ...extra }, add: 0.5, need, boost: res,
  text: `Jede Landschaft mit ${RES_NAME[res]} direkt daneben (auch schräg) bekommt +1 in jeden Korb, jede Ausbaustufe +1 mehr. Mehrere zählen nicht doppelt.`,
});

export const SHOP = [
  land('holz', 15),
  land('getreide', 15),
  land('lehm', 25, 30),
  land('wolle', 30, 80),
  land('erz', 60, 300),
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
    text: `Jedes Lager fasst ${STORE} mehr von jedem Rohstoff, jede Ausbaustufe noch ${STORE} mehr. Muss neben einer Siedlung stehen.` },
];
export const shopItem = id => SHOP.find(s => s.id === id);
export const TABS = [['land', 'Land'], ['orte', 'Orte'], ['bau', 'Gebäude']];

// Ziele für die ersten Tage (der Herold gibt eine kleine Belohnung in Talern)
export const GOALS = [
  { id: 'help', text: 'Tippe auf den Wald und hilf mit („Mithelfen“).', test: h => h.helped >= 1, reward: 5 },
  { id: 'worker', text: 'Setze einen Einwohner auf den Wald (Wald antippen, dann „+“).', test: h => workersOn(h, 'holz') >= 1, reward: 5 },
  { id: 'cart', text: 'Lege Holz auf den Marktkarren (Knopf Markt). Er verkauft über Nacht.', test: h => h.loaded >= 5, reward: 5 },
  { id: 'night', text: 'Erlebe deinen ersten Abend. Ab 18 Uhr kannst du schlafen gehen.', test: h => h.day >= 2, reward: 5 },
  { id: 'land', text: 'Kaufe im Laden eine neue Landschaft.', test: h => Object.keys(h.bought).some(k => k.startsWith('land_')), reward: 10 },
  { id: 'boost', text: 'Kaufe ein Sägewerk und stelle es neben deine Wälder.', test: h => (h.bought.saegewerk || 0) >= 1, reward: 15 },
  { id: 'store', text: 'Baue ein Befestigtes Lager für mehr Platz.', test: h => (h.bought.lager || 0) >= 1, reward: 15 },
  { id: 'road', text: 'Baue eine Straße an deine Siedlung.', test: h => (h.bought.road || 0) >= 1, reward: 15 },
  { id: 'town', text: 'Gründe eine zweite Siedlung an der Straße.', test: h => (h.bought.settlement || 0) >= 1, reward: 30 },
  { id: 'people', text: 'Dein Tal wächst: Erreiche 10 Einwohner.', test: h => h.people >= 10, reward: 30 },
  { id: 'level', text: 'Baue ein Gebäude auf Stufe 3 aus (Gebäude antippen).', test: h => Object.values(h.grid).some(c => c.type === 'building' && c.lvl >= 3), reward: 40 },
  { id: 'winter', text: 'Bringe dein Tal ohne Hunger durch einen Winter.', test: h => h.fedWinters >= 1, reward: 60 },
];
function workersOn(h, res) { return Object.values(h.grid).reduce((n, c) => n + (c.type === 'land' && c.res === res ? c.w || 0 : 0), 0); }
