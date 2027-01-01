// Der Fürstenhof: Kalender, Festfenster und das Turnierspiel. Regeln: src/logic/hoffest.js, Texte: FESTE in src/data/hof.js.
// s = der Bildschirm (HofScreen), s.gift = gewähltes Geschenk bei drei Sternen
import * as H from '../logic/hof.js';
import { FESTE, FEST_WISSEN, FEST_GIFT_WISSEN, FEST_GAMES, CHEER_DAYS, CHEER_TEMPO, DEKO, DEKO_TEMPO, SEASON_NAME, SEASON_DAYS, RES_NAME } from '../data/hof.js';
import { calm } from './feel.js';
import { festUrl, cardArtUrl } from './uiart.js';
import { img, ic, head, plankBtn } from './hud.js';
import { MiniGame, GAMES, MG_W, MG_H, starUrl } from './minigame.js';

const EVENING = 14 * 60; // 20 Uhr
const stars = (n, cls = 'st') => [0, 1, 2].map(i => img(starUrl(i < n), i < n ? `${cls} on` : cls)).join('');
const people = n => (n === 1 ? 'ein neuer Einwohner' : `${n} neue Einwohner`);
export const festName = h => (h.fest ? FESTE[h.fest.s].name : '');

// Eine Aufgabe als Satz
export function taskText(t) {
  if (t.kind === 'give') return [ic(t.g), `${t.need} ${RES_NAME[t.g]} abgeben`, 'geht die ganze Woche, auch in Teilen'];
  if (t.kind === 'stock') return [ic(t.g), `${t.need} ${RES_NAME[t.g]} im Vorrat haben`, 'zählt am Festabend und bleibt dir'];
  if (t.kind === 'sell') return [ic('karren'), `Waren für ${t.need} Taler auf dem Marktkarren`, 'zählt am Festabend'];
  if (t.kind === 'guete') return [ic('meister'), `${t.need === 1 ? 'Eine Ware' : `${t.need} verschiedene Waren`} in der Güte „Gut“`, 'zählt am Festabend und bleibt dir'];
  return [ic('krone'), 'Drei Sterne beim Ringstechen', `am Festabend, du hast ${FEST_GAMES} Versuche`];
}
function taskRows(s, slim) {
  const h = s.h, f = h.fest, open = H.festOpen(h);
  return f.tasks.map((t, i) => {
    const q = H.taskState(h, t), [icon, text, small] = taskText(t);
    const btn = q.done || f.held ? '' : t.kind === 'give' ? `<button class="btn small blue" data-act="hoffestgive" data-i="${i}" ${h.res[t.g] >= 1 ? '' : 'disabled'}>Abgeben</button>`
      : t.kind === 'game' && open ? `<button class="btn small blue" data-act="hofring" ${f.tries > 0 ? '' : 'disabled'}>${f.tries > 0 ? 'Mitreiten' : 'Vorbei'}</button>` : '';
    return `<div class="korder ${q.done ? 'done' : ''}">${q.done ? ic('haken') : icon}<span class="kt"><b>${text}</b>${q.done ? (slim ? '' : '<small>Geschafft, das ist ein Stern!</small>') : t.kind === 'game' ? `<span class="pc"><span class="mgstars mini">${stars(q.have)}</span><small>${open ? `Noch ${f.tries} ${f.tries === 1 ? 'Versuch' : 'Versuche'}` : small}</small></span>` : `<span class="pc"><span class="kbar"><i style="width:${Math.round(100 * q.have / q.need)}%"></i><b>${s.num(q.have)}/${s.num(q.need)}</b></span><small>${small}</small></span>`}</span>${btn}</div>`;
  }).join('');
}
const prizes = s => `<div class="fprize">${[[1, `${CHEER_DAYS} Tage lang arbeiten alle ${CHEER_TEMPO} % schneller`], [2, `dazu ${FEST_WISSEN} Wissen`], [3, 'dazu ein Geschenk deiner Wahl: neue Einwohner, mehr Wissen oder Festschmuck']].map(([n, t]) => `<div><span class="mgstars mini">${stars(n)}</span><span>${t}</span></div>`).join('')}</div>`;

// ---------- Kalender ----------
export function calModal(s) {
  const h = s.h, again = s.open === 'cal', st = document.getElementById('modal')?.scrollTop, sea = H.seasonOf(h.day), first = h.day - H.dayInSeason(h.day) + 1, f = h.fest;
  s.open = 'cal';
  const next = FESTE[(sea + 1) % 4], w = h.wish;
  const cells = Array.from({ length: SEASON_DAYS }, (_, i) => {
    const day = first + i, fest = f?.day === day, wish = w?.by === day;
    return `<span class="cday ${day === h.day ? 'now' : day < h.day ? 'past' : ''} ${fest ? 'fest' : ''}"><b>${i + 1}</b>${fest ? ic('feier') : ''}${wish ? ic('krone') : ''}</span>`;
  }).join('');
  const left = f ? f.day - h.day : 0;
  const body = f ? `<div class="fsec">${FESTE[f.s].name} <small>${f.held ? 'Heute wird gefeiert!' : left ? `in ${left === 1 ? 'einem Tag' : `${left} Tagen`}, am Abend ab 18 Uhr` : 'heute Abend ab 18 Uhr'}</small></div>
      <div class="festrow">${img(festUrl(f.s), 'festpic')}<div><div class="lmtext">${FESTE[f.s].text}</div>${prizes(s)}</div></div>
      <div class="korders">${taskRows(s)}</div>`
    : `<div class="festrow">${img(festUrl((sea + 1) % 4), 'festpic')}<div><div class="lmtext">${h.day < SEASON_DAYS + 1 ? 'Am siebten Tag jeder Jahreszeit feiert dein Dorf ein Fest. Den ersten Frühling habt ihr noch zu viel zu tun.' : 'In dieser Jahreszeit gibt es kein Fest mehr.'}</div><div class="lmtext">Das nächste ist: <b>${next.name}</b>, am 7. Tag im ${SEASON_NAME[(sea + 1) % 4]}.</div></div></div>`;
  s.hud.openModal(`
    ${head(`${SEASON_NAME[sea]}, Jahr ${H.yearOf(h.day)}`, 'kalender')}
    <div class="cdays">${cells}</div>
    ${w ? `<div class="lmtext center">${ic('krone', 'inl')} Der Wunsch des Königs gilt ${w.by > h.day ? `noch ${w.by - h.day === 1 ? 'einen Tag' : `${w.by - h.day} Tage`}` : 'nur noch heute'}.</div>` : ''}
    ${body}
    <div class="mbtns">${plankBtn('hofclose', 64, 22, H.festOpen(h) ? 'wood' : 'royal', '<span>Fertig</span>', 84)}${H.festOpen(h) ? plankBtn('hoffest', 76, 22, 'royal', `${ic('feier')}<span>Zum Fest</span>`, 85) : ''}</div>`, 'hofl');
  if (again && st) document.getElementById('modal').scrollTop = st;
}

// ---------- Das Fest am Abend ----------
export function festModal(s) {
  const h = s.h, f = h.fest;
  if (!f || !H.festToday(h)) return;
  const again = s.open === 'fest', st = document.getElementById('modal')?.scrollTop, n = H.festStars(h), F = FESTE[f.s];
  s.open = 'fest';
  if (f.held) { doneModal(s); return; }
  let gifts = '';
  if (n === 3) {
    const list = H.festGifts(h);
    if (!list.some(g => g.id === s.gift && !g.no)) s.gift = (list.find(g => g.id === 'deko') || list[0]).id;
    const text = { leute: g => ['leute', g.n === 1 ? 'Ein neuer Einwohner' : `${g.n} neue Einwohner`, g.n === 1 ? 'zieht heute noch ins Tal' : 'ziehen heute noch ins Tal'], wissen: () => ['buch', `${FEST_GIFT_WISSEN} Wissen`, 'für den Fähigkeitenbaum'], deko: g => [null, DEKO[g.deko].name, `wer daneben arbeitet, ist ${DEKO_TEMPO} % schneller`] };
    gifts = `<div class="fsec">Such dir ein Geschenk aus <small>weil alles geklappt hat</small></div><div class="gifts">${list.map(g => { const [i, a, b] = text[g.id](g); return `<button class="gift ${s.gift === g.id ? 'on' : ''}" data-act="hofgift" data-id="${g.id}" ${g.no ? 'disabled' : ''}>${i ? `<span class="gi">${ic(i)}</span>` : img(cardArtUrl(`d_${g.deko}`, 34, 34, 'a'), 'gpic')}<b>${a}</b><small>${g.no || b}</small></button>`; }).join('')}</div>`;
  }
  s.hud.openModal(`
    ${head(F.name, 'feier')}
    <div class="festtop ${n < 3 ? 'low' : ''}">${img(festUrl(f.s), 'festbig')}<span class="mgstars">${stars(n)}</span></div>
    <div class="mtext center">${n === 3 ? 'Alle drei Aufgaben sind geschafft. Das wird ein Fest, von dem man noch lange erzählt!' : n ? 'Das Dorf wartet auf dich. Mit jedem Stern wird das Fest schöner.' : 'Noch fehlt alles fürs Fest. Mit mindestens einem Stern könnt ihr feiern.'}</div>
    ${gifts || `<div class="korders">${taskRows(s, true)}</div>`}
    <div class="mbtns">${plankBtn('hofclose', 62, 22, 'wood', '<span>Später</span>', 86)}${n ? plankBtn('hofhold', 88, 22, 'royal', `${ic('feier')}<span>Fest feiern</span>`, 87) : plankBtn('hofsleepnow', 112, 22, 'wood', `${ic('bett')}<span>Ohne Fest schlafen</span>`, 88)}</div>`, 'hofl');
  if (again && st) document.getElementById('modal').scrollTop = st;
}
function doneModal(s) {
  const h = s.h, f = h.fest, r = f.held, F = FESTE[f.s];
  const got = [`<div>${ic('feier')}<span>${CHEER_DAYS} Tage lang arbeiten alle <b>${CHEER_TEMPO} %</b> schneller.</span></div>`];
  if (r.stars >= 2) got.push(`<div>${ic('buch')}<span><b>+${FEST_WISSEN}</b> Wissen von den Gästen aus dem ganzen Land.</span></div>`);
  if (r.gift === 'leute') got.push(`<div>${ic('leute')}<span>${people(r.n).replace(/^e/, 'E')} ${r.n === 1 ? 'hat' : 'haben'} so schön gefeiert, dass ${r.n === 1 ? 'er gleich dableibt' : 'sie gleich dableiben'}.</span></div>`);
  if (r.gift === 'wissen') got.push(`<div>${ic('buch')}<span>Noch einmal <b>+${r.n}</b> Wissen als Geschenk.</span></div>`);
  if (r.gift === 'deko') got.push(`<div>${img(cardArtUrl(`d_${r.deko}`, 34, 34, 'a'), 'gpic')}<span><b>${DEKO[r.deko].name}</b> gehört dir. Du kannst ihn über den Laden unter „Orte“ aufstellen, das kostet nichts.</span></div>`);
  s.hud.openModal(`
    ${head(F.name, 'feier')}
    <div class="festtop">${img(festUrl(f.s), 'festbig')}<span class="mgstars">${stars(r.stars)}</span></div>
    <div class="mtext center">${['', 'Ein schönes kleines Fest!', 'Ein richtig gutes Fest!', 'Das schönste Fest seit Jahren!'][r.stars]}</div>
    <div class="festgot">${got.join('')}</div>
    <div class="mbtns">${r.gift === 'deko' && h.deko[r.deko] > 0 ? plankBtn('hofdekogo', 78, 22, 'wood', `${ic('hammer')}<span>Aufstellen</span>`, 89).replace('<button', `<button data-id="${r.deko}"`) : ''}${plankBtn('hofclose', 92, 22, 'wood', '<span>Noch zuschauen</span>', 90)}${plankBtn('hofsleepnow', 80, 22, 'royal', `${ic('bett')}<span>Schlafen</span>`, 91)}</div>`, 'hofl');
}

// ---------- Ringstechen ----------
export function ringModal(s) {
  const h = s.h, info = GAMES.ring;
  if (!H.festOpen(h) || h.fest.tries <= 0) return;
  s.open = 'game';
  s.hud.openModal(`
    ${head(info.name, 'krone')}
    <div class="mtext">${info.text}</div>
    <div class="mgwrap"><canvas id="mgc" width="${MG_W}" height="${MG_H}"></canvas>
      <div class="mgover" id="mgover"><b>Tippe, um loszureiten</b><small>Noch ${h.fest.tries} ${h.fest.tries === 1 ? 'Versuch' : 'Versuche'}, der beste zählt.</small></div></div>
    <div class="mgbar"><span class="mgtime"><i id="mgtime"></i></span><span class="mgscore" id="mgscore"></span></div>
    <div class="mgtable">${[1, 2, 3].map(n => `<span>${stars(n)}<b>${info.stars[n - 1]} Ringe</b></span>`).join('')}</div>
    <div class="mbtns" id="mgbtns">${plankBtn('hofringback', 72, 22, 'wood', '<span>Zurück</span>', 92)}</div>`, 'hofg');
  const $ = id => document.getElementById(id);
  s.game = new MiniGame('ring', $('mgc'), { time: $('mgtime'), score: $('mgscore'), over: $('mgover') }, n => s.app.sfx.play(n), (n, score) => {
    if (!s.h || s.open !== 'game') return;
    const err = H.festGame(h, n), more = h.fest.tries > 0 && n < 3;
    $('mgover').innerHTML = `<div class="mgstars">${stars(n)}</div><b>${['Daneben! Das Pferd war trotzdem stolz.', 'Ganz ordentlich geritten!', 'Das Publikum klatscht!', 'Gewonnen! Du bist der beste Reiter im Tal.'][n]}</b>${err ? `<small>${err}</small>` : ''}`;
    $('mgover').classList.remove('hidden'); $('mgover').classList.add('end');
    $('mgbtns').innerHTML = (more ? plankBtn('hofring', 84, 22, 'wood', '<span>Noch einmal</span>', 93) : '') + plankBtn('hofringback', 76, 22, 'royal', `${ic('feier')}<span>Zum Fest</span>`, 94);
    s.save();
  });
  $('mgc').addEventListener('pointerdown', () => { const b = $('mgbtns'); if (b && s.game && !b.querySelector('[data-act=hofring]')) b.innerHTML = ''; }, { once: true });
}

// ---------- Was man im Tal sieht ----------
// Der Platz fürs Fest: die erste Stadt, sonst die erste Siedlung
export const festPlace = h => { const l = Object.entries(h.grid).filter(([, c]) => c.type === 'city' || c.type === 'settlement').sort(([a, c], [b, d]) => (d.type === 'city') - (c.type === 'city') || a.localeCompare(b, 'en', { numeric: true })); return l[0]?.[0] || null; };
export const festScene = h => { const k = H.festEvening(h) && h.fest.held.stars ? festPlace(h) : null; return k ? { k, stars: h.fest.held.stars } : null; };
// Tanzende Leute im Kreis um die Siedlung
export function festFigures(h, fest, sec) {
  const [x, y] = H.unkey(fest.k), still = calm(), n = Math.min(14, h.folk.length);
  return h.folk.slice(0, n).map((f, i) => {
    const w = (i / n) * Math.PI * 2 + (still ? 0 : sec * 0.14), dx = Math.cos(w), dy = Math.sin(w);
    return { x, y, dx: Math.round(dx * 27), dy: Math.round(6 + dy * 15) + (!still && Math.sin(sec * 7 + i * 1.7) > 0.5 ? -1 : 0), look: f.id, left: dy > 0, res: null, mode: still ? 'stand' : 'walk', ritter: f.ritter, kind: null, master: false };
  });
}

// ---------- Herold ----------
export const newFestPage = h => ({ title: `Bald ist ${festName(h)}`, icon: 'kalender', text: `Am 7. Tag im ${SEASON_NAME[h.fest.s]} feiert dein Dorf. ${FESTE[h.fest.s].text}`,
  lines: [...h.fest.tasks.map(t => { const [i, text] = taskText(t); return `<span class="hofinl">${i} ${text}</span>`; }), 'Jede Aufgabe ist ein Stern. Tippe auf den Kalender unter der Uhr, dort siehst du alles und kannst Waren abgeben.'] });
// Das Dorf hat ohne dich gefeiert, oder es gab gar kein Fest
export const festLine = r => (r.stars ? `Gestern war <b>${FESTE[r.s].name}</b>. Das Dorf hat mit ${r.stars === 1 ? 'einem Stern' : `${r.stars} Sternen`} auch ohne dich gefeiert.${r.deko ? ` Dafür liegt jetzt etwas im Laden unter „Orte“: <b>${DEKO[r.deko].name}</b>.` : ''}` : `Das <b>${FESTE[r.s].name}</b> ist ausgefallen, es fehlte noch alles. Beim nächsten Fest klappt es bestimmt.`).replace('Das <b>Früh', 'Der <b>Früh').replace('Das <b>Winter', 'Der <b>Winter');

// ---------- Knöpfe ----------
export function festAction(s, act, d) {
  const h = s.h, { sfx } = s.app;
  switch (act) {
    case 'hofcal': if (!s.ending && !s.placing && !s.pick && !s.dig && !s.hud.heraldOpen()) { sfx.play('click'); calModal(s); } return true;
    case 'hoffest': if (!s.ending && !s.hud.heraldOpen()) festModal(s); return true;
    case 'hoffestgive': {
      const was = H.festStars(h), n = H.festGive(h, +d.i);
      if (typeof n === 'string') { sfx.play('nope'); s.hud.toast(n); return true; }
      sfx.play(H.festStars(h) > was ? 'medal' : 'collect');
      s.updateBar(); s.updateGoal(); s.save();
      if (s.open === 'fest') festModal(s); else calModal(s);
      return true;
    }
    case 'hofgift': s.gift = d.id; sfx.play('click'); festModal(s); return true;
    case 'hofring': s.game?.stop(); ringModal(s); return true;
    case 'hofringback': s.game?.stop(); s.game = null; festModal(s); s.updateGoal(); return true;
    case 'hofhold': {
      const r = H.holdFest(h, s.gift);
      if (typeof r === 'string') { sfx.play('nope'); s.hud.toast(r); return true; }
      // Gefeiert wird, wenn es dunkel ist: Die Uhr springt auf 20 Uhr
      if (h.clock < EVENING) H.tick(h, EVENING - h.clock);
      sfx.play('feier'); sfx.play('medal', { delay: 0.1 });
      const done = H.checkGoal(h);
      s.refresh(); s.updateDay(); s.save();
      if (done) s.goalDone(done);
      festModal(s);
      return true;
    }
    case 'hofdekogo': s.open = null; s.hud.closeModal(); return s.action('hofbuy', { id: d.id });
    case 'hofsleepnow': s.sleep(); return true;
    default: return false;
  }
}
