// Fürstenhof: die Graphen im Warenbuch. Balken nach oben = kommt dazu, Balken nach unten = geht weg, für jeden Tag.
// Zahlen: H.history und H.dayGoods (src/logic/hof.js), s = der Bildschirm (HofScreen), s.graph = { what, days, grp, back }
import * as H from '../logic/hof.js';
import { CHAINS, RES_NAME, SEASON_NAME, HIST_DAYS } from '../data/hof.js';
import { ic } from './hud.js';

const SEASON_ICON = ['bluete', 'sonne', 'blatt', 'schnee'];
const TABS = [['waren', 'Waren', 'waren'], ['taler', 'Taler', 'taler'], ['folk', 'Einwohner', 'leute']];
const DAYS = [7, 14, HIST_DAYS];
// Reihen je Ansicht: [Feld, Farbe, Name, nach oben?]. Die Farbe gehört fest zur Sache (g1 dazu, g2 verbraucht, g3 verkauft).
const ROWS = {
  waren: [['made', 'g1', 'Hergestellt', 1], ['used', 'g2', 'Verbraucht'], ['sold', 'g3', 'Verkauft']],
  taler: [['taler', 'g1', 'Eingenommen', 1], ['spent', 'g2', 'Ausgegeben']],
  folk: [['folk', 'g4', 'Einwohner', 1]],
};
// Bild für jede Gruppe von Waren
const GROUP_ICON = { essen: 'brot', stoff: 'tuch', holz: 'bretter', lehm: 'ziegel', metall: 'eisen', gold: 'schmuck', hof: 'kutsche', meister: 'thron' };

const state = s => (s.graph ||= { what: 'waren', days: 7, grp: 'alle', back: 1 });
// Ein schöner Abstand für die Linien: 1, 2, 5, 10, 20, 50 ...
function step(x) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, x)));
  return [1, 2, 5, 10].map(m => m * p).find(v => v >= x);
}
const dayText = (h, d) => (d.now ? 'Heute bis jetzt' : `${d.day === h.day - 1 ? 'Gestern, ' : ''}${SEASON_NAME[H.seasonOf(d.day)]} Tag ${H.dayInSeason(d.day)}`);

// Die Balken: list = Tage aus H.history, back = ausgewählter Tag (0 = heute)
function bars(s, list, rows, days, back, tall) {
  const val = (d, r) => d[r[0]] ?? 0, up = rows.filter(r => r[3]), down = rows.filter(r => !r[3]), sum = (d, l) => l.reduce((n, r) => n + val(d, r), 0);
  const mu = Math.max(0, ...list.map(d => sum(d, up))), md = Math.max(0, ...list.map(d => sum(d, down)));
  // Der höchste Balken reicht fast bis an den Rand, die Linien stehen bei runden Zahlen dazwischen
  const st = step(Math.max(4, mu + md) / 5), top = Math.max(st, mu * 1.06), low = down.length ? Math.max(st * 0.5, md * 1.06) : 0, px = tall / (top + low);
  const lines = [];
  for (let v = Math.floor(top / st) * st; v >= -low; v -= st) lines.push(`<i class="${v ? '' : 'null'}" style="top:${Math.round((top - v) * px)}px"><b>${s.num(Math.abs(v))}</b></i>`);
  const bar = (d, r) => { const n = val(d, r); return n ? `<u class="${r[1]}" style="height:${Math.max(2, Math.round(n * px))}px"></u>` : ''; };
  const cols = Array.from({ length: days }, (_, i) => {
    const d = list[i - days + list.length], ago = days - 1 - i;
    if (!d) return '<span class="hgcol leer"></span>';
    const t = H.dayInSeason(d.day), first = t === 1, name = d.now ? 'heute' : days > 14 ? '' : t;
    return `<button class="hgcol ${ago === back ? 'on' : ''} ${d.now ? 'now' : ''} ${first ? 'neu' : ''}" data-act="hofgraph" data-f="back" data-v="${ago}" aria-label="${dayText(s.h, d)}: ${rows.map(r => `${r[2]} ${val(d, r)}`).join(', ')}">
      <span class="hgup" style="height:${Math.round(top * px)}px">${up.map(r => bar(d, r)).join('')}</span><span class="hgdown" style="height:${Math.round(low * px)}px">${down.map(r => bar(d, r)).join('')}</span>
      <span class="hgday">${first && !(d.now && days > 14) ? ic(SEASON_ICON[H.seasonOf(d.day)]) : ''}${name}</span></button>`;
  }).join('');
  return `<div class="hgplot ${days > 14 ? 'eng' : ''}" style="--tall:${Math.round((top + low) * px)}px"><div class="hglines">${lines.join('')}</div><div class="hgcols">${cols}</div></div>`;
}

// Zeile über dem Graphen: welcher Tag ist ausgewählt, und was war da los? (Das ist zugleich die Erklärung der Farben.)
function legend(s, d, rows) {
  return `<div class="hgleg"><b>${d ? dayText(s.h, d) : ''}</b>${rows.map(([k, col, name]) => `<span><u class="${col}"></u>${name} <b>${d?.[k] == null ? '?' : s.num(d[k])}</b></span>`).join('')}</div>`;
}
function dayPick(g) {
  return `<span class="hgdays">${DAYS.map(n => `<button class="btn tiny ${g.days === n ? 'blue' : ''}" data-act="hofgraph" data-f="days" data-v="${n}">${n} Tage</button>`).join('')}</span>`;
}
// Was ein Tag an den Waren gezeigt hat: die sechs mit der meisten Bewegung
function topGoods(s, back, only) {
  const list = H.dayGoods(s.h, back).filter(o => !only || only.includes(o.g)).slice(0, 6), most = Math.max(1, ...list.map(o => Math.max(o.made, o.used + o.sold)));
  if (!list.length) return '';
  const w = n => `width:${n ? Math.max(2, Math.round(n / most * 100)) : 0}%`;
  return `<div class="hgtop">${list.map(o => `<button data-act="hofware" data-g="${o.g}">${ic(o.g)}<span class="hgt"><b>${RES_NAME[o.g]}</b>
    <span class="hgr"><em><u class="g1" style="${w(o.made)}"></u></em><small>${s.num(o.made)}</small></span><span class="hgr"><em><u class="g2" style="${w(o.used)}"></u><u class="g3" style="${w(o.sold)}"></u></em><small>${s.num(o.used + o.sold)}</small></span></span></button>`).join('')}</div>`;
}
// Der Schnitt über alle ganzen Tage, die zu sehen sind
function mean(s, list, what) {
  const all = list.filter(d => !d.now && d[ROWS[what][0][0]] != null), n = all.length, sum = k => all.reduce((t, d) => t + d[k], 0), per = k => s.num(Math.round(sum(k) / n));
  if (!n) return 'Dein Tal schreibt ab jetzt mit. Morgen früh steht hier der erste ganze Tag.';
  const time = n === 1 ? 'An diesem Tag' : `In ${n} Tagen`;
  if (what === 'folk') { const d = s.h.folk.length - all[0].folk; return `${time} ${d > 0 ? `${d === 1 ? 'ist 1 Einwohner' : `sind ${d} Einwohner`} dazugekommen` : 'ist niemand dazugekommen'}. Platz ist für ${H.homes(s.h)}.`; }
  if (what === 'taler') { const d = sum('taler') - sum('spent'); return `${time}: ${d >= 0 ? `${s.num(d)} Taler gespart` : `${s.num(-d)} Taler mehr ausgegeben als eingenommen`}. Im Schnitt am Tag ${per('taler')} eingenommen und ${per('spent')} ausgegeben.`; }
  return `Im Schnitt am Tag: <b>${per('made')}</b> hergestellt, <b>${per('used')}</b> verbraucht, <b>${per('sold')}</b> verkauft.`;
}

// Der große Kasten oben im Warenbuch
export function graphHtml(s) {
  const h = s.h, g = state(s), rows = ROWS[g.what];
  const groups = CHAINS.filter(([, , l]) => l.some(x => h.made[x] > 0));
  if (g.grp !== 'alle' && !groups.some(([id]) => id === g.grp)) g.grp = 'alle';
  const only = g.what === 'waren' && g.grp !== 'alle' ? CHAINS.find(([id]) => id === g.grp)[2] : null;
  const list = H.history(h, g.days, only), back = Math.min(g.back, list.length - 1), d = list[list.length - 1 - back];
  const chips = g.what !== 'waren' || groups.length < 2 ? '' : `<div class="hggrp">${[['alle', 'Alle Waren'], ...groups].map(([id, name]) => `<button class="btn tiny ${g.grp === id ? 'blue' : ''}" data-act="hofgraph" data-f="grp" data-v="${id}" title="${name}">${id === 'alle' ? name : `${ic(GROUP_ICON[id])}${g.grp === id ? name : ''}`}</button>`).join('')}</div>`;
  return `<div class="hgraph"><div class="hgtabs">${TABS.map(([id, name, icon]) => `<button class="btn tiny ${g.what === id ? 'blue' : ''}" data-act="hofgraph" data-f="what" data-v="${id}">${ic(icon)}${name}</button>`).join('')}${dayPick(g)}</div>
    ${chips}<div class="hgbox">${legend(s, d, rows)}${list.length < 2 ? '' : bars(s, list, rows, g.days, back, 92)}<div class="hgmean">${mean(s, list, g.what)}</div></div>
    ${g.what === 'waren' ? topGoods(s, back, only) : ''}</div>`;
}
// Der kleine für eine einzelne Ware
export function wareGraph(s, ware) {
  const g = state(s), list = H.history(s.h, g.days, ware), back = Math.min(g.back, list.length - 1);
  if (!H.history(s.h, HIST_DAYS, ware).some(d => d.made || d.used || d.sold)) return '';
  return `<div class="hgraph"><div class="fsec">Die letzten Tage ${dayPick(g)}</div><div class="hgbox">${legend(s, list[list.length - 1 - back], ROWS.waren)}${list.length < 2 ? '' : bars(s, list, ROWS.waren, g.days, back, 60)}<div class="hgmean">${mean(s, list, 'waren')}</div></div></div>`;
}
export function graphSet(s, f, v) { state(s)[f] = f === 'what' || f === 'grp' ? v : +v; }
