// Fürstenhof: der Flussbau. Regeln fürs Graben, Zuschütten und für Brücken, dazu welcher Ort an welchem Wasser liegt.
// (Was die Flöße laden und wohin sie fahren, steht in hof.js.)
//
// Ein Stück Fluss ist ein Feld im Raster: { type: 'water', up, neu, bridge, road, t }
//   up     = woher das Wasser kommt: das Feld davor ('x,y') oder 'fluss' (der große Fluss links vom Tal)
//   neu    = heute erst gegraben, das Wasser kommt morgen früh
//   bridge = 'h' oder 'v': hier führt eine Brücke darüber (Weg läuft waagrecht oder senkrecht), sie zählt als Straße
//   road   = hier war vorher schon eine Straße, sie kommt beim Zuschütten zurück
//   t      = so viele Taler hat das Graben gekostet (jedes Feld kostet etwas mehr als das vorige)
// Das Wasser fließt immer vom großen Fluss weg. Jedes Stück hat genau einen Zufluss, es darf sich aber verzweigen.
import { isRoad } from './hofwege.js';
import { DIG, DIG_MORE, BRIDGE, GRID } from '../data/hof.js';

export const SOURCE = 'fluss';
export const BRIDGE_ROW = 6;   // in dieser Zeile führt links die Brücke ins Tal, dort kann kein Fluss abzweigen
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y) => `${x},${y}`;
const unkey = k => k.split(',').map(Number);
export const isWater = c => !!c && c.type === 'water';
const isPlace = c => !!c && !isWater(c) && !['road', 'find', 'deko'].includes(c.type);

// ---------- Karte des Wassers (gemerkt bis zum nächsten Umbau) ----------
const memo = new WeakMap();
// down = { Feld: [Felder dahinter] }, dock = { Ort: [Wasserfelder daneben, das mit dem Steg zuerst] }, side = { Ort: Richtung zum Steg }
export function waterMap(h) {
  let m = memo.get(h);
  if (m && m.rev === h.rev && m.src === h.grid) return m;
  m = { rev: h.rev, src: h.grid, down: {}, dock: {}, side: {}, wet: [], ways: new Map() };
  memo.set(h, m);
  for (const [k, c] of Object.entries(h.grid)) if (isWater(c)) {
    (m.down[k] ||= []);
    if (c.up !== SOURCE) (m.down[c.up] ||= []).push(k);
    if (!c.neu) m.wet.push(k);
  }
  if (!m.wet.length) return m;
  // Der Steg steht am liebsten vorn (Wasser unterhalb), dann hinten, dann seitlich. Unter eine Brücke kommt kein Steg.
  for (const [k, c] of Object.entries(h.grid)) {
    if (!isPlace(c)) continue;
    const [x, y] = unkey(k), near = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => { const w = h.grid[key(x + a, y + b)]; return isWater(w) && !w.neu && !w.bridge; });
    if (near.length) { m.dock[k] = near.map(([a, b]) => key(x + a, y + b)); m.side[k] = near[0]; }
  }
  return m;
}
export const atWater = (h, k) => !!waterMap(h).dock[k];
// Mit der Strömung von Ort a nach Ort b: die Wasserfelder dazwischen, oder null, wenn das nicht geht
export function floatWay(h, a, b) {
  const m = waterMap(h), id = `${a}|${b}`;
  if (m.ways.has(id)) return m.ways.get(id);
  let best = null;
  if (a !== b && m.dock[a] && m.dock[b]) for (const e of m.dock[b]) {
    // Von b aus gegen die Strömung zurück, bis ein Feld neben a kommt
    for (let k = e, l = []; k !== SOURCE && h.grid[k]; k = h.grid[k].up) { l.unshift(k); if (m.dock[a].includes(k)) { if (!best || l.length < best.length) best = l; break; } }
  }
  m.ways.set(id, best);
  return best;
}
// Alle Orte, die von k aus mit der Strömung zu erreichen sind (die nahen zuerst)
export function downFrom(h, k) {
  const m = waterMap(h), id = `>${k}`;
  if (m.ways.has(id)) return m.ways.get(id);
  const l = m.dock[k] ? Object.keys(m.dock).filter(b => floatWay(h, k, b)).sort((a, b) => floatWay(h, k, a).length - floatWay(h, k, b).length || (a < b ? -1 : 1)) : [];
  m.ways.set(id, l);
  return l;
}
export function upFrom(h, k) {
  const m = waterMap(h), id = `<${k}`;
  if (m.ways.has(id)) return m.ways.get(id);
  const l = m.dock[k] ? Object.keys(m.dock).filter(a => floatWay(h, a, k)).sort((a, b) => floatWay(h, a, k).length - floatWay(h, b, k).length || (a < b ? -1 : 1)) : [];
  m.ways.set(id, l);
  return l;
}

// ---------- Graben ----------
// Richtung, in die das Wasser in Feld k hineinfließt
const flow = (h, k, plan = {}) => { const c = plan[k] || h.grid[k]; if (!c) return null; if (c.up === SOURCE) return [1, 0]; const [x, y] = unkey(k), [a, b] = unkey(c.up); return [x - a, y - b]; };
// Darf auf Feld k gegraben werden, wenn das Wasser von from kommt? plan = schon geplante Felder { k: { up } }, open(x, y) = gehört das Feld schon zum Tal? Gibt null oder den Grund zurück.
export function digBlock(h, open, k, from, plan = {}) {
  const [x, y] = unkey(k), c = h.grid[k];
  if (!open(x, y)) return x < 0 || y < 0 || x >= GRID || y >= GRID ? 'Hier ist das Tal zu Ende.' : 'Hier steht noch dichter Wald. Der muss erst gerodet werden.';
  if (plan[k] || isWater(c)) return 'Hier ist schon Wasser.';
  let d;
  if (from === SOURCE) {
    if (x !== 0) return 'Fang am großen Fluss an, ganz links.';
    if (y === BRIDGE_ROW) return 'Hier steht die Brücke ins Tal. Fang ein Feld weiter oben oder unten an.';
    d = [1, 0];
  } else {
    const [a, b] = unkey(from);
    d = [x - a, y - b];
    if (Math.abs(d[0]) + Math.abs(d[1]) !== 1) return 'Der Fluss muss am Stück weitergehen.';
    const prev = plan[from] || h.grid[from];
    if (!isWater(prev) && !plan[from]) return 'Fang am großen Fluss oder an einem gegrabenen Stück an.';
    // Unter einer Brücke geht es nur geradeaus weiter
    if (prev.bridge) { const f = flow(h, from, plan); if (f[0] !== d[0] || f[1] !== d[1]) return 'Unter der Brücke geht es nur geradeaus weiter.'; }
  }
  if (!c) return null;
  if (c.type !== 'road') return 'Hier steht schon etwas.';
  // Über eine Straße geht es nur quer: davor und dahinter darf keine Straße liegen, und dahinter muss es weitergehen können
  const [dx, dy] = d, ahead = key(x + dx, y + dy), o = h.grid[ahead];
  if (from !== SOURCE && (isRoad(h.grid[from]) || plan[from]?.bridge)) return 'Der Fluss kann nicht auf der Straße entlanglaufen.';
  if (!open(x + dx, y + dy) || o || plan[ahead]) return 'Über die Straße geht es nur, wenn dahinter Platz ist.';
  return null;
}
// Aus einem Zug mit dem Finger wird ein Plan: list = [k, ...] ab from. Gibt { cells: { k: { up, bridge } }, list } zurück (nur, was geht)
export function digPlan(h, open, from, list) {
  const cells = {}, ok = [], had = digCount(h);
  let up = from;
  for (const k of list) {
    if (digBlock(h, open, k, up, cells)) break;
    const [x, y] = unkey(k), road = h.grid[k]?.type === 'road', d = up === SOURCE ? [1, 0] : [x - unkey(up)[0], y - unkey(up)[1]];
    cells[k] = { type: 'water', up, t: DIG + DIG_MORE * (had + ok.length), ...(road ? { bridge: d[0] ? 'v' : 'h', road: true } : {}) };
    ok.push(k); up = k;
  }
  return { cells, list: ok };
}
// So viele Felder Fluss gibt es schon, und so viel kostet das nächste
export const digCount = h => Object.values(h.grid).filter(isWater).length;
export const digNext = h => DIG + DIG_MORE * digCount(h);
export function digCost(plan) {
  const cost = { taler: 0 };
  for (const c of Object.values(plan.cells)) {
    cost.taler += c.t;
    if (c.bridge) for (const [g, n] of Object.entries(BRIDGE)) cost[g] = (cost[g] || 0) + n;
  }
  return cost;
}
// Der Plan darf nicht unter einer Brücke enden
export const digEndsWell = plan => plan.list.length > 0 && !plan.cells[plan.list[plan.list.length - 1]].bridge;
// Wo kann es losgehen oder weitergehen? [{ k, from }]
export function digStarts(h, open, size) {
  const out = [];
  for (let y = 0; y < size; y++) if (!digBlock(h, open, key(0, y), SOURCE)) out.push({ k: key(0, y), from: SOURCE });
  const seen = new Set(out.map(o => o.k));
  for (const [k, c] of Object.entries(h.grid)) if (isWater(c)) for (const [a, b] of N4) {
    const [x, y] = unkey(k), n = key(x + a, y + b);
    if (!seen.has(n) && !digBlock(h, open, n, k)) { seen.add(n); out.push({ k: n, from: k }); }
  }
  return out;
}

// ---------- Zuschütten ----------
// Nur vom Ende her, sonst säße das Stück dahinter auf dem Trockenen
export const isEnd = (h, k) => isWater(h.grid[k]) && !waterMap(h).down[k].length;
export const fillGain = c => (c.neu ? c.t ?? DIG : Math.floor((c.t ?? DIG) / 2));

// ---------- Brücken ----------
// Eine Brücke passt nur, wo das Wasser gerade durchfließt
export function bridgeBlock(h, k) {
  const c = h.grid[k];
  if (!isWater(c)) return 'Eine Brücke gehört über den Fluss.';
  if (c.bridge) return 'Hier ist schon eine Brücke.';
  const [dx, dy] = flow(h, k), [x, y] = unkey(k), down = waterMap(h).down[k];
  if (down.length > 1 || (down.length === 1 && down[0] !== key(x + dx, y + dy))) return 'In der Kurve passt keine Brücke hin.';
  for (const s of dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) { const o = h.grid[key(x + s[0], y + s[1])]; if (isWater(o)) return 'Neben der Brücke muss auf beiden Seiten Land sein.'; }
  return null;
}
export const bridgeDir = (h, k) => (flow(h, k)[0] ? 'v' : 'h');
