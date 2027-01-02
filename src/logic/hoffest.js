// Fürstenhof: der Kalender und die vier Feste. Am Abend des siebten Tags jeder Jahreszeit wird gefeiert (ab dem ersten Sommer).
// Was gebraucht wird, steht schon am ersten Morgen der Jahreszeit fest und ändert sich dann nicht mehr. Abgeben kann man die ganze Woche, auch in Teilen.
// Jede erledigte Aufgabe ist ein Stern. Ohne Stern passiert nichts Schlimmes. (Texte und Zahlen: FESTE in data/hof.js)
//
// h.fest = { s: Jahreszeit, day, pop, tasks: [{ kind, g, need, got }], tries, held: null oder { stars, gift, n } }
// h.feste = { n: gefeierte Feste, best: meiste Sterne, full: Feste mit drei Sternen }
// h.deko = { Schmuck: so viele liegen zum Aufstellen bereit }
import { FESTE, FEST_FROM, FEST_GUETE, FEST_GAMES, FEST_WISSEN, FEST_GIFT_WISSEN, FEST_FOLK, CHEER_DAYS, SEASON_DAYS, GOODS, MADE_IN, LAUTEN, LAUTEN_DAYS } from '../data/hof.js';
import { seasonOf, canSleep, cap, homes, cartValue, landFor, cropOf, recipeOpen, recipesOf, count, addFolk } from './hof.js';

export const festOf = s => FESTE[s];
export const festToday = h => !!h.fest && h.fest.day === h.day;
// Kann gerade gefeiert werden? (am Festtag ab 18 Uhr)
export const festOpen = h => festToday(h) && canSleep(h) && !h.fest.held;
export const festEvening = h => festToday(h) && !!h.fest.held && canSleep(h);
export const nextFestDay = day => Math.ceil(day / SEASON_DAYS) * SEASON_DAYS;

// Kann das Tal diese Ware gerade herstellen? (Gebäude und Rezept sind da, und auch die Zutaten kann es machen)
export function canMake(h, g, deep = 0) {
  const all = Object.values(h.grid);
  if (landFor(g)) return all.some(c => c.type === 'land' && cropOf(c) === g);
  const [id, i] = MADE_IN[g];
  return deep < 8 && all.some(c => c.id === id && c.type === 'building' && recipeOpen(c, i, h)) && Object.keys(recipesOf(h, id)[i].in).every(z => canMake(h, z, deep + 1));
}
// Ein neues Fest ankündigen (am ersten Morgen der Jahreszeit)
export function newFest(h) {
  h.fest = null;
  if (h.day < FEST_FROM) return null;
  const s = seasonOf(h.day), pop = h.folk.length, used = new Set();
  const many = per => Math.max(1, Math.min(cap(h), Math.ceil(pop * per - 1e-9)));
  const tasks = FESTE[s].tasks.map(t => {
    if (t.kind === 'give') {
      // Die erste Ware, die es im Tal gibt. Zur Not Holz oder Getreide, das hat jeder.
      const [g, per] = [...t.chain, ['holz', 1], ['getreide', 1]].find(([g]) => !used.has(g) && canMake(h, g)) || t.chain[t.chain.length - 1];
      used.add(g);
      return { kind: 'give', g, need: many(per), got: 0 };
    }
    if (t.kind === 'stock') { used.add(t.g); return { kind: 'stock', g: t.g, need: many(t.per) }; }
    if (t.kind === 'sell') return { kind: 'sell', need: pop * t.per };
    if (t.kind === 'guete') return { kind: 'guete', need: Math.max(1, Math.min(t.n, GOODS.filter(g => canMake(h, g)).length)) };
    return { kind: 'game', need: 3, got: 0 };
  });
  h.fest = { s, day: nextFestDay(h.day), pop, tasks, tries: FEST_GAMES, held: null };
  return h.fest;
}
// Waren mit der Güte „Gut“, von denen etwas da ist
export const goodGoods = h => GOODS.filter(g => (h.q[g] || 0) >= FEST_GUETE && h.res[g] + h.cart[g] >= 1);
// Stand einer Aufgabe: { done, have, need }
export function taskState(h, t) {
  const have = t.kind === 'give' || t.kind === 'game' ? t.got : t.kind === 'stock' ? h.res[t.g] : t.kind === 'sell' ? cartValue(h) : goodGoods(h).length;
  return { done: have >= t.need, have: Math.min(have, t.need), need: t.need };
}
export const festStars = h => (h.fest?.held ? h.fest.held.stars : h.fest ? h.fest.tasks.filter(t => taskState(h, t).done).length : 0);
// Was für das Fest noch zurückgelegt werden soll: { Ware: Menge }
export function festNeeds(h) {
  const out = {};
  if (h.fest && !h.fest.held) for (const t of h.fest.tasks) if (t.g) { const n = t.kind === 'give' ? t.need - t.got : t.need; if (n > 0) out[t.g] = (out[t.g] || 0) + n; }
  return out;
}
// Für das Fest abgeben, was da ist. Gibt die Menge oder einen Fehlertext zurück.
export function festGive(h, i) {
  const t = h.fest?.tasks[i];
  if (!t || t.kind !== 'give' || h.fest.held) return 'Hier gibt es nichts abzugeben.';
  const n = Math.min(t.need - t.got, Math.floor(h.res[t.g]));
  if (n <= 0) return t.got >= t.need ? 'Davon ist schon genug da.' : 'Davon ist gerade nichts im Vorrat.';
  h.res[t.g] -= n; t.got += n; count(h, 'used', t.g, n);
  return n;
}
// Das Turnierspiel: Die besten Sterne zählen
export function festGame(h, stars) {
  const t = h.fest?.tasks.find(t => t.kind === 'game');
  if (!t || !festOpen(h)) return 'Das Turnier ist am Abend des Fests.';
  if (h.fest.tries <= 0) return 'Für heute ist das Turnier vorbei.';
  h.fest.tries--;
  t.got = Math.max(t.got, Math.min(3, stars));
  return null;
}
// Was kann man sich mit drei Sternen aussuchen? [{ id, n, no: Grund oder null }]
export function festGifts(h) {
  const room = homes(h) - h.folk.length, n = Math.min(room, FEST_FOLK[Math.min(FEST_FOLK.length - 1, h.rank)]);
  return [{ id: 'leute', n: Math.max(1, n), no: room > 0 ? null : 'Alle Wohnplätze sind belegt.' }, { id: 'wissen', n: FEST_GIFT_WISSEN, no: null }, { id: 'deko', n: 1, deko: FESTE[h.fest.s].deko, no: null }];
}
// Feiern! gift = Wahl bei drei Sternen. Gibt { stars, gift, n } oder einen Fehlertext zurück.
export function holdFest(h, gift = null, late = false) {
  if (!festOpen(h) && !(late && festToday(h) && !h.fest.held)) return 'Gerade ist kein Fest.';
  const stars = festStars(h), r = { stars, gift: null, n: 0 };
  if (stars === 3) {
    const g = festGifts(h).find(o => o.id === gift);
    if (!g) return 'Such dir erst ein Geschenk aus.';
    if (g.no) return g.no;
    r.gift = g.id; r.n = g.n;
    if (g.id === 'leute') for (let i = 0; i < g.n; i++) addFolk(h);
    if (g.id === 'wissen') h.wissen = (h.wissen || 0) + g.n;
    if (g.id === 'deko') { r.deko = g.deko; h.deko[g.deko] = (h.deko[g.deko] || 0) + 1; }
  }
  // (Die Nacht zieht gleich einen Tag gute Laune ab, deshalb einer mehr)
  // Mit drei Lauten gibt es Musik, dann hält die gute Laune länger (die Spielleute behalten sie)
  if (stars >= 1 && h.res.laute >= LAUTEN) { h.res.laute -= LAUTEN; count(h, 'used', 'laute', LAUTEN); r.laute = true; }
  if (stars >= 1) h.cheer = Math.max(h.cheer, CHEER_DAYS + 1 + (r.laute ? LAUTEN_DAYS : 0));
  if (stars >= 2) h.wissen = (h.wissen || 0) + FEST_WISSEN;
  if (stars >= 1) { h.feste.n++; h.feste.best = Math.max(h.feste.best, stars); if (stars === 3) h.feste.full++; }
  h.fest.held = r;
  return r;
}
// In der Nacht: Ein vergessenes Fest feiert das Dorf alleine (mit Sternen), danach ist es vorbei
export function festNight(h, r) {
  if (!festToday(h)) return;
  if (!h.fest.held) { r.fest = festStars(h) ? holdFest(h, 'deko', true) : { stars: 0 }; r.fest.s = h.fest.s; }
  h.fest = null;
}
