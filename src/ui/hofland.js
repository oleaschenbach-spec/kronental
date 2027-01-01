// Der Fürstenhof: Fenster „Wald roden“ (Karte mit den fünf Waldstücken), Tafeln für Funde und Festschmuck, der Herold nach dem Roden.
// Regeln: src/logic/hofland.js, Zahlen und Texte: AREAS, CLEAR, FINDS in src/data/hof.js. s = der Bildschirm (HofScreen), s.area = gewähltes Waldstück
import * as H from '../logic/hof.js';
import { GRID, AREAS, FINDS, DEKO, DEKO_TEMPO, TOWER_COST, MINE_PLUS, CLEAR_WOOD, CLEAR_RANK, RANKS, RES_NAME } from '../data/hof.js';
import { landMap } from '../pixel/funde.js';
import { cardArtUrl } from './uiart.js';
import { img, ic, head, plankBtn } from './hud.js';

const days = d => { const n = Math.ceil(d - 1e-6); return n === 1 ? '1 Tag' : `${n} Tage`; };
export const areaName = id => AREAS.find(a => a.id === id).name;
// Was die Welt zeigen soll (World.setLand)
export const landNow = h => (h.rode.now ? { id: h.rode.now.id, part: H.clearPart(h) } : null);

// ---------- Die Leute beim Roden: Sie stehen dort, wo gerade Bäume fallen ----------
// Gibt Einträge für world.setDay zurück. Im aufgeräumten Tal sind es höchstens drei.
export function rodeFigures(h, quiet) {
  const now = h.rode.now;
  if (!now || !H.working(h)) return [];
  const order = H.clearOrder(now.id), at = Math.floor(H.clearPart(h) * order.length), crew = H.rodeFolk(h).filter(f => !f.ill).slice(0, quiet ? 3 : 10);
  return crew.map((f, i) => {
    // (auf den Feldern, die gerade frei geworden sind, sonst verdecken sie die Bäume davor)
    const [x, y] = order[Math.max(0, at - 1 - (quiet ? i : Math.floor(i / 2)))];
    return { x, y, dx: i % 2 ? 9 : -9, dy: at ? (i * 3) % 4 : -9, look: f.id, left: i % 2 === 1, res: null, mode: 'work', ritter: f.ritter, kind: 'holz', master: H.isMaster(f, 'holz') };
  });
}

// ---------- Das Fenster mit der Karte ----------
const COL = { holz: '#3f9a46', lehm: '#c8703e', wolle: '#b4e070', getreide: '#f4cc3c', erz: '#a4aab8', gold: '#ffe680' };
function mapUrl(h) {
  const now = h.rode.now, cut = new Set(now ? H.clearOrder(now.id).slice(0, Math.floor(H.clearPart(h) * H.areaSize(AREAS.find(a => a.id === now.id)))).map(([x, y]) => H.key(x, y)) : []);
  return landMap(GRID, (x, y) => {
    const k = H.key(x, y), c = h.grid[k];
    if (!H.isOpen(h, x, y)) return cut.has(k) ? 'rodung' : 'wald';
    return !c ? null : c.type === 'land' ? COL[c.res] : c.type === 'water' ? '#4a98e0' : c.type === 'road' ? '#dcc090' : c.type === 'building' ? '#a070c8' : c.type === 'find' ? '#ffffff' : c.type === 'deko' ? '#ffb0d0' : '#e4523e';
  }).toDataURL();
}
export function landModal(s, id) {
  const h = s.h, now = h.rode.now, st = document.getElementById('modal')?.scrollTop;
  const first = now?.id || (AREAS.find(a => !h.rode.done.includes(a.id) && (!a.after || a.after.some(o => h.rode.done.includes(o)))) || AREAS[0]).id;
  const again = s.open === 'land';
  s.area = id || (again && s.area) || first;
  s.open = 'land';
  const a = AREAS.find(o => o.id === s.area), price = H.clearPrice(h), done = h.rode.done.includes(a.id), block = H.clearBlock(h, a.id), U = 100 / GRID;
  const spots = AREAS.map(o => {
    const ok = h.rode.done.includes(o.id);
    return `<button class="lmarea ${o.id === a.id ? 'on' : ''} ${ok ? 'ok' : ''}" data-act="hofarea" data-id="${o.id}" style="left:${o.x0 * U}%;top:${o.y0 * U}%;width:${(o.x1 - o.x0 + 1) * U}%;height:${(o.y1 - o.y0 + 1) * U}%">${ok ? '' : `<span>${now?.id === o.id ? ic('beil') : ''}${o.name}</span>`}</button>`;
  }).join('');
  let body;
  if (done) {
    const f = h.rode.finds[a.id];
    body = `<div class="lmtext">Hier ist alles gerodet. Du kannst bauen wie auf der Lichtung.</div>
      <div class="fnote">${img(cardArtUrl(`f_${f}`, 40, 46, 'a'), 'lmpic')}<span><b>${FINDS[f].name}</b><br>${FINDS[f].text}</span></div>`;
  } else if (now?.id === a.id) {
    const p = Math.round(H.clearPart(h) * 100), crew = H.rodeFolk(h);
    body = `<div class="lmtext">${crew.length} Leute fällen hier Bäume, jeden Tag von ${H.startHour(h)} bis 18 Uhr. Noch etwa <b>${days(H.clearDays(h))}</b>.</div>
      <span class="kbar"><i style="width:${p}%"></i><b>${p} %</b></span>
      <div class="lmtext small">Dabei: ${crew.map(f => H.nameOf(f)).join(', ')}. Danach geht jeder von selbst zurück an seine alte Arbeit.</div>`;
  } else {
    // Was kostet es, und was liegt schon bereit?
    const given = h.rode.given, left = H.clearLeft(h), crew = H.clearCrew(h);
    const rows = Object.entries(price.cost).map(([g, n]) => {
      const gone = given[g] || 0, have = gone + Math.min(H.have(h, g), n - gone), ok = have >= n;
      return `<span class="lmcost ${ok ? 'ok' : ''}">${ic(g)}<span class="kbar"><i style="width:${Math.round(100 * have / n)}%"></i><b>${s.num(have)}/${s.num(n)}</b></span>${g === 'taler' ? '<small></small>' : `<small>${gone ? `${gone} beiseite` : ''}</small>`}</span>`;
    }).join('');
    const canGive = h.rank >= CLEAR_RANK && !now && Object.entries(left).some(([g]) => g !== 'taler' && h.res[g] >= 1);
    body = `<div class="lmtext">Das bringt ${H.areaSize(a)} neue Felder, ${H.areaSize(a) * CLEAR_WOOD} Holz und etwas, das bisher niemand gefunden hat.</div>
      <div class="lmcosts">${rows}</div>
      ${canGive ? `<button class="btn small" data-act="hofrodegive">${ic('korb')}Waren beiseite legen</button><div class="lmtext small">Was beiseite liegt, wird nicht mehr verkauft oder verteilt.</div>` : ''}
      <div class="lmtext">${price.folk} Leute sind dafür <b>${price.days} Tage</b> weg.${!block && crew.length ? ` Mit gehen: ${crew.map(f => H.nameOf(f)).join(', ')}.` : ''}</div>
      ${block ? `<div class="fnote bad">${ic('warnung')}<span>${block}</span></div>` : ''}`;
  }
  s.hud.openModal(`
    ${head('Wald roden', 'beil')}
    <div class="landwin">
      <div class="lmap">${img(mapUrl(h))}${spots}</div>
      <div class="lminfo"><div class="lmname">${ic(done ? 'haken' : 'beil')}<b>${a.name}</b><small>${h.rode.done.length} von ${AREAS.length} gerodet</small></div>${body}</div>
    </div>
    <div class="mbtns">${plankBtn('hofclose', 64, 22, block || done ? 'royal' : 'wood', '<span>Fertig</span>', 81)}${block || done ? '' : plankBtn('hofrodego', 84, 22, 'royal', `${ic('beil')}<span>Jetzt roden</span>`, 82)}</div>`, 'hofl');
  if (again && st) document.getElementById('modal').scrollTop = st;
}

// ---------- Herold: Ein Waldstück ist fertig ----------
export function landNote(s) {
  const h = s.h, n = h.rode.news;
  if (!n) return false;
  h.rode.news = null;
  s.placing = null; s.pick = null; s.open = null; s.sel = null; s.fast = false;
  s.hud.closeModal();
  s.save();
  s.refresh();
  const F = FINDS[n.find], [x, y] = H.unkey(n.at);
  s.app.sfx.play('fanfare');
  s.world.sparkle(x, y);
  s.hud.herald([
    { title: `Der ${areaName(n.id)} ist gerodet!`, icon: 'beil', text: `Deine Leute sind fertig. Dein Tal ist jetzt ${H.openFields(h)} Felder groß.`,
      lines: [n.wood ? `Das gefällte Holz liegt im Vorrat: <span class="hofinl"><b>${n.wood}</b> ${ic('holz')}</span>` : 'Für das gefällte Holz war im Vorrat leider kein Platz mehr.', 'Wer mitgeholfen hat, geht zurück an seine alte Arbeit.'] },
    { title: `Gefunden: ${F.name}`, icon: 'geschenk', text: 'Zwischen den Bäumen stand etwas, das wohl seit hundert Jahren niemand gesehen hat.', html: `<div class="workpic">${img(cardArtUrl(`f_${n.find}`, 64, 52, 'a'))}</div>`, lines: [F.text] },
  ], () => {
    s.last = performance.now();
    // Die Kamera fährt zum Fund
    const P = s.world.G.P, p = s.world.cellPos(x, y), z = s.app.zoom.z, k = s.app.s;
    s.app.cam.to(z, (s.app.w / 2 - (p.x + P / 2) * z) * k, (s.app.h / 2 - (p.y + P / 2) * z) * k, 700);
    s.sel = [x, y];
    s.refresh();
  });
  return true;
}

// ---------- Tafeln neben dem angetippten Feld ----------
export function findPanel(s, k, c) {
  const h = s.h, F = FINDS[c.id], [x, y] = H.unkey(k);
  let more = '';
  if (F.res) { let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = h.grid[H.key(x + a, y + b)]; if (o?.type === 'land' && o.res === F.res) n++; } more = `<div class="pl ${n ? 'good' : 'small'}">${n ? `${n === 1 ? 'Ein Feld' : `${n} Felder`} daneben ${n === 1 ? 'bekommt' : 'bekommen'} +${MINE_PLUS} je Korb.` : 'Daneben (auch schräg) ist noch kein passendes Feld.'}</div>`; }
  if (c.id === 'turm') {
    if (c.fix) return [F.name, '<div class="pl good">Der Turm steht wieder. Räuber stehlen nur noch halb so viel.</div>'];
    return [F.name, `<div class="pl">${F.text}</div><div class="pc">${s.costHtml(TOWER_COST)}</div><button class="btn small blue" data-act="hoffix" ${H.canPay(h, TOWER_COST) ? '' : 'disabled'}>${ic('hammer')}Reparieren</button>`];
  }
  return [F.name, `<div class="pl">${F.text}</div>${more}`];
}
export const dekoPanel = (s, c) => [DEKO[c.id].name, `<div class="pl">${DEKO[c.id].text}</div><div class="pl">Wer direkt daneben arbeitet, ist <b>${DEKO_TEMPO} %</b> schneller.</div>`];

// ---------- Knöpfe ----------
export function landAction(s, act, d) {
  const h = s.h, { sfx } = s.app;
  switch (act) {
    case 'hofland': if (!s.ending && !s.hud.heraldOpen()) landModal(s, d?.id); return true;
    case 'hofarea': sfx.play('click'); landModal(s, d.id); return true;
    case 'hofrodegive': {
      const got = H.clearGive(h);
      sfx.play(got ? 'collect' : 'nope');
      if (got) s.hud.toast(`Beiseite gelegt: ${Object.entries(got).map(([g, n]) => `${n} ${RES_NAME[g]}`).join(', ')}`);
      s.updateBar(); s.save(); landModal(s);
      return true;
    }
    case 'hofrodego': {
      const err = H.startClear(h, s.area);
      if (err) { sfx.play('nope'); s.hud.toast(err); landModal(s); return true; }
      sfx.play('build');
      s.sel = null;
      s.refresh(); s.save();
      s.hud.toast(`Auf geht's in den <b>${areaName(s.area)}</b>! In ${days(H.clearDays(h))} ist der Wald weg.`);
      landModal(s);
      return true;
    }
    case 'hoffix': {
      const k = H.key(...s.sel), err = H.fixTower(h, k);
      if (err) { sfx.play('nope'); s.hud.toast(err); return true; }
      s.app.placeFx(k, s.cellArt(h.grid[k]), { sound: 'city', cheer: true });
      s.refresh(); s.save();
      return true;
    }
    default: return false;
  }
}
// Hinweis im Laden: So weit ist das Roden
export const landShopLine = h => (h.rode.now ? `Gerade: ${areaName(h.rode.now.id)}, noch ${days(H.clearDays(h))}` : h.rode.done.length >= AREAS.length ? 'Alles ist gerodet' : h.rank < CLEAR_RANK ? `Ab dem Rang ${RANKS[CLEAR_RANK].name}` : `${h.rode.done.length} von ${AREAS.length} gerodet`);
