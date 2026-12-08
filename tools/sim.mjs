// Simulation: zwei einfache Computer-Spieler spielen viele Partien gegeneinander.
// Prüft, dass die Regeln nichts kaputtmachen (Rohstoffe 0–3, keine Karte geht verloren),
// und misst, wie lange eine Partie dauert.
// Aufruf: npm run sim   (oder: node tools/sim.mjs 500 für 500 Partien)
// Beendet sich mit Fehlercode 1, wenn ein Fehler auftritt oder zu viele Partien hängen bleiben.
const G = await import('../src/logic/game.js');
const { CARDS, DECK } = await import('../src/data/cards.js');
const GAMES = +(process.argv[2] || 200);
const has = n => typeof G[n] === 'function';

const rnd = a => a[Math.floor(Math.random() * a.length)];
function check(g) {
  for (const p of g.players) for (const c of Object.values(p.grid)) {
    if (c.type === 'land' && !(c.stock >= 0 && c.stock <= 3)) throw new Error('stock ' + c.stock);
  }
  const cards = g.players.reduce((s, p) => s + p.hand.length + Object.values(p.grid).filter(c => c.type === 'building').length, 0)
    + g.cardStacks.reduce((s, x) => s + x.length, 0) + (g.discard ? g.discard.length : 0);
  if (cards !== DECK.length) throw new Error(`Karten verloren: ${cards} statt ${DECK.length}`);
}

function placeLands(g, i) {
  while (g.pendingLand.length) {
    let t = [];
    for (const a of [0, 1]) { t = G.validTargets(g, i, a ? { kind: 'land', anywhere: a } : { kind: 'land' }); if (t.length) { G.build(g, i, a ? { kind: 'land', anywhere: a } : { kind: 'land' }, ...rnd(t)); break; } }
    if (!t.length) G.discardPendingLand(g);
  }
}

function resolvePicks(g, i) {
  if (!has('pickOptions')) return;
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
    } else G.resolvePick(g, i, rnd(o.options));
  }
}

const stats = { days: [], played: {}, swaps: 0, errors: 0, stuck: 0 };
for (let n = 0; n < GAMES; n++) {
  const g = G.createGame();
  try {
    while (g.winner === null && g.day < 400) {
      const i = g.current, p = g.players[i];
      G.startTurn(g);
      check(g);
      if (g.winner !== null) break;
      resolvePicks(g, i);
      let acted = true, steps = 0;
      while (acted && steps++ < 30 && g.winner === null) {
        acted = false;
        for (const kind of ['city', 'settlement']) {
          if (p.stacks[kind] && G.canAfford(p, G.COST[kind])) {
            const t = G.validTargets(g, i, { kind });
            if (t.length) { G.build(g, i, { kind }, ...rnd(t)); acted = true; }
            if (kind === 'settlement' && acted) {
              if (g.scoutPick) while (g.scoutPick) G.scoutTake(g, rnd(g.landStack).res);
              placeLands(g, i);
            }
          }
        }
        for (let idx = 0; idx < p.hand.length && !acted; idx++) {
          const c = CARDS[p.hand[idx]];
          if (c.color === 'yellow') {
            if (!G.canPlayAction(g, i, idx)) continue;
            const id = p.hand[idx];
            const arg = id === 'sterndeuterin' ? G.actionTargets(g, i, idx)[0] : undefined;
            if (G.playAction(g, i, idx, arg).ok) { stats.played[id] = (stats.played[id] || 0) + 1; resolvePicks(g, i); acted = true; }
            continue;
          }
          if (!G.canAfford(p, c.cost)) continue;
          const t = G.validTargets(g, i, { kind: 'card', idx });
          if (t.length) { G.build(g, i, { kind: 'card', idx }, ...rnd(t)); acted = true; }
        }
        if (!acted && p.stacks.road && G.canAfford(p, G.COST.road) && !G.validTargets(g, i, { kind: 'settlement' }).length) {
          const t = G.validTargets(g, i, { kind: 'road' });
          if (t.length) { G.build(g, i, { kind: 'road' }, ...rnd(t)); acted = true; }
        }
        if (!acted) {
          const t = G.totals(p);
          const give = G.RES.find(r => t[r] >= 3);
          const want = ['erz', 'getreide', 'holz', 'lehm', 'wolle', 'gold'].find(r => r !== give && t[r] < 2 && G.capacity(p, r) > 0);
          if (give && want && G.bankTrade(g, give, want)) acted = true;
        }
        check(g);
      }
      if (has('swapCard') && p.hand.length && Math.random() < 0.3) {
        const si = g.cardStacks.findIndex(s => s.length);
        if (si >= 0 && G.swapCard(g, 0, si)) stats.swaps++;
      }
      let guard = 0;
      while (G.needsDraw(g) && guard++ < 10) { const si = g.cardStacks.findIndex(s => s.length); G.drawFrom(g, si); }
      check(g);
      G.endTurn(g);
    }
    if (g.winner === null) {
      stats.stuck++;
      if (stats.stuck <= 3) {
        const desc = i => { const p = g.players[i]; const c = Object.values(p.grid); return `Plätze: Siedl ${G.validTargets(g, i, { kind: 'settlement' }).length} Str ${G.validTargets(g, i, { kind: 'road' }).length} Rohst ${JSON.stringify(G.totals(p))} | VP ${G.vp(g, i)} S${c.filter(x => x.type === 'settlement').length} C${c.filter(x => x.type === 'city').length} B[${c.filter(x => x.type === 'building').map(x => x.id).join(',')}] hand[${p.hand.join(',')}] str${G.strength(p)} tr${G.tradePoints(p)}`; };
        console.log('HÄNGT', JSON.stringify(g.players.map(p => p.stacks)), 'stapel', g.cardStacks.map(s => s.length).join('/'), '\n  ', desc(0), '\n  ', desc(1));
      }
    } else stats.days.push(g.day);
  } catch (e) { stats.errors++; if (stats.errors < 4) console.log('FEHLER', e.stack); }
}
const d = stats.days.sort((a, b) => a - b);
const avg = d.reduce((a, b) => a + b, 0) / Math.max(1, d.length);
console.log(`Partien: ${GAMES}, beendet: ${d.length}, hängengeblieben: ${stats.stuck}, Fehler: ${stats.errors}`);
console.log(`Tage bis zum Sieg: Schnitt ${avg.toFixed(1)}, Median ${d[d.length >> 1]}, 10% ${d[Math.floor(d.length * 0.1)]}, 90% ${d[Math.floor(d.length * 0.9)]}`);
console.log('Aktionskarten gespielt:', JSON.stringify(stats.played), 'Tausch:', stats.swaps);

// Mehr als 5 % hängende Partien heißt: Die Regeln lassen Spiele festlaufen.
if (stats.errors > 0 || stats.stuck > GAMES * 0.05) {
  console.log('NICHT BESTANDEN');
  process.exit(1);
}
console.log('BESTANDEN');
