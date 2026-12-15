// Simulation für den Fürstenhof (src/logic/hof.js): Ein einfacher Computer-Spieler spielt viele Tage.
// Prüft, dass nichts kaputtgeht (keine negativen Werte, nichts außerhalb des Rasters, nie stecken bleiben)
// und misst das Tempo: an welchem Tag welches Ziel geschafft ist, wie es nach jeder Jahreszeit aussieht.
// Aufruf: npm run hofsim   (oder: node tools/hofsim.mjs 4 für 4 Jahre)
// Beendet sich mit Fehlercode 1, wenn etwas nicht stimmt.
import * as H from '../src/logic/hof.js';
import { SHOP, RES, PRICE, GOALS, MAX_WORKERS, DAY_MIN, WORK_FROM, WORK_TO, SEASON_DAYS, SEASON_NAME, LEVEL_MAX, paceSec } from '../src/data/hof.js';

const YEARS = +(process.argv[2] || 3);
const DAYS = YEARS * 4 * SEASON_DAYS;
const h = H.createHof();
const fail = msg => { console.log(`FEHLER an Tag ${h.day}: ${msg}`); console.log('NICHT BESTANDEN'); process.exit(1); };
const talerValue = cost => Object.entries(cost).reduce((n, [k, v]) => n + (k === 'taler' ? v : v * (PRICE[k] || 1)), 0);
const lands = () => H.cells(h).filter(([, , c]) => c.type === 'land');
const STEP = 10;  // Minuten Spielzeit pro Schritt

function check() {
  for (const k of RES) if (!(h.res[k] >= 0) || h.res[k] > H.cap(h) || !(h.cart[k] >= 0)) fail(`${k} = ${h.res[k]} (Karren ${h.cart[k]})`);
  if (!(h.taler >= 0)) fail(`Taler = ${h.taler}`);
  if (H.freePeople(h) < 0) fail('mehr Arbeiter als Einwohner');
  if (h.people > H.homes(h)) fail('mehr Einwohner als Wohnplätze');
  if (!(h.deeds >= 0)) fail('Taten negativ');
  if (!(h.clock >= 0 && h.clock <= DAY_MIN)) fail(`Uhr ${h.clock}`);
  for (const [x, y, c] of H.cells(h)) {
    if (x < 0 || y < 0 || x >= H.GRID || y >= H.GRID) fail(`Feld außerhalb: ${x},${y}`);
    if (c.type === 'land' && !(c.w >= 0 && c.w <= MAX_WORKERS && c.p >= 0 && c.p < 1)) fail(`Arbeiter ${c.w}, Korb ${c.p}`);
    if (c.type === 'building' && !(c.lvl >= 1 && c.lvl <= LEVEL_MAX)) fail(`Stufe ${c.lvl}`);
  }
}

// Wie viel Getreide soll im Lager liegen? Vor dem Winter: genug für 7 Wintertage
function foodReserve() {
  const s = H.seasonOf(h.day);
  const winter = h.people * 2 * SEASON_DAYS + h.people;
  if (s === 3) return h.people * 2 * (SEASON_DAYS - H.dayInSeason(h.day) + 1);
  if (s === 2 || (s === 1 && H.dayInSeason(h.day) > 3)) return Math.min(H.cap(h), winter);
  return h.people * 2;
}

// Bester Platz: Gebäude neben möglichst viele passende Landschaften, Landschaften neben passende Gebäude
function bestSpot(item) {
  const spots = H.targets(h, item);
  if (!spots.length) return null;
  // Straßen und Siedlungen dorthin, wo viel Platz ist
  const room = ([x, y]) => {
    let n = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      const X = x + a, Y = y + b;
      if (X >= 0 && Y >= 0 && X < H.GRID && Y < H.GRID && !h.grid[H.key(X, Y)]) n++;
    }
    return n;
  };
  if (item.kind === 'road' || item.kind === 'settlement') return spots.sort((a, b) => room(b) - room(a))[0];
  const score = ([x, y]) => {
    let s = 0;
    // Den Platz neben der letzten Straße (für die nächste Siedlung) nicht zubauen
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = h.grid[H.key(x + a, y + b)];
      if (n && n.type === 'road') s -= 2;
    }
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
  const ls = lands();
  const roomForWorkers = ls.some(([, , c]) => c.w < MAX_WORKERS);
  const can = id => { const it = SHOP.find(i => i.id === id); return H.unlocked(h, it) && H.targets(h, it).length ? it : null; };
  const list = [];
  // Lager zu klein (Vorrat für den Winter oder ein Rohstoff ist voll)
  const spots = H.targets(h, SHOP[0]).length;
  if (foodReserve() > H.cap(h) * 0.8 && spots >= 3 && can('lager')) list.push(can('lager'));
  let noLand = false;
  if (H.freePeople(h) > 0 && !roomForWorkers) {
    const food = H.perDay(h).getreide < H.eatNeed(h) * 1.5;
    const order = food ? ['getreide'] : ['erz', 'wolle', 'lehm', 'holz', 'getreide'];
    noLand = true;
    for (const r of order) { const it = can(`land_${r}`); if (it) { list.push(it); noLand = false; break; } }
  }
  if (H.homes(h) - h.people <= 1 || noLand) {
    if (can('settlement')) list.push(can('settlement'));
    else if (can('road')) list.push(can('road'));
  }
  // Verdoppler: einer für je 3 passende Landschaften (nur, wenn noch Platz für Landschaften bleibt)
  for (const it of spots >= 3 ? SHOP.filter(i => i.boost) : []) {
    const n = ls.filter(([, , c]) => c.res === it.boost).length;
    if (n >= 1 && (h.bought[it.id] || 0) < Math.ceil(n / 3) && can(it.id)) list.push(it);
  }
  // Fehlt für den ersten Wunsch ein Rohstoff ganz, erst eine Landschaft dafür kaufen
  if (list[0]) {
    const miss = Object.keys(list[0].cost).find(k => k !== 'taler' && !ls.some(([, , c]) => c.res === k));
    if (miss && can(`land_${miss}`)) list.unshift(can(`land_${miss}`));
  }
  return list;
}

// Arbeiter verteilen: genug auf den Acker, der Rest nach Wert
function assign() {
  for (const [x, y, c] of lands()) while (c.w) H.setWorker(h, x, y, -1);
  const want = wish()[0];
  const cost = want ? H.price(h, want) : {};
  const value = ([x, y, c]) => {
    if (H.resting(h, x, y)) return -1;
    let v = PRICE[c.res] * H.basket(h, x, y);
    if (cost[c.res] > h.res[c.res]) v += 10;
    return v;
  };
  const winter = H.seasonOf(h.day) === 3;
  let food = 0;
  const foodNeed = winter ? 0 : H.eatNeed(h) + Math.max(0, foodReserve() - h.res.getreide) / Math.max(1, (SEASON_DAYS - H.dayInSeason(h.day) + 1));
  const acker = lands().filter(([x, y, c]) => c.res === 'getreide' && !H.resting(h, x, y)).sort((a, b) => H.basket(h, b[0], b[1]) - H.basket(h, a[0], a[1]));
  for (const [x, y, c] of acker) {
    while (food < foodNeed && c.w < MAX_WORKERS && H.freePeople(h) > 0) {
      H.setWorker(h, x, y, 1);
      food += (WORK_TO - WORK_FROM) / 120 * H.basket(h, x, y) * (h.hungry ? 0.5 : 1);
    }
  }
  while (H.freePeople(h) > 0) {
    const free = lands().filter(([x, y, c]) => c.w < MAX_WORKERS && value([x, y, c]) >= 0).sort((a, b) => value(b) - value(a));
    if (!free.length) break;
    H.setWorker(h, free[0][0], free[0][1], 1);
  }
}

function shop() {
  const want = wish()[0];
  const cost = want ? H.price(h, want) : {};
  const food = c => !c.getreide || h.res.getreide - c.getreide >= foodReserve();
  // Ist das aktuelle Ziel „Stufe 3“, baut der Computer zuerst ein Gebäude aus (wie ein Spieler, der dem Ziel folgt)
  if (H.currentGoal(h)?.id === 'level') {
    const best = H.cells(h).filter(([, , c]) => c.type === 'building').sort((a, b) => b[2].lvl - a[2].lvl)
      .map(([x, y]) => [x, y, H.upgradeCost(h, x, y)]).find(u => u[2]);
    if (best && H.canPay(h, best[2]) && food(best[2])) { H.upgrade(h, best[0], best[1]); return true; }
    if (best) return false;
  }
  if (want && H.canPay(h, cost) && food(cost)) {
    const spot = bestSpot(want);
    if (spot) { const err = H.buy(h, want.id, ...spot); if (err) fail(`Kauf ${want.id}: ${err}`); return true; }
  }
  // Ausbauen: das günstigste Gebäude, wenn genug übrig ist (nicht auf Kosten des Wunsches)
  {
    // Zu wenig Lagerplatz für den Wintervorrat: zuerst ein Lager ausbauen
    const store = foodReserve() > H.cap(h) * 0.8;
    const ups = H.cells(h).filter(([, , c]) => c.type === 'building').map(([x, y, c]) => [x, y, H.upgradeCost(h, x, y), store && c.id === 'lager']).filter(u => u[2]);
    ups.sort((a, b) => b[3] - a[3] || talerValue(a[2]) - talerValue(b[2]));
    const after = ups[0] && Object.fromEntries(Object.entries(ups[0][2]).map(([k, v]) => [k, v + (cost[k] || 0)]));
    if (ups[0] && H.canPay(h, after) && food(ups[0][2])) { H.upgrade(h, ups[0][0], ups[0][1]); return true; }
  }
  return false;
}

// Was nicht gebraucht wird, kommt abends auf den Marktkarren
function loadCart() {
  const want = wish()[0];
  const cost = want ? H.price(h, want) : {};
  const ups = H.cells(h).filter(([, , c]) => c.type === 'building').map(([x, y]) => H.upgradeCost(h, x, y)).filter(Boolean);
  const up = ups.sort((a, b) => talerValue(a) - talerValue(b))[0] || {};
  if (H.currentGoal(h)?.id === 'level') Object.assign(cost, ups.sort((a, b) => talerValue(b) - talerValue(a))[0] || {});
  for (const k of RES) {
    const keep = Math.max(cost[k] || 0, up[k] || 0, 20) + (k === 'getreide' ? foodReserve() : 0);
    if (h.res[k] > keep) H.load(h, k, h.res[k] - keep);
  }
}

const marks = {}, goalAt = {}, report = [];
let lastEarned = 0, stall = 0, real = 0, hungryDays = 0;
while (h.day <= DAYS) {
  assign();
  // Morgens um 8 Uhr: dreimal mithelfen (Minispiel mit 3, 2 und 1 Stern), auf der wertvollsten Landschaft
  while (h.clock < WORK_FROM) H.tick(h, STEP);
  for (let i = 0; i < 3; i++) {
    const best = lands().filter(([x, y]) => !H.deedBlock(h, x, y)).sort((a, b) => PRICE[b[2].res] * H.basket(h, b[0], b[1]) - PRICE[a[2].res] * H.basket(h, a[0], a[1]))[0];
    if (best) { const n = H.help(h, best[0], best[1], i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1); if (typeof n !== 'number') fail(n); }
  }
  // Der Tag läuft: zwischendurch kaufen
  while (h.clock < WORK_TO) {
    H.tick(h, STEP);
    while (shop()) assign();
    check();
  }
  loadCart();
  check();
  // Schlafen gehen um 18 Uhr (so lange dauert der Tag in echter Zeit)
  real += paceSec('normal') * h.clock / DAY_MIN;
  const r = H.endDay(h);
  if (!r.fed) hungryDays++;
  let done;
  while ((done = H.checkGoal(h))) goalAt[done.id] = r.day;
  check();
  if (h.earned > lastEarned) { lastEarned = h.earned; stall = 0; } else if (++stall > 3) fail('3 Tage lang nichts verdient');
  for (const [k, v] of Object.entries(h.bought)) if (!marks[k]) marks[k] = { d: r.day, n: v };
  if (r.newSeason !== null) {
    report.push(`  Ende ${SEASON_NAME[r.season].padEnd(8)} Jahr ${H.yearOf(r.day)} (Tag ${String(r.day).padStart(3)}, ${Math.round(real / 60)} Min): `
      + `${h.earned} Taler verdient, ${h.taler} da, ${h.people} Einwohner, ${lands().length} Landschaften, `
      + `${H.cells(h).filter(c => c[2].type === 'building').length} Gebäude, Hungertage ${hungryDays}`);
  }
}

console.log(`Fürstenhof: ${YEARS} Jahre (${DAYS} Tage) simuliert, ${Math.round(real / 60)} Minuten Spielzeit (normal, Schlafen um 18 Uhr)`);
console.log('Erstes Mal gekauft:');
for (const [k, v] of Object.entries(marks)) console.log(`  ${k.padEnd(14)} Tag ${v.d}`);
console.log('Ziele geschafft:');
for (const g of GOALS) console.log(`  ${g.id.padEnd(8)} ${goalAt[g.id] !== undefined ? `Tag ${goalAt[g.id]}` : '-'}`);
console.log(report.join('\n'));
// Grobe Tempo-Prüfung: alle Ziele im ersten Jahr, die ersten acht im ersten Frühling und Sommer
const late = GOALS.find((g, i) => !(goalAt[g.id] <= (i < 8 ? 2 : 4) * SEASON_DAYS));
if (late) fail(`Ziel „${late.text}“ zu spät oder gar nicht geschafft`);
if (hungryDays > DAYS / 10) fail(`zu viele Hungertage (${hungryDays})`);
console.log('BESTANDEN');
