// Steuerung: verbindet Spiellogik, Welt und Oberfläche (Zugablauf, Bauen, Eingabe).
import * as G from './logic/game.js';
import { randomScenario, playTurn, botAnswer } from './logic/bot.js';
import { CARDS } from './data/cards.js';
import { World, MAP_W, MAP_H, C, OX, OY } from './render/world.js';
import { Hud, slot, cardFace, TITLE_MENU_X, TITLE_MENU_W, TITLE_LOGO_B } from './ui/hud.js';
import { cloudWall, iconUrl, redrawArt, cmapPreviewUrl, lookPreviewUrl, cloudPreviewUrl } from './ui/uiart.js';
import { applyLook } from './ui/theme.js';
import { LOOK } from './pixel/look.js';
import { setArtVersions } from './pixel/sprites.js';
import { loadSettings, saveSettings, loadGame, saveGame, clearGame, DEFAULT_NAMES, slotOf, loadRecords, saveRecords } from './settings.js';
import { checkMedals } from './data/medals.js';
import { nextCoach } from './ui/coach.js';
import { NetPlay, newGid, cleanName } from './net/netplay.js';
import { cleanCode, CODE_LEN, deviceId } from './net/online.js';
import { Sound } from './audio/sound.js';
import { HofScreen } from './ui/hof.js';
import { fetchLatest, isNewer, reloadFresh } from './update.js';
import { Camera } from './camera.js';
import { Warm } from './ui/warm.js';
import { calm, bump } from './ui/feel.js';

const ic = n => `<img src="${iconUrl(n)}" alt="">`;
const BUILD_NAME = { road: 'Straße', settlement: 'Siedlung', city: 'Stadt', castle: 'Burg' };
// Symbol zu jedem Fund beim Roden (wachsendes Tal)
const FIND_ICON = { leer: 'axt', ruine: 'karte', quelle: 'trank', schatz: 'gold', lager: 'raeuber', hain: 'gold', baum: 'holz' };
const ZOOM_MAX = 3; // stärkste Vergrößerung des Spielfelds
const IPAD_STATUS_BAR = 32; // Höhe der Statusleiste auf dem iPad (Browser-Pixel), wenn sie über dem Spiel liegt

// Name jedes Spielstand-Platzes
export const SLOT_NAME = { classic: 'Klassisch', online: 'Online', tut: 'Lernpartie' };

// Was eine Aktionskarte des Computers für den Menschen bedeutet (für die Zusammenfassung)
const ACTION_NOTE = {
  stars: ' und bestimmt die nächste Ernte', spy: ' und nimmt dir eine Handkarte weg', raid: ' gegen dich',
  fire: ' gegen dich', duel: ' und fordert dich zum Duell', bishop: '', caravan: '', herbs: '', swap: '', scout: '',
};

export class App {
  constructor() {
    // Die Welt malt in eine unsichtbare Fläche (512 × 384 logische Pixel). Sichtbar ist nur #world:
    // Sie ist so groß wie der Bildschirm in echten Geräte-Pixeln, und wir übertragen die Welt jedes Bild
    // selbst ohne Glätten (present). So bleibt die Pixel-Art beim Zoomen und Verschieben immer scharf,
    // auch auf dem iPad (dort hat das Vergrößern per CSS das Bild zwischendurch weich gezeichnet).
    this.canvas = document.getElementById('world');
    this.vctx = this.canvas.getContext('2d', { alpha: false }); // undurchsichtig: das Gerät muss nichts durchscheinen lassen
    this.world = new World(document.createElement('canvas'));
    this.settings = loadSettings();
    setArtVersions(this.settings.art);
    this.sfx = new Sound(this.settings);
    this.screen = 'title';  // 'title' = Startbild, 'game' = laufendes Spiel
    this.g = randomScenario();
    this.viewIdx = 0;
    this.mode = null;
    this.targets = [];
    this.busy = true;      // während Animationen (und im Startbild) keine Eingabe auf der Karte
    this.lastHerald = null;
    this.zoom = { z: 1, x: 0, y: 0 }; // Vergrößerung und Verschiebung des Spielfelds (in Bildschirm-Pixeln)
    this.warm = new Warm(this);       // malt in ruhigen Momenten vor (src/ui/warm.js)
    this.cam = new Camera(this);      // bewegt den Ausschnitt weich (src/camera.js)
    this.moved = true;                // Ausschnitt geändert, Bild neu übertragen
    this.net = null; // Online-Partie (src/net/netplay.js), sonst null
    this.undo = [];  // Spielstände vor den letzten eigenen Schritten (Rückgängig), nur im laufenden Zug
    this.hud = new Hud(this);
    this.hof = new HofScreen(this); // eigener Modus „Der Fürstenhof“ (this.screen === 'hof')

    // Gleich die Ansicht des Startbilds, damit die Landschaft nur einmal gemalt wird
    this.viewTitle();
    this.fit();
    addEventListener('resize', () => this.fit());
    // iPad: Beim Start und nach dem Drehen stimmen die Maße manchmal erst etwas später
    addEventListener('orientationchange', () => setTimeout(() => this.fit(), 300));
    window.visualViewport?.addEventListener('resize', () => this.fit());
    setTimeout(() => this.fit(), 500);
    this.setupInput();
    // Hauptschleife. Bewegt sich etwas, läuft sie mit voller Bildrate. Sonst (nur Wasser, Wolken, Blätter)
    // reicht die halbe, hinter Fenstern noch weniger: Das spart Akku, und das iPad bleibt kühl und schnell.
    let drawn = 0;
    const loop = t => {
      requestAnimationFrame(loop);
      this.cam.step(t);
      const gap = this.world.live(t) ? 0 : this.hud.overlayOpen() ? 110 : this.hud.modalOpen() ? 60 : 30;
      const draw = t - drawn >= gap;
      if (draw) { drawn = t; this.world.frame(t); }
      if (draw || this.moved) { this.moved = false; this.present(); }
    };
    requestAnimationFrame(loop);
    // Wird die App auf dem iPad weggewischt, sofort speichern
    // Kommt sie zurück, verbindet sich eine Online-Partie sofort neu
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); else { this.net?.wake(); this.checkUpdate(); this.hof.wake(); } });
    addEventListener('pagehide', () => this.saveNow());

    this.showTitle(false);
    this.updateInfo = null; // neuere Version auf dem Server ({ id, time }) oder null
    setTimeout(() => this.checkUpdate(), 1500);
  }

  // ---------- Neue Version ----------
  // Beim Start und beim Zurückkehren in die App nachschauen, ob eine neue Version online ist
  async checkUpdate() {
    if (this.updateChecking) return;
    this.updateChecking = true;
    const v = await fetchLatest();
    this.updateChecking = false;
    if (!isNewer(v) || this.updateInfo?.id === v.id) return;
    this.updateInfo = v;
    this.hud.showUpdate();
    if (this.screen !== 'title') this.hud.toast('Eine neue Version ist da. Laden kannst du sie im Menü oder in den Einstellungen.');
  }
  // Knopf „Aktualisieren“: neue Version holen (der Spielstand bleibt gespeichert)
  async updateNow() {
    this.hud.toast('Suche nach einer neuen Version …');
    const v = await fetchLatest();
    if (!v) { this.hud.toast('Keine Verbindung zum Internet. Versuch es später nochmal.'); return; }
    if (!isNewer(v)) { this.hud.toast('Du hast schon die neueste Version.'); return; }
    this.hud.toast('Neue Version wird geladen …');
    this.saveNow();
    setTimeout(() => reloadFresh(), 400);
  }

  // ---------- Startbild und Menüs ----------
  // Im Hintergrund eine zufällige Spielszene: zwei Computer-Spieler haben ein paar Tage gespielt.
  showTitle(newScene = true) {
    this.saveNow();
    if (this.screen === 'hof') this.hof.leave();
    this.netLeave();
    this.screen = 'title';
    this.botRunning = null;
    if (newScene) this.g = randomScenario();
    this.viewTitle();
    const g = this.g;
    this.mode = null; this.targets = []; this.lastHerald = null;
    this.busy = true;
    this.cam.stop(); this.setZoom(1, 0, 0);
    this.hud.hideTileInfo();
    this.hud.closeModal();
    this.hud.hideOverlay();
    this.world.ambient = true;
    const info = this.savedInfo();
    this.titleLayout = this.layoutTitle(!!info);
    this.placeWorld(g, this.titleLayout.moved);
    this.refresh();
    this.hud.showTitle(info, this.titleLayout);
    this.warmUp();
  }
  // Startbild: das größere der beiden Fürstentümer der Zufallsszene
  viewTitle() {
    const size = i => Object.keys(this.g.players[i].grid).length;
    this.viewIdx = size(1) > size(0) ? 1 : 0;
    this.world.theme = this.world.W ? this.world.theme : this.themeFor(this.g);
  }
  // Was als Nächstes gebraucht wird, schon einmal malen: erst die Wolkenwand, dann die Vorschaubilder, dann alle Karten
  warmUp() {
    this.warm.plan([...this.cloudJobs(), ...[1, 2, 3].map(n => () => cmapPreviewUrl(n)), ...[1, 2, 3].map(n => () => lookPreviewUrl(n)), () => cloudPreviewUrl(1), () => cloudPreviewUrl(2), () => cloudPreviewUrl(3),
      ...Object.keys(CARDS).map(id => () => cardFace(id)), ...Object.keys(CARDS).flatMap(id => [1, 2, 3].map(art => () => cardFace(id, { art })))]);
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
    const menuH = hasSave ? 112 : 86;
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

  // Hintergrund: Klassisch die vor dem Start gewählte Landschaft (g.cmap), Experimentell die freie Fläche
  themeFor(g) { return g.mode === 'exp' ? 'free' : [1, 2, 3].includes(g.cmap) ? g.cmap : 1; }
  // Klassisch liegt das Dorf eine Reihe höher, damit unter ihm Fluss, Strand oder See zu sehen sind
  shiftFor(g) { return g.mode === 'exp' ? 0 : -C; }
  // Hintergrund und Verschiebung zusammen setzen, damit nur einmal neu gezeichnet wird
  placeWorld(g, moved) {
    const th = this.themeFor(g), changed = this.world.theme !== th || this.world.stale;
    this.world.theme = th;
    if (this.world.W && (moved || changed)) this.world.resize(this.w, this.h);
  }

  // Kurzinfo zum gespeicherten Spiel für das Startbild
  // mode: eine Spielart, sonst das zuletzt gespielte Spiel
  // Den Tag nennen wir nur beim Spiel allein im Tal (im Duell zählt das Spiel keine Tage sichtbar)
  savedInfo(mode) {
    const s = loadGame(mode);
    if (!s) return null;
    const [a, b] = s.players.map(p => p.name), slot = slotOf(s), solo = G.isSolo(s);
    const day = G.showDays(s) ? `Tag ${Math.max(1, s.day)}` : '';
    const who = solo ? a : G.botLevel(s) ? `${a} gegen ${b}` : `${a} & ${b}`;
    if (s.online) return { mode: slot, modeName: SLOT_NAME[slot], day: '', code: s.online.code, names: `${a} gegen ${b}`, pair: who, sub: `Raum ${s.online.code} · ${a} gegen ${b}` };
    return { mode: slot, modeName: SLOT_NAME[slot], day, names: solo ? a : `${a} gegen ${b}`, pair: who, sub: [day, who].filter(Boolean).join(' · ') };
  }

  startGame(g, resume) {
    // Gespeicherte Online-Partie: erst wieder mit dem Raum verbinden
    if (g.online && !this.net && !this.netResume(g)) return;
    this.hud.closeModal();
    if (this.net) this.netStarting = true;
    this.hud.clouds(() => {
      // Online kann während der Wolken schon ein neuerer Spielstand angekommen sein
      if (this.net) g = this.net.game;
      this.screen = 'game';
      this.g = g;
      this.world.ambient = false;
      this.placeWorld(g, this.world.setShift(0, this.shiftFor(g)));
      this.hud.hideTitle();
      this.viewIdx = this.net ? this.net.seat : G.isBot(g, g.current) ? 0 : g.current;
      this.mode = null; this.targets = []; this.lastHerald = null; this.netActive = false;
      this.dealView = false; this.offerShown = null; this.undo = [];
      this.refresh();
      this.homeZoom();
    }, () => {
      this.netStarting = false;
      if (this.net && this.g !== this.net.game) { this.g = this.net.game; this.refresh(); }
      if (resume) this.resume(); else this.beginTurn();
    });
  }

  // Gespeichertes Spiel dort fortsetzen, wo es aufgehört hat
  resume() {
    const g = this.g, hud = this.hud;
    this.clearUndo();
    if (this.net && !this.netMine()) { this.netSettle(); return; }
    if (this.net) this.netActive = true;
    if (g.offer && !this.net) g.offer = null; // am selben Gerät: ein offenes Angebot verfällt beim Schließen
    if (g.phase === 'start' || G.isBot(g, g.current)) { this.beginTurn(); return; }
    this.viewIdx = g.current;
    this.busy = true;
    this.refresh();
    const go = () => {
      hud.hideOverlay();
      this.busy = false;
      this.refresh();
      if (g.scoutPick) hud.scoutModal();
      else if (g.pendingLand.length) this.placePendingLands();
      else if (g.phase === 'action') this.runPicks();
    };
    if (this.solo()) go(); else hud.handoff(g.current, g.players[g.current].name, go);
  }

  // Speichern: kurz nach jeder Änderung, sofort beim Schließen der App
  queueSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), 300);
  }
  saveNow() {
    clearTimeout(this.saveTimer);
    if (this.screen === 'game' && this.g) saveGame(this.g);
    if (this.screen === 'hof') this.hof.save(true);
  }

  setName(i, value) {
    const name = value.replace(/[<>&"]/g, '').trim().slice(0, 12);
    this.settings.names[i] = name || DEFAULT_NAMES[i];
    saveSettings(this.settings);
    if (this.screen === 'game' && !this.net) { this.g.players[i].name = this.settings.names[i]; this.refresh(); }
  }

  setOption(k, v) {
    this.settings[k] = JSON.parse(v);
    saveSettings(this.settings);
    if (k === 'look') this.changeLook().then(() => this.hud.settingsModal());
    else this.hud.settingsModal();
    if (this.screen === 'game') this.refresh();
    // Neue Wolkendecke gleich einmal zeigen
    if (k === 'cwall') { this.applyClouds(); this.hud.clouds(() => {}); }
    if (k === 'sound' || k === 'music') { this.sfx.changed(); if (k === 'sound') this.sfx.play('coin'); }
  }
  // Grafik des ganzen Spiels wechseln, ohne Neustart (die Bilder in Fenstern und Knöpfen werden ausgetauscht)
  async changeLook() {
    applyLook(this.settings.look);
    // Erst weitermachen, wenn die Schrift da ist (die Bänder sind genau so breit wie ihr Text)
    try { await Promise.all([[400, LOOK.font], [600, LOOK.font], [600, LOOK.tfont || LOOK.font]].map(([w, f]) => document.fonts.load(`${w} 8px "${f}"`))); } catch { /* dann mit Ersatzschrift */ }
    redrawArt(document.body);
    this.world.relook();
    this.applyClouds();
    this.hud.relook();
    this.refresh();
  }
  // Wolkendecke im gewählten Design für die aktuelle Bildschirmgröße. Gemalt wird sie erst in einem ruhigen Moment
  // (warmUp) oder spätestens, wenn die Wolken ziehen (hud.clouds ruft cloudsReady)
  applyClouds() { this.cloudArt = [null, null]; if (this.warm.jobs.length || this.hud.titleShown) this.warmUp(); }
  cloudSide(i) {
    if (!this.cloudArt || this.cloudArt[i]) return;
    const w = this.world.W, h = this.world.H, half = Math.ceil(w / 2) + 30;
    this.cloudArt[i] = cloudWall(half, h, i ? -1 : 1, this.settings.cwall);
    this.hud.setCloudImage(i, this.cloudArt[i]);
  }
  cloudJobs() { return [0, 1].map(i => () => this.cloudSide(i)); }
  cloudsReady() { this.cloudSide(0); this.cloudSide(1); }

  // ---------- Bildschirmgröße ----------
  // Rand, den das Gerät verdeckt (in Browser-Pixeln). Seit iPadOS 26 liegt die Statusleiste
  // (Uhrzeit, Datum) bei Apps vom Home-Bildschirm über der Seite, meldet aber oft keinen Rand.
  // Dann rechnen wir selbst mit ihrer Höhe.
  safeInsets() {
    let probe = document.getElementById('safeprobe');
    if (!probe) {
      probe = document.createElement('div');
      probe.id = 'safeprobe';
      document.body.appendChild(probe);
    }
    const cs = getComputedStyle(probe), px = k => parseFloat(cs[k]) || 0;
    const ins = { t: px('paddingTop'), r: px('paddingRight'), b: px('paddingBottom'), l: px('paddingLeft') };
    const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    const ipad = navigator.maxTouchPoints > 1 && /iPad|Macintosh/.test(navigator.userAgent);
    const full = Math.abs(innerHeight - (innerWidth > innerHeight ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height))) < 2;
    if (standalone && ipad && full && ins.t < 1) ins.t = IPAD_STATUS_BAR;
    return ins;
  }
  fit() {
    const dpr = window.devicePixelRatio || 1;
    // Das Spiel liegt im freien Bereich unter der Statusleiste
    const ins = this.safeInsets(), VW = innerWidth - ins.l - ins.r, VH = innerHeight - ins.t;
    const s0 = Math.min(VW / MAP_W, VH / MAP_H);
    // Möglichst ganze Geräte-Pixel pro Pixel, damit die Pixel-Art scharf bleibt;
    // würde das zu viel Platz verschenken, nehmen wir Viertel-Schritte.
    let s = Math.floor(s0 * dpr) / dpr;
    if (s < s0 * 0.8) s = Math.floor(s0 * 4) / 4;
    if (s0 < 1) s = s0;
    const w = Math.ceil(VW / s), h = Math.ceil(VH / s);
    const scr = document.getElementById('screen');
    scr.style.left = `${ins.l}px`;
    scr.style.top = `${ins.t}px`;
    this.ox = ins.l; this.oy = ins.t;
    if (this.s === s && this.w === w && this.h === h) return;
    this.s = s; this.w = w; this.h = h;
    const ui = document.getElementById('ui');
    ui.style.width = `${w}px`;
    ui.style.height = `${h}px`;
    // Fenster etwa ein Viertel größer als die übrige Oberfläche, damit die Schrift gut lesbar ist.
    // Möglichst so, dass ein Pixel der Bilder ganze Geräte-Pixel groß bleibt. Höchstens 1,34, sonst passen breite Fenster nicht.
    const k = Math.floor(s * dpr * 1.34);
    const mz = k / (s * dpr) >= 1.2 ? k / (s * dpr) : 1.25;
    ui.style.setProperty('--mz', String(mz));
    ui.style.setProperty('--mw', `${Math.floor(w / mz) - 20}px`); // und so breit
    ui.style.setProperty('--mh', `${Math.floor(h * 0.97 / mz)}px`); // so hoch darf ein Fenster innen sein
    // zoom statt transform: scale. Mit scale malt Safari die Oberfläche als kleines Bild und vergrößert es,
    // solange darin etwas animiert ist (Glanz auf Knöpfen, Meldungen). Das sieht dann unscharf aus.
    // zoom zeichnet alles gleich in voller Auflösung.
    if ('zoom' in ui.style) { ui.style.transform = ''; ui.style.zoom = String(s); } else ui.style.transform = `scale(${s})`;
    if (this.screen === 'title') this.titleLayout = this.layoutTitle(!!this.savedInfo());
    this.world.resize(w, h);
    this.sizeCanvas();
    this.homeZoom();
    if (this.screen === 'title' && this.hud.titleShown) this.hud.placeTitle(this.titleLayout);
    this.applyClouds();
    this.refresh();
  }

  // ---------- Zoomen ----------
  // Das Spielfeld wird als Ganzes vergrößert und verschoben (scharf, weil die Pixel nur größer werden).
  // Im wachsenden Tal und im Fürstenhof ist die Welt größer als der Bildschirm: Man kann sie verschieben und
  // auch verkleinern, bis das ganze Tal zu sehen ist.
  canZoom() { return this.screen === 'game' || this.screen === 'hof'; }
  canPan() { return this.zoom.z > 1 || this.world.wide; }
  // Die Bildfläche ist so groß wie die Welt (normal: wie der Bildschirm)
  sizeCanvas() {
    const VW = this.w * this.s, VH = this.h * this.s, dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${VW}px`;
    this.canvas.style.height = `${VH}px`;
    const bw = Math.round(VW * dpr), bh = Math.round(VH * dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) { this.canvas.width = bw; this.canvas.height = bh; }
    this.dpr = dpr; this.moved = true;
  }
  // Welt auf den Bildschirm übertragen (mit Zoom und Verschiebung), Pixel scharf
  present() {
    const src = this.world.canvas, c = this.vctx, d = this.dpr || 1, { z, x, y } = this.zoom || { z: 1, x: 0, y: 0 };
    if (!src.width) return;
    c.imageSmoothingEnabled = false;
    const k = this.s * z * d;
    const dw = Math.round(src.width * k), dh = Math.round(src.height * k), dx = Math.round(x * d), dy = Math.round(y * d);
    if (dx > 0 || dy > 0 || dx + dw < this.canvas.width || dy + dh < this.canvas.height) { c.fillStyle = LOOK.css.bg; c.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    c.drawImage(src, dx, dy, dw, dh);
  }
  zoomMin() {
    if (!this.world.wide) return 1;
    const VW = this.w * this.s, VH = this.h * this.s, cw = this.world.W * this.s, ch = this.world.H * this.s;
    return Math.min(1, Math.max(VW / cw, VH / ch));
  }
  clampZ(z) { return Math.max(this.zoomMin(), Math.min(ZOOM_MAX, z)); }
  // Ausgangsansicht: die Lichtung in der Mitte, nicht vergrößert (glide: weich dorthin fahren). Im Fürstenhof das eigene Dorf.
  homeZoom(glide = false) {
    if (this.screen === 'hof' && this.hof.h) { this.hof.focus(glide); return; }
    const VW = this.w * this.s, VH = this.h * this.s;
    const [x, y] = this.world.wide ? [-(this.world.W * this.s - VW) / 2, -(this.world.H * this.s - VH) / 2] : [0, 0];
    if (glide) this.cam.to(1, x, y); else { this.cam.stop(); this.setZoom(1, x, y); }
  }
  // Ausschnitt so begrenzen, dass man nie über den Rand der Welt hinaussieht
  clampView(z, x, y) {
    const VW = this.w * this.s, VH = this.h * this.s;
    const cw = (this.world.W || this.w) * this.s, ch = (this.world.H || this.h) * this.s;
    z = this.clampZ(z);
    if (!this.world.wide && z < 1.004) { z = 1; x = 0; y = 0; }
    const fitAxis = (v, V, size) => (size * z <= V ? (V - size * z) / 2 : Math.max(V - size * z, Math.min(0, v)));
    // Auf echte Geräte-Pixel runden: ruhig beim Gleiten und trotzdem scharf
    const d = this.dpr || 1, r = v => Math.round(v * d) / d;
    return { z, x: r(fitAxis(x, VW, cw)), y: r(fitAxis(y, VH, ch)) };
  }
  setZoom(nz, nx, ny) {
    const VW = this.w * this.s, VH = this.h * this.s;
    const cw = (this.world.W || this.w) * this.s, ch = (this.world.H || this.h) * this.s;
    const big = this.world.wide, was = this.zoom || {}, { z, x, y } = this.zoom = this.clampView(nz, nx, ny);
    if (was.z !== z || was.x !== x || was.y !== y) this.moved = true;
    if (this.hud) {
      const hx = -Math.round((cw - VW) / 2), hy = -Math.round((ch - VH) / 2);
      this.hud.zoomed(this.screen === 'hof' ? z < 0.96 || z > 1.55 : big ? z !== 1 || Math.abs(x - hx) > 4 || Math.abs(y - hy) > 4 : z > 1.02);
      if (this.hud.tileAt && (was.z !== z || was.x !== x || was.y !== y)) this.hud.hideTileInfo();
    }
  }
  // Bildschirm-Punkt (Browser-Pixel) -> Punkt in der Welt (logische Pixel) und zurück (logische Pixel der Oberfläche)
  toWorld(cx, cy) { const { z, x, y } = this.zoom; return [(cx - x) / (this.s * z), (cy - y) / (this.s * z)]; }
  toScreen(p) { const { z, x, y } = this.zoom; return { x: p.x * z + x / this.s, y: p.y * z + y / this.s, z }; }

  // ---------- Eingabe auf der Karte ----------
  // Antippen wählt ein Feld (es leuchtet schon beim Berühren). Zwei Finger: zoomen. Ein Finger (oder Maus)
  // ziehen: verschieben mit Schwung, wenn vergrößert. Doppeltipp auf die Wiese: hinein oder ganz heraus. Mausrad: zoomen.
  setupInput() {
    const cv = this.canvas, pts = new Map();
    let line = false; // Fürstenhof: der Finger zieht gerade einen Fluss
    let down = null, pan = null, pinch = null, last = null, snap = null, wheelZ = 0, wheelAt = 0;
    const at = e => ({ x: e.clientX - this.ox, y: e.clientY - this.oy });
    const cellOf = p => this.world.cellAt(...this.toWorld(p.x, p.y)), rawCell = p => this.world.rawCell(...this.toWorld(p.x, p.y));
    const pinchState = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, from: { ...this.zoom } };
    };
    const startPan = p => ({ x: p.x, y: p.y, zx: this.zoom.x, zy: this.zoom.y, on: false });
    // iPad: das eigene Zoomen von Safari abschalten, wir zoomen selbst
    document.addEventListener('gesturestart', e => e.preventDefault());
    // Zeitpunkt der letzten Berührung (der Fürstenhof zeichnet offene Fenster dann nicht gleich neu)
    document.addEventListener('pointerdown', () => { this.lastPointer = performance.now(); }, true);

    cv.addEventListener('pointerdown', e => {
      const p = at(e);
      pts.set(e.pointerId, p);
      this.cam.stop(); this.cam.trail = [];
      try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
      // Flussbau: Ein Finger auf dem Wasser zieht eine Linie, ein zweiter Finger macht daraus wieder das Zoomen
      if (line) { line = false; this.hof.digUp(); }
      if (pts.size === 1 && this.screen === 'hof' && !this.busy && this.hof.digDown(rawCell(p))) { line = true; down = pan = pinch = null; return; }
      if (pts.size === 1) { down = p; pan = startPan(p); pinch = null; this.touchTile(cellOf(p)); }
      else if (pts.size === 2 && this.canZoom()) { down = null; pan = null; pinch = pinchState(); this.untouchTile(); }
    });
    cv.addEventListener('pointermove', e => {
      const p = at(e);
      if (pts.has(e.pointerId)) {
        pts.set(e.pointerId, p);
        if (line) { this.hof.digMove(rawCell(p)); return; }
        if (pinch && pts.size >= 2) {
          const now = pinchState(), f = pinch.from;
          const nz = f.z * now.d / pinch.d;
          const wx = (pinch.mx - f.x) / f.z, wy = (pinch.my - f.y) / f.z;
          this.setZoom(nz, now.mx - wx * this.clampZ(nz), now.my - wy * this.clampZ(nz));
          pinch.last = now;
          return;
        }
        if (pan && this.canPan() && this.canZoom()) {
          if (!pan.on && Math.hypot(p.x - pan.x, p.y - pan.y) > 8) { pan.on = true; pan.x = p.x; pan.y = p.y; this.untouchTile(); }
          if (pan.on) { this.cam.track(p.x, p.y); this.setZoom(this.zoom.z, pan.zx + p.x - pan.x, pan.zy + p.y - pan.y); return; }
        }
        if (down && Math.hypot(p.x - down.x, p.y - down.y) > 12) this.untouchTile();
        if (e.pointerType !== 'mouse') return;
      }
      if (e.pointerType !== 'mouse' || e.buttons) return;
      // Mit der Maus: Vorschau auf dem Bauplatz, sonst erscheint das Info-Fenster beim Darüberfahren (iPad: Antippen)
      const cell = cellOf(p);
      if (this.targets.length) this.ghostAt(cell);
      if (!this.canInspect()) return;
      const k = cell && G.key(...cell);
      if (k === this.hud.tileAt) return;
      if (cell && (this.g.players[this.viewIdx].grid[k] || !this.world.inArea(...cell))) this.hud.tileInfo(...cell);
      else if (this.hud.tileAt) this.hud.hideTileInfo();
    });
    const lift = e => {
      if (!pts.has(e.pointerId)) return false;
      pts.delete(e.pointerId);
      if (pinch) {
        // Nach dem Zoomen mit zwei Fingern: der übrige Finger verschiebt, tippt aber nicht
        if (pinch.last) snap = pinch.last;
        if (pts.size < 2) pinch = null;
        pan = pts.size === 1 ? startPan([...pts.values()][0]) : null;
        if (pan) pan.on = true;
        down = null;
        return false;
      }
      return pts.size === 0;
    };
    cv.addEventListener('pointerup', e => {
      if (line) { line = false; pts.delete(e.pointerId); this.hof.digUp(); return; }
      if (!lift(e)) return;
      const p = at(e), slid = !!(pan && pan.on);
      const tap = down && Math.hypot(p.x - down.x, p.y - down.y) <= 12 && !slid;
      down = null; pan = null;
      if (slid) this.cam.fling();
      if (snap && !this.cam.moving) this.cam.settle(snap.mx, snap.my);
      snap = null;
      if (!tap) { this.untouchTile(); return; }
      this.world.release();
      const cell = cellOf(p), t = performance.now();
      const twice = last && t - last.t < 320 && Math.hypot(p.x - last.x, p.y - last.y) < 26;
      last = { ...p, t };
      if (twice && this.openMeadow(cell)) {
        last = null;
        this.hud.hideTileInfo();
        if (this.zoom.z > 1.3) this.homeZoom(true); else this.cam.at(p.x, p.y, 2);
        return;
      }
      if (cell) this.onTile(...cell, e.pointerType === 'mouse');
      else if (this.screen === 'hof') this.hof.onTile(-1, -1);
      else { this.hud.hideTileInfo(); if (this.mode) this.wrongTile(null, 'Tippe auf ein leuchtendes Feld.'); }
      if (e.pointerType !== 'mouse') this.world.setGhost(null);
    });
    cv.addEventListener('pointercancel', e => { if (line) { line = false; this.hof.digUp(); } lift(e); this.untouchTile(); if (!pts.size) { down = null; pan = null; pinch = null; } });
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { this.hud.hideTileInfo(); this.world.setGhost(null); } });
    cv.addEventListener('wheel', e => {
      if (!this.canZoom()) return;
      e.preventDefault();
      const t = performance.now();
      if (t - wheelAt > 260) wheelZ = this.zoom.z;
      wheelAt = t;
      wheelZ = this.clampZ(wheelZ * Math.exp(-e.deltaY * 0.0015));
      this.cam.at(e.clientX - this.ox, e.clientY - this.oy, wheelZ, 130);
    }, { passive: false });
    this.setupDrag();
  }

  // Feld unter dem Finger leuchtet auf, auf einem Bauplatz erscheint dazu die Vorschau
  touchTile(cell) {
    if (!cell || this.busy || !this.canZoom() || this.hud.heraldOpen()) return;
    this.world.touch(cell);
    this.ghostAt(cell);
  }
  untouchTile() { this.world.release(false); this.world.setGhost(null); }
  // Freie Wiese (nichts gebaut, kein Bauplatz): Hier zoomt ein Doppeltipp
  openMeadow(cell) {
    if (!this.canZoom() || this.busy || this.mode || this.world.targets.length) return false;
    return !cell || !this.world.grid[G.key(...cell)];
  }
  // Vorschau: So sähe es aus, wenn man hier baut (null oder kein Bauplatz: keine Vorschau)
  ghostAt(cell) {
    const on = cell && this.world.targetSet.has(G.key(...cell));
    return this.world.setGhost(on ? cell : null, on ? this.ghostCell() : null);
  }
  ghostCell() {
    const g = this.g, m = this.mode;
    if (this.screen === 'hof') return this.hof.ghostCell();
    if (!m) return null;
    if (m.kind === 'card') return { type: 'building', id: g.players[g.current].hand[m.idx] };
    if (m.kind === 'land') return g.pendingLand[0] ? { type: 'land', res: g.pendingLand[0].res, stock: 1 } : null;
    return ['road', 'settlement', 'city', 'castle'].includes(m.kind) ? { type: m.kind } : null;
  }
  // Danebengetippt: Feld wackelt rot, dazu ein kurzer Hinweis
  wrongTile(cell, msg) {
    if (cell) this.world.deny(cell);
    this.sfx.play('soft');
    this.hud.toast(msg);
  }

  // ---------- Ziehen: Karte aus der Hand oder Knopf der Bauleiste aufs Feld ----------
  // Antippen und dann ein Feld wählen geht weiterhin. Beim Ziehen schwebt das Bild über dem Finger,
  // springt auf den nächsten Bauplatz und wird beim Loslassen gebaut.
  setupDrag() {
    const root = this.hud.root;
    let d = null;
    const LIFT = 26; // so weit schwebt das Bild über dem Finger (damit man es sieht)
    const modeOf = el => (el.dataset.act === 'card' ? { kind: 'card', idx: +el.dataset.idx } : { kind: el.dataset.kind });
    root.addEventListener('pointerdown', e => {
      const el = e.target.closest('#hand .card, #buildbar .bslot');
      if (!el || d || (e.pointerType === 'mouse' && e.button) || this.screen !== 'game' || !this.canAct()) return;
      const mode = modeOf(el), me = this.g.players[this.g.current];
      if (mode.kind === 'clear' || (mode.kind === 'card' && CARDS[me.hand[mode.idx]].color === 'yellow')) return;
      if (!G.canAfford(me, G.costOf(this.g, this.g.current, mode)) || (mode.kind !== 'card' && !me.stacks[mode.kind])) return;
      d = { el, mode, id: e.pointerId, x: e.clientX, y: e.clientY, up: e.pointerType === 'mouse' ? 0 : LIFT, on: false };
    });
    addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return;
        // Jetzt ist es ein Ziehen: Bauplätze zeigen und das Bild an den Finger hängen
        const m = this.mode, same = m && m.kind === d.mode.kind && m.idx === d.mode.idx;
        d.on = true;
        this.hud.hideTileInfo();
        if (!same) { this.hud.tip = null; this.setMode(d.mode); }
        if (!this.mode || !this.targets.length) { d = null; this.hud.noClick(); return; }
        this.sfx.play('lift');
        d.fig = this.hud.dragStart(this.world.artFor(this.ghostCell()), d.mode.kind === 'road', d.el);
      }
      const x = e.clientX - this.ox, y = e.clientY - this.oy - d.up;
      this.hud.dragTo(d.fig, x / this.s, y / this.s);
      const cell = this.nearTarget(x, y);
      if (this.ghostAt(cell) && cell) this.sfx.play('snap');
      d.cell = cell;
      d.fig.classList.toggle('on', !!cell);
    }, { passive: true });
    const end = (e, ok) => {
      if (!d || e.pointerId !== d.id) return;
      const was = d;
      d = null;
      if (!was.on) return;
      this.hud.noClick();
      if (ok && was.cell && this.mode) { this.hud.dragEnd(was.fig, null); this.onTile(...was.cell, false, true); return; }
      // Neben einem Bauplatz losgelassen: zurück zur Hand
      this.world.setGhost(null);
      this.hud.dragEnd(was.fig, was.el);
      this.sfx.play('drop');
      this.setMode(null);
    };
    addEventListener('pointerup', e => end(e, true));
    addEventListener('pointercancel', e => end(e, false));
  }
  // Nächster Bauplatz zu einem Punkt auf dem Bildschirm (höchstens ein Feld weit weg)
  nearTarget(px, py) {
    const [x, y] = this.toWorld(px, py);
    let best = null, bd = C * 1.05;
    for (const t of this.targets) {
      const p = this.world.cellPos(...t), dist = Math.hypot(p.x + C / 2 - x, p.y + C / 2 - y);
      if (dist < bd) { bd = dist; best = t; }
    }
    return best;
  }

  // Info-Fenster nur im laufenden Spiel und wenn gerade nichts gebaut wird
  canInspect() {
    return this.screen === 'game' && !this.mode && !this.busy && !this.hud.heraldOpen();
  }

  // Nur ein Mensch am Gerät (gegen den Computer): kein Weitergeben
  // (Auch allein im Tal gibt es kein Weitergeben.)
  // (Online hat jeder sein eigenes Gerät: auch kein Weitergeben.)
  solo() { return !!this.net || !!G.botLevel(this.g) || G.isSolo(this.g); }
  // Aus wessen Sicht stehen Meldungen da („Du“)? Gegen den Computer immer der Mensch, online der eigene Platz.
  viewer() { return this.net ? this.net.seat : this.solo() ? 0 : this.g.current; }
  // Wessen Handkarten und Vorrat zeigt die Oberfläche? Online immer die eigenen, sonst die des Spielers am Zug.
  seat() { return this.net && this.screen === 'game' ? this.net.seat : this.g.current; }
  // Darf dieses Gerät gerade spielen? (Online nur im eigenen Zug und nach dem Abgleich)
  myTurn() { return !this.net || this.screen !== 'game' || this.netMine(); }
  netMine() { const n = this.net; return !!n && n.synced && n.owner && this.g === n.game && this.g.current === n.seat; }

  canAct() {
    const g = this.g;
    return g.phase === 'action' && this.viewIdx === g.current && !g.pendingLand.length && !g.scoutPick
      && !g.players[g.current].picks.length && g.winner === null && !this.busy && !g.offer && this.myTurn();
  }

  canDraw() {
    const g = this.g;
    return g.phase === 'draw' && this.viewIdx === g.current && !this.busy && G.needsDraw(g) && this.myTurn();
  }

  refresh(opts = {}) {
    if (this.screen === 'hof') { this.hof.refresh(); return; }
    const g = this.g, ro = G.rules(g);
    if (this.screen === 'game' && this.settings.test && !this.net) G.fillAll(g);
    this.world.setTheme(this.themeFor(g));
    // Bausteine: Jahreszeit färbt die Welt, im wachsenden Tal ist sie größer
    this.world.setSeason(this.screen === 'game' ? G.seasonOf(g) : -1);
    if (this.world.setBig(this.screen === 'game' && ro.tal)) { this.world.resize(this.w, this.h); this.sizeCanvas(); this.homeZoom(); }
    this.world.setTal(ro.tal && this.screen === 'game' ? G.talBlocks(g.players[this.viewIdx]) : null);
    this.world.setGrid(g.players[this.viewIdx].grid, { targets: this.targets, ...opts });
    this.hud.update();
    if (this.screen === 'game') {
      this.queueSave();
      if (g.tut) this.coachSoon();
      // Online: Änderungen im eigenen Zug gleich an das andere Gerät schicken
      if (this.net && !this.netSyncQueued) { this.netSyncQueued = true; setTimeout(() => { this.netSyncQueued = false; this.net?.sync(); }, 0); }
    }
  }

  // ---------- Knöpfe der Oberfläche ----------
  action(act, d) {
    const g = this.g, hud = this.hud;
    // Der Fürstenhof hat eigene Knöpfe (src/ui/hof.js)
    if (act.startsWith('hof')) { this.hof.action(act, d); return; }
    if (act === 'phof') { this.hof.startModal(); return; }
    if (act === 'back' && this.screen === 'hof') { this.hof.menuModal(); return; }
    switch (act) {
      case 'build': this.chooseBuild({ kind: d.kind }); break;
      case 'card': this.chooseBuild({ kind: 'card', idx: +d.idx }); break;
      case 'zoomreset': this.homeZoom(true); break;
      case 'undo': this.doUndo(); break;
      case 'cancel': this.hud.tip = null; this.setMode(null); break;
      case 'view': { if (G.isSolo(g)) break; const me = this.seat(); this.switchView(this.viewIdx === me ? 1 - me : me); break; }
      case 'end': this.requestEnd(); break;
      // Nachziehen aus der offenen Auslage
      case 'mpick': {
        if (!this.canDraw()) break;
        hud.cardFrom = hud.spot(hud.root.querySelector(`#market [data-mi="${+d.mi}"]`));
        const id = G.drawFrom(g, +d.mi);
        this.clearUndo();
        if (id) { this.sfx.play('card'); hud.toast(`Neue Handkarte: <b>${CARDS[id].name}</b>`); this.afterDraw(); }
        break;
      }
      case 'msearch':
        if (this.canDraw() && G.startSearch(g)) { this.clearUndo(); this.runPicks(); }
        break;
      case 'mrefresh':
        if (this.canDraw() && G.refreshMarket(g)) { this.clearUndo(); this.sfx.play('coin'); hud.toast(`Für 1 ${ic('gold')} liegen 5 neue Karten aus.`); this.refresh(); }
        break;
      case 'trade':
        if (!this.canAct()) return;
        this.setMode(null);
        hud.trade = { tab: hud.trade?.tab || 'bank', give: null, get: null, dgive: {}, dget: {} };
        hud.tradeModal();
        break;
      // Handel mit dem Mitspieler: Reiter, Rohstoffe antippen, anbieten, antworten
      case 'ttab': hud.trade.tab = d.v; hud.tradeModal(); break;
      case 'dplus': case 'dminus': {
        const side = d.side === 'give' ? 'dgive' : 'dget', o = { ...hud.trade[side] };
        o[d.r] = Math.max(0, Math.min(G.OFFER_MAX, (o[d.r] || 0) + (act === 'dplus' ? 1 : -1)));
        if (!o[d.r]) delete o[d.r];
        // Derselbe Rohstoff kann nicht auf beiden Seiten stehen
        if (o[d.r]) { const other = side === 'dgive' ? 'dget' : 'dgive'; hud.trade[other] = { ...hud.trade[other] }; delete hud.trade[other][d.r]; }
        hud.trade[side] = o;
        hud.tradeModal();
        break;
      }
      case 'doffer': this.dealOffer(); break;
      case 'dyes': this.dealAnswer(true); break;
      case 'dno': this.dealAnswer(false); break;
      case 'dcancel':
        if (this.netMine() && g.offer) { g.offer = null; hud.closeModal(); hud.toast('Du hast das Angebot zurückgezogen.'); this.refresh(); }
        break;
      case 'tgive': hud.trade.give = d.r; if (hud.trade.get === d.r) hud.trade.get = null; hud.tradeModal(); break;
      case 'tget': hud.trade.get = d.r; hud.tradeModal(); break;
      case 'tradeDo': {
        const { give, get } = hud.trade;
        const rate = G.tradeRate(g, g.current, give);
        if (this.canAct()) this.pushUndo();
        if (this.canAct() && G.bankTrade(g, give, get)) {
          this.netLog({ t: 'trade' });
          hud.toast(`Getauscht: ${rate} ${ic(give)} gegen 1 ${ic(get)}`);
          hud.trade = { ...hud.trade, give: null, get: null };
          this.sfx.play('coin');
          this.refresh();
          hud.tradeModal();
        } else { this.undo.pop(); hud.toast('Tausch nicht möglich.'); }
        break;
      }
      // Aktionskarte ausspielen (nach dem Bestätigen im Fenster)
      case 'aplay': hud.closeModal(); this.playAction(+d.idx); break;
      // Eigene Auswahl: Rohstoff aussuchen / wegnehmen, Wanderhändler, Spion
      case 'pres': {
        if (!this.myTurn()) break;
        const pk = g.players[g.current].picks[0];
        if (G.resolvePick(g, g.current, d.r)) {
          if (pk?.kind === 'search' && !g.players[g.current].picks.includes(pk)) hud.toast(`Neue Handkarte: <b>${CARDS[pk.card].name}</b>`);
          this.refresh(); this.runPicks();
        }
        break;
      }
      case 'pskip': if (this.myTurn()) { G.skipPick(g, g.current); this.runPicks(); } break;
      // Karte aus der Auslage nehmen (Ruine) oder dem Partner geben (Bote)
      case 'pidx': {
        if (!this.myTurn()) break;
        const pk = g.players[g.current].picks[0], op = g.players[1 - g.current];
        const id = pk?.kind === 'card' ? g.market[+d.idx] : pk?.kind === 'discard' ? op.hand[+d.idx] : g.players[g.current].hand[+d.idx];
        if (G.resolvePick(g, g.current, +d.idx)) {
          hud.toast(pk.kind === 'card' ? `Neue Handkarte: <b>${CARDS[id].name}</b>`
            : pk.kind === 'discard' ? `<b>${CARDS[id].name}</b> von ${op.name} kommt unter den Stapel.`
            : pk.kind === 'master' ? `<b>${CARDS[id].name}</b> kommt unter den Stapel.`
            : `Der Bote bringt <b>${CARDS[id].name}</b> zu ${op.name}.`);
          this.refresh();
        }
        this.runPicks();
        break;
      }
      // Karte aus dem Stapel aussuchen (Stapel durchsuchen, Baumeister)
      case 'pid':
        if (!this.myTurn()) break;
        if (G.resolvePick(g, g.current, d.id)) { if (g.players[g.current].hand.includes(d.id) && !g.players[g.current].picks.some(p => p.kind === 'search')) hud.toast(`Neue Handkarte: <b>${CARDS[d.id].name}</b>`); this.refresh(); }
        this.runPicks();
        break;
      // Ausbau des Gegners zurück auf seine Hand (Feuerteufel, Schwarzer Ritter, Bürgerkrieg)
      case 'pkey': {
        if (!this.myTurn()) break;
        const pk = g.players[g.current].picks[0];
        const q = pk && g.players[pk.who], id = q?.grid[d.k]?.id;
        if (id && G.resolvePick(g, g.current, d.k)) { hud.toast(`${q.name} nimmt <b>${CARDS[id].name}</b> zurück auf die Hand.`); this.refresh(); }
        this.runPicks();
        break;
      }
      // Gemeinsam: dem Partner 1 Rohstoff schicken
      case 'gift': if (this.canAct() && G.canGift(g)) { this.setMode(null); hud.giftModal(); } break;
      case 'giftdo':
        if (G.giftRes(g, d.r)) { hud.closeModal(); hud.toast(`Du schickst ${g.players[1 - g.current].name} 1 ${ic(d.r)}.`); this.refresh(); }
        break;
      case 'fame': if (this.screen === 'game' && G.rules(g).tal) hud.fameModal(); break;
      case 'dragoninfo': if (this.screen === 'game' && g.dragon) hud.dragonModal(); break;
      case 'unrestinfo': if (this.screen === 'game' && G.rules(g).coop) hud.unrestModal(); break;
      // Klassisch mit Gegner „Online“: weiter zu Raum erstellen / beitreten
      case 'setupgo': if (this.pmode === 'classic' && this.settings.classicOpp === 'online') { this.netLeave(); this.onlineBack = 'tnew'; hud.onlineModal(this.savedInfo('online')); break; }
      { const info = this.savedInfo(this.pmode); if (info) hud.confirmNewModal(info); else this.newGame(this.pmode); break; }
      // Klassisch: Gegner wählen; allein im Tal: Bausteine wählen
      case 'cmap': if ([1, 2, 3].includes(+d.v)) { this.settings.cmap = +d.v; saveSettings(this.settings); hud.classicSetupModal(); } break;
      case 'copp': if (['human', 'easy', 'medium', 'hard', 'online'].includes(d.v)) { this.settings.classicOpp = d.v; saveSettings(this.settings); hud.classicSetupModal(); } break;
      case 'sgive': hud.swapSel.give = d.r; if (hud.swapSel.get === d.r) hud.swapSel.get = null; this.runPicks(); break;
      case 'sget': hud.swapSel.get = d.r; this.runPicks(); break;
      case 'sdo': {
        if (!this.myTurn()) break;
        const { give, get } = hud.swapSel;
        if (G.resolvePick(g, g.current, { give, get })) { hud.toast(`Getauscht: 1 ${ic(give)} gegen 1 ${ic(get)}`); hud.swapSel = { give: null, get: null }; this.refresh(); }
        this.runPicks();
        break;
      }
      case 'pspy': {
        if (!this.myTurn()) break;
        const id = g.players[1 - g.current].hand[+d.idx];
        if (G.resolvePick(g, g.current, +d.idx)) { hud.toast(`Der Spion bringt dir <b>${CARDS[id].name}</b>.`); this.refresh(); }
        this.runPicks();
        break;
      }
      // Kundschafter: Landschaft für die neue Siedlung aussuchen
      case 'scout':
        if (this.myTurn() && G.scoutTake(g, d.r)) {
          if (g.scoutPick) hud.scoutModal();
          else { hud.closeModal(); this.placePendingLands(); }
        }
        break;
      // Auslage ansehen, Karte tauschen: erst die Karte der Auslage, dann die Handkarte
      case 'market': if (this.canAct()) { this.setMode(null); hud.marketModal(); } break;
      case 'mswap': if (this.canAct() && G.canSwap(g, g.current)) hud.marketModal(+d.mi); break;
      case 'mswapdo': {
        if (this.canAct()) this.pushUndo();
        const got = this.canAct() && G.swapCard(g, +d.idx, +d.mi);
        if (!got) this.undo.pop();
        hud.closeModal();
        if (got) { this.netLog({ t: 'swap' }); this.sfx.play('card'); hud.toast(`Getauscht: <b>${CARDS[got].name}</b> ist jetzt auf deiner Hand.`); this.refresh(); }
        break;
      }
      // Startbild und Menüs
      // Startbild: „Fortsetzen“ setzt das zuletzt gespielte Spiel fort, „Spielen“ wählt die Spielart.
      // Im Fenster der Spielart (this.pmode): eigenes „Fortsetzen“ und „Neues Spiel“.
      case 'tcont': { const s = loadGame(); if (s) this.startGame(s, true); else this.showTitle(false); break; }
      case 'pcont': { const s = loadGame(this.pmode); if (s) this.startGame(s, true); else this.showTitle(false); break; }
      case 'tnew':
        hud.classicSetupModal();
        break;
      case 'tnewok': this.newGame(this.pmode); break;
      case 'tplay': hud.playModal(); break;
      // Lernpartie: gespeicherte fortsetzen, sonst neu beginnen
      case 'ptut': { const s = loadGame('tut'); if (s) this.startGame(s, true); else this.newGame('tut'); break; }
      // Online: Raum erstellen, beitreten, fortsetzen
      case 'ponline': this.netLeave(); this.onlineBack = 'tplay'; hud.onlineModal(this.savedInfo('online')); break;
      case 'nhost':
        this.netLeave();
        this.net = new NetPlay(this, { role: 'host' });
        hud.hostModal();
        break;
      case 'njoin': this.netLeave(); hud.joinModal(); break;
      case 'njoindo': {
        const code = cleanCode(document.querySelector('#modal input[data-code]')?.value);
        if (code.length !== CODE_LEN) { hud.netLine('Der Raumcode hat 4 Buchstaben.', 'bad'); break; }
        this.netLeave();
        this.net = new NetPlay(this, { role: 'guest', code });
        hud.joinModal(code);
        break;
      }
      case 'ncancel': this.netLeave(); hud.onlineModal(this.savedInfo('online')); break;
      case 'ncont': { const s = loadGame('online'); if (s) this.startGame(s, true); else hud.onlineModal(null); break; }
      case 'ncmap': if ([1, 2, 3].includes(+d.v) && this.net && !this.net.game) { this.settings.cmap = +d.v; saveSettings(this.settings); hud.hostModal(); } break;
      case 'netagain': this.netRematch(); break;
      case 'pclassic': this.pmode = 'classic'; hud.modeModal(this.pmode, this.savedInfo(this.pmode)); break;
      case 'pmode': hud.modeModal(this.pmode, this.savedInfo(this.pmode)); break;
      case 'tomenu': this.saveNow(); hud.closeModal(); hud.clouds(() => this.showTitle(true)); break;
      case 'menu': if (!this.busy || this.canDraw()) { this.setMode(null); hud.hideTileInfo(); hud.menuModal(); } break;
      case 'rules': hud.helpModal(); break;
      case 'medals': hud.medalsModal(); break;
      case 'settings': hud.settingsModal(); break;
      case 'update': this.updateNow(); break;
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
      case 'looknext': this.settings.look = (this.settings.look % 3) + 1; saveSettings(this.settings); this.changeLook(); break;
      // Zurück aus Regeln/Einstellungen: im Spiel zum Menü, im Startbild zum Startbild
      case 'back': if (this.screen === 'game') hud.menuModal(); else hud.closeModal(); break;
      case 'close': hud.closeModal(); break;
      case 'newgame': {
        if (this.net) { this.netRematch(); break; }
        const slot = slotOf(g) === 'tut' ? 'classic' : slotOf(g); // nach der Lernpartie: ein richtiges Spiel
        this.pmode = slot;
        this.newGame(slot);
        break;
      }
      case 'herald':
        if (this.lastHerald && !hud.heraldOpen() && !this.busy) hud.herald(this.lastHerald);
        break;
      case 'dnext': hud.dnext?.(); break;
    }
  }

  // ---------- Lernpartie ----------
  // Nach jeder Änderung prüfen, ob der Herold etwas Neues erklären soll (siehe src/ui/coach.js)
  coachSoon() {
    clearTimeout(this.coachT);
    this.coachT = setTimeout(() => this.coach(), 500);
  }
  coach() {
    const g = this.g, hud = this.hud;
    if (!g.tut || this.screen !== 'game' || this.busy || this.mode || this.botRunning || g.winner !== null) return;
    if (hud.heraldOpen() || hud.modalOpen() || hud.overlayOpen()) { this.coachSoon(); return; }
    if (g.current !== 0 || this.viewIdx !== 0 || g.players[0].picks.length || g.pendingLand.length || g.scoutPick) return;
    const step = nextCoach(g);
    if (!step) return;
    g.tut.done.push(step.id);
    this.busy = true;
    this.hud.update();
    hud.herald(step.pages(g).map(p => ({ kind: 'tipp', icon: 'lehrer', ...p })), () => {
      hud.coachGlow(null);
      this.busy = false;
      this.refresh();
    });
  }

  // ---------- Rückgängig ----------
  // Vor jedem eigenen Schritt (Bauen, Landschaft legen, Bank, Kartentausch, Zug beenden) merkt sich das Spiel
  // den Stand. Was etwas Neues aufdeckt (neue Landschaften, Karten aus dem Stapel, Würfel, Aktionskarten,
  // Handel mit dem Mitspieler), lässt sich nicht zurücknehmen und löscht die Liste.
  pushUndo() {
    this.undo.push(JSON.stringify(this.g));
    if (this.undo.length > 30) this.undo.shift();
  }
  clearUndo() { this.undo = []; }
  canUndo() {
    const g = this.g;
    return this.screen === 'game' && this.undo.length > 0 && ['action', 'draw'].includes(g.phase) && this.viewIdx === g.current
      && !g.scoutPick && !g.players[g.current].picks.length && g.winner === null && !this.busy && !g.offer && this.myTurn() && !G.isBot(g, g.current);
  }
  doUndo() {
    if (!this.canUndo()) return;
    const g = this.g, snap = JSON.parse(this.undo.pop());
    // Den Spielstand an Ort und Stelle ersetzen (online zeigt die Verbindung auf genau dieses Objekt)
    const online = g.online, tut = g.tut;
    for (const k of Object.keys(g)) delete g[k];
    Object.assign(g, snap);
    if (online) g.online = { ...snap.online, seq: online.seq };
    if (tut) g.tut = tut; // was der Herold schon erklärt hat, bleibt erklärt
    this.mode = null; this.targets = []; this.hud.tip = null;
    this.hud.closeModal();
    this.hud.clearFlying();
    this.sfx.play('undo');
    this.hud.toast('Rückgängig gemacht.');
    this.refresh();
    if (g.pendingLand.length) this.placePendingLands();
  }

  // ---------- Handel mit dem Mitspieler ----------
  // Angebot machen. Der Computer antwortet sofort, online antwortet das andere Gerät,
  // am selben iPad wird das Gerät kurz weitergegeben (die eigenen Handkarten sind dann verdeckt).
  dealOffer() {
    const g = this.g, hud = this.hud, d = hud.trade;
    if (!this.canAct() || !G.makeOffer(g, d.dgive, d.dget)) { hud.toast('Das Angebot geht so nicht.'); return; }
    hud.trade = { ...d, dgive: {}, dget: {} };
    this.clearUndo(); // am Handel ist der andere beteiligt: nicht zurückzunehmen
    const op = 1 - g.current;
    if (G.isBot(g, op)) {
      const a = botAnswer(g, g.offer);
      const res = G.answerOffer(g, a.yes);
      this.sfx.play(res.done ? 'coin' : 'nope');
      this.refresh();
      hud.dealResultModal(res, a.say);
      return;
    }
    if (this.net) { this.refresh(); hud.offerWaitModal(); this.sfx.play('card'); return; }
    this.dealView = true; this.busy = true;
    hud.closeModal();
    this.refresh();
    hud.handoff(op, g.players[op].name, () => { hud.hideOverlay(); hud.offerModal(); }, {
      title: `Ein Angebot für ${g.players[op].name}`, hint: `${g.players[g.current].name} möchte handeln. Gerät weitergeben und tippen`,
    });
  }

  dealAnswer(yes) {
    const g = this.g, hud = this.hud, o = g.offer;
    if (!o) return;
    hud.closeModal();
    // Online: Die Antwort geht an das Gerät des Spielers am Zug, dort wird getauscht
    if (this.net) {
      if (o.from === this.net.seat) return;
      this.net.answer(o.n, yes);
      hud.toast(yes ? 'Du bist einverstanden. Der Tausch wird gleich gemacht.' : 'Du lehnst das Angebot ab.');
      return;
    }
    const res = G.answerOffer(g, yes);
    this.refresh();
    const a = o.from;
    hud.handoff(a, g.players[a].name, () => {
      hud.hideOverlay();
      this.dealView = false; this.busy = false;
      this.refresh();
      this.sfx.play(res.done ? 'coin' : 'nope');
      hud.dealResultModal(res);
    }, { title: `Zurück an ${g.players[a].name}`, hint: 'Gerät zurückgeben und tippen' });
  }

  // Online: Das andere Gerät hat auf das Angebot geantwortet
  netAnswer(m) {
    const g = this.g;
    if (!this.netMine() || !g.offer || g.offer.n !== m.n) return;
    const res = G.answerOffer(g, !!m.yes);
    this.sfx.play(res.done ? 'coin' : 'nope');
    this.refresh();
    this.hud.dealResultModal(res);
  }

  // ---------- Bauen ----------
  chooseBuild(mode) {
    const g = this.g, hud = this.hud;
    if (this.net && !this.myTurn() && !this.busy) { hud.toast(this.net.synced ? `${g.players[g.current].name} ist am Zug.` : 'Warte auf den Abgleich mit dem anderen Gerät.'); return; }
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
    if (same || (!this.mode && mode.kind !== 'card' && hud.tip === mode.kind)) { hud.tip = null; this.sfx.play('drop'); this.setMode(null); return; }
    if (mode.kind !== 'card' && mode.kind !== 'clear' && !me.stacks[mode.kind]) {
      hud.tip = mode.kind; this.setMode(null);
      hud.toast(`Du hast keine ${BUILD_NAME[mode.kind]} mehr im Vorrat.`);
      return;
    }
    if (!G.canAfford(me, G.costOf(g, g.current, mode))) {
      if (mode.kind === 'card') { hud.tip = null; this.setMode(null); }
      else { hud.tip = mode.kind; this.setMode(null); }
      hud.toast('Dir fehlen Rohstoffe dafür.');
      hud.refuse(mode.kind === 'card' ? `#hand [data-idx="${mode.idx}"]` : `#buildbar [data-kind="${mode.kind}"]`);
      this.sfx.play('nope');
      return;
    }
    hud.tip = null;
    this.sfx.play('lift');
    this.setMode(mode);
    // Im großen Tal liegen die Rodungsplätze oft außerhalb des Bildes: ganz herauszoomen
    if (mode.kind === 'clear' && this.mode) this.cam.to(this.zoomMin(), this.zoom.x, this.zoom.y);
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
        const col = mode.kind === 'card' && G.cardOf(g, g.current, mode.idx).color;
        hud.toast(keepRoad ? 'Das letzte freie Feld bleibt für deine nächste <b>Straße</b>. Baue zuerst eine Straße.'
          : mode.kind === 'card'
          ? (col === 'red' ? 'Rote Karten kommen an eine <b>Stadt</b> oder <b>Burg</b>. Baue zuerst eine Stadt.'
            : col === 'violet' ? 'Burgausbauten kommen nur an eine <b>Burg</b>. Baue zuerst eine Burg.'
            : 'Kein freier Platz. Eine Siedlung hat 2 Plätze, eine Stadt 4, eine Burg 6.')
          : mode.kind === 'city' ? 'Du hast keine Siedlung, die du ausbauen kannst.'
          : mode.kind === 'castle' ? 'Du hast keine Stadt, die du zur Burg ausbauen kannst.'
          : mode.kind === 'clear' ? 'Kein Waldstück, das du gerade roden kannst.'
          : mode.kind === 'settlement' ? 'Kein Bauplatz. Eine Siedlung braucht eine Straße und Abstand zu anderen Orten.'
          : 'Hier ist kein Platz für eine Straße.');
        this.mode = null;
      }
    }
    this.refresh();
  }

  // dragged: Karte oder Bau wurde hierher gezogen (dann fliegt die Karte nicht noch einmal)
  onTile(x, y, mouse = false, dragged = false) {
    const g = this.g, hud = this.hud;
    if (this.screen === 'hof') { if (!this.busy) this.hof.onTile(x, y); return; }
    if (this.busy) return;
    if (!this.mode) {
      // Antippen zeigt das Info-Fenster, nochmal Antippen schließt es (mit der Maus bleibt es offen)
      if (hud.tileAt === G.key(x, y) && !mouse) hud.hideTileInfo();
      else if (this.canInspect()) hud.tileInfo(x, y);
      return;
    }
    if (!this.targets.some(([a, b]) => a === x && b === y)) { this.wrongTile([x, y], 'Tippe auf ein leuchtendes Feld.'); return; }
    if (this.mode.kind === 'stars') {
      const sid = g.players[g.current].hand[this.mode.idx];
      const r = G.playAction(g, g.current, this.mode.idx, [x, y]);
      this.mode = null; this.targets = [];
      if (r.ok) this.clearUndo();
      if (!r.ok) { hud.toast(r.msg); this.refresh(); return; }
      this.netLog({ t: 'action', id: sid });
      this.refresh();
      this.sfx.play('find');
      this.world.sparkle(x, y);
      hud.toast(r.msg);
      return;
    }
    const kind = this.mode.kind;
    const cardName = kind === 'card' ? G.cardOf(g, g.current, this.mode.idx).name : null;
    const cardId = kind === 'card' ? g.players[g.current].hand[this.mode.idx] : null;
    this.pushUndo();
    const me = g.players[g.current], stock = this.stocks(me), vp = G.scoreOf(g, g.current);
    const cardEl = kind === 'card' && !dragged ? hud.root.querySelector('#hand .card.sel') : null;
    const r = G.build(g, g.current, this.mode, x, y);
    if (!r.ok) { this.undo.pop(); this.wrongTile([x, y], r.msg); return; }
    // Neue Landschaften und Funde sind aufgedeckt: das lässt sich nicht mehr zurücknehmen
    if (kind === 'settlement' || kind === 'clear') this.clearUndo();
    if (kind !== 'land') this.netLog({ t: 'build', kind, id: cardId, x, y, found: r.found ? { title: r.found.title } : undefined });
    const k = G.key(x, y);
    const cell = g.players[g.current].grid[k];
    this.mode = null;
    this.targets = [];
    if (kind === 'clear') { this.sfx.play('find'); this.showFind(r.found); return; }
    if (!g.scoutPick) this.placePendingLands(false);
    // Bezahlte Rohstoffe fliegen von den Landschaften zur Baustelle, eine Karte aus der Hand. Dann setzt sich das Gebäude.
    const to = hud.tileSpot(x, y);
    let wait = this.payFx(stock, me, to);
    if (cardEl && !calm()) { const ms = this.settings.fast ? 180 : 270; hud.flyCard(cardEl, to, ms); wait = Math.max(wait, ms - 40); }
    this.refresh({ hide: k });
    this.placeFx(k, cell, { wait, sound: { road: 'road', city: 'city', castle: 'castle', land: 'land' }[kind] || 'build', cheer: G.scoreOf(g, g.current) > vp });
    // Neuer Siegpunkt: Eine Krone fliegt nach oben links
    if (G.scoreOf(g, g.current) > vp) hud.fly(ic('krone'), to, hud.spot(hud.$('vpicon')), { delay: wait + 260, ms: 520, arc: 30, size: 1.3, done: () => { bump(hud.$('vpicon')); bump(hud.$('vptext')); this.sfx.play('collect', { step: 5 }); } });
    if (kind === 'settlement' && g.scoutPick) {
      hud.toast('Neue Siedlung! Dein Kundschafter zeigt dir die Landschaften.');
      setTimeout(() => { if (this.g === g && g.scoutPick) hud.scoutModal(); }, wait + 480);
    } else if (kind === 'settlement') hud.toast(g.pendingLand.length ? 'Neue Siedlung! Lege jetzt die neuen Landschaften daneben.' : 'Neue Siedlung! (Es gibt keine neuen Landschaften mehr.)');
    if (kind === 'city') hud.toast('Aus der Siedlung wird eine Stadt!');
    if (kind === 'castle') { hud.toast('Aus der Stadt wird eine Burg!'); hud.flash('rgba(200,160,255,0.35)'); }
    this.announceTitles();
    if (kind === 'card') hud.toast(`${cardName} ist gebaut.`);
    this.checkWinner();
  }

  // Wie viel auf jeder Landschaft liegt (um nach dem Bauen zu sehen, woher bezahlt wurde)
  stocks(p) { return Object.entries(p.grid).filter(([, c]) => c.type === 'land').map(([k, c]) => [k, c.stock]); }
  // Rohstoffe fliegen zur Baustelle. Gibt zurück, wie lange (ms) das dauert.
  payFx(before, p, to) {
    if (calm() || this.viewIdx !== this.g.current) return 0;
    const paid = before.filter(([k, n]) => p.grid[k] && p.grid[k].stock < n), ms = this.settings.fast ? 170 : 250, gap = 30;
    paid.slice(0, 8).forEach(([k], i) => this.hud.fly(ic(p.grid[k].res), this.hud.tileSpot(...k.split(',').map(Number)), to, { ms, delay: i * gap, arc: 10, done: () => this.sfx.play('tick', { step: i }) }));
    return paid.length ? ms + (Math.min(8, paid.length) - 1) * gap - 30 : 0;
  }
  // Neues Feld erscheint: Straße mit Staub, alles andere fällt ein kleines Stück und federt. Der Klang kommt bei der Landung.
  placeFx(k, cell, { wait = 0, sound, cheer = false } = {}) {
    this.world.popCell(k, cell, { wait, cheer });
    if (sound) this.sfx.play(sound, { delay: (wait + 95) / 1000 });
  }

  // Wachsendes Tal: Was lag im gerodeten Gebiet?
  showFind(f) {
    const g = this.g, hud = this.hud;
    this.busy = true;
    this.refresh();
    const [bx, by] = f.block.split(',').map(Number);
    for (let j = 0; j < G.BLOCK; j++) for (let i = 0; i < G.BLOCK; i++) {
      const p = this.world.cellPos(bx * G.BLOCK + i, by * G.BLOCK + j);
      if ((i + j) % 2 === 0) this.world.dust(p.x + 12, p.y + 14, '#6a9a3a', 4);
    }
    if (f.cell) setTimeout(() => this.world.sparkle(...f.cell), 300);
    const lines = [];
    if (f.find === 'lager') lines.push(f.beaten ? 'Deine Ritter sind stark genug und vertreiben sie sofort!' : 'Sobald du Ritterstärke 3 hast, vertreibst du sie.');
    if (f.lane) lines.push('Die Holzfäller haben einen Weg hinein angelegt.');
    if (f.find !== 'lager' || f.beaten) lines.push('Dein Vorrat wächst: +2 Straßen, +1 Siedlung.');
    hud.herald([{ kind: f.find === 'lager' ? 'raeuber' : 'fund', icon: FIND_ICON[f.find], title: f.title, text: f.text, lines }], () => {
      this.busy = false;
      this.refresh();
      this.announceTitles();
      this.checkWinner();
      if (g.winner === null) this.runPicks();
    });
  }

  // Neue Titel im wachsenden Tal verkünden
  announceTitles() {
    const g = this.g;
    while (g.newTitles?.length) {
      const t = g.newTitles.shift(), T = G.titleById(t.id);
      const who = G.isSolo(g) ? 'dich' : t.who === 'both' ? 'beide' : g.players[t.who].name;
      this.hud.toast(`${ic(T.icon)} Titel <b>${T.name}</b> für ${who} (+1 Ruhm)`);
    }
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
    const aid = me.hand[idx];
    const r = G.playAction(g, g.current, idx);
    if (!r.ok) { hud.toast(r.msg); return; }
    this.clearUndo();
    this.netLog({ t: 'action', id: aid });
    this.sfx.play(c.action === 'fire' ? 'fire' : c.action === 'raid' || c.action === 'duel' ? 'sword' : 'card');
    hud.flash(c.action === 'fire' ? 'rgba(240,110,40,0.4)' : c.action === 'raid' || c.action === 'duel' ? 'rgba(200,40,30,0.3)' : 'rgba(255,226,122,0.35)');
    if (c.action === 'raid' || c.action === 'duel') hud.shake(false);
    this.refresh();
    if (r.roll) {
      // Würfelkarten: Der Herold verkündet den Wurf, danach geht es mit der Auswahl weiter
      const icon = { fire: 'kampf', raid: 'raeuber', duel: 'schwert' }[c.action];
      this.busy = true;
      hud.herald([{ kind: 'karte', icon, title: c.name, text: r.msg, lines: [] }], () => { this.busy = false; this.refresh(); this.checkWinner(); if (g.winner === null) this.runPicks(); });
      return;
    }
    if (r.msg) hud.toast(r.msg);
    this.runPicks();
  }

  // Offene Auswahlen des Spielers am Zug nacheinander abfragen
  runPicks() {
    const g = this.g, hud = this.hud;
    // Online wählt jeder nur in seinem eigenen Zug
    if (!this.myTurn()) { hud.closeModal(); this.refresh(); if (this.net) this.netSettle(); return; }
    const o = G.pickOptions(g, g.current);
    if (!o) {
      hud.closeModal();
      if (g.winner !== null) return this.checkWinner();
      // Stapel durchsucht: weiter nachziehen oder den Zug beenden
      if (g.phase === 'draw' && this.viewIdx === g.current && !this.busy) return this.afterDraw();
      this.refresh();
      return;
    }
    if (!o.options.length) {
      hud.toast(o.kind === 'spy' ? 'Der Spion findet keine Karte.' : o.kind === 'steal' ? `${o.why}: Es gibt nichts zu holen.`
        : o.kind === 'give' ? `${o.why}: Du kannst nichts zurückgeben.`
        : o.kind === 'unbuild' ? `${o.why}: Es gibt keine passende Karte mehr.`
        : o.kind === 'discard' ? `${o.why}: ${g.players[1 - g.current].name} hat keine Handkarten mehr.`
        : o.kind === 'search' || o.kind === 'master' ? `${o.why}: Der Stapel ist leer.`
        : o.kind === 'lose' ? `${o.why}: Du hast nichts abzugeben.`
        : o.kind === 'card' ? `${o.why}: Die Auslage ist leer.` : o.kind === 'gift' ? 'Du hast keine Handkarte für den Boten.' : `${o.why}: Deine Landschaften sind schon voll.`);
      G.skipPick(g, g.current);
      return this.runPicks();
    }
    this.clearUndo();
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
    if (g.winner !== null && !this.winShownFor?.has(g) && !(g.online && this.netWinGid === g.online.gid)) {
      (this.winShownFor ||= new WeakSet()).add(g);
      if (g.online) this.netWinGid = g.online.gid;
      this.mode = null; this.targets = [];
      this.refresh();
      // Erfolge auf diesem Gerät (nicht im Testmodus)
      let medals = [];
      if (!(this.settings.test && !this.net)) { const rec = loadRecords(); medals = checkMedals(g, rec, this.net ? this.net.seat : null); saveRecords(rec); }
      setTimeout(() => this.hud.winner(g.winner, g.players[g.winner]?.name, medals), 700);
    }
  }

  // ---------- Ablauf eines Zuges ----------
  beginTurn() {
    const g = this.g, hud = this.hud;
    this.clearUndo();
    if (G.isBot(g, g.current)) { this.botTurn(); return; }
    // Online: Ist der andere am Zug, schaut dieses Gerät nur zu
    if (this.net && !this.netMine()) { this.netSettle(); return; }
    if (this.net) this.netActive = true;
    this.viewIdx = g.current;
    this.mode = null; this.targets = []; hud.tip = null;
    this.busy = true;
    this.refresh();
    const go = () => hud.dayAnim(G.showDays(g) ? g.day + 1 : null, () => {
      // Online: Was der andere in seinem Zug getan hat, erzählt der Herold zuerst
      let netLog = null;
      if (this.net) { netLog = g.online.log || []; g.online.log = []; }
      const r = G.startTurn(g);
      if (g.tut && r.ev.type === 'raeuber' && r.ev.lines.length) g.tut.sawRobber = true;
      if (this.net) { g.online.day = { n: g.day, by: g.current, r }; this.netShownDay = g.day; }
      this.refresh();
      this.showDay(r, { netLog: g.day > 1 ? netLog : null });
    });
    if (this.solo()) go(); else hud.handoff(g.current, g.players[g.current].name, go);
  }

  // Zug des Computers: Er spielt den ganzen Zug auf einmal, danach sieht man, was er gebaut hat
  // (Einstellung „Computer-Züge zeigen“: in seinem Fürstentum, ein Bau nach dem anderen).
  botTurn() {
    const g = this.g, hud = this.hud, i = g.current, show = this.settings.showBot;
    this.mode = null; this.targets = []; hud.tip = null;
    this.busy = true;
    this.botRunning = g.players[i].name;
    this.viewIdx = show ? i : 0;
    this.refresh();
    hud.dayAnim(G.showDays(g) ? g.day + 1 : null, () => {
      const log = [];
      hud.thinking(g.players[i].name, G.botLevel(g));
      const r = playTurn(g, { log });
      if (g.tut && r.ev.type === 'raeuber' && r.ev.lines.length) g.tut.sawRobber = true;
      const steps = show ? log.filter(e => e.t === 'build' || e.t === 'land') : [];
      this.refresh(steps.length ? { hide: G.key(steps[0].x, steps[0].y) } : {});
      const gap = this.settings.fast ? 260 : 450;
      steps.forEach((e, k) => setTimeout(() => {
        const key = G.key(e.x, e.y), c = g.players[i].grid[key];
        if (k) this.refresh({ hide: c ? key : null });
        const p = this.world.cellPos(e.x, e.y);
        if (!c) return;
        if (e.kind === 'clear') { this.world.sparkle(e.x, e.y); this.world.dust(p.x + 12, p.y + 14, '#6a9a3a', 12); this.sfx.play('find'); }
        else this.placeFx(key, c, { sound: ['road', 'land', 'city', 'castle'].includes(c.type) ? c.type : 'build' });
      }, k * gap));
      setTimeout(() => {
        hud.thinking(null);
        this.refresh();
        this.showDay(r, { viewer: 0, bot: log, done: () => {
          this.botRunning = null;
          if (g.winner !== null) { this.checkWinner(); return; }
          if (this.viewIdx !== g.current) hud.clouds(() => { this.viewIdx = g.current; this.refresh(); }, () => this.beginTurn());
          else this.beginTurn();
        } });
      }, steps.length * gap + 300);
    });
  }

  // Was der Computer in seinem Zug gemacht hat, in Sätzen für den Herold
  botSummary(log, name) {
    const g = this.g, out = [];
    const count = (t, f = () => true) => log.filter(e => e.t === t && f(e)).length;
    const n = k => count('build', e => e.kind === k);
    const plural = (k, a, b) => (k === 1 ? `eine ${a}` : `${k} ${b}`);
    if (n('castle')) out.push(`baut ${n('castle') === 1 ? 'eine Burg' : `${n('castle')} Burgen`}`);
    if (n('city')) out.push(`baut ${plural(n('city'), 'Stadt', 'Städte')}`);
    if (n('settlement')) out.push(`gründet ${plural(n('settlement'), 'Siedlung', 'Siedlungen')}`);
    if (n('road')) out.push(`baut ${plural(n('road'), 'Straße', 'Straßen')}`);
    const cards = log.filter(e => e.t === 'build' && e.kind === 'card').map(e => `<b>${CARDS[e.id].name}</b>`);
    if (cards.length) out.push(`baut ${cards.join(', ')}`);
    log.filter(e => e.t === 'build' && e.kind === 'clear').forEach(e => out.push(`rodet ein Waldstück (${e.found.title})`));
    log.filter(e => e.t === 'action').forEach(e => out.push(`spielt <b>${CARDS[e.id].name}</b>${ACTION_NOTE[CARDS[e.id].action] || ''}`));
    if (count('trade')) out.push(`handelt ${count('trade') === 1 ? 'einmal' : `${count('trade')}-mal`} mit der Bank`);
    if (count('swap')) out.push('tauscht eine Karte mit der Auslage');
    if (count('search')) out.push('durchsucht den Stapel nach einer Karte');
    if (!out.length) return [`${name} spart und baut heute nichts.`];
    return out.map(t => `${name} ${t}.`);
  }

  eventFx(type) {
    const hud = this.hud;
    if (type === 'raeuber') { hud.shake(true); hud.flash('rgba(200,40,30,0.45)'); }
    else if (type === 'sonne') hud.flash('rgba(255,236,160,0.55)');
    else if (type === 'handel') hud.flash('rgba(240,200,110,0.45)');
    else if (type === 'turnier') hud.shake(false);
    else hud.flash('rgba(200,224,255,0.45)');
  }

  // Herold: Jahreszeit, Ereignis, Ernte, dann Erntefest, Drache, Räuberlager;
  // nach einem Zug des Computers zuletzt, was er getan hat.
  // o.viewer: wer „Du“ ist, o.bot: Protokoll des Computer-Zugs, o.done: danach
  showDay(r, o = {}) {
    const g = this.g, hud = this.hud;
    const me = o.viewer ?? this.viewer();
    const ernte = i => {
      const got = r.produced.filter(x => x.p === i);
      if (!got.length) return '<span class="none">heute keine Ernte</span>';
      return got.map(x => (x.frozen ? slot(x.res, 'ruht', 'full') : x.gained > 0 ? slot(x.res, `+${x.gained}`) : slot(x.res, 'voll', 'full'))).join('');
    };
    const frozen = r.produced.some(x => x.frozen);
    const seasonFx = ['rgba(255,190,220,0.5)', 'rgba(255,236,160,0.55)', 'rgba(240,150,60,0.45)', 'rgba(230,240,255,0.7)'];
    const evPage = { kind: r.ev.type, icon: r.ev.icon, title: r.ev.title, text: r.ev.text, lines: r.ev.lines, onShow: () => { this.eventFx(r.ev.type); this.sfx.event(r.ev.type); } };
    const pages = [
      ...r.pre.map(p => ({ kind: 'season', icon: p.icon, title: p.title, text: p.text, lines: p.lines, onShow: () => { hud.flash(seasonFx[p.season]); this.sfx.play('season'); } })),
      // Der Räuber kommt vor der Ernte, alle anderen Ereignisse danach (r.harvestFirst)
      ...(r.harvestFirst ? [] : [evPage]),
      {
        kind: 'ernte', icon: 'getreide', title: 'Die Ernte des Tages',
        text: (r.fixed ? `Der Alchimist von ${r.fixed.by === me ? 'dir' : g.players[r.fixed.by].name} hat diese Ernte bestimmt.` : '')
          + (frozen ? ' Im Winter ruhen Äcker und Weiden (eine Burgküche hält Äcker warm).' : ''),
        html: `<div class="harvest"><div><span class="who">Du</span>${ernte(me)}</div>${G.isSolo(g) ? '' : `<div><span class="who">${g.players[1 - me].name}</span>${ernte(1 - me)}</div>`}</div>`,
        onShow: () => this.showProduction(r),
      },
      ...(r.harvestFirst ? [evPage] : []),
      ...r.notes.map(n => ({
        kind: n.type, icon: n.icon, title: n.title, text: n.text, lines: n.lines,
        onShow: n.type === 'drache' ? () => { hud.dragonFly(); hud.shake(true); hud.flash('rgba(240,90,30,0.45)'); this.sfx.play('dragon'); } : () => this.sfx.event(n.type),
      })),
    ];
    if (o.netLog) {
      const name = g.players[1 - me].name;
      pages.unshift({ kind: 'zug', icon: 'taube', title: `Der Zug von ${name}`, lines: this.botSummary(o.netLog, name) });
    }
    if (o.bot) {
      const lv = G.botLevel(g), name = g.players[1 - me].name;
      pages.push({ kind: 'bot', portrait: `bot-${lv}`, speaker: name, icon: 'bot', title: `Der Zug von ${name}`, lines: this.botSummary(o.bot, name) });
    }
    this.lastHerald = pages.map(p => ({ ...p, onShow: null }));
    hud.herald(pages, o.done || (() => {
      this.busy = false;
      this.refresh();
      this.announceTitles();
      this.checkWinner();
      if (g.winner === null) this.runPicks();
    }));
  }

  showProduction(r) {
    const mine = r.produced.filter(o => o.p === this.viewIdx && o.gained > 0);
    if (mine.length) this.sfx.play('harvest');
    mine.forEach((o, k) => {
      const p = this.toScreen(this.world.cellPos(o.x, o.y));
      this.hud.float(p.x + C * p.z / 2, p.y - 6, `+${o.gained} ${ic(o.res)}`, k * 180);
      setTimeout(() => this.world.sparkle(o.x, o.y), k * 180);
      const from = { x: p.x + C * p.z / 2, y: p.y + C * p.z / 2 }, to = this.hud.spot(this.hud.root.querySelector(`#resbar [data-res="${o.res}"] img`));
      for (let i = 0; i < Math.min(3, o.gained); i++) this.hud.fly(ic(o.res), from, to, { delay: 420 + k * 180 + i * 70, ms: 480, arc: 26, done: () => this.hud.arrive(o.res, k + i) });
    });
    this.refresh();
  }

  requestEnd() {
    const g = this.g;
    if (!this.canAct()) return;
    this.mode = null; this.targets = []; this.hud.tip = null;
    if (G.needsDraw(g)) {
      this.pushUndo();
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
    this.clearUndo();
    this.mode = null; this.targets = []; this.hud.tip = null;
    this.hud.hideTileInfo();
    this.busy = true;
    this.hud.update();
    this.hud.clouds(() => {
      const g = this.g;
      G.endTurn(g);
      // Gegen den Computer: gleich in sein Fürstentum schauen (Einstellung „Computer-Züge zeigen“)
      if (G.isBot(g, g.current) && this.settings.showBot) { this.viewIdx = g.current; this.refresh(); }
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
    if (g.winner === G.TEAM_WIN) return 'Gemeinsam geschafft!';
    if (g.winner === G.TEAM_LOST) return 'Die Unruhe war zu groß';
    if (g.winner !== null) return `${g.players[g.winner].name} hat gewonnen`;
    if (this.botRunning) return `${this.botRunning} ist am Zug`;
    if (this.net && !this.net.synced) return 'Warte auf den Abgleich';
    if (this.net && g.current !== this.net.seat) return `${me.name} ist am Zug`;
    if (this.viewIdx !== g.current) return 'Nur ansehen – tippe auf „Zurück“';
    if (g.scoutPick) return 'Wähle deine neuen Landschaften';
    if (g.pendingLand.length) return 'Lege die neue Landschaft';
    if (me.picks.length && g.phase === 'action') return 'Triff deine Auswahl';
    if (this.mode) return 'Tippe ein leuchtendes Feld';
    if (g.phase === 'draw') return 'Wähle neue Karten';
    if (g.phase !== 'action') return 'Ein neuer Tag beginnt';
    const can = k => me.stacks[k] > 0 && G.canAfford(me, G.COST[k]) && G.validTargets(g, g.current, { kind: k }).length > 0;
    if (can('castle')) return 'Baue eine Burg (+1 Punkt)';
    if (can('city')) return 'Baue eine Stadt (+1 Punkt)';
    if (can('settlement')) return me.scout ? 'Baue eine Siedlung (Kundschafter wartet)' : 'Baue eine Siedlung (+1 Punkt)';
    if (me.hand.some((id, i) => CARDS[id].color !== 'yellow' && G.canAfford(me, G.cardCost(me, id)) && G.validTargets(g, g.current, { kind: 'card', idx: i }).length)) return 'Lege eine Handkarte aus';
    if (me.hand.some((id, i) => CARDS[id].color === 'yellow' && G.canPlayAction(g, g.current, i))) return 'Spiele eine Aktionskarte';
    if (can('road')) return 'Baue eine Straße';
    if (G.rules(g).tal && G.validTargets(g, g.current, { kind: 'clear' }).length) return 'Rode ein Waldstück';
    if (G.RES.some(r => G.totals(me)[r] >= G.tradeRate(g, g.current, r))) return 'Tausche mit der Bank';
    return 'Beende deinen Zug';
  }

  // ---------- Online (zwei Geräte, Raumcode; Ablauf in src/net/netplay.js) ----------
  // Gespeicherte Online-Partie fortsetzen: wieder mit dem Raum verbinden.
  // Gespielt wird erst nach dem Abgleich mit dem anderen Gerät.
  netResume(g) {
    const seat = g.online.ids.indexOf(deviceId());
    if (seat < 0) { this.hud.toast('Diese Online-Partie gehört zu einem anderen Gerät.'); return false; }
    this.netLeave();
    this.net = new NetPlay(this, { role: seat === 0 ? 'host' : 'guest', code: g.online.code, g });
    this.netShownDay = g.online.day?.n ?? 0;
    return true;
  }

  netLeave() {
    if (!this.net) return;
    this.saveNow();
    this.net.leave();
    this.net = null;
    this.netActive = false;
    this.netStarting = false;
    this.hud.netUpdate();
  }

  // Gastgeber: Der Gast hat sich gemeldet, die Partie beginnt (Klassisch, Landschaft und Siegpunkte des Gastgebers)
  netCreateGame(guestId, guestName) {
    const s = this.settings, net = this.net;
    const g = G.createGame({ names: [cleanName(s.names[0]) || DEFAULT_NAMES[0], guestName], winVp: s.winVp, mode: 'classic', rules: { opp: 'human' }, cmap: s.cmap });
    g.online = { code: net.code, ids: [net.id, guestId], seq: 1, gid: newGid(), log: [], day: null };
    net.start(g);
    net.seen();
    this.netShownDay = 0;
    this.startGame(g, false);
  }

  // Gastgeber: Revanche im selben Raum
  netRematch() {
    const net = this.net, old = this.g;
    if (!net || net.role !== 'host' || this.screen !== 'game' || old.winner === null) return;
    const g = G.createGame({ names: old.players.map(p => p.name), winVp: old.winVp, mode: old.mode, rules: { opp: 'human' }, cmap: old.cmap });
    g.online = { ...old.online, seq: old.online.seq + 1, gid: newGid(), log: [], day: null };
    net.start(g);
    this.netShownDay = 0;
    this.startGame(g, false);
  }

  // Neuer Spielstand vom anderen Gerät
  netAdopt(g2) {
    const hud = this.hud, net = this.net;
    if (this.screen !== 'game') { if (!this.netStarting) { this.netShownDay = 0; this.startGame(g2, true); } return; }
    // Die Wolken ziehen gerade: startGame nimmt danach den neuesten Stand (net.game)
    if (this.netStarting) { if (this.screen === 'game' && this.g.online?.gid === g2.online.gid) { this.g = g2; this.refresh(); } return; }
    const old = this.g;
    if (old.online?.gid !== g2.online.gid) { this.netShownDay = 0; this.startGame(g2, true); return; } // Revanche
    const vi = this.viewIdx, before = new Set(Object.keys(old.players[vi].grid));
    // Was der andere gerade getan hat, als kurze Meldung
    if (g2.current !== net.seat && old.online.day?.n === g2.online.day?.n) {
      const name = g2.players[1 - net.seat].name;
      (g2.online.log || []).slice((old.online.log || []).length).forEach(e => hud.toast(this.botSummary([e], name)[0]));
    }
    // Ein Angebot des anderen ist erledigt (angenommen, abgelehnt oder zurückgezogen)
    if (old.offer && !g2.offer && old.offer.from !== net.seat) {
      const lo = g2.lastOffer, name = g2.players[old.offer.from].name;
      if (lo && lo.n === old.offer.n) { if (lo.done) { hud.toast(`Handel mit ${name} abgeschlossen.`); this.sfx.play('coin'); } else if (lo.yes) hud.toast('Der Tausch ging nicht mehr.'); }
      else hud.toast(`${name} hat das Angebot zurückgezogen.`);
      if (this.offerShown === old.offer.n) hud.closeModal();
    }
    this.g = g2;
    if (g2.current === net.seat) { this.netActive = false; hud.closeModal(); }
    this.mode = null; this.targets = [];
    // Neues im angesehenen Fürstentum erscheint mit einer kleinen Bewegung
    const grid = g2.players[vi].grid, added = Object.keys(grid).filter(k => !before.has(k));
    const pop = added.find(k => grid[k].type !== 'road' && grid[k].type !== 'land');
    this.refresh(pop ? { hide: pop } : {});
    if (pop) this.placeFx(pop, grid[pop], { sound: 'build' });
    added.filter(k => grid[k].type === 'road').forEach(k => { const [x, y] = k.split(',').map(Number), p = this.world.cellPos(x, y); this.world.dust(p.x + 12, p.y + 14, '#f4e0b0', 10); });
    if (hud.tileAt) hud.hideTileInfo();
    this.netSettle();
  }

  // Was als Nächstes passiert: Herold für den Tag des anderen, eigener Zug oder Zuschauen
  netSettle() {
    const net = this.net, hud = this.hud, g = this.g;
    if (!net || this.screen !== 'game' || this.netStarting || g !== net.game) return;
    hud.netUpdate();
    if (hud.heraldOpen()) return;
    if (!net.synced) { this.netWait(); return; }
    const d = g.online.day;
    if (d && d.by !== net.seat && d.n !== this.netShownDay && d.r) {
      // Der neue Tag des anderen: Ereignis und Ernte treffen beide
      this.netShownDay = d.n;
      this.busy = true;
      this.refresh();
      this.showDay(d.r, { viewer: net.seat, done: () => { this.busy = false; this.refresh(); this.netSettle(); } });
      return;
    }
    if (g.winner !== null) { this.busy = false; this.refresh(); this.checkWinner(); return; }
    // Der andere bietet einen Handel an: hier Ja oder Nein sagen
    if (g.offer && g.offer.from !== net.seat) {
      if (this.offerShown !== g.offer.n) { this.offerShown = g.offer.n; this.netWait(); hud.offerModal(); this.sfx.play('card'); }
      return;
    }
    if (this.netMine()) { if (!this.netActive) this.resume(); }
    else this.netWait();
  }

  // Der andere ist am Zug (oder die Verbindung wird erst abgeglichen): zuschauen
  netWait() {
    this.netActive = false;
    this.mode = null; this.targets = []; this.hud.tip = null;
    this.busy = false;
    this.hud.hideOverlay();
    if (![0, 1].includes(this.viewIdx)) this.viewIdx = this.net.seat;
    this.refresh();
  }

  // Verbindung hat sich geändert (st: neuer Zustand, was: vorheriger)
  netChanged(st, was) {
    const net = this.net, hud = this.hud;
    if (!net) return;
    hud.netUpdate();
    if (this.screen !== 'game') { hud.netLobbyUpdate(); return; }
    if (st === 'lost' && was === 'ok') hud.toast(`Die Verbindung zu ${net.peerName} ist unterbrochen.`);
    if (st === 'ok' && was === 'lost') hud.toast(`${net.peerName} ist wieder da.`);
    if (st) this.refresh();
  }

  netFull() {
    this.netLeave();
    this.hud.joinModal(null, 'In diesem Raum spielen schon zwei. Stimmt der Code?');
  }

  netPeerLeft() {
    if (this.screen === 'game') this.hud.toast(`${this.net.peerName} hat die Partie verlassen. Sie bleibt gespeichert.`);
  }

  // Was im eigenen Zug passiert ist, für den Herold des anderen (wie beim Computer-Gegner)
  netLog(e) {
    if (this.net && this.g.online) (this.g.online.log ||= []).push(e);
  }

  // slot: 'classic' oder 'tut' (Lernpartie)
  newGame(slot = 'classic') {
    clearGame(slot);
    const s = this.settings;
    if (slot === 'tut') {
      // Lernpartie: Klassisch gegen Müllerin Grete, 10 Siegpunkte, mit Erklärungen des Herolds
      const g = G.createGame({ names: [...s.names], winVp: 10, mode: 'classic', rules: { opp: 'easy' }, cmap: s.cmap });
      g.tut = { done: [] };
      this.startGame(g, false);
      return;
    }
    const rules = { opp: s.classicOpp === 'online' ? 'human' : s.classicOpp };
    this.startGame(G.createGame({ names: [...s.names], winVp: s.winVp, mode: 'classic', rules, cmap: s.cmap }), false);
  }
}
