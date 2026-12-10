// Computer-Spieler in drei Stufen. Kein DOM, nur Spiellogik.
// - easy   (Müllerin Grete):  baut, was sie bezahlen kann, auf zufälligen Plätzen
// - medium (Kaufherr Anselm): spart auf Siedlung, Stadt und Burg, legt Ausbauten an gute Plätze,
//                             tauscht bei der Bank, schützt sich vor Räubern
// - hard   (Herzog Raban):    wie Anselm, spielt Aktionskarten zum richtigen Zeitpunkt,
//                             kämpft um Ritter- und Handelsmacht und nimmt dem Gegner gute Karten weg
// Wird auch für die Simulation (tools/sim.mjs) und die zufällige Spielszene im Startbild benutzt.
// Der Computer schummelt nicht: Er schaut weder in die Handkarten des Gegners noch auf die verdeckten Zahlen.
import * as G from './game.js';
import { CARDS } from '../data/cards.js';

const pick = (a, rand) => a[Math.floor(rand() * a.length)];
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const cellAt = (p, x, y) => p.grid[G.key(x, y)];
// Bestes Element nach Bewertung (bei Gleichstand zufällig)
function best(list, score, rand) {
  let top = -Infinity, out = [];
  for (const o of list) {
    const s = score(o) + rand() * 0.01;
    if (s > top) { top = s; out = [o]; }
  }
  return out[0];
}
const deficit = (cost, t) => Object.entries(cost).reduce((s, [r, n]) => s + Math.max(0, n - (t[r] || 0)), 0);
const minus = (t, cost) => { const o = { ...t }; for (const [r, n] of Object.entries(cost)) o[r] -= n; return o; };

// ---------- Ziel: worauf der Computer gerade spart ----------
function goalOf(g, i) {
  const p = g.players[i], t = G.totals(p);
  const opts = ['castle', 'city', 'settlement'].filter(k => p.stacks[k] > 0 && G.validTargets(g, i, { kind: k }).length);
  if (opts.length) {
    // Das Ziel mit dem kleinsten Fehlbetrag; bei Gleichstand das wertvollere
    const k = best(opts, k => -deficit(G.COST[k], t) * 10 - opts.indexOf(k), () => 0);
    return { kind: k, cost: G.COST[k] };
  }
  if (p.stacks.road && p.stacks.settlement && G.validTargets(g, i, { kind: 'road' }).length) return { kind: 'road', cost: G.COST.road };
  if (G.rules(g).tal && G.clearableBlocks(g, i).length) return { kind: 'clear', cost: G.cheapestClear(g, i) };
  return { kind: null, cost: {} };
}

// ---------- Wert einer Karte für diesen Spieler ----------
function cardValue(g, i, id, level) {
  const c = CARDS[id], p = g.players[i], op = g.players[1 - i];
  const coop = G.rules(g).coop;
  // Bischof und Kräuterhexe wehren gegeneinander nur ab (wirken von selbst): wenig wert
  if (c.color === 'yellow' && c.guard && !coop && !G.isSolo(g)) return 1;
  // Herzog Raban schätzt Angriffskarten (Raubzug, Feuerteufel, Schwarzer Ritter, Händler) sehr hoch (in der Simulation gemessen)
  if (c.color === 'yellow') return level === 'hard' ? (['raid', 'fire', 'duel', 'trader'].includes(c.action) ? 6 : 2) : 1.5;
  const towns = Object.values(p.grid).filter(G.isTown);
  if (c.color === 'red' && !towns.some(t => t.type !== 'settlement')) return 0.3;
  if (c.color === 'violet' && !towns.some(t => t.type === 'castle')) return 0.2;
  let v = 0.5;
  v += (c.vp || 0) * 4;
  if (c.strength) {
    const mine = G.strength(p), his = coop ? 0 : G.strength(op);
    const gets = !coop && g.knightOwner !== i && mine + c.strength > his && mine + c.strength >= G.POWER_MIN;
    v += gets ? (level === 'hard' ? 5 : 3.5) : c.strength * 0.7;
    if (g.dragon) v += 1;
  }
  if (c.trade) {
    const mine = G.tradePoints(p), his = coop ? 0 : G.tradePoints(op);
    const gets = !coop && g.millOwner !== i && mine + c.trade > his && mine + c.trade >= G.POWER_MIN;
    v += gets ? (level === 'hard' ? 4.5 : 3.5) : c.trade * 0.6;
  }
  if (c.hand) v += 1.5;
  if (c.boost) v += Object.values(p.grid).filter(o => o.type === 'land' && o.res === c.boost).length * 1.2;
  const mine = id2 => Object.values(p.grid).filter(o => o.type === 'building' && CARDS[o.id][id2]).length;
  if (c.fleet) v += G.totals(p)[c.fleet] >= 3 ? 1.5 : 0.5;
  if (c.fleet && mine('harbor')) v += 1; // mit Hafen zählt jede Flotte 1 Handelspunkt mehr
  if (c.protect) v += 1.2;
  if (c.plague || c.church || c.moat) v += 0.8;
  if (c.kitchen) v += G.rules(g).seasons ? 1.2 : 0;
  if (c.tourney) v += c.tourney * 0.4;
  if (c.harbor) v += mine('fleet') * 1.2;
  if (c.mint) v += 0.8;
  if (c.townhall) v += 0.4;
  if (c.smith) v += mine('knight') * 1.2 + 0.3;
  if (c.knight && mine('smith')) v += 1;
  return v;
}

// Wie sehr schadet es dem Spieler `who`, wenn dieser Ausbau zurück auf die Hand muss?
function removalValue(g, who, id) {
  const c = CARDS[id], p = g.players[who], op = g.players[1 - who];
  let v = (c.vp || 0) * 4 + Object.values(c.cost).reduce((a, b) => a + b, 0) * 0.5;
  if (c.strength && g.knightOwner === who && G.strength(p) - c.strength - (Object.values(p.grid).some(o => o.type === 'building' && CARDS[o.id].smith) ? 1 : 0) <= G.strength(op)) v += 4;
  if (c.trade && g.millOwner === who && G.tradePoints(p) - c.trade <= G.tradePoints(op)) v += 4;
  return v;
}

// ---------- Plätze wählen ----------
function freeDiag(g, p, x, y) {
  return DIAG.filter(([dx, dy]) => !cellAt(p, x + dx, y + dy) && G.inArea(g, p, x + dx, y + dy)).length;
}
function placeSmart(g, i, mode, targets, rand) {
  const p = g.players[i];
  if (mode.kind === 'settlement') return best(targets, ([x, y]) => freeDiag(g, p, x, y), rand);
  if (mode.kind === 'road') {
    // Straßen dorthin, wo danach eine Siedlung passt
    return best(targets, ([x, y]) => N4.filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (cellAt(p, nx, ny) || !G.inArea(g, p, nx, ny)) return false;
      return !N8.some(([a, b]) => G.isTown(cellAt(p, nx + a, ny + b)));
    }).length, rand);
  }
  if (mode.kind === 'land') {
    const res = g.pendingLand[0]?.res;
    return best(targets, ([x, y]) => (G.isBoostedAt(p, x, y, res) ? 3 : 0), rand);
  }
  if (mode.kind === 'card') {
    const c = CARDS[p.hand[mode.idx]];
    return best(targets, ([x, y]) => {
      const near = G.neighbors(p, x, y), adj = G.adjacent(p, x, y);
      if (c.boost) return adj.filter(o => o.c.type === 'land' && o.c.res === c.boost).length * 2;
      if (c.protect) return adj.filter(o => o.c.type === 'land').reduce((s, o) => s + 1 + o.c.stock, 0);
      if (c.kitchen) return adj.filter(o => o.c.type === 'land' && o.c.res === 'getreide').length;
      // sonst: keine schrägen Plätze verbauen, die neue Landschaften brauchen könnten
      return -near.filter(o => G.isTown(o.c)).length * 0.1;
    }, rand);
  }
  if (mode.kind === 'clear') {
    // die günstigste Rodung
    return best(targets, ([x, y]) => -G.ringOf(...G.blockOf(x, y)), rand);
  }
  return pick(targets, rand);
}

function placeLands(g, i, rand, level, log) {
  while (g.pendingLand.length) {
    let t = [];
    for (const a of [0, 1]) {
      const m = a ? { kind: 'land', anywhere: a } : { kind: 'land' };
      t = G.validTargets(g, i, m);
      if (t.length) {
        const res = g.pendingLand[0].res;
        const at = level === 'easy' ? pick(t, rand) : placeSmart(g, i, m, t, rand);
        G.build(g, i, m, ...at);
        log?.push({ t: 'land', res, x: at[0], y: at[1] });
        break;
      }
    }
    if (!t.length) G.discardPendingLand(g);
  }
}

// ---------- Auswahlen (Rohstoff aussuchen, abgeben, ...) ----------
function resolvePicks(g, i, rand, level) {
  let guard = 0;
  const p = g.players[i];
  while (p.picks.length && guard++ < 30) {
    const o = G.pickOptions(g, i);
    if (!o.options.length) { G.skipPick(g, i); continue; }
    const t = G.totals(p);
    const need = goalOf(g, i).cost;
    const want = r => (need[r] || 0) - t[r] * 0.3 - (r === 'gold' ? 0 : 0.1);
    if (o.kind === 'swap') {
      const give = G.RES.filter(r => t[r] > (need[r] || 0) && t[r] > 0).sort((a, b) => t[b] - t[a])[0]
        || G.RES.filter(r => t[r] > 1).sort((a, b) => t[b] - t[a])[0];
      const get = G.RES.filter(r => r !== give && G.capacity(p, r) > 0).sort((a, b) => (level === 'easy' ? t[a] - t[b] : want(b) - want(a)))[0];
      if (!give || !get) { G.skipPick(g, i); continue; }
      G.resolvePick(g, i, { give, get });
    } else if (o.kind === 'lose') {
      // Abgeben: von dem Rohstoff, den er am wenigsten braucht
      G.resolvePick(g, i, o.options.slice().sort((a, b) => (t[b] - (need[b] || 0)) - (t[a] - (need[a] || 0)))[0]);
    } else if ((o.kind === 'gain' || o.kind === 'steal' || o.kind === 'fill') && level !== 'easy') {
      G.resolvePick(g, i, best(o.options, want, rand));
    } else if (o.kind === 'give') {
      // Händler: den Rohstoff zurückgeben, den er am wenigsten braucht
      G.resolvePick(g, i, o.options.slice().sort((a, b) => (t[b] - (need[b] || 0)) - (t[a] - (need[a] || 0)))[0]);
    } else if (o.kind === 'unbuild') {
      // Ausbau des anderen zurück auf die Hand: den wertvollsten für ihn
      const q = g.players[o.who];
      G.resolvePick(g, i, best(o.options, k => (level === 'hard' ? removalValue(g, o.who, q.grid[k].id) : cardValue(g, o.who, q.grid[k].id, 'medium')), rand));
    } else if (o.kind === 'discard') {
      const q = g.players[1 - i];
      G.resolvePick(g, i, best(o.options, k => cardValue(g, 1 - i, q.hand[k], 'medium'), rand));
    } else if (o.kind === 'master') {
      // Baumeister: die beste Karte aus dem Stapel, dafür die schwächste Handkarte zurück
      if (level === 'easy') { G.skipPick(g, i); continue; }
      if (!o.card) G.resolvePick(g, i, best(o.options, id => cardValue(g, i, id, level), rand));
      else G.resolvePick(g, i, best(o.options, k => -cardValue(g, i, p.hand[k], level), rand));
    } else if (o.kind === 'search') {
      // Stapel durchsuchen: die beste Karte, bezahlt mit dem, was er am wenigsten braucht
      if (level === 'easy') { G.skipPick(g, i); continue; }
      if (!o.card) G.resolvePick(g, i, best(o.options, id => cardValue(g, i, id, level), rand));
      else G.resolvePick(g, i, o.options.slice().sort((a, b) => (t[b] - (need[b] || 0)) - (t[a] - (need[a] || 0)))[0]);
    } else if ((o.kind === 'card' || o.kind === 'spy') && level !== 'easy') {
      const src = o.kind === 'card' ? g.market : g.players[1 - i].hand;
      G.resolvePick(g, i, best(o.options, k => cardValue(g, i, src[k], level), rand));
    } else if (o.kind === 'gift') {
      // Bote: die Karte, die er selbst am wenigsten braucht
      G.resolvePick(g, i, best(o.options, k => -cardValue(g, i, p.hand[k], level), rand));
    } else G.resolvePick(g, i, pick(o.options, rand));
  }
}

// ---------- Aktionskarten: lohnt es sich gerade? ----------
function worthPlaying(g, i, idx, level) {
  if (level !== 'hard') return true;
  const p = g.players[i], op = g.players[1 - i], c = CARDS[p.hand[idx]];
  if (G.rules(g).coop) return true;
  switch (c.action) {
    // Würfelkarten nur, wenn es beim Gegner etwas zu holen gibt
    case 'raid': case 'trader': return G.totalStock(op) >= 2;
    case 'fire': return G.unbuildOptions(op, 'building').length > 0;
    case 'duel': return G.unbuildOptions(op, 'knight').length > 0;
    case 'herbs': return Object.values(p.grid).filter(o => o.type === 'land' && o.stock === 0).length >= 2;
    case 'swap': return deficit(goalOf(g, i).cost, G.totals(p)) > 0;
    case 'scout': return deficit(G.COST.settlement, G.totals(p)) <= 2;
  }
  return true;
}
function starTarget(g, i, level) {
  const t = G.actionTargets(g, i);
  if (level !== 'hard') return t[0];
  const p = g.players[i];
  // Die Zahl, bei der die meisten eigenen Landschaften noch Platz haben
  return best(t, ([x, y]) => {
    const num = cellAt(p, x, y).num;
    return Object.values(p.grid).filter(o => o.type === 'land' && o.num === num && o.stock < 3).length;
  }, () => 0);
}

// Spielt einen ganzen Zug des Spielers am Zug: neuer Tag, bauen, nachziehen, Zug beenden.
// level: Stufe (ohne Angabe die eingestellte, sonst 'easy')
// hooks.onAction(id) / hooks.onSwap(): für die Statistik der Simulation; hooks.check(g): Prüfung nach jedem Schritt.
// log: Liste, in die der Zug geschrieben wird (für die Meldung im Spiel). Rückgabe: Ergebnis von startTurn.
export function playTurn(g, { rand = Math.random, onAction, onSwap, check, level, log } = {}) {
  const i = g.current, p = g.players[i];
  level = level || (G.isBot(g, i) ? G.botLevel(g) : 'easy');
  const smart = level !== 'easy';
  const day = G.startTurn(g);
  check?.(g);
  if (g.winner !== null) return day;
  resolvePicks(g, i, rand, level);
  const doBuild = (mode, at) => {
    const id = mode.kind === 'card' ? p.hand[mode.idx] : null;
    const r = G.build(g, i, mode, ...at);
    if (r.ok) log?.push({ t: 'build', kind: mode.kind, id, x: at[0], y: at[1], found: r.found });
    return r.ok;
  };
  let acted = true, steps = 0;
  while (acted && steps++ < 40 && g.winner === null) {
    acted = false;
    const goal = goalOf(g, i);
    // Orte bauen: Burg, Stadt, Siedlung
    for (const kind of ['castle', 'city', 'settlement']) {
      if (acted || !p.stacks[kind] || !G.canAfford(p, G.COST[kind])) continue;
      const t = G.validTargets(g, i, { kind });
      if (!t.length) continue;
      if (doBuild({ kind }, smart ? placeSmart(g, i, { kind }, t, rand) : pick(t, rand))) acted = true;
      if (kind === 'settlement' && acted) {
        while (g.scoutPick) G.scoutTake(g, smart ? best(G.RES.filter(r => G.scoutChoices(g)[r]), r => -G.totals(p)[r], rand) : pick(g.landStack, rand).res);
        placeLands(g, i, rand, level, log);
      }
      resolvePicks(g, i, rand, level);
    }
    if (acted) { check?.(g); continue; }
    // Handkarten: Aktionskarten ausspielen, Ausbauten legen (die wertvollsten zuerst)
    const order = p.hand.map((id, idx) => idx);
    if (smart) order.sort((a, b) => cardValue(g, i, p.hand[b], level) - cardValue(g, i, p.hand[a], level));
    for (const idx of order) {
      if (acted) break;
      const id = p.hand[idx], c = CARDS[id];
      if (c.color === 'yellow') {
        if (!G.canPlayAction(g, i, idx) || !worthPlaying(g, i, idx, level)) continue;
        const arg = id === 'alchimist' ? starTarget(g, i, level) : undefined;
        const r = G.playAction(g, i, idx, arg);
        if (r.ok) { onAction?.(id); log?.push({ t: 'action', id, msg: r.msg }); resolvePicks(g, i, rand, level); acted = true; }
        continue;
      }
      const cost = G.cardCost(p, id);
      if (!G.canAfford(p, cost)) continue;
      // Klug: nur kaufen, wenn es das Sparziel nicht verzögert (oder die Karte sehr wertvoll ist)
      if (smart && goal.kind) {
        const t = G.totals(p);
        if (deficit(goal.cost, minus(t, cost)) > deficit(goal.cost, t) && cardValue(g, i, id, level) < 4) continue;
      }
      const t = G.validTargets(g, i, { kind: 'card', idx });
      if (t.length && doBuild({ kind: 'card', idx }, smart ? placeSmart(g, i, { kind: 'card', idx }, t, rand) : pick(t, rand))) acted = true;
    }
    if (acted) { check?.(g); continue; }
    // Straße, wenn es keinen Platz für eine Siedlung gibt
    if (p.stacks.road && G.canAfford(p, G.COST.road) && !G.validTargets(g, i, { kind: 'settlement' }).length) {
      const t = G.validTargets(g, i, { kind: 'road' });
      if (t.length && doBuild({ kind: 'road' }, smart ? placeSmart(g, i, { kind: 'road' }, t, rand) : pick(t, rand))) acted = true;
    }
    // Wachsendes Tal: roden, wenn kein Platz mehr da ist (oder ab und zu einfach so)
    if (!acted && G.rules(g).tal) {
      const noRoom = !p.stacks.settlement || (!G.validTargets(g, i, { kind: 'settlement' }).length && (!p.stacks.road || G.validTargets(g, i, { kind: 'road' }).length < 3));
      if (noRoom || rand() < 0.15) {
        const t = G.validTargets(g, i, { kind: 'clear' });
        if (t.length && doBuild({ kind: 'clear' }, smart ? placeSmart(g, i, { kind: 'clear' }, t, rand) : pick(t, rand))) { resolvePicks(g, i, rand, level); acted = true; }
      }
    }
    // Bei der Bank tauschen
    if (!acted) {
      const t = G.totals(p);
      if (smart && goal.kind) {
        const need = G.RES.filter(r => (goal.cost[r] || 0) > t[r] && G.capacity(p, r) > 0);
        const autumn = G.seasonOf(g) === 2;
        const give = G.RES.filter(r => !(autumn && r === 'getreide') && t[r] - (goal.cost[r] || 0) >= G.tradeRate(g, i, r))
          .sort((a, b) => (t[b] - (goal.cost[b] || 0)) - (t[a] - (goal.cost[a] || 0)))[0];
        if (need.length && give && G.bankTrade(g, give, need[0])) { log?.push({ t: 'trade', give, get: need[0] }); acted = true; }
      } else {
        const give = G.RES.find(r => t[r] >= 3);
        const want = ['erz', 'getreide', 'holz', 'lehm', 'wolle', 'gold'].find(r => r !== give && t[r] < 2 && G.capacity(p, r) > 0);
        if (give && want && G.bankTrade(g, give, want)) { log?.push({ t: 'trade', give, get: want }); acted = true; }
      }
    }
    check?.(g);
  }
  // Vor Räubern schützen: zu viele ungeschützte Rohstoffe? Dann Wolle und Gold eintauschen.
  if (smart && g.winner === null) {
    let guard = 0;
    while (guard++ < 4) {
      const t = G.totals(p);
      const free = G.robberCount(p);
      if (free <= G.robberLimit(g)) break;
      const give = ['wolle', 'gold'].filter(r => t[r] >= G.tradeRate(g, i, r)).sort((a, b) => t[b] - t[a])[0];
      const get = G.RES.filter(r => r !== 'wolle' && r !== 'gold' && G.capacity(p, r) > 0).sort((a, b) => t[a] - t[b])[0];
      if (!give || !get || !G.bankTrade(g, give, get)) break;
      log?.push({ t: 'trade', give, get });
    }
  }
  // Gemeinsam: dem Partner etwas schicken, wovon er wenig hat
  if (G.rules(g).coop && G.canGift(g)) {
    const t = G.totals(p), pt = G.totals(g.players[1 - i]);
    const r = G.RES.filter(x => t[x] >= 3 && G.canGift(g, x)).sort((a, b) => pt[a] - pt[b])[0];
    if (r) { G.giftRes(g, r); log?.push({ t: 'gift', res: r }); }
  }
  // Karte tauschen
  if (p.hand.length && g.market.length && G.canSwap(g, i)) {
    if (smart) {
      const worst = best(p.hand.map((_, k) => k), k => -cardValue(g, i, p.hand[k], level), rand);
      const top = best(g.market.map((_, k) => k), k => cardValue(g, i, g.market[k], level), rand);
      if (cardValue(g, i, g.market[top], level) - cardValue(g, i, p.hand[worst], level) >= 2 && G.swapCard(g, worst, top)) { onSwap?.(); log?.push({ t: 'swap' }); }
    } else if (rand() < 0.3 && G.swapCard(g, 0, Math.floor(rand() * g.market.length))) { onSwap?.(); log?.push({ t: 'swap' }); }
  }
  // Nachziehen aus der Auslage
  let guard = 0;
  while (G.needsDraw(g) && guard++ < 10) {
    // Klug: Liegt im Stapel eine viel bessere Karte als in der Auslage und ist genug übrig, durchsucht er den Stapel
    if (smart && G.canSearch(g, i)) {
      const kinds = G.deckKinds(g), cost = G.searchCost(g, i), t = G.totals(p), need = goalOf(g, i).cost;
      const top = best(kinds, id => cardValue(g, i, id, level), rand);
      const shown = Math.max(...g.market.map(id => cardValue(g, i, id, level)));
      const spare = G.RES.reduce((s, r) => s + Math.max(0, t[r] - (need[r] || 0)), 0);
      if (top && cardValue(g, i, top, level) >= shown + 2.5 && spare >= cost + 1 && G.startSearch(g)) {
        resolvePicks(g, i, rand, level);
        if (p.hand.includes(top)) log?.push({ t: 'search' });
        continue;
      }
    }
    if (smart) {
      const op = 1 - i;
      // Herzog Raban nimmt dem Gegner gute Karten weg (vor allem Angriffskarten)
      const deny = level === 'hard' && !G.rules(g).coop ? 1.5 : 0;
      G.drawFrom(g, best(g.market.map((_, k) => k), k => cardValue(g, i, g.market[k], level) + deny * cardValue(g, op, g.market[k], level), rand));
    } else {
      // lieber Karten, die er bezahlen kann
      const ok = g.market.map((id, k) => [id, k]).filter(([id]) => G.canAfford(p, G.cardCost(p, id)));
      G.drawFrom(g, ok.length && rand() < 0.7 ? pick(ok, rand)[1] : Math.floor(rand() * g.market.length));
    }
  }
  check?.(g);
  if (g.winner === null) G.endTurn(g);
  return day;
}

// ---------- Handel: Der Mensch bietet dem Computer etwas an ----------
// offer.give: was der Mensch gibt (der Computer bekommt es), offer.get: was der Computer dafür gibt.
// Rückgabe: { yes, say } (say: was der Computer dazu sagt).
export function botAnswer(g, offer, level = G.botLevel(g) || 'medium') {
  const i = 1 - offer.from, p = g.players[i], t = G.totals(p), need = goalOf(g, i).cost;
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  // Wert eines Rohstoffs: was er für sein Sparziel noch braucht, ist mehr wert
  const w = (r, have) => 1 + Math.max(0, (need[r] || 0) - have) * 0.8 - (have > (need[r] || 0) + 1 ? 0.25 : 0);
  const gets = Object.entries(offer.give).reduce((s, [r, n]) => s + n * w(r, t[r]), 0);
  const gives = Object.entries(offer.get).reduce((s, [r, n]) => s + n * w(r, t[r] - n), 0);
  if (level === 'easy') {
    return sum(offer.give) >= sum(offer.get) ? { yes: true, say: 'Gern, das passt mir gut!' } : { yes: false, say: 'Da gebe ich mehr her, als ich bekomme. Lieber nicht.' };
  }
  // Herzog Raban hilft niemandem, der kurz vor dem Sieg steht
  const close = G.scoreOf(g, offer.from) >= G.goalOf(g) - 2 && G.goalOf(g) > 0;
  if (level === 'hard' && close && !G.rules(g).coop) return { yes: false, say: 'Du bist mir schon zu nah am Sieg. Kein Handel!' };
  const margin = level === 'hard' ? 0.5 : 0.15;
  if (gets - gives >= margin) return { yes: true, say: 'Abgemacht, so machen wir es.' };
  return { yes: false, say: Object.keys(offer.get).some(r => (need[r] || 0) >= t[r]) ? 'Das brauche ich selbst. Nein danke.' : 'Dafür ist mir das zu wenig.' };
}

// Eine zufällige Spielszene: zwei Bots spielen ein paar Tage. Für das Startbild.
// (Eine Partie dauert im Mittel etwa 60 Tage; nach 34–52 Tagen ist das Fürstentum schön voll.)
export function randomScenario(days = 34 + Math.floor(Math.random() * 19)) {
  const g = G.createGame({ mode: Math.random() < 0.5 ? 'classic' : 'exp', cmap: 1 + Math.floor(Math.random() * 3) });
  while (g.winner === null && g.day < days) playTurn(g);
  return g;
}
