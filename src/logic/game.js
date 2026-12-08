// Spiellogik ohne Grafik. Alles, was hier passiert, kann später der Host
// für beide Spieler ausführen (Online-Modus).
import { CARDS, DECK } from '../data/cards.js';

export const GRID = 12;
export const WIN_VP = 12;
export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };
export const COST = {
  road: { lehm: 2, holz: 1 },
  settlement: { holz: 1, wolle: 1, lehm: 1, getreide: 1 },
  city: { erz: 3, getreide: 2 },
};
// Vorrat pro Spieler. (Früher teilten sich beide einen Vorrat; war er leer, kam oft keiner mehr auf 12 Punkte.)
export const SUPPLY = { road: 10, settlement: 5, city: 4 };
// Stapel der neuen Landschaften: genug für 2 Landschaften je Siedlung beider Spieler
const LAND_STACK = ['holz', 'lehm', 'wolle', 'getreide', 'erz'].flatMap(r => [r, r, r, r]).concat(['gold', 'gold']);

const N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const EVENT_CARDS = ['fruehling', 'festtag', 'sturm'];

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
const at = (p, x, y) => p.grid[key(x, y)];
const around = (x, y, dirs) => dirs.map(([dx, dy]) => [x + dx, y + dy]);
const lands = (p, res) => cellsOf(p).filter(o => o.c.type === 'land' && (!res || o.c.res === res));
const buildings = p => cellsOf(p).filter(o => o.c.type === 'building');
const cardStat = (p, stat) => buildings(p).reduce((s, o) => s + (CARDS[o.c.id][stat] || 0), 0);

export function totals(p) {
  const t = Object.fromEntries(RES.map(r => [r, 0]));
  for (const o of lands(p)) t[o.c.res] += o.c.stock;
  return t;
}
export const totalStock = p => Object.values(totals(p)).reduce((a, b) => a + b, 0);
export const capacity = (p, res) => lands(p, res).reduce((s, o) => s + 3 - o.c.stock, 0);
export const canAfford = (p, cost) => {
  const t = totals(p);
  return Object.entries(cost).every(([r, n]) => t[r] >= n);
};
export const handLimit = p => 3 + cardStat(p, 'hand');
export const strength = p => cardStat(p, 'strength');
export const tradePoints = p => cardStat(p, 'trade');
const hasCity = p => cellsOf(p).some(o => o.c.type === 'city');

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
const isBoosted = (p, x, y, res) =>
  around(x, y, N8).some(([a, b]) => { const c = at(p, a, b); return c && c.type === 'building' && CARDS[c.id].boost === res; });
const isProtected = (p, x, y) =>
  around(x, y, N8).some(([a, b]) => { const c = at(p, a, b); return c && c.type === 'building' && CARDS[c.id].protect; });

// Ausbauplätze eines Ortes: die 8 Nachbarfelder. Eine Stadt hat zusätzlich je ein Feld
// über und unter ihren Ausbauten (so passen wirklich 4 Karten an eine Stadt).
function slotCells(p, x, y) {
  const cells = around(x, y, N8);
  if (at(p, x, y).type === 'city') cells.push([x, y - 2], [x, y + 2]);
  return cells;
}
function inSlots(p, t, x, y) {
  if (Math.abs(x - t.x) <= 1 && Math.abs(y - t.y) <= 1) return true;
  if (t.c.type !== 'city' || x !== t.x || Math.abs(y - t.y) !== 2) return false;
  const mid = at(p, x, (y + t.y) / 2);
  return !!mid && mid.type === 'building';
}
function freeSlots(p, x, y) {
  const c = at(p, x, y);
  const max = c.type === 'city' ? 4 : 2;
  const used = slotCells(p, x, y).filter(([a, b]) => { const d = at(p, a, b); return d && d.type === 'building'; }).length;
  return max - used;
}

export function vp(g, i) {
  const p = g.players[i];
  let v = 0;
  for (const o of cellsOf(p)) {
    if (o.c.type === 'settlement') v += 1;
    if (o.c.type === 'city') v += 2;
    if (o.c.type === 'building') v += CARDS[o.c.id].vp || 0;
  }
  if (g.knightOwner === i) v++;
  if (g.millOwner === i) v++;
  return v;
}

// ---------- Neues Spiel ----------
// opts.names: Namen der beiden Spieler, opts.winVp: Siegpunkte zum Gewinnen (Einstellungen)
export function createGame(opts = {}) {
  const names = opts.names || ['Spieler 1', 'Spieler 2'];
  const deck = shuffle([...DECK]);
  const third = Math.ceil(deck.length / 3);
  const cardStacks = [deck.slice(0, third), deck.slice(third, 2 * third), deck.slice(2 * third)];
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
    return { name, grid, hand: cardStacks[i].splice(0, 3), stacks: { ...SUPPLY }, picks: [], scout: false };
  });

  return {
    players, current: 0, day: 0, phase: 'start', winVp: opts.winVp || WIN_VP,
    landStack, cardStacks, eventDeck: shuffle([...EVENT_CARDS]),
    knightOwner: null, millOwner: null, winner: null,
    pendingLand: [], pendingAt: null, scoutPick: 0,
    nextRoll: null, nextRollBy: null, swapped: false,
  };
}

// ---------- Neuer Tag: versteckte Würfel ----------
function applyEvent(g, face) {
  const P = g.players;
  const lines = [];
  switch (face) {
    case 1: {
      if (g.day <= 4) {
        return { type: 'raeuber', icon: 'raeuber', title: 'Räuber gesichtet', text: 'Die Räuber trauen sich noch nicht ins Tal (Schonzeit).', lines };
      }
      P.forEach(p => {
        const free = lands(p).filter(o => !isProtected(p, o.x, o.y));
        const cnt = free.reduce((s, o) => s + o.c.stock, 0);
        if (cnt > 7) {
          let lost = 0;
          free.filter(o => o.c.res === 'wolle' || o.c.res === 'gold').forEach(o => { lost += o.c.stock; o.c.stock = 0; });
          lines.push(`${p.name} hatte ${cnt} Rohstoffe und verliert ${lost} Wolle/Gold.`);
        } else lines.push(`${p.name} ist sicher (${cnt} Rohstoffe).`);
      });
      return { type: 'raeuber', icon: 'raeuber', title: 'Räuberüberfall!', text: 'Wer mehr als 7 Rohstoffe hat, verliert alle Wolle und alles Gold.', lines };
    }
    case 2: {
      const o = g.millOwner;
      if (o === null) lines.push('Niemand hat die Handelsmacht.');
      else {
        P[o].picks.push({ kind: 'steal', n: 1, why: 'Handelsvorteil' });
        lines.push(`${P[o].name} sucht sich 1 Rohstoff von ${P[1 - o].name} aus.`);
      }
      return { type: 'handel', icon: 'handel', title: 'Handelsvorteil', text: 'Wer die Handelsmacht hat, nimmt dem Gegner einen Rohstoff seiner Wahl ab.', lines };
    }
    case 3:
      P.forEach(p => p.picks.push({ kind: 'gain', n: 1, why: 'Erfolgreiches Jahr' }));
      lines.push('Beide suchen sich 1 Rohstoff aus.');
      return { type: 'sonne', icon: 'sonne', title: 'Erfolgreiches Jahr', text: 'Jeder sucht sich einen Rohstoff aus.', lines };
    case 4: {
      const a = cardStat(P[0], 'tourney'), b = cardStat(P[1], 'tourney');
      const who = a > b ? [0] : b > a ? [1] : [0, 1];
      who.forEach(i => P[i].picks.push({ kind: 'gain', n: 1, why: 'Ritterturnier' }));
      lines.push(a === b ? `Gleichstand (${a}:${b}): beide suchen sich 1 Rohstoff aus.` : `${P[who[0]].name} gewinnt (${a}:${b}) und sucht sich 1 Rohstoff aus.`);
      return { type: 'turnier', icon: 'turnier', title: 'Ritterturnier', text: 'Wer die meisten Turnierpunkte hat, sucht sich einen Rohstoff aus.', lines };
    }
    default: {
      if (!g.eventDeck.length) g.eventDeck = shuffle([...EVENT_CARDS]);
      const c = g.eventDeck.pop();
      if (c === 'fruehling') {
        P.forEach(p => {
          let n = 0;
          lands(p, 'getreide').forEach(o => { if (o.c.stock < 3) { o.c.stock++; n++; } });
          lines.push(`${p.name}: +${n} Getreide`);
        });
        return { type: 'karte', icon: 'regen', title: 'Frühlingsregen', text: 'Alle Äcker tragen 1 Getreide mehr.', lines };
      }
      if (c === 'festtag') {
        const v0 = vp(g, 0), v1 = vp(g, 1);
        const who = v0 < v1 ? [0] : v1 < v0 ? [1] : [0, 1];
        who.forEach(i => P[i].picks.push({ kind: 'gain', n: 1, why: 'Festtag' }));
        lines.push(who.length > 1 ? 'Gleichstand: beide suchen sich 1 Rohstoff aus.' : `${P[who[0]].name} sucht sich 1 Rohstoff aus.`);
        return { type: 'karte', icon: 'fest', title: 'Festtag im Tal', text: 'Wer weniger Siegpunkte hat, sucht sich einen Rohstoff aus.', lines };
      }
      P.forEach(p => { lines.push(take(p, 'holz') ? `${p.name}: -1 Holz` : `${p.name} hatte kein Holz.`); });
      return { type: 'karte', icon: 'sturm', title: 'Herbststurm', text: 'Jeder verliert 1 Holz.', lines };
    }
  }
}

function produce(g, roll) {
  const out = [];
  g.players.forEach((p, i) => lands(p).forEach(o => {
    if (o.c.num !== roll) return;
    const amount = isBoosted(p, o.x, o.y, o.c.res) ? 2 : 1;
    const before = o.c.stock;
    o.c.stock = Math.min(3, before + amount);
    out.push({ p: i, x: o.x, y: o.y, res: o.c.res, gained: o.c.stock - before });
  }));
  return out;
}

export function startTurn(g) {
  g.day++;
  const ev = applyEvent(g, d6());
  // Hat eine Sterndeuterin die Ernte bestimmt, gilt ihre Zahl statt des Wurfs
  const fixed = g.nextRoll !== null ? { by: g.nextRollBy } : null;
  const produced = produce(g, g.nextRoll ?? d6());
  g.nextRoll = null; g.nextRollBy = null;
  g.phase = 'action';
  updateFigures(g);
  checkWin(g);
  return { ev, produced, fixed };
}

// ---------- Bauen ----------
// Der letzte freie Platz für eine Straße bleibt frei: Ausbauten und Landschaften dürfen ihn nicht
// belegen. Sonst kann man sich zubauen, das Fürstentum wächst nie mehr und die Partie endet nie
// (von der Simulation gefunden). Ein Feld belegt höchstens einen Straßenplatz, darum reicht es,
// den letzten zu schützen.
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
  const out = [];
  const towns = cellsOf(p).filter(o => o.c.type === 'settlement' || o.c.type === 'city');
  for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) {
    if (at(p, x, y)) continue;
    const n4 = around(x, y, N4).map(([a, b]) => at(p, a, b)).filter(Boolean);
    const n8 = around(x, y, N8).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => o.c);
    const town = o => o.c.type === 'settlement' || o.c.type === 'city';
    let ok = false;
    if (mode.kind === 'road') ok = n4.some(c => ['road', 'settlement', 'city'].includes(c.type));
    else if (mode.kind === 'settlement') ok = n4.some(c => c.type === 'road') && !n8.some(town);
    else if (mode.kind === 'land') {
      // Wie im Original: Landschaften liegen schräg an der Siedlung (oder notfalls schräg an
      // einem anderen Ort), damit gerade Plätze frei bleiben für Straßen und Ausbauten.
      const diag = around(x, y, DIAG).map(([a, b]) => ({ x: a, y: b, c: at(p, a, b) })).filter(o => o.c);
      if (mode.anywhere || !g.pendingAt) ok = diag.some(town);
      else ok = Math.abs(x - g.pendingAt[0]) === 1 && Math.abs(y - g.pendingAt[1]) === 1;
    } else if (mode.kind === 'card') {
      const card = CARDS[p.hand[mode.idx]];
      if (card.color === 'yellow') return [];
      ok = towns.some(t => (t.c.type === 'city' || card.color === 'green') && freeSlots(p, t.x, t.y) > 0 && inSlots(p, t, x, y));
    }
    if (ok) out.push([x, y]);
  }
  return out;
}

export const cardOf = (g, i, idx) => CARDS[g.players[i].hand[idx]];

export function costOf(g, i, mode) {
  if (mode.kind === 'card') return CARDS[g.players[i].hand[mode.idx]].cost;
  return COST[mode.kind] || {};
}

export function build(g, i, mode, x, y) {
  const p = g.players[i];
  if (!validTargets(g, i, mode).some(([a, b]) => a === x && b === y)) return { ok: false, msg: 'Hier geht das nicht.' };
  const cost = costOf(g, i, mode);
  if (!canAfford(p, cost)) return { ok: false, msg: 'Dir fehlen Rohstoffe.' };
  if (['road', 'settlement', 'city'].includes(mode.kind) && !p.stacks[mode.kind]) return { ok: false, msg: 'Dein Vorrat ist leer.' };
  pay(p, cost);
  switch (mode.kind) {
    case 'road': p.grid[key(x, y)] = { type: 'road' }; p.stacks.road--; break;
    case 'settlement':
      p.grid[key(x, y)] = { type: 'settlement' }; p.stacks.settlement--;
      g.pendingAt = [x, y];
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
    case 'land': {
      const l = g.pendingLand.shift();
      p.grid[key(x, y)] = { type: 'land', res: l.res, num: l.num, stock: 0 };
      if (!g.pendingLand.length) g.pendingAt = null;
      break;
    }
    case 'card': p.grid[key(x, y)] = { type: 'building', id: p.hand[mode.idx] }; p.hand.splice(mode.idx, 1); break;
  }
  updateFigures(g);
  checkWin(g);
  return { ok: true };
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
export function pickOptions(g, i) {
  const p = g.players[i], op = g.players[1 - i], pk = p.picks[0];
  if (!pk) return null;
  let options = [];
  if (pk.kind === 'gain') options = RES.filter(r => capacity(p, r) > 0);
  else if (pk.kind === 'steal') { const t = totals(op); options = RES.filter(r => t[r] > 0 && capacity(p, r) > 0); }
  else if (pk.kind === 'swap') { const t = totals(p); options = RES.filter(r => t[r] > 0 && RES.some(s => s !== r && capacity(p, s) > 0)); }
  else if (pk.kind === 'spy') options = op.hand.map((_, k) => k);
  return { ...pk, options };
}
export function resolvePick(g, i, choice) {
  const p = g.players[i], op = g.players[1 - i], pk = p.picks[0];
  const o = pickOptions(g, i);
  if (!o) return false;
  switch (pk.kind) {
    case 'gain': if (!o.options.includes(choice)) return false; gain(p, choice); break;
    case 'steal': if (!o.options.includes(choice)) return false; take(op, choice); gain(p, choice); break;
    case 'swap': {
      const { give, get } = choice || {};
      if (!RES.includes(give) || !RES.includes(get) || give === get || totals(p)[give] < 1 || capacity(p, get) < 1) return false;
      take(p, give); gain(p, get);
      break;
    }
    case 'spy': if (op.hand[choice] === undefined) return false; p.hand.push(op.hand.splice(choice, 1)[0]); break;
  }
  if (--pk.n <= 0) p.picks.shift();
  updateFigures(g);
  return true;
}
export const skipPick = (g, i) => { g.players[i].picks.shift(); };

// ---------- Aktionskarten (gelb): einmal ausspielen, danach zurück unter einen Stapel ----------
export function canPlayAction(g, i, idx) {
  const p = g.players[i], op = g.players[1 - i], c = CARDS[p.hand[idx]];
  if (!c || c.color !== 'yellow' || !canAfford(p, c.cost)) return false;
  switch (c.action) {
    case 'stars': return g.nextRoll === null && lands(p).length > 0;
    case 'swap': return totalStock(p) > Object.values(c.cost).reduce((a, b) => a + b, 0);
    case 'gold': return true;
    case 'scout': return !p.scout && p.stacks.settlement > 0 && g.landStack.length > 0;
    case 'spy': return op.hand.length > 0;
  }
  return false;
}
// Warum geht die Karte gerade nicht? (für die Meldung in der Oberfläche)
export function actionBlocker(g, i, idx) {
  const p = g.players[i], c = CARDS[p.hand[idx]];
  if (!canAfford(p, c.cost)) return 'Dir fehlen Rohstoffe dafür.';
  switch (c.action) {
    case 'stars': return g.nextRoll !== null ? 'Die nächste Ernte ist schon bestimmt.' : 'Du hast keine Landschaft.';
    case 'swap': return 'Du hast keine Rohstoffe zum Tauschen.';
    case 'scout': return p.scout ? 'Dein Späher ist schon unterwegs.' : !p.stacks.settlement ? 'Du hast keine Siedlung mehr im Vorrat.' : 'Es gibt keine neuen Landschaften mehr.';
    case 'spy': return 'Dein Gegner hat keine Handkarten.';
  }
  return '';
}
// Sterndeuterin: tippbar sind alle eigenen Landschaften
export const actionTargets = (g, i) => lands(g.players[i]).map(o => [o.x, o.y]);

export function playAction(g, i, idx, target) {
  if (!canPlayAction(g, i, idx)) return { ok: false, msg: actionBlocker(g, i, idx) || 'Das geht gerade nicht.' };
  const p = g.players[i], id = p.hand[idx], c = CARDS[id];
  let land = null;
  if (c.action === 'stars') {
    land = target && at(p, target[0], target[1]);
    if (!land || land.type !== 'land') return { ok: false, msg: 'Tippe eine deiner Landschaften.' };
  }
  pay(p, c.cost);
  p.hand.splice(idx, 1);
  g.cardStacks.reduce((a, b) => (b.length < a.length ? b : a)).push(id);
  switch (c.action) {
    case 'stars': g.nextRoll = land.num; g.nextRollBy = i; break;
    case 'swap': p.picks.push({ kind: 'swap', n: 2, why: c.name }); break;
    case 'gold': p.picks.push({ kind: 'gain', n: 3, why: c.name }); break;
    case 'scout': p.scout = true; break;
    case 'spy': p.picks.push({ kind: 'spy', n: 1, why: c.name }); break;
  }
  updateFigures(g);
  checkWin(g);
  return { ok: true };
}

// ---------- Handel und Karten ----------
export function bankTrade(g, give, get) {
  const p = g.players[g.current];
  if (give === get || totals(p)[give] < 3 || capacity(p, get) < 1) return false;
  take(p, give, 3);
  gain(p, get, 1);
  return true;
}

export function needsDraw(g) {
  const p = g.players[g.current];
  return p.hand.length < handLimit(p) && g.cardStacks.some(s => s.length);
}
export function drawFrom(g, si) {
  const s = g.cardStacks[si];
  if (!s.length) return false;
  g.players[g.current].hand.push(s.shift());
  return true;
}
// Gegen 2 beliebige Rohstoffe eine Karte gezielt aus einem Stapel nehmen.
export function searchTake(g, si, idx) {
  const p = g.players[g.current];
  if (totalStock(p) < 2) return false;
  for (let k = 0; k < 2; k++) {
    const t = totals(p);
    take(p, RES.slice().sort((a, b) => t[b] - t[a])[0]);
  }
  p.hand.push(g.cardStacks[si].splice(idx, 1)[0]);
  return true;
}

// Einmal pro Zug: eine Handkarte unter einen Stapel legen und dessen oberste Karte nehmen
export function canSwap(g, i) {
  return !g.swapped && g.players[i].hand.length > 0 && g.cardStacks.some(s => s.length);
}
export function swapCard(g, idx, si) {
  const p = g.players[g.current], s = g.cardStacks[si];
  if (!canSwap(g, g.current) || !s || !s.length || p.hand[idx] === undefined) return null;
  const out = p.hand.splice(idx, 1)[0];
  const got = s.shift();
  s.push(out);
  p.hand.push(got);
  g.swapped = true;
  return got;
}

export function endTurn(g) {
  g.current = 1 - g.current;
  g.phase = 'start';
  g.swapped = false;
}

function updateFigures(g) {
  const [a, b] = g.players;
  const s0 = strength(a), s1 = strength(b);
  g.knightOwner = s0 > s1 ? 0 : s1 > s0 ? 1 : null;
  const t0 = hasCity(a) ? tradePoints(a) : 0, t1 = hasCity(b) ? tradePoints(b) : 0;
  g.millOwner = t0 > tradePoints(b) && t0 > 0 ? 0 : t1 > tradePoints(a) && t1 > 0 ? 1 : null;
}

// Siegpunkte zum Gewinnen (in den Einstellungen wählbar, sonst 12)
export const winTarget = g => g.winVp || WIN_VP;

function checkWin(g) {
  for (let i = 0; i < 2; i++) {
    if (vp(g, i) >= winTarget(g)) { g.winner = i; g.phase = 'over'; return; }
  }
}
