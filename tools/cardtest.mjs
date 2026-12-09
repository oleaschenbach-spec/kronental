// Kartentest für das klassische Spiel: prüft jede Karte, jedes Ereignis und die Bauregeln einzeln
// mit einem festen, bekannten Spielaufbau (keine Zufälle). Aufruf: npm run cards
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
  g.nextRoll = roll; g.nextRollBy = 0;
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
for (const [id, res, x, y, num] of [['saegewerk', 'holz', 3, 5, 1], ['ziegelei', 'lehm', 5, 5, 2], ['weberei', 'wolle', 7, 5, 3], ['muehle', 'getreide', 3, 7, 4], ['giesserei', 'erz', 5, 7, 5]]) {
  const g = fresh(0);
  const bx = x === 7 ? 6 : 4; // Ausbau direkt über/unter der Siedlung daneben
  put(g, 0, id, bx, y);
  day(g, 3, num);
  P(g).picks = []; P(g, 1).picks = [];
  eq(`${CARDS[id].name}: Landschaft daneben bringt 2`, stock(g, x, y), 2);
  eq(`${CARDS[id].name}: Gegner ohne Verdoppler bringt 1`, stock(g, x, y, 1), 1);
}
{
  // Der Verdoppler wirkt nicht auf eine Landschaft auf der anderen Seite der Reihe
  const g = fresh(0);
  put(g, 0, 'saegewerk', 4, 7); // unten, der Wald liegt oben links
  day(g, 3, 1);
  eq('Sägewerk unten verdoppelt den Wald oben nicht', stock(g, 3, 5), 1);
}
{
  // Äußerer Stadtplatz grenzt an keine Landschaft
  const g = fresh(0);
  at(g, 4, 6).type = 'city';
  put(g, 0, 'lager', 4, 5); put(g, 0, 'saegewerk', 4, 4);
  day(g, 3, 1);
  eq('Sägewerk auf dem äußeren Stadtplatz verdoppelt nicht', stock(g, 3, 5), 1);
}
{
  // Münzgießerei verdoppelt Gold, voll bleibt voll
  const g = fresh(0);
  at(g, 6, 6).type = 'city';
  put(g, 0, 'muenze', 6, 7);
  day(g, 3, 6);
  eq('Münzgießerei: Goldfluss bringt 2', stock(g, 7, 7), 2);
  day(g, 3, 6);
  eq('Mehr als 3 geht nicht', stock(g, 7, 7), 3);
  eq('Münzgießerei zählt 1 Handelspunkt', G.tradePoints(P(g)), 1);
}
{
  // Fortschritt zählt Verdoppler (höchstens 2)
  const g = fresh(1);
  put(g, 0, 'saegewerk', 4, 5); put(g, 0, 'ziegelei', 4, 7); put(g, 0, 'weberei', 6, 5);
  g.eventDeck = ['fortschritt'];
  day(g, 5);
  eq('Fortschritt: höchstens 2 Rohstoffe', P(g).picks[0], { kind: 'gain', n: 2, why: 'Fortschritt' });
  eq('Fortschritt: ohne Verdoppler nichts', P(g, 1).picks.length, 0);
}

// =====================================================================
section('Befestigtes Lager');
{
  const g = fresh(3);
  put(g, 1, 'lager', 6, 5); // schützt (5,5) Hügel und (7,5) Weide von Spieler 2
  eq('Lager zählt 1 Handelspunkt', G.tradePoints(P(g, 1)), 1);
  check('Lager schützt links und rechts', G.isProtected(P(g, 1), 5, 5) && G.isProtected(P(g, 1), 7, 5));
  check('Lager schützt nicht die andere Seite', !G.isProtected(P(g, 1), 7, 7) && !G.isProtected(P(g, 1), 5, 7));
  // Räuber: Spieler 2 hat 18 Rohstoffe, 12 ungeschützt -> verliert ungeschützte Wolle und Gold
  day(g, 1);
  eq('Räuber: geschützte Weide behält ihre Wolle', stock(g, 7, 5, 1), 3);
  eq('Räuber: ungeschützter Goldfluss wird leer', stock(g, 7, 7, 1), 0);
  eq('Räuber: Spieler 1 verliert Wolle und Gold', [stock(g, 7, 5), stock(g, 7, 7)], [0, 0]);
  eq('Räuber: anderes bleibt', stock(g, 3, 5), 3);
}
{
  // Feuerteufel: Wald und Acker verlieren 1, das Lager schützt
  const g = fresh(2);
  put(g, 1, 'lager', 4, 5); // schützt (3,5) Wald und (5,5)
  const idx = hand(g, 0, 'feuerteufel');
  const r = G.playAction(g, 0, idx);
  check('Feuerteufel spielbar', r.ok, r.msg);
  eq('Feuerteufel: geschützter Wald bleibt', stock(g, 3, 5, 1), 2);
  eq('Feuerteufel: Acker verliert 1', stock(g, 3, 7, 1), 1);
  eq('Feuerteufel: andere Landschaften bleiben', stock(g, 5, 7, 1), 2);
  eq('Feuerteufel: eigenes Land bleibt', stock(g, 3, 7, 0), 2);
  check('Aktionskarte kommt zurück in den Stapel', g.deck.includes('feuerteufel') && cardCount(g) === g.cardTotal);
}
{
  const g = fresh(2);
  at(g, 4, 6, 1).type = 'city';
  put(g, 1, 'wasser', 4, 7);
  eq('Wasserversorgung: 1 Siegpunkt', G.vp(g, 1), 4);
  G.playAction(g, 0, hand(g, 0, 'feuerteufel'));
  eq('Wasserversorgung schützt vor dem Feuerteufel', [stock(g, 3, 5, 1), stock(g, 3, 7, 1)], [2, 2]);
}

// =====================================================================
section('Handel mit der Bank und Flotten');
{
  const g = fresh(3);
  eq('Bank: 3 gleiche für 1', G.tradeRate(g, 0, 'holz'), 3);
  eq('Bank: Gold 2 für 1', G.tradeRate(g, 0, 'gold'), 2);
  setStock(g, 0, 0); at(g, 3, 5).stock = 3;
  check('Tausch 3 Holz gegen 1 Lehm', G.bankTrade(g, 'holz', 'lehm'));
  eq('Nach dem Tausch', [stock(g, 3, 5), stock(g, 5, 5)], [0, 1]);
  check('Ohne genug Rohstoffe kein Tausch', !G.bankTrade(g, 'holz', 'lehm'));
  setStock(g, 0, 3);
  check('Kein Tausch, wenn kein Platz für den neuen Rohstoff', !G.bankTrade(g, 'holz', 'lehm'));
  check('Kein Tausch gegen dieselbe Sorte', !G.bankTrade(g, 'holz', 'holz'));
}
for (const res of ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold']) {
  const g = fresh(3);
  put(g, 0, `flotte_${res}`, 4, 5);
  eq(`${CARDS[`flotte_${res}`].name}: Kurs`, G.tradeRate(g, 0, res), res === 'gold' ? 1 : 2);
  eq(`${CARDS[`flotte_${res}`].name}: andere Sorten bleiben 3:1`, G.tradeRate(g, 0, res === 'holz' ? 'lehm' : 'holz'), 3);
  eq(`${CARDS[`flotte_${res}`].name}: 1 Handelspunkt`, G.tradePoints(P(g)), 1);
}
{
  const g = fresh(3);
  at(g, 4, 6).type = 'city';
  put(g, 0, 'hafen', 4, 5);
  setStock(g, 0, 1); at(g, 5, 5).stock = 0;
  eq('Hafen: 1:1', G.tradeRate(g, 0, 'holz'), 1);
  check('Hafen: erster Tausch 1:1', G.bankTrade(g, 'holz', 'lehm'));
  eq('Hafen: danach wieder 3:1', G.tradeRate(g, 0, 'wolle'), 3);
  G.endTurn(g); G.endTurn(g);
  eq('Hafen: im nächsten Zug wieder 1:1', G.tradeRate(g, 0, 'wolle'), 1);
  eq('Hafen: 1 Handelspunkt', G.tradePoints(P(g)), 1);
}

// =====================================================================
section('Handkarten, Auslage und Tauschen');
{
  const g = fresh(3);
  eq('Handkartenlimit 3', G.handLimit(P(g)), 3);
  put(g, 0, 'kloster', 4, 5);
  eq('Kloster: Limit 4', G.handLimit(P(g)), 4);
  at(g, 6, 6).type = 'city';
  put(g, 0, 'bibliothek', 6, 5);
  eq('Bibliothek: Limit 5', G.handLimit(P(g)), 5);
  eq('Bibliothek: 1 Siegpunkt (+ Stadt + Siedlung)', G.vp(g, 0), 4);
  check('Nachziehen bis zum Limit', G.needsDraw(g));
  for (let k = 0; k < 5; k++) G.drawFrom(g, 0);
  eq('5 Handkarten', P(g).hand.length, 5);
  check('Kein Nachziehen über das Limit', !G.needsDraw(g));
  eq('Auslage bleibt bei 5', g.market.length, 5);
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
}
{
  const g = fresh(3);
  hand(g, 0, 'karawane');
  check('Einmal tauschen', G.canSwap(g, 0));
  const top = g.market[2];
  const got = G.swapCard(g, 0, 2);
  eq('Getauschte Karte kommt auf die Hand', got, top);
  eq('Abgegebene Karte liegt in der Auslage', g.market[2], 'karawane');
  check('Zweites Mal ohne Rathaus nicht', !G.canSwap(g, 0));
  at(g, 4, 6).type = 'city';
  put(g, 0, 'rathaus', 4, 5);
  check('Mit Rathaus ein zweites Mal', G.canSwap(g, 0));
  G.swapCard(g, 0, 1);
  check('Mit Rathaus kein drittes Mal', !G.canSwap(g, 0));
  eq('Rathaus: 1 Siegpunkt (+ Stadt + Siedlung)', G.vp(g, 0), 4);
  G.endTurn(g); G.endTurn(g);
  check('Im nächsten Zug wieder tauschen', G.canSwap(g, 0));
}
{
  const g = fresh(1);
  const before = [...g.market], deck = g.deck.length;
  check('Neue Auslage für 1 Gold', G.canRefresh(g, 0) && G.refreshMarket(g));
  eq('Gold bezahlt', stock(g, 7, 7), 0);
  check('Neue Karten liegen aus', g.market.length === 5 && g.deck.length === deck);
  check('Nur einmal pro Zug', !G.canRefresh(g, 0));
  check('Alte Karten kommen unter den Stapel', g.deck.slice(-5).join() === before.join());
}

// =====================================================================
section('Ritter, Schmiede, Rittermacht, Turnier');
for (const id of ['till', 'hilde', 'bertold', 'walburga', 'gunter', 'rosamund', 'eckhard', 'brandolf']) {
  const g = fresh(0);
  put(g, 0, id, 4, 5);
  eq(`${CARDS[id].name}: Stärke`, G.strength(P(g)), CARDS[id].strength);
  // Kosten mit Schmiede: 1 Erz weniger
  const g2 = fresh(3);
  put(g2, 0, 'schmiede', 4, 5);
  const c = G.cardCost(P(g2), id);
  eq(`${CARDS[id].name}: mit Schmiede 1 Erz weniger`, c.erz || 0, CARDS[id].cost.erz - 1);
  const idx = hand(g2, 0, id);
  setStock(g2, 0, 3);
  const r = G.build(g2, 0, { kind: 'card', idx }, 4, 7);
  check(`${CARDS[id].name}: bauen`, r.ok, r.msg);
  eq(`${CARDS[id].name}: Erz bezahlt`, 3 - stock(g2, 5, 7), CARDS[id].cost.erz - 1);
}
{
  const g = fresh(0);
  put(g, 0, 'till', 4, 5); put(g, 0, 'hilde', 4, 7);
  eq('Stärke 2: noch keine Rittermacht', g.knightOwner, null);
  put(g, 0, 'till' === 'x' ? '' : 'bertold', 6, 5);
  day(g, 3); // updateFigures läuft beim neuen Tag
  eq('Stärke 4: Rittermacht', g.knightOwner, 0);
  eq('Rittermacht bringt 1 Siegpunkt', G.vp(g, 0), 3);
  put(g, 1, 'walburga', 4, 5); put(g, 1, 'till' === 'x' ? '' : 'rosamund', 4, 7);
  day(g, 3);
  eq('Gleichstand 4:4: Rittermacht bleibt beim Besitzer', g.knightOwner, 0);
  put(g, 1, 'gunter', 6, 5);
  day(g, 3);
  eq('Gegner stärker: Rittermacht wechselt', g.knightOwner, 1);
  // Ritterturnier: Turnierpunkte vergleichen
  P(g).picks = []; P(g, 1).picks = [];
  const t0 = [0, 1].map(i => G.vp(g, i));
  day(g, 4);
  const tp = i => G.cellsOf(P(g, i)).filter(o => o.c.type === 'building').reduce((s, o) => s + (CARDS[o.c.id].tourney || 0), 0);
  const w = tp(0) > tp(1) ? 0 : tp(1) > tp(0) ? 1 : -1;
  check('Ritterturnier: wer mehr Turnierpunkte hat, wählt 1 Rohstoff', w >= 0 ? P(g, w).picks.length === 1 && P(g, 1 - w).picks.length === 0 : P(g).picks.length === 1 && P(g, 1).picks.length === 1, `Turnier ${tp(0)}:${tp(1)}`);
  check('Turnier ändert keine Siegpunkte', [0, 1].every(i => G.vp(g, i) === t0[i]));
}
{
  // Schwarzer Ritter: Duell mit Stärke +2
  const g = fresh(2);
  put(g, 1, 'walburga', 4, 5); // Gegner Stärke 3, du 0+2
  G.playAction(g, 0, hand(g, 0, 'schwarzritter'));
  eq('Schwarzer Ritter verloren: Gegner darf 1 Rohstoff nehmen', P(g, 1).picks[0]?.kind, 'steal');
  const g2 = fresh(2);
  put(g2, 1, 'till', 4, 5); // 1 gegen 0+2
  G.playAction(g2, 0, hand(g2, 0, 'schwarzritter'));
  eq('Schwarzer Ritter gewonnen: du nimmst 1 Rohstoff', P(g2).picks[0]?.kind, 'steal');
  const before = G.totals(P(g2, 1)).erz;
  G.resolvePick(g2, 0, 'erz');
  eq('Rohstoff wandert zum Sieger', [G.totals(P(g2, 1)).erz, G.totals(P(g2)).erz], [before - 1, 3]);
  const g3 = fresh(2);
  put(g3, 1, 'hilde', 4, 5); put(g3, 1, 'till', 4, 7); // 2 gegen 0+2
  G.playAction(g3, 0, hand(g3, 0, 'schwarzritter'));
  check('Schwarzer Ritter Gleichstand: nichts', !P(g3).picks.length && !P(g3, 1).picks.length);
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
  eq('Ereignis Handelsvorteil: Besitzer nimmt 1 Rohstoff', P(g).picks[0], { kind: 'steal', n: 1, why: 'Handelsvorteil' });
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
  setStock(g, 0, 3);
  const idx = hand(g, 0, 'denkmal');
  G.build(g, 0, { kind: 'card', idx }, 4, 5);
  eq('Sieg bei 5 Punkten', [g.winner, g.phase], [0, 'over']);
}

// =====================================================================
section('Ereignisse');
{
  const g = fresh(3);
  g.day = 3; // Schonzeit
  day(g, 1);
  eq('Räuber in der Schonzeit: nichts passiert', stock(g, 7, 5), 3);
  const g2 = fresh(1); // je 6 Rohstoffe
  day(g2, 1);
  eq('Räuber: 6 Rohstoffe sind sicher', stock(g2, 7, 5), 1);
  const g3 = fresh(1); at(g3, 3, 5).stock = 3; // 8 Rohstoffe
  day(g3, 1);
  eq('Räuber: 8 Rohstoffe, Wolle und Gold weg', [stock(g3, 7, 5), stock(g3, 7, 7), stock(g3, 3, 5)], [0, 0, 3]);
}
{
  const g = fresh(1);
  day(g, 3);
  check('Erfolgreiches Jahr: beide wählen 1', P(g).picks[0]?.kind === 'gain' && P(g, 1).picks[0]?.kind === 'gain');
  G.resolvePick(g, 0, 'erz');
  eq('Gewählter Rohstoff kommt an', stock(g, 5, 7), 2);
  setStock(g, 1, 3);
  eq('Volle Landschaften: keine Auswahl möglich', G.pickOptions(g, 1).options, []);
}
{
  const g = fresh(1);
  at(g, 4, 6).type = 'city'; at(g, 6, 6).type = 'city'; at(g, 4, 6, 1).type = 'city';
  g.eventDeck = ['baumeister'];
  day(g, 5);
  eq('Baumeister: 2 Städte = 2 Rohstoffe', P(g).picks[0]?.n, 2);
  eq('Baumeister: 1 Stadt = 1 Rohstoff', P(g, 1).picks[0]?.n, 1);
}
{
  const g = fresh(1);
  g.knightOwner = 0;
  at(g, 4, 6, 1).type = 'city';
  g.eventDeck = ['buergerkrieg'];
  put(g, 0, 'eckhard', 4, 5);
  day(g, 5);
  eq('Bürgerkrieg: mit Rittermacht sicher', P(g).picks.length, 0);
  eq('Bürgerkrieg: sonst 1 Rohstoff abgeben', P(g, 1).picks[0]?.kind, 'lose');
  const g2 = fresh(1);
  at(g2, 4, 6).type = 'city'; put(g2, 0, 'kirche', 4, 5);
  g2.eventDeck = ['buergerkrieg'];
  day(g2, 5);
  eq('Bürgerkrieg: Kirche schützt', P(g2).picks.length, 0);
}
{
  const g = fresh(2);
  g.eventDeck = ['ertrag'];
  day(g, 5);
  eq('Ertragreiches Jahr: Acker und Weide +1', [stock(g, 3, 7), stock(g, 7, 5), stock(g, 3, 5)], [3, 3, 2]);
}
{
  const g = fresh(2);
  const deck = g.deck.length, old = [...g.market];
  g.eventDeck = ['jahreswechsel'];
  day(g, 5);
  check('Jahreswechsel: neue Auslage', g.market.length === 5 && g.market.join() !== old.join() && g.deck.length === deck);
  eq('Jahreswechsel: Ereignisse neu gemischt (9 übrig)', g.eventDeck.length, 9);
}
{
  const g = fresh(2);
  put(g, 0, 'walburga', 4, 5);
  g.eventDeck = ['konflikt'];
  day(g, 5);
  eq('Konflikt: Stärkerer nimmt 1 Rohstoff', P(g).picks[0]?.kind, 'steal');
  const g2 = fresh(2);
  g2.eventDeck = ['konflikt'];
  day(g2, 5);
  check('Konflikt Gleichstand: nichts', !P(g2).picks.length && !P(g2, 1).picks.length);
}
{
  const g = fresh(2);
  at(g, 4, 6).type = 'city'; put(g, 0, 'badhaus', 4, 5);
  g.eventDeck = ['seuche'];
  day(g, 5);
  eq('Seuche: Badhaus schützt', [stock(g, 7, 5), stock(g, 3, 7)], [2, 2]);
  eq('Seuche: ohne Badhaus 1 Wolle und 1 Getreide weg', [stock(g, 7, 5, 1), stock(g, 3, 7, 1)], [1, 1]);
}
{
  // Ernte: nur Landschaften mit der gewürfelten Zahl, bei beiden
  const g = fresh(0);
  day(g, 3, 4);
  eq('Ernte: nur der Acker (Zahl 4)', [stock(g, 3, 7), stock(g, 3, 5), stock(g, 3, 7, 1)], [1, 0, 1]);
}

// =====================================================================
section('Aktionskarten');
{
  const g = fresh(1);
  const idx = hand(g, 0, 'alchimist');
  check('Alchimist braucht eine eigene Landschaft', !G.playAction(g, 0, idx, [4, 6]).ok);
  const r = G.playAction(g, 0, idx, [5, 7]);
  check('Alchimist spielbar', r.ok, r.msg);
  eq('Alchimist: nächste Ernte ist die Zahl der Landschaft', g.nextRoll, 5);
  dice(3); g.phase = 'start'; G.startTurn(g);
  eq('Alchimist: Gebirge erntet', stock(g, 5, 7), 2);
  eq('Alchimist: andere Landschaften nicht', stock(g, 3, 5), 1);
  eq('Alchimist: auch beim Gegner', stock(g, 5, 7, 1), 2);
  check('Danach wieder normale Ernte', g.nextRoll === null);
}
{
  const g = fresh(1);
  put(g, 1, 'till', 4, 5);
  at(g, 4, 6, 1).type = 'city';
  G.playAction(g, 0, hand(g, 0, 'bischof'));
  eq('Bischof hinten: 2 Rohstoffe vom Gegner', P(g).picks[0], { kind: 'steal', n: 2, why: 'Bischof' });
  const g2 = fresh(1);
  G.playAction(g2, 0, hand(g2, 0, 'bischof'));
  eq('Bischof nicht hinten: 1 Rohstoff', P(g2).picks[0], { kind: 'gain', n: 1, why: 'Bischof' });
}
{
  const g = fresh(1);
  G.playAction(g, 0, hand(g, 0, 'haendler'));
  eq('Händler: 2 Tausche', P(g).picks[0], { kind: 'swap', n: 2, why: 'Händler' });
  check('Tausch Holz gegen Erz', G.resolvePick(g, 0, { give: 'holz', get: 'erz' }));
  eq('Nach dem Tausch', [stock(g, 3, 5), stock(g, 5, 7)], [0, 2]);
  eq('Noch 1 Tausch', P(g).picks[0]?.n, 1);
}
{
  const g = fresh(1);
  G.playAction(g, 0, hand(g, 0, 'karawane'));
  eq('Karawane: 2 Rohstoffe', P(g).picks[0], { kind: 'gain', n: 2, why: 'Karawane' });
}
{
  const g = fresh(0);
  at(g, 3, 5).stock = 1;
  check('Kräuterhexe spielbar mit leeren Landschaften', G.canPlayAction(g, 0, hand(g, 0, 'kraeuterhexe')));
  G.playAction(g, 0, 0);
  const filled = LAYOUT.filter(([x, y]) => stock(g, x, y) === 1).length;
  eq('Kräuterhexe: 3 leere Landschaften +1 (plus der Wald mit 1)', filled, 4);
  const g2 = fresh(1);
  check('Kräuterhexe nicht spielbar ohne leere Landschaft', !G.canPlayAction(g2, 0, hand(g2, 0, 'kraeuterhexe')));
}
{
  const g = fresh(3);
  G.playAction(g, 0, hand(g, 0, 'kundschafter'));
  check('Kundschafter wartet auf die nächste Siedlung', P(g).scout);
  G.build(g, 0, { kind: 'road' }, 7, 6); setStock(g, 0, 3);
  G.build(g, 0, { kind: 'settlement' }, 8, 6);
  eq('Kundschafter: 2 Landschaften selbst wählen', g.scoutPick, 2);
  const ch = G.scoutChoices(g);
  check('Kundschafter: Auswahl aus dem Stapel', Object.values(ch).reduce((a, b) => a + b, 0) === g.landStack.length);
  G.scoutTake(g, 'gold'); G.scoutTake(g, 'gold');
  eq('Kundschafter: gewählte Landschaften', g.pendingLand.map(l => l.res), ['gold', 'gold']);
  check('Kundschafter ist danach weg', !P(g).scout);
}
{
  const g = fresh(1);
  at(g, 3, 5, 1).stock = 3; at(g, 3, 7, 1).stock = 3; // Gegner 10, davon 8 ungeschützt
  put(g, 1, 'lager', 6, 5); // schützt Hügel (5,5) und Weide (7,5)
  const r = G.playAction(g, 0, hand(g, 0, 'raubzug'));
  check('Raubzug spielbar', r.ok);
  eq('Raubzug: ungeschütztes Gold weg, geschützte Wolle bleibt', [stock(g, 7, 7, 1), stock(g, 7, 5, 1)], [0, 1]);
  const g2 = fresh(1);
  G.playAction(g2, 0, hand(g2, 0, 'raubzug'));
  eq('Raubzug: 6 Rohstoffe sind sicher', stock(g2, 7, 7, 1), 1);
  const g4 = fresh(1);
  at(g4, 3, 5, 1).stock = 3; // Gegner 8, aber 2 davon geschützt
  put(g4, 1, 'lager', 6, 5);
  G.playAction(g4, 0, hand(g4, 0, 'raubzug'));
  eq('Raubzug: Geschützte Rohstoffe zählen nicht mit (6 ungeschützt)', stock(g4, 7, 7, 1), 1);
  const g3 = fresh(2); g3.day = 2; // Schonzeit gilt nicht
  G.playAction(g3, 0, hand(g3, 0, 'raubzug'));
  eq('Raubzug auch in der Schonzeit', stock(g3, 7, 7, 1), 0);
}
{
  const g = fresh(1);
  hand(g, 1, 'denkmal'); hand(g, 1, 'markt');
  G.playAction(g, 0, hand(g, 0, 'spion'));
  eq('Spion: Auswahl der Handkarten des Gegners', G.pickOptions(g, 0).options, [0, 1]);
  G.resolvePick(g, 0, 0);
  eq('Spion: Karte wechselt die Hand', [P(g).hand, P(g, 1).hand], [['denkmal'], ['markt']]);
  check('Karten gehen nicht verloren', cardCount(g) === g.cardTotal);
  const g2 = fresh(1);
  check('Spion nicht spielbar, wenn der Gegner keine Karten hat', !G.canPlayAction(g2, 0, hand(g2, 0, 'spion')));
}

// =====================================================================
section('Karten und Stapel');
{
  const g = G.createGame({ mode: 'classic' });
  eq('Stapel: 61 Karten', g.cardTotal, DECK.length);
  check('Jede Karte im Stapel ist bekannt', DECK.every(id => CARDS[id]));
  check('Jede Karte hat Text und Erklärung', DECK.every(id => CARDS[id].text && CARDS[id].info));
  check('Keine violetten Karten im klassischen Spiel', !DECK.some(id => CARDS[id].color === 'violet'));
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
