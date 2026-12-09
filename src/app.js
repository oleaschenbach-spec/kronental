// Steuerung: verbindet Spiellogik, Welt und Oberfläche (Zugablauf, Bauen, Eingabe).
import * as G from './logic/game.js';
import { randomScenario } from './logic/bot.js';
import { CARDS } from './data/cards.js';
import { World, MAP_W, MAP_H, C, OX, OY } from './render/world.js';
import { Hud, slot, TITLE_MENU_X, TITLE_MENU_W, TITLE_LOGO_B } from './ui/hud.js';
import { cloudWall, iconUrl } from './ui/uiart.js';
import { setArtVersions } from './pixel/sprites.js';
import { loadSettings, saveSettings, loadGame, saveGame, clearGame, DEFAULT_NAMES } from './settings.js';

const ic = n => `<img src="${iconUrl(n)}" alt="">`;
const BUILD_NAME = { road: 'Straße', settlement: 'Siedlung', city: 'Stadt' };
const ZOOM_MAX = 3; // stärkste Vergrößerung des Spielfelds

export class App {
  constructor() {
    this.canvas = document.getElementById('world');
    this.world = new World(this.canvas);
    this.settings = loadSettings();
    setArtVersions(this.settings.art);
    this.screen = 'title';  // 'title' = Startbild, 'game' = laufendes Spiel
    this.g = randomScenario();
    this.viewIdx = 0;
    this.mode = null;
    this.targets = [];
    this.busy = true;      // während Animationen (und im Startbild) keine Eingabe auf der Karte
    this.lastHerald = null;
    this.zoom = { z: 1, x: 0, y: 0 }; // Vergrößerung und Verschiebung des Spielfelds (in Bildschirm-Pixeln)
    this.hud = new Hud(this);

    this.fit();
    addEventListener('resize', () => this.fit());
    this.setupInput();
    const loop = t => { this.world.frame(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    // Wird die App auf dem iPad weggewischt, sofort speichern
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); });
    addEventListener('pagehide', () => this.saveNow());

    this.showTitle(false);
  }

  // ---------- Startbild und Menüs ----------
  // Im Hintergrund eine zufällige Spielszene: zwei Computer-Spieler haben ein paar Tage gespielt.
  showTitle(newScene = true) {
    this.saveNow();
    this.screen = 'title';
    if (newScene) this.g = randomScenario();
    const g = this.g;
    const size = i => Object.keys(g.players[i].grid).length;
    this.viewIdx = size(1) > size(0) ? 1 : 0;
    this.mode = null; this.targets = []; this.lastHerald = null;
    this.busy = true;
    this.setZoom(1, 0, 0);
    this.hud.hideTileInfo();
    this.hud.closeModal();
    this.hud.hideOverlay();
    this.world.ambient = true;
    const info = this.savedInfo();
    this.titleLayout = this.layoutTitle(!!info);
    this.placeWorld(g, this.titleLayout.moved);
    this.refresh();
    this.hud.showTitle(info, this.titleLayout);
  }

  // Startbild anordnen: im Querformat stehen die Knöpfe links und das Fürstentum rückt nach rechts,
  // im Hochformat steht der Schriftzug oben und die Knöpfe unten. Die Landschaft wird so verschoben,
  // dass das Fürstentum frei in der Mitte des übrigen Platzes liegt.
  layoutTitle(hasSave) {
    const { w, h } = this, side = w / h > 1.15;
    const cells = Object.keys(this.g.players[this.viewIdx].grid).map(k => k.split(',').map(Number));
    const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
    const x0 = Math.min(...xs, 5), x1 = Math.max(...xs, 6), y0 = Math.min(...ys, 5), y1 = Math.max(...ys, 6);
    const bx = Math.floor((w - MAP_W) / 2) + OX, by = Math.floor((h - MAP_H) / 2) + OY;
    const L = bx + x0 * C, R = bx + (x1 + 1) * C, T = by + y0 * C - 20, B = by + (y1 + 1) * C;
    const menuH = hasSave ? 86 : 60;
    const area = side
      ? { l: TITLE_MENU_X + TITLE_MENU_W + 6, r: w, t: TITLE_LOGO_B, b: h - 4 }
      : { l: 0, r: w, t: TITLE_LOGO_B + 30, b: h - 14 - menuH };
    const clamp = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
    // Waagrecht: möglichst mittig, aber das Meer rechts soll sichtbar bleiben (Ufer bei OX + 12 Felder + 18)
    // und die Knöpfe dürfen das Fürstentum nie verdecken.
    const seaMax = w - 34 - (bx + G.GRID * C + 18);
    let dx = Math.min((area.l + area.r) / 2 - (L + R) / 2, seaMax);
    dx = clamp(Math.max(dx, area.l - L), -60, 110);
    const dy = clamp((area.t + area.b) / 2 - (T + B) / 2, -50, 60);
    // Der Schriftzug steht mittig über dem Fürstentum
    const cx = clamp((L + R) / 2 + dx, 124, w - 124);
    return { side, cx, moved: this.world.setShift(dx, dy) };
  }

  // Hintergrund: Klassisch der gewählte (Einstellungen), Experimentell die freie Fläche
  themeFor(g) { return g.mode === 'exp' ? 'free' : this.settings.cmap; }
  // Klassisch liegt das Dorf eine Reihe höher, damit unter ihm Fluss, Strand oder See zu sehen sind
  shiftFor(g) { return g.mode === 'exp' ? 0 : -C; }
  // Hintergrund und Verschiebung zusammen setzen, damit nur einmal neu gezeichnet wird
  placeWorld(g, moved) {
    const th = this.themeFor(g), changed = this.world.theme !== th;
    this.world.theme = th;
    if (this.world.W && (moved || changed)) this.world.resize(this.w, this.h);
  }

  // Kurzinfo zum gespeicherten Spiel für das Startbild
  // mode: eine Spielart, sonst das zuletzt gespielte Spiel
  savedInfo(mode) {
    const s = loadGame(mode);
    if (!s) return null;
    const [a, b] = s.players.map(p => p.name);
    return { mode: s.mode, modeName: G.MODE_NAME[s.mode], day: Math.max(1, s.day), names: `${a} gegen ${b}`, pair: `${a} & ${b}` };
  }

  startGame(g, resume) {
    this.hud.closeModal();
    this.hud.clouds(() => {
      this.screen = 'game';
      this.g = g;
      this.world.ambient = false;
      this.placeWorld(g, this.world.setShift(0, this.shiftFor(g)));
      this.setZoom(1, 0, 0);
      this.hud.hideTitle();
      this.viewIdx = g.current;
      this.mode = null; this.targets = []; this.lastHerald = null;
      this.refresh();
    }, () => (resume ? this.resume() : this.beginTurn()));
  }

  // Gespeichertes Spiel dort fortsetzen, wo es aufgehört hat
  resume() {
    const g = this.g, hud = this.hud;
    if (g.phase === 'start') { this.beginTurn(); return; }
    this.viewIdx = g.current;
    this.busy = true;
    this.refresh();
    hud.handoff(g.current, g.players[g.current].name, () => {
      hud.hideOverlay();
      this.busy = false;
      this.refresh();
      if (g.scoutPick) hud.scoutModal();
      else if (g.pendingLand.length) this.placePendingLands();
      else if (g.phase === 'action') this.runPicks();
    });
  }

  // Speichern: kurz nach jeder Änderung, sofort beim Schließen der App
  queueSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), 300);
  }
  saveNow() {
    clearTimeout(this.saveTimer);
    if (this.screen === 'game' && this.g) saveGame(this.g);
  }

  setName(i, value) {
    const name = value.replace(/[<>&"]/g, '').trim().slice(0, 12);
    this.settings.names[i] = name || DEFAULT_NAMES[i];
    saveSettings(this.settings);
    if (this.screen === 'game') { this.g.players[i].name = this.settings.names[i]; this.refresh(); }
  }

  setOption(k, v) {
    this.settings[k] = JSON.parse(v);
    saveSettings(this.settings);
    this.hud.settingsModal();
    if (this.screen === 'game') this.refresh();
  }

  // ---------- Bildschirmgröße ----------
  fit() {
    const dpr = window.devicePixelRatio || 1;
    const s0 = Math.min(innerWidth / MAP_W, innerHeight / MAP_H);
    // Möglichst ganze Geräte-Pixel pro Pixel, damit die Pixel-Art scharf bleibt;
    // würde das zu viel Platz verschenken, nehmen wir Viertel-Schritte.
    let s = Math.floor(s0 * dpr) / dpr;
    if (s < s0 * 0.8) s = Math.floor(s0 * 4) / 4;
    if (s0 < 1) s = s0;
    const w = Math.ceil(innerWidth / s), h = Math.ceil(innerHeight / s);
    if (this.s === s && this.w === w && this.h === h) return;
    this.s = s; this.w = w; this.h = h;
    this.setZoom(1, 0, 0);
    this.canvas.style.width = `${w * s}px`;
    this.canvas.style.height = `${h * s}px`;
    const ui = document.getElementById('ui');
    ui.style.width = `${w}px`;
    ui.style.height = `${h}px`;
    ui.style.transform = `scale(${s})`;
    if (this.screen === 'title' && this.hud.titleShown) this.titleLayout = this.layoutTitle(!!this.savedInfo());
    this.world.resize(w, h);
    if (this.screen === 'title' && this.hud.titleShown) this.hud.placeTitle(this.titleLayout);
    this.hud.setCloudImages(cloudWall(Math.ceil(w / 2) + 30, h, 1), cloudWall(Math.ceil(w / 2) + 30, h, -1));
    this.refresh();
  }

  // ---------- Zoomen ----------
  // Das Spielfeld wird als Ganzes vergrößert und verschoben (scharf, weil die Pixel nur größer werden).
  canZoom() { return this.screen === 'game'; }
  setZoom(z, x, y) {
    const W = this.w * this.s, H = this.h * this.s;
    z = Math.max(1, Math.min(ZOOM_MAX, z));
    if (z < 1.02) { z = 1; x = 0; y = 0; }
    x = Math.round(Math.max(W - W * z, Math.min(0, x)));
    y = Math.round(Math.max(H - H * z, Math.min(0, y)));
    const was = this.zoom || {};
    this.zoom = { z, x, y };
    this.canvas.style.transform = z === 1 ? '' : `translate(${x}px, ${y}px) scale(${z})`;
    if (this.hud) {
      this.hud.zoomed(z > 1);
      if (this.hud.tileAt && (was.z !== z || was.x !== x || was.y !== y)) this.hud.hideTileInfo();
    }
  }
  // Um einen Punkt auf dem Bildschirm herum vergrößern (der Punkt bleibt, wo er ist)
  zoomAt(cx, cy, nz, from = this.zoom) {
    const wx = (cx - from.x) / from.z, wy = (cy - from.y) / from.z;
    nz = Math.max(1, Math.min(ZOOM_MAX, nz));
    this.setZoom(nz, cx - wx * nz, cy - wy * nz);
  }
  // Bildschirm-Punkt (Browser-Pixel) -> Punkt in der Welt (logische Pixel) und zurück (logische Pixel der Oberfläche)
  toWorld(cx, cy) { const { z, x, y } = this.zoom; return [(cx - x) / (this.s * z), (cy - y) / (this.s * z)]; }
  toScreen(p) { const { z, x, y } = this.zoom; return { x: p.x * z + x / this.s, y: p.y * z + y / this.s, z }; }

  // ---------- Eingabe auf der Karte ----------
  // Antippen wählt ein Feld. Zwei Finger: zoomen. Ein Finger (oder Maus) ziehen: verschieben,
  // wenn vergrößert. Mausrad: zoomen.
  setupInput() {
    const cv = this.canvas, pts = new Map();
    let down = null, pan = null, pinch = null;
    const pinchState = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, from: { ...this.zoom } };
    };
    const startPan = p => ({ x: p.x, y: p.y, zx: this.zoom.x, zy: this.zoom.y, on: false });
    // iPad: das eigene Zoomen von Safari abschalten, wir zoomen selbst
    document.addEventListener('gesturestart', e => e.preventDefault());

    cv.addEventListener('pointerdown', e => {
      const p = { x: e.clientX, y: e.clientY };
      pts.set(e.pointerId, p);
      try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
      if (pts.size === 1) { down = p; pan = startPan(p); pinch = null; }
      else if (pts.size === 2 && this.canZoom()) { down = null; pan = null; pinch = pinchState(); }
    });
    cv.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pts.size >= 2) {
          const now = pinchState(), f = pinch.from;
          const nz = f.z * now.d / pinch.d;
          const wx = (pinch.mx - f.x) / f.z, wy = (pinch.my - f.y) / f.z;
          this.setZoom(nz, now.mx - wx * Math.max(1, Math.min(ZOOM_MAX, nz)), now.my - wy * Math.max(1, Math.min(ZOOM_MAX, nz)));
          return;
        }
        if (pan && this.zoom.z > 1 && this.canZoom()) {
          if (!pan.on && Math.hypot(e.clientX - pan.x, e.clientY - pan.y) > 8) pan.on = true;
          if (pan.on) { this.setZoom(this.zoom.z, pan.zx + e.clientX - pan.x, pan.zy + e.clientY - pan.y); return; }
        }
        if (e.pointerType !== 'mouse') return;
      }
      // Mit der Maus: Info-Fenster erscheint beim Darüberfahren (auf dem iPad durch Antippen)
      if (e.pointerType !== 'mouse' || e.buttons || !this.canInspect()) return;
      const cell = this.world.cellAt(...this.toWorld(e.clientX, e.clientY));
      const k = cell && G.key(...cell);
      if (k === this.hud.tileAt) return;
      if (cell && this.g.players[this.viewIdx].grid[k]) this.hud.tileInfo(...cell);
      else if (this.hud.tileAt) this.hud.hideTileInfo();
    });
    const lift = e => {
      if (!pts.has(e.pointerId)) return false;
      pts.delete(e.pointerId);
      if (pinch) {
        // Nach dem Zoomen mit zwei Fingern: der übrige Finger verschiebt, tippt aber nicht
        if (pts.size < 2) pinch = null;
        pan = pts.size === 1 ? startPan([...pts.values()][0]) : null;
        if (pan) pan.on = true;
        down = null;
        return false;
      }
      return pts.size === 0;
    };
    cv.addEventListener('pointerup', e => {
      if (!lift(e)) return;
      const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 12 && !(pan && pan.on);
      down = null; pan = null;
      if (!tap) return;
      const cell = this.world.cellAt(...this.toWorld(e.clientX, e.clientY));
      if (cell) this.onTile(...cell, e.pointerType === 'mouse');
      else { this.hud.hideTileInfo(); if (this.mode) this.hud.toast('Tippe auf ein leuchtendes Feld.'); }
    });
    cv.addEventListener('pointercancel', e => { lift(e); if (!pts.size) { down = null; pan = null; pinch = null; } });
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.hud.hideTileInfo(); });
    cv.addEventListener('wheel', e => {
      if (!this.canZoom()) return;
      e.preventDefault();
      this.zoomAt(e.clientX, e.clientY, this.zoom.z * Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
  }

  // Info-Fenster nur im laufenden Spiel und wenn gerade nichts gebaut wird
  canInspect() {
    return this.screen === 'game' && !this.mode && !this.busy && !this.hud.heraldOpen();
  }

  canAct() {
    const g = this.g;
    return g.phase === 'action' && this.viewIdx === g.current && !g.pendingLand.length && !g.scoutPick
      && !g.players[g.current].picks.length && g.winner === null && !this.busy;
  }

  canDraw() {
    const g = this.g;
    return g.phase === 'draw' && this.viewIdx === g.current && !this.busy && G.needsDraw(g);
  }

  refresh(opts = {}) {
    if (this.screen === 'game' && this.settings.test) G.fillAll(this.g);
    this.world.setTheme(this.themeFor(this.g));
    this.world.setGrid(this.g.players[this.viewIdx].grid, { targets: this.targets, ...opts });
    this.hud.update();
    if (this.screen === 'game') this.queueSave();
  }

  // ---------- Knöpfe der Oberfläche ----------
  action(act, d) {
    const g = this.g, hud = this.hud;
    switch (act) {
      case 'build': this.chooseBuild({ kind: d.kind }); break;
      case 'card': this.chooseBuild({ kind: 'card', idx: +d.idx }); break;
      case 'zoomreset': this.setZoom(1, 0, 0); break;
      case 'cancel': this.hud.tip = null; this.setMode(null); break;
      case 'view': this.switchView(this.viewIdx === g.current ? 1 - g.current : g.current); break;
      case 'end': this.requestEnd(); break;
      // Nachziehen aus der offenen Auslage
      case 'mpick': {
        if (!this.canDraw()) break;
        const id = G.drawFrom(g, +d.mi);
        if (id) { hud.toast(`Neue Handkarte: <b>${CARDS[id].name}</b>`); this.afterDraw(); }
        break;
      }
      case 'mrefresh':
        if (this.canDraw() && G.refreshMarket(g)) { hud.toast(`Für 1 ${ic('gold')} liegen 5 neue Karten aus.`); this.refresh(); }
        break;
      case 'trade':
        if (!this.canAct()) return;
        this.setMode(null);
        hud.trade = { give: null, get: null };
        hud.tradeModal();
        break;
      case 'tgive': hud.trade.give = d.r; if (hud.trade.get === d.r) hud.trade.get = null; hud.tradeModal(); break;
      case 'tget': hud.trade.get = d.r; hud.tradeModal(); break;
      case 'tradeDo': {
        const { give, get } = hud.trade;
        const rate = G.tradeRate(g, g.current, give);
        if (G.bankTrade(g, give, get)) {
          hud.toast(`Getauscht: ${rate} ${ic(give)} gegen 1 ${ic(get)}`);
          hud.trade = { give: null, get: null };
          this.refresh();
          hud.tradeModal();
        } else hud.toast('Tausch nicht möglich.');
        break;
      }
      // Aktionskarte ausspielen (nach dem Bestätigen im Fenster)
      case 'aplay': hud.closeModal(); this.playAction(+d.idx); break;
      // Eigene Auswahl: Rohstoff aussuchen / wegnehmen, Wanderhändler, Spion
      case 'pres': if (G.resolvePick(g, g.current, d.r)) { this.refresh(); this.runPicks(); } break;
      case 'pskip': G.skipPick(g, g.current); this.runPicks(); break;
      case 'sgive': hud.swapSel.give = d.r; if (hud.swapSel.get === d.r) hud.swapSel.get = null; this.runPicks(); break;
      case 'sget': hud.swapSel.get = d.r; this.runPicks(); break;
      case 'sdo': {
        const { give, get } = hud.swapSel;
        if (G.resolvePick(g, g.current, { give, get })) { hud.toast(`Getauscht: 1 ${ic(give)} gegen 1 ${ic(get)}`); hud.swapSel = { give: null, get: null }; this.refresh(); }
        this.runPicks();
        break;
      }
      case 'pspy': {
        const id = g.players[1 - g.current].hand[+d.idx];
        if (G.resolvePick(g, g.current, +d.idx)) { hud.toast(`Der Spion bringt dir <b>${CARDS[id].name}</b>.`); this.refresh(); }
        this.runPicks();
        break;
      }
      // Kundschafter: Landschaft für die neue Siedlung aussuchen
      case 'scout':
        if (G.scoutTake(g, d.r)) {
          if (g.scoutPick) hud.scoutModal();
          else { hud.closeModal(); this.placePendingLands(); }
        }
        break;
      // Auslage ansehen, Karte tauschen: erst die Karte der Auslage, dann die Handkarte
      case 'market': if (this.canAct()) { this.setMode(null); hud.marketModal(); } break;
      case 'mswap': if (this.canAct() && G.canSwap(g, g.current)) hud.marketModal(+d.mi); break;
      case 'mswapdo': {
        const got = G.swapCard(g, +d.idx, +d.mi);
        hud.closeModal();
        if (got) { hud.toast(`Getauscht: <b>${CARDS[got].name}</b> ist jetzt auf deiner Hand.`); this.refresh(); }
        break;
      }
      // Startbild und Menüs
      // Startbild: „Fortsetzen“ setzt das zuletzt gespielte Spiel fort, „Spielen“ wählt die Spielart.
      // Im Fenster der Spielart (this.pmode): eigenes „Fortsetzen“ und „Neues Spiel“.
      case 'tcont': { const s = loadGame(); if (s) this.startGame(s, true); else this.showTitle(false); break; }
      case 'pcont': { const s = loadGame(this.pmode); if (s) this.startGame(s, true); else this.showTitle(false); break; }
      case 'tnew': { const info = this.savedInfo(this.pmode); if (info) hud.confirmNewModal(info); else this.newGame(this.pmode); break; }
      case 'tnewok': this.newGame(this.pmode); break;
      case 'tplay': hud.playModal(); break;
      case 'pclassic': case 'pexp': this.pmode = act === 'pexp' ? 'exp' : 'classic'; hud.modeModal(this.pmode, this.savedInfo(this.pmode)); break;
      case 'pmode': hud.modeModal(this.pmode, this.savedInfo(this.pmode)); break;
      case 'tomenu': this.saveNow(); hud.closeModal(); hud.clouds(() => this.showTitle(true)); break;
      case 'menu': if (!this.busy || this.canDraw()) { this.setMode(null); hud.hideTileInfo(); hud.menuModal(); } break;
      case 'rules': hud.helpModal(); break;
      case 'settings': hud.settingsModal(); break;
      case 'gallery': hud.galleryModal(d.mode); break;
      case 'gart': case 'gartall': {
        // Bildversion wählen: für eine Karte, für alle, oder (v = 0) zurück zur Standard-Auswahl
        const v = +d.v;
        if (![0, 1, 2, 3].includes(v) || (act === 'gart' && !v)) break;
        let art = { ...this.settings.art };
        if (act === 'gart') art[d.id] = v; else if (!v) art = {}; else for (const id of Object.keys(CARDS)) art[id] = v;
        this.settings.art = art; saveSettings(this.settings); setArtVersions(art);
        hud.gscroll = document.querySelector('#modal .gallery')?.scrollTop || 0;
        if (this.screen === 'game') this.refresh();
        hud.galleryModal(); break;
      }
      case 'set': this.setOption(d.k, d.v); break;
      // Zurück aus Regeln/Einstellungen: im Spiel zum Menü, im Startbild zum Startbild
      case 'back': if (this.screen === 'game') hud.menuModal(); else hud.closeModal(); break;
      case 'close': hud.closeModal(); break;
      case 'newgame': this.newGame(g.mode); break;
      case 'herald':
        if (this.lastHerald && !hud.heraldOpen() && !this.busy) hud.herald(this.lastHerald);
        break;
      case 'dnext': hud.dnext?.(); break;
    }
  }

  // ---------- Bauen ----------
  chooseBuild(mode) {
    const g = this.g, hud = this.hud;
    if (this.viewIdx !== g.current || this.busy) return;
    if (g.pendingLand.length) { hud.toast('Lege zuerst die neue Landschaft.'); return; }
    if (g.phase === 'draw') { hud.toast('Ziehe zuerst deine Karten nach.'); return; }
    if (g.phase !== 'action') return;
    if (!this.canAct()) return;
    const me = g.players[g.current];
    // Gelbe Aktionskarte: erst zeigen, was sie macht, dann ausspielen
    if (mode.kind === 'card' && CARDS[me.hand[mode.idx]].color === 'yellow') {
      hud.tip = null; this.setMode(null);
      hud.actionModal(mode.idx);
      return;
    }
    const same = this.mode && this.mode.kind === mode.kind && this.mode.idx === mode.idx;
    if (same || (!this.mode && mode.kind !== 'card' && hud.tip === mode.kind)) { hud.tip = null; this.setMode(null); return; }
    if (mode.kind !== 'card' && !me.stacks[mode.kind]) {
      hud.tip = mode.kind; this.setMode(null);
      hud.toast(`Du hast keine ${BUILD_NAME[mode.kind]} mehr im Vorrat.`);
      return;
    }
    if (!G.canAfford(me, G.costOf(g, g.current, mode))) {
      if (mode.kind === 'card') { hud.tip = null; this.setMode(null); }
      else { hud.tip = mode.kind; this.setMode(null); }
      hud.toast('Dir fehlen Rohstoffe dafür.');
      return;
    }
    hud.tip = null;
    this.setMode(mode);
  }

  setMode(mode) {
    const g = this.g, hud = this.hud;
    if (mode) hud.hideTileInfo();
    this.mode = mode;
    this.targets = [];
    if (mode) {
      this.targets = mode.kind === 'stars' ? G.actionTargets(g, g.current) : G.validTargets(g, g.current, mode);
      if (!this.targets.length && mode.kind === 'land' && !mode.anywhere) {
        return this.setMode({ kind: 'land', anywhere: 1 });
      }
      if (!this.targets.length) {
        const keepRoad = G.reserveBlocks(g, g.current, mode);
        if (mode.kind === 'land') {
          G.discardPendingLand(g);
          hud.toast(keepRoad ? 'Kein Platz für diese Landschaft: Das letzte freie Feld bleibt für deine nächste Straße.' : 'Kein Platz mehr für diese Landschaft.');
          return this.setMode(g.pendingLand.length ? { kind: 'land' } : null);
        }
        const red = mode.kind === 'card' && G.cardOf(g, g.current, mode.idx).color === 'red';
        hud.toast(keepRoad ? 'Das letzte freie Feld bleibt für deine nächste <b>Straße</b>. Baue zuerst eine Straße.'
          : mode.kind === 'card'
          ? (red ? 'Rote Karten kommen nur an eine <b>Stadt</b>. Baue zuerst eine Stadt.' : 'Kein freier Platz. Eine Siedlung hat 2 Plätze, eine Stadt 4.')
          : mode.kind === 'city' ? 'Du hast keine Siedlung, die du ausbauen kannst.'
          : mode.kind === 'settlement' ? 'Kein Bauplatz. Eine Siedlung braucht eine Straße und Abstand zu anderen Orten.'
          : 'Hier ist kein Platz für eine Straße.');
        this.mode = null;
      }
    }
    this.refresh();
  }

  onTile(x, y, mouse = false) {
    const g = this.g, hud = this.hud;
    if (this.busy) return;
    if (!this.mode) {
      // Antippen zeigt das Info-Fenster, nochmal Antippen schließt es (mit der Maus bleibt es offen)
      if (hud.tileAt === G.key(x, y) && !mouse) hud.hideTileInfo();
      else if (this.canInspect()) hud.tileInfo(x, y);
      return;
    }
    if (!this.targets.some(([a, b]) => a === x && b === y)) { hud.toast('Tippe auf ein leuchtendes Feld.'); return; }
    if (this.mode.kind === 'stars') {
      const r = G.playAction(g, g.current, this.mode.idx, [x, y]);
      this.mode = null; this.targets = [];
      if (!r.ok) { hud.toast(r.msg); this.refresh(); return; }
      this.refresh();
      this.world.sparkle(x, y);
      hud.toast(r.msg);
      return;
    }
    const kind = this.mode.kind;
    const cardName = kind === 'card' ? G.cardOf(g, g.current, this.mode.idx).name : null;
    const r = G.build(g, g.current, this.mode, x, y);
    if (!r.ok) { hud.toast(r.msg); return; }
    const k = G.key(x, y);
    const cell = g.players[g.current].grid[k];
    this.mode = null;
    this.targets = [];
    if (!g.scoutPick) this.placePendingLands(false);
    if (cell.type === 'road') {
      this.refresh();
      const p = this.world.cellPos(x, y);
      this.world.dust(p.x + 12, p.y + 14, '#f4e0b0', 10);
    } else {
      this.refresh({ hide: k });
      this.world.popCell(k, cell);
    }
    if (kind === 'settlement' && g.scoutPick) {
      hud.toast('Neue Siedlung! Dein Kundschafter zeigt dir die Landschaften.');
      setTimeout(() => hud.scoutModal(), 450);
    } else if (kind === 'settlement') hud.toast(g.pendingLand.length ? 'Neue Siedlung! Lege jetzt die neuen Landschaften daneben.' : 'Neue Siedlung! (Es gibt keine neuen Landschaften mehr.)');
    if (kind === 'city') hud.toast('Aus der Siedlung wird eine Stadt!');
    if (kind === 'card') hud.toast(`${cardName} ist gebaut.`);
    this.checkWinner();
  }

  // Neue Landschaften der Reihe nach legen lassen (ohne Platz gehen sie zurück in den Stapel)
  placePendingLands(refresh = true) {
    const g = this.g;
    while (g.pendingLand.length && !this.landMode()) {
      G.discardPendingLand(g);
      this.hud.toast('Kein Platz mehr für diese Landschaft.');
    }
    if (refresh) this.refresh();
  }

  // Aktionskarte ausspielen: Der Alchimist braucht noch ein Feld, die anderen wirken sofort
  playAction(idx) {
    const g = this.g, hud = this.hud, me = g.players[g.current];
    const c = CARDS[me.hand[idx]];
    if (!this.canAct() || !c) return;
    if (!G.canPlayAction(g, g.current, idx)) { hud.toast(G.actionBlocker(g, g.current, idx)); return; }
    if (c.action === 'stars') { this.setMode({ kind: 'stars', idx }); return; }
    const r = G.playAction(g, g.current, idx);
    if (!r.ok) { hud.toast(r.msg); return; }
    if (r.msg) hud.toast(r.msg);
    hud.flash(c.action === 'fire' ? 'rgba(240,110,40,0.4)' : c.action === 'raid' || c.action === 'duel' ? 'rgba(200,40,30,0.3)' : 'rgba(255,226,122,0.35)');
    if (c.action === 'raid' || c.action === 'duel') hud.shake(false);
    this.refresh();
    this.runPicks();
  }

  // Offene Auswahlen des Spielers am Zug nacheinander abfragen
  runPicks() {
    const g = this.g, hud = this.hud;
    const o = G.pickOptions(g, g.current);
    if (!o) { hud.closeModal(); this.refresh(); return; }
    if (!o.options.length) {
      hud.toast(o.kind === 'spy' ? 'Der Spion findet keine Karte.' : o.kind === 'steal' ? `${o.why}: Es gibt nichts zu holen.` : `${o.why}: Deine Landschaften sind schon voll.`);
      G.skipPick(g, g.current);
      return this.runPicks();
    }
    this.refresh();
    hud.pickModal(o);
  }

  // Bauplätze für die nächste neue Landschaft (erst schräg an der neuen Siedlung, sonst schräg an einem anderen Ort)
  landMode() {
    const g = this.g;
    for (let a = 0; a <= 1; a++) {
      const m = a ? { kind: 'land', anywhere: a } : { kind: 'land' };
      const t = G.validTargets(g, g.current, m);
      if (t.length) { this.mode = m; this.targets = t; return true; }
    }
    return false;
  }

  checkWinner() {
    const g = this.g;
    if (g.winner !== null) {
      this.mode = null; this.targets = [];
      this.refresh();
      setTimeout(() => this.hud.winner(g.winner, g.players[g.winner].name), 700);
    }
  }

  // ---------- Ablauf eines Zuges ----------
  beginTurn() {
    const g = this.g, hud = this.hud;
    this.viewIdx = g.current;
    this.mode = null; this.targets = []; hud.tip = null;
    this.busy = true;
    this.refresh();
    hud.handoff(g.current, g.players[g.current].name, () => {
      hud.dayAnim(g.day + 1, () => {
        const r = G.startTurn(g);
        this.refresh();
        this.eventFx(r.ev.type);
        this.showDay(r);
      });
    });
  }

  eventFx(type) {
    const hud = this.hud;
    if (type === 'raeuber') { hud.shake(true); hud.flash('rgba(200,40,30,0.45)'); }
    else if (type === 'sonne') hud.flash('rgba(255,236,160,0.55)');
    else if (type === 'handel') hud.flash('rgba(240,200,110,0.45)');
    else if (type === 'turnier') hud.shake(false);
    else hud.flash('rgba(200,224,255,0.45)');
  }

  // Herold: erst das Ereignis, dann die Ernte
  showDay(r) {
    const g = this.g, hud = this.hud;
    const me = g.current;
    const ernte = i => {
      const got = r.produced.filter(o => o.p === i);
      if (!got.length) return '<span class="none">heute keine Ernte</span>';
      return got.map(o => (o.gained > 0 ? slot(o.res, `+${o.gained}`) : slot(o.res, 'voll', 'full'))).join('');
    };
    const pages = [
      { kind: r.ev.type, icon: r.ev.icon, title: r.ev.title, text: r.ev.text, lines: r.ev.lines },
      {
        kind: 'ernte', icon: 'getreide', title: 'Die Ernte des Tages',
        text: r.fixed ? `Der Alchimist von ${r.fixed.by === me ? 'dir' : g.players[r.fixed.by].name} hat diese Ernte bestimmt.` : '',
        html: `<div class="harvest"><div><span class="who">Du</span>${ernte(me)}</div><div><span class="who">${g.players[1 - me].name}</span>${ernte(1 - me)}</div></div>`,
        onShow: () => this.showProduction(r),
      },
    ];
    this.lastHerald = pages.map(p => ({ ...p, onShow: null }));
    hud.herald(pages, () => {
      this.busy = false;
      this.refresh();
      this.checkWinner();
      if (g.winner === null) this.runPicks();
    });
  }

  showProduction(r) {
    const mine = r.produced.filter(o => o.p === this.viewIdx && o.gained > 0);
    mine.forEach((o, k) => {
      const p = this.toScreen(this.world.cellPos(o.x, o.y));
      this.hud.float(p.x + C * p.z / 2, p.y - 6, `+${o.gained} ${ic(o.res)}`, k * 180);
      setTimeout(() => this.world.sparkle(o.x, o.y), k * 180);
    });
    this.refresh();
  }

  requestEnd() {
    const g = this.g;
    if (!this.canAct()) return;
    this.mode = null; this.targets = []; this.hud.tip = null;
    if (G.needsDraw(g)) {
      g.phase = 'draw';
      this.refresh();
      this.hud.toast('Such dir Karten aus der Auslage aus.');
    } else this.finishTurn();
  }

  afterDraw() {
    if (G.needsDraw(this.g)) this.refresh();
    else this.finishTurn();
  }

  // Wolken ziehen zu, der nächste Spieler ist dran (seine Karten erst nach dem Weitergeben sichtbar)
  finishTurn() {
    this.mode = null; this.targets = []; this.hud.tip = null;
    this.hud.hideTileInfo();
    this.busy = true;
    this.hud.update();
    this.hud.clouds(() => {
      G.endTurn(this.g);
      this.beginTurn();
    });
  }

  switchView(idx) {
    const g = this.g;
    if (g.pendingLand.length || this.busy) return;
    this.mode = null; this.targets = []; this.hud.tip = null;
    this.hud.hideTileInfo();
    this.busy = true;
    this.hud.update();
    this.hud.clouds(() => {
      this.viewIdx = idx;
      this.busy = false;
      this.refresh();
    });
  }

  // Tipp unten links: was man als Nächstes tun könnte
  hint() {
    const g = this.g;
    const me = g.players[g.current];
    if (g.winner !== null) return `${g.players[g.winner].name} hat gewonnen`;
    if (this.viewIdx !== g.current) return 'Nur ansehen – tippe auf „Zurück“';
    if (g.scoutPick) return 'Wähle deine neuen Landschaften';
    if (g.pendingLand.length) return 'Lege die neue Landschaft';
    if (me.picks.length && g.phase === 'action') return 'Triff deine Auswahl';
    if (this.mode) return 'Tippe ein leuchtendes Feld';
    if (g.phase === 'draw') return 'Wähle neue Karten';
    if (g.phase !== 'action') return 'Ein neuer Tag beginnt';
    const can = k => me.stacks[k] > 0 && G.canAfford(me, G.COST[k]) && G.validTargets(g, g.current, { kind: k }).length > 0;
    if (can('city')) return 'Baue eine Stadt (+1 Punkt)';
    if (can('settlement')) return me.scout ? 'Baue eine Siedlung (Kundschafter wartet)' : 'Baue eine Siedlung (+1 Punkt)';
    if (me.hand.some((id, i) => CARDS[id].color !== 'yellow' && G.canAfford(me, G.cardCost(me, id)) && G.validTargets(g, g.current, { kind: 'card', idx: i }).length)) return 'Lege eine Handkarte aus';
    if (me.hand.some((id, i) => CARDS[id].color === 'yellow' && G.canPlayAction(g, g.current, i))) return 'Spiele eine Aktionskarte';
    if (can('road')) return 'Baue eine Straße';
    if (G.RES.some(r => G.totals(me)[r] >= G.tradeRate(g, g.current, r))) return 'Tausche mit der Bank';
    return 'Beende deinen Zug';
  }

  newGame(mode = 'classic') {
    clearGame(mode);
    const s = this.settings;
    this.startGame(G.createGame({ names: [...s.names], winVp: s.winVp, mode }), false);
  }
}
