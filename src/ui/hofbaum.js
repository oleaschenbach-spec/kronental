// Fürstenhof: das Fenster mit dem Forschungsbaum. Links der Baum zum Wischen (sechs Äste, fünf Reihen), daneben
// (im Hochformat darunter) die Erklärung zum angetippten Eintrag mit Weggabelung, Chronik und Knopf.
// Regeln: src/logic/hofbaum.js, Daten: NODES, FORKS, CHRONIK in src/data/hof.js. s = der Bildschirm (src/ui/hof.js)
import * as H from '../logic/hof.js';
import {
  NODES, BRANCHES, ROWS, RANKS, FORKS, FORK_NAME, CHRONIK, nodeOf, RECIPES, RES_NAME, LAND_ALT, LAND_NAME, shopItem, GOAL_WISSEN, RANK_WISSEN, BOOK_WISSEN, GLASSES_WISSEN, PAPER_WISSEN,
  LAUTEN, LAUTEN_DAYS, BOOT_WALK, BOOT_DAYS, MET_BEER, EVENING,
} from '../data/hof.js';
import { cardArtUrl } from './uiart.js';
import { ic, img, head, plankBtn } from './hud.js';
import { calm } from './feel.js';

const LAND_KIND = { lehm: 'huegel', wolle: 'weide', erz: 'gebirge', gold: 'gold' };
const ICON = {
  muehle: 'mehl', baeckerei: 'brot', brauhaus: 'bier', kaeserei: 'kaese', wirtshaus: 'leute', raeucherei: 'raeucher', saegewerk: 'bretter', tischlerei: 'moebel', koehlerei: 'kohle',
  kerzenzieherei: 'kerzen', land_wolle: 'wolle', weberei: 'tuch', schneiderei: 'kleider', papiermuehle: 'papier', land_lehm: 'lehm', ziegelei: 'ziegel', toepferei: 'geschirr', bauhof: 'baustoff',
  glashuette: 'glas', land_erz: 'erz', giesserei: 'eisen', land_gold: 'gold', schmiede: 'eisenw', goldschmiede: 'schmuck', muenze: 'taler', uhrmacher: 'standuhr', lager: 'waren',
  schreibstube: 'buch', denkmal: 'krone', chronik: 'feder', fluss: 'floss', hammerwerk: 'stahlw', oelmuehle: 'oel',
};
const iconOf = id => ICON[id] || id;
// Wozu ist die neue Ware gut?
export const GOOD = {
  kerzen: `Eine Kerze je Arbeiter und Abend, dann arbeitet die Werkstatt bis ${EVENING / 60 + 6} Uhr. Die teuersten Waren sind zuerst dran.`,
  papier: `Die Schreibstube braucht jede Nacht ein Blatt je Stufe und schreibt damit doppelt so viel auf (${PAPER_WISSEN} Wissen mehr je Blatt).`,
  lebkuchen: 'Genau das Richtige für den Wintermarkt. Im Winter zahlt auch der Markt anderthalbmal so viel dafür.',
  met: `Zählt im Wirtshaus wie ${MET_BEER} Bier, es braucht also nur halb so viele Krüge.`,
  pastete: 'Feines Essen für die Feste im Jahr und zum Verkaufen.',
  laterne: `Ein Träger mit Laterne läuft bis ${EVENING / 60 + 6} Uhr weiter. Sie hält für immer.`,
  laute: `Mit ${LAUTEN} Lauten beim Fest hält die gute Laune ${LAUTEN_DAYS} Tage länger.`,
  leinen: 'Feiner Stoff aus Flachs. Daraus werden später Papier und Lauten.',
  stiefel: `Wer sie trägt, läuft ${BOOT_WALK} % schneller und wird nie krank. Ein Paar hält ${BOOT_DAYS} Tage.`,
  buecher: `Jeden Tag ein Buch lesen bringt ${BOOK_WISSEN} Wissen. Oder du verkaufst sie.`,
  brille: `Mit Brillen schreibt die Schreibstube jede Nacht mehr Wissen auf (${GLASSES_WISSEN} je Brille). Sie halten für immer.`,
};
const makerOf = g => { for (const [id, list] of Object.entries(RECIPES)) { const r = list.find(q => q.out === g); if (r) return { id, r }; } return null; };
const altFor = id => Object.entries(LAND_ALT).find(([, a]) => a.need === id);

// ---------- Maße (in Pixeln der Oberfläche) ----------
const CW = 50, CH = 55, BH = 43, LEFT = 24, TOP = 13;   // Feld, Höhe einer Karte, Rand mit den Rängen, Kopfzeile
const START = {};
BRANCHES.reduce((n, [id, , , cols]) => { START[id] = n; return n + cols; }, 0);
const COLS = BRANCHES.reduce((n, b) => n + b[3], 0), WIDTH = LEFT + COLS * CW + 2, HEIGHT = TOP + ROWS.length * CH + 2;
const colOf = n => START[n.ast] + n.x, xOf = n => LEFT + colOf(n) * CW + 2, yOf = n => TOP + n.row * CH + 3;

const costOf = (h, n) => { const c = H.nodeCost(h, n); return c.wissen ? [c.wissen, 'buch'] : [c.taler, 'taler']; };
const stateOf = (h, n) => (n.id !== 'chronik' && H.known(h, n.id) ? 'done' : H.nodeBlock(h, n.id) ? 'lock' : H.nodeReady(h, n) || (n.id === 'chronik' && h.wissen >= H.nodeCost(h, n).wissen) ? 'ready' : 'open');

// Verbindungslinien: unter dem Vorgänger nach unten, dann zur Seite, dann zur Karte
function lines(h) {
  return NODES.filter(n => n.pre).map(n => {
    const p = nodeOf(n.pre), x0 = xOf(p) + 23, y0 = yOf(p) + BH, x1 = xOf(n) + 23, y1 = yOf(n), m = y0 + 9, on = H.known(h, p.id) ? 'on' : '';
    const seg = (x, y, w, t) => `<i class="tl ${on}" style="left:${x}px;top:${y}px;width:${w}px;height:${t}px"></i>`;
    return x0 === x1 ? seg(x0 - 1, y0, 2, y1 - y0) : seg(x0 - 1, y0, 2, m - y0) + seg(Math.min(x0, x1) - 1, m - 2, Math.abs(x1 - x0) + 2, 2) + seg(x1 - 1, m - 2, 2, y1 - m + 2);
  }).join('');
}
function card(s, n) {
  const h = s.h, st = stateOf(h, n), fork = FORKS[n.id], pick = h.wahl?.[n.id], [c, ci] = costOf(h, n);
  const pics = !fork ? ic(iconOf(n.id)) : pick !== undefined ? ic(fork[pick].icon) : `${ic(fork[0].icon)}<em>oder</em>${ic(fork[1].icon)}`;
  const name = fork ? (pick !== undefined ? fork[pick].name : FORK_NAME[n.id]) : n.id === 'chronik' ? (h.chronik?.n ? `Chronik ${h.chronik.n}` : 'Chronik') : H.nodeName(n.id);
  const plus = st === 'done' ? [] : n.plus.filter(p => !H.known(h, p));
  return `<button class="tn2 ${st} ${fork ? 'fork' : n.id === 'chronik' ? 'kap' : n.wissen ? 'neu' : ''} ${s.tsel === n.id ? 'sel' : ''}" style="left:${xOf(n)}px;top:${yOf(n)}px" data-act="hoftsel" data-id="${n.id}">
    <span class="ti ${fork && pick === undefined ? 'two' : ''}">${pics}</span><b class="${name.length > 10 && !name.includes(' ') ? 'lg' : ''}">${name}</b>${plus.length ? `<span class="tp">+${plus.map(p => ic(iconOf(p))).join('')}</span>` : ''}
    ${st === 'done' ? `<i class="tok">${ic('haken')}</i>` : `<i class="tc">${c}${ic(ci)}</i>`}</button>`;
}

// ---------- Erklärung ----------
const wealthRow = h => `<div class="thave"><span>${ic('buch')}<b>${h.wissen || 0}</b><small>Wissen</small></span><span>${ic('taler')}<b>${h.taler < 1e5 ? Math.floor(h.taler) : `${Math.floor(h.taler / 1000)} Tsd`}</b></span></div>`;
function intro(s) {
  const h = s.h, ready = H.readyNodes(h), night = H.wissenNight(h), list = ready.slice(0, 4);
  return `<div class="tbox"><b class="tt">${ready.length ? 'Das geht jetzt' : 'Forschen'}</b>
      ${list.map(n => { const [c, ci] = costOf(h, n); return `<button class="tgo" data-act="hoftsel" data-id="${n.id}" data-go="1">${ic(FORKS[n.id] ? FORKS[n.id][0].icon : iconOf(n.id))}<span>${FORKS[n.id] ? `Wahl: ${FORK_NAME[n.id]}` : H.nodeName(n.id)}</span><i>${c}${ic(ci, 'inl')}</i></button>`; }).join('')}
      ${ready.length > 4 ? `<small>und ${ready.length - 4} weitere</small>` : ''}
      <p>${ready.length ? 'Tippe etwas an, dann liest du hier mehr dazu.' : 'Tippe eine Karte an, dann liest du hier, was sie bringt und was noch fehlt.'}</p>
      <p><i class="tsw fork"></i> Weggabelung: Du bekommst nur eins von beiden.</p><p><i class="tsw neu"></i> Neue Ware oder Werkstatt.</p></div>
    <div class="tbox"><b class="tt">So bekommst du Wissen</b><ul>
      <li>Jedes Ziel: <b>${GOAL_WISSEN}</b></li><li>Jeder neue Rang: <b>${RANK_WISSEN}</b></li>
      <li>Schreibstube: <b>${night.n ? `${night.n} jede Nacht` : 'jede Nacht etwas'}</b></li><li>Feste mit zwei Sternen</li><li>Bücher lesen: <b>${BOOK_WISSEN}</b></li></ul></div>`;
}
// Was fehlt noch? Haken und Kreuze
function needs(h, n) {
  const pre = [n.pre, ...n.plus].filter(Boolean), out = [];
  if (n.rank) out.push([h.rank >= n.rank, `Rang ${RANKS[n.rank].name}`, 'krone']);
  for (const p of pre) out.push([H.known(h, p), H.nodeName(p), FORKS[p] ? FORKS[p][0].icon : iconOf(p), p]);
  const need = shopItem(n.id)?.need || 0;
  if (n.row <= 1 && need > h.earned) out.push([false, `${need} verdiente Taler`, 'taler']);
  return out.length ? `<div class="tneed">${out.map(([ok, t, i, id]) => `<${id ? `button data-act="hoftsel" data-id="${id}" data-go="1"` : 'span'} class="${ok ? 'ok' : 'no'}">${ic(i)}${t}${ok ? ic('haken', 'inl') : ''}</${id ? 'button' : 'span'}>`).join('')}</div>` : '';
}
function detail(s) {
  const h = s.h, n = s.tsel && nodeOf(s.tsel);
  if (!n) return [intro(s), ''];
  const fork = FORKS[n.id], st = stateOf(h, n), block = H.nodeBlock(h, n.id), [c, ci] = costOf(h, n), rich = ci === 'buch' ? (h.wissen || 0) >= c : h.taler >= c;
  const price = `<span class="tpr">${c}${ic(ci, 'inl')}</span>`, top = (name, icon, sub) => `<div class="thd">${ic(icon)}<span><b>${name}</b><small>${sub}</small></span><button data-act="hoftsel" data-id="">×</button></div>`;
  if (fork || n.id === 'chronik') {
    const pick = h.wahl?.[n.id], opts = fork ? fork.map((o, i) => [i, o, pick === i]) : Object.entries(CHRONIK).map(([i, o]) => [i, { ...o, text: o.text + (h.chronik?.[i] ? ` Schon ${h.chronik[i]}-mal ausgesucht.` : '') }, false]);
    return [`<div class="tbox full">${fork ? top(FORK_NAME[n.id], fork[pick ?? 0].icon, pick === undefined ? 'Weggabelung: Du bekommst eins von beiden.' : `Umentscheiden kostet noch einmal ${price}.`)
      : top(`Chronik, Kapitel ${(h.chronik?.n || 0) + 1}`, 'feder', `Schreib die Geschichte deines Tals weiter. Kostet ${price}, jedes Kapitel etwas mehr.`)}${st === 'done' ? '' : needs(h, n)}</div>
      ${opts.map(([i, o, own]) => { const sure = s.tsure === `${n.id}${i}`; return `<div class="tbox topt ${own ? 'on' : ''}"><b class="tt">${ic(o.icon)}${o.name}</b><p>${o.text}</p>
        ${own ? `<span class="tyes">${ic('haken')}Das hast du gewählt</span>` : `<button class="btn small ${pick === undefined ? 'blue' : ''}" data-act="hofresearch" data-id="${n.id}" data-pick="${i}" ${block || !rich ? 'disabled' : ''}>${sure ? 'Wirklich? Ja, wechseln' : pick === undefined ? `Das nehmen ${price}` : `Wechseln ${price}`}</button>`}</div>`; }).join('')}
`, !block && !rich && st !== 'done' ? `<div class="tbox tact">Dir fehlen noch <b>${c - (h.wissen || 0)}</b> Wissen.</div>` : ''];
  }
  const it = shopItem(n.id), make = it ? null : makerOf(n.id), alt = altFor(n.id), art = it ? (it.kind === 'land' ? LAND_KIND[it.res] : it.card || it.kind) : make?.id;
  const goods = it && RECIPES[n.id] ? [...new Set(RECIPES[n.id].map(r => r.out))].filter(g => g !== 'taler' && !nodeOf(g)) : [];
  const text = it ? it.text : GOOD[n.id];
  return [`<div class="tbox full">${top(H.nodeName(n.id), iconOf(n.id), it ? (it.kind === 'land' ? 'Landschaft' : RECIPES[n.id] ? 'Werkstatt' : it.card ? 'Gebäude' : 'Am Wasser') : `Neue Ware aus: ${shopItem(make.id).name}, Stufe ${make.r.lvl || 1}`)}
      <div class="tpic">${img(cardArtUrl(art, 90, 40, 'a'))}</div>
      <p>${text}</p>
      ${goods.length ? `<div class="tgoods">${goods.map(g => `<span>${ic(g)}${RES_NAME[g]}</span>`).join('')}</div>` : ''}
      ${make ? `<p class="trec">${Object.entries(make.r.in).map(([g, m]) => `${m}${ic(g, 'inl')}`).join(' + ')} <b>→ ${make.r.n}</b>${ic(n.id, 'inl')}</p>` : ''}
      ${alt ? `<p>${ic(alt[1].good, 'inl')} Dazu: ${LAND_NAME[alt[0]]} kann danach auch <b>${RES_NAME[alt[1].good]}</b> liefern. Tippe das Feld an, um umzuschalten.</p>` : ''}
      ${st === 'done' ? '' : needs(h, n)}</div>`,
  `<div class="tbox tact">${st === 'done' ? `<span class="tyes">${ic('haken')}Schon erforscht</span>${it ? `<button class="btn small" data-act="hofshopat" data-t="${it.tab}">${ic('laden')}Zum Laden</button>` : `<button class="btn small" data-act="hofware" data-g="${n.id}">${ic('waren')}Im Warenbuch</button>`}`
    : `${block ? '' : !rich ? `Dir fehlen noch <b>${Math.ceil(c - (ci === 'buch' ? h.wissen || 0 : h.taler))}</b> ${ci === 'buch' ? 'Wissen' : 'Taler'}.` : it ? 'Danach kannst du es im Laden kaufen.' : ''}<button class="btn small blue" data-act="hofresearch" data-id="${n.id}" ${block || !rich ? 'disabled' : ''}>Erforschen ${price}</button>`}</div>`];
}

// ---------- Fenster ----------
export function treeModal(s, go = null) {
  const h = s.h, fresh = s.open !== 'tree';
  s.open = 'tree';
  if (fresh) s.tsure = null;
  const tall = s.app.h > s.app.w * 1.15;
  const tabs = BRANCHES.map(([id, name, icon]) => { const r = H.readyNodes(h).some(n => n.ast === id); return `<button class="btn tiny" data-act="hoftast" data-a="${id}">${ic(icon)}<span>${name}</span>${r ? '<i class="tdot"></i>' : ''}</button>`; }).join('');
  const heads = BRANCHES.map(([id, name, , cols]) => `<div class="th2" style="left:${LEFT + START[id] * CW}px;width:${cols * CW}px">${name}</div>`).join('');
  const rows = ROWS.map(([name, rank], i) => `<div class="tr2 ${h.rank >= rank ? '' : 'zu'} ${i % 2 ? 'alt' : ''}" style="top:${TOP + i * CH}px;height:${CH}px;width:${WIDTH}px"><span>${name}</span></div>`).join('');
  const [text, act] = detail(s);
  s.hud.openModal(`
    ${head('Forschungsbaum', 'buch')}
    <div class="tabs2">${tabs}</div>
    <div class="twrap ${tall ? 'hoch' : ''}">
      <div class="tree2" id="hoftreebox"><div class="tmap" style="width:${WIDTH}px;height:${HEIGHT}px">${rows}<div class="tbar" style="width:${WIDTH}px">${heads}</div>${lines(h)}${NODES.map(n => card(s, n)).join('')}</div></div>
      <div class="tside">${wealthRow(h)}<div class="tinfo">${text}</div>${act}
        <div class="mbtns">${plankBtn('hofshop', 59, 22, 'wood', `${ic('laden')}<span>Laden</span>`, 64)}${plankBtn('hofclose', 59, 22, 'royal', '<span>Fertig</span>', 65)}</div></div>
    </div>`, 'hoft');
  const box = document.getElementById('hoftreebox');
  if (!box) return;
  if (fresh) { const p = s.tpos; if (p && !go) { box.scrollLeft = p[0]; box.scrollTop = p[1]; } box.onscroll = () => { s.tpos = [box.scrollLeft, box.scrollTop]; }; }
  const n = nodeOf(go || '');
  if (n) show(box, xOf(n) - (box.clientWidth - 46 + LEFT) / 2, yOf(n) - (box.clientHeight - BH) / 2, !fresh);
}
function show(box, left, top, glide) { const o = { left: Math.max(0, left), top: Math.max(0, top) }; if (glide && !calm()) box.scrollTo({ ...o, behavior: 'smooth' }); else { box.scrollLeft = o.left; box.scrollTop = o.top; } }

// ---------- Knöpfe (true = erledigt) ----------
export function treeAction(s, act, d) {
  const h = s.h, sfx = s.app.sfx, hud = s.hud;
  switch (act) {
    case 'hoftree': if (s.ending || hud.heraldOpen()) return true; if (d.id) s.tsel = d.id; else if (s.open !== 'tree') s.tsel = null; treeModal(s, d.id || null); return true;
    case 'hoftsel': sfx.play('click'); s.tsel = d.id && s.tsel !== d.id ? d.id : null; s.tsure = null; treeModal(s, d.go && s.tsel ? s.tsel : null); document.querySelector('#modal .tinfo')?.scrollTo(0, 0); return true;
    case 'hoftast': { const box = document.getElementById('hoftreebox'); sfx.play('click'); if (box) show(box, START[d.a] * CW, box.scrollTop, true); return true; }
    case 'hofresearch': {
      // Umentscheiden erst beim zweiten Tippen
      if (FORKS[d.id] && h.wahl?.[d.id] !== undefined && s.tsure !== d.id + d.pick) { s.tsure = d.id + d.pick; sfx.play('click'); treeModal(s); return true; }
      const err = H.research(h, d.id, d.pick === undefined ? null : FORKS[d.id] ? +d.pick : d.pick);
      s.tsure = null;
      if (err) { sfx.play('nope'); hud.toast(err); treeModal(s); return true; }
      sfx.play('fanfare');
      const it = shopItem(d.id);
      hud.toast(FORKS[d.id] ? `<b>${FORKS[d.id][d.pick].name}</b> gilt ab sofort!` : d.id === 'chronik' ? `Kapitel ${h.chronik.n} ist geschrieben: <b>${CHRONIK[d.pick].name}</b>.` : it ? `<b>${it.name}</b> ist jetzt im Laden!` : `<b>${H.nodeName(d.id)}</b> ist erforscht!`);
      s.save(); s.refresh();
      const done = H.checkGoal(h);
      if (done) s.goalDone(done);
      treeModal(s);
      return true;
    }
    default: return false;
  }
}
