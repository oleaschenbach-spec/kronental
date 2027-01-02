// Der Fürstenhof: Bäche und Flüsse bauen. Ein eigener Baumodus, in dem die Zeit steht: Mit dem Finger zieht man vom Strom links
// (oder von einem gegrabenen Stück) aus eine Linie, sieht den Plan mit Stegen und Brücken und gräbt dann alles auf einmal.
// Der Bach läuft dabei in den Lücken zwischen den Feldern, der große Fluss über ganze Felder.
// Regeln: src/logic/hoffluss.js, Bild: src/render/flusslauf.js. s = der Bildschirm (HofScreen), s.dig = { tool, from, list, raw }
import * as H from '../logic/hof.js';
import { spotOf } from '../render/flusslauf.js';
import { morph } from './feel.js';
import { ic, medal, plankBtn } from './hud.js';
import { shopItem, WHEEL, MILLS, DRIVEN, BACH_RAFT } from '../data/hof.js';

const TOOLS = [['bach', 'Bach', 56], ['fluss', 'Fluss', 58], ['zuschuetten', 'Zuschütten', 82], ['bruecke', 'Brücke', 62], ['wasserrad', 'Wasserrad', 80]];
const big = h => H.digCount(h) > 0 || H.unlocked(h, shopItem('fluss'));
// Nur die Knöpfe, mit denen man gerade etwas anfangen kann
const toolsOf = h => TOOLS.filter(([t]) => t === 'bach' || t === 'zuschuetten' || (t === 'wasserrad' ? H.unlocked(h, shopItem('wasserrad')) : big(h)));
const digs = tool => tool === 'bach' || tool === 'fluss';
const plan = s => (s.dig.from ? H.planDig(s.h, s.dig.from, s.dig.list, s.dig.tool) : { cells: {}, list: [] });
// Stück Wasser aus Spalte und Zeile: eine Ecke (Bach) oder ein Feld (Fluss)
const keyFor = (s, x, y) => (s.dig.tool === 'bach' ? H.bachKey(x, y) : H.key(x, y));
// Der Finger kommt in Feldern mit Kommastellen. Beim Bach zählt die nächste Ecke (sie liegt rechts unten am Feld), sonst das Feld.
const spot = (s, [x, y]) => (s.dig.tool === 'bach' ? [Math.round(x) - 1, Math.round(y) - 1] : [Math.floor(x), Math.floor(y)]);
const lastRow = s => H.GRID - (s.dig.tool === 'bach' ? 2 : 1);
const at = (s, k) => { const [x, y] = spotOf(s.world, k); return { x: Math.round(x) + s.world.ex, y: Math.round(y) + s.world.ey }; };

export function startDig(s, tool = 'bach') {
  if (s.ending) return;
  const app = s.app, first = !H.waterMap(s.h).wet.length;
  s.open = null; s.hud.closeModal();
  s.placing = null; s.pick = null; s.sel = null;
  s.dig = { tool: toolsOf(s.h).some(([t]) => t === tool) ? tool : 'bach', from: null, list: [] };
  s.refresh();
  // Beim ersten Mal so fahren, dass man den Strom und das Dorf zusammen sieht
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
  s.hud.root.classList.toggle('digging', on || !!s.placing);
  if (!on) { s.world.plan = null; return; }
  const { tool } = s.dig, p = plan(s);
  morph(el, toolsOf(h).map(([t, name, w], i) => plankBtn('hofdigtool', w, 26, t === tool ? 'royal' : 'wood', `${medal(t)}<span>${name}</span>`, 70 + i, 'big').replace('<button', `<button data-t="${t}"`)).join('')
    + plankBtn('hofdigend', 60, 26, 'wood', `${medal('haken')}<span>Fertig</span>`, 76, 'big'));
  let docks = {}, stege = {}, starts = [], marks = [];
  if (digs(tool)) {
    if (p.list.length) {
      // Diese Stege entstehen von selbst, sobald das Wasser da ist
      const then = H.waterMap(tool === 'bach' ? { grid: h.grid, bach: { ...h.bach, ...p.cells }, rev: 0 } : { grid: { ...h.grid, ...p.cells }, bach: h.bach, rev: 0 }), now = H.waterMap(h);
      const neu = part => Object.fromEntries(Object.entries(then[part]).filter(([k]) => !now[part][k]));
      docks = neu('side'); stege = neu('steg');
      const end = p.list[p.list.length - 1], [x, y] = H.unkey(tool === 'bach' ? end.slice(1) : end);
      starts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => keyFor(s, x + a, y + b)).filter(k => !H.digReason(h, k, end, p.cells));
    } else starts = H.digSpots(h, tool).map(o => o.k);
  } else marks = tool === 'zuschuetten' ? H.fillSpots(h) : tool === 'bruecke' ? H.bridgeSpots(h) : H.wheelSpots(h);
  s.world.plan = { cells: p.cells, list: p.list, docks, stege, starts, marks };
  s.world.dirty = true;
}
const zahl = (n, eins, viele) => (n === 1 ? eins : `${n} ${viele}`);
// Die Tafel oben: was man tun soll, und wenn etwas geplant ist, der Preis
export function digCard(s) {
  const { tool } = s.dig, h = s.h, p = plan(s), row = (icon, title, text, more = '') => `<div class="pt">${ic(icon)}<span><b>${title}</b><br>${text}</span></div>${more}`;
  if (tool === 'zuschuetten') return row('zuschuetten', 'Zuschütten', H.fillSpots(h).length ? 'Tippe auf ein leuchtendes Ende. Die Hälfte der Taler kommt zurück, bei einem frischen Graben alles.' : 'Hier ist noch kein Bach und kein Fluss.');
  if (tool === 'bruecke') return row('bruecke', 'Brücke bauen', H.bridgeSpots(h).length ? 'Tippe auf ein leuchtendes Stück vom großen Fluss. Eine Brücke zählt als Straße. Über Bäche kommt von selbst ein Steg.' : 'Gerade passt nirgends eine Brücke. Der große Fluss muss dafür ein Stück geradeaus laufen.', `<div class="pc">${s.costHtml(H.BRIDGE)}</div>`);
  if (tool === 'wasserrad') return row('wasserrad', 'Wasserrad bauen', H.wheelSpots(h).length ? `Tippe auf ein leuchtendes Stück Fluss. Das Rad treibt passende Werkstätten rundherum an (+${WHEEL}\u00a0%).` : 'Ein Wasserrad steht am großen Fluss. Grabe zuerst einen.', `<div class="pc">${s.costHtml(H.WHEEL_COST)}</div>`);
  const klein = tool === 'bach', next = klein ? H.bachNext(h) : H.digNext(h);
  if (!p.list.length) return row(tool, klein ? 'Bach graben' : 'Großen Fluss graben', klein ? `Zieh mit dem Finger vom Strom links zwischen den Häusern hindurch. Auf einen Kahn passen ${BACH_RAFT} Körbe.` : `Zieh mit dem Finger vom Strom links aus über freie Felder. Auf ein Floß passen ${H.raftSize(h)} Körbe.`, `<div class="pc">${s.costHtml({ taler: next })}</div>`);
  const cost = H.digCost(p), b = Object.values(p.cells).filter(c => c.bridge).length, d = Object.keys({ ...s.world.plan?.docks, ...s.world.plan?.stege }).length, end = H.digEndsWell(p);
  const parts = [klein ? zahl(p.list.length, '1 Stück Bach', 'Stücke Bach') : zahl(p.list.length, '1 Feld', 'Felder'), d ? zahl(d, '1 Steg', 'Stege') : '', b ? zahl(b, '1 Brücke', 'Brücken') : ''].filter(Boolean).join(', ');
  return row(tool, parts, end ? (H.frozen(h) ? 'Morgen früh kommt das Wasser. Boote fahren erst im Frühling.' : 'Morgen früh kommt das Wasser.') : 'Unter der Brücke muss es noch weitergehen.', `<div class="pc">${s.costHtml(cost)}</div>
    <button class="btn small blue" data-act="hofdigok" ${end && H.canPay(h, cost) ? '' : 'disabled'}>${ic('graben')}Graben</button><button class="btn small" data-act="hofdigno">Zurück</button>`);
}

// ---------- Mit dem Finger ziehen ----------
// raw = Stelle unter dem Finger in Feldern, auch außerhalb des Rasters ([-1, 5] liegt auf dem Strom)
// Beginnt hier eine Linie? Sonst verschiebt der Finger die Karte.
export function digDown(s, raw) {
  const d = s.dig, h = s.h;
  if (!d || !raw || s.hud.modalOpen()) return false;
  d.raw = raw;
  if (!digs(d.tool)) return false;
  const c = spot(s, raw), [x, y] = c, k = keyFor(s, x, y), i = d.list.indexOf(k), end = d.list[d.list.length - 1];
  d.block = null;
  // Am Plan weiterziehen (oder ihn bis hierher kürzen)
  if (i >= 0) { d.list.length = i + 1; d.at = c; changed(s); return true; }
  if (end && !H.digReason(h, k, end, plan(s).cells)) { d.list.push(k); d.at = c; changed(s); return true; }
  if (x < 0) {
    if (x < -2 || y < 0 || y > lastRow(s)) return false;
    Object.assign(d, { from: H.SOURCE, list: [], at: [-1, y] }); changed(s); return true;
  }
  if (H.waterAt(h, k)) { Object.assign(d, { from: k, list: [], at: c }); changed(s); return true; }
  const start = H.digSpots(h, d.tool).find(o => o.k === k);
  if (!start) return false;
  Object.assign(d, { from: start.from, list: [k], at: c });
  changed(s);
  return true;
}
export function digMove(s, raw) {
  const d = s.dig, c = d && raw && spot(s, raw);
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
  else if (d.block && d.said !== d.block) { d.said = d.block; s.hud.toast(d.block); s.world.deny(raw.map(Math.floor)); }
}
export function digUp(s) { if (s.dig) { s.dig.at = null; s.dig.said = null; } }
// Ein Schritt der Linie: weiter, zurück oder noch auf dem Strom entlang
function step(s, x, y, nx, ny) {
  const d = s.dig, l = d.list, k = keyFor(s, nx, ny);
  if (x < 0 && nx < 0) return ny >= 0 && ny <= lastRow(s);
  // Zurück: das letzte Feld wieder wegnehmen
  const last = l.length > 1 ? l[l.length - 2] : d.from;
  if (l.length && (last === k || (last === H.SOURCE && nx < 0))) { l.pop(); return true; }
  if (nx < 0) return false;
  const from = l.length ? l[l.length - 1] : d.from === H.SOURCE ? H.SOURCE : keyFor(s, x, y);
  // Auf einem gegrabenen Stück entlang: Die Linie beginnt dann eben ein Stück weiter
  if (!l.length && H.waterAt(s.h, k)) { if (d.from === H.SOURCE) return false; d.from = k; return true; }
  const no = H.digReason(s.h, k, from, plan(s).cells);
  // (Wer bis ans Haus zieht, hat alles richtig gemacht: Dort legt das Wasser an)
  if (no) { d.block = l.length && s.h.grid[k] && s.h.grid[k].type !== 'road' ? null : no; return false; }
  l.push(k); d.block = null;
  return true;
}
function changed(s) { updateDig(s); s.updatePlace(); }

// ---------- Antippen und Knöpfe ----------
// Das leuchtende Stück, das dem Finger am nächsten liegt (ein Bach liegt zwischen den Feldern, deshalb zählt die genaue Stelle)
function nearest(s, list, x, y) {
  const [a, b] = s.dig.raw || [x + 0.5, y + 0.5], far = k => { const [p, q] = H.waterPos(k); return Math.hypot(a - p - 0.5, b - q - 0.5); };
  const best = list.map(k => [far(k), k]).sort((p, q) => p[0] - q[0])[0];
  return best && best[0] < 0.75 ? best[1] : null;
}
export function digTap(s, x, y) {
  const { tool } = s.dig, h = s.h, app = s.app, wrong = m => app.wrongTile(x < 0 ? null : [x, y], m);
  if (digs(tool)) { wrong(tool === 'bach' ? 'Fang am Strom an, ganz links, oder an einem Bach. Der Bach läuft zwischen den Feldern.' : 'Fang am Strom an, ganz links, oder an einem gegrabenen Fluss.'); return; }
  const list = tool === 'zuschuetten' ? H.fillSpots(h) : tool === 'bruecke' ? H.bridgeSpots(h) : H.wheelSpots(h), k = nearest(s, list, x, y) || H.key(x, y);
  if (tool === 'zuschuetten') {
    if (!H.waterAt(h, k)) { wrong('Tippe auf ein leuchtendes Ende.'); return; }
    const p0 = at(s, k), t = h.taler, err = H.fillIn(h, k);
    if (err) { wrong(err); return; }
    app.sfx.play('road'); s.world.dust(p0.x, p0.y, '#c08a58', 16);
    const p = app.toScreen(p0);
    s.hud.float(p.x, p.y - 14 * p.z, `+${h.taler - t}${ic('taler')}`);
  } else {
    const err = tool === 'bruecke' ? H.buildBridge(h, k) : H.buildWheel(h, k);
    if (err) { wrong(err); return; }
    const p = at(s, k);
    app.sfx.play('build'); s.world.dust(p.x, p.y, '#e8d9b0', 16);
    if (tool === 'wasserrad') s.hud.toast(wheelText(s, k));
  }
  s.refresh(); s.save();
}
// Was treibt dieses Rad an? Als Satz
function wheelText(s, k) {
  const names = [...new Set(H.wheelDrives(s.h, k).map(q => s.nameAt(q)))], list = names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}` : names[0];
  return names.length ? `Das Wasserrad treibt an: <b>${list}</b>.` : `Hier steht noch nichts, was ein Wasserrad braucht. Stelle ${[...DRIVEN].map(i => shopItem(i).name).join(', ')} oder ${shopItem([...MILLS][0]).name} direkt daneben, auch schräg.`;
}
export function digOk(s) {
  const d = s.dig, list = d.list.slice(), err = H.dig(s.h, d.from, list, d.tool);
  if (err) { s.app.sfx.play('nope'); s.hud.toast(err); return; }
  s.app.sfx.play('build');
  for (const k of list) { const p = at(s, k); s.world.dust(p.x, p.y, '#a8683a', d.tool === 'bach' ? 6 : 9); }
  Object.assign(d, { from: null, list: [] });
  s.hud.toast('Der Graben ist ausgehoben. <b>Morgen früh kommt das Wasser.</b>');
  s.refresh(); s.save();
}
export function digNo(s) { Object.assign(s.dig, { from: null, list: [] }); s.app.sfx.play('click'); changed(s); }

// ---------- Info-Fenster ----------
// Tafel für ein Feld vom großen Fluss
export function waterPanel(s, k) {
  const h = s.h, c = h.grid[k], next = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => { const [x, y] = H.unkey(k); return H.dockInfo(h, H.key(x + a, y + b)); });
  const title = c.rad ? 'Wasserrad' : c.bridge ? 'Brücke' : c.neu ? 'Graben' : H.frozen(h) ? 'Zugefrorener Fluss' : 'Großer Fluss';
  if (c.rad) return [title, `${H.frozen(h) ? '<div class="pl warn">Der Fluss ist zugefroren, das Rad steht bis zum Frühling still.</div>' : ''}<div class="pl">${wheelText(s, k)}</div>
    <div class="pl small">Mühle, Sägewerk, Weberei, Eisengießerei, Schmiede und Papiermühle arbeiten damit ${WHEEL}\u00a0% schneller. Hammerwerk und Ölmühle laufen nur damit. Flöße fahren einfach vorbei.</div>
    <div class="gones"><button class="btn tiny gone" data-act="hofradab">${ic('abriss')}Abbauen</button></div>`];
  const text = c.neu ? 'Hier fehlt noch das Wasser. Es kommt morgen früh.'
    : H.frozen(h) ? 'Zugefroren! Bis zum Frühling fahren keine Flöße. Dafür kann man einfach übers Eis laufen.'
    : `${c.bridge ? 'Die Brücke zählt als Straße, und die Flöße fahren darunter durch. ' : ''}Flöße fahren von selbst, immer mit der Strömung. Alles, was direkt am Wasser steht, bekommt einen Steg.${next || c.bridge ? '' : ' Hier ist noch Platz für ein Haus oder ein Feld.'}`;
  const rad = H.wheelSpots(h).includes(k) && H.unlocked(h, shopItem('wasserrad'));
  return [title, `<div class="pl small">${text}</div>${h.geflossen && !c.neu ? `<div class="pl">Schon auf dem Wasser gefahren: <b>${s.num(h.geflossen)}</b></div>` : ''}<button class="btn small blue" data-act="hofdig">${ic('fluss')}Fluss bauen</button>${rad ? `<button class="btn small" data-act="hofdigrad">${ic('wasserrad')}Wasserrad</button>` : ''}`];
}
export function wheelOff(s, k) {
  const err = H.removeWheel(s.h, k);
  if (err) { s.app.sfx.play('nope'); s.hud.toast(err); return; }
  const p = at(s, k);
  s.app.sfx.play('road'); s.world.dust(p.x, p.y, '#c08a58', 16);
  s.hud.toast('Das Wasserrad ist abgebaut. Die Hälfte vom Preis ist zurück.');
  s.refresh(); s.save();
}
// Eine Zeile in der Tafel eines Orts am Wasser: Was fahren die Boote hier?
export function dockLine(s, k, name) {
  const d = H.dockInfo(s.h, k), c = s.h.grid[k];
  // (Markt, Denkmal und so weiter brauchen nichts und schicken nichts)
  if (!d || (!d.store && !H.goodOf(c) && !Object.keys(H.binOf(s.h, k)).length)) return '';
  if (H.frozen(s.h)) return `<div class="pl small dock">${ic('schnee', 'inl')} Das Wasser ist zugefroren. Boote fahren erst im Frühling wieder.</div>`;
  // Nur Bach vor der Tür? Dann sind es kleine Kähne
  const klein = H.waterMap(s.h).dock[k].every(H.isBach), boote = klein ? 'Kähne' : 'Flöße';
  const list = l => [...new Set(l.map(name))].slice(0, 2).join(' und '), to = list(d.to), from = list(d.from);
  const text = [to && `${boote} fahren von hier zu: <b>${to}</b>.`, from && `Hier kommen ${boote} an von: <b>${from}</b>.`].filter(Boolean).join(' ')
    || (d.store ? 'Weiter oben am Wasser liegt noch nichts, was hierher etwas schicken kann.' : 'Weiter unten am Wasser fehlt noch ein Ort, ein Lager oder eine passende Werkstatt.');
  return `<div class="pl small dock">${ic(klein ? 'kahn' : 'floss', 'inl')} ${text}</div>`;
}
