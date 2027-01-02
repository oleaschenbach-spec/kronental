// Fürstenhof: Werkstatt einstellen (Produktionsliste, Anbau, Güte) und das Warenbuch mit den Ketten.
// Gehört zu HofScreen (src/ui/hof.js), s = der Bildschirm. Regeln stehen in src/logic/hof.js.
import * as H from '../logic/hof.js';
import {
  RES, RES_NAME, RECIPES, LAND_NAME, LAND_ALT, CHAINS, PRICE, ADDONS, ADD_FROM, ADD_COST, GUETE_NAME, GUETE_DAYS, TOOLS, TOOL_DAYS, FOOD_NEED, FOOD_NAME, SHOP, shopItem, ALL, nameFor,
  RANKS, MEISTER, SCHATZ_CAP, SEIFE_FOR, SCHATZ_MAX, KIND_MANY,
} from '../data/hof.js';
import { ic, img, head, plankBtn } from './hud.js';
import { starUrl } from './minigame.js';
import { GOOD } from './hofbaum.js';
import { graphHtml, wareGraph, graphSet } from './hofgraph.js';

const short = n => String(Math.round(n));
// Güte als drei kleine Sterne
export const gueteHtml = q => `<span class="stars">${[0, 1, 2].map(i => img(starUrl(i < H.gueteStars(q)), 'st')).join('')}</span>`;
export const recipeLine = (c, r) => `${Object.entries(H.needOf(c, r)).map(([g, n]) => `${n}${ic(g, 'inl')}`).join(' + ')} <b>→ ${r.n * H.mult(c, r)}</b>${ic(r.out, 'inl')}`;

// Zustand in Worten: [Farbe, kurz]
const STATE = {
  gut: ['ok', 'läuft'], dran: ['ok', 'kommt dran'], genug: ['ok', 'genug da'], voll: ['mid', 'Vorrat voll'], ruht: ['mid', 'Winterruhe'],
  leute: ['bad', 'niemand da'], zutat: ['bad', 'Zutat fehlt'], aus: ['off', 'aus'], stufe: ['off', 'Stufe fehlt'], ort: ['off', 'fehlt noch'], forschung: ['off', 'gesperrt'], rang: ['off', 'Rang fehlt'], fertig: ['ok', 'geschafft'],
};
const chip = (h, w) => { const [cls, t] = STATE[w.state]; return `<i class="wst ${cls}">${w.state === 'zutat' ? `braucht ${RES_NAME[w.miss]}` : t}</i>`; };

// Warum ist ein Rezept noch gesperrt? (Stufe der Werkstatt, Rang des Spielers)
const lockText = (h, c, r) => {
  const a = [c.lvl < (r.lvl || 1) && `Stufe ${r.lvl}`, h.rank < (r.rank || 0) && `dem Rang ${RANKS[r.rank].name}`].filter(Boolean).join(' und '), t = r.tech && !H.known(h, r.out);
  return a ? `Ab ${a}${t ? ', erst erforschen' : ''}` : 'Erst im Forschungsbaum freischalten';
};

// ---------- Werkstatt einstellen ----------
export function werkModal(s, k = s.werkAt) {
  const h = s.h, c = h.grid[k];
  if (!H.isShop(c)) return;
  s.open = 'werk'; s.werkAt = k;
  const list = H.planOf(c), it = shopItem(c.id), pts = H.pointsAt(h, k), n = H.workersAt(h, k).length, on = H.active(c);
  let nr = 0;
  const rows = list.map(p => {
    const r = H.recipesOf(h, c.id)[p.i], open = H.recipeOpen(c, p.i, h), coin = r.out === 'taler', act = p.on && open;
    if (!open) return `<div class="wprow lock"><span class="wn"></span>${ic(r.out)}<span class="wpt"><b>${RES_NAME[r.out]}</b><small>${lockText(h, c, r)}: ${Object.entries(r.in).map(([g, m]) => `${m}${ic(g, 'inl')}`).join(' + ')} → ${r.n}${ic(r.out, 'inl')}</small></span></div>`;
    // Ein Meisterwerk, das schon fertig ist
    if (H.workDone(h, r)) return `<div class="wprow"><span class="wn"></span><button class="wi" data-act="hofware" data-g="${r.out}">${ic(r.out)}</button><span class="wpt"><b>${RES_NAME[r.out]}<i class="wst ok">geschafft</i></b><small>Dieses Meisterwerk gibt es nur einmal.</small></span></div>`;
    nr += act ? 1 : 0;
    const q = H.gueteParts(h, c, r, pts).all, st = coin ? '' : act ? chip(h, H.enough(h, c, p) ? { state: 'genug' } : H.wareState(h, r.out)) : '';
    return `<div class="wprow ${act ? 'on' : ''}"><span class="wn">${act ? `${nr}.` : ''}</span>
      <button class="wi" ${coin ? 'disabled' : `data-act="hofware" data-g="${r.out}"`}>${ic(r.out)}</button>
      <span class="wpt"><b>${coin ? 'Taler prägen' : RES_NAME[r.out]}${st}</b><small>${recipeLine(c, r)}${coin ? '' : ` · da: ${h.res[r.out]}`}</small></span>
      ${coin ? '' : `<span class="wq" title="Güte">${gueteHtml(q)}<small>${H.gueteName(q)}</small></span>
      ${r.one ? '<span class="wl"><span><small>Meisterwerk</small><b>nur 1-mal</b></span></span>' : `<span class="wl"><button class="btn tiny" data-act="hofplan" data-f="limit" data-i="${p.i}" data-d="-1">−</button><span><small>${p.max ? 'höchstens' : 'ohne'}</small><b>${p.max || 'Grenze'}</b></span><button class="btn tiny" data-act="hofplan" data-f="limit" data-i="${p.i}" data-d="1">+</button></span>`}`}
      <span class="wb">${list.length > 1 ? `<button class="btn tiny ${p.on ? 'blue' : ''}" data-act="hofplan" data-f="on" data-i="${p.i}">${p.on ? 'An' : 'Aus'}</button><button class="btn tiny" data-act="hofplan" data-f="up" data-i="${p.i}" ${list.indexOf(p) > 0 ? '' : 'disabled'}>Hoch</button>` : ''}</span></div>`;
  }).join('');
  // Güte des obersten Rezepts erklären
  const top = on[0] && H.recipesOf(h, c.id)[on[0].i], g = top && top.out !== 'taler' ? H.gueteParts(h, c, top, pts) : null;
  const part = (name, v, icon) => `<span class="${v ? '' : 'nil'}">${ic(icon)}${name} <b>+${short(v)}</b></span>`;
  const hasIn = top && Object.keys(top.in).some(z => RECIPES_GOODS.has(z));
  const guete = g ? `<div class="fsec">Güte: ${RES_NAME[top.out]} <small>${H.gueteName(g.all)}, ${short(g.all)} von 100 Punkten, der Markt zahlt ${short(g.all / 2)} % mehr</small></div>
    <div class="wguete"><span class="gbar"><u style="width:${g.all}%"></u>${GUETE_NAME.slice(1).map(([m]) => `<i style="left:${m}%"></i>`).join('')}</span>
      <div>${part(n ? `Können der ${KIND_MANY[H.kindAt(c)]}` : 'Können (noch niemand hier)', g.skill, `job_${H.kindAt(c)}`)}${hasIn ? part('Gute Zutaten', g.inp, Object.keys(top.in).find(z => RECIPES_GOODS.has(z))) : ''}${part('Meisterstube', g.add, 'meister')}${g.zunft ? part('Zünfte', g.zunft, 'krone') : ''}${g.fork ? part('Feine Glasur', g.fork, 'fein') : ''}</div></div>` : '';
  const adds = c.lvl < ADD_FROM ? `<div class="wadd lock">${ic('hammer')}<span>Ab <b>Stufe ${ADD_FROM}</b> bekommt diese Werkstatt einen Anbau: ${Object.values(ADDONS).map(a => a.name).join(', ')}. Du musst dich für einen entscheiden.</span></div>`
    : `<div class="wadds">${Object.entries(ADDONS).map(([id, a]) => {
      const own = c.add === id, err = own ? null : H.addBlock(h, k, id);
      return `<div class="wadd ${own ? 'on' : ''}">${ic(id)}<span><b>${a.name}</b><small>${a.text}</small></span>${own ? `<b class="ok">${ic('haken')}Steht</b>` : `<button class="btn tiny ${c.add ? '' : 'blue'}" data-act="hofaddon" data-id="${id}" ${err ? 'disabled' : ''}>${c.add ? 'Tauschen' : 'Bauen'}</button>`}</div>`;
    }).join('')}</div><div class="phint">Ein Anbau kostet ${Object.entries(ADD_COST).map(([g2, m]) => `${m} ${ic(g2, 'inl')}`).join(' und ')} (du hast ${s.num(h.taler)} und ${h.res.raedchen}). Wechseln kostet noch einmal so viel.</div>`;
  const st = document.getElementById('modal')?.scrollTop || 0;
  s.hud.openModal(`
    ${head(`${it.name} · Stufe ${c.lvl}`, top && top.out !== 'taler' ? top.out : 'arbeiter')}
    <div class="fsec">Was wird gemacht? <small>${list.length > 1 ? 'Es zählt von oben nach unten: das Erste, was an ist, gebraucht wird und wofür die Zutaten da sind.' : 'Mit einer Grenze macht die Werkstatt Pause, sobald genug im Vorrat liegt.'}</small></div>
    <div class="wprows">${rows}</div>
    ${guete}
    <div class="fsec">Anbau <small>${c.add ? `Hier steht: ${ADDONS[c.add].name}` : c.lvl < ADD_FROM ? '' : 'Such dir einen aus'}</small></div>
    ${adds}
    <div class="mbtns">${plankBtn('hofwaren', 84, 22, 'wood', `${ic('waren')}<span>Warenbuch</span>`, 71)}${plankBtn('hofclose', 64, 22, 'royal', '<span>Fertig</span>', 72)}</div>`, 'hofl');
  if (st) document.getElementById('modal').scrollTop = st;
}
const RECIPES_GOODS = new Set(Object.values(RECIPES).flat().map(r => r.out));

// ---------- Warenbuch ----------
// Ist diese Ware schon bekannt? (sonst grau, damit man sieht, was es noch gibt)
const known = (h, g) => h.made[g] > 0 || h.res[g] > 0 || !['forschung', 'rang'].includes(H.wareState(h, g).state);
export function warenModal(s) {
  const h = s.h, cap = H.cap(h);
  s.open = 'waren'; s.ware = null;
  const tile = g => {
    const w = H.wareState(h, g), [cls] = STATE[w.state], f = Math.min(1, h.res[g] / cap), q = H.gueteOf(h, g), ok = known(h, g);
    return `<button class="wtile ${cls} ${ok ? '' : 'lock'}" data-act="hofware" data-g="${g}">${ic(g)}<b>${s.num(h.res[g])}</b>
      <small class="nm ${RES_NAME[g].length > 14 ? 'lg xl' : RES_NAME[g].length > 11 ? 'lg' : ''}">${RES_NAME[g]}</small>
      <small class="io">${w.made ? `<i class="p">+${s.num(w.made)}</i>` : ''}${w.used ? `<i class="m">−${s.num(w.used)}</i>` : ''}${!w.made && !w.used ? '&nbsp;' : ''}</small>
      ${H.gueteStars(q) ? gueteHtml(q) : ''}<span class="fill"><u style="width:${Math.round(f * 100)}%"></u></span><i class="dot"></i></button>`;
  };
  const rows = CHAINS.map(([, name, list]) => `<div class="wchain"><div class="wcn">${name}</div><div class="wtiles">${list.map(tile).join('')}</div></div>`).join('');
  // Die drei wichtigsten Hinweise: Rezepte, die an sind, aber stehen
  const stuck = Object.entries(h.grid).filter(([, c]) => H.isShop(c)).flatMap(([, c]) => H.todo(h, c).slice(0, 1).map(p => RECIPES[c.id][p.i].out)).filter(g => g !== 'taler');
  const seen = new Set(), hints = [];
  for (const g of new Set(stuck)) {
    const b = H.bottleneck(h, g);
    if (!b || seen.has(b.g)) continue;
    seen.add(b.g); hints.push(`<button class="whint" data-act="hofware" data-g="${g}">${ic(g)}<span>${RES_NAME[g]}: ${hintText(h, b, g)}</span>${ic('pfeil')}</button>`);
    if (hints.length === 3) break;
  }
  const st = s.lastWaren || 0;
  s.hud.openModal(`
    ${head('Warenbuch', 'waren')}
    ${graphHtml(s)}
    ${hints.length ? `<div class="fsec">Hier hakt es gerade</div><div class="whints">${hints.join('')}</div>` : ''}
    <div class="fsec">Alle Waren <small>Tippe eine an, dann siehst du ihren Graphen und ihre Kette.</small></div>
    <div class="wchains">${rows}</div>
    <div class="phint">Grün und rot steht da, was gestern dazukam und verbraucht wurde. Punkt: <i class="wst ok">läuft</i> <i class="wst bad">es fehlt etwas</i> <i class="wst off">machst du nicht</i></div>
    <div class="mbtns">${plankBtn('hofclose', 64, 22, 'royal', '<span>Fertig</span>', 73)}</div>`, 'hofl');
  if (st) document.getElementById('modal').scrollTop = st;
}

const shopName = id => shopItem(id).name;
// Was ist zu tun? (b = Engpass aus der Logik, g = die Ware, um die es geht)
function hintText(h, b, g) {
  const n = RES_NAME[b.g], self = b.g === g, wo = b.shop ? shopName(b.shop) : LAND_NAME[b.land];
  switch (b.state) {
    case 'forschung': return `Dafür brauchst du „${H.nodeName(b.miss)}“ aus dem Forschungsbaum.`;
    case 'rang': return `${self ? 'Das' : n} gibt es erst ab dem Rang ${RANKS[b.miss].name}. Du bist ${H.rankOf(h).name}.`;
    case 'ort': return `Es fehlt ${b.shop ? 'eine Werkstatt' : 'eine Landschaft'}: ${wo}. Das gibt es im Laden.`;
    case 'stufe': return `${wo} muss erst auf Stufe ${RECIPES[b.shop][b.i].lvl} ausgebaut werden.`;
    case 'aus': return b.shop ? `${self ? 'Das' : `„${n}“`} ist in „${wo}“ gerade ausgeschaltet.` : `Stell eine Landschaft „${wo}“ auf ${n} um (Feld antippen).`;
    case 'leute': return `${self ? 'Hier' : `Bei „${wo}“`} arbeitet niemand${self ? '' : `, deshalb fehlt ${n}`}.`;
    case 'zutat': return `Zu wenig ${RES_NAME[b.miss]}.`;
    case 'ruht': return `${n} gibt es im Winter nicht.`;
    default: return `${n} ist knapp.`;
  }
}
// Knopf passend zum Engpass
function hintBtn(h, b) {
  const at = b.at[0];
  if (b.state === 'forschung') return `<button class="btn tiny blue" data-act="hoftree" data-id="${b.miss}">Zum Forschungsbaum</button>`;
  if (b.state === 'rang') return '<button class="btn tiny blue" data-act="hofking">Zum König</button>';
  if (b.state === 'ort') return `<button class="btn tiny blue" data-act="hofshopat" data-t="${SHOP.find(i => (b.shop ? i.id === b.shop : i.id === `land_${b.land}`)).tab}">Zum Laden</button>`;
  if (b.state === 'aus' && b.shop && at) return `<button class="btn tiny blue" data-act="hofwerk" data-k="${at}">Einstellen</button>`;
  const k = at || Object.keys(h.grid).find(q => h.grid[q].type === 'land' && h.grid[q].res === b.land);
  return k ? `<button class="btn tiny blue" data-act="hofshow" data-k="${k}">Im Tal zeigen</button>` : '';
}

// Waren, die man selbst benutzt: Kutsche, Ritterausrüstung, Schatztruhe und Meisterwerke (Stand und Knopf)
function ownHtml(h, g) {
  const n = h.res[g], box = (text, btn = '') => `<div class="fnote own">${ic(g)}<span>${text}</span>${btn}</div>`;
  if (g === 'kutsche') {
    const at = h.folk.filter(f => f.wagen && f.job === 'carry').length, lack = H.ownUse(h, 'kutsche');
    return at || n ? box(`<b>${at}</b> Träger ${at === 1 ? 'fährt' : 'fahren'} mit Kutsche. ${n && lack ? 'Heute Nacht bekommen weitere eine.' : lack ? `${lack} haben noch keine.` : 'Alle Träger sind versorgt, den Rest kannst du verkaufen.'}`) : '';
  }
  if (g === 'ritter') {
    const k = H.knights(h);
    return k || n ? box(`Du hast <b>${k}</b> Ritter. Eine Räuberbande hat gerade <b>${H.bandOf(h)}</b> Leute.`, n >= 1 ? '<button class="btn tiny blue" data-act="hofritter">Zum Ritter schlagen</button>' : '') : '';
  }
  if (g === 'kerzen') {
    const m = h.folk.filter(f => H.wantsLight(h, f)).length;
    return box(h.licht === false ? 'Abends werden gerade keine Kerzen angezündet.' : `Heute Abend brennen <b>${Math.min(m, Math.floor(n))}</b> Kerzen für ${m === 1 ? 'einen Arbeiter' : `${m} Arbeiter`} in den Werkstätten.`, `<button class="btn tiny ${h.licht === false ? 'blue' : ''}" data-act="hoflicht" data-w="1">${h.licht === false ? 'Wieder anzünden' : 'Nicht anzünden'}</button>`);
  }
  if (g === 'laterne' || g === 'stiefel') {
    const who = h.folk.filter(f => (g === 'laterne' ? f.job === 'carry' : f.job)), at = who.filter(f => f[g]).length;
    return at || n ? box(`<b>${at} von ${who.length}</b> ${g === 'laterne' ? 'Trägern haben eine Laterne' : 'Leuten tragen Filzstiefel'}.${n && at < who.length ? ' Heute Nacht werden weitere verteilt.' : ''}`) : '';
  }
  if (g === 'schatz') {
    const k = h.schatz || 0;
    return k || n ? box(`<b>${k} von ${SCHATZ_MAX}</b> Schatztruhen stehen im Vorrat (+${k * SCHATZ_CAP} Platz für jede Ware).`, n >= 1 && k < SCHATZ_MAX ? '<button class="btn tiny blue" data-act="hofschatz">Aufstellen</button>' : '') : '';
  }
  if (MEISTER.includes(g) && n >= 1) return box('<b>Das Meisterwerk ist fertig!</b> Such ihm einen schönen Platz in deinem Tal.', `<button class="btn tiny blue" data-act="hofbuy" data-id="${g}">Aufstellen</button>`);
  return '';
}

// Eine Ware mit ihrer ganzen Kette
export function wareModal(s, g = s.ware) {
  const h = s.h, w = H.chainOf(h, g), q = H.gueteOf(h, g), raw = !w.shop, fixed = raw && (RES.includes(g) || !H.quiet(h));
  s.open = 'waren'; s.ware = g;
  // Kettenbild: links die Rohstoffe, rechts die fertige Ware (Mengen für 1 Stück). Sehr lange Ketten zeigen nur die letzten Schritte, der Rest kommt beim Antippen.
  const sum = {}, amount = n => String(Math.round(n * 10) / 10).replace('.', ','), perOf = t => (t.shop ? H.recipesOf(h, t.shop)[t.i].n : 1);
  const count = (t, n, top) => { if (!t.kids.length && !top) sum[t.g] = (sum[t.g] || 0) + n; return t.kids.reduce((m, z) => m + count(z, n * z.need / perOf(t)), t.kids.length ? 0 : 1); };
  // So viele Schritte passen nebeneinander ins Fenster
  const steps = count(w, 1, true) > 9 ? 3 : 4, depth = t => 1 + Math.max(0, ...t.kids.map(depth)), long = depth(w) > steps;
  const node = (t, n = 1, top = false, deep = 0) => {
    const per = perOf(t), kids = deep >= steps - 1 ? [] : t.kids;
    const [cls] = STATE[t.state];
    const box = `<button class="kn ${cls} ${top ? 'top' : ''}" ${top ? 'disabled' : `data-act="hofware" data-g="${t.g}"`}>${ic(t.g)}<span><b>${top ? RES_NAME[t.g] : `${amount(n)}× ${nameFor(Math.round(n * 10) / 10, t.g)}`}</b><small>${t.shop ? shopName(t.shop) : LAND_NAME[t.land]}</small><span class="ks">${chip(h, t)}<small>${s.num(t.stock)} da</small></span></span></button>`;
    return kids.length ? `<div class="ktr"><div class="kk">${kids.map(z => `<div class="kl">${node(z, n * z.need / per, false, deep + 1)}</div>`).join('')}</div>${box}</div>` : `<div class="ktr">${t.kids.length ? '<i class="kmore">…</i>' : ''}${box}</div>`;
  };
  const b = H.bottleneck(h, g);
  const own = ownHtml(h, g);
  const hint = own && !b && h.res[g] >= 1 ? '' : w.state === 'fertig' ? `<div class="fnote">${ic('haken')}<span>Geschafft! ${h.bought[g] ? 'Es steht in deinem Tal.' : 'Es ist unterwegs in den Vorrat.'}</span></div>` : b ? `<div class="fnote bad">${ic('warnung')}<span>${hintText(h, b, g)}</span>${hintBtn(h, b)}</div>`
    : `<div class="fnote">${ic('haken')}<span>${w.state === 'genug' ? 'Die Grenze ist erreicht. Es geht von selbst weiter, wenn etwas verbraucht wird.' : w.state === 'dran' ? 'Alles da. Gerade läuft in der Werkstatt noch etwas anderes.' : w.state === 'voll' ? 'Der Vorrat ist voll. Verkaufe etwas oder baue ein Lager.' : 'Hier läuft alles rund.'}</span></div>`;
  // Wozu ist das gut?
  const uses = H.usesOf(g).map(o => `<button class="btn tiny" data-act="hofware" data-g="${o}">${ic(o)}${o === 'taler' ? 'Taler' : RES_NAME[o]}</button>`).filter(t => !t.includes('data-g="taler"'));
  const also = [];
  const food = Object.entries(FOOD_NEED).filter(([, n]) => n[g]).map(([f]) => FOOD_NAME[f]);
  if (food.length) also.push(`Abendessen (${food.join(', ')})`);
  if (g === 'getreide') also.push('Abendessen');
  if (TOOLS.includes(g)) also.push(`Werkzeug für deine Leute (hält ${H.toolDays(h, g)} Tage, mit Güte bis ${TOOL_DAYS + GUETE_DAYS})`);
  if (g === 'seife') also.push(`Badhaus (jede Nacht 1 für je ${SEIFE_FOR} Einwohner, dann ist das ganze Tal flotter)`);
  if (g === 'kutsche') also.push('Träger mit Kutsche nehmen doppelt so viel mit');
  if (g === 'ritter') also.push('Ritter gegen die Räuber');
  if (g === 'schatz') also.push(`${SCHATZ_CAP} mehr Platz im Vorrat, für immer`);
  if (MEISTER.includes(g)) also.push(shopItem(g).text);
  if (g === 'raedchen') also.push('Anbauten ab Stufe 3');
  if (g === 'baustoff') also.push('Städte und die Stufen 4 und 5');
  if (g === 'fenster') also.push('Stufe 5');
  if (g === 'gold') also.push('Taler aus der Münzgießerei');
  if (g === 'bier') also.push('Gäste im Wirtshaus');
  if (H.sells(g)) also.push('Markt und Wünsche des Königs');
  const alt = !raw ? '' : Object.values(LAND_ALT).some(a => a.good === g) || (LAND_ALT[g] && H.known(h, LAND_ALT[g].need)) ? `<div class="phint">Tippe im Tal auf ${LAND_NAME[w.land]}, um zwischen ${RES_NAME[w.land]} und ${RES_NAME[LAND_ALT[w.land].good]} umzuschalten.</div>` : '';
  const tree = node(w, 1, true), at = w.at[0], st0 = document.getElementById('modal');
  s.hud.openModal(`
    ${head(RES_NAME[g], g)}
    <div class="wfacts"><span><small>Im Vorrat</small><b>${s.num(h.res[g])}<i>/${s.num(H.cap(h))}</i></b></span>
      <span><small>Gestern</small><b><i class="p">+${s.num(w.made)}</i> <i class="m">−${s.num(w.used)}</i></b></span>
      <span><small>Preis</small><b>${PRICE[g] ? `${String(H.sellPrice(h, g)).replace('.', ',')}${ic('taler', 'inl')}` : '-'}</b></span>
      ${raw ? '' : `<span><small>Güte</small><b>${h.made[g] ? `${gueteHtml(q)}${H.gueteName(q)}` : '-'}</b></span>`}</div>
    ${own}${hint}
    ${wareGraph(s, g)}
    <div class="fsec">${raw ? 'Woher kommt es?' : 'So entsteht es'} <small>${raw ? '' : `${long ? 'Für 1 Stück gerechnet. Wo Punkte stehen, geht es weiter: Tippe die Zutat an.' : 'Von links nach rechts, für 1 Stück gerechnet. Tippe etwas an, um es anzusehen.'}`}</small></div>
    <div class="kette">${tree}</div>${raw ? '' : `<div class="phint total">Für 1 Stück brauchst du ${Object.entries(sum).map(([z, n]) => `${amount(n)} ${ic(z, 'inl')}`).join(' + ')}. Roh verkauft wäre das ${amount(Object.entries(sum).reduce((n, [z, m]) => n + m * H.sellPrice(h, z), 0))} ${ic('taler', 'inl')} wert.</div>`}${alt}
    <div class="fsec">Wozu ist es gut?</div>
    <div class="wuses">${uses.join('')}<small>${uses.length ? 'Außerdem: ' : ''}${also.join(', ')}</small></div>${GOOD[g] ? `<div class="fnote">${ic(g)}<span>${GOOD[g]}</span></div>` : ''}
    <div class="mbtns">${plankBtn('hofwaren', 72, 22, 'wood', `${ic('pfeilL')}<span>Alle Waren</span>`, 74)}${plankBtn('hofpin', 92, 22, 'wood', `<span>Oben anzeigen: ${fixed || H.pinned(h, g) ? 'Ja' : 'Nein'}</span>`, 75).replace('data-act="hofpin"', fixed ? 'disabled' : `data-act="hofpin" data-g="${g}"`)}${at && !raw ? plankBtn('hofwerk', 72, 22, 'wood', '<span>Werkstatt</span>', 76).replace('data-act="hofwerk"', `data-act="hofwerk" data-k="${at}"`) : ''}${plankBtn('hofclose', 60, 22, 'royal', '<span>Fertig</span>', 77)}</div>`, 'hofl ware');
  if (st0) document.getElementById('modal').scrollTop = 0;
}

// ---------- Knöpfe (true = erledigt) ----------
export function warenAction(s, act, d) {
  const h = s.h, sfx = s.app.sfx, hud = s.hud;
  switch (act) {
    case 'hofwaren': if (s.open !== 'waren') s.lastWaren = 0; if (!s.placing && !s.pick && !s.ending && !hud.heraldOpen()) { if (s.open === 'waren' && !s.ware) s.lastWaren = document.getElementById('modal').scrollTop; warenModal(s); } return true;
    case 'hofware': if (!ALL.includes(d.g)) return true; if (s.open === 'waren' && !s.ware) s.lastWaren = document.getElementById('modal').scrollTop; wareModal(s, d.g); return true;
    case 'hofgraph': {
      const m = document.getElementById('modal');
      graphSet(s, d.f, d.v); sfx.play('click');
      if (s.ware) { const t = m.scrollTop; wareModal(s); m.scrollTop = t; } else { s.lastWaren = m.scrollTop; warenModal(s); }
      return true;
    }
    case 'hofpin': H.setPin(h, d.g); s.save(); s.updateBar(); wareModal(s); return true;
    case 'hofwerk': werkModal(s, d.k || H.key(...s.sel)); return true;
    case 'hofshow': s.open = null; hud.closeModal(); s.last = performance.now(); s.sel = H.unkey(d.k); s.refresh(); return true;
    case 'hofritter': {
      const f = d.id ? h.folk.find(o => o.id === +d.id) : null, r = H.makeKnight(h, f);
      if (typeof r === 'string') { sfx.play('nope'); hud.toast(r); return true; }
      sfx.play('medal');
      hud.toast(`<b>${H.nameOf(r)}</b> ist jetzt ein Ritter! Du hast ${H.knights(h)}.`);
      s.save(); s.refresh();
      const done = H.checkGoal(h);
      if (done) s.goalDone(done);
      if (d.id) s.personModal(r); else if (s.open === 'people') s.peopleModal(); else wareModal(s);
      return true;
    }
    case 'hofschatz': {
      const e = H.placeChest(h);
      if (e) { sfx.play('nope'); hud.toast(e); return true; }
      sfx.play('coin');
      hud.toast(`Die Schatztruhe steht! In den Vorrat passen jetzt ${H.cap(h)} von jeder Ware.`);
      s.save(); s.refresh();
      if (s.open === 'waren') wareModal(s);
      return true;
    }
    case 'hofplan': {
      const c = h.grid[s.werkAt];
      if (d.f === 'on') { const e = H.planSwitch(h, s.werkAt, +d.i); if (e) { sfx.play('nope'); hud.toast(e); } }
      else if (d.f === 'up') H.planUp(h, s.werkAt, +d.i);
      else H.planLimit(h, s.werkAt, +d.i, +d.d);
      if (c) { s.save(); s.refresh(); }
      werkModal(s);
      return true;
    }
    case 'hofaddon': {
      const k = s.werkAt, e = H.setAddon(h, k, d.id);
      if (e) { sfx.play('nope'); hud.toast(e); return true; }
      sfx.play('fanfare');
      hud.toast(`${ADDONS[d.id].name} gebaut! ${ADDONS[d.id].text}`);
      s.save(); s.refresh();
      const done = H.checkGoal(h);
      if (done) s.goalDone(done);
      werkModal(s);
      return true;
    }
    case 'hofcrop': {
      const e = H.setCrop(h, ...s.sel, d.alt === '1');
      if (e) { sfx.play('nope'); hud.toast(e); return true; }
      const k = H.key(...s.sel), c = h.grid[k];
      s.app.placeFx(k, s.cellArt(c), { sound: 'land' });
      hud.toast(`Hier gibt es jetzt ${RES_NAME[H.cropOf(c)]}.`);
      s.save(); s.refresh();
      return true;
    }
    default: return false;
  }
}
