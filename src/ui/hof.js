// Der Fürstenhof: Bildschirm und Bedienung (Regeln in src/logic/hof.js, Daten in src/data/hof.js).
// Die Welt wird wie im übrigen Spiel gezeichnet (src/render/world.js), die Oberfläche liegt in #hofui.
// Die Zeit läuft nur, solange gespielt wird und kein Fenster offen ist (Tage mit fester Länge, siehe INCREMENTAL.md).
import { morph, morphNumbers, move, calm, OUT } from './feel.js';
import * as H from '../logic/hof.js';
import {
  SHOP, isTech, PRICE, TABS, NODES, FORKS, LEVEL_TEMPO, PICK_AT, MASTER, kindName, QUIET_FROM, RES, RAW, ALL, LAND_ALT, ADD_FROM, ADDONS, FOOD_NEED, RES_NAME, LAND_NAME, MAX_WORKERS, LEVEL_MAX, GOALS, shopItem, DAY_MIN, WORK_TO,
  PACES, paceSec, SEASON_NAME, SEASON_TEXT, SEASON_DAYS, STORE, HELP_BASKETS, PUB_BEER, PUB_BEDS,
  FOODS, FOOD_NAME, FOOD_TEMPO, TOOLS, TOOL_TEMPO, TOOL_DAYS, STATUE_TEMPO, GROUP_NAME, JOB_NAME, RANKS, EVENTS, CHEER_TEMPO, MARKET_BONUS, BATH_TEMPO, HALL_BONUS, DOM_TEMPO, DOM_MOVE, WISH_DAYS,
  MEISTER, SCHATZ_CAP, SCHATZ_MAX, WAGEN, KING_TEMPO, BOOT_WALK, MET_BEER, WHEEL, MILLS, DRIVEN, BACH, BACH_RAFT, SEIFE_FOR, SEIFE_TEMPO, GUNST_MAX, GUNST_GOOD, GUNST_BAD, GESELL_COST, GESELL_WISSEN, GESELL_LEVEL, FAMILIE_LEVEL, STREIT_TEMPO, STREIT_DAYS, SIEGEL_DAYS, WISSEN, PAPER_WISSEN, GLASSES_WISSEN, BOOK_WISSEN, GOAL_WISSEN, RANK_WISSEN, TRADE, KIND_NAME, RAFT_LOAD, MOVE_MAX, FINDS, DEKO, SCHWUNG, CLEAR_RANK, CHEER_DAYS,
} from '../data/hof.js';
import { CARDS } from '../data/cards.js';
import { C } from '../render/world.js';
import { cardArtUrl, roundButtonUrl, clockUrl, handUrl, url } from './uiart.js';
import { img, ic, head, plankBtn, medal } from './hud.js';
import { loadHof, saveHof, clearHof, hofTime } from '../settings.js';
import { cloudOn, account, signIn, signOut, pull, push, deviceId } from '../net/cloud.js';
import { MiniGame, GAMES, MG_W, MG_H, starUrl } from './minigame.js';
import { lessonPages, lessonEnd } from './hofcoach.js';
import { cartScene, stormPic, gesellPic, streitPic, prueferPic } from '../pixel/hof.js';
import { warenAction, recipeLine, wareModal } from './hofwaren.js';
import { treeAction } from './hofbaum.js';
import { startDig, stopDig, digTool, updateDig, digCard, digDown, digMove, digUp, digTap, digOk, digNo, waterPanel, wheelOff, dockLine } from './hofdig.js';
import { landAction, landModal, landNote, landNow, landShopLine, rodeFigures, areaName, findPanel, dekoPanel } from './hofland.js';
import { festAction, festModal, festScene, festFigures, newFestPage, festLine, festName } from './hoffest.js';
import { leuteAction, skillHtml, skillsHtml, personHead, lvlHtml, grownPages, she } from './hofleute.js';

const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };
const SOLD = ALL.filter(H.sells);
const EVENT_ICON = { ernte: 'korb', baumeister: 'hammer', haendler: 'tausch', familie: 'leute', fest: 'fest', sturm: 'sturm', krank: 'seuche', raeuber: 'raeuber', gesell: 'arbeiter', streit: 'unruhe', pruefer: 'krone' };
// Wie oft zieht von selbst jemand zu?
const comeText = h => { const m = MOVE_MAX[h.rank]; return m === 0.5 ? 'zieht nur jede zweite Nacht jemand zu' : m < 1 ? 'ziehen an drei von vier Nächten neue Leute zu' : m === 1 ? 'zieht jede Nacht einer zu' : `ziehen jede Nacht bis zu ${m} Leute zu`; };
const dec = n => String(Math.round(n * 10) / 10).replace('.', ',');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const JOB_ICON = { both: 'beides', work: 'arbeiter', carry: 'traeger' };
const SEASON_ICON = ['bluete', 'sonne', 'blatt', 'schnee'];
const TICK_MS = 100;
const FAST = 3;   // Vorspulen: so viel schneller läuft der Tag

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
const artFor = item => cardArtUrl(item.kind === 'land' ? LAND_KIND[item.res] : item.kind === 'building' ? item.card : item.kind === 'deko' ? `d_${item.id}` : item.kind, 40, item.work ? 46 : 28, 'a');
const cellOf = (h, k) => h.grid[k];
const placeName = (h, k) => { if (k === 'store') return 'Lager'; const c = cellOf(h, k); return !c ? '?' : c.type === 'water' ? 'Fluss' : c.type === 'road' ? 'Straße' : c.type === 'land' ? LAND_NAME[c.res] : c.type === 'building' ? shopItem(c.id).name : c.type === 'find' ? FINDS[c.id].name : c.type === 'deko' ? DEKO[c.id].name : c.type === 'city' ? 'Stadt' : 'Siedlung'; };
const things = o => Object.entries(o).filter(([, n]) => n > 0).map(([g, n]) => `<span class="hofinl"><b>${num(n)}</b> ${ic(g)}</span>`).join(' ');
// Kasten „Verbraucht / Macht / Lagert“ im Info-Fenster: inp und out sind { Ware: Menge am Tag }
const flowHtml = (inp, out, store) => {
  const row = (lbl, cls, o) => `<div class="fl ${cls}"><span>${lbl}</span><b>${Object.entries(o).map(([g, n]) => `${num(n)}${ic(g, 'inl')}`).join(' ')}</b></div>`;
  const parts = [Object.keys(inp).length ? row('Verbraucht am Tag', 'in', inp) : '', Object.keys(out).length ? row('Macht am Tag', 'out', out) : '', store ? `<div class="fl st"><span>Lagert</span><b>${store}</b></div>` : ''].join('');
  return parts ? `<div class="flow">${parts}</div>` : '';
};
// Aufgabe in einem Satz
const jobText = (h, f) => (f.rode ? `Rodet den ${areaName(f.rode.id)}` : !f.job ? 'Hat nichts zu tun' : f.job === 'carry' ? `${placeName(h, f.at)} → ${placeName(h, f.to)}`
  : f.job === 'both' && H.goodOf(cellOf(h, f.at)) !== 'taler' ? `${placeName(h, f.at)} → ${placeName(h, f.to)}` : placeName(h, f.at));
const HEIM_MIN = 45;   // so viele Minuten dauert der Weg nach Hause und morgens zur Arbeit
// Der Rest eines Wegs ab dem Anteil q
function restOf(p, q) { const all = p[p.length - 1][2] || 0, w = all * q, [x, y] = H.along(p, q); return [[x, y, 0], ...p.filter(n => n[2] > w).map(([a, b, n]) => [a, b, n - w])]; }
const WHY = {
  stapel: 'Der Stapel ist voll, die Körbe müssen weg', umzug: 'Richtet sich nach dem Umzug ein, morgen geht es weiter', floss: 'Wartet auf das nächste Boot', rad: 'Steht still: Hier fehlt ein Wasserrad', genug: 'Pause: Davon ist genug da', zutat: 'Wartet auf Zutaten', voll: 'Wartet: Beim Ziel ist alles voll', leer: 'Wartet: Es gibt gerade nichts zu tragen', ruht: 'Winterpause',
};
const dayName = h => `${SEASON_NAME[H.seasonOf(h.day)]}, Tag ${H.dayInSeason(h.day)}`;

const ui = () => `
  <div id="hofbar" class="frame" data-act="hofwaren"></div>
  <div id="hofclock">
    <div class="face">${img(clockUrl())}${img(handUrl(), 'hand')}</div>
    <div class="plaque frame" id="hoftime"></div>
    <button class="cal frame" id="hofcal" data-act="hofcal" title="Kalender"></button>
    <div id="hofsleep"></div>
    <div id="hoffast"></div>
  </div>
  <div id="hofleft"><button id="hofevent" class="frame hidden" data-act="hofevent"></button><button id="hoffestsign" class="frame hidden" data-act="hofcal"></button><button id="hofgoal" class="frame hidden" data-act="hofking"></button></div>
  <div id="hofbtns"></div>
  <div id="hofdig" class="hidden"></div>
  <div id="hofplace" class="frame hidden"></div>
  <div id="hofpanel" class="hidden"></div>
`;

const c0 = (h, k) => h.grid[k]?.type;
const subOf = h => `${dayName(h)}, Jahr ${H.yearOf(h.day)} · ${H.population(h)} Einwohner`;
const subLong = h => `${subOf(h)} · ${num(h.taler)} Taler`;
const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export class HofScreen {
  constructor(app) {
    this.app = app;
    this.h = null;
    this.timer = null;
    this.placing = null;  // Kauf, der gerade hingestellt wird (Laden-Eintrag)
    this.dig = null;      // Flussbau: { tool, from, list } (siehe hofdig.js)
    this.pick = null;     // Aufgabe, für die gerade ein Ort angetippt wird: { f, job, at }
    this.ptab = 'jobs';   // Reiter im Fenster „Leute“
    this.place = null;    // im Fenster „Leute“ nur die Leute an diesem Ort zeigen
    this.sel = null;      // angetipptes Feld [x, y] (Info-Fenster)
    this.fast = false;    // Vorspulen
    this.graph = null;    // Graphen im Warenbuch: { what, days, grp, back } (siehe hofgraph.js)
    this.tab = 'land';    // Reiter im Laden
    this.open = null;     // offenes Fenster: 'market' oder 'shop'
    this.ending = false;  // der Tag geht gerade zu Ende (Wolken, Nacht-Bericht)
  }
  get hud() { return this.app.hud; }
  get world() { return this.app.world; }
  num(n) { return num(n); }

  // ---------- Startbild ----------
  savedInfo() {
    const h = H.loadable(loadHof(x => !!x));
    return h ? { h, sub: subOf(h), long: subLong(h) } : null;
  }
  startModal(synced) {
    // Mit Online-Speicher: erst den neuesten Stand holen, dann das Fenster zeigen
    if (!synced && cloudOn() && account()) {
      this.hud.openModal(`${head('Der Fürstenhof', 'krone')}<div class="mtext center">${ic('wolke')} Hole deinen Spielstand ...</div>`, 'narrow');
      this.syncDown().finally(() => { if (this.app.screen === 'title') this.startModal(true); });
      return;
    }
    const info = this.savedInfo(), W = 168, acc = cloudOn() && account();
    this.hud.openModal(`
      ${head('Der Fürstenhof', 'krone')}
      <div class="mtext">Dein eigenes kleines Tal, ganz ohne Gegner. Führe es Tag für Tag: Verteile deine Einwohner, lass sie ernten und tragen, mach in Werkstätten Brot, Möbel oder Schmuck daraus, verkaufe mit dem Marktkarren und kaufe im Laden neues Land und Gebäude. Ein Tag dauert etwa 5 Minuten, und die Zeit läuft nur, solange du spielst.</div>
      <div class="mlist">
        ${info ? plankBtn('hofcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.sub}</small></span>`, 31, 'big') : ''}
        ${plankBtn('hofnew', W, 30, info ? 'wood' : 'royal', `${medal('laden')}<span>Neu beginnen<small>Eine kleine Lichtung im Frühling</small></span>`, 32, 'big')}
        ${cloudOn() ? plankBtn('hofcloud', W, 30, 'wood', `${medal('wolke')}<span>Online-Speicher<small>${acc ? `Angemeldet: ${esc(acc.email)}` : 'Auf allen Geräten gleich spielen'}</small></span>`, 33, 'big') : ''}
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
      this.placing = null; this.pick = null; this.dig = null; this.sel = null; this.open = null; this.ending = false; this.known = null; this.fast = false; this.graph = null; this.festAsked = null; this.area = null; this.gift = null;
      app.world.theme = 'free';
      app.world.setShift(0, 0);
      app.world.setSeason(H.seasonOf(h.day), true);
      app.world.setBig(false);
      app.world.setTal(null);
      app.world.setHof(true);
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
      if (h.news) { const n = h.news; delete h.news; this.newsNote(n); }
      else if (fresh) this.welcome();
      else if (h.migrated) { delete h.migrated; this.migratedNote(); }
      else this.hud.toast(`${dayName(h)} · ${H.clockText(h)} Uhr. Willkommen zurück!`);
      this.timer = setInterval(() => this.loop(), TICK_MS);
      this.last = this.since = performance.now();
      this.lastSave = this.last;
      this.grownN = h.today.grown?.length || 0;   // was vor dem Speichern gelernt wurde, ist schon gemeldet
    });
  }
  leave() {
    if (!this.h) return;
    this.save(true);
    clearInterval(this.timer);
    this.timer = null;
    this.h = null;
    this.placing = null; this.pick = null; this.dig = null; this.sel = null; this.open = null; this.ending = false;
    this.hud.root.classList.remove('inhof', 'digging');
    document.getElementById('hofui')?.remove();
    this.world.day = null; this.world.plan = null;
    this.world.setHof(false);
    this.world.setSeason(-1, true); // das Startbild malt die Welt gleich neu (app.placeWorld)
  }
  mount() {
    document.getElementById('hofui')?.remove();
    const el = document.createElement('div');
    el.id = 'hofui';
    el.innerHTML = ui();
    this.hud.root.insertBefore(el, document.getElementById('dialog'));
    this.$ = id => document.getElementById(id);
    this.clockKey = null; this.fastShown = false; this.panelAt = 0; this.panelOf = null;
    this.$('hofbtns').innerHTML = plankBtn('hofking', 60, 26, 'wood', `${medal('krone')}<span>König</span>`, 54, 'big')
      + plankBtn('hofpeople', 60, 26, 'wood', `${medal('leute')}<span>Leute</span><i id="hofpickn" class="nb hidden"></i>`, 48, 'big')
      + plankBtn('hofwaren', 62, 26, 'wood', `${medal('waren')}<span>Waren</span>`, 57, 'big')
      + plankBtn('hofmarket', 64, 26, 'wood', `${medal('karren')}<span>Markt</span>`, 42, 'big')
      + plankBtn('hofshop', 60, 26, 'royal', `${medal('laden')}<span>Laden</span><i id="hoftreen" class="nb hidden"></i>`, 43, 'big')
      + `<button class="rbtn" data-act="hofmenu" title="Menü">${img(roundButtonUrl('menue'))}</button>`;
    this.$('hofsleep').innerHTML = plankBtn('hofsleep', 50, 18, 'royal', `${ic('bett')}<span>Schlafen</span>`, 44);
    this.$('hoffast').innerHTML = plankBtn('hoffast', 50, 18, 'wood', `${ic('pfeil')}<span>Schneller</span>`, 46);
  }
  // Das Dorf in die Mitte holen. Solange es klein ist, etwas näher heran, damit alles gut zu sehen und anzutippen ist.
  focus(glide) {
    const app = this.app, s = app.s, cs = H.cells(this.h).filter(c => c[2].type !== 'water'), P = this.world.G.P;
    const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
    const p = this.world.cellPos(0, 0), pad = this.world.G.pad;
    const wx = (p.x - pad + (x0 + x1) / 2 * P) * s, wy = (p.y - pad + (y0 + y1) / 2 * P) * s;
    // Leiste oben und Knöpfe unten verdecken etwas: So viel Platz bleibt fürs Dorf
    const z = app.clampZ(Math.min(1.5, Math.max(1, Math.min(app.w / ((x1 - x0 + 1) * P), (app.h - 90) / ((y1 - y0 + 1) * P)))));
    app.cam[glide ? 'to' : 'stop'](z, app.w * s / 2 - wx * z, app.h * s / 2 - wy * z);
    if (!glide) app.setZoom(z, app.w * s / 2 - wx * z, app.h * s / 2 - wy * z);
  }
  save(now) {
    if (!this.h) return;
    saveHof(this.h);
    this.syncUp(now);
  }

  // ---------- Online-Speicher (src/net/cloud.js) ----------
  // Hochladen höchstens einmal pro Minute, beim Verlassen und Schließen sofort
  syncUp(now) {
    if (!cloudOn() || !account()) return;
    const t = hofTime();
    if (t <= (this.pushedT || 0) || this.pushing) return;
    if (!now && Date.now() - (this.pushAt || 0) < 60000) return;
    this.pushAt = Date.now(); this.pushing = true;
    const h = loadHof(x => !!x);
    if (!h) { this.pushing = false; return; }
    push(h, t).then(ok => { if (ok) this.pushedT = t; }).catch(() => {}).finally(() => { this.pushing = false; });
  }
  // Neueren Stand aus dem Online-Speicher übernehmen. Gibt true zurück, wenn etwas übernommen wurde.
  async syncDown() {
    try {
      const c = await pull();
      if (!c || !H.loadable(c.h) || c.t <= hofTime()) return false;
      saveHof(c.h, c.t);
      this.pushedT = c.t;
      return true;
    } catch { return false; }
  }
  // Die App kommt zurück: Hat ein anderes Gerät inzwischen weitergespielt?
  async wake() {
    if (!cloudOn() || !account() || this.app.screen !== 'hof' || this.ending) return;
    let c;
    try { c = await pull(); } catch { return; }
    if (!c || c.dev === deviceId() || c.t <= hofTime() || this.app.screen !== 'hof') return;
    const h = H.loadable(c.h);
    if (!h) return;
    saveHof(c.h, c.t);
    this.pushedT = c.t;
    this.hud.closeModal();
    this.game?.stop?.();
    this.enter(h, false);
    setTimeout(() => this.hud.toast('Spielstand vom anderen Gerät geladen'), 1200);
  }
  cloudModal(err = '', email = '') {
    const acc = account();
    if (acc) {
      this.hud.openModal(`
        ${head('Online-Speicher', 'wolke')}
        <div class="mtext">Angemeldet als <b>${esc(acc.email)}</b>. Dein Fürstenhof wird von selbst online gesichert. Melde dich auf deinen anderen Geräten mit derselben E-Mail an, dann spielst du dort genau hier weiter.</div>
        ${err ? `<div class="cloudmsg">${err}</div>` : ''}
        <div class="mbtns">${plankBtn('hofcloudout', 80, 22, 'wood', '<span>Abmelden</span>', 42)}${plankBtn('phof', 72, 22, 'royal', '<span>Fertig</span>', 43)}</div>`, 'narrow');
      return;
    }
    this.hud.openModal(`
      ${head('Online-Speicher', 'wolke')}
      <div class="mtext">Melde dich auf allen deinen Geräten mit derselben E-Mail an. Dann ist dein Fürstenhof überall gleich. Beim ersten Mal tippst du „Neues Konto“.</div>
      <div class="cloudform">
        <label>E-Mail<input id="cloudmail" type="email" value="${esc(email)}" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <label>Passwort (mindestens 6 Zeichen)<input id="cloudpw" type="password" autocomplete="current-password"></label>
      </div>
      <div class="cloudmsg${err ? '' : ' hidden'}" id="cloudmsg">${err}</div>
      <div class="mbtns">${plankBtn('phof', 64, 22, 'wood', '<span>Zurück</span>', 44)}${plankBtn('hofcloudnew', 80, 22, 'wood', '<span>Neues Konto</span>', 45)}${plankBtn('hofcloudin', 76, 22, 'royal', '<span>Anmelden</span>', 46)}</div>`, '');
  }
  async cloudLogin(create) {
    const mail = document.getElementById('cloudmail')?.value || '', pw = document.getElementById('cloudpw')?.value || '';
    const msg = document.getElementById('cloudmsg');
    if (msg) { msg.textContent = 'Einen Moment ...'; msg.classList.remove('hidden'); }
    try {
      await signIn(mail, pw, create);
    } catch (e) { this.app.sfx.play('nope'); this.cloudModal(e.message, mail); return; }
    // Erster Abgleich: Gibt es auf beiden Seiten einen Stand, entscheidest du
    let c = null;
    try { c = await pull(); } catch { /* dann eben später */ }
    const local = this.savedInfo(), online = c && H.loadable(c.h);
    if (local && online) { this.cloudPick = c; this.pickModal(local, online); return; }
    if (online) { saveHof(c.h, c.t); this.pushedT = c.t; }
    else if (local) { const t = saveHof(local.h); this.pushedT = 0; await push(local.h, t).then(ok => { if (ok) this.pushedT = t; }).catch(() => {}); }
    this.app.sfx.play('find');
    this.cloudModal();
  }
  pickModal(local, online) {
    const W = 226;
    this.hud.openModal(`
      ${head('Welcher Fürstenhof?', 'wolke')}
      <div class="mtext">Auf diesem Gerät und online liegt je ein Fürstenhof. Welchen willst du behalten? Der andere wird überschrieben.</div>
      <div class="mlist">
        ${plankBtn('hofkeepcloud', W, 30, 'royal', `${medal('wolke')}<span>Online<small>${subLong(online)}</small></span>`, 47, 'big')}
        ${plankBtn('hofkeeplocal', W, 30, 'wood', `${medal('haus')}<span>Dieses Gerät<small>${local.long || local.sub}</small></span>`, 48, 'big')}
      </div>`);
  }

  // ---------- Begrüßung ----------
  welcome() {
    this.hud.herald([
      { title: 'Willkommen im Fürstenhof!', icon: 'krone', text: 'Der König schenkt dir eine kleine Lichtung mit einer Siedlung, einem Lager, einem Wald und einem Acker. Es ist ein Frühlingsmorgen.',
        lines: ['Ein Tag dauert etwa 5 Minuten. Am Licht siehst du die Tageszeit, oben rechts steht die Uhr. Von 8 bis 18 Uhr arbeiten deine Einwohner.'] },
      { title: 'Deine Einwohner', icon: 'leute', text: 'In deiner Siedlung wohnen und schlafen 3 Einwohner, einer arbeitet schon auf dem Acker. Tippe eine Landschaft an und setze mit „+“ weitere Einwohner darauf.',
        lines: ['Jeder füllt einen Korb, trägt ihn selbst ins Lager (dort liegt dein ganzer Vorrat) und geht zurück. Kurze Wege sparen Zeit, auf Straßen geht es doppelt so schnell.',
          'Abends isst jeder Einwohner 1 Getreide. Bleibt Essen übrig, ziehen neue Leute zu.'] },
      { title: 'Mithelfen und verkaufen', icon: 'hand', text: 'Du selbst kannst jeden Tag 3-mal mithelfen. Dafür spielst du ein kleines Spiel, das zur Landschaft passt: Holz hacken, Ähren schneiden, Schafe scheren ... Je besser, desto mehr Körbe (bis zu 3).',
        lines: ['Rohstoffe legst du auf den Marktkarren (Knopf Markt), er verkauft sie über Nacht. Mit den Talern kaufst du im Laden Land und Gebäude.',
          'Der König hat drei Aufträge für dich (Knopf König). Wer sie schafft, steigt im Rang auf.', 'Ist ein Fenster offen, steht die Zeit still. Ab 18 Uhr kannst du schlafen gehen.'] },
    ], () => this.refresh());
  }
  migratedNote() {
    this.hud.herald([
      { title: 'Neues im Fürstenhof', icon: 'krone', text: 'Alles Gebaute steht noch, und deine Einwohner arbeiten weiter wie bisher. Neu ist: Jetzt wird alles getragen.',
        lines: ['Jeder füllt einen Korb, bringt ihn zum nächsten Lager und geht zurück. Mit dem Knopf „Leute“ gibst du jedem seine Aufgabe: Arbeiten und Tragen, Nur Arbeiten oder Nur Tragen.'] },
      { title: 'Werkstätten und gutes Essen', icon: 'hammer', text: 'Sägewerk, Mühle, Ziegel-Brennerei, Manufaktur und Eisengießerei sind jetzt auch Werkstätten. Tippe sie an und setze mit „+“ jemanden hinein.',
        lines: [`Im Laden gibt es den neuen Reiter „Werkstätten“. Mit Getreide im Bauch arbeiten alle mit ${FOOD_TEMPO.getreide} % Tempo, mit Brot mit ${FOOD_TEMPO.brot} %. Werkzeug macht noch schneller.`] },
    ], () => this.refresh());
  }

  // Spielstände aus der vorigen Fassung: was neu ist
  newsNote(n) {
    const river = [
      { title: 'Dein Tal hat mehr Platz', icon: 'leute', text: 'Zwischen deinen Gebäuden ist jetzt richtig Platz, und deine Leute sehen ganz neu aus. Wo eine Straße ist, laufen sie auch auf der Straße. Überall sonst treten sie sich kleine Wege.',
        lines: ['Alles, was du gebaut hast, steht noch da, wo es war.'] },
      { title: 'Wasser für dein Tal', icon: 'kahn', text: `Im Laden gibt es unter „Orte“ jetzt <b>Bach graben</b>. Zieh mit dem Finger vom Strom links aus durch dein Tal. Das erste Stück kostet ${BACH} Taler, und am nächsten Morgen kommt das Wasser.`,
        lines: ['Häuser und Felder am Wasser bekommen von selbst einen Steg. Kähne bringen ihre Waren dann mit der Strömung weiter, ganz ohne Träger.', 'Der beste Trick: Felder und Werkstätten weiter oben am Bach, das Lager weiter unten.'] },
    ];
    // Fassung 10: Graphen, Versetzen, drei Ziele, Eis und ruhigerer Zuzug
    const neu = [
      { title: 'Graphen im Warenbuch', icon: 'waren', text: 'Ganz oben im Warenbuch (Knopf „Waren“) siehst du jetzt für jeden Tag, wie viel hergestellt, verbraucht und verkauft wurde. Tippe auf einen Balken, dann stehen die genauen Zahlen da.',
        lines: ['Du kannst dir auch nur eine Gruppe oder eine einzelne Ware anschauen, und dazu deine Taler und deine Einwohner.'] },
      { title: 'Umbauen ist jetzt leichter', icon: 'hammer', text: 'Häuser, Felder und Siedlungen kannst du <b>versetzen</b>: Ort antippen, dann „Versetzen“. Stufe, Vorräte und Leute ziehen mit um.',
        lines: ['Was du heute erst gebaut hast, kannst du bis zum Abend umsonst wieder wegnehmen. Später bekommst du beim Abreißen die Hälfte von allem zurück, auch von den Baustoffen.', 'Unten links stehen jetzt drei Ziele auf einmal. Und unter der Uhr kannst du den Tag schneller laufen lassen.'] },
      { title: 'Ein ruhigerer Anfang, ein echter Winter', icon: 'schnee', text: 'Neue Einwohner kommen jetzt langsamer ins Tal. Am Anfang zieht nur jede zweite Nacht jemand zu, mit jedem Rang werden es mehr.',
        lines: ['Jedes Wasser friert im Winter zu. Boote fahren dann nicht, dafür laufen alle einfach übers Eis.', `Körbe am Steg zu verladen dauert jetzt ${RAFT_LOAD} Minuten, und jedes neue Stück Wasser kostet etwas mehr als das vorige.`] },
    ];
    // Fassung 11: Roden, Feste, Schwung
    const land = [
      { title: 'Hinter dem Wald geht es weiter', icon: 'beil', text: 'Dein Tal ist jetzt viel größer. Rundherum stehen fünf Waldstücke, die du <b>roden</b> kannst. Das bringt neue Felder, viel Holz und jedes Mal einen Fund.',
        lines: [`${this.h.rank >= CLEAR_RANK ? 'Du darfst schon anfangen' : `Ab dem Rang ${RANKS[CLEAR_RANK].name} darfst du anfangen`}: Tippe auf den Wald oder im Laden unter „Orte“ auf „Wald roden“.`] },
      { title: 'Vier Feste im Jahr', icon: 'kalender', text: 'Am 7. Tag jeder Jahreszeit feiert dein Dorf: <b>Frühlingsmarkt, Sommerturnier, Erntefest und Wintermarkt</b>. Jedes Fest hat drei Aufgaben, und jede ist ein Stern.',
        lines: [`Ein Stern macht ${CHEER_DAYS} Tage gute Laune, zwei bringen Wissen dazu, und bei drei Sternen suchst du dir ein Geschenk aus.`, 'Tippe auf den Kalender unter der Uhr, dort steht alles.'] },
      { title: 'Mithelfen mit Schwung', icon: 'hand', text: `Schaffst du beim Mithelfen drei Sterne, packt alle der Ehrgeiz: Auf diesem Feld arbeiten sie dann bis zum Abend <b>${SCHWUNG} % schneller</b>.` },
    ];
    // Fassung 12: Forschungsbaum, neue Waren, Entscheidungen, Gunst
    const baum = [
      { title: 'Der neue Forschungsbaum', icon: 'buch', text: `Aus dem Fähigkeitenbaum ist ein richtiger <b>Forschungsbaum</b> geworden, mit sechs Ästen und viel mehr zu entdecken. Was du schon hattest, bleibt natürlich.`,
        lines: [`Neu sind zehn <b>Weggabelungen</b>, zum Beispiel: ${FORKS.weg[0].name} oder ${FORKS.weg[1].name}? Du bekommst immer nur eins von beiden.`, `${this.h.wissen ? `Du startest mit <b>${this.h.wissen} Wissen</b>. ` : ''}Mehr bekommst du für Ziele, neue Ränge und aus der Schreibstube. Der Knopf ist im Laden, oder du tippst oben auf dein Wissen.`] },
      { title: '15 neue Waren', icon: 'kerzen', text: 'Aus Wald, Feld und Fluss kommen jetzt auch <b>Honig, Flachs und Fisch</b>. Daraus werden Kerzen, Lebkuchen, Met, Räucherfisch, Papier, Bücher, Lauten und noch mehr.',
        lines: ['Vieles davon benutzt dein Dorf selbst: Mit Kerzen arbeiten die Werkstätten bis 20 Uhr, mit Papier schreibt die Schreibstube doppelt so viel Wissen auf.'] },
      { title: 'Jetzt entscheidest du', icon: 'krone', text: 'Bei fast jedem Ereignis hast du jetzt <b>zwei Möglichkeiten</b>. Und der König merkt sich, wie du mit seinen Wünschen umgehst.',
        lines: [`Ein erfüllter Wunsch bringt ein Herz, ein verpasster kostet eins. Ab ${GUNST_GOOD} Herzen zahlt er mehr. Du siehst sie unter „König“.`, ...(H.level(this.h, 'schreibstube') ? ['In der alten Fassung hat deine <b>Schreibstube</b> durch einen Fehler nachts kein Wissen gebracht. Das ist repariert, und du hast 30 Wissen dafür bekommen.'] : [])] },
    ];
    // Fassung 13: Bäche, großer Fluss, Wasserrad
    const bach = [
      { title: 'Kleine Bäche', icon: 'bach', text: 'Im Laden gibt es unter „Orte“ jetzt <b>Bach graben</b>. Ein Bach läuft zwischen deinen Häusern hindurch und braucht kein eigenes Feld mehr.',
        lines: [`Auf ihm fahren kleine Kähne, da passen höchstens ${BACH_RAFT} Körbe drauf. Wege führen von selbst über kleine Stege.`, Object.values(this.h.grid).some(c => c.type === 'water') ? 'Dein alter Fluss bleibt, wie er ist. Er zählt jetzt als <b>großer Fluss</b>, und du darfst ihn weiter ausbauen.' : 'Den <b>großen Fluss</b> mit richtigen Flößen gibt es später auch. Er steht im Forschungsbaum.'] },
      { title: 'Das Wasserrad', icon: 'wasserrad', text: `Am großen Fluss kann jetzt ein <b>Wasserrad</b> stehen. Es treibt alle passenden Werkstätten direkt daneben an, sie sind dann ${WHEEL}\u00a0% schneller. Erforsche es im Forschungsbaum unter „Dorf und Hof“.`,
        lines: [...(Object.values(this.h.grid).some(c => c.rad) ? ['An deinen Mühlen am Fluss steht schon eins, geschenkt.'] : []), 'Zwei neue Werkstätten laufen nur mit einem Rad: Im <b>Hammerwerk</b> entsteht Stahlwerkzeug, das beste von allen. Die <b>Ölmühle</b> macht Seife für dein Badhaus.'] },
    ];
    // Fassung 14: Siedlungen sind zum Wohnen da, abgegeben wird im Lager
    bach.push({ title: 'Alles kommt ins Lager', icon: 'haus', text: 'In deinen Siedlungen und Städten wird jetzt nur noch <b>gewohnt und geschlafen</b>. Alle Waren kommen ins <b>Lager</b>, und abends laufen deine Leute nach Hause.',
      lines: ['In deinem Tal steht dafür ein neues Lager, geschenkt. Wenn die Wege sonst zu lang wären, sind es auch mehrere.', 'Tipp: Ein Lager nah an deinen Feldern und Werkstätten spart viel Weg. Du kannst Lager auch versetzen.'] });
    const show = pages => this.hud.herald([...pages, ...neu, ...land, ...baum, ...bach], () => this.refresh());
    if (n === 14) { this.hud.herald(bach.slice(-1), () => this.refresh()); return; }
    if (n === 13) { this.hud.herald(bach, () => this.refresh()); return; }
    if (n === 12) { this.hud.herald([...baum, ...bach], () => this.refresh()); return; }
    if (n === 11) { this.hud.herald([...land, ...baum, ...bach], () => this.refresh()); return; }
    if (n === 10) { show([]); return; }
    if (n === 9) { show(river); return; }
    const hof = [
      { title: 'Hofwaren', icon: 'kutsche', text: 'Aus deinen besten Waren entsteht jetzt noch etwas Besseres: Kutschen, Festtafeln, Ritterausrüstungen, Schatztruhen, Festbankett und Kronen.',
        lines: [`${this.h.rank >= 3 ? 'Im Laden gibt es dafür' : 'Ab dem Rang Herzog gibt es dafür im Laden'} vier neue Werkstätten: Wagnerei, Hofausstatter, Waffenkammer und Hofküche. Sie dürfen auch am Rand des Tals stehen.`, 'Vieles davon benutzt du selbst: Kutschen helfen deinen Trägern, Ritter vertreiben Räuber, und Schatztruhen schaffen Platz.'] },
      { title: 'Meisterwerke', icon: 'thron', text: 'Ab dem Rang Erzherzog kannst du drei Meisterwerke bauen: Turmuhr, Königskutsche und Thronsaal. Jedes gibt es nur einmal, und du stellst es in deinem Tal auf.',
        lines: ['Und es gibt einen neuen höchsten Rang: Du kannst jetzt selbst <b>König</b> werden!', 'Im Warenbuch (Knopf „Waren“) siehst du alle neuen Ketten.'] },
    ];
    const wait = H.allPicks(this.h).length;
    const leute = [
      { title: 'Deine Leute können jetzt mehr', icon: 'm_lehrling', text: 'Aus „Handwerkern“ werden richtige Berufe: <b>Koch, Schneider, Schreiner, Schmied und Baumeister</b>. Jeder Beruf hat jetzt zehn Stufen statt drei Sterne.',
        lines: [`Jede Stufe macht ${LEVEL_TEMPO} % schneller. Aus deinen Sternen sind Stufen geworden, niemand hat etwas verlernt.`, `Wer Stufe ${MASTER} schafft, ist Meister. Wer daneben arbeitet, lernt doppelt so schnell.`] },
      { title: 'Fähigkeiten und Eigenschaften', icon: 'fx_guete', text: `Auf Stufe ${PICK_AT[0]} und ${PICK_AT[1]} suchst du für jeden eine von zwei <b>Fähigkeiten</b> aus. Außerdem hat jetzt jeder eine <b>Eigenschaft</b>: Frühaufsteher, Vielfraß, Schlaukopf und andere.`,
        lines: [wait ? `<b>${wait === 1 ? 'Eine Fähigkeit wartet' : `${wait} Fähigkeiten warten`} schon auf deine Wahl.</b> Du findest sie unter „Leute“, Reiter „Können“. Dort kannst du sie auch automatisch aussuchen lassen.` : 'Du findest alles unter „Leute“ im neuen Reiter „Können“.', 'Mit „Alle nach Können verteilen“ bekommt jeder die Arbeit, die am besten passt.'] },
    ];
    if (H.quiet(this.h)) leute.push(this.quietPage());
    if (n === 8) { show([...leute, ...river]); return; }
    if (n === 7) { show([...hof, ...leute, ...river]); return; }
    show([...(n === 6 ? [] : [
      { title: 'Post vom König!', icon: 'krone', text: 'Der König hat von deinem Tal gehört. Ab jetzt hat er <b>Aufträge</b> für dich. Schaffst du alle drei, steigst du im Rang auf und bekommst etwas Neues.',
        lines: ['Dazu schickt er immer wieder kleine Wünsche, die er doppelt bezahlt. Alles findest du unter dem neuen Knopf „König“.'] },
      { title: 'Was sonst noch neu ist', icon: 'karren', text: 'Die Preise auf dem Markt ändern sich: Manche Waren sind gefragt, und wer viel vom Gleichen verkauft, bekommt weniger dafür.',
        lines: ['Morgens kann etwas passieren: ein Händler, ein Fest, ein Sturm oder Räuber.', 'Deine Gebäude wachsen jetzt mit jeder Stufe, und unter „Leute“ kannst du alle Freien auf einmal verteilen.'] },
    ]),
      { title: 'Neues für deine Werkstätten', icon: 'arbeiter', text: 'Deine Werkstätten können jetzt viel mehr! Ab Stufe 2 und 3 lernen sie <b>neue Rezepte</b>, zum Beispiel Kuchen, Truhen oder Prachtkleider.',
        lines: ['Tippe eine Werkstatt an und dann auf „Einstellen“. Dort legst du fest, was zuerst gemacht wird und wie viel davon genügt.', `Ab Stufe ${ADD_FROM} bekommt jede Werkstatt einen Anbau. Bis du etwas änderst, macht jede genau das weiter, was sie bisher gemacht hat.`] },
      { title: 'Gute Ware, lange Ketten', icon: 'standuhr', text: 'Jede Ware hat jetzt eine <b>Güte</b>. Geübte Leute und gute Zutaten machen sie besser, und bessere Ware ist mehr wert.',
        lines: ['Im Forschungsbaum warten Käserei, Glashütte und Uhrmacher. Weiden, Hügelland und Gebirge können dann auch Milch, Sand und Edelsteine liefern.', 'Der neue Knopf „Waren“ öffnet das Warenbuch. Es zeigt dir jede Kette und wo es gerade hakt.'] },
      ...hof, ...leute, ...river,
    ]);
  }

  // ---------- Takt ----------
  paused() {
    return document.hidden || this.ending || !!this.pick || !!this.dig || this.app.busy || this.hud.modalOpen() || this.hud.heraldOpen();
  }
  loop() {
    const h = this.h;
    if (!h) return;
    const now = performance.now(), dt = Math.min(0.5, (now - this.last) / 1000);
    this.last = now;
    if (!this.paused()) {
      const before = h.clock;
      h.time += dt;
      const got = H.tick(h, dt * (this.fast ? FAST : 1) * DAY_MIN / paceSec(h.pace));
      this.baskets(got);
      this.timeEvents(before, h.clock);
      const up = h.today.grown?.length || 0;
      if (up > (this.grownN || 0)) { const g = h.today.grown[up - 1], f = h.folk.find(o => o.id === g.id); this.app.sfx.play('medal'); this.hud.toast(`<b>${H.nameOf(f)}</b> ist jetzt ${kindName(f, g.kind)} Stufe ${g.lvl}!${g.lvl >= MASTER ? ` Das Tal hat ${she(f) ? 'eine neue Meisterin' : 'einen neuen Meister'}.` : ''}`); }
      this.grownN = up;
      const done = H.checkGoal(h);
      if (done) this.goalDone(done);
      if (this.rankCheck() || this.workNote() || landNote(this) || this.quietNote()) return;
      // Festtag, 18 Uhr: Das Festfenster geht von selbst auf (einmal)
      if (H.festOpen(h) && this.festAsked !== h.day && !this.placing) { this.festAsked = h.day; this.sel = null; this.fast = false; this.refresh(); this.app.sfx.play('fanfare'); festModal(this); return; }
      this.lesson();
      if (H.dayOver(h)) { this.night(); return; }
    }
    this.updateDay();
    this.updateBar();
    if (this.sel && now - (this.panelAt || 0) > 1000) { this.panelAt = now; this.showPanel(); }
    if (now - this.lastSave > 10000) { this.lastSave = now; this.save(); }
  }
  // Was im Vorrat (oder in der Kasse) ankommt: kleine Zahl über dem Ort
  baskets(list) {
    if (H.quiet(this.h)) { this.basketSum(list); return; }
    if (!list.length) return;
    for (const b of list) {
      const p = this.app.toScreen(this.world.cellPos(b.x, b.y));
      if (p.x < -C * p.z || p.y < -C * p.z || p.x > this.app.w || p.y > this.app.h) continue; // nicht im Bild
      this.hud.float(p.x + C * p.z / 2, p.y, `+${b.n}${ic(b.res)}`);
    }
    // Klang höchstens alle 2 Sekunden (bei vielen Feldern sonst zu unruhig)
    const now = performance.now();
    if (now - (this.sfxAt || 0) > 2000) { this.sfxAt = now; this.app.sfx.play('harvest'); }
  }
  // Aufgeräumtes Tal: Was ankommt, wird je Ware gesammelt. Höchstens jede Sekunde steigt eine Zahl auf.
  basketSum(list) {
    const sum = (this.sums ||= new Map()), now = performance.now();
    for (const b of list) { const s = sum.get(b.res) || { n: 0 }; sum.set(b.res, { n: s.n + b.n, x: b.x, y: b.y }); }
    if (!sum.size || now - (this.sumAt || 0) < 1100) return;
    const top = this.$('hofbar').getBoundingClientRect().bottom, low = this.$('hofbtns').getBoundingClientRect().top;
    for (const [g, b] of sum) {
      const p = this.app.toScreen(this.world.cellPos(b.x, b.y));
      sum.delete(g);
      if (p.x < 0 || p.x > this.app.w - C * p.z || p.y < top + 20 || p.y > low - 10) continue;
      this.sumAt = now;
      this.hud.float(p.x + C * p.z / 2, p.y, `+${num(b.n)}${ic(g)}`);
      break;
    }
    if (now - (this.sfxAt || 0) > 4000) { this.sfxAt = now; this.app.sfx.play('harvest'); }
  }
  // Besondere Uhrzeiten
  timeEvents(from, to) {
    const at = m => from < m && to >= m;
    if (at(H.workFrom(this.h))) { this.hud.toast(`${H.startHour(this.h)} Uhr: ${H.level(this.h, 'turmuhr') ? 'Die Turmuhr läutet, die' : 'Die'} Arbeit beginnt.`); this.app.sfx.play('sun'); }
    // Vorspulen hört von selbst auf: am Feierabend und (im kleinen Tal) wenn irgendwo etwas Neues hakt
    if (this.fast && at(WORK_TO)) this.fast = false;
    if (this.fast && !H.quiet(this.h)) {
      const p = H.problems(this.h).find(p => !this.seenProb.has(p.k + p.why));
      if (p) { this.fast = false; this.hud.toast(this.problemText(p)); }
    }
    if (at(WORK_TO) && !H.festOpen(this.h)) {
      const v = H.cartValue(this.h);
      this.hud.toast(`18 Uhr: Feierabend! ${v ? `Der Marktkarren fährt los (${v} Taler).` : 'Der Marktkarren ist leer.'} Du kannst jetzt schlafen gehen.${this.h.folk.some(f => f.late) ? ' Mit Kerzen und Laternen wird noch bis 20 Uhr gearbeitet, auch wenn du schon schläfst.' : ''}`);
      this.app.sfx.play('night');
    }
    if (at(DAY_MIN - 60)) this.hud.toast('Es ist 1 Uhr nachts. Um 2 Uhr fallen dem Fürsten die Augen zu.');
  }
  goalDone(g) {
    this.app.sfx.play('find');
    this.hud.toast(`Geschafft: ${g.text}<br>Belohnung: <b>${g.reward} Taler</b>`);
    this.updateGoal();
  }

  // ---------- Träger-Lernpartie (Texte in hofcoach.js) ----------
  lesson() {
    const h = this.h;
    if (h.lesson === 'done' || this.placing || this.pick || this.dig || this.sel) return;
    if (h.lesson !== 'go') {
      const k = h.special && H.bestTeam(h);
      if (k) this.startLesson(k);
      return;
    }
    // Feld weg, umverteilt oder Winter: ein anderes nehmen oder später noch einmal
    if (H.teamGain(h, h.lessonAt)?.ok) return;
    const k = H.bestTeam(h);
    if (k) h.lessonAt = k; else h.lesson = null;
    this.refresh();
  }
  startLesson(k) {
    const h = this.h;
    this.sel = null; this.open = null;
    this.hud.closeModal();
    h.lesson = 'go'; h.lessonAt = k;
    this.refresh();
    this.app.sfx.play('event');
    this.hud.herald(lessonPages(h, k, placeName(h, k)), () => { this.last = performance.now(); this.refresh(); });
  }

  // Ein Meisterwerk ist im Vorrat angekommen
  // Einmal erklären, warum plötzlich weniger Leute zu sehen sind
  quietPage() {
    this.h.quietSeen = true;
    return { title: 'Aufgeräumtes Tal', icon: 'leute', text: `In deinem Tal leben jetzt ${H.population(this.h)} Einwohner. Damit du den Überblick behältst, siehst du auf jedem Feld nur noch einen davon. In den Werkstätten arbeiten alle drinnen.`,
      lines: ['Tippe auf einen Ort, dann siehst du dort wieder alle Leute und ihre Wege.', 'Möchtest du immer alle sehen? Das stellst du im Menü unter „Tal zeigen“ um.'] };
  }
  quietNote() {
    if (this.h.quietSeen || !H.quiet(this.h) || this.placing || this.pick || performance.now() - this.since < 5000) return false;
    this.hud.herald([this.quietPage()], () => { this.last = performance.now(); this.refresh(); });
    this.save();
    return true;
  }
  workNote() {
    const h = this.h, g = MEISTER.find(g => h.res[g] >= 1 && !h.bought[g] && !h.workSeen?.includes(g));
    if (!g) return false;
    (h.workSeen ||= []).push(g);
    this.placing = null; this.pick = null; this.sel = null; this.open = null;
    this.hud.closeModal();
    this.save();
    this.refresh();
    this.app.sfx.play('fanfare');
    this.hud.herald([{ title: `Meisterwerk: ${RES_NAME[g]}`, icon: g, text: 'Deine besten Handwerker haben es geschafft! So etwas gibt es kein zweites Mal im Königreich.', html: `<div class="workpic">${img(cardArtUrl(g, 64, 52, 'a'))}</div>`,
      lines: ['Du findest es im Laden unter „Gebäude“. Such ihm einen schönen Platz aus, das Aufstellen kostet nichts mehr.'] }], () => { this.last = performance.now(); this.refresh(); });
    return true;
  }

  // ---------- Aufstieg im Rang ----------
  rankCheck() {
    const n = H.checkRank(this.h);
    if (!n) return false;
    this.placing = null; this.pick = null; this.sel = null; this.open = null;
    this.hud.closeModal();
    this.save();
    this.refresh();
    this.fast = false;
    this.app.sfx.play('fanfare');
    for (const [x, y, c] of H.cells(this.h)) if (c.type === 'settlement' || c.type === 'city') {
      const p = this.world.cellPos(x, y);
      this.world.sparkle(x, y); this.world.dust(p.x + 12, p.y + 8, '#ffd84a', 16);
    }
    const next = n.orders.length ? 'Der König hat schon neue Aufträge für dich. Du findest sie unter „König“.' : '';
    this.hud.herald([
      { title: `Du bist jetzt ${n.name}!`, icon: 'krone', text: this.h.rank === RANKS.length - 1 ? 'Der alte König nimmt seine Krone ab und setzt sie dir auf. Das ganze Reich feiert mit!' : 'Der König ist stolz auf dich und dein Tal.', html: `<div class="rankup">${this.rankSteps()}</div>`,
        lines: n.taler ? [`Er schickt dir <b>${num(n.taler)} Taler</b>.`] : [] },
      { title: n.gift[1], icon: 'geschenk', text: n.gift[2], lines: [n.more, next].filter(Boolean) },
    ], () => { this.last = performance.now(); this.refresh(); });
    return true;
  }
  rankSteps() {
    return `<div class="ranks">${RANKS.map((r, i) => `<span class="${i < this.h.rank ? 'past' : i === this.h.rank ? 'now' : ''}">${ic('krone')}<small>${r.name}</small></span>`).join('')}</div>`;
  }

  // ---------- Die Nacht ----------
  sleep() {
    if (!H.canSleep(this.h) || this.ending) return;
    this.h.clock = DAY_MIN;
    this.night();
  }
  night() {
    if (this.ending) return;
    this.ending = true; this.fast = false;
    this.placing = null; this.pick = null; this.sel = null; this.open = null;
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
    const got = things(r.got), sold = things(r.cart);
    const lines = [];
    if (r.coins) lines.push(`Die Münzgießerei hat <b>${num(r.coins)} Taler</b> geprägt.`);
    lines.push(sold ? `Der Marktkarren hat verkauft: ${sold} für <b>${num(r.taler)} Taler</b>.` : 'Der Marktkarren blieb leer.');
    const ate = things(r.ate);
    if (r.fed) lines.push(`Zum Abendessen gab es: ${ate}`);
    else lines.push(`<b>Hunger!</b> ${r.hungry === 1 ? 'Ein Einwohner hat' : `${r.hungry} Einwohner haben`} nicht genug bekommen und ${r.hungry === 1 ? 'arbeitet' : 'arbeiten'} heute nur mit ${FOOD_TEMPO.hunger} % Tempo. ${ate ? `Gegessen wurde: ${ate}` : 'Der Vorrat war leer.'}`);
    if (r.beer || r.met) lines.push(`Im Wirtshaus wurden ${[r.beer ? `${r.beer} Bier` : '', r.met ? `${r.met} Met` : ''].filter(Boolean).join(' und ')} ausgeschenkt. Die gute Laune spricht sich herum.`);
    if (r.licht) lines.push(`Gestern Abend haben ${r.licht === 1 ? 'eine Kerze' : `${r.licht} Kerzen`} gebrannt: In den Werkstätten wurde bis 20 Uhr gearbeitet.`);
    if (r.brille) lines.push(`${r.brille === 1 ? 'Eine Brille ist' : `${r.brille} Brillen sind`} in der Schreibstube angekommen. Jede bringt ab jetzt ${GLASSES_WISSEN} Wissen mehr in der Nacht.`);
    if (r.wissen) lines.push(`Die Schreibstube hat <b>${r.wissen} Wissen</b> aufgeschrieben${r.papier || r.buch ? ` (${[r.papier ? `${r.papier} Papier verbraucht` : '', r.buch ? 'dazu ein Buch gelesen' : ''].filter(Boolean).join(', ')})` : ''}. Du hast jetzt ${this.h.wissen}.`);
    if (r.kloster) lines.push(`Im alten Kloster habt ihr ${r.kloster} Wissen gefunden.`);
    if (r.fest) lines.push(festLine(r.fest));
    if (h.rode.now && H.clearPart(h) >= 0.01) lines.push(`Im ${areaName(h.rode.now.id)} sind ${Math.round(H.clearPart(h) * 100)} % der Bäume gefällt.`);
    if (r.dug) lines.push('<b>Das Wasser ist da!</b> Dein Graben ist vollgelaufen. Wer am Wasser liegt, hat einen Steg bekommen.');
    if (r.seife) lines.push(`Im Badhaus wurden <b>${r.seife}</b> ${ic('seife', 'inl')} Seife verbraucht. Heute sind alle noch flotter.`);
    if (r.tools) lines.push(`${r.tools === 1 ? 'Ein Einwohner hat' : `${r.tools} Einwohner haben`} neues Werkzeug bekommen.`);
    if (r.wagen) lines.push(`${r.wagen === 1 ? 'Ein Träger fährt' : `${r.wagen} Träger fahren`} ab heute mit einer Kutsche und ${r.wagen === 1 ? 'nimmt' : 'nehmen'} doppelt so viel mit.`);
    if (r.laterne) lines.push(`${r.laterne === 1 ? 'Ein Träger hat eine Laterne' : `${r.laterne} Träger haben Laternen`} bekommen und ${r.laterne === 1 ? 'läuft' : 'laufen'} ab heute bis 20 Uhr.`);
    if (r.stiefel) lines.push(`${r.stiefel === 1 ? 'Ein Einwohner hat' : `${r.stiefel} Einwohner haben`} warme Filzstiefel bekommen.`);
    if (r.familie) lines.push(`Die Leute vom Tor sind geblieben: <b>${r.familie === 1 ? 'Ein neuer Einwohner' : `${r.familie} neue Einwohner`}</b>.`);
    if (r.gesell) lines.push(`Der Wandergeselle ist weitergezogen und hat dir <b>${r.gesell} Wissen</b> dagelassen.`);
    if (r.pruefer) lines.push('Der Prüfer des Königs ist mit leeren Händen abgereist. Die Gunst des Königs ist um ein Herz gesunken.');
    if (r.moved) lines.push(`<b>${r.moved === 1 ? 'Ein neuer Einwohner zieht' : `${r.moved} neue Einwohner ziehen`}</b> ins Tal.`);
    else if (r.fed && r.space <= 0) lines.push('Alle Wohnplätze sind belegt. Eine neue Siedlung bringt Platz für mehr Einwohner.');
    else if (r.fed && r.season !== 3 && r.slow) lines.push(`Heute ist niemand zugezogen. ${RANKS[h.rank + 1] ? `Als ${H.rankOf(h).name} ${comeText(h)}, mit jedem Rang kommen mehr.` : ''}`);
    else if (r.fed && r.season !== 3) lines.push('Niemand ist zugezogen: Dafür muss nach dem Essen noch etwas Getreide oder Brot übrig sein.');
    if (r.loot) lines.push(`<b>Räuber vertrieben!</b> Deine Ritter haben alle ${r.band} Räuber in die Flucht geschlagen. Die Bande hat <b>${num(r.loot)} Taler</b> liegen lassen.`);
    else if (r.stolen && r.knights) lines.push(`<b>Räuber!</b> Deine Ritter haben ${r.knights} von ${r.band} vertrieben. ${Object.keys(r.stolen).length ? `Die anderen haben ${things(r.stolen)} gestohlen.` : 'Die anderen fanden nichts, was sich lohnt.'}`);
    else if (r.stolen) lines.push(Object.keys(r.stolen).length ? `<b>Räuber!</b> Sie haben in der Nacht ${things(r.stolen)} gestohlen.` : 'Die Räuber waren da, aber sie fanden nichts, was sich lohnt.');
    const grown = grownPages(h, r.grown || []);
    lines.push(...grown.lines);
    if (r.konrad) lines.push(`Vogt Konrad hat ${plural(r.konrad, 'Einwohner', 'Einwohnern')} eine Arbeit gegeben.`);
    if (r.fedWinter) lines.push('Dein Tal ist satt durch den Winter gekommen!');
    const pages = [{ title: `Nacht-Bericht · ${SEASON_NAME[r.season]}, Tag ${H.dayInSeason(r.day)}`, icon: 'mond',
      text: got ? `Heute im Vorrat angekommen: ${got}` : 'Heute ist nichts im Vorrat angekommen.', lines }, ...grown.pages];
    if (r.newSeason !== null) {
      const s = r.newSeason, more = [];
      if (s === 2) more.push(`Für den Winter brauchst du etwa <b>${H.mouths(h) * (H.chose(h, 'winter', 0) ? 1 : 2) * SEASON_DAYS} Getreide</b> (7 Tage, ${H.chose(h, 'winter', 0) ? 1 : 2} je Einwohner)${H.chose(h, 'winter', 0) ? '' : ' oder halb so viel Brot'}.${H.known(h, 'raeucherei') ? ' Auch Räucherfisch macht satt, einer je Einwohner reicht.' : ''} Ins Lager passen ${H.cap(h)} von jeder Sorte.`);
      if (s === 3) more.push(`Im Lager liegen ${h.res.getreide} Getreide und ${h.res.brot} Brot. Jeden Abend brauchen deine Einwohner ${H.eatNeed(h)} Getreide oder ${H.mouths(h)} Brot.`);
      if (r.ice === 'zu') more.push('<b>Das Wasser ist zugefroren.</b> Bis zum Frühling fahren keine Kähne und Flöße, und Wasserräder stehen still. Wer am Wasser arbeitet, trägt seine Körbe wieder selbst oder braucht einen Träger. Dafür kann man übers Eis laufen.');
      if (r.ice === 'auf') more.push('<b>Das Eis ist geschmolzen.</b> Deine Boote fahren wieder.');
      pages.push({ title: `Der ${SEASON_NAME[s]} beginnt`, icon: SEASON_ICON[s], text: SEASON_TEXT[s], lines: more });
    }
    if (r.newSeason !== null) pages[pages.length - 1].lines.push(this.trendText());
    if (r.newFest && h.fest) pages.push(newFestPage(h));
    if (r.wishLost) pages.push({ title: 'Zu spät!', icon: 'krone', text: 'Der König hat sich seinen Wunsch nun woanders erfüllt.', lines: r.wishLost.taler ? [`Für das, was du schon geliefert hast, schickt er dir ${num(r.wishLost.taler)} Taler.`] : ['Das ist nicht schlimm. Bald hat er einen neuen.'] });
    if (r.wish) pages.push({ title: 'Ein Wunsch vom König', icon: 'krone', text: `Der König möchte ${things(r.wish.give)} haben und zahlt dafür <b>${num(r.wish.pay)} Taler</b>. Das ist ${H.wishPay(h) > 2 ? 'das Dreifache' : 'mehr als doppelt so viel wie'} ${H.wishPay(h) > 2 ? 'vom normalen Preis, denn du bist in der Königskutsche vorgefahren' : 'der normale Preis'}.`, lines: [`Du hast ${WISH_DAYS} Tage Zeit. Liefern kannst du unter „König“, auch in Teilen.`] });
    if (r.event) {
      const e = r.event, E = EVENTS[e.type], todo = H.eventOpen(h);
      pages.push({ title: E.name, icon: EVENT_ICON[e.type], kind: e.type === 'raeuber' ? 'raeuber' : undefined, text: E.text(e), lines: todo ? ['Was möchtest du tun? Tippe unten links auf das Schild.'] : [] });
    }
    this.app.sfx.play(r.event?.type === 'raeuber' ? 'robber' : r.newSeason !== null ? 'season' : 'morning');
    this.hud.herald(pages, () => {
      this.hud.toast(`Guten Morgen! ${dayName(h)}. Du kannst heute ${H.deedsPerDay(h)}-mal mithelfen.`);
      this.refresh();
    });
  }

  // ---------- Anzeige ----------
  refresh() {
    if (!this.h) return;
    const h = this.h, grid = {};
    for (const [k, c] of Object.entries(h.grid)) {
      const stock = H.workersAt(h, k).length;
      grid[k] = { ...this.cellArt(c), ...(c.type === 'land' || (c.type === 'building' && H.isShop(c)) ? { stock } : {}) };
    }
    const targets = this.placing ? (this.placing.move ? H.moveTargets(h, this.placing.move) : H.targets(h, this.placing)) : this.pick ? this.pickTargets().map(H.unkey) : h.lesson === 'go' && !this.sel && h.grid[h.lessonAt] ? [H.unkey(h.lessonAt)] : [];
    this.world.setLand(h.rode.done, landNow(h));
    this.world.setGrid(grid, { targets, ...this.waterNow(), trails: H.trailsOf(h) });
    this.updateBar();
    this.updateGoal();
    updateDig(this);
    this.updatePlace();
    if (this.sel) this.showPanel(); else { this.$('hofpanel').classList.add('hidden'); this.panelOf = null; }
    this.app.queueSave?.();
  }
  // Alles vom Wasser, was nicht im Raster steht (siehe setGrid in world.js)
  waterNow() {
    const h = this.h, m = H.waterMap(h);
    return { docks: m.side, stege: m.steg, bach: Object.fromEntries(Object.entries(h.bach).map(([k, c]) => [k, c.neu ? { up: c.up, neu: 1 } : { up: c.up }])), planks: H.planksOf(h),
      antrieb: Object.fromEntries(Object.keys(h.grid).filter(k => h.grid[k].rad).map(k => [k, H.wheelDrives(h, k)])) };
  }
  nameAt(k) { return placeName(this.h, k); }
  // Ein Feld so, wie die Welt es zeichnet
  cellArt(c) { return c.type === 'water' ? { type: 'water', up: c.up, ...(c.neu ? { neu: 1 } : {}), ...(c.bridge ? { bridge: c.bridge } : {}), ...(c.rad ? { rad: 1 } : {}) } : c.type === 'land' ? { type: 'land', res: c.res, ...(c.alt ? { alt: H.cropOf(c) } : {}) } : c.type === 'building' ? { type: 'building', id: c.id, lvl: c.lvl, ...(c.add ? { add: c.add } : {}) } : c.type === 'find' ? { type: 'find', id: c.id, ...(c.fix ? { fix: 1 } : {}) } : c.type === 'deko' ? { type: 'deko', id: c.id } : { type: c.type }; }
  // Vorschau unter dem Finger beim Platzieren
  ghostCell() {
    const it = this.placing;
    return !it ? null : it.move ? this.cellArt(this.h.grid[it.move]) : it.kind === 'land' ? { type: 'land', res: it.res } : it.kind === 'building' ? { type: 'building', id: it.id, lvl: 1 } : it.kind === 'deko' ? { type: 'deko', id: it.id } : { type: it.kind };
  }
  // Uhr, Kalender und Licht in der Welt
  updateDay() {
    const h = this.h, hour = H.hourOf(h), season = H.seasonOf(h.day);
    const rings = {}, rest = new Set();
    const piles = [], folk = [], busy = H.working(h), at = {}, puffs = new Set();
    let lights = 0;
    // Viele Einwohner: nur das Wichtigste zeigen, am angetippten Ort alles
    const quiet = H.quiet(h), sk = this.sel ? H.key(...this.sel) : null, shown = quiet ? H.shownFolk(h, sk) : null;
    const probs = quiet ? H.mainProblems(h) : H.problems(h), main = new Set(probs.map(p => p.k));
    for (const [k, c] of Object.entries(h.grid)) {
      if (!c.out) continue;
      const n = H.stackOf(h, k);
      const part = Math.min(3, Math.ceil(3 * n / H.stackCap(h, k)));
      if (n > 0 && (!quiet || k === sk || main.has(k))) piles.push({ k, res: Object.keys(c.out)[0], n: part });
    }
    for (const f of h.folk) {
      if (!f.job) continue;
      if (f.job !== 'carry') {
        if (!quiet || f.at === sk) rings[f.at] = Math.max(rings[f.at] || 0, Math.min(0.999, f.p));
        if (c0(h, f.at) === 'land' && H.resting(h, ...H.unkey(f.at))) rest.add(f.at);
      }
      if (!H.working(h, f)) continue;
      const w = H.whereIs(f);
      if (quiet && w.at && c0(h, w.at) === 'building' && w.at === f.at && f.s === 'work' && !f.why) puffs.add(w.at);
      // Abends sieht man auch im aufgeräumten Tal ein paar Träger mit ihren Laternen
      if (quiet && !shown.has(f.id) && (!f.late || !f.laterne || w.at || h.clock < WORK_TO || ++lights > 6)) continue;
      // Im aufgeräumten Tal arbeiten alle drinnen, und niemand wartet vor der Tür
      if (quiet && w.at && w.at !== sk && (w.at !== f.at || c0(h, w.at) !== 'land' || f.job === 'carry')) continue;
      const res = Object.keys(f.load)[0] || null, kind = H.workKind(h, f), master = H.isMaster(f, kind);
      if (w.at) {
        const [x, y] = H.unkey(w.at), i = (at[w.at] = (at[w.at] ?? -1) + 1);
        const [dx, dy] = (c0(h, w.at) === 'land' ? [[2, 5], [-10, 3], [11, 3], [-5, 8], [7, 8]] : [[-5, 7], [6, 8], [-13, 5], [14, 6], [1, 11]])[i] || [];
        if (i < 5) folk.push({ k: w.at, x, y, dx, dy, look: f.id, left: i % 2 === 1, res, mode: f.s === 'work' && !f.why ? 'work' : 'stand', ritter: f.ritter, kind, master, licht: f.laterne && f.job === 'carry' });
        continue;
      }
      const [x, y, dx] = H.along(H.pathOf(h, w.from, w.to), w.k);
      // Jeder läuft ein kleines Stück versetzt, damit sich Leute auf demselben Weg nicht verdecken
      folk.push({ x, y, dx: f.id * 5 % 5 - 2, dy: f.id * 3 % 4 - 1, look: f.id, left: dx < 0 || (!dx && f.id % 2 === 1), res, mode: 'walk', ritter: f.ritter, kind, master, wagen: f.wagen && f.job === 'carry', licht: f.laterne && f.job === 'carry' });
    }
    // Flöße. Ist beim Ziel noch kein Platz, warten sie hintereinander am Steg.
    const wait = {}, rafts = h.floss.map(r => {
      const q = Math.min(1, r.t / H.raftTime(r)), last = r.way[r.way.length - 1], i = q < 1 ? 0 : (wait[last] = (wait[last] || 0) + 1) - 1;
      return { way: r.way, q, back: i * (r.klein ? 19 : 25), go: q < 1, g: r.g, klein: !!r.klein, n: r.klein || Math.max(1, Math.min(3, Math.ceil(r.n / 3))) };
    });
    // Wer rodet, steht bei den Bäumen. Dort wird der Wald im Lauf des Tages weniger.
    folk.push(...rodeFigures(h, quiet));
    if (h.rode.now && this.world.setLand(h.rode.done, landNow(h))) { this.world.rebuild(); this.world.dirty = true; }
    const fest = festScene(h);
    if (fest) folk.push(...festFigures(h, fest, performance.now() / 1000));
    // Wasserräder und was sie antreiben (im Winter stehen sie still)
    const wheels = Object.entries(this.world.antrieb || {}).map(([k, zu]) => ({ k, zu, eis: H.frozen(h) }));
    const warn = probs.filter(p => busy || p.why !== 'zutat').map(p => p.k);
    // Wer wohnt wo? Die Häuser werden der Reihe nach gefüllt (die Neuen ziehen ins letzte Haus mit Platz)
    const houses = Object.entries(h.grid).map(([k, c]) => [k, H.homesIn(h, c)])
      .filter(([, m]) => m > 0).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
    const order = [...h.folk].sort((a, b) => a.id - b.id), homeOf = {}, homes = [];
    let i = 0;
    for (const [k, max] of houses) {
      let n = 0;
      while (n < max && i < order.length) { homeOf[order[i++].id] = k; n++; }
      homes.push({ k, n, max });
    }
    // Morgens laufen alle von zu Hause zur Arbeit, abends wieder zurück (im aufgeräumten Tal nur die, die man auch sonst sieht)
    for (const f of h.folk) {
      const home = homeOf[f.id], ab = h.clock - WORK_TO, an = H.workFrom(h, f) - h.clock, abends = ab >= 0 && ab < HEIM_MIN;
      if (!f.job || !home || H.working(h, f) || this.arrive?.[f.id] !== undefined || !(abends || (an > 0 && an <= HEIM_MIN)) || (quiet && !shown.has(f.id))) continue;
      const w = H.whereIs(f), from = w.at || w.to;
      // Wer abends noch mit einem Korb unterwegs ist, geht von dort aus weiter
      const rest1 = w.at || !abends ? [] : restOf(H.pathOf(h, w.from, w.to), w.k), path = from === home ? [] : H.pathOf(h, abends ? from : home, abends ? home : from);
      const off = rest1.length ? rest1[rest1.length - 1][2] : 0, way = [...rest1, ...path.map(([x, y, n]) => [x, y, n + off])];
      if (way.length < 2) continue;
      const [x, y, dx] = H.along(way, abends ? ab / HEIM_MIN : 1 - an / HEIM_MIN);
      folk.push({ x, y, dx: f.id * 5 % 5 - 2, dy: f.id * 3 % 4 - 1, look: f.id, left: dx < 0 || (!dx && f.id % 2 === 1), res: null, mode: 'walk', ritter: f.ritter, kind: H.workKind(h, f), master: H.isMaster(f, H.workKind(h, f)), licht: f.laterne && f.job === 'carry' });
    }
    // Neue Einwohner kommen am Morgen von links ins Tal gelaufen und gehen zu ihrem Haus
    if (!this.known || this.knownDay === undefined) { this.known = new Set(h.folk.map(f => f.id)); this.arrive = {}; }
    for (const f of h.folk) if (!this.known.has(f.id)) { this.known.add(f.id); this.arrive[f.id] = h.clock; this.newcomers = (this.newcomers || 0) + 1; }
    this.knownDay = h.day;
    if (this.newcomers) { const n = this.newcomers; this.newcomers = 0; if (n) this.hud.toast(`${n === 1 ? 'Ein neuer Einwohner kommt' : `${n} neue Einwohner kommen`} ins Tal!`); }
    for (const [id, t0] of Object.entries(this.arrive)) {
      const f = h.folk.find(x => x.id === +id), k = homeOf[id], q = (h.clock - t0) / 80;
      if (!f || !k || q >= 1 || q < 0) { delete this.arrive[id]; continue; }
      // Von links über die Brücke, dann auf den Wegen bis zur Haustür
      const way = H.pathOf(h, H.GATE, k), p = [[-2.2, way[0][1], 0], ...way.map(([x, y, w]) => [x, y, w + 1])], [x, y, dx] = H.along(p, q);
      folk.push({ x, y, dx: (+id * 5) % 5 - 2, dy: (+id * 3) % 3 - 1, look: +id, left: dx < 0, res: 'tuch', mode: 'walk' });
    }
    this.homesNow = homes;
    // Schilder an den Häusern: im aufgeräumten Tal nur dort, wo noch Platz ist
    const signs = quiet ? homes.filter(p => p.n < p.max || p.k === sk) : homes;
    // Angetipptes Feld: Wege der Leute, die hier arbeiten oder tragen (gestrichelt, wandernd)
    const routes = [];
    if (this.sel) {
      for (const f of h.folk) {
        if (!f.job || f.job === 'work' || (f.at !== sk && f.to !== sk)) continue;
        const a = f.at === 'store' ? H.storeNear(h, f.to) : f.at, b = f.to === 'store' ? H.storeNear(h, a) : f.to;
        if (!a || !b || a === b) continue;
        const path = H.pathOf(h, a, b);
        if (path.length > 1 && !routes.some(r => r.path.join() === path.join())) routes.push({ path, carry: f.job === 'carry' });
      }
    }
    this.world.setDay({ hour, season, rings, rest, piles, folk, rafts, warn, wheels, homes: fest ? signs.filter(p => p.k !== fest.k) : signs, routes, puffs: [...puffs], fest });
    const k = `${H.clockText(h)}|${h.day}|${H.canSleep(h)}|${this.fast}`;
    if (k === this.clockKey) return;
    this.clockKey = k;
    this.$('hoftime').textContent = H.clockText(h);
    morph(this.$('hofcal'), `${SEASON_NAME[season]}<br>${ic(H.festToday(h) ? 'feier' : 'kalender')}Tag ${H.dayInSeason(h.day)}`);
    this.$('hofcal').classList.toggle('fest', H.festToday(h));
    const hand = this.$('hofclock').querySelector('.hand');
    hand.style.transform = `rotate(${((hour % 12) / 12) * 360 + 45}deg)`;
    const dark = hour < 7 || hour >= 20;
    this.$('hofclock').classList.toggle('dark', dark);
    this.$('hofsleep').classList.toggle('hidden', !H.canSleep(h));
    this.$('hoffast').classList.toggle('hidden', H.canSleep(h));
    if (this.fastShown !== this.fast) {
      this.fastShown = this.fast;
      this.$('hoffast').innerHTML = plankBtn('hoffast', 50, 18, this.fast ? 'royal' : 'wood', `${ic('pfeil')}<span>${this.fast ? 'Normal' : 'Schneller'}</span>`, 46);
      this.$('hofclock').classList.toggle('fast', this.fast);
    }
  }
  // Einmal erklären, sobald im Forschungsbaum zum ersten Mal etwas freizuschalten ist
  treeHint() {
    const h = this.h;
    if (h.treeHint || this.ending || this.hud.heraldOpen() || this.open || !NODES.some(n => !H.nodeBlock(h, n.id))) return;
    h.treeHint = true;
    this.save();
    this.hud.herald([{ title: 'Der Forschungsbaum', icon: 'buch', text: 'Du hast genug verdient, um etwas Neues zu erforschen! Neue Landschaften und Gebäude kommen erst in den Laden, wenn du sie im Forschungsbaum freischaltest.',
      lines: ['Öffne den Laden und tippe auf „Forschungsbaum“. Was es dort am Anfang gibt, kostet Taler. Weiter unten brauchst du <b>Wissen</b>, das bekommst du für jedes geschaffte Ziel, für neue Ränge und später aus der Schreibstube.'] }], () => this.refresh());
  }
  updateBar() {
    this.treeHint();
    const h = this.h, cap = H.cap(h), free = H.freePeople(h), meal = H.planMeals(h), got = h.today.got;
    const here = new Set(Object.values(h.grid).filter(c => c.type === 'land').map(c => c.res));
    const quiet = H.quiet(h), base = quiet ? RES : RAW;   // aufgeräumt: nur die sechs Grundstoffe, dazu Angeheftetes
    const raw = base.filter(k => (RES.includes(k) ? h.made[k] > 0 || here.has(k) : false) || h.res[k] > 0), all = ALL.filter(k => !base.includes(k) && h.res[k] > 0);
    // Oben stehen die Rohstoffe und die angehefteten Waren (Warenbuch), der Rest als „+ 5 Waren“
    const goods = all.filter(k => H.pinned(h, k)), rest = all.length - goods.length;
    const deeds = `<span class="slot deeds" title="Mithelfen">${Array.from({ length: H.deedsPerDay(h) }, (_, i) => ic('hand', i < h.deeds ? '' : 'used')).join('')}</span>`;
    const short = meal.hungry > 0, hungry = H.hungryPeople(h) > 0;
    const slot = (k, cls) => {
      const eat = meal.use[k], lack = short && k === 'getreide';
      const tip = quiet ? (lack ? `<i class="bad">−${H.eatNeed(h)}</i>` : '') : `${got[k] ? `<i>+${num(got[k])}</i>` : ''}${eat || lack ? `<i class="${lack ? 'bad' : 'eat'}">−${lack ? H.eatNeed(h) : eat}</i>` : ''}`;
      const f = Math.min(1, h.res[k] / cap), lvl = f >= 1 ? 'full' : f >= 0.8 ? 'high' : f >= 0.5 ? 'mid' : 'low';
      return `<span class="slot ${cls} ${h.res[k] >= cap ? 'hfull' : ''} ${lack ? 'miss' : ''}" data-key="${k}" data-res="${k}" title="${RES_NAME[k]}">${ic(k)}<b>${num(h.res[k])}</b>${tip}<span class="fill ${lvl}"><u style="width:${Math.round(f * 100)}%"></u></span></span>`;
    };
    const html = `<span class="slot tal" data-res="taler">${ic('taler')}<b>${num(h.taler)}</b></span>
      <span class="slot ${hungry ? 'miss' : ''}" title="Freie Einwohner / alle Einwohner">${ic(hungry ? 'hunger' : 'leute')}<b>${free}/${H.population(h)}</b></span>
      ${deeds}
      ${h.wissen || H.level(h, 'schreibstube') ? `<span class="slot" title="Wissen" data-act="hoftree">${ic('buch')}<b>${num(h.wissen || 0)}</b></span>` : ''}
      <span class="sep"></span>
      ${raw.map(k => slot(k, '')).join('')}${goods.map(k => slot(k, 'ware')).join('')}${rest ? `<span class="slot more" title="Alle Waren">${ic('waren')}<b>+${rest}</b></span>` : ''}
      <span class="cap">Lager: ${num(cap)}${quiet ? '' : ' je Ware'}</span>`;
    morphNumbers(this.$('hofbar'), html);
    const wait = H.allPicks(h).length, nb = this.$('hofpickn');
    if (nb) { nb.classList.toggle('hidden', !wait); if (nb.textContent !== String(wait)) nb.textContent = wait; }
    // So viel kann man im Forschungsbaum gerade freischalten
    const ready = H.readyNodes(h).length, tb = this.$('hoftreen');
    if (tb) { tb.classList.toggle('hidden', !ready); if (tb.textContent !== String(ready)) tb.textContent = ready; }
  }
  updateGoal() {
    const h = this.h, goals = H.openGoals(h), g = goals[0], el = this.$('hofgoal'), ev = this.$('hofevent'), e = h.event, busy = !!this.placing || !!this.pick || !!this.dig;
    ev.classList.toggle('hidden', !e || busy);
    if (e) morph(ev, `${ic(EVENT_ICON[e.type])}<span>${EVENTS[e.type].name}</span>`);
    ev.classList.toggle('bad', !!e && !EVENTS[e.type].good);
    // Schild fürs Fest: an den zwei Tagen davor und am Festtag
    const fs = this.$('hoffestsign'), f = h.fest, soon = !!f && !f.held && f.day - h.day <= 2;
    fs.classList.toggle('hidden', !soon || busy);
    if (soon) morph(fs, `${ic('feier')}<span>${festName(h)} ${f.day === h.day ? 'heute Abend' : f.day - h.day === 1 ? 'morgen' : 'in 2 Tagen'}</span><span class="fsst">${[0, 1, 2].map(i => img(starUrl(i < H.festStars(h)))).join('')}</span>`);
    // Sind alle Ziele geschafft, steht hier der Wunsch oder der nächste Auftrag des Königs
    const w = h.wish, open = H.rankOf(h).orders.find(o => !H.orderState(h, o).done);
    el.classList.toggle('hidden', busy || (!g && !w && !open));
    if (h.lesson === 'go') morph(el, `<span class="gl">Lernpartie</span><span>Tippe auf das leuchtende Feld „${placeName(h, h.lessonAt)}“ und dann auf „Träger einsetzen“.</span>`);
    else if (!g) {
      const d = w ? w.by - h.day : 0;
      morph(el, w ? `<span class="gl">Wunsch des Königs, ${d ? `noch ${plural(d, 'Tag', 'Tage')}` : 'nur noch heute'}</span><span class="rw">${things(H.wishLeft(h))}<b>für ${num(w.pay)}</b>${ic('taler')}</span>`
        : open ? `<span class="gl">Auftrag als ${H.rankOf(h).name}</span><span>${open.text}</span>` : '');
    } else morph(el, `<span class="gl">Deine Ziele, ${GOALS.filter(g => h.doneGoals.includes(g.id)).length} von ${GOALS.length} geschafft</span>${goals.map(g => `<span class="go" data-key="${g.id}"><span>${g.text}</span><span class="rw">${ic('taler')}${g.reward}</span></span>`).join('')}`);
  }
  updatePlace() {
    const el = this.$('hofplace'), it = this.placing, p = this.pick;
    el.classList.toggle('hidden', !it && !p && !this.dig);
    if (this.dig) { morph(el, digCard(this)); return; }
    if (p) {
      const name = H.nameOf(p.f), g = p.at && p.at !== 'store' ? H.goodOf(cellOf(this.h, p.at)) : null;
      const ask = p.job === 'carry' ? (p.at ? `Wohin soll ${name} alles tragen?` : `Wo soll ${name} die Körbe abholen?`)
        : p.at ? `Wohin soll ${name} ${g ? RES_NAME[g] : 'die Körbe'} bringen?` : `Wo soll ${name} arbeiten?`;
      el.innerHTML = `<div class="pt">${ic(JOB_ICON[p.job])}<span><b>${ask}</b><br>Tippe auf einen leuchtenden Ort.</span></div>
        ${this.pickTargets().includes('store') || this.pickStoreOk() ? `<button class="btn small blue" data-act="hofpickstore">${ic('haus')}Vorrat</button>` : ''}
        <button class="btn small" data-act="hofcancel">Abbrechen</button>`;
      return;
    }
    if (!it) return;
    if (it.move) {
      const cost = H.moveCost(this.h, it.move);
      el.innerHTML = `<div class="pt">${img(artFor(it), 'part')}<span><b>${placeName(this.h, it.move)} versetzen</b><br>Tippe auf einen leuchtenden Platz.</span></div>
        <div class="pc">${cost ? costHtml(this.h, { taler: cost }) : '<b class="half">Kostenlos</b>'}</div><button class="btn small" data-act="hofcancel">Abbrechen</button>`;
      return;
    }
    el.innerHTML = `<div class="pt">${img(artFor(it), 'part')}<span><b>${it.name}</b><br>Tippe auf einen leuchtenden Platz.${H.atEdge(it) ? ' Hier geht auch der Rand.' : ''}</span></div>
      ${it.work || it.kind === 'deko' ? '' : `<div class="pc">${costHtml(this.h, H.price(this.h, it))}</div>`}
      <button class="btn small" data-act="hofcancel">Abbrechen</button>`;
  }

  // ---------- Aufgabe geben: Orte im Tal antippen ----------
  startPick(f, job, at = null) {
    this.open = null;
    this.hud.closeModal();
    this.sel = null; this.placing = null;
    this.pick = { f, job, at };
    if (!this.pickTargets().length && !this.pickStoreOk()) {
      this.pick = null;
      this.app.sfx.play('nope');
      this.hud.toast(job === 'carry' ? 'Es gibt noch nichts, was man tragen könnte.' : 'Überall ist schon alles besetzt. Kaufe im Laden neues Land.');
    }
    this.refresh();
  }
  // Ist „Vorrat“ als Antwort erlaubt?
  pickStoreOk() {
    const p = this.pick, h = this.h;
    if (p.job === 'carry' && !p.at) return Object.keys(h.grid).some(k => H.routeOk(h, 'store', k));
    return !!p.at && p.at !== 'store' && H.routeOk(h, p.at, 'store');
  }
  // Felder, die man gerade antippen darf
  pickTargets() {
    const p = this.pick, h = this.h, all = Object.keys(h.grid), store = this.pickStoreOk();
    return all.filter(k => {
      if (H.asStore(h, k) === 'store') return store;
      if (p.job === 'carry' && !p.at) return H.routeOk(h, k, 'store');
      if (p.at) return H.routeOk(h, p.at, k);
      const c = h.grid[k];
      return (c.type === 'land' || H.isShop(c)) && H.workersAt(h, k).filter(o => o !== p.f).length < MAX_WORKERS;
    });
  }
  pickPlace(k) {
    const p = this.pick, h = this.h;
    if (k !== 'store' && !this.pickTargets().includes(k)) { this.app.wrongTile(H.unkey(k), 'Tippe auf einen leuchtenden Ort.'); return; }
    k = H.asStore(h, k);
    if (!p.at) {
      // Gibt es nur ein mögliches Ziel (den Vorrat), braucht es keine zweite Frage
      const ways = Object.keys(h.grid).filter(t => H.asStore(h, t) !== 'store' && H.routeOk(h, k, t));
      if (p.job === 'work' || (p.job === 'both' && (!h.special || !ways.length)) || (k !== 'store' && !ways.length)) { this.finishPick(k, 'store'); return; }
      p.at = k;
      this.app.sfx.play('click');
      this.refresh();
      return;
    }
    this.finishPick(p.at, k);
  }
  finishPick(at, to) {
    const { f, job } = this.pick, h = this.h, err = H.setJob(h, f, job, at, to);
    this.pick = null;
    if (err) { this.app.sfx.play('nope'); this.hud.toast(err); }
    else {
      this.app.sfx.play('build');
      this.hud.toast(`${H.nameOf(f)}: ${JOB_NAME[job]}<br><b>${jobText(h, f)}</b>`);
      if (at !== 'store') this.sel = H.unkey(at);
    }
    this.last = performance.now();
    this.refresh();
    this.save();
  }

  // ---------- Fenster „Leute“ ----------
  // Satz zu einem Hinweis aus H.problems
  problemText(p) {
    const h = this.h, name = placeName(h, p.k), g = RES_NAME[p.g] || 'Ware';
    if (p.why === 'rad') return `${name}: Hier fehlt ein Wasserrad direkt daneben. Ohne läuft nichts.`;
    if (p.why === 'stapel') return `${name}: Hier stapeln sich Körbe mit ${g}. Es fehlt ein Träger.`;
    if (p.why === 'zutat') return `${name}: Zu wenig ${g}.`;
    if (p.why === 'lager') return `Der Vorrat ist voll mit ${g}. Verkaufe etwas oder baue ein Lager.`;
    if (p.why === 'ziel') return `${name}: Der Träger kommt nicht weiter, bei „${placeName(h, p.to)}“ passt kein ${g} mehr hinein.`;
    return `${name}: Hier passt kein ${g} mehr hinein.`;
  }
  peopleModal() {
    const h = this.h;
    this.open = 'people';
    const wait = H.allPicks(h).length;
    const tabs = [['jobs', 'Aufgaben'], ['skill', 'Können'], ['food', 'Essen und Ausrüstung']].map(([t, n]) => `<button class="btn ${this.ptab === t ? 'blue' : ''}" data-act="hofptab" data-t="${t}">${n}${t === 'skill' && wait ? `<i class="nb">${wait}</i>` : ''}</button>`).join('');
    const m = document.getElementById('modal'), st = this.lastPeople === this.ptab ? m?.scrollTop : 0;
    this.lastPeople = this.ptab;
    this.hud.openModal(`
      ${head('Deine Leute', 'leute')}
      <div class="stabs">${tabs}<span class="have">${ic('leute')}<b>${H.freePeople(h)} frei</b></span></div>
      ${this.ptab === 'jobs' ? this.jobsHtml() : this.ptab === 'skill' ? skillHtml(this) : this.foodHtml()}
      <div class="mbtns">${plankBtn('hofclose', 64, 22, 'wood', '<span>Fertig</span>', 49)}</div>`, 'hofl');
    if (st) document.getElementById('modal').scrollTop = st;
  }
  // Aufgaben: die Leute nach ihrem Ort geordnet. this.place = nur ein Ort, dann mit allen Einzelheiten
  jobsHtml() {
    const h = this.h, probs = H.problems(h);
    if (this.place) return this.placeHtml(probs);
    const groups = {};
    for (const f of h.folk) if (f.job) (groups[f.job === 'carry' && f.at === 'store' ? f.to : f.at] ||= []).push(f);
    const free = H.freeFolk(h);
    const chip = f => `<button class="pchip ${f.ill ? 'ill' : ''} ${f.why && f.why !== 'leer' ? 'stuck' : ''}" data-act="hofperson" data-id="${f.id}">${ic(f.ill ? 'seuche' : f.rode ? 'beil' : f.job ? JOB_ICON[f.job] : 'leute')}<span>${H.nameOf(f)}</span>${f.ritter ? ic('ritter') : ''}${f.wagen && f.job === 'carry' ? ic('kutsche') : ''}${lvlHtml(f, H.workKind(h, f))}</button>`;
    const bad = new Set(probs.map(p => p.k)), land = k => h.grid[k].type === 'land';
    const keys = Object.keys(groups).sort((a, b) => bad.has(b) - bad.has(a) || land(a) - land(b) || placeName(h, a).localeCompare(placeName(h, b), 'de'));
    const row = (k, sub) => {
      const c = h.grid[k], list = groups[k].sort((a, b) => (a.job === 'carry') - (b.job === 'carry') || a.id - b.id), n = H.workersAt(h, k).length;
      const day = dayOf(k), g = H.goodOf(c), p = probs.find(p => p.k === k);
      const text = p ? this.problemShort(p) : rests(k) ? 'ruht im Winter' : day ? `etwa ${num(day)} am Tag` : '';
      return `<div class="grow ${p ? 'bad' : ''} ${sub ? 'sub' : ''}"><button class="gh" data-act="hofhere" data-k="${k}">${ic(p ? 'warnung' : g || 'bier')}<span><b>${placeName(h, k)}</b><small>${text}</small></span></button>
        <span class="gp">${list.map(chip).join('')}</span>
        ${works(k) ? `<span class="gb">${pm(k, -1, n > 0)}${pm(k, 1, n < MAX_WORKERS && free.length)}</span>` : ''}</div>`;
    };
    const dayOf = k => H.workersAt(h, k).reduce((s, f) => s + H.estimate(h, f).n, 0), rests = k => land(k) && H.resting(h, ...H.unkey(k)), works = k => land(k) || H.isShop(h.grid[k]);
    const pm = (k, d, ok) => `<button class="btn tiny" data-act="hofgwork" data-k="${k}" data-d="${d}" ${ok ? '' : 'disabled'}>${d > 0 ? '+' : '−'}</button>`;
    // Viele Orte: gleiche zusammenfassen („Acker, 12 Felder“). Ein Tipp klappt sie auf.
    const same = {}, idOf = k => `${placeName(h, k)}|${H.goodOf(h.grid[k]) || ''}`;
    if (keys.length > 8) for (const k of keys) (same[idOf(k)] ||= []).push(k);
    const bundle = (id, l) => {
      const n = k => H.workersAt(h, k).length, open = this.bund === id, folk = l.flatMap(k => groups[k]), carry = folk.filter(f => f.job === 'carry').length, top = folk.filter(f => H.isMaster(f, H.workKind(h, f))).length;
      const ps = probs.filter(p => l.includes(p.k)), day = l.reduce((s, k) => s + dayOf(k), 0), less = [...l].sort((a, b) => n(b) - n(a))[0], more = l.filter(k => !rests(k)).sort((a, b) => n(a) - n(b))[0];
      const text = ps.length ? `${ps.length > 1 && ps.length < l.length ? `${ps.length}-mal: ` : ''}${this.problemShort(ps[0])}` : l.every(rests) ? 'ruhen im Winter' : day ? `etwa ${num(day)} am Tag` : '';
      return `<div class="grow bund ${ps.length ? 'bad' : ''}"><button class="gh" data-act="hofbund" data-g="${id}">${ic(ps.length ? 'warnung' : H.goodOf(h.grid[l[0]]) || 'bier')}<span><b>${l.length}-mal ${placeName(h, l[0])}</b><small>${text}</small></span></button>
        <button class="gp gsum" data-act="hofbund" data-g="${id}"><span title="Arbeiter">${ic('arbeiter')}<b>${folk.length - carry}</b></span>${carry ? `<span title="Träger">${ic('traeger')}<b>${carry}</b></span>` : ''}${top ? `<span title="Meister">${ic('m_meister')}<b>${top}</b></span>` : ''}<em>${open ? 'zuklappen' : 'alle zeigen'}</em></button>
        ${works(l[0]) ? `<span class="gb">${pm(less, -1, n(less) > 0)}${pm(more || l[0], 1, more && n(more) < MAX_WORKERS && free.length)}</span>` : ''}</div>${open ? l.map(k => row(k, true)).join('') : ''}`;
    };
    const rows = keys.map(k => { const l = same[idOf(k)]; return !l || l.length < 2 ? row(k) : l[0] === k ? bundle(idOf(k), l) : ''; }).join('');
    return `${free.length ? `<div class="grow free"><span class="gh">${ic('leute')}<span><b>${free.length} ohne Arbeit</b><small>Tippe auf einen Namen</small></span></span><span class="gp">${free.slice(0, 10).map(chip).join('')}${free.length > 10 ? `<small>und ${free.length - 10} weitere</small>` : ''}</span></div>` : ''}
      <div class="pdo">${plankBtn('hofauto', 124, 20, free.length ? 'royal' : 'wood', `${ic('leute')}<span>Freie Leute verteilen</span>`, 55)}<button class="btn small" data-act="hofsort">Alle nach Können verteilen</button>${h.rank >= 2 ? `<button class="btn small ${h.konrad ? 'blue' : ''}" data-act="hofkonrad">Vogt Konrad: ${h.konrad ? 'hilft jeden Morgen' : 'aus'}</button>` : ''}</div>
      <div class="phint">Tippe auf einen Ort für alle Einzelheiten oder auf einen Namen für seine Aufgabe.</div>
      <div class="prows">${h.rode.now ? `<div class="grow"><button class="gh" data-act="hofland" data-id="${h.rode.now.id}">${ic('beil')}<span><b>${areaName(h.rode.now.id)}</b><small>wird gerodet, ${Math.round(H.clearPart(h) * 100)} %</small></span></button><span class="gp">${H.rodeFolk(h).map(chip).join('')}</span></div>` : ''}${rows}</div>`;
  }
  problemShort(p) {
    return p.why === 'rad' ? 'Es fehlt ein Wasserrad' : p.why === 'stapel' ? 'Es fehlt ein Träger' : p.why === 'zutat' ? `Zu wenig ${RES_NAME[p.g] || 'Zutaten'}` : p.why === 'lager' ? 'Der Vorrat ist voll' : p.why === 'ziel' ? 'Der Träger kommt nicht weiter' : 'Hier ist alles voll';
  }
  placeHtml(probs) {
    const h = this.h;
    probs = probs.filter(p => p.k === this.place);
    const order = f => (!f.job ? '0' : `1${f.job === 'carry' ? (f.at === 'store' ? f.to : f.at) : f.at}${f.job === 'carry' ? 'z' : 'a'}`);
    const list = h.folk.filter(f => f.at === this.place || f.to === this.place).sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : a.id - b.id));
    const rows = list.map(f => {
      const e = H.estimate(h, f);
      return `<button class="prow ${f.job ? '' : 'idle'}" data-act="hofperson" data-id="${f.id}">
        <span class="pi">${ic(f.job ? JOB_ICON[f.job] : 'leute')}</span>
        <span class="pn"><b>${H.nameOf(f)}</b><small>${jobText(h, f)}${f.why && f.why !== 'leer' ? ` · <em>${WHY[f.why]}</em>` : ''}</small></span>
        <span class="pe">${e && e.n ? `<b>${f.job === 'carry' ? 'bis ' : ''}${num(e.n)}</b>${ic(e.g)}` : ''}</span>
        <span class="ps">${ic(f.food === 'hunger' ? 'hunger' : f.food)}${f.tool ? ic(f.tool.k) : ''}<b>${H.tempo(h, f)} %</b></span>
      </button>`;
    }).join('');
    return `${probs.length ? `<div class="probs">${probs.slice(0, 3).map(p => `<div>${ic('warnung')}<span>${this.problemText(p)}</span></div>`).join('')}${probs.length > 3 ? `<div><span>und noch ${probs.length - 3} weitere (Warnzeichen im Tal)</span></div>` : ''}</div>` : ''}
      <div class="filter">Die Leute bei: <b>${placeName(h, this.place)}</b><button class="btn tiny" data-act="hofgoto">Im Tal zeigen</button><button class="btn tiny blue" data-act="hofpall">Alle Orte</button></div>
      <div class="phint">Tippe auf jemanden, um die Aufgabe zu ändern. Rechts: Menge am Tag und Tempo.</div>
      <div class="prows">${rows || '<div class="cempty">Hier ist niemand.</div>'}</div>`;
  }
  personModal(f) {
    const h = this.h;
    this.open = 'person';
    const opts = [
      ['both', 'Füllt Körbe und bringt sie selbst weg. In der Werkstatt gehört auch das Holen der Zutaten dazu.'],
      ['work', 'Bleibt am Platz und schafft so mehr. Die Körbe stapeln sich, ein anderer muss sie abholen.'],
      ['carry', `Läuft zwischen zwei Orten hin und her und trägt ${H.carry(h, { ...f, job: 'carry', wagen: false })} Körbe auf einmal${h.rank >= 3 ? `, mit Kutsche ${H.carry(h, { ...f, job: 'carry', wagen: true })}` : ''}.`],
    ].map(([j, text]) => {
      const lock = j !== 'both' && !h.special;
      return `<button class="jobopt ${f.job === j ? 'on' : ''} ${lock ? 'lock' : ''}" data-act="hofjob" data-id="${f.id}" data-j="${j}" ${lock ? 'disabled' : ''}>${ic(JOB_ICON[j])}<span><b>${JOB_NAME[j]}</b><small>${lock ? 'Ab deiner ersten Werkstatt, zum Beispiel dem Sägewerk.' : text}</small></span></button>`;
    }).join('');
    const now = H.levelNow(h, f), x = H.fxOf(h, f), crew = H.crewOf(h, f), left = f.tool ? Math.ceil(f.tool.d / x.wear) : 0;
    this.hud.openModal(`
      ${head(H.nameOf(f), 'leute')}
      ${personHead(this, f, f.rode ? areaName(f.rode.id) : f.job ? `${JOB_NAME[f.job]}: ${jobText(h, f)}` : '')}
      ${skillsHtml(this, f)}
      <div class="mtext center tline">${ic(f.food === 'hunger' ? 'hunger' : f.food, 'inl')} ${FOOD_NAME[f.food]} ${FOOD_TEMPO[f.food]} %${f.tool ? ` + ${ic(f.tool.k, 'inl')} ${RES_NAME[f.tool.k]} ${TOOL_TEMPO[f.tool.k]} % (noch ${plural(left, 'Tag', 'Tage')})` : ''}${now ? ` + Stufe ${now}: ${LEVEL_TEMPO * now} %` : ''}${x.tempo ? ` + ${she(f) ? 'ihre' : 'seine'} Art ${x.tempo} %` : ''}${crew.team ? ` + gutes Team ${crew.team} %` : ''}${[...H.tempoAll(h), ...(f.job && f.job !== 'carry' ? H.placeTempo(h, f.at) : [])].map(([n, p]) => ` + ${n} ${p} %`).join('')}${f.ill ? ` − ${ic('seuche', 'inl')} krank 30 %` : ''} = <b>${H.tempo(h, f)} % Tempo</b></div>
      ${f.rode ? `<div class="fnote own">${ic('beil')}<span>${H.nameOf(f)} fällt gerade Bäume und geht danach von selbst zurück an die alte Arbeit.</span></div>` : `<div class="jobopts">${opts}</div>`}
      ${f.wagen && f.job === 'carry' ? `<div class="fnote own">${ic('kutsche')}<span>Fährt mit einer Kutsche und nimmt <b>${H.carry(h, f)} Körbe</b> auf einmal mit.</span></div>` : ''}
      ${f.laterne || f.stiefel ? `<div class="fnote own">${ic(f.laterne ? 'laterne' : 'stiefel')}<span>${[f.laterne ? 'Hat eine <b>Laterne</b> und läuft bis 20 Uhr' : '', f.stiefel ? `Trägt <b>Filzstiefel</b>: ${BOOT_WALK} % schneller zu Fuß und nie krank (noch ${plural(f.stiefel, 'Tag', 'Tage')})` : ''].filter(Boolean).join('. ')}.</span></div>` : ''}
      ${f.ritter ? `<div class="fnote own">${ic('ritter')}<span><b>Ritter.</b> Kommen Räuber, vertreibt ${H.nameOf(f)} einen davon. Tagsüber wird ganz normal gearbeitet.</span></div>` : h.res.ritter >= 1 ? `<div class="fnote own">${ic('ritter')}<span>${h.res.ritter === 1 ? 'Eine Ritterausrüstung liegt' : `${h.res.ritter} Ritterausrüstungen liegen`} bereit.</span><button class="btn tiny blue" data-act="hofritter" data-id="${f.id}">Zum Ritter schlagen</button></div>` : ''}
      <div class="mbtns">${f.job ? plankBtn('hofjob', 88, 22, 'wood', '<span>Nichts tun</span>', 50).replace('data-act="hofjob"', `data-act="hofjob" data-id="${f.id}" data-j=""`) : ''}${plankBtn('hofpeopleback', 64, 22, 'wood', '<span>Zurück</span>', 51)}</div>`, 'narrow');
  }
  foodHtml() {
    const h = this.h, meal = H.planMeals(h), grain = H.grainPer(h);
    const count = k => Object.values(meal.eat).filter(e => e === k).length;
    const need = { ...FOOD_NEED, getreide: { getreide: grain } };
    const cost = Object.fromEntries(Object.entries(need).map(([k, l]) => [k, Object.entries(l).map(([g, n]) => `${n}${ic(g)}`).join('')]));
    const menu = [...h.menu, ...FOODS.filter(k => !h.menu.includes(k))].map(k => {
      const i = h.menu.indexOf(k), on = i >= 0;
      return `<div class="erow ${on ? '' : 'off'}"><span class="fi">${on ? `${i + 1}.` : '-'}</span>${ic(k)}<span class="fn"><b>${FOOD_NAME[k]}</b><small>${cost[k]} je Einwohner</small></span>
        <span class="ft"><b>${FOOD_TEMPO[k]} %</b></span><span class="fc">${on && count(k) ? `${count(k)} Leute` : ''}</span>
        <span class="fb">${k === 'getreide' ? '' : `<button class="btn tiny" data-act="hofmenuon" data-k="${k}">${on ? 'Aus' : 'An'}</button>`}<button class="btn tiny blue" data-act="hofmenuup" data-k="${k}" ${i > 0 ? '' : 'disabled'}>Hoch</button></span></div>`;
    }).join('');
    const prio = h.prio.map((g, i) => `<div class="erow"><span class="fi">${i + 1}.</span>${ic({ carry: 'traeger', craft: 'arbeiter', field: 'korb' }[g])}<span class="fn"><b>${GROUP_NAME[g]}</b><small>${h.folk.filter(f => H.groupOf(h, f) === g).length} Leute</small></span>
      <span class="fb"><button class="btn tiny blue" data-act="hofprioup" data-k="${g}" ${i > 0 ? '' : 'disabled'}>Hoch</button></span></div>`).join('');
    // Überblick: wer bekommt heute Abend was, und wie lange reicht der Vorrat?
    const pop = h.folk.length;
    const lasts = k => { const n = count(k); if (!n) return ''; const d = Math.min(...Object.entries(need[k]).map(([g, m]) => Math.floor(h.res[g] / (m * n)))); return d >= 30 ? 'reicht lange' : `reicht ${d} ${d === 1 ? 'Tag' : 'Tage'}`; };
    const bar = [...FOODS.filter(k => count(k)).map(k => [k, count(k)]), ...(meal.hungry ? [['hunger', meal.hungry]] : [])]
      .map(([k, n]) => `<span class="fb_${k}" style="flex:${n}">${ic(k)}<b>${n}</b></span>`).join('');
    const over = `<div class="fover">
        <div class="ftitle">Heute Abend für ${pop} Einwohner</div>
        <div class="fbar">${bar || '<span>-</span>'}</div>
        <div class="flist">${[...FOODS.filter(k => count(k)).map(k => `<span>${ic(k)}<b>${FOOD_NAME[k]}</b>: ${count(k)} Leute, Tempo ${FOOD_TEMPO[k]} %, <i>${lasts(k)}</i></span>`),
          meal.hungry ? `<span class="bad">${ic('hunger')}<b>Hunger</b>: ${meal.hungry} Leute, Tempo ${FOOD_TEMPO.hunger} %</span>` : ''].join('')}</div>
        <div class="ftitle">Werkzeug <small>wird nachts verteilt und hält ${TOOL_DAYS} Arbeitstage, gutes bis zu ${TOOL_DAYS + 3}</small></div>
        <div class="flist">${TOOLS.map(k => { const use = h.folk.filter(f => f.tool?.k === k).length; return `<span>${ic(k)}<b>${RES_NAME[k]}</b> (+${TOOL_TEMPO[k]} %): ${use} in Benutzung, ${h.res[k]} im Vorrat</span>`; }).join('')}
          <span>${ic('leute')}Ohne Werkzeug: <b>${h.folk.filter(f => !f.tool).length}</b> Leute${TOOLS.some(k => h.res[k] > 0) ? ' (bekommen heute Nacht welches)' : ''}</span></div>
        ${H.known(h, 'kerzenzieherei') || h.made.kerzen || h.made.stiefel ? `<div class="ftitle">Abends und unterwegs</div><div class="flist">
          <span>${ic('kerzen')}<b>Kerzen</b>: ${h.folk.filter(f => H.wantsLight(h, f)).length} Leute in den Werkstätten könnten damit bis 20 Uhr arbeiten, ${h.res.kerzen} im Vorrat <button class="btn tiny ${h.licht === false ? '' : 'blue'}" data-act="hoflicht">${h.licht === false ? 'Nicht anzünden' : 'Jeden Abend anzünden'}</button></span>
          ${H.known(h, 'laterne') ? `<span>${ic('laterne')}<b>Laternen</b>: ${h.folk.filter(f => f.laterne).length} von ${h.folk.filter(f => f.job === 'carry').length} Trägern haben eine, ${h.res.laterne} im Vorrat</span>` : ''}
          ${H.known(h, 'stiefel') ? `<span>${ic('stiefel')}<b>Filzstiefel</b>: ${h.folk.filter(f => f.stiefel).length} von ${h.folk.length} Leuten tragen welche, ${h.res.stiefel} im Vorrat</span>` : ''}</div>` : ''}
        ${h.rank >= 3 || H.knights(h) ? `<div class="ftitle">Kutschen und Ritter</div><div class="flist">
          <span>${ic('kutsche')}<b>Kutschen</b>: ${h.folk.filter(f => f.wagen && f.job === 'carry').length} von ${h.folk.filter(f => f.job === 'carry').length} Trägern fahren damit, ${h.res.kutsche} im Vorrat</span>
          <span>${ic('ritter')}<b>Ritter</b>: ${H.knights(h)}, eine Räuberbande hat gerade ${H.bandOf(h)} Leute${h.res.ritter >= 1 ? ` <button class="btn tiny blue" data-act="hofritter">Zum Ritter schlagen (${h.res.ritter})</button>` : ''}</span></div>` : ''}
      </div>`;
    return `${over}<div class="fsec">Essensliste <small>Jeder bekommt abends das Erste, was da ist. Es bestimmt das Tempo am nächsten Tag.</small></div>
      <div class="erows">${menu}</div>
      <div class="fnote ${meal.hungry ? 'bad' : ''}">${ic(meal.hungry ? 'hunger' : 'leute')}<span>${meal.hungry ? `Nach jetzigem Stand bleiben heute Abend <b>${meal.hungry}</b> hungrig (${FOOD_TEMPO.hunger} % Tempo).` : 'Nach jetzigem Stand werden heute Abend alle satt.'}</span></div>
      <div class="fsec">Wer kommt zuerst dran? <small>Gilt für gutes Essen und für Werkzeug.</small></div>
      <div class="erows">${prio}</div>
`;
  }
  confirmRemove() {
    const h = this.h, k = H.key(...this.sel), c = h.grid[k], gain = H.removeGain(h, ...this.sel), n = H.workersAt(h, k).length;
    this.open = 'remove';
    const it = H.itemOf(c), undo = !!c.heute && !it.work, name = it.kind === 'deko' ? 'Wegräumen' : it.work ? 'Abbauen' : undo ? 'Zurücknehmen' : 'Abreißen', back = things(gain);
    const text = it.kind === 'deko' ? `${it.name} kommt zurück in den Laden. Dort liegt alles vom Fest bereit, du kannst es jederzeit woanders aufstellen.` : it.work ? `Das Meisterwerk „${it.name}“ kommt heil zurück in den Vorrat. Danach kannst du es im Laden unter „Gebäude“ woanders aufstellen.`
      : `${undo ? `${placeName(h, k)} hast du heute erst gebaut. Bis zum Abend bekommst du alles zurück:` : `${placeName(h, k)} wird abgerissen, der Platz ist dann wieder frei. Du bekommst die Hälfte von allem zurück, was darin steckt:`}
        <div class="hofgot">${back}</div>${undo ? '' : 'Möchtest du nur einen anderen Platz? „Versetzen“ behält alles.'}${n ? ' Wer hier arbeitet, hat dann nichts mehr zu tun.' : ''}`;
    this.hud.openModal(`
      ${head(`${name}?`, undo ? 'zurueck' : 'abriss')}
      <div class="mtext">${text}</div>
      <div class="mbtns">${plankBtn('hofclose', 76, 22, 'wood', '<span>Abbrechen</span>', 52)}${plankBtn('hofremoveok', undo ? 92 : 76, 22, 'royal', `${ic(undo ? 'zurueck' : 'abriss')}<span>${name}</span>`, 53)}</div>`);
  }

  // ---------- Antippen der Welt ----------
  onTile(x, y) {
    const h = this.h;
    if (!h || this.ending || this.hud.heraldOpen()) return;
    const k = H.key(x, y), c = h.grid[k];
    if (this.dig) { digTap(this, x, y); return; }
    if (this.pick) { this.pickPlace(k); return; }
    if (this.placing) {
      const it = this.placing;
      if (it.move) { this.moveHere(it.move, x, y); return; }
      if (!H.canPlace(h, it, x, y)) { this.app.wrongTile([x, y], 'Tippe auf einen leuchtenden Platz.'); return; }
      const err = H.buy(h, it.id, x, y);
      if (err) { this.app.sfx.play('nope'); this.hud.toast(err); return; }
      this.placing = null;
      // Die Taler fliegen aus der Kasse zur Baustelle, dann setzt sich das Neue
      const hud = this.hud, from = hud.spot(hud.root.querySelector('#hofbar .tal img')), wait = calm() || !from ? 0 : 330;
      if (wait) for (let i = 0; i < 4; i++) hud.fly(ic('taler'), from, hud.tileSpot(x, y), { delay: i * 35, ms: 260, arc: 20, done: () => this.app.sfx.play('tick', { step: i }) });
      this.app.placeFx(k, this.cellArt(h.grid[k]), { wait, sound: it.kind === 'road' ? 'road' : it.kind === 'land' ? 'land' : 'build', cheer: it.kind === 'settlement' || !!it.work });
      this.sel = [x, y];
      this.refresh();
      return;
    }
    if (!c && !H.isOpen(h, x, y) && H.areaAt(x, y)) { this.sel = null; this.refresh(); this.app.sfx.play('click'); landModal(this, H.areaAt(x, y).id); return; }
    if (!c) { this.sel = null; this.refresh(); return; }
    this.app.sfx.play('click');
    this.sel = [x, y];
    this.showPanel();
  }

  // Versetzen: erst den Ort merken, dann einen neuen Platz antippen
  startMove(k) {
    const h = this.h, cost = H.moveCost(h, k), c = h.grid[k];
    if (cost === null) return;
    if (h.taler < cost) { this.app.sfx.play('nope'); this.hud.toast(`Versetzen kostet hier ${num(cost)} Taler. Die hast du noch nicht.`); return; }
    if (!H.moveTargets(h, k).length) { this.app.sfx.play('nope'); this.hud.toast(c.type === 'settlement' || c.type === 'city' ? 'Kein Platz: Eine Siedlung braucht eine Straße daneben und Abstand zu anderen Siedlungen.' : 'Dafür ist gerade nirgends ein anderer Platz frei.'); return; }
    this.app.sfx.play('click');
    this.placing = { ...H.itemOf(c), move: k };
    this.sel = null;
    this.refresh();
  }
  moveHere(from, x, y) {
    const h = this.h, to = H.key(x, y), p = this.world.cellPos(...H.unkey(from)), err = H.moveTo(h, from, to);
    if (err) { if (err.startsWith('Dort')) this.app.wrongTile([x, y], 'Tippe auf einen leuchtenden Platz.'); else { this.app.sfx.play('nope'); this.hud.toast(err); } return; }
    this.placing = null;
    this.world.dust(p.x + 12, p.y + 14, '#c08a58', 16);
    this.app.placeFx(to, this.cellArt(h.grid[to]), { sound: 'build' });
    if (h.grid[to].umzug) this.hud.toast(`${placeName(h, to)} ist umgezogen. Heute wird noch eingerichtet, <b>morgen früh</b> geht es dort weiter.`);
    this.sel = [x, y];
    this.last = performance.now();
    this.refresh();
    this.save();
  }

  // Finger im Baumodus für den Fluss (true = hier beginnt eine Linie, die Karte bleibt stehen)
  digDown(c) { return digDown(this, c); }
  digMove(c) { digMove(this, c); }
  digUp() { digUp(this); }
  costHtml(cost) { return costHtml(this.h, cost); }
  num(n) { return num(n); }

  // Kleines Fenster neben dem angetippten Feld
  showPanel() {
    const h = this.h, el = this.$('hofpanel');
    const [x, y] = this.sel, c = h.grid[H.key(x, y)];
    if (!c) { el.classList.add('hidden'); this.sel = null; return; }
    const k = H.key(x, y), n = H.workersAt(h, k).length, shop = H.isShop(c);
    const prob = H.problems(h).find(p => p.k === k);
    const warn = prob && !(prob.why === 'zutat' && !H.working(h)) ? `<div class="pl warn">${prob.why === 'rad' ? 'Steht still: Hier fehlt ein Wasserrad direkt daneben' : prob.why === 'stapel' ? 'Der Stapel ist fast voll, es fehlt ein Träger' : prob.why === 'zutat' ? `Zu wenig ${RES_NAME[prob.g] || 'eine Zutat'}` : prob.why === 'lager' ? `Vorrat voll: ${RES_NAME[prob.g]}` : prob.why === 'ziel' ? `Der Träger kommt nicht weiter: „${placeName(h, prob.to)}“ ist voll` : 'Hier passt nichts mehr hinein'}</div>` : '';
    const sum = H.workersAt(h, k).reduce((s, f) => s + H.estimate(h, f).n, 0);
    const stack = H.stackOf(h, k), helpers = H.carriersOf(h, k).length;
    // Ein Träger holt hier ab, aber die Arbeiter tragen alles selbst weg: Dann bleibt für ihn nichts liegen
    const self = h.folk.some(f => f.job === 'carry' && f.at === k) && H.workersAt(h, k).some(f => f.job === 'both')
      ? `<div class="pl warn">Die Arbeiter tragen ihre Körbe noch selbst weg. Für den Träger bleibt wenig übrig.</div><button class="btn tiny" data-act="hofonlywork">${ic('arbeiter')}Nur noch arbeiten</button>` : '';
    // Würde sich ein Träger lohnen?
    const tg = H.teamGain(h, k);
    const team = tg?.ok ? `<div class="pl">Mit einem Träger wären es etwa <b>${Math.round(tg.then)}</b> statt ${Math.round(tg.now)} ${ic(tg.g, 'inl')} am Tag.</div><button class="btn small blue ${h.lesson === 'go' ? 'coach' : ''}" data-act="hofteam">${ic('traeger')}Träger einsetzen</button>` : '';
    // Arbeiter, Stapel und Träger (Landschaft und Werkstatt)
    const crew = `<div class="wk"><span>Arbeiter</span>
          <button class="btn tiny" data-act="hofwork" data-d="-1" ${n ? '' : 'disabled'}>−</button>
          <span class="pips">${Array.from({ length: MAX_WORKERS }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>
          <button class="btn tiny" data-act="hofwork" data-d="1" ${n < MAX_WORKERS && H.freePeople(h) > 0 ? '' : 'disabled'}>+</button></div>
        <div class="pl small">Frei: ${H.freePeople(h)}${h.special ? ` · Träger hier: ${helpers}` : ''}${stack ? ` · Stapel: ${stack}/${H.stackCap(h, k)}` : ''}</div>
        ${h.special || n ? `<div class="pbt">${h.special && H.routeOk(h, k, 'store') ? `<button class="btn tiny" data-act="hofcarrier" ${H.freePeople(h) ? '' : 'disabled'}>${ic('traeger')}+ Träger</button>` : ''}${n || helpers ? `<button class="btn tiny" data-act="hofhere">${ic('leute')}Aufgaben</button>` : ''}</div>` : ''}${self}${team}`;
    const gain = H.removeGain(h, x, y);
    const mcost = H.moveCost(h, k), undo = c.heute && c.type !== 'water' && !MEISTER.includes(c.id);
    const gone = gain === null && mcost === null ? '' : `<div class="gones">${mcost === null ? '' : `<button class="btn tiny gone" data-act="hofmove">${ic('tausch')}Versetzen${mcost ? ` ${num(mcost)}${ic('taler')}` : ''}</button>`}${gain === null ? '' : `<button class="btn tiny gone" data-act="hofremove">${ic(undo ? 'zurueck' : 'abriss')}${undo ? 'Zurücknehmen' : MEISTER.includes(c.id) ? 'Abbauen' : 'Abreißen'}</button>`}</div>`;
    const at = H.placeTempo(h, k).filter(([t]) => t !== 'Schwung'), mill = (MILLS.has(c.id) && !H.wheelAt(h, k) && (H.nextWheel(h, k) || H.unlocked(h, shopItem('wasserrad')))) || DRIVEN.has(c.id);
    const rad = !mill ? '' : DRIVEN.has(c.id) ? (!H.nextWheel(h, k) ? '' : H.frozen(h) ? 'Der Fluss ist zugefroren. Hier wird von Hand gedreht, das geht nur halb so schnell.' : 'Das Wasserrad treibt alles an.') : H.nextWheel(h, k) ? 'Das Wasserrad steht still, der Fluss ist zugefroren.' : `Mit einem Wasserrad direkt daneben: +${WHEEL}\u00a0%`;
    const weit = H.goodOf(c) && H.goodOf(c) !== 'taler' && !H.toStore(h, k) ? Math.round(H.distance(h, k, 'store')) : 0;
    const swing = `${weit >= 4 ? `<div class="pl small">${ic('pflaster', 'inl')} Das nächste Lager ist weit weg (${weit} Felder). Ein Lager in der Nähe spart viel Weg.</div>` : ''}${c.schwung ? `<div class="pl good">${ic('hand', 'inl')} Schwung: Alle arbeiten hier heute ${SCHWUNG} % schneller.</div>` : ''}${at.length ? `<div class="pl good">${at.map(([t, p]) => `${t}: +${p} %`).join(', ')} Tempo</div>` : ''}${rad ? `<div class="pl small">${ic('wasserrad', 'inl')} ${rad}</div>` : ''}`;
    const busy = swing + (c.umzug ? '<div class="pl warn">Gerade umgezogen: Hier wird ab morgen früh wieder gearbeitet.</div>' : '');
    let title, body = '', cls = 'land';
    if (c.type === 'land') {
      const b = H.basket(h, x, y), boost = H.boostOf(h, x, y), plus = H.cropOf(c) === c.res ? H.findPlus(h, x, y) : 0, rest = H.resting(h, x, y);
      const block = H.deedBlock(h, x, y);
      const sm = H.cropMult(h, c);
      const g = H.cropOf(c), alt = H.altOf(h, c);
      title = LAND_NAME[c.res];
      body = `${rest ? '<div class="pl warn">Ruht im Winter</div>' : `<div class="pl">Ein Korb: <b>${b}</b> ${ic(g, 'inl')}${boost ? ` <span class="good">(+${boost} Gebäude)</span>` : ''}${plus ? ` <span class="good">(+${plus} ${c.res === 'erz' ? 'Mine' : 'Eiche'})</span>` : ''}${sm > 1 ? ' <span class="good">(doppelt)</span>' : ''}</div>
        ${flowHtml({}, n ? { [g]: sum } : {}, stack ? `${stack}/${H.stackCap(h, k)} ${ic(g, 'inl')} im Stapel` : '')}`}
        ${alt ? `<div class="crop">${[[0, c.res], [1, alt.good]].map(([a, r]) => `<button class="btn tiny ${!!c.alt === !!a ? 'blue' : ''}" data-act="hofcrop" data-alt="${a}">${ic(r)}${RES_NAME[r]}</button>`).join('')}</div>` : ''}
        ${warn}${crew}
        <button class="btn small blue" data-act="hofdeed" ${block ? 'disabled' : ''}>${ic('hand')}${GAMES[g]?.name || 'Mithelfen'}</button>
        <div class="pl small">${block || `Noch ${h.deeds}-mal heute`}</div>${gone}`;
    } else if (c.type === 'building') {
      const it = shopItem(c.id), up = H.upgradeCost(h, x, y);
      cls = CARDS[c.id]?.color || 'green';
      title = it.max && !it.grow ? it.name : `${it.name} · Stufe ${c.lvl}`;
      let eff = '', next = '';
      if (it.boost) { eff += `<div class="pl">${RES_NAME[it.boost]} daneben: <b>+${c.lvl}</b> je Korb</div>`; next = `+${c.lvl + 1} je Korb`; }
      if (it.store) { eff += `<div class="pl">Hier geben alle ihre Körbe ab, und von hier holen Träger die Zutaten.</div>${flowHtml({}, {}, `${STORE * c.lvl} von jeder Ware (alle Lager zusammen ${num(H.cap(h))})`)}`; next = `+${STORE * (c.lvl + 1)}`;
        if (h.schatz || h.res.schatz >= 1) eff += `<div class="pl small">${ic('schatz', 'inl')} Schatztruhen: <b>${h.schatz || 0}/${SCHATZ_MAX}</b> (+${SCHATZ_CAP * (h.schatz || 0)} Platz)</div>${h.res.schatz >= 1 && (h.schatz || 0) < SCHATZ_MAX ? `<button class="btn tiny blue" data-act="hofschatz">${ic('schatz')}Aufstellen</button>` : ''}`; }
      if (c.id === 'wirtshaus') {
        eff += `<div class="pl"><b>${PUB_BEDS * c.lvl}</b> Wohnplätze. Je ${PUB_BEER} ${ic('bier', 'inl')} am Abend zieht 1 Einwohner mehr zu (bis ${c.lvl}).</div><div class="pl">Im Keller: ${Object.entries(H.binOf(h, k)).map(([g, m]) => `<b>${c.in[g] || 0}</b>/${Array.isArray(m) ? m[0] : m} ${ic(g, 'inl')}`).join(' und ')}</div>${H.known(h, 'met') ? `<div class="pl small">Ein Met zählt wie ${MET_BEER} Bier.</div>` : ''}
          <button class="btn tiny" data-act="hofbeer" ${H.freePeople(h) ? '' : 'disabled'}>${ic('traeger')}${H.known(h, 'met') ? 'Bier und Met' : 'Bier'} bringen lassen</button>`;
        next = `${PUB_BEDS * (c.lvl + 1)} Wohnplätze, bis ${PUB_BEER * (c.lvl + 1)} Bier`;
      }
      if (c.id === 'schreibstube') {
        const w = H.wissenNight(h);
        eff += `<div class="pl">Jede Nacht <b>+${w.n}</b> ${ic('buch', 'inl')} Wissen (du hast ${num(h.wissen || 0)}).</div>
          <div class="pl small">${ic('papier', 'inl')} Papier: <b>${w.papier}/${c.lvl}</b>, je Blatt ${PAPER_WISSEN} mehr</div><div class="pl small">${ic('brille', 'inl')} Brillen: <b>${w.brille}/${c.lvl}</b>, je Brille ${GLASSES_WISSEN} mehr</div>
          <div class="pl small">${ic('buecher', 'inl')} ${w.buch ? `Heute Nacht wird ein Buch gelesen: ${BOOK_WISSEN} mehr` : `Ein Buch in der Nacht: ${BOOK_WISSEN} mehr`}</div>
          <button class="btn small blue" data-act="hoftree">${ic('buch')}Forschungsbaum</button>`;
        next = `${WISSEN * (c.lvl + 1)} Wissen in der Nacht, mit Papier ${(WISSEN + PAPER_WISSEN) * (c.lvl + 1)}`;
      }
      if (c.id === 'denkmal') eff += `<div class="pl">Alle sind stolz: <b>+${STATUE_TEMPO} %</b> Tempo, und jede Nacht zieht 1 Einwohner mehr zu.</div>`;
      if (c.id === 'markt') { eff += `<div class="pl">Der Marktkarren bekommt <b>+${MARKET_BONUS * c.lvl} %</b> bessere Preise, und sie fallen langsamer.</div>`; next = `+${MARKET_BONUS * (c.lvl + 1)} % Preise`; }
      if (c.id === 'badhaus') { eff += `<div class="pl">Alle sind sauber und gesund: <b>+${BATH_TEMPO * c.lvl} %</b> Tempo, und niemand wird krank.</div>${H.known(h, 'seife') ? `<div class="pl small">${ic('seife', 'inl')} Seife für heute Nacht: <b>${Math.floor(h.res.seife)}/${Math.ceil(h.folk.length / SEIFE_FOR)}</b>, damit morgen +${SEIFE_TEMPO * c.lvl} % mehr</div>` : ''}`; next = `+${BATH_TEMPO * (c.lvl + 1)} % Tempo`; }
      if (c.id === 'rathaus') { eff += `<div class="pl">Jede Nacht ${c.lvl === 1 ? 'zieht 1 Einwohner' : `ziehen ${c.lvl} Einwohner`} mehr zu. Wünsche des Königs bringen <b>+${HALL_BONUS * c.lvl} %</b>.</div>`; next = `${c.lvl + 1} mehr Zuzug, +${HALL_BONUS * (c.lvl + 1)} % Lohn`; }
      if (c.id === 'kathedrale') eff += `<div class="pl">Ihre Glocken hört man im ganzen Königreich: <b>+${DOM_TEMPO} %</b> Tempo für alle, und jede Nacht ziehen ${DOM_MOVE} Einwohner mehr zu.</div>`;
      if (c.id === 'turmuhr') eff += `<div class="pl">Ihr Läuten weckt das ganze Tal: Die Arbeit beginnt schon um <b>${H.startHour(h)} Uhr</b>, jeden Tag eine Stunde mehr.</div>`;
      if (c.id === 'hofkutsche') eff += '<div class="pl">Du fährst selbst beim König vor: Er zahlt für seine Wünsche das <b>Dreifache</b> statt das Doppelte.</div>';
      if (c.id === 'thron') eff += `<div class="pl">${h.rank >= 7 ? `Hier regierst du als König. Alle arbeiten <b>${KING_TEMPO} %</b> schneller.` : 'Ohne Thronsaal kann niemand König werden.'} Jede Nacht zieht <b>1</b> Einwohner mehr zu.</div>`;
      if (shop) {
        const list = H.recipesOf(h, c.id), bin = H.binOf(h, k), on = H.active(c), r = list[c.make || 0], made = n ? sum : 0, inp = {};
        for (const [g, m] of Object.entries(H.needOf(c, r))) if (made) inp[g] = Math.ceil(made / (r.n * H.mult(c, r)) * m);
        const wait = on.length && on.every(p => H.enough(h, c, p));
        eff += `<div class="pl rec">${recipeLine(c, r)}</div>
          ${on.length > 1 ? `<div class="pl small plan">Der Reihe nach: ${on.map(p => ic(list[p.i].out, H.enough(h, c, p) ? 'inl dim' : 'inl')).join(' ')}</div>` : ''}
          ${r.one ? '<div class="pl small">Ein Meisterwerk braucht Zeit: etwa einen ganzen Arbeitstag.</div>' : ''}
          ${wait ? `<div class="pl good">Pause: Davon ist genug da.</div>` : ''}
          <button class="btn small blue" data-act="hofwerk">${ic('zahnrad')}Einstellen</button>
          ${c.add ? `<div class="pl small addon">${ic(c.add, 'inl')} ${ADDONS[c.add].name}</div>` : c.lvl >= ADD_FROM ? '<div class="pl small addon">Hier ist noch Platz für einen Anbau.</div>' : ''}
          ${flowHtml(inp, made ? { [r.out]: made } : {}, Object.entries(bin).map(([g, m]) => `${c.in[g] || 0}/${m}${ic(g, 'inl')}`).join(' '))}
          ${n ? '' : '<div class="pl small">Setze Arbeiter ein, dann wird hier etwas hergestellt.</div>'}`;
        const learn = list.filter(q => q.lvl === c.lvl + 1).map(q => `${RES_NAME[q.out]}${q.tech && !H.known(h, q.out) ? ' (erst erforschen)' : h.rank < (q.rank || 0) ? ` (ab ${RANKS[q.rank].name})` : ''}`);
        if (learn.length) next = [next, `auch ${learn.join(', ')}`].filter(Boolean).join(', ');
        if (c.lvl + 1 === ADD_FROM) next = [next, 'ein Anbau'].filter(Boolean).join(', ');
        next = [next, `${c.lvl + 1}-fache Menge`].filter(Boolean).join(', ');
      }
      body = `${eff}${warn}${shop ? crew : ''}${up ? `<div class="pl small upl">Stufe ${c.lvl + 1}: ${next}</div>
        <div class="pc">${costHtml(h, up)}</div>
        <button class="btn small blue" data-act="hofup" ${H.canPay(h, up) ? '' : 'disabled'}>${ic('stufe')}Ausbauen</button>` : it.max && !it.grow ? '' : `<div class="pl good">Höchste Stufe (${LEVEL_MAX})</div>`}${gone}`;
    } else if (c.type === 'settlement' || c.type === 'city') {
      const up = H.upgradeCost(h, x, y);
      title = c.type === 'city' ? 'Stadt' : 'Siedlung';
      const lives = (this.homesNow || []).find(p => p.k === k);
      body = `<div class="pl">Hier wohnen <b>${lives ? lives.n : '?'}</b> von ${H.homesIn(h, c)} Einwohnern.</div>
        <div class="pl small">Im ganzen Tal: ${H.population(h)} von ${H.homes(h)} Wohnplätzen belegt.</div>${warn}
        <div class="pl small">Hier wird gewohnt und geschlafen. Waren kommen ins Lager. Landschaften und Gebäude stehen rundherum, auch schräg.</div>
        ${up ? `<div class="pl small upl">Zur Stadt ausbauen: ${H.homesIn(h, { type: 'city' })} Wohnplätze</div><div class="pc">${costHtml(h, up)}</div>
        <button class="btn small blue" data-act="hofup" ${H.canPay(h, up) ? '' : 'disabled'}>${ic('stufe')}Zur Stadt</button>` : ''}${gone}`;
    } else if (c.type === 'find') {
      cls = 'gold';
      [title, body] = findPanel(this, k, c);
    } else if (c.type === 'deko') {
      cls = 'green';
      [title, body] = dekoPanel(this, c);
      body += gone.replace('Abreißen', 'Wegräumen');
    } else if (c.type === 'water') {
      cls = 'blue';
      [title, body] = waterPanel(this, k);
    } else {
      title = 'Straße';
      body = `<div class="pl small">Auf Straßen kommen Träger doppelt so schnell voran. Neue Siedlungen brauchen eine Straße daneben.</div>${gone}`;
    }
    if (c.type !== 'water' && c.type !== 'road') { const dock = dockLine(this, k, b => placeName(h, b)); if (dock) body = gone && body.endsWith(gone) ? body.slice(0, -gone.length) + dock + gone : body + dock; }
    const html = `<div class="phead ${cls}">${title}<button data-act="hofunsel">×</button></div><div class="pbody">${busy}${body}</div>`;
    morph(el, html);
    const fresh = el.classList.contains('hidden') || this.panelOf !== H.key(x, y);
    this.panelOf = H.key(x, y);
    // Neben das Feld setzen (rechts, wenn Platz ist, sonst links)
    const p = this.app.toScreen(this.world.cellPos(x, y)), s = C * p.z;
    // (die Tafel ist vergrößert, deshalb in Pixeln der übrigen Oberfläche messen)
    el.classList.remove('hidden');
    const mz = parseFloat(this.hud.root.style.getPropertyValue('--mz')) || 1, bar = this.$('hofbar');
    // Höher als der Platz unter der Leiste darf sie nicht werden, dann lässt sie sich innen wischen
    el.style.setProperty('--ph', `${Math.floor((this.app.h - bar.offsetTop - bar.offsetHeight - 7) / mz)}px`);
    if (fresh) el.querySelector('.pbody').scrollTop = 0;
    const r = el.getBoundingClientRect();
    const W = r.width / this.app.s, aw = this.app.w, ah = this.app.h;
    let left = p.x + s + 4;
    if (left + W > aw - 4) left = p.x - W - 4;
    // (nicht über die Leiste oben und die Knöpfe unten, solange es passt)
    const low = ah - r.height / this.app.s - 34;
    const top = Math.max(Math.min(bar.offsetTop + bar.offsetHeight + 3, Math.max(4, low)), Math.min(low, p.y - 6));
    el.style.left = `${Math.max(4, left) / mz}px`;
    el.style.top = `${top / mz}px`;
    if (fresh) move(el, [{ opacity: 0, scale: 0.94, translate: `${left > p.x ? -5 : 5}px 0` }, { opacity: 1, scale: 1, translate: '0 0' }], 170, OUT);
  }

  // ---------- Fenster ----------
  // ---------- Mithelfen: Minispiel ----------
  gameModal(x, y) {
    const h = this.h, c = h.grid[H.key(x, y)], g = H.cropOf(c), info = GAMES[g];
    this.open = 'game';
    const per = H.basket(h, x, y);
    const table = [1, 2, 3].map(st => `<span>${[0, 1, 2].map(i => img(starUrl(i < st), 'st')).join('')}<b>+${per * HELP_BASKETS[st]}</b>${ic(g)}</span>`).join('');
    this.hud.openModal(`
      ${head(info.name, 'hand')}
      <div class="mtext">${info.text}</div>
      <div class="mgwrap"><canvas id="mgc" width="${MG_W}" height="${MG_H}"></canvas>
        <div class="mgover" id="mgover"><b>Tippe, um zu beginnen</b><small>Deine Tat zählt erst, wenn das Spiel vorbei ist.</small></div></div>
      <div class="mgbar"><span class="mgtime"><i id="mgtime"></i></span><span class="mgscore" id="mgscore"></span></div>
      <div class="mgtable">${table}</div>
      <div class="mgnote">Drei Sterne bringen Schwung: Wer hier arbeitet, ist dann bis zum Abend ${SCHWUNG} % schneller.</div>
      <div class="mbtns" id="mgbtns">${plankBtn('hofmgcancel', 72, 22, 'wood', '<span>Abbrechen</span>', 45)}</div>`, 'hofg');
    const $ = id => document.getElementById(id);
    this.game = new MiniGame(g, $('mgc'), { time: $('mgtime'), score: $('mgscore'), over: $('mgover') }, n => this.app.sfx.play(n), stars => {
      if (!this.h || this.open !== 'game') return;
      const n = H.help(h, x, y, stars);
      const ok = typeof n === 'number';
      const texts = ['Das üben wir noch. Ein Korb gibt es trotzdem.', 'Ganz ordentlich!', 'Sehr gut!', 'Meisterhaft!'];
      $('mgover').innerHTML = `<div class="mgstars">${[0, 1, 2].map(i => img(starUrl(i < stars), i < stars ? 'st on' : 'st')).join('')}</div>
        <b>${texts[stars]}</b>${ok ? `<span class="mggot">+${n} ${ic(g)} ${HELP_BASKETS[stars] > 1 ? `(${HELP_BASKETS[stars]} Körbe)` : '(1 Korb)'}</span>${stars === 3 ? `<small>Das macht Schwung! Hier arbeiten heute alle ${SCHWUNG} % schneller.</small>` : ''}` : `<small>${n}</small>`}`;
      $('mgover').classList.remove('hidden');
      $('mgover').classList.add('end');
      $('mgbtns').innerHTML = plankBtn('hofmgdone', 84, 22, 'royal', `${ic(g)}<span>Einsammeln</span>`, 46);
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
  // Was ist gerade gefragt?
  trendText() {
    const h = this.h, up = SOLD.filter(r => H.wanted(h, r) > 1);
    return up.length ? `Gefragt im ${SEASON_NAME[H.seasonOf(h.day)]}: ${up.map(r => `<span class="hofinl">${ic(r)} <b>${RES_NAME[r]}</b></span>`).join(', ')}. Dafür zahlt der Markt mehr.` : '';
  }
  marketModal() {
    const h = this.h;
    this.open = 'market';
    // Nur, was man hat oder erntet
    const list = SOLD.filter(r => h.res[r] >= 1 || h.cart[r] > 0 || (RAW.includes(r) && H.cells(h).some(([, , c]) => c.type === 'land' && H.cropOf(c) === r)));
    const need = H.planMeals(h).hungry ? H.eatNeed(h) : H.planMeals(h).use.getreide;
    const rows = list.map(r => {
      const n = Math.floor(h.res[r]), on = h.cart[r], p = H.sellPrice(h, r), hot = H.wanted(h, r) > 1, low = H.moodOf(h, r) < 0.95;
      const warn = r === 'getreide' && n < need;
      return `<div class="crow ${on ? 'on' : ''}">
        <span class="cn">${ic(r)}<span><b>${RES_NAME[r]}</b><small class="${low ? 'low' : hot ? 'hot' : ''}">${dec(p)} ${ic('taler', 'inl')}${low ? 'gefallen' : hot ? 'gefragt' : ''}</small></span></span>
        <span class="cl ${warn ? 'warn' : ''}"><b>${num(n)}</b>${warn ? `<small>Essen: ${need}</small>` : ''}</span>
        <span class="cb">
          <button class="btn tiny" data-act="hofload" data-r="${r}" data-n="back" ${on ? '' : 'disabled'} title="Alles zurück ins Lager">${ic('pfeilL')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="1" ${n >= 1 ? '' : 'disabled'}>1${ic('pfeil')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="10" ${n >= 1 ? '' : 'disabled'}>10${ic('pfeil')}</button>
          <button class="btn tiny blue" data-act="hofload" data-r="${r}" data-n="all" ${n >= 1 ? '' : 'disabled'}>Alle${ic('pfeil')}</button>
        </span>
        <span class="cc"><b>${num(on)}</b></span>
        <span class="ct">${on ? `<b>${num(H.saleValue(h, r, on))}</b>${ic('taler')}` : '<i>-</i>'}</span>
      </div>`;
    }).join('') || '<div class="cempty">Noch nichts zu verkaufen. Setze Einwohner auf die Felder!</div>';
    const value = H.cartValue(h), late = h.clock >= WORK_TO, any = SOLD.some(r => h.cart[r] > 0);
    const m = document.getElementById('modal'), st = m?.scrollTop;
    this.hud.openModal(`
      ${head('Marktkarren', 'karren')}
      <div class="cartscene">${img(cartScene(h.res, h.cart).toDataURL(), 'scene')}
        <span class="lbl l">${ic('haus')}Lager</span><span class="lbl r">${ic('karren')}Marktkarren</span>
        <span class="sign">${late ? 'Unterwegs' : 'Fährt um 18 Uhr'}</span></div>
      <div class="trend">${ic('taler')}<span>${this.trendText()} Verkaufst du viel vom Gleichen, fällt der Preis für ein paar Tage.</span></div>
      <div class="chead"><span class="cn">Ware</span><span class="cl">Bleibt im Lager</span><span class="cb">aufladen</span><span class="cc">Wird verkauft</span><span class="ct">Taler</span></div>
      <div class="crows">${rows}</div>
      <div class="carttotal ${value ? 'on' : ''}">${ic('karren')}<span>${value ? `Heute Nacht verkauft der Händler alles auf dem Karren für <b>${num(value)} Taler</b>.` : 'Der Karren ist noch leer. Lade auf, was du verkaufen willst.'}</span></div>
      ${h.rank >= 1 ? `<div class="bertarow"><button class="btn small ${h.berta ? 'blue' : ''}" data-act="hofberta">Marktfrau Berta: ${h.berta ? 'belädt jeden Abend um 18 Uhr' : 'aus (tippe zum Einschalten)'}</button><button class="btn small" data-act="hofbertaset">${ic('zahnrad')}Einstellen</button></div>` : ''}
      <div class="mbtns">${any ? plankBtn('hofunloadall', 76, 22, 'wood', `${ic('pfeilL')}<span>Alles zurück</span>`, 47) : ''}${plankBtn('hofclose', 60, 22, 'wood', '<span>Fertig</span>', 33)}${plankBtn('hofloadall', 104, 22, 'royal', `${ic('karren')}<span>Alles aufladen</span>`, 34)}</div>
      <div class="note">Die Taler bekommst du am Morgen. „Alles aufladen“ lässt Essen, Werkzeug und alles im Lager, was deine Werkstätten, der König oder das nächste Fest brauchen.</div>`, 'hofm');
    if (st) document.getElementById('modal').scrollTop = st;
  }

  // Marktfrau Berta einstellen: pro Ware verkaufen ja/nein, wie viel bleibt, ab welchem Preis
  bertaModal() {
    const h = this.h;
    this.open = 'berta';
    const list = SOLD.filter(r => h.res[r] >= 1 || h.made[r] > 0 || h.bertaRules?.[r] || (RAW.includes(r) && H.cells(h).some(([, , c]) => c.type === 'land' && H.cropOf(c) === r)));
    const minName = { 0: 'immer', 100: 'ab normal', 130: 'nur teuer' };
    const rows = list.map(r => {
      const q = H.bertaRule(h, r), p = H.sellPrice(h, r), ok = !q.min || p >= PRICE[r] * q.min / 100;
      return `<div class="brow ${q.on ? 'on' : ''}">
        <span class="cn">${ic(r)}<span><b>${RES_NAME[r]}</b><small>jetzt ${dec(p)} ${ic('taler', 'inl')}</small></span></span>
        <button class="btn tiny ${q.on ? 'blue' : ''}" data-act="hofbr" data-r="${r}" data-f="on">${q.on ? 'Verkaufen' : 'Behalten'}</button>
        <span class="bk"><button class="btn tiny" data-act="hofbr" data-r="${r}" data-f="keep" data-d="-10" ${q.keep > 0 ? '' : 'disabled'}>−</button><b>${q.keep}</b><button class="btn tiny" data-act="hofbr" data-r="${r}" data-f="keep" data-d="10">+</button></span>
        <span class="bm">${H.BERTA_MIN.map(m => `<button class="btn tiny ${q.min === m ? 'blue' : ''}" data-act="hofbr" data-r="${r}" data-f="min" data-m="${m}">${minName[m]}</button>`).join('')}</span>
        <span class="bs ${q.on && ok ? 'go' : ''}">${!q.on ? 'nein' : ok ? 'heute ja' : 'zu billig'}</span>
      </div>`;
    }).join('') || '<div class="cempty">Noch keine Waren.</div>';
    this.hud.openModal(`
      ${head('Marktfrau Berta', 'karren')}
      <div class="mtext">Berta legt jeden Abend um 18 Uhr Waren auf den Karren. Hier sagst du ihr, was sie verkauft, wie viel immer im Lager bleibt und ab welchem Preis. Essen für die nächsten Tage und was der König oder das nächste Fest braucht, lässt sie sowieso da.</div>
      <div class="bhead"><span class="cn">Ware</span><span>Verkaufen?</span><span>Bleibt immer</span><span>Preis</span><span>Heute</span></div>
      <div class="crows">${rows}</div>
      <div class="mbtns">${plankBtn('hofbertareset', 84, 22, 'wood', '<span>Wie am Anfang</span>', 61)}${plankBtn('hofmarket', 64, 22, 'royal', '<span>Fertig</span>', 62)}</div>`, 'hofm');
  }

  // ---------- Der König: Rang, Aufträge, Wunsch ----------
  kingModal() {
    const h = this.h, R = H.rankOf(h), next = RANKS[h.rank + 1], w = h.wish;
    this.open = 'king';
    const bar = (a, b) => `<span class="kbar"><i style="width:${Math.round(100 * a / b)}%"></i><b>${num(a)}/${num(b)}</b></span>`;
    const canGive = left => Object.keys(left).some(g => H.have(h, g) >= 1);
    const need = left => Object.entries(left).map(([g, n]) => `<span class="slot ${H.have(h, g) < n ? 'miss' : ''}">${ic(g)}<b>${num(n)}</b></span>`).join('');
    const rows = R.orders.map(o => {
      const s = H.orderState(h, o);
      return `<div class="korder ${s.done ? 'done' : ''}">${ic(s.done ? 'haken' : o.icon)}<span class="kt"><b>${o.text}</b>${s.done ? '<small>Geschafft!</small>' : s.left ? `<span class="pc">Fehlt noch: ${need(s.left)}</span>` : bar(s.have, s.need)}</span>
        ${s.left && !s.done ? `<button class="btn small blue" data-act="hofgive" data-id="${o.id}" ${canGive(s.left) ? '' : 'disabled'}>Liefern</button>` : ''}</div>`;
    }).join('');
    const d = w ? w.by - h.day : 0;
    const wish = w ? `<div class="korder wish">${ic('geschenk')}<span class="kt"><b>Der König möchte ${things(w.give)}</b><small>${d > 0 ? `Noch ${plural(d, 'Tag', 'Tage')} Zeit` : 'Nur noch heute'} · Lohn: <b>${num(w.pay)}</b> ${ic('taler', 'inl')}</small><span class="pc">Fehlt noch: ${need(H.wishLeft(h))}</span></span>
        <button class="btn small blue" data-act="hofgive" data-id="wish" ${canGive(H.wishLeft(h)) ? '' : 'disabled'}>Liefern</button></div>`
      : `<div class="korder">${ic('mond')}<span class="kt"><b>Gerade hat der König keinen Wunsch.</b><small>${h.day < h.nextWish ? `Der nächste kommt frühestens in ${plural(h.nextWish - h.day, 'Tag', 'Tagen')}.` : 'Bald kommt ein neuer Bote.'}</small></span></div>`;
    const st = document.getElementById('modal')?.scrollTop;
    this.hud.openModal(`
      ${head('Der König', 'krone')}
      ${this.rankSteps()}
      ${H.openGoals(h).length ? `<div class="fsec">Deine Ziele <small>${GOALS.filter(g => h.doneGoals.includes(g.id)).length} von ${GOALS.length} geschafft, die Reihenfolge ist egal</small></div>
      <div class="kgoals">${H.openGoals(h).map(g => `<div><span>${g.text}</span><b>${g.reward}${ic('taler')}</b></div>`).join('')}</div>` : ''}
      <div class="fsec">${R.orders.length ? `Deine Aufträge als ${R.name}` : `Du bist ${R.name}!`} <small>${next ? `Sind alle geschafft, wirst du ${next.name}.` : 'Das ist der höchste Rang im ganzen Königreich.'}</small></div>
      <div class="korders">${rows || `<div class="korder done">${ic('krone')}<span class="kt"><b>${R.more}</b></span></div>`}</div>
      <div class="fsec">Gunst des Königs <small>Ein erfüllter Wunsch bringt ein Herz, ein verpasster kostet eins.</small></div>
      <div class="korder gunst"><span class="hearts">${Array.from({ length: GUNST_MAX }, (_, i) => ic(i < h.gunst ? 'herz' : 'herzleer')).join('')}</span><span class="kt"><b>${['Der König ist beleidigt', 'Der König ist verstimmt', 'Der König wartet ab', 'Der König mag dich', 'Der König schätzt dich sehr', 'Du bist sein Liebling'][h.gunst]}</b><small>${h.gunst >= GUNST_GOOD ? 'Er zahlt für Wünsche ein Viertel mehr.' : h.gunst ? `Ab ${GUNST_GOOD} Herzen zahlt er für Wünsche ein Viertel mehr.` : `Deshalb kommt ${GUNST_BAD} Tage lang kein Wunsch.`}</small></span></div>
      <div class="fsec">Wunsch des Königs <small>Er zahlt ${H.wishPay(h) > 2 ? 'das Dreifache' : 'doppelt'}. Bisher erfüllt: ${h.wishes}</small></div>
      <div class="korders">${wish}</div>
      <div class="note">„Liefern“ gibt alles ab, was davon gerade im Vorrat liegt. Der Rest kann später kommen.</div>
      <div class="mbtns">${plankBtn('hofclose', 64, 22, 'wood', '<span>Fertig</span>', 56)}</div>`, 'hofl');
    if (st) document.getElementById('modal').scrollTop = st;
  }

  // ---------- Ereignis von heute ----------
  eventModal() {
    const h = this.h, e = h.event;
    if (!e) return;
    this.open = 'event';
    const E = EVENTS[e.type], cost = o => Object.entries(o).map(([g, n]) => `<span class="slot ${H.have(h, g) < n ? 'miss' : ''}">${ic(g)}<b>${num(n)}</b></span>`).join('');
    let body = '';
    if (e.type === 'haendler') {
      body = `<div class="korders">${e.offers.map((o, i) => `<div class="korder ${o.done ? 'done' : ''}"><span class="kt"><span class="pc">Du gibst ${cost(o.give)}</span><span class="pc">Du bekommst ${things(o.get)}</span></span>
        ${o.done ? `<b class="ok">${ic('haken')}Getauscht</b>` : `<button class="btn small blue" data-act="hofanswer" data-i="${i}" ${Object.entries(o.give).every(([g, n]) => H.have(h, g) >= n) ? '' : 'disabled'}>${ic('tausch')}Tauschen</button>`}</div>`).join('')}</div>`;
    }
    if (e.type === 'fest') {
      body = e.done ? `<div class="fnote">${ic('fest')}<span>Das war ein schönes Fest! Noch ${plural(h.cheer, 'Tag', 'Tage')} arbeiten alle ${CHEER_TEMPO} % schneller.</span></div>`
        : `<button class="btn blue" data-act="hofanswer" ${h.res[e.res] >= e.n ? '' : 'disabled'}>${ic(e.res)}${e.n} ${RES_NAME[e.res]} spendieren (da: ${num(h.res[e.res])})</button>`;
    }
    // Zwei Möglichkeiten nebeneinander: [Zeichen, Name, was passiert, Knopf, geht es?]
    const room = H.homes(h) - h.folk.length, full = room < 1 && !e.done ? '<br><i>Gerade ist kein Wohnplatz frei.</i>' : '';
    const two = list => `<div class="evtwo">${list.map(([icon, name, text, btn, ok], i) => `<div class="evopt ${e.done && e.pick === i ? 'on' : ''} ${e.done && e.pick !== i ? 'off' : ''}">${ic(icon)}<b>${name}</b><p>${text.replaceAll(' %', '\u00a0%')}</p>${e.done ? (e.pick === i ? `<b class="ok">${ic('haken')}Gewählt</b>` : '') : btn ? `<button class="btn small blue" data-act="hofanswer" data-i="${i}" ${ok ? '' : 'disabled'}>${btn}</button>` : ''}</div>`).join('')}</div>`;
    if (e.type === 'raeuber') {
      const over = ALL.filter(g => H.raidLoss(h, e, g) > 0), band = e.band || H.bandOf(h), kn = Math.min(band, H.knights(h)), q = H.quickSale(h);
      body = e.done ? `<div class="fnote">${ic('schild')}<span>Deine Wachen stehen bereit. Heute Nacht wird nichts gestohlen.</span></div>`
        : `${kn || h.rank >= 3 ? `<div class="fnote ${kn === band ? '' : 'bad'}">${ic('ritter')}<span>${kn === band ? `Deine Ritter vertreiben alle <b>${band}</b> Räuber. Lass sie ruhig kommen!` : `<b>${band}</b> Räuber gegen <b>${kn}</b> Ritter. Jeder Ritter vertreibt einen Räuber.`}</span>${h.res.ritter >= 1 && kn < band ? '<button class="btn tiny blue" data-act="hofware" data-g="ritter">Mehr Ritter</button>' : ''}</div>` : ''}
          ${e.sold ? `<div class="fnote">${ic('taler')}<span>Schnell verkauft für <b>${num(e.sold)} Taler</b>.</span></div>` : ''}
          ${kn === band ? '' : `<div class="fnote ${over.length ? 'bad' : ''}">${ic('raeuber')}<span>${over.length ? `Gerade in Gefahr: ${over.map(g => `<span class="hofinl"><b>${H.raidLoss(h, e, g)}</b> ${ic(g)}</span>`).join(' ')}` : 'Gerade liegt nirgends zu viel. Du bist sicher.'}</span></div>`}
          ${kn === band || (!over.length && !q.n) ? '' : two([['schild', 'Wachen aufstellen', 'Heute Nacht wird nichts gestohlen.', `${e.pay} ${ic('taler', 'inl')}`, h.taler >= e.pay],
            ['karren', 'Schnell verkaufen', `${q.n} Stück gehen heute zum halben Preis weg.`, `+${num(q.taler)} ${ic('taler', 'inl')}`, q.n > 0]])}`;
    }
    if (e.type === 'ernte') body = two([['korb', 'Volle Körbe', 'Heute ist in jedem Korb doppelt so viel.', 'Ernten', true], ['m_lehrling', 'In Ruhe lernen', 'Normale Körbe, aber alle dort lernen heute dreimal so schnell.', 'Lernen', true]]);
    if (e.type === 'sturm') {
      const free = H.cap(h) - h.res.holz, n = Math.min(H.stormWood(h), free);
      body = e.done ? `<div class="fnote">${ic('holz')}<span>Die Leute von den Feldern haben <b>${e.wood} Holz</b> gesammelt. Sie ruhen sich für heute aus.</span></div>`
        : two([['hand', 'Einfach weiter', 'Alle arbeiten wie immer, nur die Wege dauern länger.', '', true], ['holz', 'Sturmholz sammeln', 'Alle von den Feldern holen heute Holz. Die Werkstätten arbeiten weiter.', n > 0 ? `etwa +${num(n)} ${ic('holz', 'inl')}` : free > 0 ? 'Heute zu spät' : 'Vorrat ist voll', n > 0]]);
    }
    if (e.type === 'krank') {
      const ill = h.folk.filter(f => f.ill);
      body = e.done ? `<div class="fnote">${ic('haken')}<span>Der heiße Tee hat geholfen. Alle sind wieder gesund!</span></div>`
        : `<div class="fnote bad">${ic('seuche')}<span>Krank: ${ill.map(f => H.nameOf(f)).join(', ') || 'niemand mehr'}</span></div>${ill.length ? two([['honig', 'Tee mit Honig', 'Alle sind sofort wieder gesund.', `${e.pay} ${ic('taler', 'inl')}`, h.taler >= e.pay], ['bett', 'Abwarten', e.again ? 'Morgen sind alle wieder gesund.' : 'Kostet nichts, aber morgen sind 2 andere krank.', '', true]]) : ''}`;
    }
    if (e.type === 'familie') body = two([['leute', e.n === 1 ? 'Der Wanderer' : `Familie mit ${e.n} Leuten`, `${e.n === 1 ? 'Ein ganz normaler neuer Einwohner.' : `${e.n} normale neue Einwohner.`}${full}`, 'Willkommen!', room > 0], ...(e.kind ? [[`job_${e.kind}`, KIND_NAME[e.kind], `Nur einer, aber schon auf Stufe ${FAMILIE_LEVEL}.${full}`, 'Willkommen!', room > 0]] : [])]);
    if (e.type === 'gesell') body = two([[`job_${e.kind}`, 'Bleib bei uns!', `Er wohnt ab jetzt hier (${KIND_NAME[e.kind]}, Stufe ${GESELL_LEVEL}).${full}`, `${GESELL_COST} ${ic('taler', 'inl')}`, room > 0 && h.taler >= GESELL_COST], ['buch', 'Gute Reise!', 'Er schreibt dir auf, was er unterwegs gelernt hat.', `+${GESELL_WISSEN} ${ic('buch', 'inl')}`, true]]);
    if (e.type === 'streit') body = two(e.at.map(k => { const c = h.grid[k], id = H.isShop(c) ? c.id : null; return [id ? `job_${TRADE[id]}` : 'abriss', id ? placeName(h, k) : 'Gibt es nicht mehr', id ? `Stufe ${c.lvl}. Arbeitet dann ${STREIT_DAYS} Tage lang ${STREIT_TEMPO} % schneller.` : '', id ? 'Du hast recht!' : '', !!id]; }));
    if (e.type === 'pruefer') body = e.done ? `<div class="fnote">${ic(e.goods[e.pick])}<span>Er ist begeistert! ${SIEGEL_DAYS} Tage lang bringt ${RES_NAME[e.goods[e.pick]]} auf dem Markt das Doppelte.</span></div>`
      : `<div class="korders">${e.goods.map((g, i) => `<div class="korder">${ic(g)}<span class="kt"><b>${RES_NAME[g]}</b><small>Im Vorrat: ${h.res[g]} · normal ${dec(PRICE[g])} ${ic('taler', 'inl')} das Stück</small></span><button class="btn small blue" data-act="hofanswer" data-i="${i}" ${h.res[g] >= 1 ? '' : 'disabled'}>Zeigen</button></div>`).join('')}</div>`;
    if (e.type === 'baumeister') body = `<button class="btn blue" data-act="hofshopat" data-t="${shopItem(e.item).tab}">${ic('laden')}Zum Laden</button>`;
    const pic = e.type === 'ernte' ? LAND_KIND[e.res] : E.art;
    this.hud.openModal(`
      ${head(E.name, EVENT_ICON[e.type])}
      <div class="evart ${body.includes('evopt') ? 'flat' : ''}">${img(e.type === 'sturm' ? url('storm', stormPic) : e.type === 'gesell' ? url('gesell', gesellPic) : e.type === 'streit' ? url('streit', streitPic) : e.type === 'pruefer' ? url(`pruefer${e.goods[0]}`, () => prueferPic(e.goods[0])) : cardArtUrl(pic, 90, 44, 'a'))}</div>
      <div class="mtext center">${E.text(e)}</div>
      ${body ? `<div class="evbody">${body}</div>` : ''}
      <div class="mbtns">${plankBtn('hofclose', 64, 22, 'wood', '<span>Fertig</span>', 57)}</div>`, 'narrow');
  }

  shopModal() {
    const h = this.h;
    this.open = 'shop';
    const tabs = TABS.map(([t, name]) => `<button class="btn ${this.tab === t ? 'blue' : ''}" data-act="hoftab" data-t="${t}">${name}</button>`).join('');
    // Nur was freigeschaltet ist, steht im Laden. Festschmuck erst, wenn man welchen geschenkt bekommen hat.
    const all = SHOP.filter(it => it.tab === this.tab), got = it => H.unlocked(h, it) && (it.kind !== 'deko' || h.deko[it.id] > 0 || Object.values(h.grid).some(c => c.type === 'deko' && c.id === it.id));
    const items = all.filter(got).map(it => {
      // Festschmuck gibt es nur beim Fest, zum Aufstellen muss welcher da sein
      if (it.kind === 'deko') {
        const n = h.deko[it.id] || 0;
        return `<button class="sitem ${n ? '' : 'dim'}" data-act="${n ? 'hofbuy' : 'hofcal'}" data-id="${it.id}">${img(artFor(it), 'sart')}<div class="sinfo"><b>${it.name}</b><small>${it.text}</small><div class="pc"><b class="half">${n ? (n > 1 ? `${n}-mal da, jetzt aufstellen` : 'Jetzt aufstellen') : 'Steht schon im Tal'}</b></div></div></button>`;
      }
      if (it.kind === 'roden') return `<button class="sitem" data-act="hofland">${img(artFor(it), 'sart')}<div class="sinfo"><b>${it.name}</b><small>${it.text}</small><div class="pc"><b class="half">${landShopLine(h)}</b></div></div></button>`;
      // Meisterwerk noch nicht gebaut: Antippen zeigt im Warenbuch, was dafür fehlt
      if (it.work && !H.soldOut(h, it) && h.res[it.id] < 1) return `<button class="sitem dim" data-act="hofware" data-g="${it.id}">${img(artFor(it), 'sart')}<div class="sinfo"><b>${it.name}</b><small>${it.text}</small><div class="pc"><b class="half">Muss erst gebaut werden (tippen)</b></div></div></button>`;
      if (H.soldOut(h, it)) return `<div class="sitem dim">${img(artFor(it), 'sart')}<div class="sinfo"><b>${it.name}</b><small>Steht schon in deinem Tal.</small></div></div>`;
      const cost = H.price(h, it), ok = H.canPay(h, cost), own = h.bought[it.id] || 0, half = h.event?.type === 'baumeister' && h.event.item === it.id;
      return `<button class="sitem ${ok ? '' : 'dim'}" data-act="hofbuy" data-id="${it.id}">${img(artFor(it), 'sart')}
        <div class="sinfo"><b>${it.name}${own ? `<i> · ${['bach', 'fluss'].includes(it.kind) ? (own === 1 ? '1 Stück' : `${own} Stücke`) : `${own} gekauft`}</i>` : ''}</b><small>${it.kind === 'land' && Object.values(h.grid).some(c => c.type === 'water') ? it.text.replace('liegen.', 'liegen oder am großen Fluss.') : it.text}</small><div class="pc">${Object.keys(cost).length ? (it.work ? '<b class="half">Fertig! Jetzt aufstellen</b>' : costHtml(h, cost)) : '<b class="half">Schon bezahlt</b>'}${half ? '<b class="half">Heute halber Preis!</b>' : ''}</div></div></button>`;
    }).join('');
    this.hud.openModal(`
      ${head('Baumeister-Laden', 'laden')}
      <div class="stabs">${tabs}<span class="have">${ic('taler')}<b>${num(h.taler)}</b></span></div>
      <div class="sitems">${items}${this.shopMore(all.filter(it => !H.unlocked(h, it)))}</div>
      <div class="mbtns">${plankBtn('hoftree', 104, 22, 'wood', `${ic('buch')}<span>Forschungsbaum</span>${H.readyNodes(h).length ? `<i class="nb">${H.readyNodes(h).length}</i>` : ''}`, 63)}${plankBtn('hofclose', 64, 22, 'royal', '<span>Fertig</span>', 35)}</div>`, 'hofs');
  }
  // Was hier noch fehlt, steht nicht einzeln im Laden. Eine Karte am Ende sagt nur, woher mehr kommt.
  shopMore(left) {
    const h = this.h, tree = left.filter(isTech), rest = left.filter(it => !isTech(it));
    const ready = H.readyNodes(h).filter(n => tree.some(it => it.id === n.id)), card = (icon, title, text, act = '') => `<${act ? 'button' : 'div'} class="sitem more" ${act}>${ic(icon)}<div class="sinfo"><b>${title}</b><small>${text}</small></div></${act ? 'button' : 'div'}>`;
    const taler = Math.min(...rest.filter(it => h.earned < (it.need || 0)).map(it => it.need)), rank = Math.min(...rest.filter(it => h.rank < (it.rank || 0)).map(it => it.rank));
    return (tree.length ? card('buch', 'Mehr gibt es im Forschungsbaum', `${ready.length ? `<em>${ready.length === 1 ? 'Eine Sache' : `${ready.length} Sachen`} für diese Seite kannst du sofort erforschen.</em> ` : ''}Was du dort freischaltest, kannst du danach hier kaufen.`, `data-act="hoftree"${ready.length ? ` data-id="${ready[0].id}"` : ''}`) : '')
      + (taler < Infinity ? card('taler', `Ab ${num(taler)} verdienten Talern kommt hier etwas dazu`, `Bisher hast du ${num(h.earned)} verdient.`) : rank < Infinity ? card('krone', `Ab dem Rang ${RANKS[rank].name} kommt hier etwas dazu`, `Du bist ${H.rankOf(h).name}. Was dir zum nächsten Rang fehlt, steht beim König.`, 'data-act="hofking"') : '');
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
      <div class="pace"><span>${ic('leute')} Tal zeigen</span><div>${[[0, 'Aufgeräumt', `ab ${QUIET_FROM} Leuten`], [1, 'Alles', 'jeden Einwohner']].map(([v, n, t]) => `<button class="btn tiny ${!!h.showAll === !!v ? 'blue' : ''}" data-act="hofshowall" data-v="${v}">${n}<i>${t}</i></button>`).join('')}</div></div>
      <div class="note">Dein Fürstenhof wird von selbst gespeichert. Solange ein Fenster offen ist, steht die Zeit still.</div>`, 'narrow');
  }
  helpModal() {
    this.hud.openModal(`
      ${head("So geht's", 'buch')}
      <div class="mtext hofhelp">
        <p>${ic('sonne')} <b>Der Tag:</b> Ein Tag geht von 6 Uhr morgens bis 2 Uhr nachts und dauert etwa 5 Minuten (im Menü einstellbar). Die Zeit läuft nur, solange du spielst und kein Fenster offen ist.</p>
        <p>${ic('leute')} <b>Einwohner:</b> Tippe eine Landschaft an und setze Einwohner mit „+“ darauf (bis zu 3). Von ${this.h ? H.startHour(this.h) : 8} bis 18 Uhr füllen sie Körbe und bringen sie zum nächsten Lager. Alle Lager zusammen sind dein Vorrat. In den Siedlungen wird nur gewohnt und geschlafen, abends laufen alle dorthin nach Hause.</p>
        <p>${ic('haus')} <b>Aufgeräumtes Tal:</b> Ab ${QUIET_FROM} Einwohnern siehst du auf jedem Feld nur noch einen. Tippe auf einen Ort, dann erscheinen dort alle. Im Menü kannst du auch immer alle zeigen lassen.</p>
        <p>${ic('traeger')} <b>Aufgaben:</b> Mit dem Knopf „Leute“ gibst du jedem eine Aufgabe. „Arbeiten und Tragen“ geht immer. Ab der ersten Werkstatt gibt es auch „Nur Arbeiten“ und „Nur Tragen“: Ein Träger nimmt mehrere Körbe auf einmal mit. Das lohnt sich meistens, sobald 3 Leute an einem Ort arbeiten. Dann erscheint dort der Knopf „Träger einsetzen“. Auf Straßen geht es doppelt so schnell.${this.h?.special ? ' <button class="btn tiny" data-act="hoflesson">Noch einmal zeigen</button>' : ''}</p>
        <p>${ic('bach')} <b>Bach graben:</b> Kaufe im Laden „Bach graben“ und zieh mit dem Finger vom Strom links aus zwischen deinen Häusern hindurch (das erste Stück kostet ${BACH} Taler, jedes weitere etwas mehr). Er braucht kein eigenes Feld. Am nächsten Morgen kommt das Wasser. Was direkt daran liegt, bekommt einen Steg, und kleine Kähne bringen die Waren von selbst weiter, immer mit der Strömung. Auf einen Kahn passen ${BACH_RAFT} Körbe. Wege führen von selbst über kleine Stege.</p>
        <p>${ic('floss')} <b>Großer Fluss:</b> Ihn musst du erst erforschen. Er braucht ganze Felder, dafür passen auf ein Floß ${H.raftSize(this.h)} Körbe, und an seinem Ufer darfst du auch ohne Siedlung bauen. Ohne Brücke muss man langsam hindurchwaten. Im Winter friert jedes Wasser zu, dann läuft man übers Eis.</p>
        <p>${ic('beil')} <b>Wald roden:</b> Rund um die Lichtung stehen fünf Waldstücke. Ab dem Rang ${RANKS[CLEAR_RANK].name} kannst du sie roden (Wald antippen oder im Laden unter „Orte“). Das kostet Taler, Eisenwerkzeug und Baumaterial, und ein paar Leute sind einige Tage dort beschäftigt. Dafür bekommst du neue Felder, Holz und jedes Mal einen Fund, zum Beispiel eine heiße Quelle oder eine alte Mine.</p>
        <p>${ic('kalender')} <b>Kalender und Feste:</b> Am 7. Tag jeder Jahreszeit feiert dein Dorf abends ein Fest (das erste im ersten Sommer). Tippe auf den Kalender unter der Uhr, dort stehen die drei Aufgaben. Jede ist ein Stern: Ein Stern macht ${CHEER_DAYS} Tage lang alle ${CHEER_TEMPO} % schneller, zwei bringen dazu Wissen, und mit drei Sternen suchst du dir ein Geschenk aus. Ohne Stern passiert nichts Schlimmes.</p>
        <p>${ic('feier')} <b>Festschmuck:</b> Maibaum, Fahnenmast, Dorfbrunnen und Laternenbaum gibt es nur beim Fest. Du stellst sie über den Laden auf. Wer direkt daneben arbeitet, ist ein bisschen schneller.</p>
        <p>${ic('krone')} <b>Der König:</b> Er hat immer drei Aufträge für dich. Sind alle geschafft, steigst du im Rang auf und bekommst etwas Neues, zum Beispiel Helfer oder Gebäude. Dazwischen schickt er Wünsche und zahlt dafür doppelt. Jeder erfüllte Wunsch bringt ein Herz, jeder verpasste kostet eins. Ab ${GUNST_GOOD} Herzen zahlt er ein Viertel mehr, und ohne Herzen kommt ${GUNST_BAD} Tage lang kein Wunsch.</p>
        <p>${ic('wolke')} <b>Ereignisse:</b> Ab dem 4. Tag passiert morgens manchmal etwas Besonderes. Ein Schild unten links erinnert dich daran. Tippe darauf, dann suchst du aus, was passiert. Meistens hast du zwei Möglichkeiten.</p>
        <p>${ic('arbeiter')} <b>Werkstätten:</b> Sie machen aus Rohstoffen wertvollere Waren, zum Beispiel aus Holz Bretter und daraus Möbel. Wer hier „Arbeiten und Tragen“ hat, holt die Zutaten selbst aus dem Vorrat. Ein Warnzeichen zeigt, wo es hakt.</p>
        <p>${ic('zahnrad')} <b>Werkstatt einstellen:</b> Ab Stufe 2 und 3 lernt eine Werkstatt neue Rezepte. Unter „Einstellen“ schaltest du sie an und bringst sie in eine Reihenfolge. Mit einer Grenze („bis 25“) macht sie Pause, sobald genug da ist, und nimmt sich das nächste Rezept vor. Ab Stufe ${ADD_FROM} kommt ein Anbau dazu: ${Object.values(ADDONS).map(a => a.name).join(', ')}.</p>
        <p>${ic('meister')} <b>Güte:</b> Jede Ware ist einfach, gut, fein oder meisterhaft. Das hängt vom Können deiner Leute, von der Güte der Zutaten und von der Meisterstube ab. Bessere Ware bringt bis zu 50 % mehr Taler, und gutes Werkzeug hält länger.</p>
        <p>${ic('waren')} <b>Warenbuch:</b> Der Knopf „Waren“ zeigt alles, was es im Tal gibt. Oben siehst du in Graphen, wie viel jeden Tag hergestellt, verbraucht und verkauft wurde. Tippe eine Ware an, dann siehst du ihre ganze Kette und wo es gerade hakt.</p>
        <p>${ic('kutsche')} <b>Hofwaren:</b> Ab dem Rang Herzog gibt es vier Hofwerkstätten. Sie dürfen auch am Rand des Tals stehen, neben irgendetwas Gebautem. Kutschen bekommen nachts deine Träger, sie nehmen damit ${WAGEN}-mal so viel mit. Mit einer Ritterausrüstung schlägst du jemanden zum Ritter, und jeder Ritter vertreibt einen Räuber. Eine Schatztruhe bringt für immer ${SCHATZ_CAP} mehr Platz für jede Ware (bis zu ${SCHATZ_MAX} Truhen).</p>
        <p>${ic('thron')} <b>Meisterwerke:</b> Ab dem Rang Erzherzog baust du Turmuhr, Königskutsche und Thronsaal, jedes nur einmal. Du stellst sie über den Laden im Tal auf. Mit dem Thronsaal kannst du sogar König werden.</p>
        <p>${ic('milch')} <b>Zweite Ernte:</b> Jede Landschaft kann später noch etwas Zweites liefern: ${Object.entries(LAND_ALT).map(([l, a]) => `${LAND_NAME[l]} auch ${RES_NAME[a.good]} (${H.nodeName(a.need)})`).join(', ')}. In Klammern steht, was du dafür erforschen musst. Tippe das Feld an, um umzuschalten.</p>
        <p>${ic('hand')} <b>Mithelfen:</b> Du selbst kannst jeden Tag ${this.h ? H.deedsPerDay(this.h) : 3}-mal mithelfen. Dafür spielst du ein kurzes Spiel, das zur Landschaft passt. Je nach Sternen bringt die Landschaft 1, 2 oder 3 Körbe. Bei drei Sternen arbeiten dort außerdem alle bis zum Abend ${SCHWUNG} % schneller.</p>
        <p>${ic('karren')} <b>Marktkarren:</b> Lege Rohstoffe und Waren auf den Karren. Er verkauft sie über Nacht, die Taler kommen am Morgen. In jeder Jahreszeit sind andere Dinge gefragt. Verkaufst du viel vom Gleichen, fällt der Preis und erholt sich in den nächsten Tagen wieder. Abwechslung lohnt sich also.</p>
        <p>${ic('brot')} <b>Essen:</b> Was es abends gibt, bestimmt das Tempo am nächsten Tag: Getreide ${FOOD_TEMPO.getreide} %, Räucherfisch ${FOOD_TEMPO.raeucher} %, Brot ${FOOD_TEMPO.brot} %, Festessen (Brot und Bier) ${FOOD_TEMPO.fest} %, Königsmahl (dazu Käse) ${FOOD_TEMPO.mahl} %, Festbankett ${FOOD_TEMPO.bankett} %, Hunger nur ${FOOD_TEMPO.hunger} %. Unter „Leute“ stellst du ein, was zuerst gegessen wird und wer zuerst drankommt.</p>
        <p>${ic('eisenw')} <b>Werkzeug:</b> Holzwerkzeug bringt ${TOOL_TEMPO.holzw} %, Eisenwerkzeug ${TOOL_TEMPO.eisenw} % und Stahlwerkzeug ${TOOL_TEMPO.stahlw} % mehr Tempo. Es wird nachts verteilt und hält ${TOOL_DAYS} Arbeitstage.</p>
        <p>${ic('haus')} <b>Zuzug:</b> Sind alle satt und bleibt Essen übrig, ziehen neue Einwohner zu, solange Wohnplätze frei sind. Am Anfang kommt nur jede zweite Nacht jemand, mit jedem Rang und mit jeder Siedlung werden es mehr. Ein Wirtshaus mit Bier lockt noch mehr Leute an, sogar im Winter.</p>
        <p>${ic('schnee')} <b>Jahreszeiten:</b> Jede Jahreszeit hat 7 Tage. Im Winter ruhen Äcker und Weiden. Lege im Herbst Vorräte an und baue Lager!</p>
        <p>${ic('laden')} <b>Laden:</b> Kaufe Land, Straßen, Siedlungen und Gebäude. Vieles kommt erst in den Laden, wenn du es im Forschungsbaum erforscht hast.</p>
        <p>${ic('buch')} <b>Forschungsbaum:</b> Der Knopf ist im Laden, oder du tippst oben auf dein Wissen. Neue Landschaften und die meisten Werkstätten kosten dort Taler, neue Waren und Weggabelungen kosten Wissen. Bei einer <b>Weggabelung</b> bekommst du nur eins von beiden. Umentscheiden geht später, kostet aber noch einmal Wissen. Wer alles hat, schreibt an der <b>Chronik</b> weiter: Jedes Kapitel bringt für immer eine kleine Verbesserung.</p>
        <p>${ic('feder')} <b>Wissen:</b> Jedes Ziel bringt ${GOAL_WISSEN}, jeder neue Rang ${RANK_WISSEN}. Die Schreibstube schreibt jede Nacht ${WISSEN} Wissen je Stufe auf, mit Papier ${WISSEN + PAPER_WISSEN}. Brillen und Bücher bringen noch mehr. Auch gute Feste und manche Funde im Wald geben Wissen.</p>
        <p>${ic('kerzen')} <b>Abends:</b> Mit Kerzen arbeiten deine Werkstätten bis 20 Uhr, eine je Arbeiter und Abend. Ein Träger mit Laterne läuft auch so lange. Filzstiefel machen alle zu Fuß schneller, und wer sie trägt, wird nie krank.</p>
        <p>${ic('wasserrad')} <b>Wasserrad:</b> Es steht am großen Fluss und treibt Werkstätten in den acht Feldern rundherum an. Mühle, Sägewerk, Weberei, Eisengießerei, Schmiede und Papiermühle sind damit ${WHEEL} % schneller. Hammerwerk und Ölmühle laufen überhaupt nur mit einem Rad. Im Winter wird dort von Hand gedreht, das geht halb so schnell.</p>
        <p>${ic('seife')} <b>Seife:</b> Das Badhaus braucht jede Nacht 1 Stück für je ${SEIFE_FOR} Einwohner. Dann bringt jede Stufe am nächsten Tag ${SEIFE_TEMPO} % mehr Tempo.</p>
        <p>${ic('m_lehrling')} <b>Berufe:</b> Jede Arbeit gehört zu einem Beruf, zum Beispiel Bauer, Schmied oder Läufer. Wer arbeitet, lernt dazu, bis Stufe ${MASTER}. Jede Stufe macht ${LEVEL_TEMPO} % schneller und in den Werkstätten auch die Ware besser. In seinem Talent lernt jeder schneller. Mit „+“ kommt immer, wer am besten passt.</p>
        <p>${ic('fx_guete')} <b>Fähigkeiten:</b> Auf Stufe ${PICK_AT[0]} und ${PICK_AT[1]} suchst du eine von zwei Fähigkeiten aus (Knopf „Leute“, Reiter „Können“). Du kannst das auch automatisch machen lassen.</p>
        <p>${ic('m_meister')} <b>Meister:</b> Wer Stufe ${MASTER} erreicht, ist Meister und trägt im Tal eine goldene Schärpe. Wer im selben Beruf daneben arbeitet, lernt doppelt so schnell.</p>
        <p>${ic('tr_frueh')} <b>Eigenschaften:</b> Jeder ist ein bisschen anders. Ein Frühaufsteher fängt eher an, ein Vielfraß isst doppelt und arbeitet schneller, ein Schlaukopf lernt schneller. Tippe jemanden unter „Leute“ an, dann siehst du es.</p>
        <p>${ic('stufe')} <b>Ausbauen:</b> Tippe ein Gebäude an, um es zu verbessern (bis Stufe 5). Für die Stufen 4 und 5 und für Städte brauchst du Baustoffe vom Bauhof, für Stufe 5 auch Fenster aus der Glashütte. </p>
        <p>${ic('hammer')} <b>Umbauen:</b> Häuser, Felder und Siedlungen kannst du versetzen (antippen, dann „Versetzen“). Das kostet ein Viertel vom Kaufpreis, und dort wird erst am nächsten Morgen wieder gearbeitet. Beim Abreißen bekommst du die Hälfte von allem zurück. Was du heute erst gebaut hast, gibt es bis zum Abend ganz zurück.</p>
        <p>${ic('bett')} <b>Schlafen gehen:</b> Ab 18 Uhr kannst du den Abend überspringen. Dann kommt der Nacht-Bericht. Tagsüber steht dort „Schneller“, damit läuft der Tag dreimal so schnell.</p>
      </div>
      <div class="mbtns">${plankBtn('hofmenu', 72, 22, 'wood', '<span>Zurück</span>', 41)}</div>`, 'wide');
  }

  // ---------- Knöpfe ----------
  action(act, d) {
    const h = this.h, hud = this.hud, app = this.app;
    if (h && (treeAction(this, act, d) || warenAction(this, act, d) || leuteAction(this, act, d) || landAction(this, act, d) || festAction(this, act, d))) return true;
    switch (act) {
      case 'hofcloud': this.cloudModal(); break;
      case 'hofbertaset': this.bertaModal(); break;
      case 'hoflicht': h.licht = h.licht === false; app.sfx.play('click'); this.save(); if (d.w) wareModal(this); else this.peopleModal(); break;
      case 'hofbertareset': delete h.bertaRules; this.save(); this.bertaModal(); break;
      case 'hofbr': {
        const q = H.bertaRule(h, d.r);
        if (d.f === 'on') H.setBertaRule(h, d.r, { on: !q.on });
        else if (d.f === 'keep') H.setBertaRule(h, d.r, { keep: q.keep + Number(d.d) });
        else H.setBertaRule(h, d.r, { min: Number(d.m) });
        app.sfx.play('click'); this.save(); this.bertaModal(); break;
      }
      case 'hofcloudin': this.cloudLogin(false); break;
      case 'hofcloudnew': this.cloudLogin(true); break;
      case 'hofcloudout': signOut(); this.pushedT = 0; this.cloudModal(); break;
      case 'hofkeepcloud': { const c = this.cloudPick; if (c) { saveHof(c.h, c.t); this.pushedT = c.t; } this.cloudPick = null; app.sfx.play('find'); this.cloudModal(); break; }
      case 'hofkeeplocal': {
        this.cloudPick = null;
        const l = this.savedInfo();
        if (l) { const t = saveHof(l.h); push(l.h, t).then(ok => { if (ok) this.pushedT = t; }).catch(() => {}); }
        app.sfx.play('find'); this.cloudModal(); break;
      }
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
      case 'hofmarket': if (!this.placing && !this.pick && !this.dig && !this.ending) this.marketModal(); break;
      case 'hofpeople': if (!this.placing && !this.pick && !this.dig && !this.ending) { this.place = null; this.peopleModal(); } break;
      case 'hofhere': this.place = d.k || H.key(...this.sel); this.ptab = 'jobs'; this.peopleModal(); break;
      case 'hofgoto': { const k = this.place; this.open = null; hud.closeModal(); this.last = performance.now(); if (h.grid[k]) this.sel = H.unkey(k); this.refresh(); break; }
      case 'hofgwork': {
        const err = H.setWorker(h, ...H.unkey(d.k), +d.d);
        if (err) { app.sfx.play('nope'); hud.toast(err); } else app.sfx.play(+d.d > 0 ? 'build' : 'click');
        this.refresh();
        this.peopleModal();
        break;
      }
      case 'hofauto': {
        const l = H.autoAssign(h), left = H.freePeople(h), by = {};
        for (const { at } of l) { const n = placeName(h, at); by[n] = (by[n] || 0) + 1; }
        app.sfx.play(l.length ? 'build' : 'nope');
        hud.toast(l.length ? `Verteilt: ${Object.entries(by).map(([n, k]) => `${k}-mal ${n}`).join(', ')}.${left ? ` Für ${left} ist gerade nichts zu tun.` : ''}` : left ? 'Gerade gibt es nirgends etwas zu tun. Kaufe im Laden neues Land.' : 'Alle haben schon eine Arbeit.');
        this.refresh();
        this.save();
        this.peopleModal();
        break;
      }
      case 'hofkonrad': h.konrad = !h.konrad; app.sfx.play('click'); this.save(); this.peopleModal(); break;
      case 'hofberta': h.berta = !h.berta; app.sfx.play('click'); this.save(); this.marketModal(); break;
      case 'hofteam': {
        const k = H.key(...this.sel), err = H.makeTeam(h, k), learn = h.lesson === 'go';
        if (err) { app.sfx.play('nope'); hud.toast(err); break; }
        app.sfx.play('build');
        if (learn) { h.lesson = 'done'; this.sel = null; hud.herald(lessonEnd(h, k, placeName(h, k)), () => { this.last = performance.now(); this.refresh(); }); }
        else hud.toast('Einer trägt jetzt, die anderen arbeiten durch.');
        this.refresh();
        this.save();
        break;
      }
      case 'hoflesson': {
        const k = H.bestTeam(h);
        if (k) { this.startLesson(k); break; }
        h.lesson = null;
        hud.toast('Gerade lohnt sich nirgends ein weiterer Träger. Sobald es so weit ist, erkläre ich es dir.');
        break;
      }
      case 'hofking': if (!this.placing && !this.pick && !this.dig && !this.ending && !hud.heraldOpen()) this.kingModal(); break;
      case 'hofgive': {
        const r = H.deliver(h, d.id);
        if (typeof r === 'string') { app.sfx.play('nope'); hud.toast(r); break; }
        app.sfx.play(r.done ? 'medal' : 'coin');
        if (this.rankCheck()) break;
        hud.toast(r.taler ? `Der König freut sich! Du bekommst <b>${num(r.taler)} Taler</b>.` : `Geliefert: ${things(r.got)}`);
        this.updateBar();
        this.updateGoal();
        this.save();
        this.kingModal();
        break;
      }
      case 'hofevent': if (!this.ending && !hud.heraldOpen()) this.eventModal(); break;
      case 'hofanswer': {
        const err = H.answerEvent(h, +d.i || 0), ev = h.event?.type;
        if (err) { app.sfx.play('nope'); hud.toast(err); break; }
        app.sfx.play(['fest', 'streit', 'pruefer'].includes(ev) ? 'medal' : ['familie', 'gesell', 'ernte', 'krank'].includes(ev) ? 'find' : 'coin');
        this.refresh();
        this.save();
        this.eventModal();
        break;
      }
      case 'hofshopat': this.tab = d.t; this.shopModal(); break;
      case 'hofpall': this.place = null; this.peopleModal(); break;
      case 'hofpeopleback': this.peopleModal(); break;
      case 'hofptab': this.ptab = d.t; this.peopleModal(); break;
      case 'hofperson': { const f = h.folk.find(f => f.id === +d.id); if (f) this.personModal(f); break; }
      case 'hofjob': {
        const f = h.folk.find(f => f.id === +d.id);
        if (!f) break;
        if (d.j) { this.startPick(f, d.j); break; }
        H.setJob(h, f, null);
        app.sfx.play('click');
        this.refresh();
        this.peopleModal();
        break;
      }
      case 'hofcarrier': case 'hofbeer': {
        const f = H.freeFolk(h)[0], k = H.key(...this.sel);
        if (!f) break;
        if (act === 'hofcarrier') { this.startPick(f, 'carry'); this.pickPlace(k); break; }
        const err = H.setJob(h, f, 'carry', 'store', k);
        if (err) { app.sfx.play('nope'); hud.toast(err); } else { app.sfx.play('build'); hud.toast(`${H.nameOf(f)} bringt jetzt Bier ins Wirtshaus.`); }
        this.refresh();
        break;
      }
      case 'hofonlywork': {
        const k = H.key(...this.sel);
        for (const f of H.workersAt(h, k)) if (f.job === 'both') H.setJob(h, f, 'work', k, 'store');
        app.sfx.play('build');
        this.refresh();
        break;
      }
      case 'hofpickstore': this.pickPlace('store'); break;
      case 'hofmenuup': case 'hofprioup': {
        const list = act === 'hofmenuup' ? h.menu : h.prio, i = list.indexOf(d.k);
        if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; app.sfx.play('click'); }
        this.updateBar();
        this.peopleModal();
        break;
      }
      case 'hofmenuon':
        if (h.menu.includes(d.k)) h.menu = h.menu.filter(k => k !== d.k); else h.menu.unshift(d.k);
        app.sfx.play('click');
        this.updateBar();
        this.peopleModal();
        break;
      case 'hofmove': this.startMove(H.key(...this.sel)); break;
      case 'hofremove': this.confirmRemove(); break;
      case 'hofremoveok': {
        this.open = null;
        hud.closeModal();
        // Ein abgebautes Meisterwerk ist schon bekannt, der Herold ruft es nicht noch einmal aus
        const id = h.grid[H.key(...this.sel)]?.id;
        if (MEISTER.includes(id) && !h.workSeen?.includes(id)) (h.workSeen ||= []).push(id);
        const err = H.remove(h, ...this.sel);
        if (err) { app.sfx.play('nope'); hud.toast(err); } else { app.sfx.play('road'); this.sel = null; }
        this.last = performance.now();
        this.refresh();
        break;
      }
      case 'hofshop': if (this.ending) break; this.placing = null; this.pick = null; this.updatePlace(); this.updateGoal(); this.shopModal(); break;
      case 'hofmenu': this.menuModal(); break;
      case 'hofhelp': this.helpModal(); break;
      case 'hoftitle': hud.closeModal(); this.leave(); app.showTitle(); break;
      case 'hofclose': this.open = null; hud.closeModal(); this.last = performance.now(); break;
      case 'hoftab': this.tab = d.t; this.shopModal(); break;
      case 'hofshowall': h.showAll = d.v === '1'; app.sfx.play('click'); this.updateDay(); this.updateBar(); this.save(); this.menuModal(); break;
      case 'hofbund': this.bund = this.bund === d.g ? null : d.g; app.sfx.play('click'); this.peopleModal(); break;
      case 'hofpace': h.pace = d.p; this.save(); this.menuModal(); break;
      case 'hoffast':
        if (this.ending || H.canSleep(h)) break;
        this.fast = !this.fast;
        this.seenProb = new Set(H.problems(h).map(p => p.k + p.why));
        app.sfx.play('click'); this.updateDay();
        break;
      case 'hofsleep':
        if (!H.canSleep(h) || this.ending) break;
        if (H.festOpen(h)) { festModal(this); break; }
        this.sleep();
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
        const t = H.loadAll(h);
        if (t) app.sfx.play('coin');
        this.marketModal();
        this.updateBar();
        break;
      }
      case 'hofbuy': {
        const it = shopItem(d.id);
        if (['fluss', 'bach', 'rad'].includes(it.kind)) { startDig(this, it.id); break; }
        if (it.kind === 'roden') { landModal(this); break; }
        if (!H.canPay(h, H.price(h, it))) { app.sfx.play('nope'); hud.toast('Dafür reicht es noch nicht.'); break; }
        if (!H.targets(h, it).length) {
          app.sfx.play('nope');
          hud.toast(it.kind === 'settlement' ? 'Kein Platz: Eine Siedlung braucht eine Straße daneben und Abstand zu anderen Siedlungen.'
            : it.kind === 'road' ? 'Kein Platz für eine Straße.' : it.wheel ? 'Kein freier Platz neben einem Wasserrad. Baue erst eins am großen Fluss.' : H.atEdge(it) ? 'Im Tal ist kein Platz mehr frei. Reiße etwas ab, das du nicht mehr brauchst.' : 'Kein freier Platz neben einer Siedlung. Baue eine neue Siedlung!');
          break;
        }
        this.open = null;
        hud.closeModal();
        this.placing = it;
        this.sel = null;
        this.refresh();
        break;
      }
      case 'hofcancel': this.placing = null; this.pick = null; this.last = performance.now(); this.refresh(); break;
      case 'hofdig': startDig(this, 'fluss'); break;
      case 'hofdigrad': startDig(this, 'wasserrad'); break;
      case 'hofradab': wheelOff(this, H.key(...this.sel)); break;
      case 'hofdigtool': digTool(this, d.t); break;
      case 'hofdigok': digOk(this); break;
      case 'hofdigno': digNo(this); break;
      case 'hofdigend': stopDig(this); app.sfx.play('click'); this.refresh(); break;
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
        if (err) { app.sfx.play('nope'); hud.toast(err); } else {
          // Das neue Bild setzt sich mit goldenen Funken
          const k = H.key(...this.sel);
          const c = h.grid[k], learn = H.isShop(c) ? H.recipesOf(h, c.id).filter(q => q.lvl === c.lvl && h.rank >= (q.rank || 0) && (!q.tech || H.known(h, q.out))).map(q => RES_NAME[q.out]) : [];
          this.app.placeFx(k, this.cellArt(c), { sound: 'city', cheer: true });
          if (learn.length) hud.toast(`${placeName(h, k)} kann jetzt auch <b>${learn.join(' und ')}</b> machen. Schalte es unter „Einstellen“ an.`);
          else if (H.isShop(c) && c.lvl === ADD_FROM) hud.toast('Hier passt jetzt ein <b>Anbau</b> hin. Du findest ihn unter „Einstellen“.');
        }
        this.refresh();
        break;
      }
      default: return false;
    }
    return true;
  }
}
