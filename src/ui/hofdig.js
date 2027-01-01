// Der Fürstenhof: Fluss bauen. Ein eigener Baumodus, in dem die Zeit steht: Mit dem Finger zieht man vom großen Fluss
// (oder von einem gegrabenen Stück) aus eine Linie, sieht den Plan mit Stegen und Brücken und gräbt dann alles auf einmal.
// Regeln: src/logic/hoffluss.js, Bild: src/render/flusslauf.js. s = der Bildschirm (HofScreen), s.dig = { tool, from, list }
import * as H from '../logic/hof.js';
import { morph } from './feel.js';
import { ic, medal, plankBtn } from './hud.js';

const TOOLS = [['graben', 'Graben', 66], ['zuschuetten', 'Zuschütten', 82], ['bruecke', 'Brücke', 64]];
const plan = s => (s.dig.from ? H.planDig(s.h, s.dig.from, s.dig.list) : { cells: {}, list: [] });

export function startDig(s, tool = 'graben') {
  if (s.ending) return;
  const app = s.app, first = !H.waterMap(s.h).wet.length;
  s.open = null; s.hud.closeModal();
  s.placing = null; s.pick = null; s.sel = null;
  s.dig = { tool, from: null, list: [] };
  s.refresh();
  // Beim ersten Mal so fahren, dass man den großen Fluss und das Dorf zusammen sieht
  const P = s.world.G.P;
  if (first && app.toScreen(s.world.cellPos(0, 0)).x < P * 2) {
    const ys = H.cells(s.h).map(c => c[1]), mid = s.world.cellPos(0, (Math.min(...ys) + Math.max(...ys)) / 2).y + P / 2, z = Math.min(app.zoom.z, 1);
    app.cam.to(z, 0, (app.h / 2 - mid * z) * app.s, 500);
  }
}
export function stopDig(s) {
  s.dig = null; s.world.plan = null; s.world.dirty = true;
  s.last = performance.now();
}
export function digTool(s, tool) { s.dig = { tool, from: null, list: [] }; s.app.sfx.play('click'); s.refresh(); }

// Was die Welt zeigen soll (siehe drawPlan in flusslauf.js) und die Knöpfe unten
export function updateDig(s) {
  const el = s.$('hofdig'), on = !!s.dig, h = s.h;
  el.classList.toggle('hidden', !on);
  s.$('hofbtns').classList.toggle('hidden', on);
  s.hud.root.classList.toggle('digging', on);
  if (!on) { s.world.plan = null; return; }
  const { tool } = s.dig, p = plan(s);
  morph(el, TOOLS.map(([t, name, w], i) => plankBtn('hofdigtool', w, 26, t === tool ? 'royal' : 'wood', `${medal(t)}<span>${name}</span>`, 70 + i, 'big').replace('<button', `<button data-t="${t}"`)).join('')
    + plankBtn('hofdigend', 60, 26, 'wood', `${medal('haken')}<span>Fertig</span>`, 74, 'big'));
  let docks = {}, starts = [], marks = [];
  if (tool === 'graben') {
    if (p.list.length) {
      // Diese Stege entstehen von selbst, sobald das Wasser da ist
      const side = H.waterMap({ grid: { ...h.grid, ...p.cells }, rev: 0 }).side, now = H.waterMap(h).side;
      docks = Object.fromEntries(Object.entries(side).filter(([k]) => !now[k]));
      const end = p.list[p.list.length - 1], [x, y] = H.unkey(end);
      starts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => H.key(x + a, y + b)).filter(k => !H.digReason(h, k, end, p.cells));
    } else starts = H.digSpots(h).map(o => o.k);
  } else marks = tool === 'zuschuetten' ? H.fillSpots(h) : H.bridgeSpots(h);
  s.world.plan = { cells: p.cells, list: p.list, docks, starts, marks };
  s.world.dirty = true;
}
// Die Tafel oben: was man tun soll, und wenn etwas geplant ist, der Preis
export function digCard(s) {
  const { tool } = s.dig, h = s.h, p = plan(s), row = (icon, title, text, more = '') => `<div class="pt">${ic(icon)}<span><b>${title}</b><br>${text}</span></div>${more}`;
  if (tool === 'zuschuetten') return row('zuschuetten', 'Fluss zuschütten', H.fillSpots(h).length ? 'Tippe auf ein leuchtendes Ende. Die Hälfte der Taler kommt zurück, bei einem frischen Graben alles.' : 'Hier ist noch kein Fluss.');
  if (tool === 'bruecke') return row('bruecke', 'Brücke bauen', H.bridgeSpots(h).length ? 'Tippe auf ein leuchtendes Stück Fluss. Eine Brücke zählt als Straße.' : 'Gerade passt nirgends eine Brücke. Der Fluss muss dafür ein Stück geradeaus laufen.', `<div class="pc">${s.costHtml(H.BRIDGE)}</div>`);
  if (!p.list.length) return row('graben', 'Fluss graben', 'Zieh mit dem Finger vom Fluss aus. Häuser am Wasser bekommen von selbst einen Steg.', `<div class="pc">${s.costHtml({ taler: H.digNext(h) })}</div>`);
  const cost = H.digCost(p), n = p.list.length, b = Object.values(p.cells).filter(c => c.bridge).length, d = Object.keys(s.world.plan?.docks || {}).length, end = H.digEndsWell(p);
  const parts = [n === 1 ? '1 Feld' : `${n} Felder`, d ? (d === 1 ? '1 Steg' : `${d} Stege`) : '', b ? (b === 1 ? '1 Brücke' : `${b} Brücken`) : ''].filter(Boolean).join(', ');
  return row('graben', parts, end ? (H.frozen(h) ? 'Morgen früh kommt das Wasser. Flöße fahren erst im Frühling.' : 'Morgen früh kommt das Wasser.') : 'Unter der Brücke muss es noch weitergehen.', `<div class="pc">${s.costHtml(cost)}</div>
    <button class="btn small blue" data-act="hofdigok" ${end && H.canPay(h, cost) ? '' : 'disabled'}>${ic('graben')}Graben</button><button class="btn small" data-act="hofdigno">Zurück</button>`);
}

// ---------- Mit dem Finger ziehen ----------
// c = Feld unter dem Finger, auch außerhalb des Rasters ([-1, 5] liegt auf dem großen Fluss)
// Beginnt hier eine Linie? Sonst verschiebt der Finger die Karte.
export function digDown(s, c) {
  const d = s.dig, h = s.h;
  if (!d || d.tool !== 'graben' || !c || s.hud.modalOpen()) return false;
  const [x, y] = c, k = H.key(x, y), i = d.list.indexOf(k), end = d.list[d.list.length - 1];
  d.block = null;
  // Am Plan weiterziehen (oder ihn bis hierher kürzen)
  if (i >= 0) { d.list.length = i + 1; d.at = c; changed(s); return true; }
  if (end && !H.digReason(h, k, end, plan(s).cells)) { d.list.push(k); d.at = c; changed(s); return true; }
  if (x < 0) {
    if (x < -2 || y < 0 || y >= H.GRID) return false;
    Object.assign(d, { from: H.SOURCE, list: [], at: [-1, y] }); changed(s); return true;
  }
  if (H.isWater(h.grid[k])) { Object.assign(d, { from: k, list: [], at: c }); changed(s); return true; }
  const start = H.digSpots(h).find(o => o.k === k);
  if (!start) return false;
  Object.assign(d, { from: start.from, list: [k], at: c });
  changed(s);
  return true;
}
export function digMove(s, c) {
  const d = s.dig;
  if (!d || !c || !d.at || (c[0] === d.at[0] && c[1] === d.at[1])) return;
  const before = d.list.join();
  let [x, y] = d.at;
  // Vom letzten Feld Schritt für Schritt zum Finger (er springt manchmal über Felder)
  for (let n = 0; n < 30 && (x !== c[0] || y !== c[1]); n++) {
    const dx = c[0] - x, dy = c[1] - y, wide = Math.abs(dx) >= Math.abs(dy);
    const ways = [[Math.sign(dx), 0], [0, Math.sign(dy)]].filter(([a, b]) => a || b);
    if (!wide) ways.reverse();
    const go = ways.find(([a, b]) => step(s, x, y, x + a, y + b));
    if (!go) break;
    x += go[0]; y += go[1];
  }
  d.at = [x, y];
  if (d.list.join() !== before) { s.app.sfx.play('tick', { step: d.list.length % 6 }); changed(s); }
  else if (d.block && d.said !== d.block) { d.said = d.block; s.hud.toast(d.block); s.world.deny(c); }
}
export function digUp(s) { if (s.dig) { s.dig.at = null; s.dig.said = null; } }
// Ein Schritt der Linie: weiter, zurück oder noch auf dem großen Fluss entlang
function step(s, x, y, nx, ny) {
  const d = s.dig, l = d.list, k = H.key(nx, ny);
  if (x < 0 && nx < 0) return ny >= 0 && ny < H.GRID;
  // Zurück: das letzte Feld wieder wegnehmen
  const last = l.length > 1 ? l[l.length - 2] : d.from;
  if (l.length && (last === k || (last === H.SOURCE && nx < 0))) { l.pop(); return true; }
  if (nx < 0) return false;
  const from = l.length ? l[l.length - 1] : d.from === H.SOURCE ? H.SOURCE : H.key(x, y);
  // Auf einem gegrabenen Fluss entlang: Die Linie beginnt dann eben ein Stück weiter
  if (!l.length && H.isWater(s.h.grid[k])) { if (d.from === H.SOURCE) return false; d.from = k; return true; }
  const no = H.digReason(s.h, k, from, plan(s).cells);
  // (Wer bis ans Haus zieht, hat alles richtig gemacht: Dort legt das Wasser an)
  if (no) { d.block = l.length && s.h.grid[k] && s.h.grid[k].type !== 'road' ? null : no; return false; }
  l.push(k); d.block = null;
  return true;
}
function changed(s) { updateDig(s); s.updatePlace(); }

// ---------- Antippen und Knöpfe ----------
export function digTap(s, x, y) {
  const { tool } = s.dig, h = s.h, k = H.key(x, y), app = s.app, wrong = m => app.wrongTile(x < 0 ? null : [x, y], m);
  if (tool === 'graben') { wrong('Fang am großen Fluss an, ganz links, oder an einem gegrabenen Stück.'); return; }
  const at = s.world.cellPos(x, y);
  if (tool === 'zuschuetten') {
    if (!H.isWater(h.grid[k])) { wrong('Tippe auf ein leuchtendes Ende vom Fluss.'); return; }
    const t = h.taler, err = H.fillIn(h, k);
    if (err) { wrong(err); return; }
    app.sfx.play('road'); s.world.dust(at.x + 12, at.y + 14, '#c08a58', 16);
    const p = app.toScreen(at);
    s.hud.float(p.x + 12 * p.z, p.y, `+${h.taler - t}${ic('taler')}`);
  } else {
    const err = H.buildBridge(h, k);
    if (err) { wrong(err); return; }
    app.sfx.play('build'); s.world.dust(at.x + 12, at.y + 14, '#e8d9b0', 16);
  }
  s.refresh(); s.save();
}
export function digOk(s) {
  const d = s.dig, list = d.list.slice(), err = H.dig(s.h, d.from, list);
  if (err) { s.app.sfx.play('nope'); s.hud.toast(err); return; }
  s.app.sfx.play('build');
  for (const k of list) { const p = s.world.cellPos(...H.unkey(k)); s.world.dust(p.x + 12, p.y + 14, '#a8683a', 9); }
  Object.assign(d, { from: null, list: [] });
  s.hud.toast('Der Graben ist ausgehoben. <b>Morgen früh kommt das Wasser.</b>');
  s.refresh(); s.save();
}
export function digNo(s) { Object.assign(s.dig, { from: null, list: [] }); s.app.sfx.play('click'); changed(s); }

// ---------- Info-Fenster ----------
// Tafel für ein Stück Fluss
export function waterPanel(s, k) {
  const h = s.h, c = h.grid[k], next = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => { const [x, y] = H.unkey(k); return H.dockInfo(h, H.key(x + a, y + b)); });
  const title = c.bridge ? 'Brücke' : c.neu ? 'Graben' : H.frozen(h) ? 'Zugefrorener Fluss' : 'Fluss';
  const text = c.neu ? 'Hier fehlt noch das Wasser. Es kommt morgen früh.'
    : H.frozen(h) ? 'Zugefroren! Bis zum Frühling fahren keine Flöße. Dafür kann man einfach übers Eis laufen.'
    : `${c.bridge ? 'Die Brücke zählt als Straße, und die Flöße fahren darunter durch. ' : ''}Flöße fahren von selbst, immer mit der Strömung. Alles, was direkt am Wasser steht, bekommt einen Steg.${next || c.bridge ? '' : ' Hier ist noch Platz für ein Haus oder ein Feld.'}`;
  return [title, `<div class="pl small">${text}</div>${h.geflossen && !c.neu ? `<div class="pl">Schon mit dem Floß gefahren: <b>${s.num(h.geflossen)}</b></div>` : ''}<button class="btn small blue" data-act="hofdig">${ic('graben')}Fluss bauen</button>`];
}
// Eine Zeile in der Tafel eines Orts am Wasser: Was fahren die Flöße hier?
export function dockLine(s, k, name) {
  const d = H.dockInfo(s.h, k), c = s.h.grid[k];
  // (Markt, Denkmal und so weiter brauchen nichts und schicken nichts)
  if (!d || (!d.store && !H.goodOf(c) && !Object.keys(H.binOf(s.h, k)).length)) return '';
  if (H.frozen(s.h)) return `<div class="pl small dock">${ic('schnee', 'inl')} Der Fluss ist zugefroren. Flöße fahren erst im Frühling wieder.</div>`;
  const list = l => [...new Set(l.map(name))].slice(0, 2).join(' und '), to = list(d.to), from = list(d.from);
  const text = [to && `Flöße fahren von hier zu: <b>${to}</b>.`, from && `Hier kommen Flöße an von: <b>${from}</b>.`].filter(Boolean).join(' ')
    || (d.store ? 'Weiter oben am Fluss liegt noch nichts, was hierher etwas schicken kann.' : 'Weiter unten am Fluss fehlt noch ein Ort, ein Lager oder eine passende Werkstatt.');
  return `<div class="pl small dock">${ic('floss', 'inl')} ${text}</div>`;
}
