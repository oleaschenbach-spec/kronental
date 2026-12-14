// Der Fürstenhof: Bildschirm und Bedienung (Regeln in src/logic/hof.js, Daten in src/data/hof.js).
// Die Welt wird wie im übrigen Spiel gezeichnet (src/render/world.js), die Oberfläche liegt in #hofui.
import * as H from '../logic/hof.js';
import { SHOP, TABS, RES, RES_NAME, LAND_NAME, MAX_WORKERS, LEVEL_MAX, OFFLINE_MAX, GOALS, shopItem } from '../data/hof.js';
import { CARDS } from '../data/cards.js';
import { C } from '../render/world.js';
import { cardArtUrl, roundButtonUrl } from './uiart.js';
import { img, ic, head, plankBtn, medal } from './hud.js';
import { loadHof, saveHof, clearHof } from '../settings.js';

const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };
const SOLD = RES.filter(r => H.sellPrice(r) > 0);
const TICK_MS = 250;

// Zahlen kurz und deutsch: 999, 1,2 Tsd, 45 Tsd, 3,4 Mio, 12 Mrd
export function num(n) {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  const units = [[1e12, 'Bio'], [1e9, 'Mrd'], [1e6, 'Mio'], [1e3, 'Tsd']];
  const [v, u] = units.find(([v]) => n >= v);
  const x = n / v;
  return `${x < 10 ? x.toFixed(1).replace('.', ',').replace(',0', '') : Math.floor(x)} ${u}`;
}
const dur = s => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} Minuten` : `${(s / 3600).toFixed(1).replace('.', ',').replace(',0', '')} Stunden`);
const costHtml = (h, cost) => Object.entries(cost).map(([k, v]) =>
  `<span class="slot ${H.have(h, k) < v ? 'miss' : ''}">${ic(k === 'taler' ? 'taler' : k)}<b>${num(v)}</b></span>`).join('');
const artFor = item => cardArtUrl(item.kind === 'land' ? LAND_KIND[item.res] : item.kind === 'building' ? item.card : item.kind, 40, 28, 'a');

const UI = `
  <div id="hofbar" class="frame"></div>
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
    this.gridKey = '';
  }
  get hud() { return this.app.hud; }
  get world() { return this.app.world; }

  // ---------- Startbild ----------
  savedInfo() {
    const h = loadHof(H.validHof);
    return h ? { h, sub: `${num(h.taler)} Taler · ${H.population(h)} Einwohner · ${dur(h.time)} gespielt` } : null;
  }
  startModal() {
    const info = this.savedInfo(), W = 168;
    this.hud.openModal(`
      ${head('Der Fürstenhof', 'krone')}
      <div class="mtext">Dein eigenes kleines Tal, ganz ohne Gegner. Ernte selbst, verkaufe am Markt und kaufe im Laden neues Land und die Gebäude aus dem Kartenspiel. Setze Einwohner auf die Felder, dann arbeitet das Tal von selbst, auch wenn die App zu ist.</div>
      <div class="mlist">
        ${info ? plankBtn('hofcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.sub}</small></span>`, 31, 'big') : ''}
        ${plankBtn('hofnew', W, 30, info ? 'wood' : 'royal', `${medal('laden')}<span>Neu beginnen<small>Eine kleine Lichtung</small></span>`, 32, 'big')}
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
      // Verpasste Zeit gleich nachholen (bevor irgendetwas speichert und die Uhrzeit neu setzt)
      this.away = fresh ? null : H.catchUp(h);
      this.placing = null; this.sel = null; this.open = null; this.gridKey = '';
      app.world.theme = 'free';
      app.world.setShift(0, 0);
      app.world.setSeason(-1);
      app.world.setBig(false);
      app.world.setTal(null);
      app.world.resize(app.w, app.h);
      app.sizeCanvas();
      hud.hideTitle();
      hud.hideTileInfo();
      hud.root.classList.add('inhof');
      this.mount();
      this.refresh();
      this.focus();
    }, () => {
      app.busy = false;
      this.save();
      if (fresh) this.welcome();
      else if (this.away) this.awaySummary(this.away);
      this.away = null;
      this.timer = setInterval(() => this.loop(), TICK_MS);
      this.last = performance.now();
    });
  }
  leave() {
    if (!this.h) return;
    this.save();
    clearInterval(this.timer);
    this.timer = null;
    this.h = null;
    this.placing = null; this.sel = null; this.open = null;
    this.hud.root.classList.remove('inhof');
    document.getElementById('hofui')?.remove();
    this.world.setGrid({}, {});
  }
  mount() {
    document.getElementById('hofui')?.remove();
    const el = document.createElement('div');
    el.id = 'hofui';
    el.innerHTML = UI;
    this.hud.root.insertBefore(el, document.getElementById('dialog'));
    this.$ = id => document.getElementById(id);
    this.barHtml = null; this.panelHtml = null;
    this.$('hofbtns').innerHTML = plankBtn('hofmarket', 60, 26, 'wood', `${medal('handel')}<span>Markt</span>`, 42, 'big')
      + plankBtn('hofshop', 60, 26, 'royal', `${medal('laden')}<span>Laden</span>`, 43, 'big')
      + `<button class="rbtn" data-act="hofmenu" title="Menü">${img(roundButtonUrl('menue'))}</button>`;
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
  save() { if (this.h) { this.h.t = Date.now(); saveHof(this.h); } }

  // ---------- Begrüßung und Zusammenfassung ----------
  welcome() {
    this.hud.herald([
      { title: 'Willkommen im Fürstenhof!', icon: 'krone', text: 'Der König schenkt dir eine kleine Lichtung mit einer Siedlung, einem Wald und einem Acker.',
        lines: ['Tippe auf den Wald, dann sammelst du Holz. Am Markt (rechts unten) wird daraus Geld, und im Laden kaufst du davon neues Land und Gebäude.'] },
      { title: 'Deine Einwohner', icon: 'leute', text: 'In deiner Siedlung wohnen 3 Einwohner. Tippe eine Landschaft an und setze sie mit „+“ darauf, dann ernten sie von selbst.',
        lines: ['Jeder Einwohner isst 1 Getreide pro Minute. Haben sie Hunger, arbeiten alle nur halb so schnell. Vergiss also den Acker nicht!'] },
    ], () => this.refresh());
  }
  awaySummary(s) {
    const got = RES.filter(r => s.got[r] >= 1).map(r => `${ic(r)}<b>${num(s.got[r])}</b>`).join(' ');
    const lines = [];
    if (s.away > OFFLINE_MAX) lines.push(`Gezählt werden höchstens ${OFFLINE_MAX / 3600} Stunden.`);
    lines.push('Solange die App zu ist, arbeitet das Tal halb so schnell.');
    if (s.full.length) lines.push(`Das Lager ist voll: ${s.full.map(r => RES_NAME[r]).join(', ')}. Verkaufe am Markt oder baue ein Befestigtes Lager.`);
    if (s.hungry) lines.push('Deine Einwohner hatten zwischendurch Hunger. Mehr Arbeiter auf den Acker!');
    this.hud.herald([{ title: `Du warst ${dur(s.away)} fort`, icon: 'sonne',
      text: got ? 'Deine Einwohner haben geerntet:' : 'Ohne Arbeiter auf den Feldern wurde nichts geerntet.',
      html: got ? `<div class="hofgot">${got}</div>` : '', lines }], () => this.refresh());
  }

  // ---------- Takt ----------
  loop() {
    const h = this.h;
    if (!h) return;
    const now = performance.now(), dt = (now - this.last) / 1000;
    this.last = now;
    // Lag die App länger im Hintergrund (Timer standen still), zählt das als Abwesenheit
    if (dt > 60) {
      const sum = H.catchUp(h, Date.now());
      this.save();
      if (sum && !this.hud.heraldOpen()) this.awaySummary(sum);
    } else {
      H.tick(h, dt);
      h.t = Date.now();
    }
    const done = H.checkGoal(h);
    if (done) this.goalDone(done);
    this.updateBar();
    if (this.open && (this.tick = (this.tick || 0) + 1) % 4 === 0) this.reopen();
    if (this.sel && (this.tick2 = (this.tick2 || 0) + 1) % 4 === 0) this.showPanel();
    if (++this.saveCount % 40 === 0 || !this.saveCount) this.save();
  }
  saveCount = 0;
  goalDone(g) {
    this.app.sfx.play('find');
    this.hud.toast(`Geschafft: ${g.text}<br>Belohnung: <b>${g.reward} Taler</b>`);
    this.updateGoal();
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
  updateBar() {
    const h = this.h, cap = H.cap(h), r = H.rates(h), people = H.population(h), free = H.freePeople(h);
    const res = RES.filter(k => k !== 'gold' || h.res.gold > 0 || r.gold > 0).filter(k => h.made[k] > 0 || H.cells(h).some(([, , c]) => c.res === k));
    const html = `<span class="slot tal">${ic('taler')}<b>${num(h.taler)}</b></span>
      <span class="slot ${h.fed ? '' : 'miss'}" title="Einwohner">${ic(h.fed ? 'leute' : 'hunger')}<b>${free}/${people}</b></span>
      <span class="sep"></span>
      ${res.map(k => `<span class="slot ${h.res[k] >= cap - 0.01 ? 'hfull' : ''}">${ic(k)}<b>${num(h.res[k])}</b><i>${r[k] > 0 ? `+${num(r[k] * 60)}` : ''}</i></span>`).join('')}
      <span class="cap">Lager ${num(cap)}</span>`;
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
    if (!h || this.hud.heraldOpen()) return;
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
      // Gleich noch eins? Dann bleibt man im Laden
      return;
    }
    if (!c) { this.sel = null; this.refresh(); return; }
    if (c.type === 'land') {
      const n = H.tapLand(h, x, y);
      const p = this.app.toScreen(this.world.cellPos(x, y));
      if (n > 0) {
        this.hud.float(p.x + C * p.z / 2, p.y, `+${num(n)}${ic(c.res)}`);
        this.app.sfx.play('click');
      } else this.hud.float(p.x + C * p.z / 2, p.y, 'Lager voll');
      this.updateBar();
    }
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
      const m = H.landMult(h, x, y), rate = H.landRate(h, x, y) * 60;
      title = LAND_NAME[c.res];
      body = `<div class="pl">Antippen: <b>+${num(m)}</b> ${ic(c.res, 'inl')}</div>
        <div class="pl">Ernte: <b>${num(rate)}</b> ${ic(c.res, 'inl')} pro Minute</div>
        ${m > 1 ? `<div class="pl good">Gebäude daneben: ×${String(m).replace('.', ',')}</div>` : ''}
        ${!h.fed && c.w ? '<div class="pl warn">Hunger: nur halb so schnell</div>' : ''}
        <div class="wk"><span>Arbeiter</span>
          <button class="btn tiny" data-act="hofwork" data-d="-1" ${c.w ? '' : 'disabled'}>−</button>
          <span class="pips">${Array.from({ length: MAX_WORKERS }, (_, i) => `<i class="${i < c.w ? 'on' : ''}"></i>`).join('')}</span>
          <button class="btn tiny" data-act="hofwork" data-d="1" ${c.w < MAX_WORKERS && H.freePeople(h) > 0 ? '' : 'disabled'}>+</button></div>
        <div class="pl small">Freie Einwohner: ${H.freePeople(h)}</div>`;
    } else if (c.type === 'building') {
      const it = shopItem(c.id), up = H.upgradeCost(h, x, y);
      cls = CARDS[c.id].color;
      title = `${it.name} · Stufe ${c.lvl}`;
      const eff = it.boost ? `Landschaften mit ${RES_NAME[it.boost]} daneben: <b>×${String(2 + 0.5 * (c.lvl - 1)).replace('.', ',')}</b>`
        : it.store ? `Lager: <b>+${100 * c.lvl}</b> für jeden Rohstoff` : '';
      body = `<div class="pl">${eff}</div>${up ? `<div class="pl small">Stufe ${c.lvl + 1}: ${it.boost ? `×${String(2 + 0.5 * c.lvl).replace('.', ',')}` : `+${100 * (c.lvl + 1)}`}</div>
        <div class="pc">${costHtml(h, up)}</div>
        <button class="btn small blue" data-act="hofup" ${H.canPay(h, up) ? '' : 'disabled'}>${ic('stufe')}Ausbauen</button>` : `<div class="pl good">Höchste Stufe (${LEVEL_MAX})</div>`}`;
    } else if (c.type === 'settlement') {
      title = 'Siedlung';
      body = `<div class="pl">Hier wohnen <b>3</b> Einwohner.</div><div class="pl small">Landschaften und Gebäude stehen rund um eine Siedlung (auch schräg).</div>`;
    } else {
      title = 'Straße';
      body = '<div class="pl small">Neue Siedlungen brauchen eine Straße daneben.</div>';
    }
    const html = `<div class="phead ${cls}">${title}<button data-act="hofunsel">×</button></div><div class="pbody">${body}</div>`;
    if (html !== this.panelHtml || el.classList.contains('hidden')) { this.panelHtml = html; el.innerHTML = html; }
    // Neben das Feld setzen (rechts, wenn Platz ist, sonst links)
    const p = this.app.toScreen(this.world.cellPos(x, y)), s = C * p.z;
    const W = 104, aw = this.app.w, ah = this.app.h;
    let left = p.x + s + 4;
    if (left + W > aw - 4) left = p.x - W - 4;
    const top = Math.max(32, Math.min(ah - el.offsetHeight - 34, p.y - 6));
    el.style.left = `${Math.max(4, left)}px`;
    el.style.top = `${top}px`;
    el.classList.remove('hidden');
  }

  // ---------- Fenster ----------
  reopen() {
    // Nicht neu zeichnen, während gerade getippt wird (sonst geht der Tipp auf dem iPad verloren)
    if (performance.now() - (this.app.lastPointer || 0) < 700 || !this.hud.modalOpen()) return;
    const m = document.getElementById('modal'), st = m.scrollTop;
    if (this.open === 'market') this.marketModal(); else if (this.open === 'shop') this.shopModal();
    m.scrollTop = st;
  }
  marketModal() {
    const h = this.h;
    this.open = 'market';
    const rows = SOLD.map(r => {
      const n = Math.floor(h.res[r]), p = H.sellPrice(r);
      return `<div class="mrow">${ic(r)}<span class="mn"><b>${RES_NAME[r]}</b><small>${num(n)} im Lager · je ${p} ${ic('taler', 'inl')}</small></span>
        <button class="btn tiny" data-act="hofsell" data-r="${r}" data-n="half" ${n >= 2 ? '' : 'disabled'}>Hälfte</button>
        <button class="btn tiny blue" data-act="hofsell" data-r="${r}" data-n="all" ${n >= 1 ? '' : 'disabled'}>Alles <i>${num(n * p)}</i></button></div>`;
    }).join('');
    const total = SOLD.reduce((s, r) => s + Math.floor(Math.max(0, h.res[r] - (r === 'getreide' ? this.keepFood() : 0))) * H.sellPrice(r), 0);
    this.hud.openModal(`
      ${head('Markt', 'handel')}
      <div class="mtext">Hier verkaufst du deine Rohstoffe für Taler. Später erledigt das eine Marktfrau für dich.</div>
      <div class="mrows">${rows}</div>
      <div class="mbtns">${plankBtn('hofclose', 64, 22, 'wood', '<span>Fertig</span>', 33)}${plankBtn('hofsellall', 120, 22, 'royal', `${ic('taler')}<span>Alles verkaufen: ${num(total)}</span>`, 34)}</div>
      <div class="note">„Alles verkaufen“ lässt Getreide für 5 Minuten Essen übrig.</div>`, 'hofm');
  }
  keepFood() { return Math.ceil(H.eatRate(this.h) * 300); }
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
    const W = 150;
    this.hud.openModal(`
      ${head('Fürstenhof', 'krone')}
      <div class="mlist">
        ${plankBtn('hofclose', W, 24, 'royal', `${ic('pfeil')}<span>Weiterspielen</span>`, 36)}
        ${plankBtn('hofhelp', W, 24, 'wood', `${ic('buch')}<span>So geht's</span>`, 37)}
        ${plankBtn('settings', W, 24, 'wood', `${ic('zahnrad')}<span>Einstellungen</span>`, 38)}
        ${plankBtn('hoftitle', W, 24, 'wood', `${ic('krone')}<span>Zum Startbild</span>`, 39)}
        ${plankBtn('hofnew', W, 24, 'wood', `${ic('zurueck')}<span>Neu beginnen</span>`, 40)}
      </div>
      <div class="note">Dein Fürstenhof wird von selbst gespeichert.</div>`, 'narrow');
  }
  helpModal() {
    this.hud.openModal(`
      ${head("So geht's", 'buch')}
      <div class="mtext hofhelp">
        <p>${ic('holz')} <b>Ernten:</b> Tippe auf eine Landschaft. Mit Gebäuden daneben gibt jeder Tipp mehr.</p>
        <p>${ic('leute')} <b>Einwohner:</b> Tippe eine Landschaft an und setze Einwohner mit „+“ darauf (bis zu 3). Jeder erntet alle 4 Sekunden. Jede Siedlung bringt 3 Einwohner.</p>
        <p>${ic('hunger')} <b>Essen:</b> Jeder Einwohner isst 1 Getreide pro Minute. Fehlt Getreide, arbeiten alle halb so schnell.</p>
        <p>${ic('handel')} <b>Markt:</b> Verkaufe Rohstoffe für Taler.</p>
        <p>${ic('laden')} <b>Laden:</b> Kaufe Land, Straßen, Siedlungen und Gebäude. Jedes weitere Stück kostet etwas mehr. Neue Dinge werden freigeschaltet, je mehr Taler du verdienst.</p>
        <p>${ic('stufe')} <b>Ausbauen:</b> Tippe ein Gebäude an, um es zu verbessern (bis Stufe 10).</p>
        <p>${ic('sonne')} <b>Ohne dich:</b> Ist die App zu, arbeiten die Einwohner halb so schnell weiter, höchstens 8 Stunden lang. Aber das Lager kann voll werden.</p>
      </div>
      <div class="mbtns">${plankBtn('hofmenu', 72, 22, 'wood', '<span>Zurück</span>', 41)}</div>`, 'wide');
  }

  // ---------- Knöpfe ----------
  action(act, d) {
    const h = this.h, hud = this.hud, app = this.app;
    switch (act) {
      case 'hofcont': { const s = loadHof(H.validHof); if (s) this.enter(s, false); break; }
      case 'hofnew':
        if (this.savedInfo()) this.confirmNewModal(!!h);
        else this.enter(H.createHof(), true);
        break;
      case 'hofnewok':
        clearHof();
        if (h) { this.leave(); }
        this.enter(H.createHof(), true);
        break;
      case 'hofmarket': if (!this.placing) this.marketModal(); break;
      case 'hofshop': this.placing = null; this.updatePlace(); this.updateGoal(); this.shopModal(); break;
      case 'hofmenu': this.menuModal(); break;
      case 'hofhelp': this.helpModal(); break;
      case 'hoftitle': hud.closeModal(); this.leave(); app.showTitle(); break;
      case 'hofclose': this.open = null; hud.closeModal(); break;
      case 'hoftab': this.tab = d.t; this.shopModal(); break;
      case 'hofsell': {
        const n = d.n === 'half' ? Math.floor(h.res[d.r] / 2) : h.res[d.r];
        const t = H.sell(h, d.r, n);
        if (t) { app.sfx.play('coin'); this.updateBar(); }
        this.marketModal();
        break;
      }
      case 'hofsellall': {
        let t = 0;
        for (const r of SOLD) t += H.sell(h, r, h.res[r] - (r === 'getreide' ? this.keepFood() : 0));
        if (t) { app.sfx.play('coin'); hud.toast(`Verkauft für <b>${num(t)} Taler</b>.`); }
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
