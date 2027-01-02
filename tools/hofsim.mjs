// Simulation für den Fürstenhof (src/logic/hof.js): Ein einfacher Computer-Spieler spielt viele Tage.
// Prüft, dass nichts kaputtgeht (keine negativen Werte, nichts außerhalb des Rasters, nie stecken bleiben)
// und misst das Tempo: an welchem Tag welches Ziel geschafft ist, wie es nach jeder Jahreszeit aussieht.
// Davor kommen kleine feste Prüfungen (Tragen, Essensliste, Werkzeug, alte Spielstände) und ein Durcheinander-Test.
// Aufruf: npm run hofsim   (oder: node tools/hofsim.mjs 4 für 4 Jahre)
// Beendet sich mit Fehlercode 1, wenn etwas nicht stimmt.
import * as H from '../src/logic/hof.js';
import {
  NODES, SHOP, RES, ALL, GOODS, PRICE, GOALS, RECIPES, LUXURY, MAX_WORKERS, DAY_MIN, WORK_FROM, WORK_TO, SEASON_DAYS, SEASON_NAME, LEVEL_MAX, paceSec, RANKS, EVENTS,
  MEISTER, WAGEN, SCHATZ_CAP, SCHATZ_MAX, LOOT, WISH_PAY, WISH_PAY_KUTSCHE, CLOCK_MIN, BASKET_MIN, WALK, CARRY, FOOD_TEMPO, TOOL_TEMPO, TOOL_DAYS, RAW, MADE_IN, LAND_ALT, KINDS, KIND_NAME, CRAFTS, TRADE, SKILLS, TRAITS, XP_LEVELS, LEVEL_TEMPO, TALENT_START, TALENT_LEARN, MASTER_LEARN, RELEARN, QUIET_WALK, ADDONS, ADD_COST, ADD_FROM,
  OPEN, AREAS, CLEAR, FINDS, FESTE, SCHWUNG, DEKO_TEMPO, DEKO, CHEER_DAYS, TOWER_COST, MILLS, DRIVEN, WHEEL, WHEEL_COST, BACH, BACH_MORE, BACH_RAFT, RAFT, FORK_RAFT, SEIFE_FOR, SEIFE_TEMPO, TOOLS,
} from '../src/data/hof.js';

const YEARS = +(process.argv[2] || 3);
const DAYS = YEARS * 4 * SEASON_DAYS;
const SEED = +(process.argv[3] || 4711);
// Zum schnellen Prüfen in zwei Teilen gleichzeitig: TEIL=regeln (nur die festen Prüfungen) oder TEIL=spiel (nur die lange Partie)
const TEIL = process.env.TEIL || '';
// Neues Spiel mit festem Zufall
// Die ersten Einwohner bekommen Talent und Eigenschaft beim Erstellen zufällig: für feste Prüfungen hier ohne beides
const neu = () => { const g = Object.assign(H.createHof(), { seed: SEED }); for (const f of g.folk) Object.assign(f, { talent: null, trait: null, xp: {} }); return g; };
// Dasselbe Tal ohne Lager: Dann gibt man notfalls in der Siedlung ab (für die Prüfungen von Wegen und Wasser, die mit festen Feldern rechnen)
const ohne = () => { const g = neu(); delete g.grid['5,5']; g.rev++; return g; };
let h = neu();
const fail = msg => { console.log(`FEHLER an Tag ${h.day}: ${msg}`); console.log('NICHT BESTANDEN'); process.exit(1); };
const talerValue = cost => Object.entries(cost).reduce((n, [k, v]) => n + (k === 'taler' ? v : v * (PRICE[k] || 5)), 0);
// Alle Felder, gemerkt, solange nichts gebaut oder abgerissen wird (spart viel Rechenzeit)
let memo = {};
const all = () => (memo.h === h && memo.grid === h.grid && memo.rev === h.rev ? memo : (memo = { h, grid: h.grid, rev: h.rev, cells: H.cells(h) })).cells;
const lands = () => { all(); return (memo.lands ||= memo.cells.filter(([, , c]) => c.type === 'land')); };
const shops = () => { all(); return (memo.shops ||= memo.cells.filter(([, , c]) => H.isShop(c))); };
const STEP = 10;  // Minuten Spielzeit pro Schritt

function check() {
  for (const k of ALL) if (!(h.res[k] >= 0) || h.res[k] > H.cap(h) || !(h.cart[k] >= 0) || !Number.isInteger(h.res[k])) fail(`${k} = ${h.res[k]} (Karren ${h.cart[k]})`);
  if (!(h.taler >= 0)) fail(`Taler = ${h.taler}`);
  if (h.folk.length > H.homes(h)) fail('mehr Einwohner als Wohnplätze');
  if (!(h.deeds >= 0)) fail('Taten negativ');
  if (!(h.clock >= 0 && h.clock <= DAY_MIN)) fail(`Uhr ${h.clock}`);
  for (const [k, c] of Object.entries(h.bach)) if (c.up !== H.SOURCE && !H.waterAt(h, c.up)) fail(`Bach ohne Zufluss: ${k}`);
  for (const r of h.floss) if (!r.way?.every(k => H.waterAt(h, k))) fail('Boot auf dem Trockenen');
  for (const r of h.floss) if (!(r.n > 0) || !Number.isInteger(r.n) || !r.way?.length || !(r.t >= 0)) fail(`Floß ${JSON.stringify(r)}`);
  if (h.rode.now ? H.rodeFolk(h).length !== h.rode.now.n : H.rodeFolk(h).length) fail('Roden: falsche Zahl an Leuten');
  for (const f of h.folk) {
    if (f.rode && f.job) fail(`${H.nameOf(f)} rodet und arbeitet gleichzeitig`);
    if (f.job && f.job !== 'carry' && !h.grid[f.at]) fail(`${H.nameOf(f)} arbeitet im Nichts`);
    if (!(f.p >= -1 && f.p <= 1)) fail(`Korb ${f.p}`);
    for (const [g, n] of Object.entries(f.load)) if (!(n > 0) || !Number.isInteger(n)) fail(`${H.nameOf(f)} trägt ${n} ${g}`);
  }
  for (const [x, y, c] of all()) {
    const k = H.key(x, y);
    if (c.type === 'water') { if (!H.isOpen(h, x, y)) fail(`Fluss im Wald: ${k}`); if (c.up !== H.SOURCE && !H.isWater(h.grid[c.up])) fail(`Fluss ohne Zufluss: ${k}`); continue; }
    if (!H.isOpen(h, x, y)) fail(`Feld außerhalb: ${x},${y}`);
    if (H.workersAt(h, k).length > MAX_WORKERS) fail(`zu viele Arbeiter auf ${k}`);
    if (c.type === 'building' && !(c.lvl >= 1 && c.lvl <= LEVEL_MAX)) fail(`Stufe ${c.lvl}`);
    for (const part of ['in', 'out']) for (const [g, n] of Object.entries(c[part] || {})) if (!(n >= 0) || !Number.isInteger(n)) fail(`${c.id || c.res} ${part} ${g} = ${n}`);
  }
}

// ---------- Feste Prüfungen ----------
const day = g => { while (g.clock < WORK_TO) H.tick(g, 1); };
const same = (a, b, what) => { if (a !== b) fail(`${what}: ${a} statt ${b}`); };
function rules() {
  // Forschungsbaum: erst freischalten, dann kaufen, und nur der Reihe nach
  {
    const g = neu(), item = id => SHOP.find(i => i.id === id);
    g.earned = 1000; g.taler = 1000;
    if (H.unlocked(g, item('land_lehm'))) fail('Lehm ohne Freischalten im Laden');
    if (!H.research(g, 'ziegelei')) fail('Ziegelei vor Lehm freigeschaltet');
    if (H.research(g, 'land_lehm')) fail('Lehm nicht freischaltbar');
    if (!H.unlocked(g, item('land_lehm'))) fail('Lehm nach Freischalten nicht im Laden');
    if (!H.research(g, 'giesserei')) fail('Gießerei vor dem Rang Graf freigeschaltet');
    // Alter Spielstand (Fassung 4): Gekauftes bleibt freigeschaltet, alle bekommen ein Talent
    const old = JSON.parse(JSON.stringify(neu()));
    old.v = 4; delete old.tech; old.earned = 200; for (const x of old.folk) { delete x.talent; delete x.xp; }
    const m = H.loadable(old);
    if (!m || !m.tech.land_lehm || m.tech.land_erz || m.folk.some(x => !x.talent)) fail('Umwandlung Fassung 4');
  }
  // Ein Einwohner mit Getreide im Bauch: Korb füllen, zum Nachbarort tragen, zurück
  let g = neu();
  day(g);
  const per = (WORK_TO - WORK_FROM) * FOOD_TEMPO.getreide / 100 / (BASKET_MIN + 2 * WALK);
  same(g.res.getreide, 10 + Math.round(per), 'Ernte am ersten Tag');
  // Nur Arbeiten: ohne Träger stapelt sich die Ernte und kommt nie an
  g = neu(); g.special = true;
  H.setJob(g, g.folk[0], 'work', '6,5');
  day(g);
  same(g.res.getreide, 10, 'Ernte ohne Träger');
  same(H.stackOf(g, '6,5'), H.stackCap(g, '6,5'), 'voller Stapel');
  H.setJob(g, g.folk[1], 'carry', '6,5', 'store');
  H.endDay(g); day(g);
  if (!(g.res.getreide >= 10 - 3 + 6)) fail('der Träger bringt nichts');
  // Die neuen Aufgaben gibt es erst mit einer Werkstatt
  g = neu();
  if (!H.setJob(g, g.folk[1], 'carry', '6,5', 'store')) fail('Träger ohne Werkstatt erlaubt');
  // Essensliste: Träger zuerst, dann der Rest, und Getreide als Ersatz
  g = neu(); g.special = true; g.res.brot = 2; g.res.bier = 1;
  H.setJob(g, g.folk[2], 'carry', '6,5', 'store');
  H.endDay(g);
  same(g.folk.slice(0, 3).map(f => f.food).join(), 'brot,getreide,fest', 'Essen');
  same(g.res.brot + g.res.bier, 0, 'Reste');
  // Werkzeug: zählt zum Tempo dazu und hält TOOL_DAYS Tage
  g.res.getreide = 50; g.res.brot = 0; g.res.eisenw = 1;
  H.endDay(g);
  same(H.tempo(g, g.folk[2]), FOOD_TEMPO.getreide + TOOL_TEMPO.eisenw, 'Tempo mit Werkzeug');
  for (let i = 0; i < TOOL_DAYS; i++) { if (!g.folk[2].tool) fail('Werkzeug zu früh kaputt'); H.endDay(g); g.res.getreide = 50; }
  if (g.folk[2].tool) fail('Werkzeug geht nie kaputt');
  // Alte Spielstände
  const old = {
    v: 2, day: 20, clock: 100, pace: 'normal', people: 12, hungry: true, res: { holz: 30, getreide: 40 }, cart: { holz: 2 }, taler: 99, earned: 900,
    made: { holz: 3 }, today: { got: {}, baskets: 2 }, bought: { saegewerk: 1 }, goal: 10, deeds: 2, fedWinters: 0,
    grid: { '5,6': { type: 'settlement' }, '6,6': { type: 'road' }, '4,5': { type: 'land', res: 'holz', w: 3, p: 0.4 }, '4,6': { type: 'building', id: 'saegewerk', lvl: 2 } },
  };
  const n = H.loadable(JSON.parse(JSON.stringify(old)));
  same(n.folk.length, 12, 'Einwohner im alten Spielstand');
  same(H.workersAt(n, '4,5').length, 3, 'Arbeiter im alten Spielstand');
  same(H.currentGoal(n).id, 'planks', 'Ziel im alten Spielstand');
  same(H.currentGoal(H.loadable({ ...old, goal: 4 })).id, 'land', 'frühes Ziel im alten Spielstand');
  day(n); H.endDay(n);
  if (!H.loadable({ ...old, v: 1 })) fail('Fassung 1 wird nicht geladen');
  same(H.loadable({ ...old, v: 99 }), null, 'unbekannte Fassung');
  const v3 = JSON.parse(JSON.stringify(neu())); v3.v = 3;
  for (const k of ['seed', 'rank', 'given', 'wishes', 'wish', 'nextWish', 'mood', 'trend', 'event', 'lastEvent', 'cheer', 'berta', 'konrad']) delete v3[k];
  const n3 = H.loadable(v3);
  for (let i = 0; i < 30; i++) { n3.res.getreide = 50; day(n3); H.endDay(n3); }
  // Marktpreise: viel auf einmal drückt den Preis, er fällt nie unter die Hälfte und erholt sich wieder
  g = neu();
  const one = H.saleValue(g, 'moebel', 5);
  same(one, 68, '5 Möbel');
  if (!(H.saleValue(g, 'moebel', 100) < 100 * PRICE.moebel)) fail('der Preis fällt nicht');
  if (H.saleValue(g, 'moebel', 1000) < 500 * PRICE.moebel) fail('der Preis fällt zu tief');
  g.cart.moebel = 60; H.endDay(g);
  if (!(H.moodOf(g, 'moebel') < 1)) fail('der Preis bleibt gleich');
  for (let i = 0; i < 6; i++) H.endDay(g);
  same(H.moodOf(g, 'moebel'), 1, 'Preis nach 6 Nächten');
  // Aufträge: Lieferung in Teilen, dann Aufstieg
  g = neu();
  g.res.bretter = 10;
  same(H.deliver(g, 'bretter').done, false, 'halbe Lieferung');
  same(H.checkRank(g), null, 'Aufstieg zu früh');
  g.res.bretter = 10;
  same(H.deliver(g, 'bretter').done, true, 'ganze Lieferung');
  same(g.res.bretter, 5, 'Rest nach der Lieferung');
  // Wunsch: rechtzeitig und zu spät
  g.wish = { give: { holz: 10 }, given: {}, by: 2, pay: 25 }; g.res.holz = 4; g.taler = 0;
  H.deliver(g, 'wish'); H.endDay(g); const paid = H.endDay(g);
  same(paid.wishLost?.taler, 4, 'verpasster Wunsch');
  g.wish = { give: { holz: 10 }, given: {}, by: 99, pay: 25 }; g.res.holz = 12; g.taler = 0;
  same(H.deliver(g, 'wish').taler, 25, 'Lohn'); same(g.wishes, 1, 'Wünsche');
  // Ereignisse: alle einmal beantworten
  g.event = { type: 'haendler', offers: [{ give: { taler: 5 }, get: { brot: 3 } }] }; g.res.brot = 0;
  same(H.answerEvent(g, 0), null, 'Tausch'); same(g.res.brot, 3, 'Ware vom Händler');
  if (!H.answerEvent(g, 0)) fail('Angebot zweimal');
  g.event = { type: 'raeuber', limit: 10, pay: 5 }; g.res.holz = 30;
  same(H.endDay(g).stolen.holz, 10, 'gestohlen');
  // Träger einsetzen: drei Leute, danach trägt einer
  g = neu(); g.special = true;
  const forest = Object.keys(g.grid).find(k => g.grid[k].res === 'holz');
  for (const f of g.folk) H.setJob(g, f, 'both', forest, 'store');
  same(H.bestTeam(g), forest, 'bestes Feld für einen Träger');
  same(H.makeTeam(g, forest), null, 'Träger einsetzen');
  same(g.folk.map(f => f.job).sort().join(), 'carry,work,work', 'Aufgaben mit Träger');
  same(H.bestTeam(g), null, 'kein zweiter Träger');
  // Freie Leute verteilen
  g = neu(); H.autoAssign(g);
  same(H.freePeople(g), 0, 'alle haben Arbeit');
  werkRules();
  folkRules();
  wegRules();
  lagerRules(); flussRules();
  bachRules();
}
// Laufwege im Bild: Niemand läuft durch ein Haus, und wo eine Straße liegt, läuft man auf der Straße
function wegRules() {
  const g = neu(); g.grid = { '5,6': { type: 'settlement' }, '9,6': { type: 'settlement' } };
  for (const x of [6, 7, 8]) g.grid[`${x},6`] = { type: 'road' };
  g.grid['7,5'] = { type: 'land', res: 'holz', out: {} }; g.grid['7,3'] = { type: 'road' }; g.rev++;
  const p = H.pathOf(g, '5,6', '9,6');
  if (p.slice(1, -1).some(([, y]) => y !== 6)) fail('Neben der Straße gelaufen');
  if (!(p[0][1] > 6 && p[0][1] < 6.5)) fail('Der Weg beginnt nicht an der Haustür');
  same(p[p.length - 1][2], 2, 'halbe Zeit auf der Straße');
  same(JSON.stringify(H.pathOf(g, '9,6', '5,6').map(q => q[0])), JSON.stringify(p.map(q => q[0]).reverse()), 'Rückweg');
  // Eine Straße mit Ecke: lieber außen herum auf der Straße als quer über die Wiese
  g.grid = { '2,2': { type: 'settlement' }, '3,2': { type: 'road' }, '4,2': { type: 'road' }, '5,2': { type: 'road' }, '5,3': { type: 'road' }, '5,4': { type: 'road' }, '5,5': { type: 'settlement' } }; g.rev++;
  if (!H.pathOf(g, '2,2', '5,5').some(([x, y]) => x === 5 && y === 2)) fail('Abkürzung über die Wiese statt Straße');
  // Um ein Haus herum statt hindurch, auch nach dem Zufall gebaut
  for (let i = 0; i < 60; i++) {
    g.grid = {}; let n = i * 7919 + 13;
    for (let j = 0; j < 40; j++) { n = (n * 48271) % 2147483647; const k = H.key(n % OPEN, (n >> 8) % OPEN); g.grid[k] = j % 3 ? { type: 'land', res: 'holz', out: {} } : { type: 'road' }; }
    const ks = Object.keys(g.grid).filter(k => g.grid[k].type === 'land'); g.grid[ks[0]] = { type: 'settlement' }; g.rev++;
    for (const a of ks.slice(1, 8)) {
      const q = H.pathOf(g, a, ks[0]);
      if (q.slice(1, -1).some(([x, y]) => ![a, ks[0]].includes(H.key(x, y)) && g.grid[H.key(x, y)] && g.grid[H.key(x, y)].type !== 'road')) fail(`mitten durch ein Haus: ${a} nach ${ks[0]}`);
      for (let j = 2; j < q.length - 1; j++) if (Math.max(Math.abs(q[j][0] - q[j - 1][0]), Math.abs(q[j][1] - q[j - 1][1])) !== 0.5) fail('Lücke im Weg');
      if (q[1][1] < q[0][1] - 0.2 && q[1][0] === q[0][0]) fail('durch die Rückwand');
    }
  }
  if (!H.trailsOf(g).length) fail('keine Trampelpfade');
  if (H.pathOf(neu(), H.GATE, '5,6')[0][0] !== -0.5) fail('Neue Einwohner kommen nicht über die Brücke');
}
// Flussbau: graben, zuschütten, Brücken, und die Flöße fahren von selbst
// Abgegeben wird nur im Lager, in Siedlungen wird gewohnt
function lagerRules() {
  let g = neu(); same(g.grid['5,5']?.id, 'lager', 'Lager am Anfang'); same(H.cap(g), 50, 'Platz am Anfang'); same(H.storeNear(g, '4,5'), '5,5', 'Wald gibt im Lager ab'); same(H.asStore(g, '5,6'), '5,6', 'Siedlung ist kein Lager');
  same(H.removeGain(g, 5, 5), null, 'das letzte Lager bleibt'); same(typeof H.remove(g, 5, 5), 'string', 'das letzte Lager abreißen');
  Object.assign(g, { taler: 500, earned: 500 }); g.res.holz = g.res.lehm = 50; same(H.canPlace(g, SHOP[0], 7, 6), false, 'Feld nur an der Siedlung'); same(H.canPlace(g, SHOP.find(i => i.id === 'lager'), 7, 6), true, 'Lager auch an der Straße'); same(H.buy(g, 'lager', 4, 6), null, 'zweites Lager'); same(H.cap(g), 100, 'zwei Lager'); g.grid['4,6'].heute = null; if (!H.removeGain(g, 5, 5)) fail('bei zwei Lagern darf eins weg');
  // Alle Körbe kommen dort an, keiner in der Siedlung
  g = neu(); H.setJob(g, g.folk[1], 'both', '4,5', 'store'); g.clock = 120; let n = 0; for (let i = 0; i < 600; i++) for (const o of H.tick(g, 1)) { n++; if (H.key(o.x, o.y) !== '5,5') fail(`Korb landet bei ${o.x},${o.y}`); } if (n < 2) fail('kein Korb im Lager');
  // Altes Tal: gleich viel Platz, ein geschenktes Lager, alle arbeiten weiter
  const alt = ohne(); alt.v = 13; alt.day = 9; delete alt.tech.lager; alt.grid['9,6'] = { type: 'settlement' }; alt.grid['4,7'] = { type: 'building', id: 'lager', lvl: 2 }; alt.res.holz = 140; const c0 = H.cap(alt), jobs = alt.folk.map(f => f.job).join(), m = H.loadable(JSON.parse(JSON.stringify(alt)));
  same(m.v, H.HOF_VERSION, 'Fassung 14'); same(m.news, 14, 'Neuigkeiten 14'); same(H.cap(m), c0, 'gleich viel Platz'); same(m.res.holz, 140, 'nichts verloren'); same(m.folk.map(f => f.job).join(), jobs, 'Aufgaben bleiben'); same(Object.values(m.grid).filter(c => c.id === 'lager').length, 2, 'ein Lager geschenkt');
}
function flussRules() {
  const D = H.DIG, F = H.SOURCE, frisch = () => { const g = Object.assign(ohne(), { earned: 1000, taler: 0 }); g.tech.fluss = true; return g; };
  if (!H.dig(Object.assign(neu(), { taler: 999, earned: 5000 }), F, ['0,2'])) fail('großer Fluss, bevor er erforscht ist');
  let g = frisch(); g.taler = 200; g.res.holz = 10;
  // Anfang nur am großen Fluss, nicht unter der Brücke, nicht durch Häuser
  if (!H.dig(g, F, ['3,3']) || !H.dig(g, F, ['0,6']) || !H.dig(g, F, ['0,5', '1,5', '2,5', '3,5', '4,5'])) fail('Fluss an der falschen Stelle');
  same(H.dig(g, F, ['0,7', '1,7', '2,7', '3,7', '4,7', '5,7']), null, 'Graben'); same(g.taler, 200 - 6 * D - 15, 'Preis fürs Graben'); same(H.digNext(g), D + 6, 'das nächste Feld kostet mehr');
  if (H.waterMap(g).wet.length || H.atWater(g, '5,6')) fail('Wasser schon vor dem Morgen');
  H.endDay(g); same(H.atWater(g, '5,6'), true, 'Steg an der Siedlung'); same(H.canPlace(g, SHOP[0], 5, 7), false, 'Bauen im Fluss');
  // Mit der Strömung geht es, dagegen nicht
  g.grid['3,6'] = { type: 'land', res: 'holz', out: {} }; g.rev++;
  same(H.floatWay(g, '3,6', '5,6')?.join(' '), '3,7 4,7 5,7', 'mit der Strömung'); same(H.floatWay(g, '5,6', '3,6'), null, 'gegen die Strömung');
  // Einer arbeitet am Wasser und trägt nichts: Alles kommt mit dem Floß an
  for (const f of g.folk) H.setJob(g, f, null);
  H.setJob(g, g.folk[0], 'both', '3,6', 'store'); const w0 = g.res.holz, m0 = g.made.holz;
  while (g.clock < WORK_TO) { H.tick(g, 5); if (H.whereIs(g.folk[0]).from) fail('trägt selbst, obwohl der Fluss da ist'); }
  const dry = neu(); dry.grid['3,6'] = { type: 'land', res: 'holz', out: {} }; dry.rev++; for (const f of dry.folk) H.setJob(dry, f, null); H.setJob(dry, dry.folk[0], 'both', '3,6', 'store'); day(dry);
  if (!(g.made.holz - m0 > dry.made.holz * 1.3)) fail(`Fluss hilft nicht: ${g.made.holz - m0} statt ${dry.made.holz}`);
  while (g.clock < 900) H.tick(g, 5);
  H.endDay(g); same(g.res.holz + (g.grid['3,6'].out.holz || 0), w0 + g.made.holz - m0, 'nichts geht verloren'); if (!g.geflossen) fail('nichts geflossen');
  // Zuschütten nur vom Ende her, die Hälfte kommt zurück
  if (!H.fillIn(g, '3,7')) fail('in der Mitte zugeschüttet'); const t0 = g.taler; same(H.fillIn(g, '5,7'), null, 'Zuschütten'); same(g.taler, t0 + Math.floor((D + 5) / 2), 'halber Preis zurück');
  // Rohstoff fährt direkt in die Werkstatt weiter unten, das Fertige weiter zum Ort. Eine Siedlung oben schickt Zutaten hinunter.
  g = frisch(); g.special = true; g.taler = 500; g.grid = { '1,6': { type: 'building', id: 'lager', lvl: 1 }, '3,8': { type: 'land', res: 'holz', out: {} }, '4,6': { type: 'building', id: 'saegewerk', lvl: 1, in: {}, out: {}, make: 0 }, '6,8': { type: 'building', id: 'lager', lvl: 1 } }; g.rev++;
  for (const f of g.folk) H.setJob(g, f, null);
  same(H.dig(g, F, ['0,7', '1,7', '2,7', '3,7', '4,7', '5,7', '6,7']), null, 'Graben'); g.res.holz = H.cap(g); H.endDay(g);
  H.setJob(g, g.folk[0], 'both', '3,8', 'store'); H.setJob(g, g.folk[1], 'both', '4,6', 'store');
  let up = false, over = false;
  while (g.clock < WORK_TO) { H.tick(g, 5); if (g.clock === 300) g.res.holz = 0; for (const r of g.floss) { if (r.a === '1,6' && r.b === '4,6') up = true; if (r.a === '3,8' && r.b === '4,6') over = true; } if (g.clock < 300 && H.whereIs(g.folk[1]).from) fail('Säger läuft'); }
  if (!up || !over || !g.made.bretter || !g.res.bretter) fail(`Kette am Fluss: ${up} ${over} ${g.made.bretter} ${g.res.bretter}`);
  // Über eine Straße kommt von selbst eine Brücke, am Ende muss es weitergehen
  g = frisch(); g.taler = 200; g.res.holz = 10; g.grid['2,7'] = { type: 'road' }; g.grid['2,8'] = { type: 'road' }; g.rev++;
  if (!H.dig(g, F, ['0,7', '1,7', '2,7'])) fail('Fluss endet unter der Brücke');
  same(H.dig(g, F, ['0,7', '1,7', '2,7', '3,7']), null, 'Graben unter der Straße'); same(g.grid['2,7'].bridge, 'v', 'Brücke'); same(g.res.holz, 5, 'Holz für die Brücke');
  if (!H.dig(g, '1,7', ['1,8', '2,8'])) fail('Fluss läuft an der Straße entlang'); H.endDay(g);
  same(H.isRoad(g.grid['2,7']), true, 'Brücke ist Straße'); H.fillIn(g, '3,7'); H.fillIn(g, '2,7'); same(g.grid['2,7'].type, 'road', 'Straße wieder da');
  // Eine Brücke nachträglich: nur, wo der Fluss gerade fließt
  g.res.holz = 0; same(H.buildBridge(g, '1,7'), 'Dafür reicht es noch nicht.', 'Brücke ohne Holz'); g.res.holz = 5; same(H.buildBridge(g, '1,7'), null, 'Brücke bauen'); if (!H.buildBridge(g, '1,7')) fail('zwei Brücken übereinander');
  // Wege im Bild: über die Brücke, nicht durchs Wasser
  g = frisch(); g.taler = 900; g.res.holz = 50; H.dig(g, F, Array.from({ length: OPEN }, (_, x) => `${x},8`)); g.grid['5,10'] = { type: 'land', res: 'holz', out: {} }; g.grid['3,8'].bridge = 'v'; H.endDay(g);
  if (!H.pathOf(g, '5,10', '5,6').some(([x, y]) => x === 3 && y === 8)) fail('läuft durchs Wasser statt über die Brücke');
  delete g.grid['3,8'].bridge; g.rev++; if (H.pathOf(g, '5,10', '5,6').length < 3 || !(H.distance(g, '5,10', 'store') >= 4)) fail('ohne Brücke geht es nur langsam durchs Wasser');
  // Fassung 8 -> 9
  const v8 = JSON.parse(JSON.stringify(neu())); v8.v = 8; v8.day = 40; delete v8.floss; delete v8.geflossen; v8.goal = GOALS.filter(o => (o.since || 0) < 9).findIndex(o => o.id === 'tool');
  const n9 = H.loadable(v8); same(n9.news, 9, 'Neuigkeiten'); same(n9.floss.length, 0, 'Flöße'); same(H.currentGoal(n9).id, 'river', 'neues Ziel'); if (!n9.doneGoals.includes('skill') || n9.doneGoals.includes('tool')) fail('Ziele nach der Umwandlung');
}
// Bäche zwischen den Feldern, kleine Kähne, Wasserräder und was sie antreiben
function bachRules() {
  const F = H.SOURCE, lauf = (y, n) => Array.from({ length: n }, (_, x) => H.bachKey(x, y)), nass = g => { for (const c of [...Object.values(g.bach), ...Object.values(g.grid)]) delete c.neu; g.rev++; };
  const frisch = () => Object.assign(ohne(), { earned: 1000, taler: 500, day: 2 });
  if (!H.dig(Object.assign(neu(), { taler: 99 }), F, ['b0,5'], 'bach')) fail('Bach vor den ersten 100 Talern');
  let g = frisch();
  // Nur vom Strom aus, am Stück, und er nimmt keinen Platz weg
  if (!H.dig(g, F, ['b3,3'], 'bach') || !H.dig(g, F, ['b0,5', 'b2,5'], 'bach') || !H.dig(g, F, ['b0,13'], 'bach')) fail('Bach an der falschen Stelle');
  const free = H.targets(g, SHOP[0]).length;
  same(H.dig(g, F, lauf(5, 7), 'bach'), null, 'Bach graben'); same(g.taler, 500 - Array.from({ length: 7 }, (_, i) => Math.floor(BACH + BACH_MORE * i)).reduce((a, b) => a + b, 0), 'Preis für den Bach');
  same(H.targets(g, SHOP[0]).length, free, 'Bauplätze neben dem Bach bleiben gleich'); same(H.waterMap(g).wet.length, 0, 'noch trocken');
  const r0 = H.endDay(g); same(r0.dug, 7, 'Wasser am Morgen'); same(H.atWater(g, '4,5') && H.atWater(g, '5,6') && H.atWater(g, '6,5'), true, 'Stege am Bach');
  same(H.floatWay(g, '4,5', '5,6')?.join(' '), 'b4,5 b5,5', 'mit dem Bach'); same(H.floatWay(g, '5,6', '4,5'), null, 'gegen den Bach');
  // Auf einen Kahn passen höchstens zwei Körbe, auch nach der Weggabelung „Große Flöße“
  const way = H.floatWay(g, '4,5', '5,6'); same(H.raftSize(g, way), BACH_RAFT, 'Kahn'); same(H.raftSize(g, ['1,1']), RAFT, 'Floß'); g.wahl.weg = 1; same(H.raftSize(g, way), BACH_RAFT, 'Kahn nach der Weggabelung'); same(H.raftSize(g, ['1,1']), FORK_RAFT, 'großes Floß'); delete g.wahl.weg;
  for (const f of g.folk) H.setJob(g, f, null); H.setJob(g, g.folk[0], 'both', '4,5', 'store'); g.grid['4,5'].out = { holz: H.stackCap(g, '4,5') }; g.res.holz = 0;
  const pile = H.basketSize(g, '4,5'); let kahn = 0;
  while (g.clock < WORK_TO) { H.tick(g, 5); for (const r of g.floss) { kahn++; if (!r.klein || r.n > BACH_RAFT * pile) fail(`Kahn mit ${r.n} Stück (Korb ${pile})`); } }
  if (!kahn || !g.res.holz) fail('kein Kahn gefahren');
  // Über den Bach kommen von selbst kleine Stege, und niemand watet
  if (!H.planksOf(g).length) fail('kein Steg über den Bach'); const p = H.pathOf(g, '4,5', '5,6'); if (p.some(([x, y], i) => i && y === 5.5 && p[i - 1][1] === 5.5)) fail('läuft im Bach entlang');
  // Zuschütten vom Ende her, und der Winter macht alles zu
  if (!H.fillIn(g, 'b3,5')) fail('Bach in der Mitte zugeschüttet'); const t0 = g.taler, c6 = g.bach['b6,5'].t; same(H.fillIn(g, 'b6,5'), null, 'Bach zuschütten'); same(g.taler, t0 + Math.floor(c6 / 2), 'halber Preis zurück');
  same(H.fillSpots(g).join(), 'b5,5', 'nächstes Ende'); g.day = SEASON_DAYS * 3 + 2; g.rev++; same(H.wheelAt(g, '4,5'), false, 'Winter'); g.floss = []; g.clock = 60; H.tick(g, 60); same(g.floss.length, 0, 'im Winter fährt nichts');
  // Bach und großer Fluss: Der Bach darf abzweigen, aber nicht kreuzen. Der Fluss darf auch nicht durch einen Bach.
  g = frisch(); g.tech.fluss = true; g.grid['3,3'] = { type: 'settlement' }; g.rev++;
  same(H.dig(g, F, ['0,8', '1,8', '2,8', '3,8']), null, 'großer Fluss'); same(H.dig(g, '2,8', ['b2,7', 'b2,6', 'b2,5'], 'bach'), null, 'Abzweig'); if (!H.dig(g, 'b2,5', ['b1,5', 'b1,6', 'b1,7', 'b1,8'], 'bach')) fail('Bach quer durch den Fluss');
  if (!H.digReason(g, '3,7', '2,7')) fail('Fluss ohne Anfang'); g.grid['2,7'] = { type: 'water', up: '2,8' }; g.rev++; if (!H.digReason(g, '3,7', '2,7')) fail('Fluss quer durch den Bach'); delete g.grid['2,7'];
  nass(g); g.grid['1,9'] = { type: 'land', res: 'holz', out: {} }; g.grid['3,6'] = { type: 'building', id: 'lager', lvl: 1 }; g.rev++;
  same(H.floatWay(g, '1,9', '3,6')?.join(' '), '1,8 2,8 b2,7 b2,6 b2,5', 'vom Fluss in den Bach'); same(H.raftSize(g, H.floatWay(g, '1,9', '3,6')), BACH_RAFT, 'am Ende ein Bach: Kahn'); same(H.fillIn(g, '2,8'), 'Schütte den Fluss vom Ende her zu.', 'Abzweig hält das Feld fest');
  // Ohne Siedlung daneben: bauen nur am großen Fluss
  g = frisch(); g.tech.fluss = true; H.dig(g, F, lauf(10, 3), 'bach'); H.dig(g, F, ['0,1', '1,1']); nass(g); same(H.canPlace(g, SHOP[0], 1, 10), false, 'kein Bauplatz am Bach'); same(H.canPlace(g, SHOP[0], 1, 2), true, 'Bauplatz am großen Fluss');
  // Wasserrad: nur am großen Fluss, nur mit Wasser, kostet etwas und treibt alles rundherum an
  g = frisch(); same(H.buildWheel(g, '1,8'), 'Noch nicht freigeschaltet.', 'Wasserrad zu früh'); g.tech.fluss = g.tech.wasserrad = true; g.taler = 5000; Object.assign(g.res, { bretter: 20, eisen: 15, ziegel: 30, baustoff: 10 }); H.dig(g, F, ['0,8', '1,8', '2,8', '3,8']);
  if (!H.buildWheel(g, '2,8')) fail('Wasserrad ohne Wasser'); nass(g); if (!H.buildWheel(g, '4,5')) fail('Wasserrad auf der Wiese');
  const H0 = { type: 'building', lvl: 1, in: {}, out: {}, make: 0 }; g.grid['3,7'] = { ...H0, id: 'saegewerk' }; g.grid['1,7'] = { ...H0, id: 'baeckerei' }; g.rev++; same(H.wheelAt(g, '3,7'), false, 'ohne Rad'); const sh = SHOP.find(i => i.id === 'hammerwerk'); same(H.canPlace(g, sh, 1, 9), false, 'Hammerwerk ohne Rad');
  const t1 = g.taler; same(H.buildWheel(g, '2,8'), null, 'Wasserrad bauen'); same(g.taler, t1 - WHEEL_COST.taler, 'Preis'); same(g.res.bretter, 0, 'Bretter fürs Rad'); if (!H.buildWheel(g, '2,8') || !H.buildBridge(g, '2,8')) fail('zwei Dinge auf einem Feld');
  same(H.wheelDrives(g, '2,8').join(), '3,7', 'treibt an'); same(H.placeTempo(g, '3,7').find(t => t[0] === 'Wasserrad')?.[1], WHEEL, 'Sägewerk ist schneller'); same(H.placeTempo(g, '1,7').some(t => t[0] === 'Wasserrad' && t[1]), false, 'Bäckerei braucht kein Rad');
  g.tech.hammerwerk = true; same(H.canPlace(g, sh, 1, 9), true, 'Hammerwerk am Rad'); same(H.canPlace(g, sh, 5, 7), false, 'Hammerwerk zu weit weg'); same(H.buy(g, 'hammerwerk', 1, 9), null, 'Hammerwerk'); for (const f of g.folk) H.setJob(g, f, null);
  g.res.eisen = 40; g.res.kohle = 40; H.setJob(g, g.folk[0], 'both', '1,9', 'store'); day(g); if (!g.made.feinstahl) fail('kein Stahl');
  // Im Winter wird von Hand gedreht, ohne Rad steht alles still
  const d0 = g.day, fast = H.tempo(g, g.folk[0]); g.day = SEASON_DAYS * 3 + 2; same(Math.round(H.tempo(g, g.folk[0]) * 2), Math.round(fast), 'halbes Tempo im Winter'); g.day = d0; if (!H.fillIn(g, '3,8') && !H.fillIn(g, '2,8')) fail('Fluss mit Rad zugeschüttet');
  same(H.removeWheel(g, '2,8'), null, 'Rad abbauen'); H.endDay(g); g.res.getreide = 40; g.res.eisen = 40; const m0 = g.made.feinstahl; for (const f of g.folk) H.setJob(g, f, null); g.grid['1,9'].out = {}; H.setJob(g, g.folk[0], 'both', '1,9', 'store'); H.tick(g, 300); same(g.made.feinstahl, m0, 'ohne Rad'); same(g.folk[0].why, 'rad', 'Grund'); same(H.problems(g).some(p => p.why === 'rad' && p.k === '1,9'), true, 'Hinweis');
  // Das beste Werkzeug zuerst, und Seife fürs Badhaus (1 für je 5 Einwohner)
  g = frisch(); g.res.stahlw = 1; g.res.holzw = 5; H.endDay(g); same(g.folk.filter(f => f.tool?.k === 'stahlw').length, 1, 'Stahlwerkzeug'); same(TOOLS[0], 'stahlw', 'Reihenfolge');
  g = frisch(); g.grid['4,6'] = { ...H0, id: 'badhaus', lvl: 2 }; g.rev++; g.res.getreide = 40; g.res.seife = 3; const b0 = H.tempo(g, g.folk[0]), n = Math.ceil(g.folk.length / SEIFE_FOR); let r = H.endDay(g); same(r.seife, n, 'Seife verbraucht'); same(g.res.seife, 3 - n, 'Seife im Vorrat'); same(H.tempoAll(g).find(t => t[0] === 'Seife im Badhaus')[1], SEIFE_TEMPO * 2, 'sauberer'); g.res.seife = 0; H.endDay(g); same(g.seife, false, 'ohne Seife'); if (!b0) fail('Tempo');
  // Alte Fassung 12: Flüsse bleiben und dürfen weitergehen, Mühlen am Wasser bekommen ein Rad geschenkt
  const v12 = JSON.parse(JSON.stringify(frisch())); v12.v = 12; v12.day = 40; delete v12.bach; delete v12.seife; for (const q of ['oel', 'seife', 'stahlw', 'feinstahl']) for (const m of ['res', 'cart', 'made']) delete v12[m][q];
  v12.grid['0,8'] = { type: 'water', up: F }; v12.grid['1,8'] = { type: 'water', up: '0,8' }; v12.grid['1,7'] = { ...H0, id: 'muehle' }; v12.grid['1,9'] = { ...H0, id: 'saegewerk' };
  const n13 = H.loadable(v12); same(n13.v, H.HOF_VERSION, 'Fassung 13'); same(n13.news, 13, 'Neuigkeiten 13'); same(n13.grid['1,8'].rad, true, 'geschenktes Rad'); same(!!n13.grid['0,8'].rad, false, 'nur eins'); same(H.wheelAt(n13, '1,7') && H.wheelAt(n13, '1,9'), true, 'beide angetrieben'); same(H.unlocked(n13, SHOP.find(i => i.id === 'fluss')), true, 'Fluss bleibt'); same(n13.res.seife, 0, 'neue Waren 13'); same(JSON.stringify(n13.bach), '{}', 'Bäche');
  const v12b = JSON.parse(JSON.stringify(neu())); v12b.v = 12; delete v12b.bach; same(H.unlocked(H.loadable(v12b), SHOP.find(i => i.id === 'fluss')), false, 'Fluss erst erforschen');
}
// Leute: Berufe, Stufen, Fähigkeiten, Eigenschaften, Meister und Lehrlinge, Verteilen nach Können
function folkRules() {
  const F = '6,5', W = '4,5', L = XP_LEVELS;
  const neuS = () => { const g = neu(); g.special = true; g.res.getreide = 50; H.setJob(g, g.folk[0], null); return g; };
  // Jede Werkstatt und jede Landschaft hat einen Beruf, jeder Beruf hat vier Fähigkeiten
  for (const id of Object.keys(RECIPES)) if (!CRAFTS.includes(TRADE[id])) fail(`${id} hat keinen Beruf`);
  for (const r of RES) if (!KINDS.includes(r)) fail(`${r} hat keinen Beruf`);
  for (const k of KINDS) if (SKILLS[k]?.length !== 2 || SKILLS[k].some(t => t.length !== 2 || t.some(s => !s.name || !s.text)) || !KIND_NAME[k]) fail(`Fähigkeiten für ${k}`);
  // Stufen: ein Arbeitstag gibt 600 Minuten, jede Stufe macht schneller, ganz oben 40 %
  let g = neuS(), f = g.folk[0];
  H.setJob(g, f, 'work', W); const t0 = H.tempo(g, f);
  while (g.clock < WORK_TO) { H.tick(g, 1); g.grid[W].out = {}; }
  same(f.xp.holz, WORK_TO - WORK_FROM, 'Erfahrung nach einem Tag'); same(H.levelIn(f, 'holz'), 1, 'Stufe nach einem Tag');
  same(H.tempo(g, f), t0 + LEVEL_TEMPO, 'Tempo auf Stufe 1');
  f.xp.holz = L[9]; same(H.levelIn(f, 'holz'), 10, 'höchste Stufe'); same(H.tempo(g, f), t0 + 40, 'Tempo auf Stufe 10'); if (!H.isMaster(f, 'holz')) fail('kein Meister');
  // Talent: beginnt weiter oben und lernt schneller. Schlaukopf und Lehrling neben einem Meister auch. Der Meister selbst nicht.
  g = neuS(); const [a, b, c] = g.folk; for (const o of [a, b, c]) H.setJob(g, o, 'work', W);
  same(H.learnRate(g, a), 1, 'normales Lernen'); a.talent = 'holz'; same(H.learnRate(g, a), TALENT_LEARN, 'Lernen mit Talent'); a.trait = 'schlau'; same(H.learnRate(g, a), TALENT_LEARN * 1.5, 'Schlaukopf');
  a.talent = a.trait = null; c.xp.holz = L[9]; same(H.learnRate(g, a), MASTER_LEARN, 'Lehrling beim Meister'); same(H.learnRate(g, c), 1, 'Meister lernt normal');
  H.setJob(g, c, 'work', F); same(H.learnRate(g, a), 1, 'Meister woanders');
  const id = g.nextId; for (let i = 0; i < 5 && g.nextId === id; i++) { g.res.getreide = 50; H.endDay(g); } const neuling = g.folk.find(o => o.id === id);
  if (!neuling || H.levelIn(neuling, neuling.talent) !== TALENT_START || !TRAITS[neuling.trait]) fail('Neue Einwohner ohne Talent oder Eigenschaft');
  // Fähigkeiten aussuchen: erst ab der Stufe, tauschen kostet Taler
  g = neuS(); f = g.folk[0]; H.setJob(g, f, 'work', W); f.xp.holz = L[4] - 1; g.taler = 0;
  if (!H.pickSkill(g, f, 'holz', 0, 0) || H.openPicks(f).length) fail('Fähigkeit vor Stufe 5');
  H.tick(g, WORK_FROM + 5); same(H.openPicks(f).length, 1, 'eine offene Wahl'); same(H.endDay(g).grown.map(e => e.kind + e.lvl).join(), 'holz5', 'Nacht-Bericht');
  same(H.pickSkill(g, f, 'holz', 0, 0), null, 'Fähigkeit wählen'); same(H.allPicks(g).length, 0, 'nichts mehr offen'); if (!H.pickSkill(g, f, 'holz', 0, 1)) fail('Umlernen ohne Taler');
  g.taler = RELEARN; same(H.pickSkill(g, f, 'holz', 0, 1), null, 'Umlernen'); same(g.taler, 0, 'Umlernen kostet'); if (!H.pickSkill(g, f, 'holz', 1, 0)) fail('zweite Fähigkeit zu früh');
  // Ein Tag Arbeit mit und ohne Fähigkeit oder Eigenschaft. Gibt das Tal danach zurück.
  const run = (kind, skill, trait, day0 = 1, set = () => {}) => {
    const g = neuS(), f = g.folk[0], k = kind === 'getreide' ? F : W; g.day = day0; g.schatz = 10; g.trend = ['holz'];
    if (CRAFTS.includes(kind)) { g.grid[W] = { type: 'building', id: Object.keys(TRADE).find(i => TRADE[i] === kind), lvl: 1, in: {}, out: {}, make: 0 }; for (const z of Object.keys(RECIPES[g.grid[W].id][0].in)) g.grid[W].in[z] = 900; g.rev++; }
    f.skill = { [kind]: skill }; f.trait = trait; H.setJob(g, f, 'work', k); set(g, f);
    for (let i = 0; i < 8; i++) { g.clock = 0; while (g.clock < WORK_TO) { H.tick(g, 1); if (kind !== 'x') g.grid[k].out = {}; } f.xp = {}; }
    const c = g.grid[k], out = c.type === 'land' ? H.cropOf(c) : H.recipe(c).out;
    return { g, f, n: g.made[out], used: c.in ? 900 * Object.keys(c.in).length - Object.values(c.in).reduce((x, y) => x + y, 0) : 0, q: H.gueteOf(g, out) };
  };
  const about = (x, y, what) => { if (Math.abs(x / y - 1) > 0.05) fail(`${what}: ${x} statt etwa ${y}`); };
  const n0 = run('holz', [null, null], null).n;
  about(run('holz', [0, null], null).n, n0 * 1.125, 'jeder achte Korb doppelt'); about(run('holz', [null, null], 'glueck').n, n0 * 1.1, 'Glückspilz');
  same(run('holz', [1, null], null).g.made.getreide, Math.floor(n0 / H.basket(neu(), 4, 5) / 2), 'Beeren'); if (!run('erz', [1, null], null, 1, g => { g.grid[W].res = 'erz'; }).g.made.edel) fail('keine Edelsteine gefunden');
  same(run('getreide', [0, null], null, 22).n, 0, 'Acker im Winter'); if (!run('getreide', [1, null], null, 22).n) fail('Winterkorn ohne Wirkung');
  const m0 = run('schreiner', [null, null], null), m1 = run('schreiner', [0, null], null), m2 = run('schreiner', [1, null], null), m3 = run('schreiner', [null, 0], null);
  same(m1.n, m0.n, 'gleich viele Bretter'); about(m1.used, m0.used * 5 / 6, 'Sparsame Säge'); same(m2.q - m0.q, 15, 'Glatter Hobel'); about(m3.n, m0.n * 7 / 6, 'Serienbau'); same(m3.used, m0.used, 'Serienbau braucht nicht mehr');
  if (!(run('schreiner', [null, null], 'genau').q > m0.q)) fail('Sehr genau ohne Wirkung');
  // Vorarbeiter: alle am selben Ort werden schneller, es zählt nur der Beste
  g = neuS(); for (const o of g.folk) H.setJob(g, o, 'work', W); const v0 = H.tempo(g, g.folk[1]); g.folk[0].trait = 'gesellig'; same(H.tempo(g, g.folk[1]), v0 + 5, 'Gesellig');
  g.folk[0].skill = { holz: [null, 1] }; same(H.tempo(g, g.folk[1]), v0 + 10, 'Vorarbeiter'); same(H.tempo(g, g.folk[0]), v0 + 10, 'auch für sich selbst'); H.setJob(g, g.folk[0], 'work', F); same(H.tempo(g, g.folk[1]), v0, 'Vorarbeiter weg');
  // Träger: mehr Körbe, schneller zu Fuß
  g = neuS(); f = g.folk[0]; H.setJob(g, f, 'carry', W, 'store'); f.skill = { carry: [0, 0] }; same(H.carry(g, f), CARRY + 5, 'Körbe'); f.skill = { carry: [1, 1] }; same(H.carry(g, f), CARRY, 'Körbe'); about(H.walkMin(g, f), WALK / 1.58, 'Weg');
  H.setJob(g, f, 'work', W); same(H.walkMin(g, f), WALK, 'Weg im anderen Beruf');
  // Eigenschaften: Arbeitszeit, Essen, Werkzeug
  g = neuS(); f = g.folk[0]; H.setJob(g, f, 'work', W); g.clock = 0; f.trait = 'frueh'; H.tick(g, WORK_FROM); same(f.xp.holz, 60, 'Frühaufsteher'); same(H.working(g), true, 'Arbeitszeit'); g.clock = 60; same(H.working(g), false, 'noch keine Arbeitszeit'); same(H.working(g, f), true, 'Frühaufsteher arbeitet schon');
  f.xp = {}; g.clock = 0; f.trait = 'lang'; H.tick(g, WORK_FROM + 60); same(f.xp.holz || 0, 0, 'Langschläfer');
  g = neuS(); g.folk[0].trait = 'vielfrass'; same(H.planMeals(g).use.getreide, 4, 'Vielfraß'); same(H.eatNeed(g), 4, 'Bedarf'); g.res.getreide = 3; same(H.planMeals(g).hungry, 1, 'nicht genug für alle');
  g = neuS(); g.folk[0].trait = 'genuegsam'; let ate = 0; for (let i = 0; i < 4; i++) { ate += H.planMeals(g).use.getreide; same(H.planMeals(g).hungry, 0, 'satt'); g.day++; } same(ate, 10, 'Genügsam');
  g = neuS(); f = g.folk[0]; f.trait = 'ordentlich'; H.setJob(g, f, 'both', W, 'store'); f.tool = { k: 'eisenw', d: 3 }; for (let i = 0; i < 5; i++) { g.res.getreide = 50; H.endDay(g); if (!f.tool) fail('ordentliches Werkzeug hält nicht länger'); }
  // Automatisch aussuchen, und einer am Ort führt die anderen an
  g = neuS(); g.autoSkill = true; for (const o of g.folk) { H.setJob(g, o, 'work', W); o.xp = { holz: L[9] - 1 }; }
  H.tick(g, WORK_FROM + 5); same(H.allPicks(g).length, 0, 'alles ausgesucht'); same(g.folk.filter(o => o.skill.holz[1] === 1).length, 1, 'genau ein Vorarbeiter');
  // Nach Können verteilen: Jeder kommt dorthin, wo er hingehört. Die Aufgaben bleiben gleich, ein zweites Mal ändert nichts.
  g = neuS(); const [p, q, r] = g.folk; H.setJob(g, p, 'both', F, 'store'); H.setJob(g, q, 'work', W); H.setJob(g, r, 'carry', W, 'store'); r.wagen = true;
  p.xp = { carry: L[8] }; q.xp = { getreide: L[8] }; r.xp = { holz: L[8] };
  same(H.sortFolk(g).moved.length, 3, 'drei tauschen'); same([p.job, q.at, r.at].join(), `carry,${F},${W}`, 'Können passt zur Arbeit'); same([p.wagen, r.wagen].join(), 'true,false', 'Kutsche bleibt beim Träger'); same(H.sortFolk(g).moved.length, 0, 'noch einmal ändert nichts');
  H.setJob(g, q, null); H.setWorker(g, 6, 5, 1); same(q.at, F, '„+“ nimmt den Besten');
  // Fassung 7 -> 8: Sterne werden Stufen, „Handwerker“ werden zum Beruf ihrer Werkstatt, geschaffte Ziele bleiben geschafft
  const v7 = JSON.parse(JSON.stringify(neuS())); v7.v = 7; v7.day = 60; v7.goal = 20; delete v7.autoSkill; v7.grid['4,6'] = { type: 'building', id: 'schmiede', lvl: 2, in: {}, out: {}, make: 0 };
  for (const o of v7.folk) { delete o.trait; delete o.skill; delete o.acc; }
  Object.assign(v7.folk[0], { job: 'work', at: '4,6', to: null, s: 'work', here: '4,6', talent: 'werk', xp: { werk: 15500, holz: 700 } }); Object.assign(v7.folk[1], { talent: 'holz', xp: {} }); Object.assign(v7.folk[2], { talent: 'erz', xp: { lehm: 6500 } });
  const n8 = H.loadable(v7), [x, y, z] = n8.folk;
  same(x.talent, 'schmied', 'Talent Handwerker'); same(H.levelIn(x, 'schmied'), 9, 'drei Sterne'); same(H.levelIn(x, 'holz'), 1, 'ein bisschen Holz'); same(H.levelIn(y, 'holz'), 3, 'ein Stern'); same(H.levelIn(z, 'lehm'), 6, 'zwei Sterne'); same(H.levelIn(z, 'erz'), 3, 'Talent ohne Übung');
  if (n8.folk.some(o => !TRAITS[o.trait])) fail('keine Eigenschaft'); same(n8.news, 8, 'Neuigkeiten'); H.pickAll(n8);
  // Die Ziele aus Fassung 9 (Fluss) kommen zuerst, dann die aus Fassung 8, dann geht es weiter, wo man war
  same(H.currentGoal(n8).id, 'river', 'neues Ziel'); n8.earned = 1000; n8.taler = 50; same(H.dig(n8, H.SOURCE, ['b0,2'], 'bach'), null, 'Graben im alten Spielstand'); H.endDay(n8); same(H.checkGoal(n8)?.id, 'river', 'Ziel Fluss'); n8.geflossen = 50; same(H.checkGoal(n8)?.id, 'raft', 'Ziel Floß');
  same(H.currentGoal(n8).id, 'fork', 'neues Ziel Weggabelung'); n8.wahl.weg = 1; same(H.checkGoal(n8)?.id, 'fork', 'Ziel Weggabelung'); same(n8.wissen >= 2, true, 'Wissen für ein Ziel');
  same(H.currentGoal(n8).id, 'skill', 'neues Ziel');
  const reward = H.checkGoal(n8); same(reward?.id, 'skill', 'Ziel geschafft'); same(H.currentGoal(n8).id, 'feast', 'neues Ziel Fest'); n8.feste.best = 2; same(H.checkGoal(n8)?.id, 'feast', 'Ziel Fest'); same(GOALS.findIndex(o => o.id === H.currentGoal(n8).id) >= 20, true, 'danach geht es da weiter, wo man war');
  same(H.loadable(JSON.parse(JSON.stringify(n8))).folk[0].xp.schmied, x.xp.schmied, 'noch einmal laden'); day(n8); H.endDay(n8);
}
// Weiterverarbeitung: Produktionsliste, Stufen, Anbauten, Güte, zweite Ernte, Warenbuch
function werkRules() {
  const mit = (id, lvl = 1, k = '4,6') => {
    const g = neu(); g.special = true; g.earned = 99999; g.taler = 99999;
    for (const t of NODES) if (!H.FORKS[t.id]) g.tech[t.id] = true;
    g.grid[k] = { type: 'building', id, lvl, in: {}, out: {}, make: 0 };
    g.grid['4,7'] = { type: 'building', id: 'lager', lvl: 5 };
    g.rev++;
    H.setJob(g, g.folk[0], null);
    return g;
  };
  const k = '4,6', on = c => H.active(c).map(p => RECIPES[c.id][p.i].out).join();
  // Rezepte gibt es erst ab ihrer Stufe
  let g = mit('tischlerei'), c = g.grid[k];
  same(on(c), 'holzw,moebel', 'Rezepte am Anfang');
  if (!H.planSwitch(g, k, 2)) fail('Fässer auf Stufe 1');
  c.lvl = 3;
  same(H.planSwitch(g, k, 2), null, 'Fässer einschalten');
  H.planUp(g, k, 2); H.planUp(g, k, 2);
  same(on(c), 'fass,holzw,moebel', 'Reihenfolge');
  // Grenze: Erst Fässer bis 25, dann Holzwerkzeug bis 10, dann Möbel ohne Ende
  g.res.bretter = 250; g.res.eisen = 100; g.res.getreide = 250;
  H.setJob(g, g.folk[0], 'both', k, 'store'); H.setJob(g, g.folk[1], 'both', k, 'store');
  for (let i = 0; i < 12; i++) { day(g); H.endDay(g); g.res.getreide = 250; }
  if (g.made.fass < 25 || g.made.fass > 25 + 4 * 6) fail(`Grenze bei Fässern: ${g.made.fass}`);
  if (g.made.holzw < 10 || !g.made.moebel) fail(`Liste geht nicht weiter: ${g.made.holzw} Werkzeug, ${g.made.moebel} Möbel`);
  // Alles erreicht: Pause, aber kein Warnzeichen
  g = mit('koehlerei'); g.grid[k].plan = [{ i: 0, on: true, max: 10 }]; g.res.kohle = 10; g.res.holz = 50;
  H.setJob(g, g.folk[0], 'both', k, 'store'); day(g);
  same(g.folk[0].why, 'genug', 'Pause bei genug Vorrat'); same(H.problems(g).length, 0, 'kein Hinweis bei Pause'); same(g.res.holz, 50, 'Holz bleibt liegen');
  same(H.wareState(g, 'kohle').state, 'genug', 'Warenbuch: genug');
  // Aus eigenem Tuch wird in der Manufaktur gleich ein Teppich, ohne Umweg über den Vorrat
  g = mit('weberei', 3); c = g.grid[k]; H.planSwitch(g, k, 1); H.planUp(g, k, 1);
  c.in = { wolle: 30 }; H.setJob(g, g.folk[0], 'work', k); for (let i = 0; i < 2; i++) { day(g); H.endDay(g); g.res.getreide = 50; }
  if (!g.made.teppich) fail('kein Teppich aus eigenem Tuch');
  // Anbauten: erst ab Stufe 3, das Schwungrad macht schneller, die Sparkammer spart Zutaten
  const run = add => {
    const g = mit('saegewerk', 3); if (add) g.grid[k].add = add;
    g.grid[k].in = { holz: 900 }; H.setJob(g, g.folk[0], 'work', k);
    for (let i = 0; i < 60; i++) { H.tick(g, 10); g.grid[k].out = {}; }
    return { n: g.made.bretter, used: 900 - g.grid[k].in.holz, q: H.gueteOf(g, 'bretter') };
  };
  const a0 = run(), rad = run('rad'), spar = run('spar'), mei = run('meister');
  if (!(rad.n > a0.n * 1.2)) fail(`Schwungrad: ${rad.n} statt ${a0.n}`);
  if (!(spar.used < a0.used * 0.8 && spar.n === a0.n)) fail(`Sparkammer: ${spar.used} statt ${a0.used}`);
  if (!(mei.q > a0.q)) fail('Meisterstube ohne Wirkung');
  g = mit('saegewerk', ADD_FROM - 1); g.res.raedchen = 20;
  if (!H.setAddon(g, k, 'rad')) fail('Anbau zu früh');
  g.grid[k].lvl = ADD_FROM; same(H.setAddon(g, k, 'rad'), null, 'Anbau'); same(g.res.raedchen, 20 - ADD_COST.raedchen, 'Preis für den Anbau');
  // Güte: geübte Handwerker und gute Zutaten zählen, bessere Ware ist teurer
  g = mit('schneiderei'); g.q.tuch = 80; g.folk[0].xp = { schneider: 99999 }; g.grid[k].in = { tuch: 16 };
  const p0 = H.sellPrice(g, 'kleider');
  H.setJob(g, g.folk[0], 'work', k); day(g);
  same(H.gueteOf(g, 'kleider'), 92, 'Güte der Kleider'); same(H.gueteName(92), 'Meisterhaft', 'Name der Güte');
  if (!(H.sellPrice(g, 'kleider') > p0 * 1.4)) fail('gute Kleider sind nicht teurer');
  // Zweite Ernte: erst mit der Käserei freigeschaltet, dann gibt die Weide Milch
  g = mit('kaeserei'); g.grid['4,5'] = { type: 'land', res: 'wolle', out: {} }; g.rev++;
  g.tech.kaeserei = false; if (!H.setCrop(g, 4, 5, true)) fail('Milch ohne Käserei');
  g.tech.kaeserei = true; same(H.setCrop(g, 4, 5, true), null, 'Milch');
  H.setJob(g, g.folk[0], 'both', '4,5', 'store'); H.setJob(g, g.folk[1], 'both', k, 'store');
  for (let i = 0; i < 3; i++) { day(g); H.endDay(g); g.res.getreide = 50; }
  if (!g.made.milch || !g.made.kaese || g.made.wolle) fail(`Milch ${g.made.milch}, Käse ${g.made.kaese}, Wolle ${g.made.wolle}`);
  // Jedes Rezept einzeln: erst ab seiner Stufe, und an einem Tag kommt wirklich etwas heraus
  for (const [id, list] of Object.entries(RECIPES)) list.forEach((r, i) => {
    const g = mit(id, r.lvl || 1), t0 = g.taler;
    // Hofwaren und Meisterwerke: erst ab ihrem Rang
    if (DRIVEN.has(id)) { g.grid['4,7'] = { type: 'water', up: H.SOURCE, rad: true }; g.rev++; }
    if (r.rank) { g.rank = r.rank - 1; if (r.lvl && !H.planSwitch(g, k, i)) fail(`${r.out} geht vor dem Rang`); same(H.wareState(g, r.out).state, 'rang', `Warenbuch: ${r.out} braucht einen Rang`); g.rank = r.rank; }
    H.setRecipe(g, 4, 6, i); same(on(g.grid[k]), r.out, `nur ${r.out}`);
    for (const z of Object.keys(r.in)) g.res[z] = 80;
    H.setJob(g, g.folk[0], 'both', k, 'store'); day(g);
    if (r.one && !g.made[r.out]) { H.endDay(g); g.res.getreide = 50; day(g); }   // Meisterwerke dürfen zwei Tage dauern
    if (r.out === 'taler' ? g.taler <= t0 : !g.made[r.out]) fail(`${r.out} kommt nicht aus ${id}`);
    if (r.out !== 'taler' && (MADE_IN[r.out][0] !== id || MADE_IN[r.out][1] !== i)) fail(`${r.out} steht falsch im Warenbuch`);
    if (r.lvl > 1) { g.grid[k].lvl = r.lvl - 1; if (!H.planSwitch(g, k, i)) fail(`${r.out} geht zu früh`); }
  });
  hofRules(mit);
  // Königsmahl
  g = neu(); g.res.brot = 3; g.res.bier = 2; g.res.kaese = 1; H.endDay(g);
  same(g.folk.slice(0, 3).map(f => f.food).sort().join(), 'brot,fest,mahl', 'Königsmahl');
  // Warenbuch: findet den Engpass ganz unten in der Kette
  g = mit('schneiderei');
  same(H.bottleneck(g, 'kleider').g, 'tuch', 'Engpass ohne Manufaktur');
  g.grid['6,7'] = { type: 'building', id: 'weberei', lvl: 1, in: {}, out: {}, make: 0 };
  same(H.bottleneck(g, 'kleider').g, 'wolle', 'Engpass ohne Weide'); same(H.bottleneck(g, 'kleider').state, 'ort', 'Weide fehlt');
  g.grid['4,5'] = { type: 'land', res: 'wolle', out: {} }; g.rev++;
  same(H.bottleneck(g, 'kleider').state, 'leute', 'niemand auf der Weide');
  g.res.wolle = 50; same(H.bottleneck(g, 'kleider').g, 'tuch', 'Engpass Manufaktur');
  g.res.tuch = 50; same(H.bottleneck(g, 'kleider').g, 'kleider', 'niemand in der Schneiderei');
  H.setJob(g, g.folk[0], 'both', k, 'store'); same(H.bottleneck(g, 'kleider'), null, 'kein Engpass');
  // Voller Vorrat: Der Hinweis liegt am Vorrat und nicht am Träger, und fürs Warten gibt es keine Erfahrung
  g = neu(); g.special = true; g.res.getreide = H.cap(g);
  for (const f of g.folk) H.setJob(g, f, f === g.folk[2] ? 'carry' : 'work', '6,5', 'store');
  day(g);
  if (H.problems(g).some(p => p.why === 'stapel')) fail('„Es fehlt ein Träger“, obwohl einer da ist');
  g = neu(); g.day = 22; const xp = { ...g.folk[0].xp }; day(g);
  same(g.folk[0].xp.getreide || 0, xp.getreide || 0, 'Erfahrung in der Winterpause');
  // Fassung 5 -> 6: Die Werkstatt macht genau das weiter, was eingestellt war, angefangene Körbe gehen nicht verloren
  const v5 = JSON.parse(JSON.stringify(mit('tischlerei', 3))); v5.v = 5; v5.day = 30; v5.rank = 4; v5.given = { dom3: { bretter: 150 } };
  delete v5.q; delete v5.last; delete v5.pins; delete v5.grid[k].plan; v5.grid[k].make = 1; v5.menu = ['fest', 'brot', 'getreide'];
  for (const x of [...Object.values(LAND_ALT).map(a => a.good), 'kaese', 'standuhr']) for (const m of ['res', 'cart', 'made']) delete v5[m][x];
  v5.grid[k].in = { bretter: 10 }; Object.assign(v5.folk[0], { job: 'both', at: k, to: 'store', s: 'work', here: k, batch: 3, bm: 1, p: 0.5 }); delete v5.folk[0].used;
  const n6 = H.loadable(v5);
  same(on(n6.grid[k]), 'moebel', 'Rezept nach der Umwandlung'); same(n6.res.standuhr, 0, 'neue Waren'); same(n6.menu.slice(0, 2).join(), 'bankett,mahl', 'Essensliste'); same(n6.given.dom3.fenster, 20, 'Kathedrale');
  H.setJob(n6, n6.folk[0], null); same(n6.grid[k].in.bretter, 16, 'angefangener Korb');
  for (let i = 0; i < 10; i++) { n6.res.getreide = 50; H.setJob(n6, n6.folk[0], 'both', k, 'store'); day(n6); H.endDay(n6); }
}
// Hofwaren und Meisterwerke: was sie bewirken
function hofRules(mit) {
  const k = '4,6';
  // Ein Meisterwerk gibt es nur einmal: Danach geht das Rezept aus, die Werkstatt macht weiter, übrige Zutaten kommen zurück
  let g = mit('uhrmacher', 5); g.rank = 5; H.setRecipe(g, 4, 6, 1);
  for (const z of ALL) if (!MEISTER.includes(z)) g.res[z] = 40;
  for (const f of g.folk) H.setJob(g, f, 'both', k, 'store');
  for (let i = 0; i < 6; i++) { day(g); H.endDay(g); g.res.getreide = 50; }
  same(g.made.turmuhr, 1, 'nur eine Turmuhr'); same(g.res.turmuhr, 1, 'Turmuhr im Vorrat');
  if (!H.planSwitch(g, k, 1)) fail('zweite Turmuhr'); if (g.grid[k].in.standuhr) fail('übrige Standuhren liegen herum');
  same(H.wareState(g, 'turmuhr').state, 'fertig', 'Warenbuch: Turmuhr fertig');
  for (const m of MEISTER) if (H.sells(m)) fail(`${m} lässt sich verkaufen`);
  // Aufstellen: Die Turmuhr weckt das Tal eine Stunde früher. Abreißen gibt sie zurück.
  same(H.workFrom(g), WORK_FROM, 'Arbeitsbeginn ohne Turmuhr');
  const [x, y] = H.targets(g, SHOP.find(i => i.id === 'turmuhr'))[0];
  same(H.buy(g, 'turmuhr', x, y), null, 'Turmuhr aufstellen'); same(g.res.turmuhr, 0, 'Turmuhr verbraucht');
  same(H.workFrom(g), WORK_FROM - CLOCK_MIN, 'Arbeitsbeginn mit Turmuhr');
  if (!H.buy(g, 'turmuhr', ...H.targets(g, SHOP[0])[0])) fail('zweite Turmuhr aufgestellt');
  same(H.remove(g, x, y), null, 'Turmuhr abbauen'); same(g.res.turmuhr, 1, 'Turmuhr zurück'); same(g.bought.turmuhr, 0, 'wieder zu haben');
  // Königskutsche: der König zahlt das Dreifache
  same(H.wishPay(g), WISH_PAY, 'Lohn vorher'); g.res.hofkutsche = 1; H.buy(g, 'hofkutsche', x, y); same(H.wishPay(g), WISH_PAY_KUTSCHE, 'Lohn nachher');
  // Kutschen: nachts an die Träger, doppelt so viele Körbe, wer nicht mehr trägt, gibt sie zurück
  g = neu(); g.special = true; g.res.kutsche = 2; H.setJob(g, g.folk[1], 'work', '6,5'); H.setJob(g, g.folk[0], 'carry', '6,5', 'store');
  same(H.endDay(g).wagen, 1, 'Kutschen verteilt'); same(g.res.kutsche, 1, 'eine Kutsche übrig'); same(H.carry(g, g.folk[0]), CARRY * WAGEN, 'Träger mit Kutsche'); same(H.carry(g, g.folk[1]), CARRY, 'Arbeiter ohne Kutsche');
  H.setJob(g, g.folk[0], 'work', '6,5'); g.res.getreide = 50; H.endDay(g); same(g.res.kutsche, 2, 'Kutsche zurück');
  // Ritter: jeder vertreibt einen Räuber
  const raub = n => { const g = neu(); g.folk.push({ ...g.folk[0], id: 99, load: {} }); g.res.holz = 50; g.res.ritter = n; for (let i = 0; i < n; i++) if (typeof H.makeKnight(g) === 'string') fail('kein Ritter'); g.event = { type: 'raeuber', limit: 10, band: 4, pay: 5 }; const t = g.taler, r = H.endDay(g); return [r.stolen.holz || 0, g.taler - t]; };
  if (typeof H.makeKnight(neu()) !== 'string') fail('Ritter ohne Ausrüstung');
  same(raub(0).join(), '20,0', 'Räuber ohne Ritter'); same(raub(2).join(), '10,0', 'zwei Ritter gegen vier Räuber'); same(raub(4).join(), `0,${4 * LOOT}`, 'vier Ritter gegen vier Räuber');
  // Festbankett: das beste Essen
  g = neu(); g.res.bankett = 2; H.endDay(g); same(g.folk.filter(f => f.food === 'bankett').length, 2, 'Festbankett'); same(g.res.bankett, 0, 'Festbankett gegessen');
  // Schatztruhen: mehr Platz, aber nicht unendlich
  g = neu(); const c0 = H.cap(g); g.res.schatz = SCHATZ_MAX + 1;
  for (let i = 0; i < SCHATZ_MAX; i++) same(H.placeChest(g), null, 'Schatztruhe'); if (!H.placeChest(g)) fail('zu viele Schatztruhen');
  same(H.cap(g), c0 + SCHATZ_CAP * SCHATZ_MAX, 'Platz durch Schatztruhen');
  // Verkaufen: Das Eigene bleibt da, von fertigen Zutaten ein Vorrat
  g = mit('ausstatter'); g.res.moebel = 45; g.res.kutsche = 3; g.res.uhr = 0; H.setJob(g, g.folk[0], 'carry', k, 'store'); H.loadAll(g);
  same(g.cart.moebel, 15, 'Möbel für den Hofausstatter behalten'); same(g.cart.kutsche, 2, 'Kutsche für den Träger behalten');
  // König werden
  g = neu(); g.rank = 6; g.taler = 50000; g.res.thron = 1; for (const z of ['kutsche', 'kronen']) g.res[z] = 10; g.schatz = 5; g.res.bankett = 130;
  H.deliver(g, 'kroenungsfest'); same(H.checkRank(g), null, 'König ohne Thronsaal');
  H.buy(g, 'thron', ...H.targets(g, SHOP.find(i => i.id === 'thron'))[0]); while (g.folk.length < 8) g.folk.push({ ...g.folk[0], id: 100 + g.folk.length, load: {} });
  for (let i = 0; i < 8; i++) { g.res.ritter = 1; H.makeKnight(g); }
  same(H.checkRank(g)?.name, 'König', 'Krönung'); same(H.checkRank(g), null, 'höher geht es nicht');
  // Fassung 6 -> 7: alles bleibt, neue Waren stehen auf null
  const v6 = JSON.parse(JSON.stringify(mit('goldschmiede', 4))); v6.v = 6; v6.day = 70; v6.rank = 6; v6.menu = ['mahl', 'fest', 'brot', 'getreide']; delete v6.schatz; v6.res.schmuck = 12;
  v6.grid[k].plan = [{ i: 0, on: true, max: 0 }, { i: 1, on: true, max: 25 }];
  for (const x of ['kutsche', 'tafel', 'ritter', 'schatz', 'bankett', 'kronen', ...MEISTER]) for (const m of ['res', 'cart', 'made']) delete v6[m][x];
  const n7 = H.loadable(v6);
  same(n7.res.kronen, 0, 'neue Waren'); same(n7.res.schmuck, 12, 'alte Waren'); same(n7.menu[0], 'bankett', 'Essensliste'); same(n7.news, 7, 'Neuigkeiten'); same(n7.rank, 6, 'Rang');
  same(H.active(n7.grid[k]).map(p => RECIPES.goldschmiede[p.i].out).join(), 'schmuck,diadem', 'neue Rezepte sind aus');
  n7.res.getreide = 50; day(n7); H.endDay(n7);
}
if (TEIL !== 'spiel') rules();

// ---------- Durcheinander-Test ----------
// Zufällige Aufgaben, Wege und Umbauten. Dabei darf nichts verloren gehen oder aus dem Nichts entstehen.
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
// Alles im Tal, in Rohstoffe und Waren gezählt
const total = g => {
  let n = h.res[g] + h.cart[g] + h.floss.reduce((s, r) => s + (r.g === g ? r.n : 0), 0);
  for (const c of Object.values(h.grid)) n += (c.in?.[g] || 0) + (c.out?.[g] || 0);
  for (const f of h.folk) n += (f.load[g] || 0) + (f.batch ? H.usedBy(h.grid[f.at], f)[g] || 0 : 0);
  return n;
};
// Waren, die keine Werkstatt weiterverarbeitet: Davon darf auch nichts verschwinden
const ENDE = GOODS.filter(g => !H.usesOf(g).length && g !== 'bier');
const seen = new Set();   // Ereignisse, die vorgekommen sind
function mess() {
  h = neu();
  Object.assign(h, { taler: 99999, earned: 99999 });
  for (const n of NODES) if (!H.FORKS[n.id] && n.id !== 'chronik') h.tech[n.id] = true;
  for (const it of SHOP) if (it.kind !== 'deko') for (let i = 0; i < (it.kind === 'road' ? 3 : it.kind === 'settlement' ? 2 : 1); i++) {
    for (const g of ALL) h.res[g] = 50;
    const spots = H.targets(h, it);
    // Lager zuerst groß machen, damit alles hineinpasst
    h.rank = it.rank || 1;
    if (spots.length) { const at = pick(spots), e = H.buy(h, it.id, ...at); if (e) fail(`Aufbau ${it.id}: ${e}`); if (H.itemOf(h.grid[H.key(...at)])?.id !== it.id) fail(`${it.id} steht unter falschem Namen im Tal`); H.upgradeCost(h, ...at); }
  }
  for (let i = 0; i < 400; i++) {
    const it = pick(SHOP), spots = H.targets(h, it);
    if (i < 40 && spots.length) { for (const g of ALL) h.res[g] = 50; H.buy(h, it.id, ...pick(spots)); }
    for (let j = 0; j < 3; j++) {
      const f = pick(h.folk), places = ['store', ...Object.keys(h.grid)];
      const before = {}; for (const g of ALL) before[g] = total(g);
      const err = H.setJob(h, f, pick(['both', 'work', 'carry', 'carry', null]), pick(places), pick(places));
      if (err && typeof err !== 'string') fail('setJob');
      for (const g of ALL) if (total(g) > before[g] || (total(g) < before[g] && h.res[g] < H.cap(h))) fail(`Aufgabe wechseln: ${g} ${before[g]} → ${total(g)}`);
    }
    // Werkstätten umstellen: Liste, Grenzen, Anbauten, Stufen, und Landschaften auf ihre zweite Ernte
    for (const [x, y, c] of shops()) {
      const k = H.key(x, y), n = Math.floor(rnd() * RECIPES[c.id].length), what = rnd();
      if (what < 0.2) H.planSwitch(h, k, n); else if (what < 0.3) H.planUp(h, k, n); else if (what < 0.4) H.planLimit(h, k, n);
      else if (what < 0.43) c.add = pick([undefined, ...Object.keys(ADDONS)]); else if (what < 0.46) c.lvl = 1 + Math.floor(rnd() * LEVEL_MAX); else if (what < 0.5) H.setRecipe(h, x, y, n);
      if (!H.active(c).length) { c.lvl = LEVEL_MAX; }
    }
    for (const [x, y, c] of lands()) if (LAND_ALT[c.res] && rnd() < 0.05) H.setCrop(h, x, y, rnd() < 0.5);
    for (const g of ALL) { const b = H.bottleneck(h, g); if (b && !b.g) fail('Engpass ohne Ware'); }
    const made = { ...h.made }, sumBefore = {}; for (const g of ALL) sumBefore[g] = total(g);
    for (let j = 0; j < 20; j++) H.tick(h, 5 + rnd() * 20);
    // Rohstoffe: nur so viel mehr, wie geerntet wurde. Waren: nur so viel mehr, wie hergestellt wurde.
    for (const g of ALL) if (total(g) - sumBefore[g] > h.made[g] - made[g]) fail(`${g} aus dem Nichts: +${total(g) - sumBefore[g]}, hergestellt ${h.made[g] - made[g]}`);
    for (const g of ENDE) if (total(g) - sumBefore[g] !== h.made[g] - made[g]) fail(`${g} verschwunden`);
    check();
    if (i % 5 === 0) H.autoAssign(h);
    // Können: schnell lernen, Fähigkeiten wählen und tauschen, nach Können verteilen
    for (const f of h.folk) if (rnd() < 0.3) { const k = pick(KINDS); f.xp[k] = (f.xp[k] || 0) + rnd() * 4000; H.pickSkill(h, f, k, pick([0, 1]), pick([0, 1])); }
    if (i === 100) h.autoSkill = true; if (rnd() < 0.05) H.pickAll(h);
    if (i % 7 === 0) { const before = {}, jobs = h.folk.filter(f => f.job).length; for (const g of ALL) before[g] = total(g); H.sortFolk(h); if (h.folk.filter(f => f.job).length < jobs) fail('beim Verteilen gehen Aufgaben verloren'); for (const g of ALL) if (total(g) > before[g]) fail(`Verteilen: ${g} aus dem Nichts`); check(); }
    // Ein paar Leute ziehen weg, damit wieder Platz für neue Familien ist
    if (i % 40 === 20) for (const f of h.folk.splice(5)) if (f.load && Object.values(f.load).some(n => n) || f.batch || f.rode) h.folk.push(f);
    // Zwischendurch bei einer Weggabelung die Seite wechseln und an der Chronik schreiben
    if (rnd() < 0.2) { const id = pick(Object.keys(H.FORKS)); h.wissen = 500; const e = H.research(h, id, H.chose(h, id, 0) ? 1 : 0); if (e && h.rank >= H.nodeOf(id).rank && !/^Erst/.test(e)) fail(`Weggabelung ${id}: ${e}`); if (rnd() < 0.3) H.research(h, 'chronik', pick(['platz', 'preis', 'wohnen'])); }
    if (i === 50) Object.assign(h, { rank: 3, berta: true, konrad: true });
    if (i === 200) h.rank = 6;
    // Roden und feiern
    if (i % 15 === 5 && h.rank >= 2) {
      const a = pick(AREAS).id, free = H.clearPrice(h);
      if (free && !h.rode.now) { h.taler += free.cost.taler; for (const g of Object.keys(free.cost)) if (g !== 'taler') h.res[g] = Math.max(h.res[g], free.cost[g]); }
      const e = H.startClear(h, a); if (!e) H.startClear(h, pick(AREAS).id); check();
    }
    h.rode.news = null;
    if (h.fest && rnd() < 0.2) { const before = {}; for (const g of ALL) before[g] = total(g); const j = Math.floor(rnd() * 3), t = h.fest.tasks[j], n = H.festGive(h, j); if (typeof n === 'number' && total(t.g) !== before[t.g] - n) fail('Fest: Ware verschwunden'); }
    if (H.festOpen(h)) { H.festGame(h, Math.floor(rnd() * 4)); const r = H.holdFest(h, pick(['leute', 'wissen', 'deko'])); if (r.stars === undefined && typeof r !== 'string') fail('Fest'); check(); }
    for (const d of Object.keys(DEKO)) if (h.deko[d] > 0) { const t = H.targets(h, SHOP.find(s => s.id === d)); if (t.length) { const e = H.buy(h, d, ...pick(t)); if (e) fail(`Schmuck: ${e}`); } }
    if (rnd() < 0.1) H.makeKnight(h); if (rnd() < 0.05) H.placeChest(h);
    H.problems(h); h.folk.forEach(f => H.estimate(h, f));
    for (const o of [...RANKS[h.rank].orders.map(o => o.id), 'wish']) H.deliver(h, o);
    if (h.event) for (const j of [0, 1, 2]) H.answerEvent(h, j);
    H.checkRank(h); check();
    if (H.canSleep(h)) { const r = H.endDay(h); if (r.event) seen.add(r.event.type); check(); }
    // Am Fluss: graben, zuschütten, Brücken (dabei geht keine Ladung verloren)
    if (i % 3 === 0) {
      h.taler += 200; const before = {}; for (const g of ALL) before[g] = total(g) - (g === 'holz' ? h.res.holz : 0);
      h.tech.fluss = h.tech.wasserrad = true;
      if (rnd() < 0.6) {
        const s = pick(H.digSpots(h, 'bach')), l = s ? [s.k] : [];
        for (let j = 0; s && j < 6; j++) { const [x, y] = H.unkey(l[l.length - 1].slice(1)), [a, b] = pick([[1, 0], [1, 0], [0, 1], [0, -1]]); l.push(H.bachKey(x + a, y + b)); }
        const p = s && H.planDig(h, s.from, l, 'bach'); if (p?.list.length && H.canPay(h, H.digCost(p))) { const e = H.dig(h, s.from, p.list, 'bach'); if (e) fail(`Bach: ${e}`); }
        const w = pick(H.wheelSpots(h)); if (w && rnd() < 0.5) { h.taler += 300; h.res.bretter = Math.max(h.res.bretter, 20); h.res.eisen = Math.max(h.res.eisen, 5); before.bretter = before.eisen = 0; const e = H.buildWheel(h, w); if (e) fail(`Wasserrad: ${e}`); }
        const a = pick(Object.keys(h.grid).filter(k => h.grid[k].rad)); if (a && rnd() < 0.15) H.removeWheel(h, a);
        H.planksOf(h);
      }
      const s = pick(H.digSpots(h)), what = rnd();
      if (what < 0.6 && s) { const l = [s.k]; for (let j = 0; j < 6; j++) { const [x, y] = H.unkey(l[l.length - 1]), [a, b] = pick([[1, 0], [1, 0], [0, 1], [0, -1]]); l.push(H.key(x + a, y + b)); } const p = H.planDig(h, s.from, l); while (p.list.length && !H.digEndsWell(p)) { p.list.pop(); p.cells = H.planDig(h, s.from, p.list).cells; } const e = p.list.length && H.canPay(h, H.digCost(p)) && H.dig(h, s.from, p.list); if (e) fail(`Graben: ${e}`); }
      else if (what < 0.8) { const k = pick(H.fillSpots(h)); if (k) H.fillIn(h, k); }
      else { const k = pick(H.bridgeSpots(h)); if (k && H.canPay(h, H.BRIDGE)) { const e = H.buildBridge(h, k); if (e) fail(`Brücke: ${e}`); } }
      for (const g of ALL) if (g !== 'holz' && total(g) < before[g] && h.res[g] < H.cap(h)) fail(`Flussbau: ${g} verschwunden`);
      for (const [k, c] of Object.entries(h.grid)) if (H.isWater(c) && c.up !== H.SOURCE && !H.isWater(h.grid[c.up])) fail(`Fluss ohne Zufluss: ${k}`);
      H.trailsOf(h); check();
    }
    // Ab und zu etwas abreißen
    if (i % 10 === 9) { const k = pick(Object.keys(h.grid)); if (H.removeGain(h, ...H.unkey(k)) !== null) { const e = H.remove(h, ...H.unkey(k)); if (e && !e.startsWith('Im Wirtshaus')) fail(e); check(); } }
    // Ab und zu etwas versetzen (Ware und Leute bleiben dabei alle erhalten)
    if (i % 7 === 3) {
      const k = pick(Object.keys(h.grid)), to = H.moveCost(h, k) === null ? null : pick(H.moveTargets(h, k));
      if (to) {
        const jobs = h.folk.filter(f => f.job).length, was = ALL.map(g => total(g)); h.taler += 2000;
        const e = H.moveTo(h, k, H.key(...to)); if (e) fail(`Versetzen: ${e}`);
        if (h.folk.filter(f => f.job).length !== jobs) fail('Versetzen: Aufgabe verloren');
        ALL.forEach((g, j) => { if (total(g) < was[j] && h.res[g] < H.cap(h)) fail(`Versetzen: ${g} verschwunden`); });
        check();
      }
    }
    if (!H.loadable(JSON.parse(JSON.stringify(h)))) fail('Spielstand nicht ladbar');
  }
}
if (TEIL !== 'spiel') mess();

// Umbauen, Eis, Ziele, Zuzug und die Aufzeichnungen fürs Warenbuch
function umbauRules() {
  const reich = (o = {}) => Object.assign(neu(), { taler: 5000, earned: 1e6, tech: { saegewerk: true }, ...o }), voll = g => { for (const k of ALL) g.res[k] = Math.min(H.cap(g), 60); return g; };
  // Versetzen: Stufe, Vorräte und Leute ziehen mit, gearbeitet wird erst am nächsten Morgen
  let g = voll(reich()), k = '4,7', to;
  g.grid[k] = { type: 'building', id: 'saegewerk', lvl: 2, in: { holz: 40 }, out: {} }; g.bought.saegewerk = 1; g.rev++;
  H.setJob(g, g.folk[0], 'both', k, 'store');
  const c = g.grid[k], cost = H.moveCost(g, k), t0 = g.taler;
  same(cost, 10, 'Preis fürs Versetzen');
  to = H.key(...H.moveTargets(g, k)[0]);
  if (H.moveTargets(g, k).some(([x, y]) => H.key(x, y) === k)) fail('Versetzen auf den alten Platz');
  same(H.moveTo(g, k, to), null, 'Versetzen'); same(g.taler, t0 - cost, 'Versetzen kostet');
  if (g.grid[k] || g.grid[to] !== c || c.lvl !== 2 || c.in.holz !== 40) fail('Beim Versetzen ging etwas verloren');
  same(g.folk[0].at, to, 'Arbeiter zieht mit'); same(g.folk[0].job, 'both', 'Aufgabe bleibt');
  day(g); same(g.made.bretter, 0, 'am Umzugstag wird nicht gearbeitet'); same(g.folk[0].why, 'umzug', 'Grund');
  H.endDay(g); day(g); if (!g.made.bretter) fail('nach dem Umzug arbeitet niemand');
  same(typeof H.moveTo(g, to, '0,0'), 'string', 'Versetzen ins Nichts');
  // Heute gebaut: alles zurück, auch nach dem Ausbauen. Ab morgen die Hälfte von allem.
  g = voll(reich()); const before = JSON.stringify([g.taler, g.res]), [x, y] = H.targets(g, SHOP.find(i => i.id === 'saegewerk'))[0];
  same(H.buy(g, 'saegewerk', x, y), null, 'Kaufen'); same(H.upgrade(g, x, y), null, 'Ausbauen'); same(H.moveCost(g, H.key(x, y)), 0, 'Umzug am ersten Tag umsonst');
  const paid = H.removeGain(g, x, y);
  same(H.remove(g, x, y), null, 'Zurücknehmen'); same(JSON.stringify([g.taler, g.res]), before, 'alles zurück');
  H.buy(g, 'saegewerk', x, y); H.upgrade(g, x, y); H.endDay(g);
  const half = H.removeGain(g, x, y);
  for (const [r, n] of Object.entries(paid)) same(half[r] || 0, Math.floor(n / 2), `Hälfte zurück: ${r}`);
  // Auch eine Siedlung von heute geht wieder weg, eine alte nicht
  g = voll(reich()); H.buy(g, 'road', ...H.targets(g, SHOP.find(i => i.id === 'road'))[0]); const r2 = H.targets(g, SHOP.find(i => i.id === 'road')); for (const q of r2) if (!H.targets(g, SHOP.find(i => i.id === 'settlement')).length) H.buy(g, 'road', ...q);
  const st = H.targets(g, SHOP.find(i => i.id === 'settlement'))[0], tal = g.taler;
  if (st) { same(H.buy(g, 'settlement', ...st), null, 'Siedlung'); same(H.remove(g, ...st), null, 'Siedlung zurück'); same(g.taler, tal, 'Siedlung: Taler zurück'); H.buy(g, 'settlement', ...st); H.endDay(g); same(H.removeGain(g, ...st), null, 'alte Siedlung bleibt'); if (H.moveCost(g, H.key(...st)) === null) fail('Siedlung lässt sich nicht versetzen'); }
  // Winter: Der Fluss ist zu, was unterwegs war, kommt an, und man geht übers Eis
  g = reich(); g.tech.fluss = true; H.dig(g, H.SOURCE, ['0,7', '1,7', '2,7', '3,7', '4,7', '5,7', '6,7']); H.endDay(g); g.day = 21; g.clock = WORK_TO; g.rev++;
  const warm = H.distance(g, '5,8', 'store');
  g.floss = [{ g: 'holz', n: 5, a: '4,6', b: '6,6', way: ['4,7', '5,7'], t: 1 }]; const h0 = g.res.holz, r = H.endDay(g);
  same(r.newSeason, 3, 'Winter'); same(r.ice, 'zu', 'Eis'); same(g.floss.length, 0, 'Flöße im Winter'); same(g.res.holz, h0 + 5, 'Ladung gerettet');
  if (!(H.distance(g, '5,8', 'store') < warm)) fail('übers Eis ist es nicht kürzer');
  day(g); same(g.floss.length, 0, 'Floß auf dem Eis');
  g.day = 28; g.res.getreide = 200; same(H.endDay(g).ice, 'auf', 'Tauwetter');
  // Zuzug am Anfang: höchstens jede zweite Nacht einer
  g = reich({ taler: 0 }); g.grid['9,9'] = { type: 'settlement' }; g.rev++; let most = 0;
  for (let i = 0; i < 10; i++) { g.res.getreide = 200; g.event = null; const n = H.endDay(g).moved; if (!g.event) most = Math.max(most, n); }
  if (g.folk.length > 3 + 5 + 2) fail(`zu viele Leute am Anfang: ${g.folk.length}`);
  // Drei Ziele auf einmal, in beliebiger Reihenfolge
  g = neu(); same(H.openGoals(g).length, 3, 'drei Ziele'); g.loaded = 9; same(H.checkGoal(g)?.id, 'cart', 'drittes Ziel zuerst'); same(H.openGoals(g)[0].id, 'help', 'erstes Ziel bleibt'); same(H.checkGoal(g), null, 'nichts doppelt');
  // Aufzeichnungen: gestern steht an vorletzter Stelle, höchstens ein Jahr, und der Spielstand bleibt klein
  g = neu(); H.setJob(g, g.folk[0], 'both', '4,5', 'store'); let sum = 0;
  for (let i = 0; i < 40; i++) { g.res.getreide = 100; day(g); const m = Object.values(g.today.made).reduce((a, b) => a + b, 0); H.load(g, 'holz', 3); H.endDay(g); const l = H.history(g, 7); same(l[l.length - 1].now, true, 'heute ganz rechts'); if (l[l.length - 2].made !== m) fail(`Graph: ${l[l.length - 2].made} statt ${m}`); sum += l[l.length - 2].sold; }
  if (!sum) fail('Graph: nichts verkauft'); same(H.history(g, 99).length, 29, 'höchstens 28 Tage'); if (JSON.stringify(g.hist).length > 3000) fail('Aufzeichnungen zu groß');
  // Alter Spielstand: Ziele kommen mit, und es gibt Neuigkeiten
  const v9 = JSON.parse(JSON.stringify(neu())); v9.v = 9; v9.goal = 5; v9.day = 4; v9.doneGoals = ['tool']; delete v9.hist; v9.last = { made: { holz: 7 }, used: {} };
  const n10 = H.loadable(v9); same(n10.v, H.HOF_VERSION, 'Fassung'); same(n10.news, 10, 'Neuigkeiten 10'); if (!n10.doneGoals.includes('help') || !n10.doneGoals.includes('tool') || 'goal' in n10) fail('Ziele nach Fassung 10'); same(H.history(n10, 7)[0].made, 7, 'gestern im Graphen');
}
if (TEIL !== 'spiel') umbauRules();

// Roden, Funde, Feste, Festschmuck und der Schwung nach drei Sternen
function landRules() {
  const reich = (o = {}) => { const g = Object.assign(neu(), { taler: 1e6, earned: 1e6, rank: 2, ...o }); g.grid['9,9'] = { type: 'city' }; g.grid['3,9'] = { type: 'city' }; while (g.folk.length < 16) H.addFolk(g); for (const k of ALL) g.res[k] = 50; g.schatz = 10; g.rev++; return g; };
  const wood = SHOP.find(i => i.id === 'land_holz');
  let g = reich();
  same(H.openFields(g), 196, 'Felder am Anfang');
  g.grid['13,3'] = { type: 'settlement' }; g.rev++;
  if (H.canPlace(g, wood, 14, 3)) fail('im Wald gebaut');
  same(typeof H.digReason(g, '14,5', '13,5', { '13,5': { type: 'water', up: '12,5' } }), 'string', 'Graben im Wald');
  // Regeln: Rang, Reihenfolge, nur eins auf einmal
  g.rank = 1; same(typeof H.startClear(g, 'no'), 'string', 'Roden vor Markgraf'); g.rank = 2;
  same(typeof H.startClear(g, 'so'), 'string', 'Ecke zuerst');
  // Stück für Stück beiseite legen: Der Rest bleibt auch beim Aufladen da
  g.res.eisenw = 4; g.res.bretter = 10; same(JSON.stringify(H.clearGive(g)), '{"eisenw":4,"bretter":10}', 'beiseite gelegt'); same(H.clearGive(g), null, 'nichts mehr da'); same(JSON.stringify(H.clearLeft(g)), '{"taler":3000,"eisenw":6,"bretter":30}', 'Rest'); g.res.bretter = 50; same(H.kingNeeds(g).bretter >= 30, true, 'Rest wird gebraucht'); g.res.eisenw = 50;
  g.res.getreide = 50; H.setJob(g, g.folk[1], 'both', '4,5', 'store');
  const jobs = g.folk.map(f => [f.job, f.at]).join(), names = H.clearCrew(g), t0 = g.taler;
  same(names.length, CLEAR[0].folk, 'Leute zum Roden'); if (names.some(f => f.job)) fail('erst die Freien');
  same(H.startClear(g, 'no'), null, 'Roden'); same(g.taler, t0 - CLEAR[0].cost.taler, 'Roden kostet'); same(H.rodeFolk(g).length, CLEAR[0].folk, 'so viele roden');
  same(typeof H.startClear(g, 'o'), 'string', 'zwei auf einmal');
  const r0 = H.rodeFolk(g)[0]; same(typeof H.setJob(g, r0, 'both', '4,5', 'store'), 'string', 'wer rodet, arbeitet nicht woanders');
  if (H.freeFolk(g).includes(r0)) fail('wer rodet, ist nicht frei');
  H.autoAssign(g); H.sortFolk(g); if (H.rodeFolk(g).some(f => f.job)) fail('Verteilen holt Leute vom Roden');
  let n = 0; while (g.rode.now && n < 30) { g.res.getreide = 50; day(g); if (g.rode.now) { H.endDay(g); n++; } }
  same(n, CLEAR[0].days - 1, 'Tage zum Roden'); same(H.rodeFolk(g).length, 0, 'alle zurück'); same(H.openFields(g), 196 + 42, 'neue Felder');
  if (!H.canPlace(g, wood, 14, 3) || !g.rode.news?.find) fail('nach dem Roden geht nichts');
  const f0 = H.findOf(g, g.rode.news.find); if (!f0 || H.removeGain(g, ...H.unkey(f0[0])) !== null || H.moveCost(g, f0[0]) !== null || H.canPlace(g, wood, ...H.unkey(f0[0]))) fail('Fund steht falsch');
  void jobs;
  // Wer vorher gearbeitet hat, geht danach wieder dorthin
  g = reich(); for (const f of g.folk.slice(3)) H.setJob(g, f, null); g.folk.length = 7; H.setJob(g, g.folk[1], 'both', '4,5', 'store'); H.setJob(g, g.folk[2], 'both', '4,5', 'store');
  g.folk.splice(3, 3); g.folk.push(...[0, 0].map(() => H.addFolk(g)).slice(0, 0)); same(H.startClear(g, 's'), null, 'Roden mit wenig Leuten'); g.rode.now.p = g.rode.now.need - 1; same(H.workersAt(g, '4,5').length < 2, true, 'Feld ist leer'); day(g); same(H.workersAt(g, '4,5').length, 2, 'zurück an die Arbeit');
  // Alle fünf Stücke: jeder Fund genau einmal, am Ende 400 Felder, und man kommt überall hin
  g = reich({ seed: SEED + 1 });
  for (const id of ['no', 'sw', 's', 'o', 'so']) { for (const k of ALL) g.res[k] = 200; const e = H.startClear(g, id); if (e) fail(`Roden ${id}: ${e}`); g.rode.now.p = g.rode.now.need; g.clock = WORK_FROM; H.tick(g, 1); }
  same(H.openFields(g), 400, 'alles gerodet'); same(new Set(Object.values(g.rode.finds)).size, 5, 'jeder Fund einmal'); same(H.clearPrice(g), null, 'mehr gibt es nicht');
  const way = H.pathOf(g, '5,6', '19,19'); if (way.length < 20) fail('kein Weg in die Ecke');
  // Funde wirken
  const at = id => H.unkey(H.findOf(g, id)[0]), side = ([x, y]) => [x + 1, y];
  for (const [id, res] of [['mine', 'erz'], ['eiche', 'holz']]) { const p = side(at(id)), k = H.key(...p); delete g.grid[k]; g.grid[k] = { type: 'land', res, out: {} }; g.rev++; const s = H.seasonMult(g, res); same(H.basket(g, ...p), 3 * s, `Korb neben: ${id}`); g.grid[k].res = 'lehm'; same(H.basket(g, ...p), H.seasonMult(g, 'lehm'), 'andere Landschaft'); delete g.grid[k]; g.rev++; }
  const e = { limit: 30, band: 2 }; g.res.holz = 130; same(H.raidLoss(g, e, 'holz'), 50, 'Räuber ohne Turm'); const tk = H.findOf(g, 'turm')[0]; g.res.ziegel = 39; same(typeof H.fixTower(g, tk), 'string', 'Turm zu teuer'); g.res.ziegel = TOWER_COST.ziegel; same(H.fixTower(g, tk), null, 'Turm'); same(g.res.ziegel, 0, 'Turm kostet'); same(H.raidLoss(g, e, 'holz'), 25, 'Räuber mit Turm');
  const w0 = g.wissen, p0 = g.folk.length; g.day = 24; g.event = null; g.res.getreide = 200; g.menu = ['getreide']; const nr = H.endDay(g); same(g.wissen, w0 + 2, 'Kloster'); if (g.event?.type !== 'familie') same(g.folk.length, p0 + 1, 'Quelle im Winter'); same(nr.kloster, 2, 'Kloster im Bericht');
  if (!H.loadable(JSON.parse(JSON.stringify(g)))) fail('gerodetes Tal nicht ladbar');
  // Feste: das erste am 14. Tag, Mengen nach Einwohnern, Sterne, Belohnung
  g = neu(); for (let i = 1; i < 8; i++) { same(g.fest, null, 'kein Fest im ersten Frühling'); g.res.getreide = 50; g.clock = WORK_TO; H.endDay(g); }
  same(g.day, 8, 'Tag'); same(g.fest?.day, 14, 'erstes Fest'); same(g.fest.s, 1, 'Sommerturnier'); same(g.fest.tasks.map(t => t.g || t.kind).join(), 'getreide,holz,game', 'am Anfang nur Einfaches');
  const pop = g.fest.pop; same(g.fest.tasks[0].need, pop, 'Menge fürs Fest'); g.res.holz = 50; g.res.getreide = 50;
  same(H.festGive(g, 1), pop, 'Holz fürs Fest'); same(H.festStars(g), 1, 'ein Stern'); same(typeof H.holdFest(g), 'string', 'zu früh gefeiert'); same(typeof H.festGame(g, 3), 'string', 'Turnier zu früh');
  g.day = 14; g.clock = WORK_TO; same(H.festGive(g, 0), pop, 'Essen fürs Fest'); H.festGame(g, 2); same(H.festStars(g), 2, 'zwei Sterne'); H.festGame(g, 3); same(H.festStars(g), 3, 'drei Sterne');
  same(typeof H.holdFest(g), 'string', 'Geschenk aussuchen'); const wis = g.wissen || 0, fe = H.holdFest(g, 'deko'); same(fe.stars, 3, 'Fest'); same(g.wissen, wis + 10, 'Wissen vom Fest'); same(g.deko.fahnen, 1, 'Schmuck'); same(typeof H.holdFest(g, 'deko'), 'string', 'zweimal gefeiert');
  const fast = H.tempo(g, g.folk[0]); H.endDay(g); same(g.cheer, CHEER_DAYS, 'gute Laune'); same(g.fest.s, 2, 'nächstes Fest'); same(g.feste.full, 1, 'gezählt'); void fast;
  // Schmuck aufstellen und wieder wegnehmen
  same(typeof H.buy(g, 'maibaum', 6, 7), 'string', 'Schmuck ohne Fest'); const q = H.key(7, 5), tp = f => H.tempo(g, f); H.setJob(g, g.folk[0], 'both', '6,5', 'store'); const slow = tp(g.folk[0]);
  same(H.buy(g, 'fahnen', 7, 5), null, 'Fahnen'); same(g.deko.fahnen, 0, 'aufgestellt'); same(tp(g.folk[0]), slow + DEKO_TEMPO, 'Schmuck daneben'); same(H.remove(g, 7, 5), null, 'Schmuck weg'); same(g.deko.fahnen, 1, 'Schmuck zurück'); same(tp(g.folk[0]), slow, 'ohne Schmuck'); void q;
  // Vergessen: Mit Sternen feiert das Dorf allein, ohne passiert nichts
  g.day = 21; g.fest.day = 21; g.clock = DAY_MIN; for (const t of g.fest.tasks) if (t.kind === 'give') t.got = 0; g.res.getreide = 200; let nacht = H.endDay(g); same(nacht.fest.stars, 1, 'Fest ohne dich'); same(g.fest.s, 3, 'Wintermarkt');
  g.day = 28; g.fest.day = 28; for (const t of g.fest.tasks) t.got = 0; nacht = H.endDay(g); same(nacht.fest.stars, 0, 'Fest ohne Sterne');
  // Was das Fest braucht, bleibt beim Aufladen da
  g = neu(); g.day = 9; g.fest = { s: 1, day: 14, pop: 10, tasks: [{ kind: 'give', g: 'holz', need: 20, got: 5 }], tries: 3, held: null }; g.res.holz = 30; H.loadAll(g); same(g.res.holz, 15, 'fürs Fest zurückgelegt');
  // Schwung nach drei Sternen, nur heute und nur auf diesem Feld
  g = neu(); g.clock = WORK_FROM; const a0 = H.tempo(g, g.folk[0]); H.help(g, 6, 5, 2); same(H.tempo(g, g.folk[0]), a0, 'kein Schwung'); H.help(g, 6, 5, 3); same(H.tempo(g, g.folk[0]), a0 + SCHWUNG, 'Schwung'); day(g); H.endDay(g); if (g.grid['6,5'].schwung) fail('Schwung am nächsten Tag');
  // Alte Fassung 10
  const v10 = JSON.parse(JSON.stringify(neu())); v10.v = 10; v10.day = 30; for (const k of ['rode', 'fest', 'feste', 'deko']) delete v10[k]; const n11 = H.loadable(v10); same(n11.v, H.HOF_VERSION, 'Fassung 11'); same(n11.news, 11, 'Neuigkeiten 11'); same(n11.fest?.day, 35, 'Fest nach dem Laden'); same(n11.rode.done.length, 0, 'noch nichts gerodet');
}
if (TEIL !== 'spiel') landRules();

// Forschungsbaum, Weggabelungen, die neuen Waren, Ereignisse mit Entscheidung und die Gunst des Königs
function baumRules() {
  const k = '4,6';
  // Ein reiches Tal mit allem, was erforscht werden kann (ohne Weggabelungen)
  const reich = (o = {}) => { const g = Object.assign(neu(), { taler: 1e5, earned: 1e5, wissen: 1e4, rank: 4, special: true, ...o }); for (const n of NODES) if (!H.FORKS[n.id] && n.id !== 'chronik') g.tech[n.id] = true; g.grid['9,9'] = { type: 'city' }; while (g.folk.length < 8) H.addFolk(g); for (const f of g.folk) { Object.assign(f, { trait: null, talent: null, xp: {} }); H.setJob(g, f, null); } for (const r of ALL) g.res[r] = 20; g.res.getreide = 45; g.event = null; g.rev++; return g; };
  const shop = (g, id, lvl = 1, at = k) => { g.grid[at] = { type: 'building', id, lvl, in: {}, out: {}, make: 0, plan: RECIPES[id].map((_, i) => ({ i, on: !i, max: 0 })) }; g.rev++; return g.grid[at]; };
  const wahl = (g, id, i) => { if (id === 'handel') g.wahl.weg ??= 1; if (id === 'winter') g.wahl.zuzug ??= 0; const e = H.research(g, id, i); if (e) fail(`Weggabelung ${id}: ${e}`); };
  // Aufbau des Baums: Jeder Eintrag ist erreichbar, Wissen kostet nur das Neue
  same(NODES.length, 53, 'Forschungen'); same(Object.keys(H.FORKS).length, 10, 'Weggabelungen');
  let g = Object.assign(reich(), { tech: {} }), left = NODES.filter(n => n.id !== 'chronik').length;
  for (let go = true; go;) { go = false; for (const n of H.readyNodes(g)) if (n.id !== 'chronik') { const e = H.research(g, n.id, 0); if (e) fail(`${n.id}: ${e}`); left--; go = true; } }
  same(left, 0, 'alles erforschbar');
  // Weggabelung: eine Seite, umentscheiden kostet noch einmal
  g = reich(); g.wissen = 45; same(typeof H.research(g, 'weg'), 'string', 'ohne Seite'); wahl(g, 'weg', 0); same(g.wissen, 25, 'Wissen bezahlt'); same(typeof H.research(g, 'weg', 0), 'string', 'zweimal dasselbe'); wahl(g, 'weg', 1); same(g.wissen, 5, 'umentschieden'); same(H.chose(g, 'weg', 0), false, 'nur eine Seite'); same(typeof H.research(g, 'weg', 0), 'string', 'zu wenig Wissen');
  g = reich({ rank: 0 }); same(typeof H.research(g, 'handel', 0), 'string', 'Reihe Graf');
  // Chronik: wird teurer und wirkt
  g = reich(); for (const f of Object.keys(H.FORKS)) wahl(g, f, 0); g.wissen = 360; const cap0 = H.cap(g), homes0 = H.homes(g), pr = H.sellPrice(g, 'moebel');
  same(H.research(g, 'chronik', 'platz'), null, 'Kapitel 1'); same(H.research(g, 'chronik', 'wohnen'), null, 'Kapitel 2'); same(H.research(g, 'chronik', 'preis'), null, 'Kapitel 3'); same(g.wissen, 0, 'Preis der Kapitel');
  same(H.cap(g), cap0 + 10, 'größere Keller'); same(H.homes(g), homes0 + 1, 'mehr Wohnplätze'); same(H.sellPrice(g, 'moebel') > pr, true, 'bessere Preise');
  // Wege und Flöße
  g = reich(); for (const x of [5, 6, 7, 8]) g.grid[`${x},9`] = { type: 'road' }; g.grid['4,9'] = { type: 'land', res: 'lehm', out: {} }; g.rev++;
  const t0 = H.way(g, '4,9', '9,9'); wahl(g, 'weg', 0); if (!(H.way(g, '4,9', '9,9') < t0 * 0.8)) fail('Pflasterwege helfen nicht');
  same(H.raftSize(g), 8, 'Floß'); wahl(g, 'weg', 1); same(H.raftSize(g), 12, 'großes Floß');
  // Felder: Fruchtwechsel, Wintersaat, Aufforsten, Honig, Flachs, Fisch
  g = reich(); g.grid = { '5,5': { type: 'land', res: 'getreide', out: {} }, '6,6': { type: 'land', res: 'holz', out: {} }, '9,9': { type: 'settlement' }, '2,2': { type: 'land', res: 'getreide', out: {} }, '3,9': { type: 'land', res: 'gold', out: {} } }; g.rev++; g.day = 1;
  const b = H.basket(g, 5, 5), b2 = H.basket(g, 2, 2); wahl(g, 'feld', 0); same(H.basket(g, 5, 5) > b, true, 'Fruchtwechsel'); same(H.basket(g, 2, 2), b2, 'Fruchtwechsel nur neben etwas anderem');
  g.day = 22; same(H.resting(g, 5, 5), true, 'Winter'); wahl(g, 'feld', 1); same(H.resting(g, 5, 5), false, 'Wintersaat'); same(H.basket(g, 5, 5), 1, 'halbe Körbe');
  const w1 = H.basket(g, 6, 6); wahl(g, 'forst', 0); same(H.basket(g, 6, 6) > w1, true, 'Aufforsten');
  same(H.setCrop(g, 6, 6, true), null, 'Honig'); same(H.resting(g, 6, 6), true, 'kein Honig im Winter'); g.day = 8; same(H.resting(g, 6, 6), false, 'Honig im Sommer'); same(H.goodOf(g.grid['6,6']), 'honig', 'Honig im Korb');
  same(H.setCrop(g, 5, 5, true), null, 'Flachs'); same(H.goodOf(g.grid['5,5']), 'flachs', 'Flachs im Korb'); g.day = 22; same(H.setCrop(g, 3, 9, true), null, 'Fisch'); same(H.resting(g, 3, 9), false, 'Fisch im Winter');
  g.tech.raeucherei = false; same(typeof H.setCrop(Object.assign(g, { grid: { ...g.grid, '3,9': { type: 'land', res: 'gold', out: {} } } }), 3, 9, true), 'string', 'Fisch ohne Räucherei');
  // Rezepte der Weggabelungen
  const perBasket = (id, i, f, side) => { const g2 = reich(), c = shop(g2, id, 1); c.make = i; const a = H.recipe(c, g2); wahl(g2, f, side); const z = H.recipe(c, g2); return [a, z]; };
  for (const [id, i, f, side, n] of [['koehlerei', 0, 'forst', 1, 3], ['ziegelei', 0, 'ofen', 0, 3], ['glashuette', 0, 'ofen', 0, 3], ['baeckerei', 0, 'back', 0, 5]]) { const [a, z] = perBasket(id, i, f, side); if (z.n !== n || a.n >= n) fail(`${f}: ${a.n} → ${z.n}`); }
  { const [a, z] = perBasket('schmiede', 0, 'stahl', 0); if (!a.in.kohle || z.in.kohle) fail('Blasebalg'); const [d, e] = perBasket('weberei', 0, 'stoff', 0); if (!((e.time || 1) < (d.time || 1))) fail('Trittwebstuhl'); }
  // Der Blasebalg arbeitet auch wirklich ohne Holzkohle, und beim Wechseln geht nichts verloren
  g = reich(); shop(g, 'schmiede'); wahl(g, 'stahl', 0); g.res.kohle = 0; H.setJob(g, g.folk[0], 'both', k, 'store'); day(g); if (!g.made.eisenw) fail('Schmiede ohne Kohle'); same(H.toolDays(g, 'eisenw') >= 14, false, 'noch kein Meisterstahl'); wahl(g, 'stahl', 1); same(H.toolDays(g, 'eisenw') >= 14, true, 'Meisterstahl');
  g = reich(); const k0 = H.sellPrice(g, 'kleider'), ku = H.sellPrice(g, 'kuchen'); wahl(g, 'stoff', 1); wahl(g, 'back', 1); same(H.sellPrice(g, 'kleider') > k0 * 1.2, true, 'Färberei'); same(H.sellPrice(g, 'kuchen') > ku * 1.2, true, 'Zuckerguss');
  g = reich(); const c5 = shop(g, 'toepferei'), gp = H.gueteParts(g, c5, H.recipe(c5, g), 0).all; wahl(g, 'ofen', 1); same(H.gueteParts(g, c5, H.recipe(c5, g), 0).all, gp + 25, 'Feine Glasur');
  // Handel, Zuzug, Winter
  g = reich(); for (const z of GOODS) g.made[z] = 5; g.trend = ['holz', 'brot', 'moebel']; wahl(g, 'handel', 1); same(g.trend.length, 5, 'Fernhandel sofort'); same(new Set(g.trend).size, 5, 'fünf verschiedene');
  const back = side => { const q = reich(); wahl(q, 'handel', side); q.mood.moebel = 0.5; H.endDay(q); return q.mood.moebel; }; if (!(back(0) > back(1))) fail('Stammkunden');
  g = reich(); wahl(g, 'zuzug', 0); const neuF = H.addFolk(g); same(H.levelIn(neuF, neuF.talent), 4, 'Schule');
  const zieht = side => { const q = reich({ grid: { '5,6': { type: 'city' }, '9,9': { type: 'city' } } }); wahl(q, 'zuzug', side); q.folk.length = 4; return H.endDay(q).moved; }; same(zieht(1), zieht(0) + 1, 'Gästehaus');
  g = reich({ day: 22 }); const e1 = H.eatNeed(g); wahl(g, 'winter', 0); same(H.eatNeed(g), e1 / 2, 'Warme Stuben'); wahl(g, 'winter', 1); same(H.eatNeed(g), e1, 'ohne warme Stuben'); H.setJob(g, g.folk[0], 'carry', 'store', '9,9'); g.folk[0].job = 'carry'; const wm = H.walkMin(g, g.folk[0]); g.day = 1; same(H.walkMin(g, g.folk[0]), wm * 2, 'Schlitten');
  // Wasserrad
  g = reich({ grid: { '5,6': { type: 'settlement' }, '1,4': { type: 'building', id: 'saegewerk', lvl: 1, in: {}, out: {}, make: 0 } } }); g.rev++; same(H.wheelAt(g, '1,4'), false, 'ohne Fluss'); g.tech.fluss = true; same(H.dig(g, H.SOURCE, ['0,5', '1,5']), null, 'Fluss fürs Rad'); H.endDay(g); same(H.wheelAt(g, '1,4'), false, 'ohne Rad'); g.grid['1,5'].rad = true; g.rev++; H.setJob(g, g.folk[0], 'work', '1,4'); same(H.wheelAt(g, '1,4'), true, 'Wasserrad'); same(H.tempoHere(g, g.folk[0]), 25, 'Wasserrad ist schneller'); g.day = 22; same(H.wheelAt(g, '1,4'), false, 'im Winter steht es');
  // Abends: Kerzen für die Werkstatt, Laternen für Träger. Ohne Kerze ist um 18 Uhr Schluss.
  const abend = (kerzen, licht = true) => { const q = reich(); q.licht = licht; shop(q, 'saegewerk', 3); q.res.holz = 40; q.res.bretter = 0; q.res.kerzen = kerzen; H.setJob(q, q.folk[0], 'both', k, 'store'); H.setJob(q, q.folk[1], 'both', k, 'store'); while (q.clock < WORK_TO) { H.tick(q, 1); q.res.holz = 40; q.res.bretter = 0; } const m = q.made.bretter; H.tick(q, 5); const late = q.folk.filter(f => f.late).length; while (q.clock < 1000) H.tick(q, 7); return [late, q.res.kerzen, q.made.bretter > m, q]; };
  same(abend(5).slice(0, 3).join(), '2,3,true', 'zwei Kerzen'); same(abend(1).slice(0, 2).join(), '1,0', 'eine Kerze'); same(abend(5, false).slice(0, 3).join(), '0,5,false', 'Kerzen aus'); { const q = abend(5)[3], n = H.endDay(q); same(n.licht, 2, 'Kerzen im Bericht'); if (q.folk.some(f => f.late)) fail('morgens noch spät'); }
  // Wer früh schläft, verliert nichts
  { const a = reich(), z = reich(); for (const q of [a, z]) { shop(q, 'saegewerk', 1); H.setJob(q, q.folk[0], 'both', k, 'store'); q.res.holz = 40; day(q); } H.endDay(a); while (z.clock < 900) H.tick(z, 1); H.endDay(z); if (Math.abs(a.made.bretter - z.made.bretter) > 4) fail(`Schlafen kostet Arbeit: ${a.made.bretter} und ${z.made.bretter}`); }
  g = reich(); g.res.laterne = 1; g.res.stiefel = 3; H.setJob(g, g.folk[0], 'carry', 'store', '9,9'); Object.assign(g.folk[0], { job: 'carry', at: 'store', to: '9,9' }); const wz = H.walkMin(g, g.folk[0]); g.event = null; let n = H.endDay(g); same(n.laterne, 1, 'Laterne verteilt'); same(g.folk[0].stiefel, 14, 'Stiefel'); same(n.stiefel, 1, 'Stiefel nur, wer arbeitet'); g.event = null; if (!(H.walkMin(g, g.folk[0]) < wz)) fail('Stiefel sind nicht schneller'); H.setJob(g, g.folk[0], null); H.endDay(g); same(g.folk[0].laterne, false, 'Laterne zurück'); same(g.res.laterne, 1, 'Laterne im Vorrat');
  // Schreibstube: Papier, Brillen, Bücher
  g = reich(); g.grid['3,4'] = { type: 'building', id: 'schreibstube', lvl: 2 }; g.rev++; for (const z of ['papier', 'brille', 'buecher']) g.res[z] = 0; same(H.wissenNight(g).n, 4, 'ohne Papier'); g.res.papier = 1; same(H.wissenNight(g).n, 6, 'ein Papier'); g.res.papier = 9; g.res.brille = 3; g.res.buecher = 2; const wi = g.wissen; n = H.endDay(g); same(g.wissen, wi + 2 * 5 + 10, 'Papier, Brillen und ein Buch'); same(g.res.papier, 7, 'Papier verbraucht'); same(g.res.brille, 1, 'zwei Brillen aufgesetzt'); same(g.res.buecher, 1, 'ein Buch je Nacht');
  // Essen: Räucherfisch, im Winter reicht einer
  g = reich({ day: 22 }); g.menu = ['raeucher', 'getreide']; g.res.raeucher = 5; same(H.endDay(g).ate.raeucher, 5, 'Räucherfisch'); same(g.folk.filter(f => f.food === 'raeucher').length, 5, 'einer je Einwohner');
  // Wirtshaus: ein Met zählt wie zwei Bier
  g = reich({ day: 22 }); g.grid[k] = { type: 'building', id: 'wirtshaus', lvl: 1, in: { met: 2, bier: 0 } }; g.rev++; same(H.endDay(g).met, 2, 'Met ausgeschenkt');
  // Fest mit Lauten
  g = reich(); g.day = 14; g.clock = WORK_TO; g.fest = { s: 1, day: 14, pop: 8, tasks: [{ kind: 'give', g: 'holz', need: 1, got: 1 }, { kind: 'stock', g: 'eisen', need: 99 }, { kind: 'game', need: 3, got: 0 }], tries: 3, held: null }; g.res.laute = 3; H.holdFest(g); same(g.cheer, CHEER_DAYS + 3, 'Lauten'); same(g.res.laute, 0, 'Lauten verschenkt');
  // Ereignisse mit Entscheidung
  const ev = (e, o) => { const q = reich(o); q.event = e; return q; };
  g = ev({ type: 'ernte', res: 'getreide' }); g.day = 1; const eb = H.basket(g, 6, 5); H.answerEvent(g, 1); same(H.basket(g, 6, 5) < eb, true, 'lernen statt ernten'); H.setJob(g, g.folk[0], 'work', '6,5'); H.tick(g, WORK_FROM + 60); if (!(g.folk[0].xp.getreide >= 150)) fail('dreimal so schnell lernen'); same(typeof H.answerEvent(g, 0), 'string', 'nur einmal entscheiden');
  g = ev({ type: 'sturm' }); g.day = 1; g.res.holz = 0; H.setJob(g, g.folk[0], 'both', '6,5', 'store'); const sw = H.stormWood(g); same(sw > 0, true, 'Sturmholz'); same(H.answerEvent(g, 1), null, 'Holz sammeln'); same(g.res.holz, sw, 'Sturmholz im Vorrat'); const g0 = g.made.getreide; day(g); same(g.made.getreide, g0, 'heute keine Ernte');
  g = ev({ type: 'krank', n: 2, pay: 10 }); g.folk[0].ill = g.folk[1].ill = true; same(H.answerEvent(g, 0), null, 'Tee'); same(g.folk.filter(f => f.ill).length, 0, 'alle gesund');
  g = ev({ type: 'krank', n: 2, pay: 10 }); H.endDay(g); same(g.event?.again, true, 'Ansteckung'); same(g.folk.filter(f => f.ill).length, 2, 'zwei angesteckt'); H.endDay(g); if (g.event?.again) fail('steckt ewig an');
  g = ev({ type: 'raeuber', limit: 10, pay: 5, band: 3 }); const q0 = H.quickSale(g), ta = g.taler; H.answerEvent(g, 1); same(g.taler, ta + q0.taler, 'schnell verkauft'); same(g.res.holz, 10, 'nur der Überschuss'); same(Object.keys(H.endDay(g).stolen).filter(H.sells).length, 0, 'nichts mehr zu holen');
  const voll = { grid: { '5,6': { type: 'settlement' }, '9,9': { type: 'city' } } };
  g = ev({ type: 'familie', n: 2, kind: 'koch' }, voll); let p = g.folk.length; same(H.answerEvent(g, 1), null, 'Handwerker'); same(g.folk.length, p + 1, 'einer zieht ein'); same(H.levelIn(g.folk[p], 'koch'), 4, 'Stufe 4');
  g = ev({ type: 'familie', n: 2, kind: 'koch' }, voll); g.res.getreide = 0; g.res.brot = 0; g.res.raeucher = 0; p = g.folk.length; same(H.endDay(g).familie, 2, 'Familie ohne Antwort');
  g = ev({ type: 'gesell', kind: 'schmied' }, voll); p = g.folk.length; H.answerEvent(g, 0); same(H.levelIn(g.folk[p], 'schmied'), 6, 'Geselle'); g = ev({ type: 'gesell', kind: 'schmied' }); const wb = g.wissen; H.answerEvent(g, 1); same(g.wissen, wb + 10, 'Wissen vom Gesellen');
  g = reich(); shop(g, 'saegewerk'); shop(g, 'weberei', 1, '4,8'); g.event = { type: 'streit', at: [k, '4,8'] }; H.answerEvent(g, 1); H.setJob(g, g.folk[0], 'work', '4,8'); same(H.tempoHere(g, g.folk[0]), 10, 'Lob'); for (let i = 0; i < 7; i++) { g.res.getreide = 45; H.endDay(g); } same(H.tempoHere(g, g.folk[0]), 0, 'Lob vorbei');
  g = ev({ type: 'pruefer', goods: ['moebel', 'kleider'] }); const mp = H.sellPrice(g, 'kleider'); H.answerEvent(g, 1); same(H.sellPrice(g, 'kleider'), mp * 2, 'doppelter Preis'); same(g.res.kleider, 19, 'Ware gezeigt'); for (let i = 0; i < 7; i++) { g.res.getreide = 45; g.event = null; H.endDay(g); } same(g.siegel, null, 'Siegel läuft ab');
  g = ev({ type: 'pruefer', goods: ['moebel'] }); H.endDay(g); same(g.gunst, 2, 'Prüfer ohne Antwort');
  // Gunst: Wünsche, bei null Herzen Pause, ab vier mehr Geld
  g = reich(); g.wish = { give: { holz: 1 }, given: {}, by: 99, pay: 5 }; H.deliver(g, 'wish'); same(g.gunst, 4, 'Gunst steigt'); same(H.gunstPay(g), 1.25, 'zahlt mehr');
  g.gunst = 1; g.wish = { give: { holz: 1 }, given: {}, by: g.day, pay: 5 }; g.event = null; H.endDay(g); same(g.gunst, 0, 'Gunst weg'); same(g.nextWish >= g.day + 13, true, 'zwei Wochen Pause'); H.setJob(g, g.folk[0], 'both', '6,5', 'store'); g.made.getreide = 40; g.day = 8 + 28; g.nextWish = 36; g.event = null; H.endDay(g); same(g.gunst, 1, 'neue Chance'); if (!g.wish) fail('kein neuer Wunsch');
  // Alte Fassung 11: alles Freigeschaltete bleibt, Wissen gibt es nachträglich
  const v11 = JSON.parse(JSON.stringify(neu())); Object.assign(v11, { v: 11, day: 50, rank: 2, wissen: 7, tech: { muehle: true, schmiede: true }, doneGoals: ['help', 'worker', 'cart'] }); for (const q of ['wahl', 'chronik', 'licht', 'gunst', 'siegel']) delete v11[q]; for (const q of ['honig', 'kerzen', 'brille']) for (const m of ['res', 'cart', 'made']) delete v11[m][q]; v11.menu = ['bankett', 'mahl', 'fest', 'brot', 'getreide']; v11.grid['9,9'] = { type: 'building', id: 'bibliothek', lvl: 1 };
  const n12 = H.loadable(v11); same(n12.v, H.HOF_VERSION, 'Fassung 12'); same(n12.wissen, 7 + 3 * 2 + 2 * 15 + 30, 'Wissen nachträglich'); same(H.wissenNight(n12).n, 2, 'Schreibstube repariert'); same(!!H.upgradeCost(n12, 9, 9), true, 'Schreibstube ausbauen'); same(n12.tech.schmiede, true, 'Schmiede bleibt'); same(n12.res.honig, 0, 'neue Waren'); same(n12.menu.join(), 'bankett,mahl,fest,brot,raeucher,getreide', 'Essensliste'); same(n12.news, 12, 'Neuigkeiten 12'); same(n12.gunst, 3, 'Gunst am Anfang'); for (let i = 0; i < 10; i++) { n12.res.getreide = 50; day(n12); H.endDay(n12); }
}
if (TEIL !== 'spiel') baumRules();

// ---------- Ein ganzes Spiel ----------
if (TEIL === 'regeln') { console.log('Feste Prüfungen: BESTANDEN'); process.exit(0); }
h = neu();
h.autoSkill = true;

// Wie viel Getreide soll im Lager liegen? Vor dem Winter: genug für 7 Wintertage
function foodReserve() {
  // Mit Bäckerei reicht weniger: aus 1 Getreide wird 1 Brot, und das macht auch im Winter satt
  const s = H.seasonOf(h.day), n = Math.ceil(h.folk.length * (hasShop('baeckerei') ? 1.05 : 1.1));
  const winter = n * 2 * SEASON_DAYS + n;
  if (s === 3) return n * 2 * (SEASON_DAYS - H.dayInSeason(h.day) + 1);
  if (s === 2 || (s === 1 && H.dayInSeason(h.day) > 3)) return Math.min(H.cap(h), winter);
  return n * 2;
}

// Bauplan für Straßen und Siedlungen: alle drei Felder ein Ort, so bleibt um jeden herum Platz
const PLAN = [
  ['road', 7, 6], ['settlement', 8, 6], ['road', 8, 5], ['road', 8, 4], ['settlement', 8, 3], ['road', 7, 3], ['road', 6, 3], ['settlement', 5, 3],
  ['road', 8, 7], ['road', 8, 8], ['settlement', 8, 9], ['road', 7, 9], ['road', 6, 9], ['settlement', 5, 9], ['road', 4, 3], ['road', 3, 3], ['settlement', 2, 3],
  ['road', 4, 9], ['road', 3, 9], ['settlement', 2, 9], ['road', 2, 8], ['road', 2, 7], ['settlement', 2, 6],
];
// Erst ein Bach mitten durchs Tal, an zwei Siedlungen vorbei. Später der große Fluss im Süden mit einem Wasserrad. (FLUSS=0 spielt ohne Wasser, zum Vergleichen)
const BACHE = process.env.FLUSS === '0' ? [] : Array.from({ length: 9 }, (_, x) => H.bachKey(x, 6));
const CANAL = process.env.FLUSS === '0' ? [] : ['0,11', '1,11', '2,11', '3,11', '4,11', '5,11'], RAD = '4,11', AM_RAD = ['3,12', '4,12', '5,12'];
const canalAt = (x, y) => CANAL.includes(H.key(x, y)) || (AM_RAD.includes(H.key(x, y)) && CANAL.length > 0 && ![...DRIVEN].every(hasShop));
function digCanal() {
  if (!CANAL.length || !(h.bought.road >= 1)) return false;
  if (!h.bach[BACHE[0]]) { if (!H.canPay(h, H.digCost(H.planDig(h, H.SOURCE, BACHE, 'bach')))) return false; const e = H.dig(h, H.SOURCE, BACHE, 'bach'); if (e) fail(`Bach: ${e}`); return true; }
  if (!H.known(h, 'fluss')) return false;
  if (!h.grid[CANAL[0]]) { if (!H.canPay(h, H.digCost(H.planDig(h, H.SOURCE, CANAL)))) return false; const e = H.dig(h, H.SOURCE, CANAL); if (e) fail(`Fluss: ${e}`); return true; }
  // Führt der Bauplan die Straße hier hinüber, kommt eine Brücke hin
  if (h.grid['2,10']?.type === 'road' && !h.grid['2,11'].bridge && H.canPay(h, H.BRIDGE)) { const e = H.buildBridge(h, '2,11'); if (e) fail(`Brücke: ${e}`); return true; }
  if (H.known(h, 'wasserrad') && !h.grid[RAD].rad && !h.grid[RAD].neu && H.canPay(h, WHEEL_COST)) { const e = H.buildWheel(h, RAD); if (e) fail(`Wasserrad: ${e}`); return true; }
  return false;
}
// Ist ein Waldstück gerodet, geht der Bauplan dort weiter
const PLAN_NEW = {
  no: [['road', 9, 3], ['road', 10, 3], ['settlement', 11, 3], ['road', 12, 3], ['road', 13, 3], ['settlement', 14, 3], ['road', 15, 3], ['road', 16, 3], ['settlement', 17, 3]],
  o: [['road', 9, 9], ['road', 10, 9], ['settlement', 11, 9], ['road', 12, 9], ['road', 13, 9], ['settlement', 14, 9], ['road', 15, 9], ['road', 16, 9], ['settlement', 17, 9]],
  s: [['road', 8, 10], ['road', 8, 11], ['settlement', 8, 12], ['road', 8, 13], ['road', 8, 14], ['settlement', 8, 15], ['road', 9, 15], ['road', 10, 15], ['settlement', 11, 15]],
  sw: [['road', 2, 10], ['road', 2, 11], ['settlement', 2, 12], ['road', 2, 13], ['road', 2, 14], ['settlement', 2, 15], ['road', 3, 15], ['road', 4, 15], ['settlement', 5, 15]],
  so: [['road', 17, 10], ['road', 17, 11], ['settlement', 17, 12], ['road', 17, 13], ['road', 17, 14], ['settlement', 17, 15]],
};
const clearedAt = {};
const clearWait = () => (freeSpots() < 4 && !nextPlan() ? 1.2 : ORDER.every(hasShop) ? 1.5 : h.rode.done.length ? 5 : 2.5);
function clearing() {
  if (h.rode.news) { clearedAt[h.rode.news.id] = [h.day, h.rode.news.find]; PLAN.push(...PLAN_NEW[h.rode.news.id].filter(([, x, y]) => !h.grid[H.key(x, y)])); h.rode.news = null; spotRev = null; }
  const tower = H.findOf(h, 'turm'); if (tower && !tower[1].fix && h.res.ziegel >= TOWER_COST.ziegel) H.fixTower(h, tower[0]);
  const id = Object.keys(PLAN_NEW).find(id => !h.rode.done.includes(id)), c = H.clearPrice(h);
  // Gerodet wird, wenn genug übrig ist. Wird der Platz knapp, auch schon früher. Solange noch Werkstätten fehlen, gehen die vor.
  const enough = c && h.taler >= c.cost.taler * clearWait();
  if (enough && !h.rode.now) H.clearGive(h);
  if (!id || !enough || H.clearBlock(h, id)) return false;
  const e = H.startClear(h, id); if (e) fail(`Roden: ${e}`);
  return true;
}
// Feste: abgeben, was da ist, und am Abend feiern (das Turnierspiel gelingt nicht immer)
const fests = [];
function feast() {
  const f = h.fest; if (!f || f.held) return;
  f.tasks.forEach((t, i) => { if (t.kind === 'give' && (t.g !== 'getreide' || h.res.getreide - t.need >= H.eatNeed(h))) H.festGive(h, i); });
  if (!H.festOpen(h)) return;
  H.festGame(h, 2); H.festGame(h, h.day % 3 ? 3 : 2);
  const gift = H.festStars(h) === 3 ? H.festGifts(h).find(g => !g.no).id : null, r = H.holdFest(h, gift);
  if (typeof r === 'string') fail(`Fest: ${r}`);
  fests.push(`${FESTE[f.s].name} Tag ${h.day} ${r.stars}${r.gift ? ` (${r.gift} ${r.n})` : ''}${r.stars < 3 ? ` offen: ${f.tasks.filter(t => !H.taskState(h, t).done).map(t => `${t.kind} ${t.g || ''} ${H.taskState(h, t).have}/${t.need}`).join(', ')}` : ''}`);
  for (const d of Object.keys(DEKO)) if (h.deko[d] > 0) { const at = H.targets(h, SHOP.find(s => s.id === d)).filter(([x, y]) => !PLAN.some(p => p[1] === x && p[2] === y) && !canalAt(x, y)).pop(); if (at) H.buy(h, d, ...at); }
}
const plotOk = (t, x, y) => H.canPlace(h, SHOP.find(i => i.id === t), x, y);
const nextPlan = () => PLAN.find(([t, x, y]) => !h.grid[H.key(x, y)] && !(t === 'road' && canalAt(x, y)) && plotOk(t, x, y));
// Gemerkt, solange sich auf der Karte nichts ändert (h.rev), das spart die meiste Rechenzeit
let spotRev = null, spotMem = {};
function bestSpot(item) {
  if (spotRev !== h.rev) { spotRev = h.rev; spotMem = {}; }
  return item.id in spotMem ? spotMem[item.id] : (spotMem[item.id] = findSpot(item));
}
const freeSpots = () => { bestSpot(SHOP[0]); return (spotMem.free ??= H.targets(h, SHOP[0]).filter(([x, y]) => !PLAN.some(p => p[1] === x && p[2] === y) && !canalAt(x, y)).length); };
// Bester Platz: Gebäude neben möglichst viele passende Landschaften, Landschaften neben passende Gebäude
function findSpot(item) {
  if (item.kind === 'road' || item.kind === 'settlement') { const p = nextPlan(); return p && p[0] === item.kind ? [p[1], p[2]] : null; }
  // Ein Lager kommt dahin, wo es am meisten Weg spart
  if (item.id === 'lager') {
    // ... möglichst an die Straße, damit neben den Siedlungen Platz für Felder bleibt
    const amOrt = (x, y) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => ['settlement', 'city'].includes(h.grid[H.key(x + a, y + b)]?.type))), s = H.storeSpot(h, (x, y) => H.canPlace(h, item, x, y) && (freeSpots() > 3 || !amOrt(x, y)) && !PLAN.some(p => p[1] === x && p[2] === y) && !canalAt(x, y));
    spotMem.gain = s?.gain || 0; return s && H.canPlace(h, item, ...H.unkey(s.k)) ? H.unkey(s.k) : null;
  }
  const open = H.targets(h, item).filter(([x, y]) => !PLAN.some(p => p[1] === x && p[2] === y) && (item.wheel ? !CANAL.includes(H.key(x, y)) : !canalAt(x, y)));
  if (!open.length) return null;
  const score = ([x, y]) => {
    let s = MILLS.has(item.id) && H.nextWheel(h, H.key(x, y)) ? 2 : 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = h.grid[H.key(x + a, y + b)];
      if (!n) { s += 0.1; continue; }
      if (item.boost && n.type === 'land' && n.res === item.boost) s += 3;
      if (item.kind === 'land' && n.type === 'building' && SHOP.find(i => i.id === n.id)?.boost === item.res) s += 3;
      if (item.kind === 'land' && n.type === 'land' && n.res === item.res) s += 1;
    }
    return s;
  };
  return open.sort((a, b) => score(b) - score(a))[0];
}

const hasShop = id => all().some(([, , c]) => c.id === id);
const canMake = g => lands().some(([, , c]) => c.res === g || H.altOf(h, c)?.good === g) || shops().some(([, , c]) => RECIPES[c.id].some((r, i) => r.out === g && offen(c, i)));
const offen = (c, i) => H.recipeOpen(c, i, h) && !H.workDone(h, RECIPES[c.id][i]);
// Reihenfolge, in der der Computer die Werkstätten haben will
const ORDER = ['saegewerk', 'muehle', 'baeckerei', 'ziegelei', 'toepferei', 'tischlerei', 'schreibstube', 'weberei', 'brauhaus', 'schneiderei', 'wirtshaus', 'giesserei', 'koehlerei', 'bauhof', 'schmiede', 'kaeserei', 'muenze', 'goldschmiede', 'glashuette', 'markt', 'denkmal', 'badhaus', 'uhrmacher', 'rathaus', 'wagnerei', 'waffenkammer', 'hofkueche', 'ausstatter', 'kathedrale', 'turmuhr', 'hofkutsche', 'thron'];
ORDER.splice(ORDER.indexOf('markt'), 0, 'kerzenzieherei', 'papiermuehle', 'raeucherei');
ORDER.splice(ORDER.indexOf('badhaus') + 1, 0, 'hammerwerk', 'oelmuehle');

// Was will der Computer als Nächstes? (einfache Reihenfolge)
function wish() {
  const ls = lands(), free = H.freePeople(h);
  const can = id => { const it = SHOP.find(i => i.id === id); return it && H.unlocked(h, it) && !H.soldOut(h, it) && bestSpot(it) ? it : null; };
  const list = [];
  const spots = freeSpots();
  const stores = all().filter(([, , c]) => c.id === 'lager').length, orte = all().filter(([, , c]) => c.type === 'settlement' || c.type === 'city').length;
  if (foodReserve() > H.cap(h) * 0.8 && stores < orte + 2 && can('lager')) list.push(can('lager'));
  // Liegt viel weit weg vom nächsten Lager, kommt ein neues dorthin
  else if (stores <= orte && can('lager') && spotMem.gain >= 6 && h.taler >= H.price(h, can('lager')).taler) list.push(can('lager'));
  const places = ls.filter(([x, y]) => !H.resting(h, x, y)).length * (h.taler > 3000 ? 2 : MAX_WORKERS) + shops().length / 2;
  let noLand = false;
  // Sind alle Siedlungen gebaut, bleibt Platz für die Werkstätten frei, die noch fehlen
  const keep = nextPlan() ? 1 + ['kerzenzieherei', 'papiermuehle', 'raeucherei'].filter(id => h.rank >= 2 && !hasShop(id)).length : ORDER.filter(id => !hasShop(id) && !H.atEdge(SHOP.find(i => i.id === id))).length;
  if (places < h.folk.length + 1 && spots > keep) {
    const order = ls.filter(l => l[2].res === 'getreide').length * 8 < h.folk.length * (h.folk.length > 40 ? 0.9 : 1.5) ? ['getreide'] : ['gold', 'erz', 'wolle', 'lehm', 'holz', 'getreide'].sort((a, b) => ls.filter(l => l[2].res === a).length - ls.filter(l => l[2].res === b).length);
    noLand = true;
    for (const r of order) { const it = can(`land_${r}`); if (it) { list.push(it); noLand = false; break; } }
  }
  if (H.homes(h) - h.folk.length <= 1 || noLand || spots < 2) {
    if (can('settlement')) list.push(can('settlement'));
    else if (can('road')) list.push(can('road'));
  }
  // Von jedem Rohstoff eine Landschaft, sobald Geld da ist
  if (h.taler > 500 && spots > 0) { const r = RES.find(r => !ls.some(([, , c]) => c.res === r) && can(`land_${r}`)); if (r) list.unshift(can(`land_${r}`)); }
  // Fehlt ein Rohstoff dauernd, obwohl überall schon drei Leute arbeiten: noch eine Landschaft davon
  if (h.taler > 1500 && spots > 1) {
    const not = list[0] ? H.price(h, list[0]) : {};
    const r = ['wolle', 'lehm', 'erz', 'gold', 'holz'].find(r => { const l = ls.filter(([, , c]) => c.res === r); return h.res[r] < (not[r] || 10) && l.length < 6 && l.every(([x, y]) => H.workersAt(h, H.key(x, y)).length >= MAX_WORKERS) && can(`land_${r}`); });
    if (r) list.unshift(can(`land_${r}`));
  }
  if (spots === 1 && nextPlan() && hasShop('baeckerei') && h.taler > 300 && ls.length < shops().length) {
    const n = r => ls.filter(([, , c]) => c.res === r).length, r = ['getreide', 'wolle', 'lehm', 'holz'].sort((a, b) => n(a) - n(b) || h.res[a] - h.res[b])[0];
    if (can(`land_${r}`)) list.unshift(can(`land_${r}`));
  }
  // Die nächste Werkstatt, deren Zutaten schon da sind
  for (const id of ORDER) {
    const it = can(id);
    if (!it || hasShop(id) || (it.work && !h.res[id] && !canMake(id))) continue;
    // Der letzte Bauplatz bleibt für eine Landschaft frei, sonst fehlen die Rohstoffe für die nächste Siedlung
    if (spots < 2 && nextPlan() && hasShop('baeckerei') && !H.atEdge(it) && ls.length <= shops().length) break;
    // Hofwerkstätten erst, wenn das Tal groß genug ist
    if (H.atEdge(it) && !it.work && (h.folk.length < 60 || h.taler < it.cost.taler * 3)) continue;
    if (RECIPES[id] && !it.boost && !Object.keys(RECIPES[id][0].in).every(canMake)) continue;
    if (it.boost && !ls.some(([, , c]) => c.res === it.boost)) continue;
    // Werkstätten zuerst, sobald die Taler reichen
    if (h.taler >= H.price(h, it).taler && h.folk.length >= 10 && (ls.length > shops().length || h.taler > 3000)) list.unshift(it); else list.push(it);
    break;
  }
  // Fehlt für den ersten Wunsch ein Rohstoff ganz, erst eine Landschaft dafür kaufen
  if (list[0]) {
    const miss = Object.keys(list[0].cost).find(k => k !== 'taler' && !canMake(k) && h.res[k] < list[0].cost[k]);
    if (miss) { if (can(`land_${miss}`)) list.unshift(can(`land_${miss}`)); else if (GOODS.includes(miss)) list.shift(); }
  }
  return list;
}
const cityCost = () => { const c = all().find(([, , c]) => c.type === 'settlement'); return c && hasShop('bauhof') ? H.upgradeCost(h, c[0], c[1]) : null; };

// Alle Waren, die aus etwas anderem entstehen: das Ende der Kette zuerst
const CHAIN = ['stahlw', 'feinstahl', 'seife', 'oel', 'buecher', 'laute', 'laterne', 'brille', 'pastete', 'lebkuchen', 'met', 'stiefel', 'papier', 'leinen', 'raeucher', 'kerzen', 'thron', 'hofkutsche', 'turmuhr', 'tafel', 'kronen', 'schatz', 'ritter', 'kutsche', 'bankett', 'standuhr', 'diadem', 'ruestung', 'truhe', 'pracht', 'teppich', 'fein', 'fassbier', 'kuchen', 'fenster', 'schmuck', 'eisenw', 'holzw', 'moebel', 'kleider', 'fass', 'raedchen', 'glas', 'baustoff', 'geschirr', 'bier', 'brot', 'kaese', 'mehl', 'tuch', 'ziegel', 'bretter', 'eisen', 'kohle'];
// So viel möchte der Computer von jeder Ware dahaben (Wünsche, Essen, Werkzeug und alles, was dafür nötig ist)
function wants() {
  const w = {}, n = h.folk.length, add = (g, k) => { if (g !== 'taler') w[g] = (w[g] || 0) + k; };
  const want = wish()[0];
  if (want) for (const [g, k] of Object.entries(H.price(h, want))) add(g, k);
  if (H.known(h, 'wasserrad') && h.grid[RAD] && !h.grid[RAD].rad) for (const [g, k] of Object.entries(WHEEL_COST)) add(g, k);
  for (const [g, k] of Object.entries(cityCost() || {})) add(g, k);
  if (h.day > 28) for (const [g, k] of Object.entries(nextUp(false)?.[2] || {})) add(g, k);
  if (hasShop('baeckerei')) add('brot', n * 1.5);
  if (hasShop('wirtshaus')) add('bier', 6);
  if (canMake('stahlw')) add('stahlw', n / 5);
  if (canMake('seife') && hasShop('badhaus')) add('seife', Math.ceil(n / SEIFE_FOR) * 2);
  if (hasShop('schmiede')) add('eisenw', n / 4); else if (hasShop('tischlerei')) add('holzw', n / 4);
  // Was der König haben möchte
  for (const [g, k] of Object.entries(H.kingNeeds(h))) add(g, k);
  if (h.rank >= 2 && h.taler >= (H.clearPrice(h)?.cost.taler * clearWait() || Infinity) && !Object.keys(h.rode.given).length) for (const [g, k] of Object.entries(H.clearLeft(h))) add(g, k);
  // Von jeder Ware ein paar
  for (const g of GOODS) if (canMake(g) && !LUXURY.includes(g) && g !== 'holzw') w[g] = Math.max(w[g] || 0, 8);
  if (hasShop('kaeserei')) add('kaese', n / 2);
  // Hofwaren: Kutschen für die Träger, Ritter gegen die Räuber, Schatztruhen, Festbankett
  if (canMake('kutsche')) add('kutsche', H.ownUse(h, 'kutsche'));
  if (canMake('ritter')) add('ritter', Math.min(2, Math.max(H.bandOf(h), 8) - H.knights(h)));
  if (canMake('schatz') && h.schatz < SCHATZ_MAX) add('schatz', 1);
  if (canMake('bankett')) add('bankett', n / 2);
  // Kerzen für den Abend, Papier und Brillen für die Schreibstube, Stiefel und Laternen für die Träger, Lauten fürs Fest
  const sh = h.folk.filter(f => f.job && f.job !== 'carry' && H.isShop(h.grid[f.at])).length, desk = all().find(([, , c]) => c.id === 'schreibstube')?.[2];
  if (canMake('kerzen')) add('kerzen', sh * 2);
  if (canMake('papier') && desk) add('papier', desk.lvl * 4);
  if (canMake('brille') && desk) add('brille', desk.lvl - (desk.brille || 0));
  if (canMake('buecher') && desk) add('buecher', 2);
  if (canMake('laute')) add('laute', 3);
  if (canMake('laterne')) add('laterne', H.ownUse(h, 'laterne'));
  if (canMake('stiefel')) add('stiefel', Math.ceil(n / 14) + 2);
  if (canMake('raeucher')) add('raeucher', n);
  if (canMake('met')) add('met', 4);
  // Zahnräder für den nächsten Anbau
  if (canMake('raedchen') && shops().some(([, , c]) => c.lvl >= ADD_FROM && !c.add)) add('raedchen', ADD_COST.raedchen);
  for (const g of CHAIN) {
    const s = shops().find(([, , c]) => RECIPES[c.id].some((r, i) => r.out === g && offen(c, i)));
    const lack = (w[g] || 0) - h.res[g];
    if (!s || lack <= 0) continue;
    const r = RECIPES[s[2].id].find(r => r.out === g);
    for (const [i, k] of Object.entries(r.in)) add(i, Math.ceil(lack / r.n) * k);
  }
  return w;
}

// Zweite Ernte: bei mehreren gleichen Landschaften liefert eine davon Milch, Sand oder Edelsteine, sonst das, was gerade knapper ist
function crops() {
  const next = wish()[0] ? H.price(h, wish()[0]) : {}, king = H.kingNeeds(h);
  for (const [res, a] of Object.entries(LAND_ALT)) {
    const ls = lands().filter(([, , c]) => c.res === res && H.altOf(h, c));
    if (!ls.length || (SHOP.some(i => i.id === a.need) && !hasShop(a.need))) continue;
    ls.forEach(([x, y, c], i) => {
      const need = 10 + (res === 'getreide' ? foodReserve() : 0) + (next[res] || 0) + Math.min(60, king[res] || 0);   // so viel vom Rohstoff muss da sein
      const ruht = (a.mult || [1, 1, 1, res === 'getreide' ? 0 : 1])[H.seasonOf(h.day)] === 0, alt = ruht || (ls.length > 1 && i > 0) ? false : c.alt ? h.res[res] >= need : h.res[res] >= need + 15 && h.res[a.good] < 30;
      // Mit vielen Äckern wächst auf dem letzten immer Flachs, solange davon nicht genug da ist (sonst reicht das Getreide nie)
      const flachs = res === 'getreide' && !ruht && ls.length >= 6 && i === ls.length - 1 && (hasShop('papiermuehle') || hasShop('oelmuehle')) && h.res.flachs < 40;
      if (!!c.alt !== (alt || flachs)) H.setCrop(h, x, y, alt || flachs);
    });
  }
}
// Anbauten: Meisterstube für fertige Waren, sonst Schwungrad oder Sparkammer
function addons(cost) {
  const s = shops().find(([, , c]) => c.lvl >= ADD_FROM && !c.add);
  if (!s || Object.entries(ADD_COST).some(([g, n]) => H.have(h, g) < n + (cost[g] || 0))) return false;
  const [x, y, c] = s, last = RECIPES[c.id][RECIPES[c.id].length - 1].out;
  const e = H.setAddon(h, H.key(x, y), LUXURY.includes(last) ? 'meister' : ['saegewerk', 'giesserei', 'ziegelei'].includes(c.id) ? 'spar' : 'rad');
  if (e) fail(`Anbau: ${e}`);
  return true;
}

// Einwohner verteilen: genug auf den Acker, der Rest nach Nutzen. Geändert wird nur, was sich wirklich ändert.
function assign() {
  const w = wants(), plan = [], stock = { ...h.res }, needNow = { ...cityCost() };
  if (wish()[0]) for (const [g, k] of Object.entries(H.price(h, wish()[0]))) needNow[g] = (needNow[g] || 0) + k;
  // Ist nichts zu kaufen, geht der nächste Ausbau vor
  if (!wish()[0] && h.day > 56) for (const [g, k] of Object.entries(nextUp(false)?.[2] || {})) needNow[g] = (needNow[g] || 0) + k;
  // Sind das erste Brot oder Papier das nächste Ziel, gehen sie vor (wie bei einem Spieler, der dem Ziel folgt)
  const brotZiel = H.openGoals(h).some(o => o.id === 'bread') && hasShop('baeckerei') && h.res.getreide > H.eatNeed(h) * 3;
  if (brotZiel) needNow.brot = (needNow.brot || 0) + 4;
  if (H.openGoals(h).some(o => o.id === 'paper') && canMake('papier')) needNow.papier = (needNow.papier || 0) + 3;
  // Die Garde für den Rang König und das Fest zur Krönung gehen vor
  if (h.rank === 6 && canMake('ritter') && H.knights(h) < 8) needNow.ritter = 1;
  delete needNow.taler;
  // Was für den Wunsch oder für die Aufträge des Königs noch fehlt, braucht auch seine Zutaten (Brot braucht Mehl)
  const withParts = need => {
    for (const g of CHAIN) {
      const s = shops().find(([, , c]) => RECIPES[c.id].some((r, i) => r.out === g && offen(c, i))), lack = (need[g] || 0) - h.res[g];
      if (!s || lack <= 0) continue;
      const r = RECIPES[s[2].id].find(r => r.out === g);
      for (const [i, m] of Object.entries(r.in)) need[i] = (need[i] || 0) + Math.ceil(lack / r.n) * m;
    }
  };
  withParts(needNow);
  const forWish = { ...needNow };   // bleibt liegen, auch wenn der König gerade etwas anderes will
  for (const [g, k] of Object.entries(H.kingNeeds(h))) needNow[g] = (needNow[g] || 0) + Math.min(k, 30);
  withParts(needNow);
  const team = h.folk.filter(f => !f.rode), n = team.length, winter = H.seasonOf(h.day) === 3;
  const count = {};
  const room = k => MAX_WORKERS - (count[k] || 0);
  const put = k => { count[k] = (count[k] || 0) + 1; plan.push(k); };
  const perDay = k => 5 * H.basketSize(h, k);
  let food = 0;
  const foodNeed = winter && H.chose(h, 'feld', 1) ? H.eatNeed(h) : winter ? 0 : H.eatNeed(h) + Math.max(0, foodReserve() - h.res.getreide) / Math.max(1, (SEASON_DAYS - H.dayInSeason(h.day) + 1)) + (hasShop('baeckerei') ? n / 2 : 0);
  const acker = lands().filter(([x, y, c]) => c.res === 'getreide' && !c.alt && !H.resting(h, x, y)).map(([x, y]) => H.key(x, y)).sort((a, b) => perDay(b) - perDay(a));
  for (const k of acker) while (food < foodNeed && room(k) > 0 && plan.length < n) { put(k); food += perDay(k); }
  const value = k => {
    const c = h.grid[k];
    let v;
    if (c.type === 'land') {
      if (H.resting(h, ...H.unkey(k))) return -1;
      v = (PRICE[H.cropOf(c)] || (hasShop('muenze') ? 5 : 0.1)) * perDay(k);
    } else {
      const rs = RECIPES[c.id];
      // Was gebraucht wird, zuerst, sonst das, was am meisten bringt. Nur, wofür die Zutaten reichen.
      const ok = r => Object.entries(r.in).every(([g, m]) => stock[g] - (g === 'getreide' ? (brotZiel && r.out === 'mehl' ? H.eatNeed(h) * 2 : foodReserve()) : !(forWish[r.out] > stock[r.out]) ? forWish[g] || 0 : 0) >= m * (r.one ? 1 : Math.max(r.bin ? 1 : 2, c.lvl)));
      const gain = r => ((needNow[r.out] || 0) > stock[r.out] ? 1000 : (w[r.out] || 0) > stock[r.out] ? 200 : 0) + ((PRICE[r.out] || 1) * r.n - Object.entries(r.in).reduce((s, [g, m]) => s + (PRICE[g] || 3) * m, 0)) * (LUXURY.includes(r.out) || r.out === 'taler' ? H.moodOf(h, r.out) : 0);
      const best = rs.map((r, i) => [r, i]).filter(([r, i]) => offen(c, i) && ok(r)).sort((a, b) => gain(b[0]) - gain(a[0]))[0];
      if (!best) return -1;
      if (rs.length > 1 && !count[k]) H.setRecipe(h, ...H.unkey(k), best[1]);
      const r = H.recipe(c);
      v = ((PRICE[r.out] || 1) * r.n - Object.entries(r.in).reduce((s, [g, m]) => s + (PRICE[g] || 3) * m, 0)) * c.lvl * 4;
    }
    const g = H.goodOf(c);
    if ((needNow[g] || 0) > (stock[g] || 0)) v += 500;
    else if ((w[g] || 0) > (stock[g] || 0)) v += 100;
    else if (GOODS.includes(g) && !LUXURY.includes(g)) v = -1;   // nicht auf Vorrat
    return v;
  };
  while (plan.length < n) {
    const free = Object.keys(h.grid).filter(k => (h.grid[k].type === 'land' || H.isShop(h.grid[k])) && room(k) > 0).map(k => [value(k), k]).filter(f => f[0] >= 0).sort((a, b) => b[0] - a[0]);
    if (!free.length) break;
    const k = free[0][1], g = H.goodOf(h.grid[k]);
    put(k);
    if (g !== 'taler') stock[g] += perDay(k);
    for (const [i, m] of Object.entries(H.recipe(h.grid[k])?.in || {})) stock[i] -= m * h.grid[k].lvl * 4;
  }
  // Wirtshaus: einer bringt Bier
  const pub = Object.keys(h.grid).find(k => h.grid[k].id === 'wirtshaus');
  // Drei Leute an einem Ort: einer davon trägt nur noch
  const jobs = [];
  for (const [k, m] of Object.entries(count)) {
    const team = m === 3 && h.special && H.goodOf(h.grid[k]) !== 'taler' && h.grid[k].type === 'land';
    for (let i = 0; i < m; i++) jobs.push(team ? (i < 2 ? ['work', k, null] : ['carry', k, 'store']) : ['both', k, 'store']);
  }
  if (pub && h.res.bier + (h.grid[pub].in.bier || 0) > 0) { if (jobs.length >= n) jobs.pop(); jobs.push(['carry', 'store', pub]); }
  const left = [...team];
  // Fehlt noch der erste Meister, bleiben die drei Besten in ihrem Beruf (wie bei einem Spieler, der dem Ziel folgt)
  const fest = [];
  if (h.day > 28 && !h.doneGoals.includes('master')) {
    const top = team.map(f => [f, Object.entries(f.xp).sort((a, b) => b[1] - a[1])[0]]).filter(t => t[1]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3);
    for (const [f, [kind]] of top) {
      const fits = ([j, a]) => (j === 'carry' ? 'carry' : H.kindAt(h.grid[a])) === kind, i = jobs.findIndex(j => fits(j) && j[0] === f.job && j[1] === f.at && j[2] === f.to), q = i >= 0 ? i : jobs.findIndex(fits);
      if (q < 0) continue;
      const [[j, a, b]] = jobs.splice(q, 1); left.splice(left.indexOf(f), 1);
      if (f.job !== j || f.at !== a || (j !== 'work' && f.to !== b)) fest.push([f, j, a, b]);
    }
  }
  const open = jobs.filter(([j, a, b]) => { const i = left.findIndex(f => f.job === j && f.at === a && (j === 'work' || f.to === b)); if (i < 0) return true; left.splice(i, 1); return false; });
  for (const f of [...left, ...fest.map(m => m[0])]) H.setJob(h, f, null);
  for (const m of fest) { const e = H.setJob(h, ...m); if (e) fail(`Meister: ${e}`); }
  for (const [j, a, b] of open) { const kind = j === 'carry' ? 'carry' : H.kindAt(h.grid[a]), f = left.reduce((x, y) => (H.fit(y, kind) > H.fit(x, kind) ? y : x)); left.splice(left.indexOf(f), 1); const e = H.setJob(h, f, j, a, b); if (e) fail(`Aufgabe ${j} ${a} ${b}: ${e}`); }
}

// Eine Siedlung bringt neue Leute (und damit mehr Essen): Dafür darf der Wintervorrat noch fehlen
// (Ist kein Bauplatz mehr frei, geht die nächste Siedlung vor, sonst gibt es auch nie mehr Äcker)
const food = (c, it) => !c.getreide || h.res.getreide - c.getreide >= (it?.kind === 'settlement' && (H.seasonOf(h.day) < 2 || freeSpots() < 1) ? H.eatNeed(h) * 2 : foodReserve());
const ups = () => all().filter(([, , c]) => c.type === 'building').map(([x, y, c]) => [x, y, H.upgradeCost(h, x, y), c]).filter(u => u[2] && Object.keys(u[2]).every(g => g === 'taler' || canMake(g)));
// Nächster Ausbau: zuerst Werkstätten, die damit ein neues Rezept bekommen, sonst das günstigste Gebäude
// (für ein Meisterwerk fehlt noch eine Stufe: das geht vor)
const opens = c => (h.rank >= 5 && (RECIPES[c.id] || []).some(r => r.one && r.lvl > c.lvl) ? 2 : 0) + (RECIPES[c.id] || []).some(r => r.lvl === c.lvl + 1) || (H.isShop(c) && c.lvl === ADD_FROM - 1);
const upList = store => ups().sort((a, b) => store * ((b[3].id === 'lager') - (a[3].id === 'lager')) || (h.day > 28) * (opens(b[3]) - opens(a[3])) || talerValue(a[2]) - talerValue(b[2]));
const nextUp = store => upList(store)[0];
// Forschungsbaum: Mit Talern das, was als Nächstes kommt, mit Wissen das Günstigste zuerst, danach die Chronik.
// Seiten der Weggabelungen: SEITE=0 oder 1 für alle, WAHL=weg:1,feld:0 für einzelne, sonst je nach Zufallszahl mal so, mal so
const WAHL = Object.fromEntries((process.env.WAHL || '').split(',').filter(Boolean).map(t => t.split(':')));
const techAt = {};
const sideOf = id => (WAHL[id] !== undefined ? +WAHL[id] : process.env.SEITE !== undefined ? +process.env.SEITE : (Object.keys(H.FORKS).indexOf(id) + SEED) % 2);
const learnTaler = () => { const n = H.readyNodes(h).find(n => { const c = H.nodeCost(h, n); return c.taler && (h.taler >= c.taler * 2 || SHOP.find(i => i.id === n.id).need <= h.earned / 4); }); if (n) H.research(h, n.id); return !!n; };
function learnTree() {
  // Mit Wissen zuerst, was das aktuelle Ziel braucht (Kerzen, Papier, Statue), dann der Reihe nach
  const goal = { candle: ['kerzenzieherei'], statue: ['handel'], paper: ['papiermuehle', 'leinen'] }[H.currentGoal(h)?.id] || (h.rank === 3 && !H.known(h, 'handel') ? ['handel'] : []);
  if (goal.some(id => !H.known(h, id) && !H.nodeBlock(h, id) && H.nodeCost(h, H.nodeOf(id)).wissen > h.wissen)) return learnTaler();
  for (const n of H.readyNodes(h).sort((a, b) => goal.includes(b.id) - goal.includes(a.id))) {
    const c = H.nodeCost(h, n), it = SHOP.find(i => i.id === n.id);
    if (c.taler && !(h.taler >= c.taler * 2 || it.need <= h.earned / 4)) continue;
    // Die Chronik erst, wenn sonst nichts mehr fehlt (oder genug übrig ist)
    if (n.id === 'chronik' && h.wissen < 200 && NODES.some(o => o.wissen && o.id !== 'chronik' && !H.known(h, o.id))) continue;
    const e = H.research(h, n.id, n.id === 'chronik' ? ['platz', 'preis', 'wohnen'][h.chronik.n % 3] : sideOf(n.id));
    if (e) fail(`Forschen ${n.id}: ${e}`);
    techAt[n.id] ??= [h.day, n.wissen];
    return true;
  }
  return false;
}
function shop() {
  while (h.res.schatz && h.schatz < SCHATZ_MAX) H.placeChest(h);
  while (h.res.ritter && H.knights(h) < Math.max(8, H.bandOf(h))) H.makeKnight(h);
  if (learnTree()) return true;
  if (digCanal() || clearing()) return true;
  const want = wish()[0];
  const cost = want ? H.price(h, want) : {};
  // Ist das aktuelle Ziel „Stufe 3“, baut der Computer zuerst ein Gebäude aus (wie ein Spieler, der dem Ziel folgt)
  if (H.currentGoal(h)?.id === 'level') {
    const best = ups().sort((a, b) => b[3].lvl - a[3].lvl)[0];
    if (best && H.canPay(h, best[2]) && food(best[2])) { H.upgrade(h, best[0], best[1]); return true; }
    if (best) return false;
  }
  if (addons(cost)) return true;
  const city = cityCost();
  if (city && H.canPay(h, city) && food(city)) { const c = all().find(([, , c]) => c.type === 'settlement'); H.upgrade(h, c[0], c[1]); return true; }
  // Den ersten Wunsch, der bezahlbar ist (spätere nur, wenn sie dem ersten nichts wegnehmen)
  for (const it of wish()) {
    const c = H.price(h, it);
    if (!H.canPay(h, c) || !food(c, it) || (it !== want && Object.entries(c).some(([g, k]) => cost[g] && H.have(h, g) - k < cost[g]))) continue;
    const spot = bestSpot(it);
    if (spot) { const err = H.buy(h, it.id, ...spot); if (err) fail(`Kauf ${it.id}: ${err}`); return true; }
  }
  // Ausbauen: das günstigste Gebäude, wenn genug übrig ist (nicht auf Kosten des Wunsches)
  const store = foodReserve() > H.cap(h) * 0.8;
  const list = upList(store);
  // Mit vollen Kassen wird ausgebaut, was gerade geht, auch wenn danach etwas für den nächsten Kauf fehlt (an jedem zweiten Tag)
  const rich = h.taler > 3000 && h.day % 2 === 0;
  for (const u of rich ? list : list.slice(0, 1)) {
    const after = Object.fromEntries(Object.entries(u[2]).map(([k, v]) => [k, v + (rich ? 0 : cost[k] || 0)]));
    if (H.canPay(h, after) && food(u[2])) { H.upgrade(h, u[0], u[1]); return true; }
  }
  return false;
}

// Was nicht gebraucht wird, kommt abends auf den Marktkarren
function loadCart() {
  const w = wants();
  const up = nextUp(false)?.[2] || {};
  const used = new Set(shops().flatMap(([, , c]) => RECIPES[c.id].filter((r, i) => offen(c, i)).flatMap(r => Object.keys(r.in))));
  for (const k of ALL) {
    const keep = Math.max(w[k] || 0, up[k] || 0, LUXURY.includes(k) ? 0 : used.has(k) ? 25 : 10) + (k === 'getreide' ? foodReserve() : 0);
    if (h.res[k] > keep) H.load(h, k, Math.floor(h.res[k] - keep));
  }
}

// Aufträge und Wünsche abliefern (was für den nächsten Kauf nötig ist, bleibt da), auf Ereignisse antworten
let wishDone = 0, wishLost = 0;
const rankAt = {}, events = {};
function king() {
  const want = wish()[0], cost = want ? H.price(h, want) : {};
  for (const o of [...RANKS[h.rank].orders.filter(o => o.give).map(o => o.id), 'wish']) {
    // Erst liefern, wenn danach noch genug für den nächsten Kauf da ist
    const left = o === 'wish' ? H.wishLeft(h) : H.orderState(h, RANKS[h.rank].orders.find(q => q.id === o)).left;
    if (Object.entries(left).some(([g, k]) => H.have(h, g) - Math.min(k, 30) < (cost[g] || 0)) || (H.seasonOf(h.day) > 1 && (left.brot || left.getreide))) continue;
    const r = H.deliver(h, o);
    if (r.done && o === 'wish') wishDone++;
  }
  while (H.checkRank(h)) rankAt[h.rank] = h.day;
  if (h.rank >= 1) h.berta = false;
  const e = h.event;
  if (e?.type === 'haendler') e.offers.forEach((o, i) => { if (o.get.taler || h.taler > 10 * (o.give.taler || 0)) H.answerEvent(h, i); });
  else if (e?.type === 'gesell') { if (H.answerEvent(h, h.taler > 400 ? 0 : 1)) H.answerEvent(h, 1); }
  else if (e?.type === 'familie') { if (h.day % 2) H.answerEvent(h, 1); }
  else if (e && (e.res !== 'getreide' || H.seasonOf(h.day) < 2) && h.taler > 4 * (e.pay || 0)) H.answerEvent(h);
}

const marks = {}, goalAt = {}, report = [];
let lastEarned = 0, stall = 0, real = 0, hungryDays = 0;
while (h.day <= DAYS) {
  crops();
  assign();
  // Morgens um 8 Uhr: dreimal mithelfen (Minispiel mit 3, 2 und 1 Stern), auf der wertvollsten Landschaft
  while (h.clock < WORK_FROM) H.tick(h, STEP);
  for (let i = 0; i < 3; i++) {
    const best = lands().filter(([x, y]) => !H.deedBlock(h, x, y)).sort((a, b) => PRICE[b[2].res] * H.basket(h, b[0], b[1]) - PRICE[a[2].res] * H.basket(h, a[0], a[1]))[0];
    if (best) { const n = H.help(h, best[0], best[1], i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1); if (typeof n !== 'number') fail(n); }
  }
  // Der Tag läuft: zwischendurch kaufen, mittags noch einmal neu verteilen
  while (h.clock < WORK_TO) {
    H.tick(h, STEP);
    while (shop()) assign();
    if (h.clock === 420) { assign(); king(); feast(); }
    check();
  }
  loadCart();
  feast();
  check();
  // Schlafen gehen um 18 Uhr (so lange dauert der Tag in echter Zeit)
  real += paceSec('normal') * h.clock / DAY_MIN;
  const r = H.endDay(h);
  if (!r.fed) hungryDays++;
  // Verlauf Tag für Tag ansehen: SPUR=1 node tools/hofsim.mjs
  if (process.env.SPUR) console.log(h.day, 'Taler', h.taler, 'Leute', h.folk.length, 'Rang', h.rank, 'Wunsch', JSON.stringify(h.wish?.give || ''), 'bis', h.wish?.by, 'Ausbau', nextUp(false)?.[3].id, JSON.stringify(nextUp(false)?.[2] || ''), 'Stufen', shops().map(([, , c]) => `${c.id.slice(0, 5)}${c.lvl}`).join(' '), 'will', wish()[0]?.id, JSON.stringify(wish()[0] ? H.price(h, wish()[0]) : ''), JSON.stringify(Object.fromEntries(Object.entries(h.res).filter(e => e[1]))), h.event?.type || '');
  if (r.wishLost) wishLost++;
  if (r.event) events[r.event.type] = (events[r.event.type] || 0) + 1;
  let done;
  while ((done = H.checkGoal(h))) goalAt[done.id] = r.day;
  check();
  if (h.earned > lastEarned) { lastEarned = h.earned; stall = 0; } else if (++stall > 3) fail('3 Tage lang nichts verdient');
  for (const [k, v] of Object.entries(h.bought)) if (!marks[k]) marks[k] = { d: r.day, n: v };
  if (r.newSeason !== null) {
    const t = Math.round(h.folk.reduce((n, f) => n + H.tempo(h, f), 0) / h.folk.length);
    const lv = h.folk.map(f => H.levelNow(h, f)), mean = Math.round(lv.reduce((a, b) => a + b, 0) / lv.length * 10) / 10;
    report.push(`  Ende ${SEASON_NAME[r.season].padEnd(8)} Jahr ${H.yearOf(r.day)} (Tag ${String(r.day).padStart(3)}, ${Math.round(real / 60)} Min): `
      + `${h.earned} Taler verdient, ${h.taler} da, ${h.folk.length} Einwohner, Tempo ${t} %, Stufe ${mean}, ${h.folk.filter(f => KINDS.some(k => H.isMaster(f, k))).length} Meister, ${lands().length} Landschaften, `
      + `${all().filter(c => c[2].type === 'building').length} Gebäude, Hungertage ${hungryDays}`);
  }
}

console.log(`Fürstenhof: ${YEARS} Jahre (${DAYS} Tage) simuliert, ${Math.round(real / 60)} Minuten Spielzeit (normal, Schlafen um 18 Uhr)`);
console.log('Erstes Mal gekauft:');
for (const [k, v] of Object.entries(marks)) console.log(`  ${k.padEnd(14)} Tag ${v.d}`);
console.log('Ziele geschafft:');
for (const g of GOALS) console.log(`  ${g.id.padEnd(8)} ${goalAt[g.id] !== undefined ? `Tag ${goalAt[g.id]}` : '-'}`);
// „Eine Familie zieht zu“ braucht freie Wohnungen, die hat der Computer fast nie: extra prüfen
for (let i = 0; i < 60 && !seen.has('familie'); i++) {
  const g = Object.assign(neu(), { seed: SEED + i, day: 9 }); g.folk.length = 2; g.res.getreide = 50;
  const e = H.endDay(g).event;
  if (e?.type === 'familie') { seen.add('familie'); const k = g.folk.length; H.answerEvent(g, 0); if (g.folk.length !== k + Math.min(e.n, H.homes(g) - k)) fail('Familie zieht nicht ein'); }
}
// Der Wandergeselle kommt nur, wenn ein Wohnplatz frei ist und ein Handwerk fehlt
for (let i = 0; i < 200 && !seen.has('gesell') && !events.gesell; i++) { const g = Object.assign(neu(), { seed: SEED + i, day: 9, rank: 1 }); g.folk.length = 2; g.grid['4,6'] = { type: 'building', id: 'saegewerk', lvl: 1, in: {}, out: {}, make: 0 }; g.rev++; g.res.getreide = 50; const e = H.endDay(g).event; if (e?.type === 'gesell') { seen.add('gesell'); same(e.kind, 'schreiner', 'Beruf des Gesellen'); } }
if (TEIL !== 'spiel') for (const e of Object.keys(EVENTS)) if (!seen.has(e) && !events[e]) fail(`Ereignis kommt nie vor: ${e}`);
console.log('Ränge: ' + RANKS.slice(1).map((r, i) => `${r.name} ${rankAt[i + 1] ? `Tag ${rankAt[i + 1]}` : '-'}`).join(', ') + `. Wünsche erfüllt ${wishDone}, verpasst ${wishLost}`);
console.log('Gerodet: ' + (Object.entries(clearedAt).map(([id, [d, f]]) => `${id} Tag ${d} (${f})`).join(', ') || '-') + `, ${H.openFields(h)} Felder offen, bebaut ${Object.values(h.grid).filter(c => c.type !== 'find').length}`);
console.log('Feste: ' + fests.join(', '));
console.log('Ereignisse: ' + Object.entries(events).map(([k, n]) => `${k} ${n}`).join(', '));
const forks = Object.entries(techAt).filter(([, [, w]]) => w);
console.log(`Geforscht mit Wissen (${forks.length}): ` + forks.map(([id, [d]]) => `${id}${H.FORKS[id] ? ` (${H.FORKS[id][h.wahl[id]].name})` : ''} Tag ${d}`).join(', ') + `. Chronik ${h.chronik.n}, übrig ${h.wissen} Wissen, Gunst ${h.gunst}`);
console.log('Güte: ' + GOODS.filter(g => H.gueteOf(h, g)).map(g => `${g} ${H.gueteOf(h, g)}`).join(', '));
console.log('Anbauten: ' + shops().filter(([, , c]) => c.add).map(([, , c]) => `${c.id} ${c.add}`).join(', '));
console.log('Hergestellt: ' + ALL.map(g => `${g} ${h.made[g]}`).join(', '));
console.log(`Mit dem Floß gefahren: ${h.geflossen}, getragen: ${h.carried}`);
console.log(report.join('\n'));
// Grobe Tempo-Prüfung: die ersten acht Ziele im ersten Frühling und Sommer, bis „Stufe 3“ alles im ersten Jahr, der Rest bis zum Ende des dritten
const first = GOALS.findIndex(g => g.id === 'level');
// Die letzten drei (Fenster, feine Ware, Standuhr) dürfen ins vierte Jahr rutschen
const last = GOALS.findIndex(g => g.id === 'glass');
const late = GOALS.slice(0, last).find((g, i) => !(goalAt[g.id] <= (i < 8 ? 2 : i <= first ? 4 : 12) * SEASON_DAYS));
if (late) fail(`Ziel „${late.text}“ zu spät oder gar nicht geschafft`);
// Bis zum Ende des dritten Jahres mindestens Herzog
if (YEARS >= 3 && !(rankAt[3] <= 12 * SEASON_DAYS)) fail('zu langsam im Rang aufgestiegen');
if (hungryDays > DAYS / 10) fail(`zu viele Hungertage (${hungryDays})`);
// Aufgeräumtes Tal: auf jedem bearbeiteten Feld genau einer, höchstens ein paar unterwegs, am angetippten Ort alle, jedes Problem nur einmal
{
  if (!H.quiet(h)) fail('Ein großes Tal wird nicht aufgeräumt gezeigt');
  const ids = H.shownFolk(h), on = h.folk.filter(f => ids.has(f.id)), field = f => f.job !== 'carry' && h.grid[f.at].type === 'land';
  for (const [k, c] of Object.entries(h.grid)) {
    const n = on.filter(f => field(f) && f.at === k).length, want = c.type === 'land' && !H.resting(h, ...H.unkey(k)) && H.workersAt(h, k).length ? 1 : 0;
    if (n !== want) fail(`Aufgeräumtes Tal: ${n} statt ${want} Leute auf ${k}`);
    if (h.folk.some(f => f.job && (f.at === k || f.to === k) && !H.shownFolk(h, k).has(f.id))) fail(`Aufgeräumtes Tal: Am angetippten Ort ${k} fehlt jemand`);
  }
  if (on.filter(f => !field(f)).length > QUIET_WALK) fail('Aufgeräumtes Tal: zu viele unterwegs');
  const ps = H.mainProblems(h).map(p => p.why + p.g);
  if (new Set(ps).size !== ps.length) fail('Aufgeräumtes Tal: ein Problem steht doppelt da');
  h.showAll = true; if (H.quiet(h)) fail('„Alles zeigen“ wirkt nicht'); h.showAll = false;
}
// Fast jede Ware kommt auch in einer normalen Partie vor (jedes Rezept einzeln prüft werkRules)
const never = GOODS.filter(g => !h.made[g]);
// (62 Waren: Der Computer spezialisiert sich, ein paar lässt er immer liegen)
if (never.length > 12) fail(`nie hergestellt: ${never.join(', ')}`);
console.log('BESTANDEN');
