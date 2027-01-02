// Fürstenhof: der Flussbau. Regeln fürs Graben, Zuschütten, für Brücken und Wasserräder, dazu welcher Ort an welchem Wasser liegt.
// (Was die Boote laden und wohin sie fahren, steht in hof.js.)
//
// Es gibt zwei Arten von Wasser, und sie hängen zusammen:
//
// Der BACH fließt in den Lücken zwischen den Feldern, er nimmt also keinen Bauplatz weg. Er läuft von Ecke zu Ecke.
//   h.bach = { 'b3,4': { up, neu, t } }   'b3,4' ist die Ecke rechts unter dem Feld 3,4, also der Punkt (3.5, 4.5)
//   Zu jeder Ecke gehört das Stück Bach, das dorthin führt (von up bis hierher). Links und rechts davon liegt je ein Feld am Wasser.
// Der GROSSE FLUSS braucht ganze Felder im Raster: { type: 'water', up, neu, bridge, road, rad, t }
//   bridge = 'h' oder 'v': hier führt eine Brücke darüber (Weg läuft waagrecht oder senkrecht), sie zählt als Straße
//   road   = hier war vorher schon eine Straße, sie kommt beim Zuschütten zurück
//   rad    = hier steht ein Wasserrad
// Für beide gilt:
//   up     = woher das Wasser kommt: das Stück davor ('x,y' oder 'bx,y') oder 'fluss' (der Strom links vom Tal)
//   neu    = heute erst gegraben, das Wasser kommt morgen früh
//   t      = so viele Taler hat das Graben gekostet (jedes Stück kostet etwas mehr als das vorige)
// Das Wasser fließt immer vom Strom weg. Jedes Stück hat genau einen Zufluss, es darf sich aber verzweigen.
// Ein Bach kann auch aus einem großen Fluss kommen (an jeder Ecke eines Flussfelds), umgekehrt geht es nicht.
import { isRoad } from './hofwege.js';
import { DIG, DIG_MORE, BACH, BACH_MORE, BRIDGE, GRID } from '../data/hof.js';

export const SOURCE = 'fluss';
export const BRIDGE_ROW = 6;   // in dieser Zeile führt links die Brücke ins Tal, dort kann kein großer Fluss abzweigen
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y) => `${x},${y}`;
const unkey = k => k.split(',').map(Number);
export const isWater = c => !!c && c.type === 'water';
const isPlace = c => !!c && !isWater(c) && !['road', 'find', 'deko'].includes(c.type);

// ---------- Ecken ----------
export const isBach = k => k[0] === 'b';
export const bachKey = (x, y) => `b${x},${y}`;
const ecke = k => unkey(k.slice(1));
// Wo liegt ein Stück Wasser? In Feldern, beim Bach sind es halbe
export const waterPos = k => { if (!isBach(k)) return unkey(k); const [x, y] = ecke(k); return [x + 0.5, y + 0.5]; };
export const waterAt = (h, k) => (isBach(k) ? h.bach?.[k] || null : isWater(h.grid[k]) ? h.grid[k] : null);
// Die zwei Felder links und rechts von einem Stück Bach: [[Feld, Richtung vom Feld zum Wasser]]. Im Flussfeld selbst gibt es keine.
export function banks(k, up) {
  const [x, y] = ecke(k);
  if (up === SOURCE) return [[key(0, y), [0, 1]], [key(0, y + 1), [0, -1]]];
  if (!isBach(up)) return [];
  const [a, b] = ecke(up);
  if (b === y) { const m = Math.max(a, x); return [[key(m, y), [0, 1]], [key(m, y + 1), [0, -1]]]; }
  const m = Math.max(b, y);
  return [[key(x, m), [1, 0]], [key(x + 1, m), [-1, 0]]];
}

// ---------- Karte des Wassers (gemerkt bis zum nächsten Umbau) ----------
const memo = new WeakMap();
const paar = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
// down = { Stück: [Stücke dahinter] }, dock = { Ort: [Wasser daneben, das mit dem Steg zuerst] }, wet = Stücke mit Wasser,
// side = { Ort: Richtung zum Steg am großen Fluss }, steg = { Ort: Richtung zum Steg am Bach }, mitte = { 'Feld|Feld': Stück Bach dazwischen }
export function waterMap(h) {
  let m = memo.get(h);
  if (m && m.rev === h.rev && m.src === h.grid && m.bach === h.bach) return m;
  m = { rev: h.rev, src: h.grid, bach: h.bach, down: {}, dock: {}, side: {}, steg: {}, mitte: {}, wet: [], ways: new Map() };
  memo.set(h, m);
  const all = [...Object.entries(h.grid).filter(([, c]) => isWater(c)), ...Object.entries(h.bach || {})];
  for (const [k, c] of all) {
    (m.down[k] ||= []);
    if (c.up !== SOURCE) (m.down[c.up] ||= []).push(k);
    if (!c.neu) m.wet.push(k);
  }
  for (const [k, c] of Object.entries(h.bach || {})) { const l = banks(k, c.up); if (l.length) m.mitte[paar(l[0][0], l[1][0])] = k; }
  if (!m.wet.length) return m;
  // Der Steg steht am liebsten vorn (Wasser unterhalb), dann hinten, dann seitlich. Unter eine Brücke kommt kein Steg.
  const RANG = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [k, c] of Object.entries(h.grid)) {
    if (!isPlace(c)) continue;
    const [x, y] = unkey(k), near = RANG.filter(([a, b]) => { const w = h.grid[key(x + a, y + b)]; return isWater(w) && !w.neu && !w.bridge; });
    if (near.length) { m.dock[k] = near.map(([a, b]) => key(x + a, y + b)); m.side[k] = near[0]; }
    for (const [a, b] of RANG) {
      const w = m.mitte[paar(k, key(x + a, y + b))];
      if (!w || h.bach[w].neu) continue;
      (m.dock[k] ||= []).push(w);
      m.steg[k] ||= [a, b];
    }
  }
  return m;
}
export const atWater = (h, k) => !!waterMap(h).dock[k];
// Passt hier nur ein kleiner Kahn durch?
export const narrow = way => way.some(isBach);
// Mit der Strömung von Ort a nach Ort b: die Wasserstücke dazwischen, oder null, wenn das nicht geht. Auf dem großen Fluss fährt man lieber.
export function floatWay(h, a, b) {
  const m = waterMap(h), id = `${a}|${b}`;
  if (m.ways.has(id)) return m.ways.get(id);
  let best = null;
  const better = l => !best || (narrow(l) !== narrow(best) ? !narrow(l) : l.length < best.length);
  if (a !== b && m.dock[a] && m.dock[b]) for (const e of m.dock[b]) {
    // Von b aus gegen die Strömung zurück, bis ein Stück neben a kommt
    for (let k = e, l = []; k !== SOURCE && waterAt(h, k); k = waterAt(h, k).up) { l.unshift(k); if (m.dock[a].includes(k)) { if (better(l)) best = l; break; } }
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

// ---------- Den großen Fluss graben ----------
// Richtung, in die das Wasser in Feld k hineinfließt
const flow = (h, k, plan = {}) => { const c = plan[k] || h.grid[k]; if (!c) return null; if (c.up === SOURCE) return [1, 0]; const [x, y] = unkey(k), [a, b] = unkey(c.up); return [x - a, y - b]; };
// Darf auf Feld k gegraben werden, wenn das Wasser von from kommt? plan = schon geplante Felder { k: { up } }, open(x, y) = gehört das Feld schon zum Tal? Gibt null oder den Grund zurück.
export function digBlock(h, open, k, from, plan = {}) {
  const [x, y] = unkey(k), c = h.grid[k];
  if (!open(x, y)) return x < 0 || y < 0 || x >= GRID || y >= GRID ? 'Hier ist das Tal zu Ende.' : 'Hier steht noch dichter Wald. Der muss erst gerodet werden.';
  if (plan[k] || isWater(c)) return 'Hier ist schon Wasser.';
  if (from !== SOURCE && waterMap(h).mitte[paar(from, k)]) return 'Hier läuft schon ein Bach. Schütte ihn erst zu.';
  let d;
  if (from === SOURCE) {
    if (x !== 0) return 'Fang am Strom an, ganz links.';
    if (y === BRIDGE_ROW) return 'Hier steht die Brücke ins Tal. Fang ein Feld weiter oben oder unten an.';
    d = [1, 0];
  } else {
    const [a, b] = unkey(from);
    d = [x - a, y - b];
    if (Math.abs(d[0]) + Math.abs(d[1]) !== 1) return 'Der Fluss muss am Stück weitergehen.';
    const prev = plan[from] || h.grid[from];
    if (!isWater(prev) && !plan[from]) return 'Fang am Strom links oder an einem gegrabenen Fluss an.';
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

// ---------- Einen Bach graben ----------
// Darf der Bach bis zur Ecke k laufen, wenn das Wasser von from kommt? Gibt null oder den Grund zurück.
export function bachBlock(h, open, k, from, plan = {}) {
  const [x, y] = ecke(k);
  if (x < 0 || y < 0 || x > GRID - 2 || y > GRID - 2) return 'Hier ist das Tal zu Ende.';
  if (plan[k] || h.bach[k]) return 'Hier ist schon ein Bach.';
  if (from === SOURCE) { if (x !== 0) return 'Fang am Strom an, ganz links.'; }
  else if (isBach(from)) {
    const [a, b] = ecke(from);
    if (Math.abs(x - a) + Math.abs(y - b) !== 1) return 'Der Bach muss am Stück weitergehen.';
    if (!plan[from] && !h.bach[from]) return 'Fang am Strom links oder an einem Bach an.';
  } else {
    const [a, b] = unkey(from);
    if (!isWater(h.grid[from])) return 'Fang am Strom links oder an einem Bach an.';
    if (h.grid[from].bridge) return 'Unter der Brücke kann kein Bach abzweigen.';
    if (Math.abs(x + 0.5 - a) !== 0.5 || Math.abs(y + 0.5 - b) !== 0.5) return 'Der Bach muss am Stück weitergehen.';
    return null;
  }
  const [[p], [q]] = banks(k, from), P = h.grid[p], Q = h.grid[q];
  if (!open(...unkey(p)) || !open(...unkey(q))) return 'Hier steht noch dichter Wald. Der muss erst gerodet werden.';
  if ((isWater(P) && P.up === q) || (isWater(Q) && Q.up === p)) return 'Hier fließt schon der große Fluss.';
  return null;
}
export const bachCount = h => Object.keys(h.bach).length;
const bachPrice = n => Math.floor(BACH + BACH_MORE * n);
export const bachNext = h => bachPrice(bachCount(h));
// Aus einem Zug mit dem Finger wird ein Plan (wie digPlan)
export function bachPlan(h, open, from, list) {
  const cells = {}, ok = [], had = bachCount(h);
  let up = from;
  for (const k of list) {
    if (bachBlock(h, open, k, up, cells)) break;
    cells[k] = { up, t: bachPrice(had + ok.length) };
    ok.push(k); up = k;
  }
  return { cells, list: ok };
}
// Wo kann ein Bach losgehen? Am Strom, an jedem Stück Bach und an den Ecken vom großen Fluss
export function bachStarts(h, open) {
  const out = [], seen = new Set(), add = (k, from) => { if (!seen.has(k) && !bachBlock(h, open, k, from)) { seen.add(k); out.push({ k, from }); } };
  for (let y = 0; y < GRID - 1; y++) add(bachKey(0, y), SOURCE);
  for (const k of Object.keys(h.bach)) { const [x, y] = ecke(k); for (const [a, b] of N4) add(bachKey(x + a, y + b), k); }
  for (const [k, c] of Object.entries(h.grid)) if (isWater(c)) { const [x, y] = unkey(k); for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) add(bachKey(x + a, y + b), k); }
  return out;
}

// ---------- Zuschütten ----------
// Nur vom Ende her, sonst säße das Stück dahinter auf dem Trockenen
export const isEnd = (h, k) => !!waterAt(h, k) && !waterMap(h).down[k].length;
export const fillGain = c => (c.neu ? c.t ?? DIG : Math.floor((c.t ?? DIG) / 2));

// ---------- Brücken ----------
// Eine Brücke passt nur, wo das Wasser gerade durchfließt
export function bridgeBlock(h, k) {
  const c = h.grid[k];
  if (!isWater(c)) return 'Eine Brücke gehört über den großen Fluss. Über einen Bach kommt von selbst ein Steg.';
  if (c.bridge) return 'Hier ist schon eine Brücke.';
  if (c.rad) return 'Hier steht ein Wasserrad.';
  const [dx, dy] = flow(h, k), [x, y] = unkey(k), down = waterMap(h).down[k].filter(n => !isBach(n));
  if (down.length > 1 || (down.length === 1 && down[0] !== key(x + dx, y + dy))) return 'In der Kurve passt keine Brücke hin.';
  for (const s of dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) { const o = h.grid[key(x + s[0], y + s[1])]; if (isWater(o)) return 'Neben der Brücke muss auf beiden Seiten Land sein.'; }
  return null;
}
export const bridgeDir = (h, k) => (flow(h, k)[0] ? 'v' : 'h');

// ---------- Wasserräder ----------
// Ein Rad steht auf einem Feld vom großen Fluss und treibt die Werkstätten in den acht Feldern rundherum an
export function wheelBlock(h, k) {
  const c = h.grid[k];
  if (!isWater(c)) return 'Ein Wasserrad gehört an den großen Fluss.';
  if (c.rad) return 'Hier steht schon ein Wasserrad.';
  if (c.bridge) return 'Unter der Brücke ist kein Platz für ein Wasserrad.';
  if (c.neu) return 'Hier fehlt noch das Wasser. Es kommt morgen früh.';
  return null;
}
