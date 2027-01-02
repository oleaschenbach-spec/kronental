// Fürstenhof: der Forschungsbaum mit den zehn Weggabelungen und der Chronik. (Daten und Texte: NODES, FORKS, CHRONIK in data/hof.js)
//
// h.tech = { Eintrag: true } freigeschaltet (Dinge aus dem Laden und neue Waren)
// h.wahl = { Weggabelung: 0 oder 1 } für welche Seite man sich entschieden hat
// h.chronik = { n: geschriebene Kapitel, platz, preis, wohnen: so oft ausgesucht }
// h.wissen = Wissen aus Schreibstube, Zielen, Rängen, Festen und Büchern
import { NODES, nodeOf, FORKS, FORK_NAME, ROWS, RANKS, RECIPES, RES_NAME, CHRONIK, CHRONIK_MORE, FORK_TREND, FORK_PRICE, FORK_GUETE, DYED, SWEET, ADD_TIME, techCost, shopItem } from '../data/hof.js';
import { fillTrend } from './hof.js';

// Wurde bei dieser Weggabelung Seite i gewählt?
export const chose = (h, id, i) => h.wahl?.[id] === i;
export const known = (h, id) => (FORKS[id] ? h.wahl?.[id] !== undefined : !!h.tech?.[id]);
export const nodeName = id => shopItem(id)?.name || FORK_NAME[id] || RES_NAME[id] || 'Chronik';
export const gainWissen = (h, n) => { h.wissen = (h.wissen || 0) + n; return n; };
// Was kostet das gerade? Die Chronik wird mit jedem Kapitel teurer.
export const nodeCost = (h, n) => (n.id === 'chronik' ? { wissen: n.wissen + CHRONIK_MORE * (h.chronik?.n || 0) } : techCost(n));
// Ist die Reihe schon offen? In den ersten beiden zählen die verdienten Taler, danach der Rang.
export const nodeVisible = (h, n) => h.rank >= n.rank && (n.row > 1 || h.earned >= (shopItem(n.id)?.need || 0));
// Warum geht es noch nicht? Gibt den Grund oder null zurück (Taler und Wissen zählen hier nicht mit)
export function nodeBlock(h, id) {
  const n = nodeOf(id);
  if (!n) return 'Gibt es nicht.';
  if (known(h, id) && !FORKS[id]) return 'Schon erforscht.';
  if (h.rank < n.rank) return `Ab dem Rang ${RANKS[n.rank].name}.`;
  const need = [n.pre, ...n.plus].filter(p => p && !known(h, p));
  if (need.length) return `Erst ${need.map(nodeName).join(' und ')}.`;
  if (!nodeVisible(h, n)) return `Ab ${shopItem(id).need} verdienten Talern.`;
  return null;
}
const wealth = (h, c) => (c.wissen ? (h.wissen || 0) >= c.wissen : h.taler >= c.taler);
// Kann man es jetzt sofort erforschen?
export const nodeReady = (h, n) => !known(h, n.id) && !nodeBlock(h, n.id) && wealth(h, nodeCost(h, n));
export const readyNodes = h => NODES.filter(n => nodeReady(h, n));
// Erforschen. pick = Seite der Weggabelung (0, 1) oder was die Chronik bringt (platz, preis, wohnen). Gibt einen Fehlertext oder null zurück.
export function research(h, id, pick = null) {
  const err = nodeBlock(h, id), n = nodeOf(id);
  if (err) return err;
  const c = nodeCost(h, n);
  if (FORKS[id] && !FORKS[id][pick]) return 'Such dir eine Seite aus.';
  if (FORKS[id] && chose(h, id, +pick)) return 'Das hast du schon.';
  if (id === 'chronik' && !CHRONIK[pick]) return 'Such dir aus, was das Kapitel bringen soll.';
  if (!wealth(h, c)) return c.wissen ? 'Dafür reicht dein Wissen noch nicht.' : 'Dafür reichen die Taler noch nicht.';
  if (c.wissen) h.wissen -= c.wissen; else h.taler -= c.taler;
  if (id === 'chronik') { h.chronik.n++; h.chronik[pick]++; } else if (FORKS[id]) {
    h.wahl[id] = +pick;
    // Fernhandel wirkt sofort: zwei gefragte Waren mehr
    if (id === 'handel') fillTrend(h);
  } else h.tech[id] = true;
  h.rev++;   // (Wege, Flöße und gemerkte Zahlen neu rechnen)
  return null;
}

// ---------- Was die Weggabelungen bewirken ----------
// Rezepte so, wie sie in diesem Tal gerade gelten. Gemerkt je Kombination, damit immer dasselbe Rezept herauskommt.
const memo = new Map();
const CHANGE = {
  koehlerei: ['forst', 1, l => l.map(r => ({ ...r, n: 3 }))],
  ziegelei: ['ofen', 0, l => l.map(r => ({ ...r, n: 3 }))],
  glashuette: ['ofen', 0, l => l.map(r => (r.out === 'glas' ? { ...r, n: 3 } : r))],
  baeckerei: ['back', 0, l => l.map(r => (r.out === 'brot' ? { ...r, n: 5 } : r))],
  weberei: ['stoff', 0, l => l.map(r => ({ ...r, time: ADD_TIME }))],
  schneiderei: ['stoff', 0, l => l.map(r => ({ ...r, time: ADD_TIME }))],
  schmiede: ['stahl', 0, l => l.map(r => { const { kohle, ...rest } = r.in; return { ...r, in: rest }; })],
};
export function recipesOf(h, id) {
  const c = CHANGE[id];
  if (!c || !chose(h, c[0], c[1])) return RECIPES[id];
  if (!memo.has(id)) memo.set(id, c[2](RECIPES[id]));
  return memo.get(id);
}
export const trendSize = h => (chose(h, 'handel', 1) ? FORK_TREND : 3);
// Bessere Preise durch Färberei, Zuckerguss und die Chronik (1 = normal)
export const forkPrice = (h, g) => (1 + (chose(h, 'stoff', 1) && DYED.has(g) ? FORK_PRICE : 0) + (chose(h, 'back', 1) && SWEET.has(g) ? FORK_PRICE : 0)) * (1 + CHRONIK.preis.n / 100 * (h.chronik?.preis || 0));
export const forkGuete = (h, id) => (id === 'toepferei' && chose(h, 'ofen', 1) ? FORK_GUETE : 0);
export { NODES, nodeOf, FORKS, FORK_NAME, ROWS, CHRONIK };
