// Simulation: Computer-Spieler (src/logic/bot.js) spielen viele Partien gegeneinander.
// Prüft, dass die Regeln nichts kaputtmachen (Rohstoffe 0–3, keine Karte geht verloren, kein Vorrat
// unter 0, nichts außerhalb des Tals), und misst, wie lange eine Partie dauert.
// Geprüft werden beide Spielarten und die Bausteine der Spielart „Experimentell“ (siehe EXPERIMENTELL.md).
// Aufruf: npm run sim   (oder: node tools/sim.mjs 500 für 500 Partien je Spielart,
//         node tools/sim.mjs 200 7 für andere Partien mit Startwert 7)
// Beendet sich mit Fehlercode 1, wenn ein Fehler auftritt oder zu viele Partien hängen bleiben.
// Fester Zufall: Jeder Lauf spielt genau dieselben Partien. So kann die Prüfung nicht zufällig scheitern
// (z. B. „Schwer gewinnt 52 %“ bei 100 Partien, obwohl es mit 1000 Partien etwa 65 % sind).
// Ändert sich eine Regel oder der Computer-Spieler, ändern sich auch die Partien.
const SEED = +(process.argv[3] || 1);
let seedState = SEED >>> 0;
Math.random = () => {
  seedState = (seedState + 0x6d2b79f5) >>> 0;
  let t = seedState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const G = await import('../src/logic/game.js');
const { playTurn } = await import('../src/logic/bot.js');
const GAMES = +(process.argv[2] || 200);

function check(g) {
  for (const p of g.players) {
    for (const [k, c] of Object.entries(p.grid)) {
      if (c.type === 'land' && !(c.stock >= 0 && c.stock <= 3)) throw new Error('stock ' + c.stock);
      const [x, y] = k.split(',').map(Number);
      if (!G.inArea(g, p, x, y)) throw new Error('Feld außerhalb des Tals: ' + k);
    }
    for (const [k, n] of Object.entries(p.stacks)) if (n < 0) throw new Error(`Vorrat ${k} ist ${n}`);
  }
  const cards = g.players.reduce((s, p) => s + p.hand.length + Object.values(p.grid).filter(c => c.type === 'building').length, 0)
    + g.deck.length + g.market.length;
  if (cards !== g.cardTotal) throw new Error(`Karten verloren: ${cards} statt ${g.cardTotal}`);
  if (g.opts.coop && !(g.unrest >= 0)) throw new Error('Unruhe ' + g.unrest);
  if (G.isSolo(g)) {
    // Allein: Der Platzhalter bleibt leer und kommt nie an die Reihe
    const ph = g.players[1];
    if (Object.keys(ph.grid).length || ph.hand.length || ph.picks.length) throw new Error('Platzhalter ist nicht leer');
    if (g.current !== 0) throw new Error('Allein ist Spieler 2 am Zug');
    if (g.chronicle.length > G.CHRONICLE_MAX) throw new Error('Chronik zu lang');
  }
}

// Spielarten und Mischungen von Bausteinen. levels: Stufe der beiden Computer-Spieler.
// maxDays: so lange darf eine Partie dauern; endless: Partie endet nie, es wird nur auf Fehler geprüft.
const RUNS = [
  { name: 'Klassisch', mode: 'classic', games: GAMES },
  { name: 'Experimentell (ohne Bausteine)', mode: 'exp', games: GAMES },
  { name: 'Experimentell: Ein Abend (Jahreszeiten, Burgen)', mode: 'exp', rules: { seasons: true, castles: true }, games: GAMES / 2 },
  { name: 'Experimentell: Drache gemütlich', mode: 'exp', rules: { dragon: 'cozy', castles: true }, games: GAMES / 4 },
  { name: 'Experimentell: Drache gefährlich', mode: 'exp', rules: { dragon: 'danger', seasons: true }, games: GAMES / 4 },
  { name: 'Experimentell: Großes Tal (Ruhm 30)', mode: 'exp', rules: { end: 'fame', seasons: true, castles: true }, games: GAMES / 4, maxDays: 600 },
  { name: 'Experimentell: Tal mit Siegpunkten', mode: 'exp', rules: { tal: true }, games: GAMES / 4 },
  { name: 'Experimentell: Gemeinsam', mode: 'exp', rules: { coop: true, seasons: true }, games: GAMES / 4, levels: ['medium', 'medium'], coop: true },
  { name: 'Klassisch: Mensch gegen Computer (mittel)', mode: 'classic', rules: { opp: 'medium' }, games: GAMES / 2, levels: ['easy', 'medium'] },
  { name: 'Allein im Tal (300 Tage, Drache gemütlich)', mode: 'exp', rules: { opp: 'solo', seasons: true, castles: true, dragon: 'cozy' }, games: Math.max(4, GAMES / 20), endless: 300, levels: ['medium'], solo: true },
  { name: 'Allein im Tal (300 Tage, Drache gefährlich)', mode: 'exp', rules: { opp: 'solo', dragon: 'danger' }, games: Math.max(4, GAMES / 20), endless: 300, levels: ['medium'], solo: true },
  { name: 'Experimentell: Ewiges Tal (300 Tage)', mode: 'exp', rules: { end: 'endless', seasons: true, castles: true, dragon: 'cozy' }, games: Math.max(4, GAMES / 20), endless: 300, levels: ['medium', 'medium'] },
];
// Stufen gegeneinander: die höhere soll meistens gewinnen
const DUELS = [
  // Klassisch liegt alles in einer Reihe, da hat der Klügere weniger Spielraum (gemessen: etwa 66 %)
  { name: 'Klassisch: Mittel gegen Leicht', levels: ['medium', 'easy'], min: 0.57, mode: 'classic', games: GAMES },
  { name: 'Mittel gegen Leicht', levels: ['medium', 'easy'], min: 0.6 },
  // gemessen mit 1000 Partien: etwa 65 %; 200 Partien, damit der Abstand zur Grenze sicher reicht
  { name: 'Schwer gegen Mittel', levels: ['hard', 'medium'], min: 0.55, games: GAMES },
];

let failed = false;
function runOne(run) {
  const stats = { days: [], played: {}, swaps: 0, errors: 0, stuck: 0, wins: [0, 0], team: [0, 0] };
  const levels = run.levels || ['easy', 'easy'];
  const hooks = { check, onAction: id => { stats.played[id] = (stats.played[id] || 0) + 1; }, onSwap: () => stats.swaps++ };
  const games = Math.max(2, Math.round(run.games));
  for (let n = 0; n < games; n++) {
    // Bei den Duellen wechselt, wer anfängt
    const flip = run.flip && n % 2 === 1;
    const g = G.createGame({ mode: run.mode, rules: run.rules });
    const lv = flip ? [levels[1], levels[0]] : levels;
    const maxDays = run.endless || run.maxDays || 400;
    try {
      while (g.winner === null && g.day < maxDays) playTurn(g, { ...hooks, level: lv[g.current] });
      if (run.endless) { stats.days.push(g.day); stats.fame = (stats.fame || []).concat(G.fame(g, 0)); continue; }
      if (g.winner === null) {
        stats.stuck++;
        if (stats.stuck <= 3) {
          const desc = i => { const p = g.players[i]; const c = Object.values(p.grid); return `Plätze: Siedl ${G.validTargets(g, i, { kind: 'settlement' }).length} Str ${G.validTargets(g, i, { kind: 'road' }).length} Rohst ${JSON.stringify(G.totals(p))} | VP ${G.vp(g, i)} S${c.filter(x => x.type === 'settlement').length} C${c.filter(x => x.type === 'city').length} B[${c.filter(x => x.type === 'building').map(x => x.id).join(',')}] hand[${p.hand.join(',')}] str${G.strength(p)} tr${G.tradePoints(p)}`; };
          console.log('HÄNGT', JSON.stringify(g.players.map(p => p.stacks)), 'stapel', g.deck.length, 'auslage', g.market.length, '\n  ', desc(0), '\n  ', desc(1));
        }
      } else {
        stats.days.push(g.day);
        if (g.winner >= 0) stats.wins[flip ? 1 - g.winner : g.winner]++;
        else stats.team[g.winner === G.TEAM_WIN ? 0 : 1]++;
      }
    } catch (e) { stats.errors++; if (stats.errors < 4) console.log('FEHLER', e.stack); }
  }
  const d = stats.days.sort((a, b) => a - b);
  const avg = d.reduce((a, b) => a + b, 0) / Math.max(1, d.length);
  console.log(`\n== ${run.name} ==`);
  console.log(`Partien: ${games}, ${run.endless ? 'durchgespielt' : 'beendet'}: ${d.length}, hängengeblieben: ${stats.stuck}, Fehler: ${stats.errors}`);
  if (!run.endless) console.log(`Tage bis zum Ende: Schnitt ${avg.toFixed(1)}, Median ${d[d.length >> 1]}, 10% ${d[Math.floor(d.length * 0.1)]}, 90% ${d[Math.floor(d.length * 0.9)]}`);
  if (run.solo) {
    // Allein muss man vorankommen: nach 300 Tagen ordentlich Ruhm
    const f = stats.fame || [0], avgF = f.reduce((a, b) => a + b, 0) / f.length;
    console.log(`Ruhm nach ${run.endless} Tagen: Schnitt ${avgF.toFixed(1)}, kleinster ${Math.min(...f)}`);
    if (Math.min(...f) < 10) failed = true;
  }
  if (run.coop) console.log(`Gemeinsam gewonnen: ${stats.team[0]}, verloren (Unruhe): ${stats.team[1]}`);
  if (!run.duel) console.log('Aktionskarten gespielt:', JSON.stringify(stats.played), 'Tausch:', stats.swaps);
  // Mehr als 5 % hängende Partien heißt: Die Regeln lassen Spiele festlaufen.
  if (stats.errors > 0 || stats.stuck > games * 0.05) failed = true;
  return stats;
}

for (const run of RUNS) runOne(run);
for (const duel of DUELS) {
  const s = runOne({ name: `Stufen: ${duel.name}`, mode: duel.mode || 'exp', rules: duel.mode === 'classic' ? {} : { seasons: true, castles: true }, games: duel.games || GAMES / 2, levels: duel.levels, flip: true, duel: true });
  const share = s.wins[0] / Math.max(1, s.wins[0] + s.wins[1]);
  console.log(`${duel.levels[0]} gewinnt ${(share * 100).toFixed(0)} % (Ziel: mindestens ${Math.round(duel.min * 100)} %)`);
  if (share < duel.min) failed = true;
}
if (failed) {
  console.log('NICHT BESTANDEN');
  process.exit(1);
}
console.log('BESTANDEN');
