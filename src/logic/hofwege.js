// Fürstenhof: Wo laufen die Leute entlang? (nur fürs Bild, die Laufzeit steht in hof.js)
// Zwischen den Häusern ist Platz. Deshalb gibt es ein feineres Netz mit halben Feldern: Feldmitten (3, 5),
// Lücken zwischen zwei Feldern (3.5, 5) und Kreuzungen zwischen vier Feldern (3.5, 5.5).
// Straßen sind am billigsten, dann kommen Trampelpfade, dann die Wiese. Gibt es eine Straße, läuft also jeder auf der Straße.
// Durch Häuser und Felder geht niemand hindurch, durchs Wasser nur, wenn es gar keine Brücke gibt.
// Die Haustür ist unten: Kein Weg endet an der Rückwand, man läuft außen herum. Nur eine Straße darf von oben an einen Ort führen.
const S = 64;                                        // Breite des Netzes (halbe Felder, mit Rand)
const id = (x, y) => (y * 2 + 2) * S + x * 2 + 2;    // Punkt -> Nummer
const px = n => (n % S - 2) / 2, py = n => (Math.floor(n / S) - 2) / 2;
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROAD = 4, PATH = 6, GRASS = 10, WADE = 60;     // Kosten für ein halbes Feld (schräg 1,4-mal so viel)
export const GATE = 'tor';                           // Eingang ins Tal: die Brücke links, dort kommen neue Einwohner an

export const isRoad = c => !!c && (c.type === 'road' || (c.type === 'water' && !!c.bridge));
const isTown = c => !!c && (c.type === 'settlement' || c.type === 'city');
const isWet = c => !!c && c.type === 'water' && !c.neu;
const solid = c => !!c && c.type !== 'road' && c.type !== 'water';
const DOOR = 0.18, BACK = -0.26;                     // Türschwelle unterhalb der Feldmitte, Rückseite (dort verschwindet man hinter dem Haus)

// net = { grid, size, gate: Zeile der Brücke, trail: Set der Trampelpfad-Stücke, ice: der Fluss ist zugefroren (dann geht man einfach darüber),
// open(x, y): gehört das Feld zum Tal? (sonst steht dort noch Wald) }
const edge = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
function cost(net, x, y, dx, dy, from, to) {
  // Zu welchem Feld gehört dieses halbe Stück? (Zwischen zwei Feldern zu keinem)
  const mx = x + dx / 4, my = y + dy / 4, cx = Math.round(mx), cy = Math.round(my), slant = dx && dy, k = `${cx},${cy}`;
  if (!slant && (dx ? y : x) % 1 !== 0) {
    // In der Lücke entlang. Fließt hier ein Fluss von einem Feld ins andere, geht es nur durchs Wasser.
    const ex = dx ? (x % 1 === 0 ? x : x + dx / 2) : x, ey = dy ? (y % 1 === 0 ? y : y + dy / 2) : y;
    const a = dx ? `${ex},${ey - 0.5}` : `${ex - 0.5},${ey}`, b = dx ? `${ex},${ey + 0.5}` : `${ex + 0.5},${ey}`, A = net.grid[a], B = net.grid[b];
    if (!(dx ? net.open(ex, ey - 0.5) || net.open(ex, ey + 0.5) : net.open(ex - 0.5, ey) || net.open(ex + 0.5, ey))) return 0;
    if (net.ice) { /* übers Eis */ } else if ((isWet(A) && A.up === b) || (isWet(B) && (B.up === a || (B.up === 'fluss' && ex < 0)))) return WADE;
    return net.trail.has(edge(id(x, y), id(x + dx / 2, y + dy / 2))) ? PATH : GRASS;
  }
  const c = net.grid[k];
  if (!net.open(cx, cy)) return 0;
  if (solid(c) && k !== from && k !== to) return 0;
  // Durch die Rückwand geht es nur auf einer Straße (siehe unten)
  const back = solid(c) && (y % 1 === 0 ? dy < 0 : dy > 0);
  if (back && (slant || !isTown(c))) return 0;
  // Schräg über die Ecke eines Felds nur von der Mitte aus (sonst liefe man durch die Hauswand)
  if (slant && (x % 1 === 0) !== (y % 1 === 0)) return 0;
  // Auf der Brücke nur längs, sonst steht man im Wasser
  if (!net.ice && isWet(c) && (!c.bridge || (c.bridge === 'v' ? dx : dy))) return slant ? WADE * 1.4 : WADE;
  let v = GRASS;
  if (!slant && c) {
    // Eine Straße führt nur zu Nachbarn, die auch Straße oder Ort sind
    const sx = dx ? Math.sign(mx - cx) : 0, sy = dy ? Math.sign(my - cy) : 0, n = net.grid[`${cx + sx},${cy + sy}`];
    if ((isRoad(c) || isTown(c)) && (isRoad(n) || isTown(n)) && (isRoad(c) || isRoad(n))) v = ROAD;
  }
  if (back && v !== ROAD) return 0;
  if (v !== ROAD && net.trail.has(edge(id(x, y), id(x + dx / 2, y + dy / 2)))) v = Math.min(v, PATH);
  return slant ? v * 1.4 : v;
}
// Alle günstigsten Wege von einem Punkt aus. from = Feld, in dem der Weg beginnt
function spread(net, start, from, to) {
  const N = net.size, dist = new Map([[start, 0]]), prev = new Map(), buckets = [[start]], done = new Set();
  const goal = to ? id(...to.split(',').map(Number)) : -1;
  for (let b = 0; b < buckets.length; b++) for (let i = 0; buckets[b] && i < buckets[b].length; i++) {
    const a = buckets[b][i];
    if (done.has(a)) continue;
    done.add(a);
    if (a === goal) return prev;
    const x = px(a), y = py(a);
    for (const [dx, dy] of STEP) {
      const nx = x + dx / 2, ny = y + dy / 2;
      if (nx < -0.5 || ny < -0.5 || nx > N - 0.5 || ny > N - 0.5) continue;
      const w = cost(net, x, y, dx, dy, from, to);
      if (!w) continue;
      const n = id(nx, ny), d = Math.round((dist.get(a) + w) * 10) / 10;
      if (dist.has(n) && dist.get(n) <= d) continue;
      dist.set(n, d); prev.set(n, a);
      (buckets[Math.ceil(d)] ||= []).push(n);
    }
  }
  return prev;
}
const nodes = (prev, a, b) => { const out = [b]; while (out[0] !== a && prev.has(out[0])) out.unshift(prev.get(out[0])); return out[0] === a ? out : null; };

const memo = new WeakMap();
// Das Wegenetz zum Spielstand (gemerkt bis zum nächsten Umbau). storeNear(k) = nächste Abgabestelle
function netOf(h, { size, gate, storeNear, ice, open }) {
  let m = memo.get(h);
  if (m && m.rev === h.rev && m.src === h.grid && m.ice === ice) return m;
  m = { ice, open, rev: h.rev, src: h.grid, grid: h.grid, size, gate, trail: new Set(), paths: new Map() };
  memo.set(h, m);
  // Trampelpfade: von jedem Ort zur nächsten Abgabestelle, die nahen zuerst. Die weiteren laufen dann mit auf den Pfaden.
  const places = Object.keys(h.grid).filter(k => solid(h.grid[k]) && !isTown(h.grid[k]) && h.grid[k].type !== 'find' && h.grid[k].type !== 'deko').map(k => {
    let to = storeNear(k);
    if (to === k) to = null;
    const [x, y] = k.split(',').map(Number), [a, b] = to ? to.split(',').map(Number) : [x, y];
    return { k, to, d: Math.hypot(x - a, y - b) };
  }).filter(p => p.to).sort((a, b) => a.d - b.d || (a.k < b.k ? -1 : 1));
  for (const { k, to } of places) {
    const a = id(...k.split(',').map(Number)), b = id(...to.split(',').map(Number)), l = nodes(spread(m, a, k, to), a, b);
    if (l) for (let i = 0; i + 1 < l.length; i++) m.trail.add(edge(l[i], l[i + 1]));
  }
  return m;
}
// Der Weg von Feld a nach Feld b als Liste von Punkten [x, y, w]. w = Laufzeit bis hierher (Straßen zählen halb),
// damit alle auf der Straße sichtbar schneller sind. Hin und zurück ist es derselbe Weg.
export function route(h, a, b, opt) {
  const m = netOf(h, opt), key = `${a}|${b}`;
  let p = m.paths.get(key);
  if (p) return p;
  const swap = a !== GATE && (b === GATE || a > b), [s, t] = swap ? [b, a] : [a, b];
  const start = s === GATE ? id(-0.5, opt.gate) : id(...s.split(',').map(Number)), end = id(...t.split(',').map(Number));
  const l = nodes(spread(m, start, s, t), start, end) || [start, end];
  let w = 0;
  p = l.map((n, i) => {
    if (i) {
      const x = px(l[i - 1]), y = py(l[i - 1]), dx = (px(n) - x) * 2, dy = (py(n) - y) * 2, len = Math.hypot(dx, dy) / 2;
      w += len * (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && cost(m, x, y, dx, dy, s, t) === ROAD ? 0.5 : 1);
    }
    return [px(n), py(n), w];
  });
  // Anfang und Ende liegen an der Haustür (oder hinter dem Haus)
  for (const [i, n] of [[0, 1], [p.length - 1, p.length - 2]]) if (p[n] && solid(h.grid[`${p[i][0]},${p[i][1]}`])) p[i] = [p[i][0], p[i][1] + (p[n][1] < p[i][1] ? BACK : DOOR), p[i][2]];
  if (swap) p = p.map(([x, y, v]) => [x, y, w - v]).reverse();
  m.paths.set(key, p);
  return p;
}
// Trampelpfade fürs Bild: [[x1, y1, x2, y2]] (ohne die Stücke, die schon Straße sind)
export function trails(h, opt) {
  const m = netOf(h, opt);
  if (m.list) return m.list;
  const empty = new Set();
  m.list = [...m.trail].map(e => e.split('-').map(Number)).filter(([a, b]) => cost({ ...m, trail: empty }, px(a), py(a), (px(b) - px(a)) * 2, (py(b) - py(a)) * 2, `${Math.round(px(a))},${Math.round(py(a))}`, `${Math.round(px(b))},${Math.round(py(b))}`) !== ROAD)
    .map(([a, b]) => [a, b].flatMap(n => [px(n), py(n) + (solid(h.grid[`${px(n)},${py(n)}`]) ? DOOR : 0)]));
  return m.list;
}
// Wo ist jemand nach dem Anteil q (0 bis 1) des Weges? Gibt [x, y, Richtung x, Richtung y] zurück
export function along(p, q) {
  const all = p[p.length - 1][2] || 1, w = Math.max(0, Math.min(1, q)) * all;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay, a] = p[i], [bx, by, b] = p[i + 1];
    if (w <= b || i + 2 === p.length) { const k = b > a ? Math.min(1, (w - a) / (b - a)) : 1; return [ax + (bx - ax) * k, ay + (by - ay) * k, bx - ax, by - ay]; }
  }
  return [p[0][0], p[0][1], 0, 0];
}
