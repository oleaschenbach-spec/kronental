// Ein einfacher Computer-Spieler. Er baut, was er bezahlen kann, und wählt Plätze zufällig.
// Wird für die Simulation (tools/sim.mjs) und für die zufällige Spielszene im Startbild benutzt.
// Kein DOM, nur Spiellogik.
import * as G from './game.js';
import { CARDS } from '../data/cards.js';

const pick = (a, rand) => a[Math.floor(rand() * a.length)];

function placeLands(g, i, rand) {
  while (g.pendingLand.length) {
    let t = [];
    for (const a of [0, 1]) {
      const m = a ? { kind: 'land', anywhere: a } : { kind: 'land' };
      t = G.validTargets(g, i, m);
      if (t.length) { G.build(g, i, m, ...pick(t, rand)); break; }
    }
    if (!t.length) G.discardPendingLand(g);
  }
}

function resolvePicks(g, i, rand) {
  let guard = 0;
  while (g.players[i].picks.length && guard++ < 20) {
    const o = G.pickOptions(g, i);
    if (!o.options.length) { G.skipPick(g, i); continue; }
    if (o.kind === 'swap') {
      const t = G.totals(g.players[i]);
      const give = G.RES.filter(r => t[r] > 1).sort((a, b) => t[b] - t[a])[0];
      const get = G.RES.filter(r => r !== give && G.capacity(g.players[i], r) > 0).sort((a, b) => t[a] - t[b])[0];
      if (!give || !get) { G.skipPick(g, i); continue; }
      G.resolvePick(g, i, { give, get });
    } else if (o.kind === 'lose') {
      // Abgeben: von dem Rohstoff, von dem er am meisten hat
      const t = G.totals(g.players[i]);
      G.resolvePick(g, i, o.options.slice().sort((a, b) => t[b] - t[a])[0]);
    } else G.resolvePick(g, i, pick(o.options, rand));
  }
}

// Spielt einen ganzen Zug des Spielers am Zug: neuer Tag, bauen, nachziehen, Zug beenden.
// hooks.onAction(id) / hooks.onSwap(): für die Statistik der Simulation; hooks.check(g): Prüfung nach jedem Schritt.
export function playTurn(g, { rand = Math.random, onAction, onSwap, check } = {}) {
  const i = g.current, p = g.players[i];
  G.startTurn(g);
  check?.(g);
  if (g.winner !== null) return;
  resolvePicks(g, i, rand);
  let acted = true, steps = 0;
  while (acted && steps++ < 30 && g.winner === null) {
    acted = false;
    for (const kind of ['city', 'settlement']) {
      if (p.stacks[kind] && G.canAfford(p, G.COST[kind])) {
        const t = G.validTargets(g, i, { kind });
        if (t.length) { G.build(g, i, { kind }, ...pick(t, rand)); acted = true; }
        if (kind === 'settlement' && acted) {
          while (g.scoutPick) G.scoutTake(g, pick(g.landStack, rand).res);
          placeLands(g, i, rand);
        }
      }
    }
    for (let idx = 0; idx < p.hand.length && !acted; idx++) {
      const c = CARDS[p.hand[idx]];
      if (c.color === 'yellow') {
        if (!G.canPlayAction(g, i, idx)) continue;
        const id = p.hand[idx];
        const arg = id === 'alchimist' ? G.actionTargets(g, i)[0] : undefined;
        if (G.playAction(g, i, idx, arg).ok) { onAction?.(id); resolvePicks(g, i, rand); acted = true; }
        continue;
      }
      if (!G.canAfford(p, G.cardCost(p, p.hand[idx]))) continue;
      const t = G.validTargets(g, i, { kind: 'card', idx });
      if (t.length) { G.build(g, i, { kind: 'card', idx }, ...pick(t, rand)); acted = true; }
    }
    if (!acted && p.stacks.road && G.canAfford(p, G.COST.road) && !G.validTargets(g, i, { kind: 'settlement' }).length) {
      const t = G.validTargets(g, i, { kind: 'road' });
      if (t.length) { G.build(g, i, { kind: 'road' }, ...pick(t, rand)); acted = true; }
    }
    if (!acted) {
      const t = G.totals(p);
      const give = G.RES.find(r => t[r] >= 3);
      const want = ['erz', 'getreide', 'holz', 'lehm', 'wolle', 'gold'].find(r => r !== give && t[r] < 2 && G.capacity(p, r) > 0);
      if (give && want && G.bankTrade(g, give, want)) acted = true;
    }
    check?.(g);
  }
  if (p.hand.length && g.market.length && rand() < 0.3) {
    if (G.swapCard(g, 0, Math.floor(rand() * g.market.length))) onSwap?.();
  }
  // Nachziehen aus der Auslage: lieber Karten, die er bezahlen kann
  let guard = 0;
  while (G.needsDraw(g) && guard++ < 10) {
    const ok = g.market.map((id, k) => [id, k]).filter(([id]) => G.canAfford(p, G.cardCost(p, id)));
    G.drawFrom(g, ok.length && rand() < 0.7 ? pick(ok, rand)[1] : Math.floor(rand() * g.market.length));
  }
  check?.(g);
  if (g.winner === null) G.endTurn(g);
}

// Eine zufällige Spielszene: zwei Bots spielen ein paar Tage. Für das Startbild.
// (Eine Partie dauert im Mittel etwa 60 Tage; nach 34–52 Tagen ist das Fürstentum schön voll.)
export function randomScenario(days = 34 + Math.floor(Math.random() * 19)) {
  const g = G.createGame({ mode: Math.random() < 0.5 ? 'classic' : 'exp' });
  while (g.winner === null && g.day < days) playTurn(g);
  return g;
}
