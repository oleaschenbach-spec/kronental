// Simulation für den Fürstenhof (src/logic/hof.js): Ein einfacher Computer-Spieler spielt mehrere Stunden.
// Prüft, dass nichts kaputtgeht (keine negativen Werte, nichts außerhalb des Rasters, nie stecken bleiben)
// und misst das Tempo: wann welches Ziel geschafft ist, wie viele Taler nach 1, 2, 3 Stunden.
// Aufruf: npm run hofsim   (oder: node tools/hofsim.mjs 6 für 6 Stunden)
// Beendet sich mit Fehlercode 1, wenn etwas nicht stimmt.
import * as H from '../src/logic/hof.js';
import { SHOP, RES, PRICE, GOALS, MAX_WORKERS } from '../src/data/hof.js';

const HOURS = +(process.argv[2] || 3);
const h = H.createHof(0);
const fail = msg => { console.log(`FEHLER nach ${fmt(h.time)}: ${msg}`); console.log('NICHT BESTANDEN'); process.exit(1); };
const fmt = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')} h`;
const talerValue = cost => Object.entries(cost).reduce((n, [k, v]) => n + (k === 'taler' ? v : v * (PRICE[k] || 1)), 0);

function check() {
  for (const k of RES) if (!(h.res[k] >= -1e-9) || h.res[k] > H.cap(h) + 1e-6) fail(`${k} = ${h.res[k]}`);
  if (!(h.taler >= 0)) fail(`Taler = ${h.taler}`);
  if (H.freePeople(h) < 0) fail('mehr Arbeiter als Einwohner');
  for (const [x, y, c] of H.cells(h)) {
    if (x < 0 || y < 0 || x >= H.GRID || y >= H.GRID) fail(`Feld außerhalb: ${x},${y}`);
    if (c.type === 'land' && !(c.w >= 0 && c.w <= MAX_WORKERS)) fail(`Arbeiter ${c.w}`);
    if (c.type === 'building' && !(c.lvl >= 1 && c.lvl <= 10)) fail(`Stufe ${c.lvl}`);
  }
}

// Bester Platz: Gebäude neben möglichst viele passende Landschaften, Landschaften neben passende Verdoppler
function bestSpot(item) {
  const spots = H.targets(h, item);
  if (!spots.length) return null;
  const score = ([x, y]) => {
    let s = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = h.grid[H.key(x + a, y + b)];
      if (!n) { s += 0.1; continue; }
      if (item.boost && n.type === 'land' && n.res === item.boost) s += 3;
      if (item.kind === 'land' && n.type === 'building' && SHOP.find(i => i.id === n.id)?.boost === item.res) s += 3;
      if (item.kind === 'land' && n.type === 'land' && n.res === item.res) s += 1;
    }
    return s;
  };
  return spots.sort((a, b) => score(b) - score(a))[0];
}

// Was will der Computer als Nächstes? (einfache Reihenfolge)
function wish() {
  const lands = H.cells(h).filter(([, , c]) => c.type === 'land');
  const roomForWorkers = lands.some(([, , c]) => c.w < MAX_WORKERS);
  const can = id => { const it = SHOP.find(i => i.id === id); return H.unlocked(h, it) && H.targets(h, it).length ? it : null; };
  const list = [];
  // Ein Rohstoff ist ständig voll: Lager
  if (RES.some(k => h.res[k] >= H.cap(h) - 1) && can('lager')) list.push(can('lager'));
  if (H.freePeople(h) > 0 && !roomForWorkers) {
    // Neue Landschaft: der Rohstoff, der am wenigsten da ist (Getreide, wenn Hunger droht)
    const order = !h.fed || H.rates(h).getreide < H.eatRate(h) * 1.5 ? ['getreide'] : ['erz', 'wolle', 'lehm', 'holz', 'getreide'];
    for (const r of order) { const it = can(`land_${r}`); if (it) { list.push(it); break; } }
  }
  if (H.freePeople(h) === 0) {
    if (can('settlement')) list.push(can('settlement'));
    else if (can('road')) list.push(can('road'));
  }
  // Verdoppler: einer für je 3 passende Landschaften
  for (const it of SHOP.filter(i => i.boost)) {
    const n = lands.filter(([, , c]) => c.res === it.boost).length;
    if (n >= 1 && (h.bought[it.id] || 0) < Math.ceil(n / 3) && can(it.id)) list.push(it);
  }
  // Fehlt für den ersten Wunsch ein Rohstoff ganz, erst eine Landschaft dafür kaufen
  if (list[0]) {
    const miss = Object.keys(list[0].cost).find(k => k !== 'taler' && !lands.some(([, , c]) => c.res === k));
    if (miss && can(`land_${miss}`)) list.unshift(can(`land_${miss}`));
  }
  return list;
}

const marks = {}, report = [];
let lastEarned = 0, stall = 0, nextReport = 3600;
const goalAt = {};
while (h.time < HOURS * 3600) {
  // In den ersten 10 Minuten tippt der Spieler einmal pro Sekunde auf die beste Landschaft
  if (h.time < 600) {
    const best = H.cells(h).filter(([, , c]) => c.type === 'land').sort((a, b) => PRICE[b[2].res] * H.landMult(h, b[0], b[1]) - PRICE[a[2].res] * H.landMult(h, a[0], a[1]))[0];
    H.tapLand(h, best[0], best[1]);
  }
  H.tick(h, 1);
  // Freie Einwohner auf Landschaften setzen (Getreide zuerst, wenn Hunger droht)
  while (H.freePeople(h) > 0) {
    const free = H.cells(h).filter(([, , c]) => c.type === 'land' && c.w < MAX_WORKERS);
    if (!free.length) break;
    const food = H.rates(h).getreide <= H.eatRate(h) * 1.3;
    free.sort((a, b) => (food ? (b[2].res === 'getreide') - (a[2].res === 'getreide') : 0)
      || PRICE[b[2].res] * H.landMult(h, b[0], b[1]) - PRICE[a[2].res] * H.landMult(h, a[0], a[1]));
    H.setWorker(h, free[0][0], free[0][1], 1);
  }
  // Fehlt für den Wunsch ein Rohstoff, einen Arbeiter dorthin umsetzen
  {
    const w0 = wish()[0];
    const r = H.rates(h);
    const miss = w0 && Object.keys(H.price(h, w0)).find(k => k !== 'taler' && r[k] === 0 && h.res[k] < H.price(h, w0)[k]);
    const to = miss && H.cells(h).find(([, , c]) => c.type === 'land' && c.res === miss && c.w < MAX_WORKERS);
    const from = to && H.cells(h).filter(([, , c]) => c.type === 'land' && c.w > 0 && c.res !== miss && c.res !== 'getreide').sort((a, b) => b[2].w - a[2].w)[0];
    if (from) { H.setWorker(h, from[0], from[1], -1); H.setWorker(h, to[0], to[1], 1); }
  }
  // Wunsch kaufen, sonst sparen; was nicht gebraucht wird, verkaufen
  const want = wish()[0];
  const cost = want ? H.price(h, want) : {};
  if (want && H.canPay(h, cost)) {
    const spot = bestSpot(want);
    if (spot) { const err = H.buy(h, want.id, ...spot); if (err) fail(`Kauf ${want.id}: ${err}`); }
  }
  for (const k of RES) {
    const keep = (cost[k] || 0) + (k === 'getreide' ? 20 : 0);
    if (h.res[k] > keep + 1) H.sell(h, k, h.res[k] - keep);
  }
  // Ausbauen: das günstigste Gebäude, wenn genug übrig ist (nicht auf Kosten des Wunsches)
  if (!want || talerValue(cost) < h.taler * 0.3) {
    const ups = H.cells(h).filter(([, , c]) => c.type === 'building').map(([x, y]) => [x, y, H.upgradeCost(h, x, y)]).filter(u => u[2]);
    ups.sort((a, b) => talerValue(a[2]) - talerValue(b[2]));
    if (ups[0] && H.canPay(h, ups[0][2])) H.upgrade(h, ups[0][0], ups[0][1]);
  }
  const done = H.checkGoal(h);
  if (done) goalAt[done.id] = h.time;
  check();
  // Stecken geblieben? (10 Minuten lang kein einziger Taler verdient)
  if (h.earned > lastEarned) { lastEarned = h.earned; stall = 0; } else if (++stall > 600) fail('10 Minuten lang nichts verdient');
  for (const [k, v] of Object.entries(h.bought)) if (!marks[k]) marks[k] = { t: h.time, n: v };
  if (h.time >= nextReport) {
    report.push(`  nach ${fmt(h.time)}: ${Math.floor(h.earned)} Taler verdient, ${H.population(h)} Einwohner, ${H.cells(h).filter(c => c[2].type === 'land').length} Landschaften, ${H.cells(h).filter(c => c[2].type === 'building').length} Gebäude`);
    nextReport += 3600;
  }
}

// Offline nachholen: 8 Stunden später darf nichts kaputtgehen
const sum = H.catchUp(h, h.t + 10 * 3600 * 1000);
check();
if (!sum || sum.counted !== 8 * 3600) fail('Offline-Zeit falsch berechnet');

console.log(`Fürstenhof: ${HOURS} Stunden simuliert`);
console.log('Erstes Mal gekauft:');
for (const [k, v] of Object.entries(marks)) console.log(`  ${k.padEnd(14)} ${fmt(v.t)}`);
console.log('Ziele geschafft:');
for (const g of GOALS) console.log(`  ${g.id.padEnd(8)} ${goalAt[g.id] !== undefined ? fmt(goalAt[g.id]) : '-'}`);
console.log(report.join('\n'));
// Grobe Tempo-Prüfung: die ersten Ziele kommen in der ersten Stunde, das letzte in den ersten 3 Stunden
const late = GOALS.filter(g => g.id !== 'level' && g.id !== 'rich').find(g => !(goalAt[g.id] <= 3600));
if (late) fail(`Ziel „${late.text}“ nicht in der ersten Stunde geschafft`);
if (HOURS >= 3 && !(goalAt.rich <= 3 * 3600)) fail('5.000 Taler nicht in 3 Stunden');
console.log('BESTANDEN');
