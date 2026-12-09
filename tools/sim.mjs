// Simulation: zwei einfache Computer-Spieler (src/logic/bot.js) spielen viele Partien gegeneinander.
// Prüft, dass die Regeln nichts kaputtmachen (Rohstoffe 0–3, keine Karte geht verloren),
// und misst, wie lange eine Partie dauert.
// Aufruf: npm run sim   (oder: node tools/sim.mjs 500 für 500 Partien)
// Beendet sich mit Fehlercode 1, wenn ein Fehler auftritt oder zu viele Partien hängen bleiben.
const G = await import('../src/logic/game.js');
const { playTurn } = await import('../src/logic/bot.js');
const { DECK } = await import('../src/data/cards.js');
const GAMES = +(process.argv[2] || 200);

function check(g) {
  for (const p of g.players) for (const c of Object.values(p.grid)) {
    if (c.type === 'land' && !(c.stock >= 0 && c.stock <= 3)) throw new Error('stock ' + c.stock);
  }
  const cards = g.players.reduce((s, p) => s + p.hand.length + Object.values(p.grid).filter(c => c.type === 'building').length, 0)
    + g.deck.length + g.market.length;
  if (cards !== DECK.length) throw new Error(`Karten verloren: ${cards} statt ${DECK.length}`);
}

// Beide Spielarten prüfen: klassisch (eine Reihe) und experimentell (freie Fläche)
let failed = false;
for (const mode of G.MODES) {
  const stats = { days: [], played: {}, swaps: 0, errors: 0, stuck: 0 };
  const hooks = { check, onAction: id => { stats.played[id] = (stats.played[id] || 0) + 1; }, onSwap: () => stats.swaps++ };
  for (let n = 0; n < GAMES; n++) {
    const g = G.createGame({ mode });
    try {
      while (g.winner === null && g.day < 400) playTurn(g, hooks);
      if (g.winner === null) {
        stats.stuck++;
        if (stats.stuck <= 3) {
          const desc = i => { const p = g.players[i]; const c = Object.values(p.grid); return `Plätze: Siedl ${G.validTargets(g, i, { kind: 'settlement' }).length} Str ${G.validTargets(g, i, { kind: 'road' }).length} Rohst ${JSON.stringify(G.totals(p))} | VP ${G.vp(g, i)} S${c.filter(x => x.type === 'settlement').length} C${c.filter(x => x.type === 'city').length} B[${c.filter(x => x.type === 'building').map(x => x.id).join(',')}] hand[${p.hand.join(',')}] str${G.strength(p)} tr${G.tradePoints(p)}`; };
          console.log('HÄNGT', JSON.stringify(g.players.map(p => p.stacks)), 'stapel', g.deck.length, 'auslage', g.market.length, '\n  ', desc(0), '\n  ', desc(1));
        }
      } else stats.days.push(g.day);
    } catch (e) { stats.errors++; if (stats.errors < 4) console.log('FEHLER', e.stack); }
  }
  const d = stats.days.sort((a, b) => a - b);
  const avg = d.reduce((a, b) => a + b, 0) / Math.max(1, d.length);
  console.log(`\n== ${G.MODE_NAME[mode]} ==`);
  console.log(`Partien: ${GAMES}, beendet: ${d.length}, hängengeblieben: ${stats.stuck}, Fehler: ${stats.errors}`);
  console.log(`Tage bis zum Sieg: Schnitt ${avg.toFixed(1)}, Median ${d[d.length >> 1]}, 10% ${d[Math.floor(d.length * 0.1)]}, 90% ${d[Math.floor(d.length * 0.9)]}`);
  console.log('Aktionskarten gespielt:', JSON.stringify(stats.played), 'Tausch:', stats.swaps);
  // Mehr als 5 % hängende Partien heißt: Die Regeln lassen Spiele festlaufen.
  if (stats.errors > 0 || stats.stuck > GAMES * 0.05) failed = true;
}
if (failed) {
  console.log('NICHT BESTANDEN');
  process.exit(1);
}
console.log('BESTANDEN');
