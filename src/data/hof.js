// Der Fürstenhof (eigener Modus, siehe INCREMENTAL.md): Laden, Preise und Ziele.
// Alle Zahlen sind erste Werte und werden mit tools/hofsim.mjs eingestellt.
import { CARDS } from './cards.js';

export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };

// So viele Taler bringt 1 Rohstoff auf dem Markt (Gold wird später in der Münzgießerei geprägt)
export const PRICE = { holz: 1, lehm: 2, wolle: 2, getreide: 1, erz: 4, gold: 0 };

export const WORK_RATE = 0.25;   // ein Arbeiter erntet 1 Rohstoff alle 4 Sekunden
export const MAX_WORKERS = 3;    // so viele Arbeiter passen auf eine Landschaft
export const EAT_RATE = 1 / 60;  // jeder Einwohner isst 1 Getreide pro Minute
export const HUNGRY = 0.5;       // hungrige Einwohner arbeiten halb so schnell
export const BASE_CAP = 100;     // so viel passt am Anfang von jedem Rohstoff ins Lager
export const OFFLINE_MAX = 8 * 3600;  // höchstens 8 Stunden werden nachgeholt
export const OFFLINE_SPEED = 0.5;     // offline läuft das Tal halb so schnell
export const LEVEL_MAX = 10;          // höchste Ausbaustufe eines Gebäudes
export const LEVEL_GROW = 1.6;        // jede Ausbaustufe kostet so viel mal mehr

// Der Laden. tab: Reiter. kind: was gestellt wird. cost: Startpreis, grow: jedes weitere Stück kostet so viel mal mehr.
// need: freigeschaltet ab so vielen insgesamt verdienten Talern.
const land = (res, taler, need = 0) => ({
  id: `land_${res}`, tab: 'land', kind: 'land', res, name: LAND_NAME[res], cost: { taler }, grow: 1.15, need,
  text: `Bringt ${RES_NAME[res]}. Muss neben einer Siedlung liegen.`,
});
const boost = (card, res, taler, extra, need) => ({
  id: card, tab: 'bau', kind: 'building', card, name: CARDS[card].name, cost: { taler, ...extra }, grow: 1.35, need, boost: res,
  text: `Jede Landschaft mit ${RES_NAME[res]} direkt daneben (auch schräg) erntet doppelt. Jede Ausbaustufe +50 %.`,
});

export const SHOP = [
  land('holz', 20),
  land('getreide', 20),
  land('lehm', 40, 40),
  land('wolle', 60, 150),
  land('erz', 150, 600),
  { id: 'road', tab: 'orte', kind: 'road', name: 'Straße', cost: { taler: 40, holz: 10, lehm: 10 }, grow: 1.15, need: 300,
    text: 'Verbindet dein Fürstentum. Neue Siedlungen brauchen eine Straße.' },
  { id: 'settlement', tab: 'orte', kind: 'settlement', name: 'Siedlung', cost: { taler: 400, holz: 40, lehm: 40, wolle: 20, getreide: 20 }, grow: 1.8, need: 300,
    text: '+3 Einwohner und viel Platz für Landschaften und Gebäude. Muss an einer Straße liegen.' },
  boost('saegewerk', 'holz', 60, { holz: 20 }, 60),
  boost('muehle', 'getreide', 60, { holz: 10, getreide: 20 }, 60),
  boost('ziegelei', 'lehm', 120, { holz: 20, lehm: 20 }, 200),
  boost('weberei', 'wolle', 160, { holz: 20, wolle: 20 }, 300),
  boost('giesserei', 'erz', 300, { holz: 30, lehm: 20, erz: 20 }, 600),
  { id: 'lager', tab: 'bau', kind: 'building', card: 'lager', name: CARDS.lager.name, cost: { taler: 80, holz: 15, lehm: 10 }, grow: 1.3, need: 100, store: 100,
    text: 'Jedes Lager fasst 100 mehr von jedem Rohstoff, jede Ausbaustufe noch 100 mehr. Muss neben einer Siedlung stehen.' },
];
export const shopItem = id => SHOP.find(s => s.id === id);
export const TABS = [['land', 'Land'], ['orte', 'Orte'], ['bau', 'Gebäude']];

// Ziele für die ersten Minuten (der Herold gibt eine kleine Belohnung in Talern)
export const GOALS = [
  { id: 'tap', text: 'Tippe auf den Wald und sammle 10 Holz.', test: h => h.made.holz >= 10, reward: 5 },
  { id: 'sell', text: 'Verkaufe Holz am Markt (Knopf rechts unten).', test: h => h.sold >= 5, reward: 5 },
  { id: 'worker', text: 'Tippe auf eine Landschaft und setze einen Einwohner darauf.', test: h => workersOn(h) >= 1, reward: 10 },
  { id: 'land', text: 'Kaufe im Laden eine neue Landschaft.', test: h => Object.keys(h.bought).some(k => k.startsWith('land_')), reward: 15 },
  { id: 'boost', text: 'Kaufe ein Sägewerk und stelle es neben deine Wälder.', test: h => (h.bought.saegewerk || 0) >= 1, reward: 25 },
  { id: 'store', text: 'Baue ein Befestigtes Lager für mehr Platz.', test: h => (h.bought.lager || 0) >= 1, reward: 30 },
  { id: 'road', text: 'Baue eine Straße an deine Siedlung.', test: h => (h.bought.road || 0) >= 1, reward: 30 },
  { id: 'town', text: 'Gründe eine zweite Siedlung an der Straße.', test: h => (h.bought.settlement || 0) >= 1, reward: 60 },
  { id: 'level', text: 'Baue ein Gebäude auf Stufe 3 aus (Gebäude antippen).', test: h => Object.values(h.grid).some(c => c.type === 'building' && c.lvl >= 3), reward: 80 },
  { id: 'rich', text: 'Verdiene insgesamt 5.000 Taler.', test: h => h.earned >= 5000, reward: 200 },
];
function workersOn(h) { return Object.values(h.grid).reduce((n, c) => n + (c.w || 0), 0); }
