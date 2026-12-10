// Kartentest für das klassische Spiel: prüft jede Karte, jedes Ereignis und die Bauregeln einzeln
// mit einem festen, bekannten Spielaufbau (keine Zufälle). Aufruf: npm run cards
// Die Kartenfunktionen folgen der Kartenliste des Grundspiels (KONZEPT.md, Abschnitt 12k).
// Beendet sich mit Fehlercode 1, wenn eine Prüfung fehlschlägt.
const G = await import('../src/logic/game.js');
const { CARDS, DECK } = await import('../src/data/cards.js');
const K = G.key;

// ---------- kleines Prüf-Werkzeug ----------
let ok = 0, bad = 0, group = '';
const fails = [];
function section(name) { group = name; }
function check(name, cond, info = '') {
  if (cond) ok++;
  else { bad++; fails.push(`[${group}] ${name}${info ? ` (${info})` : ''}`); }
}
const eq = (name, a, b) => check(name, JSON.stringify(a) === JSON.stringify(b), `ist ${JSON.stringify(a)}, erwartet ${JSON.stringify(b)}`);

// ---------- Würfel steuern ----------
// d6 im Spiel = 1 + floor(Math.random() * 6). Wir legen die nächsten Würfe fest.
const realRandom = Math.random;
let queue = [];
Math.random = () => (queue.length ? (queue.shift() - 1) / 6 + 0.01 : realRandom());
const dice = (...faces) => { queue = faces; };

// ---------- fester Spielaufbau ----------
// Reihe 6: Siedlung (4,6) – Straße (5,6) – Siedlung (6,6)
// Landschaften: (3,5) Wald 1, (5,5) Hügel 2, (7,5) Weide 3, (3,7) Acker 4, (5,7) Gebirge 5, (7,7) Gold 6
const LAYOUT = [[3, 5, 'holz', 1], [5, 5, 'lehm', 2], [7, 5, 'wolle', 3], [3, 7, 'getreide', 4], [5, 7, 'erz', 5], [7, 7, 'gold', 6]];
function fresh(stock = 0) {
  const g = G.createGame({ mode: 'classic' });
  for (const p of g.players) {
    LAYOUT.forEach(([x, y, res, num]) => { p.grid[K(x, y)] = { type: 'land', res, num, stock }; });
    // Handkarten zurück in den Stapel: jeder Test legt sich seine Karten selbst zurecht
    g.deck.push(...p.hand); p.hand = [];
  }
  g.day = 10; g.phase = 'action';
  return g;
}
const P = (g, i = 0) => g.players[i];
const at = (g, x, y, i = 0) => P(g, i).grid[K(x, y)];
const stock = (g, x, y, i = 0) => at(g, x, y, i).stock;
const setStock = (g, i, s) => Object.values(P(g, i).grid).forEach(c => { if (c.type === 'land') c.stock = s; });
// Karte aus dem Stapel auf die Hand nehmen (damit keine Karte doppelt entsteht)
function hand(g, i, id) {
  const k = g.deck.indexOf(id) >= 0 ? g.deck.indexOf(id) : -1;
  if (k >= 0) g.deck.splice(k, 1);
  else { const m = g.market.indexOf(id); if (m < 0) throw new Error('Karte nicht im Stapel: ' + id); g.market.splice(m, 1); g.market.push(g.deck.shift()); }
  P(g, i).hand.push(id);
  return P(g, i).hand.length - 1;
}
// Dafür sorgen, dass diese Karten im Stapel liegen (und nicht zufällig in der Auslage)
function inDeck(g, ...ids) {
  for (const id of ids) {
    if (g.deck.includes(id)) continue;
    const m = g.market.indexOf(id), k = g.deck.findIndex(c => !ids.includes(c));
    if (m < 0) throw new Error('Karte nicht in der Auslage: ' + id);
    [g.market[m], g.deck[k]] = [g.deck[k], g.market[m]];
  }
}
// Ausbau direkt hinlegen (ohne Kosten), Karte kommt aus dem Stapel
function put(g, i, id, x, y) {
  const idx = hand(g, i, id);
  P(g, i).hand.splice(idx, 1);
  P(g, i).grid[K(x, y)] = { type: 'building', id };
}
const cardCount = g => g.players.reduce((s, p) => s + p.hand.length + Object.values(p.grid).filter(c => c.type === 'building').length, 0) + g.deck.length + g.market.length;
const has = (list, x, y) => list.some(([a, b]) => a === x && b === y);
const sorted = list => list.map(([x, y]) => K(x, y)).sort();
// Neuer Tag mit festem Ereigniswurf und fester Ernte-Zahl (0 = keine Ernte)
function day(g, face, roll = 0) {
  dice(face);
  g.nextRoll = roll; g.nextRollBy = g.current;
  g.phase = 'start';
  return G.startTurn(g);
}

// =====================================================================
section('Bauregeln');
{
  const g = fresh(3);
  eq('Straßen nur am Ende der Reihe', sorted(G.validTargets(g, 0, { kind: 'road' })), sorted([[3, 6], [7, 6]]));
  eq('Keine Siedlung ohne freie Straße', G.validTargets(g, 0, { kind: 'settlement' }), []);
  check('Straße bauen', G.build(g, 0, { kind: 'road' }, 7, 6).ok);
  eq('Straße kostet 2 Lehm, 1 Holz', [stock(g, 5, 5), stock(g, 3, 5)], [1, 2]);
  eq('Siedlung nur neben der Straße in der Reihe', G.validTargets(g, 0, { kind: 'settlement' }), [[8, 6]]);
  setStock(g, 0, 3);
  check('Siedlung bauen', G.build(g, 0, { kind: 'settlement' }, 8, 6).ok);
  eq('Siedlung bringt 2 neue Landschaften', g.pendingLand.length, 2);
  eq('Neue Landschaften schräg an der neuen Siedlung', sorted(G.validTargets(g, 0, { kind: 'land' })), sorted([[9, 5], [9, 7]]));
  G.build(g, 0, { kind: 'land' }, 9, 5); G.build(g, 0, { kind: 'land' }, 9, 7);
  check('Neue Landschaften starten leer', stock(g, 9, 5) === 0 && stock(g, 9, 7) === 0);
  eq('Siegpunkte: 3 Siedlungen', G.vp(g, 0), 3);
  eq('Vorrat: 9 Straßen, 4 Siedlungen', [P(g).stacks.road, P(g).stacks.settlement], [9, 4]);
  setStock(g, 0, 3);
  const t0 = G.totals(P(g));
  check('Stadt bauen', G.build(g, 0, { kind: 'city' }, 4, 6).ok);
  const t1 = G.totals(P(g));
  eq('Stadt kostet 3 Erz, 2 Getreide', [t0.erz - t1.erz, t0.getreide - t1.getreide, t0.holz - t1.holz], [3, 2, 0]);
  eq('Siegpunkte: Stadt zählt 2', G.vp(g, 0), 4);
  // Stadt: 2 Ausbaupläte oben, 2 unten, erst der innere, dann der äußere
  hand(g, 0, 'markt');
  const red = G.validTargets(g, 0, { kind: 'card', idx: 0 });
  eq('Rote Karte: nur innere Plätze der Stadt', sorted(red), sorted([[4, 5], [4, 7]]));
  setStock(g, 0, 3);
  G.build(g, 0, { kind: 'card', idx: 0 }, 4, 5);
  hand(g, 0, 'kirche');
  eq('Nach dem inneren Platz ist der äußere frei', sorted(G.validTargets(g, 0, { kind: 'card', idx: 0 })), sorted([[4, 4], [4, 7]]));
  P(g).hand = []; g.deck.push('kirche');
  hand(g, 0, 'saegewerk');
  eq('Grüne Karte: an Siedlungen und Stadt', sorted(G.validTargets(g, 0, { kind: 'card', idx: 0 })), sorted([[4, 4], [4, 7], [6, 5], [6, 7], [8, 5], [8, 7]]));
  P(g).hand = []; g.deck.push('saegewerk');
  hand(g, 0, 'badhaus');
  eq('Rote Karte nicht an einer Siedlung', G.validTargets(g, 0, { kind: 'card', idx: 0 }).some(([x]) => x === 6 || x === 8), false);
  P(g).hand = []; g.deck.push('badhaus');
  // Plätze zählen
  eq('Freie Plätze Stadt (1 belegt)', G.freeSlots(P(g), 4, 6), 3);
  eq('Freie Plätze Siedlung', G.freeSlots(P(g), 6, 6), 2);
  put(g, 0, 'lager', 6, 5); put(g, 0, 'kloster', 6, 7);
  hand(g, 0, 'muehle');
  check('Volle Siedlung nimmt keine Karte mehr', !G.validTargets(g, 0, { kind: 'card', idx: 0 }).some(([x]) => x === 6));
  P(g).hand = []; g.deck.push('muehle');
  // Vorrat
  check('Gelbe Karten haben keinen Bauplatz', (() => { hand(g, 0, 'karawane'); const t = G.validTargets(g, 0, { kind: 'card', idx: 0 }); P(g).hand = []; g.deck.push('karawane'); return t.length === 0; })());
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal, `${cardCount(g)} von ${g.cardTotal}`);
}
{
  // Auf jeder Seite passen 2 neue Siedlungen, jede bekommt ihre 2 Landschaften
  const g = fresh(3);
  let built = 0, lost = 0;
  for (let n = 0; n < 12; n++) {
    setStock(g, 0, 3);
    const s = G.validTargets(g, 0, { kind: 'settlement' });
    if (s.length && P(g).stacks.settlement) { G.build(g, 0, { kind: 'settlement' }, ...s[0]); built++; while (g.pendingLand.length) { const t = G.validTargets(g, 0, { kind: 'land' }); if (t.length) G.build(g, 0, { kind: 'land' }, ...t[0]); else { G.discardPendingLand(g); lost++; } } continue; }
    const r = G.validTargets(g, 0, { kind: 'road' });
    if (r.length && P(g).stacks.road) G.build(g, 0, { kind: 'road' }, ...r[0]);
  }
  eq('4 neue Siedlungen passen in die Reihe', built, 4);
  eq('Keine Landschaft geht verloren', lost, 0);
  eq('Siedlungen von Spalte 0 bis 10', sorted(G.cellsOf(P(g)).filter(o => o.c.type === 'settlement').map(o => [o.x, o.y])), sorted([[0, 6], [2, 6], [4, 6], [6, 6], [8, 6], [10, 6]]));
  eq('Keine Straße ins Nichts (Spalte -1 und 11)', G.validTargets(g, 0, { kind: 'road' }), []);
  check('Alles liegt in der Lichtung (Spalte -1 bis 11)', G.cellsOf(P(g)).every(o => o.x >= G.CLASSIC_X0 && o.x < G.GRID && G.inArea(g, P(g), o.x, o.y)));
  eq('Siegpunkte: 6 Siedlungen', G.vp(g, 0), 6);
}


// =====================================================================
section('Verdoppler (klassisch: links und rechts)');
for (const [id, x, y, num] of [['saegewerk', 3, 5, 1], ['ziegelei', 5, 5, 2], ['weberei', 7, 5, 3], ['muehle', 3, 7, 4], ['giesserei', 5, 7, 5]]) {
  const g = fresh(0);
  put(g, 0, id, x === 7 ? 6 : 4, y);
  day(g, 3, num);
  eq(`${CARDS[id].name}: Landschaft daneben bringt 2`, stock(g, x, y), 2);
  eq(`${CARDS[id].name}: Gegner ohne Verdoppler bringt 1`, stock(g, x, y, 1), 1);
}
{
  const g = fresh(0);
  put(g, 0, 'saegewerk', 4, 7);
  day(g, 3, 1);
  eq('Sägewerk unten verdoppelt den Wald oben nicht', stock(g, 3, 5), 1);
  const g2 = fresh(0);
  at(g2, 4, 6).type = 'city';
  put(g2, 0, 'lager', 4, 5); put(g2, 0, 'saegewerk', 4, 4);
  day(g2, 3, 1);
  eq('Äußerer Stadtplatz verdoppelt nicht', stock(g2, 3, 5), 1);
  const g3 = fresh(2);
  put(g3, 0, 'saegewerk', 4, 5);
  day(g3, 3, 1);
  eq('Mehr als 3 geht nicht', stock(g3, 3, 5), 3);
}

// =====================================================================
section('Befestigtes Lager');
{
  const g = fresh(3);
  put(g, 1, 'lager', 6, 5); // Hügel (5,5) und Weide (7,5) von Spieler 2
  eq('Lager zählt 1 Handelspunkt', G.tradePoints(P(g, 1)), 1);
  check('Lager wirkt links und rechts', G.isProtected(P(g, 1), 5, 5) && G.isProtected(P(g, 1), 7, 5));
  check('Lager wirkt nicht auf die andere Seite', !G.isProtected(P(g, 1), 7, 7));
  eq('Räuber zählt 12 statt 18 Rohstoffe', G.robberCount(P(g, 1)), 12);
  day(g, 1);
  eq('Wie in der Kartenliste: Lager zählt nur nicht mit, über 7 gehen trotzdem alle Wolle und alles Gold', [stock(g, 7, 5, 1), stock(g, 7, 7, 1)], [0, 0]);
  eq('Räuber: anderes bleibt', stock(g, 5, 5, 1), 3);
}
{
  const g = fresh(1);
  at(g, 3, 5).stock = 3; at(g, 3, 7).stock = 3; // 10 Rohstoffe
  put(g, 0, 'lager', 4, 5); // Wald (3,5) und Hügel (5,5) zählen nicht: 6
  at(g, 3, 5, 1).stock = 3; at(g, 3, 7, 1).stock = 3; // Gegner 10, ohne Lager
  day(g, 1);
  eq('Mit Lager nur 6 gezählt: sicher', [stock(g, 7, 5), stock(g, 7, 7)], [1, 1]);
  eq('Ohne Lager 10: Wolle und Gold weg', [stock(g, 7, 5, 1), stock(g, 7, 7, 1)], [0, 0]);
}

// =====================================================================
section('Handel mit der Bank, Flotten, Münzgießerei, Hafen');
{
  const g = fresh(3);
  for (const r of G.RES) eq(`Bank: 3 ${r} für 1`, G.tradeRate(g, 0, r), 3);
  setStock(g, 0, 0); at(g, 3, 5).stock = 3;
  check('Tausch 3 Holz gegen 1 Lehm', G.bankTrade(g, 'holz', 'lehm'));
  eq('Nach dem Tausch', [stock(g, 3, 5), stock(g, 5, 5)], [0, 1]);
  check('Ohne genug Rohstoffe kein Tausch', !G.bankTrade(g, 'holz', 'lehm'));
  setStock(g, 0, 3);
  check('Kein Tausch ohne Platz', !G.bankTrade(g, 'holz', 'lehm'));
}
for (const res of G.RES) {
  const g = fresh(3);
  put(g, 0, `flotte_${res}`, 4, 5);
  eq(`${CARDS[`flotte_${res}`].name}: 2:1`, G.tradeRate(g, 0, res), 2);
  eq(`${CARDS[`flotte_${res}`].name}: andere Sorten 3:1`, G.tradeRate(g, 0, res === 'holz' ? 'lehm' : 'holz'), 3);
  eq(`${CARDS[`flotte_${res}`].name}: 1 Handelspunkt`, G.tradePoints(P(g)), 1);
}
{
  const g = fresh(1);
  at(g, 4, 6).type = 'city';
  put(g, 0, 'muenze', 4, 5);
  eq('Münzgießerei: Gold 1:1', G.tradeRate(g, 0, 'gold'), 1);
  eq('Münzgießerei: andere 3:1', G.tradeRate(g, 0, 'erz'), 3);
  eq('Münzgießerei: 1 Handelspunkt', G.tradePoints(P(g)), 1);
  check('Tausch 1 Gold gegen 1 Erz', G.bankTrade(g, 'gold', 'erz'));
  eq('Nach dem Tausch', [stock(g, 7, 7), stock(g, 5, 7)], [0, 2]);
  day(g, 3, 6);
  eq('Münzgießerei verdoppelt kein Gold mehr', stock(g, 7, 7), 1);
}
{
  const g = fresh(3);
  at(g, 4, 6).type = 'city';
  put(g, 0, 'hafen', 4, 5);
  eq('Hafen allein: 1 Handelspunkt', G.tradePoints(P(g)), 1);
  eq('Hafen: kein 1:1-Tausch mehr', G.tradeRate(g, 0, 'holz'), 3);
  put(g, 0, 'flotte_holz', 6, 5); put(g, 0, 'flotte_erz', 6, 7);
  eq('Hafen + 2 Flotten: 1 + 2×2 = 5 Handelspunkte', G.tradePoints(P(g)), 5);
}

// =====================================================================
section('Handkarten, Auslage, Tauschen, Stapel durchsuchen');
{
  const g = fresh(3);
  eq('Handkartenlimit 3', G.handLimit(P(g)), 3);
  put(g, 0, 'kloster', 4, 5);
  eq('Kloster: Limit 4', G.handLimit(P(g)), 4);
  at(g, 6, 6).type = 'city';
  put(g, 0, 'bibliothek', 6, 5);
  eq('Bibliothek: Limit 5', G.handLimit(P(g)), 5);
  eq('Bibliothek: 1 Siegpunkt', G.vp(g, 0), 4);
  for (let k = 0; k < 5; k++) G.drawFrom(g, 0);
  eq('5 Handkarten', P(g).hand.length, 5);
  check('Kein Nachziehen über das Limit', !G.needsDraw(g));
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
}
{
  const g = fresh(3);
  hand(g, 0, 'karawane');
  const top = g.market[2];
  eq('Tauschen: Karte kommt auf die Hand', G.swapCard(g, 0, 2), top);
  eq('Abgegebene Karte liegt in der Auslage', g.market[2], 'karawane');
  at(g, 4, 6).type = 'city';
  put(g, 0, 'rathaus', 4, 5);
  check('Rathaus gibt keinen zweiten Tausch mehr', !G.canSwap(g, 0));
  G.endTurn(g); G.endTurn(g);
  check('Im nächsten Zug wieder tauschen', G.canSwap(g, 0));
}
{
  const g = fresh(1);
  const before = [...g.market], deck = g.deck.length;
  check('Neue Auslage für 1 Gold', G.refreshMarket(g));
  eq('Gold bezahlt', stock(g, 7, 7), 0);
  check('Neue Karten liegen aus', g.market.length === 5 && g.deck.length === deck && g.deck.slice(-5).join() === before.join());
  check('Nur einmal pro Zug', !G.canRefresh(g, 0));
}
{
  const g = fresh(1);
  inDeck(g, 'denkmal', 'kirche');
  eq('Stapel durchsuchen kostet 2', G.searchCost(g, 0), 2);
  check('Durchsuchen geht beim Nachziehen', G.canSearch(g, 0) && G.startSearch(g));
  const o = G.pickOptions(g, 0);
  check('Auswahl: jede Sorte im Stapel einmal', o.options.length === new Set(g.deck).size && o.options.includes('denkmal'));
  const d0 = g.deck.length, t0 = G.totalStock(P(g));
  G.resolvePick(g, 0, 'denkmal');
  eq('Danach bezahlen: Rohstoffe zur Wahl', G.pickOptions(g, 0).options, ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold']);
  G.resolvePick(g, 0, 'holz'); G.resolvePick(g, 0, 'gold');
  eq('Karte auf der Hand, 2 Rohstoffe bezahlt', [P(g).hand.includes('denkmal'), G.totalStock(P(g)), g.deck.length, P(g).picks.length], [true, t0 - 2, d0 - 1, 0]);
  eq('Holz und Gold bezahlt', [stock(g, 3, 5), stock(g, 7, 7)], [0, 0]);
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
  // Abbrechen nach halber Zahlung: Rohstoff kommt zurück
  G.startSearch(g); G.resolvePick(g, 0, 'kirche'); G.resolvePick(g, 0, 'erz');
  G.skipPick(g, 0);
  eq('Abbrechen: bezahltes Erz kommt zurück, keine Karte', [stock(g, 5, 7), P(g).hand.includes('kirche')], [1, false]);
  at(g, 4, 6).type = 'city'; at(g, 6, 6).type = 'city';
  put(g, 0, 'rathaus', 4, 5);
  eq('Mit Rathaus kostet es 1', G.searchCost(g, 0), 1);
  put(g, 0, 'rathaus', 6, 5);
  eq('Mit 2 Rathäusern ist es frei', G.searchCost(g, 0), 0);
  P(g).hand = []; g.deck.push('denkmal');
  inDeck(g, 'zunft');
  G.startSearch(g); G.resolvePick(g, 0, 'zunft');
  eq('Frei: Karte sofort auf der Hand', [P(g).hand, P(g).picks.length], [['zunft'], 0]);
  const g2 = fresh(0); g2.deck.push(...P(g2).hand); 
  check('Ohne Rohstoffe kein Durchsuchen', !G.canSearch(g2, 0));
}

// =====================================================================
section('Ritter, Schmiede, Rittermacht, Turnier');
for (const id of ['till', 'hilde', 'bertold', 'walburga', 'gunter', 'rosamund', 'eckhard', 'brandolf']) {
  const g = fresh(0);
  put(g, 0, id, 4, 5);
  eq(`${CARDS[id].name}: Stärke`, G.strength(P(g)), CARDS[id].strength);
  put(g, 0, 'schmiede', 4, 7);
  eq(`${CARDS[id].name}: mit Schmiede 1 Stärke mehr`, G.strength(P(g)), CARDS[id].strength + 1);
  eq(`${CARDS[id].name}: Schmiede macht ihn nicht billiger`, G.cardCost(P(g), id), CARDS[id].cost);
}
{
  const g = fresh(0);
  put(g, 0, 'schmiede', 4, 5);
  eq('Schmiede ohne Ritter: Stärke 0', G.strength(P(g)), 0);
  put(g, 0, 'till', 4, 7); put(g, 0, 'walburga', 6, 5);
  eq('Schmiede + Till + Walburga: 1 + 3 + 2 = 6', G.strength(P(g)), 6);
  day(g, 3);
  eq('Rittermacht ab 3', g.knightOwner, 0);
}
{
  const g = fresh(0);
  put(g, 0, 'till', 4, 5); put(g, 0, 'hilde', 4, 7);
  day(g, 3);
  eq('Stärke 2: noch keine Rittermacht', g.knightOwner, null);
  put(g, 0, 'bertold', 6, 5);
  day(g, 3);
  eq('Stärke 4: Rittermacht', g.knightOwner, 0);
  eq('Rittermacht bringt 1 Siegpunkt', G.vp(g, 0), 3);
  put(g, 1, 'walburga', 4, 5); put(g, 1, 'rosamund', 4, 7);
  day(g, 3);
  eq('Gleichstand 4:4: bleibt beim Besitzer', g.knightOwner, 0);
  put(g, 1, 'gunter', 6, 5);
  day(g, 3);
  eq('Gegner stärker: Rittermacht wechselt', g.knightOwner, 1);
  P(g).picks = []; P(g, 1).picks = [];
  day(g, 4); // Turnier: 1+2+1 = 4 gegen 1+5+2 = 8
  check('Ritterturnier: mehr Turnierpunkte wählt 1 Rohstoff', P(g, 1).picks.length === 1 && P(g).picks.length === 0);
}

// =====================================================================
section('Handelsmacht');
{
  const g = fresh(0);
  at(g, 4, 6).type = 'city';
  put(g, 0, 'markt', 4, 5);
  day(g, 3);
  eq('2 Handelspunkte: noch keine Handelsmacht', g.millOwner, null);
  put(g, 0, 'lager', 6, 5);
  day(g, 3);
  eq('3 Handelspunkte: Handelsmacht', g.millOwner, 0);
  P(g).picks = []; P(g, 1).picks = [];
  day(g, 2);
  eq('Handelsvorteil: Besitzer nimmt 1 Rohstoff', P(g).picks[0], { kind: 'steal', n: 1, why: 'Handelsvorteil' });
  at(g, 4, 6, 1).type = 'city';
  put(g, 1, 'handelshaus', 4, 5);
  day(g, 3);
  eq('Gleichstand 3:3: bleibt beim Besitzer', g.millOwner, 0);
  put(g, 1, 'flotte_holz', 6, 5);
  day(g, 3);
  eq('Gegner 4: Handelsmacht wechselt', g.millOwner, 1);
  for (const [id, n] of [['handelshaus', 3], ['zunft', 4], ['markt', 2]]) eq(`${CARDS[id].name}: ${n} Handelspunkte`, CARDS[id].trade, n);
}

// =====================================================================
section('Siegpunkt-Karten');
for (const [id, n] of [['badhaus', 1], ['bibliothek', 1], ['denkmal', 2], ['kirche', 1], ['rathaus', 1], ['wasser', 1]]) {
  const g = fresh(0);
  at(g, 4, 6).type = 'city';
  put(g, 0, id, 4, 5);
  eq(`${CARDS[id].name}: ${n} Siegpunkt${n > 1 ? 'e' : ''}`, G.vp(g, 0), 3 + n);
}
{
  const g = fresh(3);
  g.winVp = 5;
  at(g, 4, 6).type = 'city';
  const idx = hand(g, 0, 'denkmal');
  G.build(g, 0, { kind: 'card', idx }, 4, 5);
  eq('Sieg bei 5 Punkten', [g.winner, g.phase], [0, 'over']);
}

// =====================================================================
section('Würfel-Ereignisse');
{
  const g = fresh(3); g.day = 3;
  day(g, 1);
  eq('Räuber in der Schonzeit: nichts', stock(g, 7, 5), 3);
  const g2 = fresh(1);
  day(g2, 1);
  eq('Räuber: 6 Rohstoffe sind sicher', stock(g2, 7, 5), 1);
  const g3 = fresh(1); at(g3, 3, 5).stock = 3;
  day(g3, 1);
  eq('Räuber: 8 Rohstoffe, Wolle und Gold weg', [stock(g3, 7, 5), stock(g3, 7, 7), stock(g3, 3, 5)], [0, 0, 3]);
  const g4 = fresh(1);
  day(g4, 3);
  check('Erfolgreiches Jahr: beide wählen 1', P(g4).picks[0]?.kind === 'gain' && P(g4, 1).picks[0]?.kind === 'gain');
  G.resolvePick(g4, 0, 'erz');
  eq('Gewählter Rohstoff kommt an', stock(g4, 5, 7), 2);
  const g5 = fresh(0);
  day(g5, 3, 4);
  eq('Ernte: nur der Acker (Zahl 4), bei beiden', [stock(g5, 3, 7), stock(g5, 3, 5), stock(g5, 3, 7, 1)], [1, 0, 1]);
}

// =====================================================================
section('Ereigniskarten');
{
  const g = fresh(1);
  g.eventDeck = ['baumeister'];
  day(g, 5);
  check('Baumeister: beide dürfen aussuchen', P(g).picks[0]?.kind === 'master' && P(g, 1).picks[0]?.kind === 'master');
  hand(g, 0, 'karawane');
  const want = G.pickOptions(g, 0).options.find(id => id !== 'karawane');
  G.resolvePick(g, 0, want);
  eq('Baumeister: Karte aus dem Stapel auf die Hand', P(g).hand, ['karawane', want]);
  eq('Danach eine Handkarte zurückgeben', G.pickOptions(g, 0).options, [0, 1]);
  G.resolvePick(g, 0, 0);
  eq('Zurückgegebene Karte liegt unter dem Stapel', [P(g).hand, g.deck[g.deck.length - 1], P(g).picks.length], [[want], 'karawane', 0]);
  const w2 = G.pickOptions(g, 1).options[0];
  G.resolvePick(g, 1, w2); G.skipPick(g, 1);
  eq('Überspringen nach dem Nehmen: Karte geht zurück', [P(g, 1).hand.includes(w2), g.deck.includes(w2)], [false, true]);
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
}
{
  const g = fresh(1);
  put(g, 0, 'till', 4, 5); put(g, 0, 'flotte_holz', 6, 5); put(g, 0, 'lager', 4, 7);
  at(g, 4, 6, 1).type = 'city';
  put(g, 1, 'hilde', 4, 5); put(g, 1, 'kirche', 4, 7);
  g.eventDeck = ['buergerkrieg'];
  day(g, 5);
  eq('Bürgerkrieg: Spieler 2 bestimmt, was Spieler 1 zurücknimmt', P(g, 1).picks[0]?.kind, 'unbuild');
  eq('Nur Ritter und Flotten', sorted(G.pickOptions(g, 1).options.map(k => k.split(',').map(Number))), sorted([[4, 5], [6, 5]]));
  eq('Kirche schützt Ritter an ihrer Stadt: Spieler 1 bekommt keine Auswahl', P(g).picks.length, 0);
  G.resolvePick(g, 1, '4,5');
  eq('Ritter zurück auf der Hand', [P(g).hand, at(g, 4, 5)], [['till'], undefined]);
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
}
{
  const g = fresh(1);
  put(g, 0, 'lager', 4, 5); put(g, 0, 'lager', 6, 5);
  g.eventDeck = ['ertrag'];
  day(g, 5);
  eq('Ertragreiches Jahr: Wald +1 (1 Lager), Hügel +2 (2 Lager), Weide +1', [stock(g, 3, 5), stock(g, 5, 5), stock(g, 7, 5)], [2, 3, 2]);
  eq('Ohne Lager daneben nichts', [stock(g, 3, 7), stock(g, 5, 7, 1)], [1, 1]);
}
{
  const g = fresh(1);
  put(g, 0, 'kloster', 4, 5); put(g, 0, 'kloster', 4, 7);
  at(g, 6, 6).type = 'city'; put(g, 0, 'bibliothek', 6, 5);
  put(g, 1, 'saegewerk', 4, 5);
  g.eventDeck = ['fortschritt'];
  day(g, 5);
  eq('Fortschritt: je Kloster und Bibliothek 1 Rohstoff', P(g).picks[0]?.n, 3);
  eq('Fortschritt: Verdoppler zählen nicht mehr', P(g, 1).picks.length, 0);
}
{
  const g = fresh(1);
  const old = [...g.market];
  g.eventDeck = ['jahreswechsel'];
  day(g, 5);
  eq('Jahreswechsel: alle 10 Ereigniskarten neu gemischt', g.eventDeck.length, 10);
  eq('Jahreswechsel: Auslage bleibt', g.market, old);
}
{
  const g = fresh(1);
  put(g, 0, 'walburga', 4, 5);
  day(g, 3); P(g).picks = []; P(g, 1).picks = []; // Rittermacht vergeben
  hand(g, 1, 'denkmal'); hand(g, 1, 'markt'); hand(g, 1, 'spion');
  g.eventDeck = ['konflikt'];
  day(g, 5);
  eq('Konflikt: Besitzer der Rittermacht sucht 2 Karten aus', P(g).picks[0], { kind: 'discard', n: 2, why: 'Konflikt' });
  G.resolvePick(g, 0, 0); G.resolvePick(g, 0, 0);
  eq('Konflikt: Karten liegen unter dem Stapel', [P(g, 1).hand, g.deck.slice(-2)], [['spion'], ['denkmal', 'markt']]);
  const g2 = fresh(1); hand(g2, 1, 'markt');
  g2.eventDeck = ['konflikt'];
  day(g2, 5);
  check('Konflikt ohne Rittermacht: nichts', !P(g2).picks.length && !P(g2, 1).picks.length);
}
{
  const g = fresh(2);
  at(g, 4, 6).type = 'city';
  g.eventDeck = ['seuche'];
  day(g, 5);
  eq('Seuche: die 4 Landschaften an der Stadt verlieren 1', [stock(g, 3, 5), stock(g, 5, 5), stock(g, 3, 7), stock(g, 5, 7)], [1, 1, 1, 1]);
  eq('Seuche: Land nur an einer Siedlung bleibt', [stock(g, 7, 5), stock(g, 7, 7)], [2, 2]);
  eq('Seuche: Gegner ohne Stadt verliert nichts', stock(g, 3, 5, 1), 2);
  const g2 = fresh(2);
  at(g2, 4, 6).type = 'city'; at(g2, 6, 6).type = 'city';
  put(g2, 0, 'badhaus', 4, 5);
  g2.eventDeck = ['seuche'];
  day(g2, 5);
  eq('Badhaus schützt das Land an seiner Stadt', [stock(g2, 3, 5), stock(g2, 5, 5), stock(g2, 3, 7), stock(g2, 5, 7)], [2, 2, 2, 2]);
  eq('Land nur an der anderen Stadt verliert', [stock(g2, 7, 5), stock(g2, 7, 7)], [1, 1]);
  const g3 = fresh(2);
  at(g3, 4, 6).type = 'city'; put(g3, 0, 'wasser', 4, 5);
  g3.eventDeck = ['seuche'];
  day(g3, 5);
  eq('Wasserversorgung schützt alles', [stock(g3, 3, 5), stock(g3, 5, 7)], [2, 2]);
}

// =====================================================================
section('Aktionskarten');
{
  const g = fresh(1);
  const idx = hand(g, 0, 'alchimist');
  check('Alchimist braucht eine Landschaft', !G.playAction(g, 0, idx, [4, 6]).ok);
  check('Alchimist spielbar', G.playAction(g, 0, idx, [5, 7]).ok);
  G.endTurn(g); // Spieler 2 ist dran: seine Ernte wird normal gewürfelt
  dice(3, 1); g.phase = 'start'; G.startTurn(g);
  eq('Zug des Gegners: normale Ernte (1 = Wald), Erz nicht', [stock(g, 3, 5, 1), stock(g, 5, 7, 1)], [2, 1]);
  G.endTurn(g);
  dice(3); g.phase = 'start'; G.startTurn(g);
  eq('Eigener nächster Zug: Gebirge (5) erntet bei beiden', [stock(g, 5, 7), stock(g, 5, 7, 1)], [2, 2]);
  check('Danach wieder normal', g.nextRoll === null);
}
{
  const g = fresh(1);
  check('Bischof gegeneinander nicht ausspielbar', !G.canPlayAction(g, 0, hand(g, 0, 'bischof')));
  check('Kräuterhexe gegeneinander nicht ausspielbar', !G.canPlayAction(g, 0, hand(g, 0, 'kraeuterhexe')));
}
{
  // Raubzug: 1–5 du nimmst 2, 6 er nimmt dir 2, Bischof: er gewinnt auch bei 3–5
  const g = fresh(1);
  dice(5); const r = G.playAction(g, 0, hand(g, 0, 'raubzug'));
  eq('Raubzug Wurf 5: du nimmst 2', [r.roll, P(g).picks[0]], [5, { kind: 'steal', n: 2, why: 'Raubzug' }]);
  G.resolvePick(g, 0, 'erz'); G.resolvePick(g, 0, 'holz');
  eq('Rohstoffe wandern', [stock(g, 5, 7), stock(g, 3, 5), stock(g, 5, 7, 1), stock(g, 3, 5, 1)], [2, 2, 0, 0]);
  const g2 = fresh(1);
  dice(6); G.playAction(g2, 0, hand(g2, 0, 'raubzug'));
  eq('Raubzug Wurf 6: Gegner nimmt dir 2', [P(g2).picks.length, P(g2, 1).picks[0]], [0, { kind: 'steal', n: 2, why: 'Raubzug' }]);
  const g3 = fresh(1); hand(g3, 1, 'bischof');
  dice(3); G.playAction(g3, 0, hand(g3, 0, 'raubzug'));
  eq('Raubzug Wurf 3 gegen Bischof: Gegner gewinnt', [P(g3).picks.length, P(g3, 1).picks[0]?.kind], [0, 'steal']);
  check('Bischof wird verbraucht und kommt unter den Stapel', !P(g3, 1).hand.length && g3.deck.includes('bischof') && cardCount(g3) === g3.cardTotal);
  const g4 = fresh(1); hand(g4, 1, 'bischof');
  dice(2); G.playAction(g4, 0, hand(g4, 0, 'raubzug'));
  eq('Raubzug Wurf 2 gegen Bischof: du gewinnst trotzdem', P(g4).picks[0]?.kind, 'steal');
}
{
  // Feuerteufel: Gebäude (keine Ritter, keine Flotten) zurück auf die Hand
  const g = fresh(1);
  put(g, 1, 'lager', 4, 5); put(g, 1, 'till', 6, 5); put(g, 1, 'flotte_erz', 6, 7);
  dice(1); G.playAction(g, 0, hand(g, 0, 'feuerteufel'));
  eq('Feuerteufel Wurf 1: du wählst ein Gebäude des Gegners', G.pickOptions(g, 0).options, ['4,5']);
  G.resolvePick(g, 0, '4,5');
  eq('Lager zurück auf seiner Hand', [P(g, 1).hand, at(g, 4, 5, 1)], [['lager'], undefined]);
  const g2 = fresh(1);
  put(g2, 0, 'kloster', 4, 5); put(g2, 1, 'lager', 4, 5);
  dice(6); G.playAction(g2, 0, hand(g2, 0, 'feuerteufel'));
  eq('Feuerteufel Wurf 6: Gegner wählt eines deiner Gebäude', [P(g2, 1).picks[0]?.who, G.pickOptions(g2, 1).options], [0, ['4,5']]);
  const g3 = fresh(1); put(g3, 1, 'lager', 4, 5); hand(g3, 1, 'bischof');
  dice(4); G.playAction(g3, 0, hand(g3, 0, 'feuerteufel'));
  check('Feuerteufel Wurf 4 gegen Bischof: verloren', !P(g3).picks.length);
  // Liegt über dem Gebäude noch ein Ausbau (Stadt), rutscht er nach
  const g4 = fresh(1);
  at(g4, 4, 6, 1).type = 'city';
  put(g4, 1, 'markt', 4, 5); put(g4, 1, 'kirche', 4, 4);
  dice(1); G.playAction(g4, 0, hand(g4, 0, 'feuerteufel'));
  G.resolvePick(g4, 0, '4,5');
  eq('Äußerer Ausbau rutscht auf den inneren Platz', [at(g4, 4, 5, 1)?.id, at(g4, 4, 4, 1)], ['kirche', undefined]);
  eq('Danach passt wieder eine Karte auf den äußeren Platz', G.freeSlots(P(g4, 1), 4, 6), 3);
}
{
  // Schwarzer Ritter: Ritter zurück auf die Hand
  const g = fresh(1);
  put(g, 1, 'walburga', 4, 5); put(g, 1, 'lager', 6, 5);
  day(g, 3); P(g).picks = []; P(g, 1).picks = [];
  eq('Gegner hat die Rittermacht', g.knightOwner, 1);
  dice(4); G.playAction(g, 0, hand(g, 0, 'schwarzritter'));
  eq('Schwarzer Ritter Wurf 4: nur Ritter zur Wahl', G.pickOptions(g, 0).options, ['4,5']);
  G.resolvePick(g, 0, '4,5');
  eq('Ritter zurück, Rittermacht weg', [P(g, 1).hand, g.knightOwner], [['walburga'], null]);
  const g2 = fresh(1); put(g2, 0, 'till', 4, 5); put(g2, 1, 'till' === '' ? '' : 'hilde', 4, 5);
  dice(6); G.playAction(g2, 0, hand(g2, 0, 'schwarzritter'));
  eq('Schwarzer Ritter Wurf 6: Gegner wählt deinen Ritter', [P(g2, 1).picks[0]?.who, P(g2, 1).picks[0]?.what], [0, 'knight']);
  const g3 = fresh(1); put(g3, 1, 'hilde', 4, 5); hand(g3, 1, 'kraeuterhexe');
  dice(5); G.playAction(g3, 0, hand(g3, 0, 'schwarzritter'));
  check('Wurf 5 gegen Kräuterhexe: verloren, Hexe verbraucht', !P(g3).picks.length && !P(g3, 1).hand.length && g3.deck.includes('kraeuterhexe'));
  const g4 = fresh(1); put(g4, 1, 'lager', 4, 5);
  dice(1); const r4 = G.playAction(g4, 0, hand(g4, 0, 'schwarzritter'));
  check('Gegner ohne Ritter: nichts passiert', r4.ok && !P(g4).picks.length);
}
{
  const g = fresh(1);
  G.playAction(g, 0, hand(g, 0, 'haendler'));
  eq('Händler: 2 nehmen, 1 zurückgeben', P(g).picks.map(p => [p.kind, p.n]), [['steal', 2], ['give', 1]]);
  G.resolvePick(g, 0, 'erz'); G.resolvePick(g, 0, 'lehm'); G.resolvePick(g, 0, 'gold');
  eq('Händler: Erz und Lehm zu dir, Gold zum Gegner', [stock(g, 5, 7), stock(g, 5, 5), stock(g, 7, 7), stock(g, 7, 7, 1), stock(g, 5, 7, 1)], [2, 2, 0, 2, 0]);
}
{
  const g = fresh(1);
  G.playAction(g, 0, hand(g, 0, 'karawane'));
  eq('Karawane: 2 Rohstoffe tauschen', P(g).picks[0], { kind: 'swap', n: 2, why: 'Karawane' });
  G.resolvePick(g, 0, { give: 'holz', get: 'erz' }); G.resolvePick(g, 0, { give: 'lehm', get: 'erz' });
  eq('Karawane: Holz und Lehm gegen 2 Erz', [stock(g, 3, 5), stock(g, 5, 5), stock(g, 5, 7)], [0, 0, 3]);
}
{
  const g = fresh(3);
  G.playAction(g, 0, hand(g, 0, 'kundschafter'));
  G.build(g, 0, { kind: 'road' }, 7, 6); setStock(g, 0, 3);
  G.build(g, 0, { kind: 'settlement' }, 8, 6);
  eq('Kundschafter: 2 Landschaften selbst wählen', g.scoutPick, 2);
  G.scoutTake(g, 'gold'); G.scoutTake(g, 'gold');
  eq('Kundschafter: gewählte Landschaften', g.pendingLand.map(l => l.res), ['gold', 'gold']);
}
{
  const g = fresh(1);
  hand(g, 1, 'denkmal'); hand(g, 1, 'markt'); hand(g, 1, 'till'); hand(g, 1, 'karawane'); hand(g, 1, 'flotte_gold');
  G.playAction(g, 0, hand(g, 0, 'spion'));
  eq('Spion: nur Ritter, Flotten und Aktionskarten', G.pickOptions(g, 0).options, [2, 3, 4]);
  check('Spion: Gebäude nicht', !G.resolvePick(g, 0, 0));
  G.resolvePick(g, 0, 2);
  eq('Spion: Ritter wechselt die Hand', P(g).hand, ['till']);
  const g2 = fresh(1); hand(g2, 1, 'denkmal');
  check('Spion nicht spielbar, wenn nur Gebäude auf der Hand sind', !G.canPlayAction(g2, 0, hand(g2, 0, 'spion')));
}
{
  // Allein im Tal: Bischof und Kräuterhexe spielt man aus
  const g = G.createGame({ mode: 'exp', rules: { opp: 'solo' } });
  g.deck.push(...P(g).hand); P(g).hand = [];
  check('Allein: Bischof ausspielbar', G.playAction(g, 0, hand(g, 0, 'bischof')).ok && P(g).picks[0]?.kind === 'gain');
  check('Allein: Händler bringt 1 Rohstoff', G.playAction(g, 0, hand(g, 0, 'haendler')).ok && P(g).picks[1]?.kind === 'gain');
}

// =====================================================================
section('Karten und Stapel');
{
  const g = G.createGame({ mode: 'classic' });
  eq('Stapel: 61 Karten (25 Ausbauten, 16 Stadtausbauten, 20 Aktionen)', g.cardTotal, 61);
  eq('20 Aktionskarten', DECK.filter(id => CARDS[id].color === 'yellow').length, 20);
  eq('16 Stadtausbauten', DECK.filter(id => CARDS[id].color === 'red').length, 16);
  eq('25 Ausbauten', DECK.filter(id => CARDS[id].color === 'green').length, 25);
  check('Jede Karte hat Text und Erklärung', DECK.every(id => CARDS[id].text && CARDS[id].info));
  check('Gelbe Karten kosten nichts', DECK.filter(id => CARDS[id].color === 'yellow').every(id => !Object.keys(CARDS[id].cost).length));
}

// ---------- Ergebnis ----------
Math.random = realRandom;
console.log(`Kartentest Klassisch: ${ok} Prüfungen bestanden, ${bad} fehlgeschlagen`);
if (bad) {
  for (const f of fails) console.log('  FEHLER ' + f);
  console.log('NICHT BESTANDEN');
  process.exit(1);
}
console.log('BESTANDEN');
