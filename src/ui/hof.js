// Der Fürstenhof: Bildschirm und Bedienung (Regeln in src/logic/hof.js, Daten in src/data/hof.js).
// Die Welt wird wie im übrigen Spiel gezeichnet (src/render/world.js), die Oberfläche liegt in #hofui.
// Die Zeit läuft nur, solange gespielt wird und kein Fenster offen ist (Tage mit fester Länge, siehe INCREMENTAL.md).
import * as H from '../logic/hof.js';
import {
  SHOP, TABS, RES, RES_NAME, LAND_NAME, MAX_WORKERS, LEVEL_MAX, GOALS, shopItem, DAY_MIN, WORK_FROM, WORK_TO,
  PACES, paceSec, SEASON_NAME, SEASON_TEXT, SEASON_DAYS, DEEDS, STORE, HOMES, HELP_BASKETS,
} from '../data/hof.js';
import { CARDS } from '../data/cards.js';
import { C } from '../render/world.js';
import { cardArtUrl, roundButtonUrl, clockUrl, handUrl } from './uiart.js';
import { img, ic, head, plankBtn, medal } from './hud.js';
import { loadHof, saveHof, clearHof } from '../settings.js';
import { MiniGame, GAMES, MG_W, MG_H, starUrl } from './minigame.js';
import { cartScene } from '../pixel/hof.js';

const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };
const SOLD = RES.filter(r => H.sellPrice(r) > 0);
const SEASON_ICON = ['bluete', 'sonne', 'blatt', 'schnee'];
const TICK_MS = 100;

// Zahlen kurz und deutsch: 999, 1,2 Tsd, 45 Tsd
export function num(n) {
  n = Math.floor(n);
  if (n < 10000) return String(n);
  const units = [[1e9, 'Mrd'], [1e6, 'Mio'], [1e3, 'Tsd']];
  const [v, u] = units.find(([v]) => n >= v);
  const x = n / v;
  return `${x < 10 ? x.toFixed(1).replace('.', ',').replace(',0', '') : Math.floor(x)} ${u}`;
}
const costHtml = (h, cost) => Object.entries(cost).map(([k, v]) =>
  `<span class="slot ${H.have(h, k) < v ? 'miss' : ''}">${ic(k === 'taler' ? 'taler' : k)}<b>${num(v)}</b></span>`).join('');
const artFor = item => cardArtUrl(item.kind === 'land' ? LAND_KIND[item.res] : item.kind === 'building' ? item.card : item.kind, 40, 28, 'a');
const dayName = h => `${SEASON_NAME[H.seasonOf(h.day)]}, Tag ${H.dayInSeason(h.day)}`;

const UI = `
  <div id="hofbar" class="frame"></div>
  <div id="hofclock">
    <div class="face">${img(clockUrl())}${img(handUrl(), 'hand')}</div>
    <div class="plaque frame" id="hoftime"></div>
    <div class="cal frame" id="hofcal"></div>
    <div id="hofsleep"></div>
  </div>
  <div id="hofgoal" class="frame hidden"></div>
  <div id="hofbtns"></div>
  <div id="hofplace" class="frame hidden"></div>
  <div id="hofpanel" class="hidden"></div>
`;

export class HofScreen {
  constructor(app) {
    this.app = app;
    this.h = null;
    this.timer = null;
    this.placing = null;  // Kauf, der gerade hingestellt wird (Laden-Eintrag)
    this.sel = null;      // angetipptes Feld [x, y] (Info-Fenster)
    this.tab = 'land';    // Reiter im Laden
    this.open = null;     // offenes Fenster: 'market' oder 'shop'
    this.ending = false;  // der Tag geht gerade zu Ende (Wolken, Nacht-Bericht)
  }
  get hud() { return this.app.hud; }
  get world() { return this.app.world; }

  // ---------- Startbild ----------
  savedInfo() {
    const h = H.loadable(loadHof(x => !!x));
    return h ? { h, sub: `${dayName(h)}, Jahr ${H.yearOf(h.day)} · ${h.people} Einwohner · ${num(h.taler)} Taler` } : null;
  }
  startModal() {
    const info = this.savedInfo(), W = 168;
    this.hud.openModal(`
      ${head('Der Fürstenhof', 'krone')}
      <div class="mtext">Dein eigenes kleines Tal, ganz ohne Gegner. Führe es Tag für Tag: Setze deine Einwohner auf die Felder, hilf selbst mit, verkaufe mit dem Marktkarren und kaufe im Laden neues Land und die Gebäude aus dem Kartenspiel. Ein Tag dauert etwa 5 Minuten, und die Zeit läuft nur, solange du spielst.</div>
      <div class="mlist">
        ${info ? plankBtn('hofcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.sub}</small></span>`, 31, 'big') : ''}
        ${plankBtn('hofnew', W, 30, info ? 'wood' : 'royal', `${medal('laden')}<span>Neu beginnen<small>Eine kleine Lichtung im Frühling</small></span>`, 32, 'big')}
      </div>
      <div class="mbtns">${plankBtn('tplay', 72, 22, 'wood', '<span>Zurück</span>', 16)}</div>`, 'narrow');
  }
  confirmNewModal(fromGame) {
    this.hud.openModal(`
      ${head('Neu beginnen?', 'krone')}
      <div class="mtext">Dein Fürstenhof (${this.savedInfo()?.sub || ''}) geht dabei verloren.</div>
      <div class="mbtns">${plankBtn(fromGame ? 'hofclose' : 'phof', 76, 22, 'wood', '<span>Abbrechen</span>', 8)}${plankBtn('hofnewok', 84, 22, 'royal', '<span>Neu beginnen</span>', 9)}</div>`);
  }

  // ---------- Betreten und Verlassen ----------
  enter(h, fresh) {
    const app = this.app, hud = this.hud;
    hud.closeModal();
    hud.clouds(() => {
      app.screen = 'hof';
      app.world.ambient = false;
      this.h = h;
      this.placing = null; this.sel = null; this.open = null; this.ending = false;
      app.world.theme = 'free';
      app.world.setShift(0, 0);
      app.world.setSeason(H.seasonOf(h.day));
      app.world.setBig(false);
      app.world.setTal(null);
      app.world.resize(app.w, app.h);
      app.sizeCanvas();
      hud.hideTitle();
      hud.hideTileInfo();
      hud.root.classList.add('inhof');
      this.mount();
      this.refresh();
      this.updateDay();
      this.focus();
    }, () => {
      app.busy = false;
      this.save();
      if (fresh) this.welcome();
      else if (h.migrated) { delete h.migrated; this.migratedNote(); }
      else this.hud.toast(`${dayName(h)} · ${H.clockText(h)} Uhr. Willkommen zurück!`);
      this.timer = setInterval(() => this.loop(), TICK_MS);
      this.last = performance.now();
      this.lastSave = this.last;
    });
  }
  leave() {
    if (!this.h) return;
    this.save();
    clearInterval(this.timer);
    this.timer = null;
    this.h = null;
    this.placing = null; this.sel = null; this.open = null; this.ending = false;
    this.hud.root.classList.remove('inhof');
    document.getElementById('hofui')?.remove();
    this.world.setDay(null);
    this.world.setSeason(-1);
    this.world.setGrid({}, {});
  }
  mount() {
    document.getElementById('hofui')?.remove();
    const el = document.createElement('div');
    el.id = 'hofui';
    el.innerHTML = UI;
    this.hud.root.insertBefore(el, document.getElementById('dialog'));
    this.$ = id => document.getElementById(id);
    this.barHtml = null; this.panelHtml = null; this.clockKey = null;
    this.$('hofbtns').innerHTML = plankBtn('hofmarket', 64, 26, 'wood', `${medal('karren')}<span>Markt</span>`, 42, 'big')
      + plankBtn('hofshop', 60, 26, 'royal', `${medal('laden')}<span>Laden</span>`, 43, 'big')
      + `<button class="rbtn" data-act="hofmenu" title="Menü">${img(roundButtonUrl('menue'))}</button>`;
    this.$('hofsleep').innerHTML = plankBtn('hofsleep', 50, 18, 'royal', `${ic('bett')}<span>Schlafen</span>`, 44);
  }
  // Näher heranzoomen, damit das kleine Dorf gut zu sehen und anzutippen ist
  focus() {
    const app = this.app, s = app.s;
    const cs = H.cells(this.h);
    const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
    const mx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, my = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
    const p = this.world.cellPos(0, 0);
    const wx = (p.x + mx * C) * s, wy = (p.y + my * C) * s;
    const z = Math.min(2, Math.max(1, Math.min(app.w, app.h) / (C * 9)));
    app.setZoom(z, app.w * s / 2 - wx * z, app.h * s / 2 - wy * z);
  }
  save() { if (this.h) saveHof(this.h); }

  // ---------- Begrüßung ----------
  welcome() {
    this.hud.herald([
      { title: 'Willkommen im Fürstenhof!', icon: 'krone', text: 'Der König schenkt dir eine kleine Lichtung mit einer Siedlung, einem Wald und einem Acker. Es ist ein Frühlingsmorgen.',
        lines: ['Ein Tag dauert etwa 5 Minuten. Am Licht siehst du die Tageszeit, oben rechts steht die Uhr. Von 8 bis 18 Uhr arbeiten deine Einwohner.'] },
      { title: 'Deine Einwohner', icon: 'leute', text: 'In deiner Siedlung wohnen 3 Einwohner, einer arbeitet schon auf dem Acker. Tippe eine Landschaft an und setze mit „+“ weitere Einwohner darauf.',
        lines: ['Jeder Arbeiter füllt alle 2 Stunden einen Korb (der kleine Kreis auf dem Feld). Abends isst jeder Einwohner 1 Getreide. Bleibt Essen übrig, ziehen neue Leute zu.'] },
      { title: 'Mithelfen und verkaufen', icon: 'hand', text: 'Du selbst kannst jeden Tag 3-mal mithelfen. Dafür spielst du ein kleines Spiel, das zur Landschaft passt: Holz hacken, Ähren schneiden, Schafe scheren ... Je besser, desto mehr Körbe (bis zu 3).',
        lines: ['Rohstoffe legst du auf den Marktkarren (Knopf Markt), er verkauft sie über Nacht. Mit den Talern kaufst du im Laden Land und Gebäude.',
          'Ist ein Fenster offen, steht die Zeit still. Ab 18 Uhr kannst du schlafen gehen.'] },
    ], () => this.refresh());
  }
  migratedNote() {
    this.hud.herald([{ title: 'Der Fürstenhof ist umgebaut', icon: 'krone', text: 'Dein Tal lebt jetzt Tag für Tag, wie ein echtes Fürstentum. Alles Gebaute steht noch.',
      lines: ['Ein Tag dauert etwa 5 Minuten, die Zeit läuft nur, solange du spielst. Deine Einwohner füllen von 8 bis 18 Uhr Körbe, du selbst kannst 3-mal am Tag mithelfen.',
        'Verkauft wird mit dem Marktkarren über Nacht. Die Zahlen sind kleiner geworden, damit alles übersichtlich bleibt.'] }], () => this.refresh());
  }

  // ---------- Takt ----------
  paused() {
    return document.hidden || this.ending || this.app.busy || this.hud.modalOpen() || this.hud.heraldOpen();
  }
  loop() {
    const h = this.h;
    if (!h) return;
    const now = performance.now(), dt = Math.min(0.5, (now - this.last) / 1000);
    this.last = now;
    if (!this.paused()) {
      const before = h.clock;
      h.time += dt;
      const got = H.tick(h, dt * DAY_MIN / paceSec(h.pace));
      this.baskets(got);
      this.timeEvents(before, h.clock);
      const done = H.checkGoal(h);
      if (done) this.goalDone(done);
      if (H.dayOver(h)) { this.night(); return; }
    }
    this.updateDay();
    this.updateBar();
    if (this.sel && now - (this.panelAt || 0) > 1000) { this.panelAt = now; this.showPanel(); }
    if (now - this.lastSave > 10000) { this.lastSave = now; this.save(); }
  }
  // Fertige Körbe: kleine Zahl über dem Feld
  baskets(list) {
    if (!list.length) return;
    for (const b of list) {
      const p = this.app.toScreen(this.world.cellPos(b.x, b.y));
      this.hud.float(p.x + C * p.z / 2, p.y, b.n > 0 ? `+${b.n}${ic(b.res)}` : 'Lager voll');
    }
    // Klang höchstens alle 2 Sekunden (bei vielen Feldern sonst zu unruhig)
    const now = performance.now();
    if (now - (this.sfxAt || 0) > 2000) { this.sfxAt = now; this.app.sfx.play('harvest'); }
  }
  // Besondere Uhrzeiten
  timeEvents(from, to) {
    const at = m => from < m && to >= m;
    if (at(WORK_FROM)) { this.hud.toast('8 Uhr: Die Arbeit beginnt.'); this.app.sfx.play('sun'); }
    if (at(WORK_TO)) {
      const v = H.cartValue(this.h);
      this.hud.toast(`18 Uhr: Feierabend! ${v ? `Der Marktkarren fährt los (${v} Taler).` : 'Der Marktkarren ist leer.'} Du kannst jetzt schlafen gehen.`);
      this.app.sfx.play('night');
    }
    if (at(DAY_MIN - 60)) this.hud.toast('Es ist 1 Uhr nachts. Um 2 Uhr fallen dem Fürsten die Augen zu.');
  }
  goalDone(g) {
    this.app.sfx.play('find');
    this.hud.toast(`Geschafft: ${g.text}<br>Belohnung: <b>${g.reward} Taler</b>`);
    this.updateGoal();
  }

  // ---------- Die Nacht ----------
  night() {
    if (this.ending) return;
    this.ending = true;
    this.placing = null; this.sel = null; this.open = null;
    this.hud.closeModal();
    this.app.sfx.play('night');
    let r;
    this.hud.clouds(() => {
      r = H.endDay(this.h);
      this.world.setSeason(H.seasonOf(this.h.day));
      this.refresh();
      this.updateDay();
      this.save();
    }, () => {
      this.ending = false;
      this.last = performance.now();
      this.report(r);
    });
  }
  report(r) {
    const h = this.h;
    const got = RES.filter(k => r.got[k] >= 1).map(k => `<span class="hofinl"><b>${num(r.got[k])}</b> ${ic(k)}</span>`).join(' ');
    const sold = RES.filter(k => r.cart[k] > 0).map(k => `<span class="hofinl">${num(r.cart[k])} ${ic(k)}</span>`).join(' ');
    const lines = [];
    lines.push(sold ? `Der Marktkarren hat verkauft: ${sold} für <b>${num(r.taler)} Taler</b>.` : 'Der Marktkarren blieb leer.');
    if (r.fed) lines.push(`Deine Einwohner haben ${r.ate} Getreide gegessen.`);
    else lines.push(`<b>Hunger!</b> Es gab nur ${r.ate} von ${r.need} Getreide. Heute arbeiten alle nur halb so schnell. Setze mehr Leute auf den Acker.`);
    if (r.moved) lines.push(`<b>${r.moved === 1 ? 'Ein neuer Einwohner zieht' : `${r.moved} neue Einwohner ziehen`}</b> ins Tal.`);
    else if (r.fed && r.space <= 0) lines.push('Alle Wohnplätze sind belegt. Eine neue Siedlung bringt Platz für mehr Einwohner.');
    else if (r.fed && r.season !== 3) lines.push('Niemand ist zugezogen: Dafür muss nach dem Essen noch etwas Getreide übrig sein.');
    if (r.fedWinter) lines.push('Dein Tal ist satt durch den Winter gekommen!');
    const pages = [{ title: `Nacht-Bericht · ${SEASON_NAME[r.season]}, Tag ${H.dayInSeason(r.day)}`, icon: 'mond',
      text: got ? `Heute geerntet (${r.baskets} ${r.baskets === 1 ? 'Korb' : 'Körbe'}): ${got}` : 'Heute wurde nichts geerntet.', lines }];
    if (r.newSeason !== null) {
      const s = r.newSeason, more = [];
      if (s === 2) more.push(`Für den Winter brauchst du etwa <b>${h.people * 2 * SEASON_DAYS} Getreide</b> (7 Tage, 2 je Einwohner). Ins Lager passen ${H.cap(h)}.`);
      if (s === 3) more.push(`Im Lager liegen ${Math.floor(h.res.getreide)} Getreide. Jeden Abend essen deine Einwohner ${H.eatNeed(h)}.`);
      pages.push({ title: `Der ${SEASON_NAME[s]} beginnt`, icon: SEASON_ICON[s], text: SEASON_TEXT[s], lines: more });
    }
    this.app.sfx.play(r.newSeason !== null ? 'season' : 'morning');
    this.hud.herald(pages, () => {
      this.hud.toast(`Guten Morgen! ${dayName(h)}. Du kannst heute ${DEEDS}-mal mithelfen.`);
      this.refresh();
    });
  }

  // ---------- Anzeige ----------
  refresh() {
    if (!this.h) return;
    const grid = {};
    for (const [k, c] of Object.entries(this.h.grid)) grid[k] = c.type === 'land' ? { type: 'land', res: c.res, stock: c.w || 0 } : c.type === 'building' ? { type: 'building', id: c.id } : { type: c.type };
    const targets = this.placing ? H.targets(this.h, this.placing) : [];
    this.world.setGrid(grid, { targets });
    this.updateBar();
    this.updateGoal();
    this.updatePlace();
    if (this.sel) this.showPanel(); else this.$('hofpanel').classList.add('hidden');
    this.app.queueSave?.();
  }
  // Uhr, Kalender und Licht in der Welt
  updateDay() {
    const h = this.h, hour = H.hourOf(h), season = H.seasonOf(h.day);
    const rings = {}, rest = new Set();
    for (const [x, y, c] of H.cells(h)) {
      if (c.type !== 'land' || !c.w) continue;
      rings[H.key(x, y)] = c.p || 0;
      if (H.resting(h, x, y)) rest.add(H.key(x, y));
    }
    this.world.setDay({ hour, season, rings, rest });
    const k = `${H.clockText(h)}|${h.day}|${H.canSleep(h)}`;
    if (k === this.clockKey) return;
    this.clockKey = k;
    this.$('hoftime').textContent = H.clockText(h);
    this.$('hofcal').textContent = dayName(h);
    const hand = this.$('hofclock').querySelector('.hand');
    hand.style.transform = `rotate(${((hour % 12) / 12) * 360 + 45}deg)`;
    const dark = hour < 7 || hour >= 20;
    this.$('hofclock').classList.toggle('dark', dark);
    this.$('hofsleep').classList.toggle('hidden', !H.canSleep(h));
  }
  updateBar() {
    const h = this.h, cap = H.cap(h), pd = H.perDay(h), free = H.freePeople(h), need = H.eatNeed(h);
    const res = RES.filter(k => h.made[k] > 0 || h.res[k] > 0 || H.cells(h).some(([, , c]) => c.res === k));
    const deeds = `<span class="slot deeds" title="Mithelfen">${Array.from({ length: DEEDS }, (_, i) => ic('hand', i < h.deeds ? '' : 'used')).join('')}</span>`;
    const short = h.res.getreide < need;
    const html = `<span class="slot tal">${ic('taler')}<b>${num(h.taler)}</b></span>
      <span class="slot ${h.hungry ? 'miss' : ''}" title="Freie Einwohner / alle Einwohner">${ic(h.hungry ? 'hunger' : 'leute')}<b>${free}/${h.people}</b></span>
      ${deeds}
      <span class="sep"></span>
      ${res.map(k => {
        const p = Math.round(pd[k]);
        const tip = k === 'getreide' ? `<i class="${short ? 'bad' : ''}">${p ? `+${p} ` : ''}−${need}</i>` : p ? `<i>+${p}</i>` : '';
        return `<span class="slot ${h.res[k] >= cap ? 'hfull' : ''} ${k === 'getreide' && short ? 'miss' : ''}">${ic(k)}<b>${num(h.res[k])}</b>${tip}</span>`;
      }).join('')}
      <span class="cap">pro Tag · Lager ${num(cap)}</span>`;
    if (html !== this.barHtml) { this.barHtml = html; this.$('hofbar').innerHTML = html; }
  }
  updateGoal() {
    const g = H.currentGoal(this.h), el = this.$('hofgoal');
    el.classList.toggle('hidden', !g || !!this.placing);
    if (g) el.innerHTML = `<span class="gl">Ziel ${this.h.goal + 1} von ${GOALS.length}</span><span>${g.text}</span><span class="rw">${ic('taler')}${g.reward}</span>`;
  }
  updatePlace() {
    const el = this.$('hofplace'), it = this.placing;
    el.classList.toggle('hidden', !it);
    if (!it) return;
    el.innerHTML = `<div class="pt">${img(artFor(it), 'part')}<span><b>${it.name}</b><br>Tippe auf einen leuchtenden Platz.</span></div>
      <div class="pc">${costHtml(this.h, H.price(this.h, it))}</div>
      <button class="btn small" data-act="hofcancel">Abbrechen</button>`;
  }

  // ---------- Antippen der Welt ----------
  onTile(x, y) {
    const h = this.h;
    if (!h || this.ending || this.hud.heraldOpen()) return;
    const k = H.key(x, y), c = h.grid[k];
    if (this.placing) {
      const it = this.placing;
      if (!H.canPlace(h, it, x, y)) { this.hud.toast('Tippe auf einen leuchtenden Platz.'); return; }
      const err = H.buy(h, it.id, x, y);
      if (err) { this.app.sfx.play('nope'); this.hud.toast(err); return; }
      this.app.sfx.play(it.kind === 'road' ? 'road' : it.kind === 'land' ? 'land' : 'build');
      this.placing = null;
      this.world.setGrid(this.world.grid, { hide: k });
      this.refresh();
      this.world.popCell(k, this.world.grid[k]);
      this.sel = [x, y];
      this.refresh();
      return;
    }
    if (!c) { this.sel = null; this.refresh(); return; }
    this.app.sfx.play('click');
    this.sel = [x, y];
    this.showPanel();
  }

  // Kleines Fenster neben dem angetippten Feld
  showPanel() {
    const h = this.h, el = this.$('hofpanel');
    const [x, y] = this.sel, c = h.grid[H.key(x, y)];
    if (!c) { el.classList.add('hidden'); this.sel = null; return; }
    let title, body = '', cls = 'land';
    if (c.type === 'land') {
      const b = H.basket(h, x, y), boost = H.boostOf(h, x, y), rest = H.resting(h, x, y);
      const day = Math.round(H.basketsPerDay(h, x, y) * b), block = H.deedBlock(h, x, y);
      const sm = H.seasonMult(h, c.res);
      title = LAND_NAME[c.res];
      body = `${rest ? '<div class="pl warn">Ruht im Winter</div>' : `<div class="pl">Ein Korb: <b>${b}</b> ${ic(c.res, 'inl')}${boost ? ` <span class="good">(+${boost} Gebäude)</span>` : ''}${sm > 1 ? ' <span class="good">(doppelt)</span>' : ''}</div>
        <div class="pl">Pro Tag: <b>${day}</b> ${ic(c.res, 'inl')}</div>`}
        ${h.hungry && c.w ? '<div class="pl warn">Hunger: heute halbe Arbeit</div>' : ''}
        <div class="wk"><span>Arbeiter</span>
          <button class="btn tiny" data-act="hofwork" data-d="-1" ${c.w ? '' : 'disabled'}>−</button>
          <span class="pips">${Array.from({ length: MAX_WORKERS }, (_, i) => `<i class="${i < c.w ? 'on' : ''}"></i>`).join('')}</span>
          <button class="btn tiny" data-act="hofwork" data-d="1" ${c.w < MAX_WORKERS && H.freePeople(h) > 0 ? '' : 'disabled'}>+</button></div>
        <div class="pl small">Freie Einwohner: ${H.freePeople(h)}</div>
        <button class="btn small blue" data-act="hofdeed" ${block ? 'disabled' : ''}>${ic('hand')}Mithelfen: ${GAMES[c.res]?.name || 'Ernten'}</button>
        <div class="pl small">${block || `Noch ${h.deeds}-mal heute`}</div>`;
    } else if (c.type === 'building') {
      const it = shopItem(c.id), up = H.upgradeCost(h, x, y);
      cls = CARDS[c.id].color;
      title = `${it.name} · Stufe ${c.lvl}`;
      const eff = it.boost ? `Landschaften mit ${RES_NAME[it.boost]} daneben: <b>+${c.lvl}</b> in jeden Korb`
        : it.store ? `Lager: <b>+${STORE * c.lvl}</b> für jeden Rohstoff` : '';
      body = `<div class="pl">${eff}</div>${up ? `<div class="pl small">Stufe ${c.lvl + 1}: ${it.boost ? `+${c.lvl + 1} je Korb` : `+${STORE * (c.lvl + 1)}`}</div>
        <div class="pc">${costHtml(h, up)}</div>
        <button class="btn small blue" data-act="hofup" ${H.canPay(h, up) ? '' : 'disabled'}>${ic('stufe')}Ausbauen</button>` : `<div class="pl good">Höchste Stufe (${LEVEL_MAX})</div>`}`;
    } else if (c.type === 'settlement') {
      title = 'Siedlung';
      body = `<div class="pl">Hier ist Platz für <b>${HOMES.settlement}</b> Einwohner.</div>
        <div class="pl small">Im ganzen Tal: ${h.people} von ${H.homes(h)} Wohnplätzen belegt.</div>
        <div class="pl small">Landschaften und Gebäude stehen rund um eine Siedlung (auch schräg).</div>`;
    } else {
      title = 'Straße';
      body = '<div class="pl small">Neue Siedlungen brauchen eine Straße daneben. Abends leuchten die Laternen.</div>';
    }
    const html = `<div class="phead ${cls}">${title}<button data-act="hofunsel">×</button></div><div class="pbody">${body}</div>`;
    if (html !== this.panelHtml || el.classList.contains('hidden')) { this.panelHtml = html; el.innerHTML = html; }
    // Neben das Feld setzen (rechts, wenn Platz ist, sonst links)
    const p = this.app.toScreen(this.world.cellPos(x, y)), s = C * p.z;
    const W = 108, aw = this.app.w, ah = this.app.h;
    let left = p.x + s + 4;
    if (left + W > aw - 4) left = p.x - W - 4;
    const top = Math.max(32, Math.min(ah - el.offsetHeight - 34, p.y - 6));
    el.style.left = `${Math.max(4, left)}px`;
    el.style.top = `${top}px`;
    el.classList.remove('hidden');
  }

  // ---------- Fenster ----------
  // ---------- Mithelfen: Minispiel ----------
  gameModal(x, y) {
    const h = this.h, c = h.grid[H.key(x, y)], info = GAMES[c.res];
    this.open = 'game';
    const per = H.basket(h, x, y);
    const table = [1, 2, 3].map(st => `<span>${[0, 1, 2].map(i => img(starUrl(i < st), 'st')).join('')}<b>+${per * HELP_BASKETS[st]}</b>${ic(c.res)}</span>`).join('');
    this.hud.openModal(`
      ${head(info.name, 'hand')}
      <div class="mtext">${info.text}</div>
      <div class="mgwrap"><canvas id="mgc" width="${MG_W}" height="${MG_H}"></canvas>
        <div class="mgover" id="mgover"><b>Tippe, um zu beginnen</b><small>Deine Tat zählt erst, wenn das Spiel vorbei ist.</small></div></div>
      <div class="mgbar"><span class="mgtime"><i id="mgtime"></i></span><span class="mgscore" id="mgscore"></span></div>
      <div class="mgtable">${table}</div>
      <div class="mbtns" id="mgbtns">${plankBtn('hofmgcancel', 72, 22, 'wood', '<span>Abbrechen</span>', 45)}</div>`, 'hofg');
    const $ = id => document.getElementById(id);
    this.game = new MiniGame(c.res, $('mgc'), { time: $('mgtime'), score: $('mgscore'), over: $('mgover') }, n => this.app.sfx.play(n), stars => {
      if (!this.h || this.open !== 'game') return;
      const n = H.help(h, x, y, stars);
      const ok = typeof n === 'number';
      const texts = ['Das üben wir noch. Ein Korb gibt es trotzdem.', 'Ganz ordentlich!', 'Sehr gut!', 'Meisterhaft!'];
      $('mgover').innerHTML = `<div class="mgstars">${[0, 1, 2].map(i => img(starUrl(i < stars), i < stars ? 'st on' : 'st')).join('')}</div>
        <b>${texts[stars]}</b>${ok ? `<span class="mggot">+${n} ${ic(c.res)} ${HELP_BASKETS[stars] > 1 ? `(${HELP_BASKETS[stars]} Körbe)` : '(1 Korb)'}</span>` : `<small>${n}</small>`}`;
      $('mgover').classList.remove('hidden');
      $('mgover').classList.add('end');
      $('mgbtns').innerHTML = plankBtn('hofmgdone', 84, 22, 'royal', `${ic(c.res)}<span>Einsammeln</span>`, 46);
      if (ok) {
        this.world.sparkle(x, y);
        const done = H.checkGoal(h);
        if (done) this.goalDone(done);
        this.updateBar();
        this.save();
      }
    });
    // Sobald das Spiel läuft, kann man nicht mehr abbrechen
    $('mgc').addEventListener('pointerdown', () => { const b = $('mgbtns'); if (b && b.querySelector('[data-act=hofmgcancel]')) b.innerHTML = ''; });
  }
  keepFood() { return H.eatNeed(this.h) * 2; }
  marketModal() {
    const h = this.h;
    this.open = 'market';
    // Nur Rohstoffe, die man hat oder herstellt
    const list = SOLD.filter(r => h.res[r] >= 1 || h.cart[r] > 0 || H.cells(h).some(([, , c]) => c.res === r));
    const need = H.eatNeed(h);
    const rows = list.map(r => {
      const n = Math.floor(h.res[r]), on = h.cart[r], p = H.sellPrice(r);
      const warn = r === 'getreide' && n < need;
      return `<div class="crow ${on ? 'on' : ''}">
        <span class="cn">${ic(r)}<span><b>${RES_NAME[r]}</b><small>je ${p} ${ic('taler', 'inl')}</small></span></span>
        <span class="cl ${warn ? 'warn' : ''}"><b>${num(n)}</b>${warn ? `<small>Essen: ${need}</small>` : ''}</span>
        <span class="cb">
          <button class="btn tiny" data-act="hofload" data-r="${r}" data-n="back" ${on ? '' : 'disabled'} title="Alles zurück ins Lager">${ic('pfeilL')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="1" ${n >= 1 ? '' : 'disabled'}>1${ic('pfeil')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="10" ${n >= 1 ? '' : 'disabled'}>10${ic('pfeil')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="all" ${n >= 1 ? '' : 'disabled'}>Alle${ic('pfeil')}</button>
        </span>
        <span class="cc"><b>${num(on)}</b></span>
        <span class="ct">${on ? `<b>${num(on * p)}</b>${ic('taler')}` : '<i>-</i>'}</span>
      </div>`;
    }).join('') || '<div class="cempty">Noch nichts zu verkaufen. Setze Einwohner auf die Felder!</div>';
    const value = H.cartValue(h), late = h.clock >= WORK_TO, any = RES.some(r => h.cart[r] > 0);
    const m = document.getElementById('modal'), st = m?.scrollTop;
    this.hud.openModal(`
      ${head('Marktkarren', 'karren')}
      <div class="cartscene">${img(cartScene(h.res, h.cart).toDataURL(), 'scene')}
        <span class="lbl l">${ic('haus')}Lager</span><span class="lbl r">${ic('karren')}Marktkarren</span>
        <span class="sign">${late ? 'Unterwegs' : 'Fährt um 18 Uhr'}</span></div>
      <div class="chead"><span class="cn">Rohstoff</span><span class="cl">Bleibt im Lager</span><span class="cb">aufladen</span><span class="cc">Wird verkauft</span><span class="ct">Taler</span></div>
      <div class="crows">${rows}</div>
      <div class="carttotal ${value ? 'on' : ''}">${ic('karren')}<span>${value ? `Heute Nacht verkauft der Händler alles auf dem Karren für <b>${num(value)} Taler</b>.` : 'Der Karren ist noch leer. Lade auf, was du verkaufen willst.'}</span></div>
      <div class="mbtns">${any ? plankBtn('hofunloadall', 76, 22, 'wood', `${ic('pfeilL')}<span>Alles zurück</span>`, 47) : ''}${plankBtn('hofclose', 60, 22, 'wood', '<span>Fertig</span>', 33)}${plankBtn('hofloadall', 104, 22, 'royal', `${ic('karren')}<span>Alles aufladen</span>`, 34)}</div>
      <div class="note">Die Taler bekommst du am Morgen. „Alles aufladen“ lässt ${this.keepFood()} Getreide fürs Essen im Lager.</div>`, 'hofm');
    if (st) document.getElementById('modal').scrollTop = st;
  }

  shopModal() {
    const h = this.h;
    this.open = 'shop';
    const tabs = TABS.map(([t, name]) => `<button class="btn ${this.tab === t ? 'blue' : ''}" data-act="hoftab" data-t="${t}">${name}</button>`).join('');
    const items = SHOP.filter(it => it.tab === this.tab).map(it => {
      if (!H.unlocked(h, it)) {
        return `<div class="sitem lock">${img(artFor(it), 'sart')}<div class="sinfo"><b>${it.name}</b><small>Ab ${num(it.need)} verdienten Talern (bisher ${num(h.earned)})</small></div></div>`;
      }
      const cost = H.price(h, it), ok = H.canPay(h, cost), own = h.bought[it.id] || 0;
      return `<button class="sitem ${ok ? '' : 'dim'}" data-act="hofbuy" data-id="${it.id}">${img(artFor(it), 'sart')}
        <div class="sinfo"><b>${it.name}${own ? `<i> · ${own} gekauft</i>` : ''}</b><small>${it.text}</small><div class="pc">${costHtml(h, cost)}</div></div></button>`;
    }).join('');
    this.hud.openModal(`
      ${head('Baumeister-Laden', 'laden')}
      <div class="stabs">${tabs}<span class="have">${ic('taler')}<b>${num(h.taler)}</b></span></div>
      <div class="sitems">${items}</div>
      <div class="mbtns">${plankBtn('hofclose', 64, 22, 'wood', '<span>Fertig</span>', 35)}</div>`, 'hofs');
  }
  menuModal() {
    this.open = null;
    const W = 150, h = this.h;
    const pace = PACES.map(([id, name, sec]) => `<button class="btn tiny ${h.pace === id ? 'blue' : ''}" data-act="hofpace" data-p="${id}">${name}<i>${sec / 60} Min</i></button>`).join('');
    this.hud.openModal(`
      ${head('Fürstenhof', 'krone')}
      <div class="mtext center">${dayName(h)}, Jahr ${H.yearOf(h.day)} · ${H.clockText(h)} Uhr</div>
      <div class="mlist">
        ${plankBtn('hofclose', W, 24, 'royal', `${ic('pfeil')}<span>Weiterspielen</span>`, 36)}
        ${plankBtn('hofhelp', W, 24, 'wood', `${ic('buch')}<span>So geht's</span>`, 37)}
        ${plankBtn('settings', W, 24, 'wood', `${ic('zahnrad')}<span>Einstellungen</span>`, 38)}
        ${plankBtn('hoftitle', W, 24, 'wood', `${ic('krone')}<span>Zum Startbild</span>`, 39)}
        ${plankBtn('hofnew', W, 24, 'wood', `${ic('zurueck')}<span>Neu beginnen</span>`, 40)}
      </div>
      <div class="pace"><span>${ic('uhr')} Länge eines Tages</span><div>${pace}</div></div>
      <div class="note">Dein Fürstenhof wird von selbst gespeichert. Solange ein Fenster offen ist, steht die Zeit still.</div>`, 'narrow');
  }
  helpModal() {
    this.hud.openModal(`
      ${head("So geht's", 'buch')}
      <div class="mtext hofhelp">
        <p>${ic('sonne')} <b>Der Tag:</b> Ein Tag geht von 6 Uhr morgens bis 2 Uhr nachts und dauert etwa 5 Minuten (im Menü einstellbar). Die Zeit läuft nur, solange du spielst und kein Fenster offen ist.</p>
        <p>${ic('leute')} <b>Einwohner:</b> Tippe eine Landschaft an und setze Einwohner mit „+“ darauf (bis zu 3). Von 8 bis 18 Uhr füllt jeder alle 2 Stunden einen Korb.</p>
        <p>${ic('hand')} <b>Mithelfen:</b> Du selbst kannst jeden Tag 3-mal mithelfen. Dafür spielst du ein kurzes Spiel, das zur Landschaft passt. Je nach Sternen bringt die Landschaft 1, 2 oder 3 Körbe.</p>
        <p>${ic('karren')} <b>Marktkarren:</b> Lege Rohstoffe auf den Karren. Er verkauft sie über Nacht, die Taler kommen am Morgen.</p>
        <p>${ic('hunger')} <b>Essen:</b> Abends isst jeder Einwohner 1 Getreide, im Winter 2. Fehlt Getreide, wird am nächsten Tag nur halb so schnell gearbeitet. Bleibt etwas übrig, zieht in jede Siedlung mit freiem Platz ein neuer Einwohner (5 Plätze je Siedlung).</p>
        <p>${ic('schnee')} <b>Jahreszeiten:</b> Jede Jahreszeit hat 7 Tage. Im Winter ruhen Äcker und Weiden. Lege im Herbst Vorräte an und baue Lager!</p>
        <p>${ic('laden')} <b>Laden:</b> Kaufe Land, Straßen, Siedlungen und Gebäude. Neue Dinge werden freigeschaltet, je mehr Taler du verdienst.</p>
        <p>${ic('stufe')} <b>Ausbauen:</b> Tippe ein Gebäude an, um es zu verbessern (bis Stufe 5).</p>
        <p>${ic('bett')} <b>Schlafen gehen:</b> Ab 18 Uhr kannst du den Abend überspringen. Dann kommt der Nacht-Bericht.</p>
      </div>
      <div class="mbtns">${plankBtn('hofmenu', 72, 22, 'wood', '<span>Zurück</span>', 41)}</div>`, 'wide');
  }

  // ---------- Knöpfe ----------
  action(act, d) {
    const h = this.h, hud = this.hud, app = this.app;
    switch (act) {
      case 'hofcont': { const s = this.savedInfo(); if (s) this.enter(s.h, false); break; }
      case 'hofnew':
        if (this.savedInfo()) this.confirmNewModal(!!h);
        else this.enter(H.createHof(), true);
        break;
      case 'hofnewok':
        clearHof();
        if (h) { this.leave(); }
        this.enter(H.createHof(), true);
        break;
      case 'hofmarket': if (!this.placing && !this.ending) this.marketModal(); break;
      case 'hofshop': if (this.ending) break; this.placing = null; this.updatePlace(); this.updateGoal(); this.shopModal(); break;
      case 'hofmenu': this.menuModal(); break;
      case 'hofhelp': this.helpModal(); break;
      case 'hoftitle': hud.closeModal(); this.leave(); app.showTitle(); break;
      case 'hofclose': this.open = null; hud.closeModal(); this.last = performance.now(); break;
      case 'hoftab': this.tab = d.t; this.shopModal(); break;
      case 'hofpace': h.pace = d.p; this.save(); this.menuModal(); break;
      case 'hofsleep':
        if (!H.canSleep(h) || this.ending) break;
        h.clock = DAY_MIN;
        this.night();
        break;
      case 'hofload': {
        const n = d.n === 'back' ? -h.cart[d.r] : d.n === 'all' ? h.res[d.r] : +d.n;
        const m = H.load(h, d.r, n);
        if (m) app.sfx.play(m > 0 ? 'coin' : 'click');
        this.updateBar();
        this.marketModal();
        break;
      }
      case 'hofunloadall': {
        for (const r of SOLD) H.load(h, r, -h.cart[r]);
        app.sfx.play('click');
        this.marketModal();
        this.updateBar();
        break;
      }
      case 'hofloadall': {
        let t = 0;
        for (const r of SOLD) t += H.load(h, r, h.res[r] - (r === 'getreide' ? this.keepFood() : 0));
        if (t) app.sfx.play('coin');
        this.marketModal();
        this.updateBar();
        break;
      }
      case 'hofbuy': {
        const it = shopItem(d.id);
        if (!H.canPay(h, H.price(h, it))) { app.sfx.play('nope'); hud.toast('Dafür reicht es noch nicht.'); break; }
        if (!H.targets(h, it).length) {
          app.sfx.play('nope');
          hud.toast(it.kind === 'settlement' ? 'Kein Platz: Eine Siedlung braucht eine Straße daneben und Abstand zu anderen Siedlungen.'
            : it.kind === 'road' ? 'Kein Platz für eine Straße.' : 'Kein freier Platz neben einer Siedlung. Baue eine neue Siedlung!');
          break;
        }
        this.open = null;
        hud.closeModal();
        this.placing = it;
        this.sel = null;
        this.refresh();
        break;
      }
      case 'hofcancel': this.placing = null; this.refresh(); break;
      case 'hofunsel': this.sel = null; this.refresh(); break;
      case 'hofwork': {
        const err = H.setWorker(h, ...this.sel, +d.d);
        if (err) { app.sfx.play('nope'); hud.toast(err); } else app.sfx.play(+d.d > 0 ? 'build' : 'click');
        this.refresh();
        break;
      }
      case 'hofdeed': {
        const [x, y] = this.sel;
        const err = H.deedBlock(h, x, y);
        if (err) { app.sfx.play('nope'); hud.toast(err); break; }
        this.gameModal(x, y);
        break;
      }
      case 'hofmgcancel': this.game?.stop(); this.game = null; this.open = null; hud.closeModal(); this.last = performance.now(); break;
      case 'hofmgdone': this.game?.stop(); this.game = null; this.open = null; hud.closeModal(); this.last = performance.now(); this.showPanel(); break;
      case 'hofup': {
        const err = H.upgrade(h, ...this.sel);
        if (err) { app.sfx.play('nope'); hud.toast(err); } else { app.sfx.play('city'); this.world.sparkle(...this.sel); }
        this.refresh();
        break;
      }
      default: return false;
    }
    return true;
  }
}
