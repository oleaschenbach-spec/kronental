// Bedienoberfläche aus Holz (HTML über der Pixel-Welt, in logischen Pixeln).
import { morph, morphNumbers, forget, move, bump, refuse, setupPress, calm, SPRING, OUT } from './feel.js';
import * as G from '../logic/game.js';
import { CARDS, COLOR_NAME, DECK, CASTLE_DECK } from '../data/cards.js';
import {
  iconUrl, clockUrl, handUrl, roundButtonUrl, cardArtUrl, crestUrl, portraitUrl,
  buildIconUrl, cardBackUrl, sunUrl, moonUrl, logoArt, titleCrownUrl, ribbonUrl, plankUrl,
  cornerUrl, woodUrl, sparkUrl, textWidth, titleWidth, RIBBON_TAIL,
  cardFrameUrl, plaqueUrl, pennantUrl, feltUrl,
  cmapPreviewUrl, lookPreviewUrl, cloudPreviewUrl, dragonHeadUrl, pigeonUrl, url,
} from './uiart.js';
import { cleanCode, CODE_LEN } from '../net/online.js';
import { dragonBig, dragonShadow } from '../pixel/extra.js';
import { kindOf, C } from '../render/world.js';
import { CMAP_NAMES, CMAP_TEXT } from '../render/classicmaps.js';
import { artVersion } from '../pixel/sprites.js';
import { CWALL_NAMES } from '../pixel/clouds.js';
import { MEDALS, medalById } from '../data/medals.js';
import { loadRecords } from '../settings.js';
import { versionText } from '../update.js';
import { LOOKS } from '../pixel/look.js';

export const img = (src, cls = '') => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
export const ic = (name, cls = '') => img(iconUrl(name), cls);
export const medal = name => img(roundButtonUrl(name), 'medal');
// Rotes Stoffband als Überschrift eines Fensters (genau so breit wie der Text)
export const head = (text, icon) => {
  const w = titleWidth(text, 9) + (icon ? 13 : 0) + 20;
  return `<div class="mhead"><div class="rib" style="width:${w + 2 * RIBBON_TAIL + 2}px;background-image:url(${ribbonUrl(w)})">${icon ? ic(icon) : ''}<span>${text}</span></div></div>`;
};
// Knopf als Holzbrett (kind: 'wood' oder 'royal' = blau mit Goldrand)
export const plankBtn = (act, w, h, kind, inner, seed = 1, cls = '') =>
  `<button class="pbtn ${kind} ${cls}" data-act="${act}" style="width:${w}px;height:${h}px;background-image:url(${plankUrl(w, h, kind, seed)})">${inner}</button>`;
export const slot = (r, n, cls = '') => `<span class="slot ${cls}">${ic(r)}<b>${n}</b></span>`;
const costSlots = (cost, have) => Object.entries(cost).map(([r, n]) => slot(r, n, have && have[r] < n ? 'miss' : '')).join('');

// ---------- Karten ----------
// Kartendesign „Wappen“: Kartenfarbe mit Goldrahmen, Bild im Medaillon, Werte auf Wimpeln
export const CARD_W = 68, CARD_H = 108;
// Bildversionen der Objekte auf den Karten (zum Vergleichen in der Kartenübersicht)
const ART_VERSIONS = [1, 2, 3];
const ART_NOTE = { 1: 'wie bisher', 2: 'andere Bauweise', 3: 'mit Leuten und Tieren' };

// Abzeichen auf dem Kartenbild: was die Karte bringt (Siegpunkte, Stärke, Turnier, Handel, Handkarten, Verdoppler, Schutz)
function badgeList(c) {
  const b = [];
  if (c.vp) b.push(['krone', c.vp, 'vp', 'Siegpunkte']);
  if (c.strength) b.push(['schwert', c.strength, 'str', 'Ritterstärke']);
  if (c.tourney) b.push(['turnier', c.tourney, 'tou', 'Turnierpunkte']);
  if (c.trade) b.push(['handel', c.trade, 'hp', 'Handelspunkte']);
  if (c.hand) b.push(['karte', `+${c.hand}`, 'hand', 'Handkarten']);
  if (c.boost) b.push([c.boost, '×2', 'boost', 'doppelte Ernte']);
  if (c.fleet) b.push([c.fleet, '2:1', 'boost', 'Handel']);
  if (c.mint) b.push(['gold', '1:1', 'boost', 'Handel']);
  if (c.protect || c.plague || c.church || c.guard) b.push(['schild', '', 'shield', 'Schutz']);
  return b;
}
function badges(c) {
  return badgeList(c).map(([i, n, k, t]) =>
    `<span class="bdg ${k}" title="${t}" style="background-image:url(${pennantUrl(c.color)})">${ic(i)}${n !== '' ? `<b>${n}</b>` : ''}</span>`).join('');
}
// Schriftgröße für den Kartennamen, damit er in die Kopfzeile passt
const nameSize = (name, room) => [7, 6].find(sz => textWidth(name, sz) <= room) || 5;
// Eine Karte. o.cost: Kosten für diesen Spieler, o.have: Rohstoffe (fehlende werden rot),
// o.attrs: data-act usw., o.tag: 'button' (antippbar) oder 'div', o.cls: weitere Klassen,
// o.art: Bildversion erzwingen (1–3, sonst die gewählte)
export function cardFace(id, o = {}) {
  const c = CARDS[id], tag = o.tag || 'button', cost = o.cost || c.cost;
  const kind = kindOf({ type: 'building', id });
  const city = c.color === 'red' ? ic('stadt', 'ctype') : c.color === 'violet' ? ic('burg', 'ctype') : '';
  const costHtml = `<div class="ccost">${Object.keys(cost).length ? costSlots(cost, o.have) : '<span class="free">kostenlos</span>'}</div>`;
  return `<${tag} class="card d-c ${c.color} ${o.cls || ''}" ${o.attrs || ''} style="background-image:url(${cardFrameUrl(c.color, CARD_W, CARD_H)})">
    <div class="cart">${img(cardArtUrl(kind, 60, 42, 'c', o.art))}<div class="bdgs">${badges(c)}</div></div>
    <div class="cname" style="font-size:${nameSize(c.name, c.color === 'red' || c.color === 'violet' ? 46 : 54)}px;background-image:url(${plaqueUrl(62)})">${city}<span>${c.name}</span></div>
    <div class="ctext">${c.text}</div>${costHtml}
  </${tag}>`;
}

// Startbild: Knopfspalte links (Querformat) und Unterkante des Schriftzugs, in logischen Pixeln
export const TITLE_MENU_X = 16, TITLE_MENU_W = 160, TITLE_LOGO_B = 92;

const BUILD = [['road', 'Straße'], ['settlement', 'Siedlung'], ['city', 'Stadt'], ['castle', 'Burg'], ['clear', 'Roden']];
const BUILD_NAME = { road: 'Straße', settlement: 'Siedlung', city: 'Stadt', castle: 'Burg', clear: 'Wald' };
const BUILD_GAIN = {
  road: 'Verbindet dein Fürstentum.', settlement: '+1 Siegpunkt, 2 neue Landschaften.', city: 'Aus einer Siedlung: +1 Siegpunkt.',
  castle: 'Aus einer Stadt: +1 Siegpunkt, +1 Ritterstärke, 6 Ausbauplätze.',
  clear: 'Neues Land (4 × 4 Felder): +2 Straßen, +1 Siedlung. Wer weiß, was im Wald liegt?',
};
const DRAGON_NAME = { cozy: 'gemütlich', danger: 'gefährlich' };
const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };

const template = () => `
  <div id="top">
    <div id="player" class="frame">
      <div class="portrait"><img id="crest" alt=""></div>
      <div class="pinfo">
        <div class="pname" id="pname"></div>
        <div class="vp"><img id="vpicon" alt=""><div class="bar"><div class="fill" id="vpfill"></div><span id="vptext"></span></div></div>
      </div>
    </div>
    <div id="resbar" class="frame"></div>
    <div id="powers" class="frame"></div>
  </div>
  <div id="status"></div>
  <div id="clock" data-act="herald" title="Meldung des Tages">
    <div class="face">${img(clockUrl())}${img(handUrl(), 'hand')}</div>
    <div class="plaque frame" id="daytext"></div>
    <div id="season" class="frame hidden"></div>
  </div>
  <div id="rbtns">
    <button class="rbtn" data-act="trade" id="tradeBtn" title="Handel mit der Bank">${img(roundButtonUrl('handel'))}</button>
    <button class="rbtn" data-act="market" id="marketBtn" title="Auslage ansehen und tauschen">${img(roundButtonUrl('auslage'))}</button>
    <button class="rbtn hidden" data-act="gift" id="giftBtn" title="Dem Partner 1 Rohstoff schicken">${img(roundButtonUrl('geschenk'))}</button>
    <button class="rbtn" data-act="menu" title="Menü">${img(roundButtonUrl('menue'))}</button>
    <button class="rbtn hidden" data-act="undo" id="undoBtn" title="Rückgängig">${img(roundButtonUrl('zurueck'))}</button>
    <button class="rbtn hidden" data-act="zoomreset" id="zoomBtn" title="Ganzes Spielfeld zeigen">${img(roundButtonUrl('lupe'))}</button>
  </div>
  <div id="buildbar" class="frame"></div>
  <div id="buildtip" class="frame hidden"></div>
  <button id="viewtab" class="frame" data-act="view"></button>
  <div id="viewbanner" class="frame hidden"></div>
  <div id="quest" class="frame"></div>
  <div id="testtag" class="hidden">Testmodus</div>
  <div id="hand"></div>
  <div id="market" class="frame hidden"></div>
  <div id="tileinfo" class="hidden"></div>
  <button id="endturn" class="frame blue" data-act="end">${ic('mond')}<span>Zug beenden</span></button>
  <div id="dialog" class="hidden" data-act="dnext"></div>
  <div id="floats"></div>
  <div id="flying"></div>
  <div id="dragonfly" class="hidden"></div>
  <div id="thinking" class="frame hidden"></div>
  <div id="netbox" class="hidden"></div>
  <div id="title" class="hidden"></div>
  <div id="toasts"></div>
  <div id="modalwrap" class="hidden"><div id="modal" class="frame"></div></div>
  <canvas id="fireworks" class="hidden"></canvas>
  <div id="flash"></div>
  <div id="clouds"><img class="cl l" alt=""><img class="cl r" alt=""></div>
  <div id="overlay" class="hidden"></div>
`;

export class Hud {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.root.innerHTML = template();
    this.$ = id => document.getElementById(id);
    // Holzmaserung und Goldecken für die Fenster
    this.root.style.setProperty('--woodimg', `url(${woodUrl()})`);
    for (let r = 0; r < 4; r++) this.root.style.setProperty(`--cn${r}`, `url(${cornerUrl(r)})`);
    // Grüner Filz unter der Auslage
    this.root.style.setProperty('--feltimg', `url(${feltUrl(32, 32)})`);
    this.trade = { give: null, get: null };
    this.swapSel = { give: null, get: null }; // Auswahl beim Wanderhändler
    this.tip = null; // Bauleisten-Hinweis ohne Baumodus (z. B. wenn Rohstoffe fehlen)
    setupPress(this.root);
    this.root.addEventListener('pointerdown', () => { this.skipClick = false; }, true);
    this.root.addEventListener('click', e => {
      if (this.skipClick) { this.skipClick = false; return; } // das war ein Ziehen, kein Antippen
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      e.stopPropagation();
      this.hideTileInfo();
      app.sfx.play('click');
      app.action(el.dataset.act, el.dataset);
    });
    // Namen in den Einstellungen: jede Änderung sofort übernehmen, Enter schließt die Tastatur
    this.root.addEventListener('input', e => {
      if (e.target.dataset.name !== undefined) app.setName(+e.target.dataset.name, e.target.value);
      // Raumcode: nur Buchstaben, groß geschrieben
      if (e.target.dataset.code !== undefined) {
        const v = cleanCode(e.target.value);
        if (v !== e.target.value) e.target.value = v;
        this.netLine('');
      }
    });
    this.root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      e.target.blur();
      if (e.target.dataset.code !== undefined) app.action('njoindo', {});
    });
  }

  get set() { return this.app.settings; }
  // Siegpunkte zum Gewinnen: im Spiel aus dem Spielstand, im Startbild aus den Einstellungen
  winVp() { return this.app.screen === 'game' ? G.winTarget(this.g) : this.set.winVp; }

  get g() { return this.app.g; }

  // ---------- Alles neu anzeigen ----------
  // Geändert wird nur, was wirklich anders ist (morph in feel.js). Das ist schnell, und Karten, Zahlen und Balken
  // können sich weich bewegen, weil sie als Element stehen bleiben.
  put(id, html) { return morph(this.$(id), html); }
  text(id, t) { const el = this.$(id); if (el.textContent !== t) el.textContent = t; }
  pic(id, src) { const el = this.$(id); if (el.getAttribute('src') !== src) el.src = src; }
  update() {
    const app = this.app, g = this.g;
    // Im Startbild ist von der Leiste nichts zu sehen
    if (app.screen === 'title') { this.put('status', ''); this.netUpdate(); return; }
    // cur: wessen Karten und Vorrat unten stehen (am Gerät: Spieler am Zug, online: der eigene Platz)
    const cur = app.seat(), vi = app.viewIdx;
    const me = g.players[cur], viewed = g.players[vi];
    const own = vi === cur;
    const canAct = app.canAct();
    const mode = app.mode;

    const ro = G.rules(g), game = app.screen === 'game';
    // Online: der andere ist am Zug (oder die Verbindung wird erst abgeglichen)
    const waiting = !!app.net && game && !app.myTurn() && g.winner === null;
    // Spieler oben links: Siegpunkte, im wachsenden Tal Ruhm, gemeinsam die Teampunkte
    this.pic('crest', crestUrl(vi, G.isBot(g, vi) ? G.botLevel(g) : null));
    this.text('pname', viewed.name);
    const goal = G.goalOf(g), team = ro.coop;
    const v = team ? G.teamScore(g) : G.scoreOf(g, vi);
    this.pic('vpicon', iconUrl(ro.tal ? 'ruhm' : 'krone'));
    this.$('vpfill').style.width = goal ? `${Math.min(100, (v / goal) * 100)}%` : '100%';
    this.$('vpfill').classList.toggle('gold', !!ro.tal);
    this.text('vptext', team ? `Team ${v} / ${goal}` : goal ? `${v} / ${goal}` : `Ruhm ${v}`);
    if (ro.tal) this.$('player').dataset.act = 'fame'; else delete this.$('player').dataset.act;
    this.$('player').title = ro.tal ? 'Ruhm und Titel' : '';
    const t = G.totals(viewed);
    // Beim Wechsel zum anderen Fürstentum sind es andere Zahlen: dann hüpft nichts
    const same = this.shownOf === `${game}${vi}`, nums = same ? morphNumbers : morph;
    this.shownOf = `${game}${vi}`;
    nums(this.$('resbar'), G.RES.map(r => `<span class="slot" data-res="${r}" title="${G.RES_NAME[r]}">${ic(r)}<b>${t[r]}</b></span>`).join(''));
    nums(this.$('powers'),
      `<span class="slot ${g.knightOwner === vi || g.team?.knight ? 'owner' : ''}" title="Rittermacht (Stärke)">${ic('schwert')}<b>${G.strength(viewed)}</b></span>` +
      `<span class="slot ${g.millOwner === vi || g.team?.trade ? 'owner' : ''}" title="Handelsmacht">${ic('handel')}<b>${G.tradePoints(viewed)}</b></span>`);

    // Den Tag zeigt die Uhr nur allein im Tal; im Duell zählt das Spiel die Tage unsichtbar weiter
    const days = game && G.showDays(g);
    this.$('daytext').classList.toggle('hidden', !days);
    this.text('daytext', days ? `TAG ${Math.max(1, g.day)}` : '');
    // Jahreszeit unter der Uhr: Symbol, Name und 8 Punkte für die Tage
    const si = game ? G.seasonOf(g) : -1, sb = this.$('season');
    sb.classList.toggle('hidden', si < 0);
    if (si >= 0) {
      const S = G.SEASONS[si], d = G.seasonDay(g);
      sb.className = `frame s${si}`;
      this.put('season', `<div class="sname">${ic(S.icon)}<span>${S.name}</span></div><div class="sdots">${Array.from({ length: G.SEASON_LEN }, (_, k) => `<i class="${k < d ? 'on' : ''}"></i>`).join('')}</div><div class="syear">Jahr ${G.yearOf(g)}</div>`);
    }
    // Drache und Unruhe links unter dem Spieler
    let st = '';
    if (game && g.dragon) {
      const D = g.dragon, head = D.pos >= G.DRAGON_TRACK - 2 ? 2 : D.pos >= G.DRAGON_TRACK / 2 ? 1 : 0;
      st += `<button class="sbar frame dragon" data-act="dragoninfo" title="Der Glutwurm">${img(dragonHeadUrl(head), 'dhead')}
        <span class="pips">${Array.from({ length: G.DRAGON_TRACK }, (_, k) => `<i class="${k < D.pos ? 'on' : ''}"></i>`).join('')}</span>
        <span class="pow">${ic('schwert')}<b>${G.dragonPower(g)}</b></span></button>`;
    }
    if (game && ro.coop) {
      st += `<button class="sbar frame unrest" data-act="unrestinfo" title="Unruhe im Tal">${ic('unruhe')}
        <span class="pips">${Array.from({ length: G.UNREST_MAX }, (_, k) => `<i class="${k < g.unrest ? 'on' : ''}"></i>`).join('')}</span>
        <span class="pow"><b>${g.unrest}/${G.UNREST_MAX}</b></span></button>`;
    }
    this.put('status', st + this.netBar());

    // Bauleiste
    this.$('buildbar').classList.toggle('off', !own || waiting);
    const kinds = BUILD.filter(([k]) => (k !== 'castle' || ro.castles) && (k !== 'clear' || ro.tal));
    this.put('buildbar', kinds.map(([k, name]) => {
      const clear = k === 'clear';
      const ok = canAct && (clear ? G.validTargets(g, cur, { kind: 'clear' }).length > 0 : me.stacks[k] > 0 && G.canAfford(me, G.COST[k]));
      const sel = (mode && mode.kind === k) || (!mode && this.tip === k);
      return `<button class="bslot ${sel ? 'sel' : ''} ${ok ? '' : 'dim'}" data-act="build" data-kind="${k}">
        ${img(buildIconUrl(k))}<span>${name}</span>${clear ? '' : `<i class="left">${me.stacks[k]}</i>`}</button>`;
    }).join(''));
    // Mehr als 3 Knöpfe: Leiste mittig halten, Hinweis rechts daneben statt darunter
    const barH = kinds.length * 33 + 5;
    this.$('buildbar').style.marginTop = `${-Math.round(barH / 2)}px`;
    this.$('buildtip').classList.toggle('beside', kinds.length > 3);
    this.$('buildtip').style.marginTop = kinds.length > 3 ? `${-Math.round(barH / 2)}px` : '';

    // Hinweis neben der Bauleiste
    const tip = this.$('buildtip');
    let tipHtml = '';
    const keepRoad = mode && G.reserveBlocks(g, cur, mode) ? '<div class="hint">Ein Feld bleibt frei für deine nächste Straße.</div>' : '';
    if (mode && mode.kind === 'land') {
      const l = g.pendingLand[0];
      tipHtml = `<div class="ttl">Neue Landschaft</div>
        <div class="landrow">${img(cardArtUrl(LAND_KIND[l.res], 26, 26), 'landart')}<div><b>${G.LAND_NAME[l.res]}</b><br>bringt ${G.RES_NAME[l.res]}</div></div>
        <div class="hint">Tippe ein leuchtendes Feld neben der Siedlung.</div>${keepRoad}`;
    } else if (mode && mode.kind === 'card') {
      const c = CARDS[me.hand[mode.idx]];
      tipHtml = `<div class="ttl">${c.name}</div><div class="hint">Tippe ein leuchtendes Feld neben ${c.color === 'violet' ? 'einer Burg' : c.color === 'red' ? 'einer Stadt oder Burg' : 'einem Ort'}.</div>${keepRoad}
        <button class="btn small" data-act="cancel">Abbrechen</button>`;
    } else if (mode && mode.kind === 'stars') {
      tipHtml = `<div class="ttl">Alchimist</div><div class="hint">Tippe eine deiner Landschaften. Zu Beginn deines nächsten Zugs erntet ihre Zahl, bei allen Landschaften mit dieser Zahl.</div>
        <button class="btn small" data-act="cancel">Abbrechen</button>`;
    } else if (mode || this.tip) {
      const k = mode ? mode.kind : this.tip;
      const tt = G.totals(me);
      const gainTxt = k === 'settlement' && me.scout ? '+1 Siegpunkt. Dein Kundschafter lässt dich die 2 Landschaften wählen.' : BUILD_GAIN[k];
      const clear = k === 'clear', cost = clear ? G.cheapestClear(g, cur) : G.COST[k];
      const why = clear ? (G.clearableBlocks(g, cur).length ? 'Dir fehlen noch Rohstoffe. Weiter draußen kostet es mehr.' : 'Kein Waldstück am Rand deines Tals.')
        : me.stacks[k] ? 'Dir fehlen noch Rohstoffe.' : 'Dein Vorrat ist leer.';
      tipHtml = `<div class="ttl">${clear ? 'Wald roden' : `${BUILD_NAME[k]} bauen`}</div><div class="row">${costSlots(cost, tt)}</div>
        <div class="hint">${mode ? (clear ? 'Tippe ein leuchtendes Waldstück.' : 'Tippe ein leuchtendes Feld.') : why}</div>
        <div class="gain">${gainTxt}</div>
        ${mode ? '<button class="btn small" data-act="cancel">Abbrechen</button>' : ''}`;
    }
    tip.classList.toggle('hidden', !tipHtml || !own);
    morph(tip, tipHtml);

    // Pfeil zum anderen Fürstentum
    const other = 1 - vi;
    this.put('viewtab', own
      ? `${ic('wolke')}<span>${g.players[other].name}</span><span class="mini">${ic(ro.tal ? 'ruhm' : 'krone')}${G.scoreOf(g, other)}</span>${ic('pfeil')}`
      : `${ic('pfeilL')}<span>Zurück</span>`);
    this.$('viewtab').disabled = !!g.pendingLand.length || !!app.busy;
    this.$('viewtab').classList.toggle('hidden', G.isSolo(g)); // allein gibt es kein zweites Fürstentum
    const vb = this.$('viewbanner');
    vb.classList.toggle('hidden', own);
    morph(vb, `${ic('wolke')} Fürstentum von ${viewed.name} – nur ansehen`);

    // Aufgabe / Tipp unten links
    this.put('quest', `<span class="check"></span>${app.hint()}`);
    this.$('quest').classList.toggle('hidden', !this.set.hints);
    this.$('testtag').classList.toggle('hidden', !this.set.test);

    // Handkarten des Spielers am Zug
    const limit = G.handLimit(me);
    const tt = G.totals(me);
    const seen = {};
    const cards = me.hand.map(id => `${cur}.${id}.${seen[id] = (seen[id] || 0) + 1}`); // Kennung je Karte (gleiche Karten durchgezählt)
    const html = me.hand.map((id, i) => {
      const c = CARDS[id], cost = G.cardCost(me, id);
      const yellow = c.color === 'yellow';
      const ok = canAct && (yellow ? G.canPlayAction(g, cur, i) : G.canAfford(me, cost));
      const sel = mode && (mode.kind === 'card' || mode.kind === 'stars') && mode.idx === i;
      return cardFace(id, { cost, have: tt, cls: `${sel ? 'sel' : ''} ${ok ? '' : 'dim'}`, attrs: `data-act="card" data-key="${cards[i]}" data-idx="${i}"` });
    }).join('') + `<div class="handinfo frame">${me.hand.length}/${limit}</div>`;
    // Beim Platzieren rutschen die Karten nach unten, damit keine Bauplätze verdeckt sind
    const hand = this.$('hand');
    hand.classList.toggle('low', !!mode && app.targets.length > 0);
    hand.classList.toggle('hidden', !!app.botRunning || !!app.dealView);
    // Viele Karten schieben sich übereinander, damit sie nebeneinander passen
    const n = me.hand.length;
    const ml = n > 1 ? Math.min(4, Math.floor((310 - 70 * n) / (n - 1))) : 4;
    this.dealHand(hand, html, cards.join(), `${ml}px`);

    // Offene Auslage: am Zugende zieht man daraus nach
    const mk = this.$('market');
    const drawing = g.phase === 'draw' && own && !app.busy && !waiting;
    mk.classList.toggle('hidden', !drawing);
    if (!drawing) { mk.textContent = ''; forget(mk); }
    else {
      const need = limit - me.hand.length, twin = {};
      const mkey = id => `m.${id}.${twin[id] = (twin[id] || 0) + 1}`;
      morph(mk, `<div class="ttl">${ic('auslage')}<span>Wähle ${need > 1 ? `noch <b>${need} Karten</b>` : '<b>1 Karte</b>'} aus der Auslage</span></div>
        <div class="row">${g.market.map((id, mi) => cardFace(id, { cost: G.cardCost(me, id), have: tt, attrs: `data-act="mpick" data-key="${mkey(id)}" data-mi="${mi}"` })).join('')}</div>
        <div class="foot"><span class="deck">${img(cardBackUrl(), 'mini')}<b>${g.deck.length}</b> im Stapel</span>
          <button class="btn tiny" data-act="mrefresh" ${G.canRefresh(g, cur) ? '' : 'disabled'}>${ic('gold')}<span>1 Gold: 5 neue Karten</span></button>
          <button class="btn tiny" data-act="msearch" ${G.canSearch(g, cur) ? '' : 'disabled'}>${ic('lupe')}<span>Stapel durchsuchen: ${G.searchCost(g, cur) ? `${G.searchCost(g, cur)} Rohstoff${G.searchCost(g, cur) > 1 ? 'e' : ''}` : 'frei'}</span></button></div>`);
    }

    const et = this.$('endturn');
    et.classList.toggle('hidden', !waiting && (g.phase !== 'action' || !own || g.winner !== null));
    et.classList.toggle('wait', waiting);
    const etHtml = waiting ? `${ic('taube')}<span>${app.net.synced ? `${g.players[1 - cur].name} ist am Zug` : 'Warte auf Abgleich'}</span>` : `${ic('mond')}<span>Zug beenden</span>`;
    morph(et, etHtml);
    et.disabled = !canAct;
    this.netUpdate();
    this.$('tradeBtn').disabled = !canAct;
    this.$('undoBtn').classList.toggle('hidden', !app.canUndo());
    this.$('marketBtn').disabled = !canAct;
    this.$('giftBtn').classList.toggle('hidden', !(game && ro.coop));
    this.$('giftBtn').disabled = !canAct || !G.canGift(g);
  }

  // Handkarten anpassen: Karten, die bleiben, gleiten an ihren neuen Platz, neue kommen dazu geflogen
  // (aus der Auslage, sonst von unten)
  dealHand(hand, html, keys, ml) {
    if (keys === this.handKeys) { morph(hand, html); hand.style.setProperty('--ml', ml); return; }
    const mid = () => hand.offsetWidth / 2, was = new Map([...hand.querySelectorAll('.card')].map(el => [el.dataset.key, el.offsetLeft - mid()]));
    this.handKeys = keys;
    morph(hand, html);
    hand.style.setProperty('--ml', ml);
    const from = this.cardFrom;
    this.cardFrom = null;
    if (calm() || !hand.offsetWidth) return;
    let n = 0;
    for (const el of hand.querySelectorAll('.card')) {
      const old = was.get(el.dataset.key), now = el.offsetLeft - mid();
      if (old !== undefined) { if (Math.abs(old - now) > 0.5) move(el, [{ translate: `${old - now}px 0` }, { translate: '0 0' }], 260); continue; }
      const p = from && this.spot(el);
      if (p) move(el, [{ translate: `${from.x - p.x}px ${from.y - p.y}px`, scale: 1.02 }, { translate: '0 0', scale: 1 }], 380);
      else move(el, [{ translate: '0 70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 300, SPRING, { delay: 45 * n++, fill: 'backwards' });
    }
  }

  // ---------- Fliegen, Ziehen ----------
  // Mitte eines Elements in logischen Pixeln der Oberfläche (rechnet das Vergrößern der Oberfläche heraus,
  // egal wie der Browser es misst)
  spot(el) {
    const r = el?.getBoundingClientRect();
    if (!r || !r.width) return null;
    const b = this.root.getBoundingClientRect(), f = b.width / this.app.w || 1;
    return { x: (r.left - b.left + r.width / 2) / f, y: (r.top - b.top + r.height / 2) / f };
  }
  // Mitte eines Felds in der Welt, in Pixeln der Oberfläche
  tileSpot(x, y) {
    const p = this.app.toScreen(this.app.world.cellPos(x, y));
    return { x: p.x + C * p.z / 2, y: p.y + C * p.z / 2 };
  }
  // Etwas fliegt in einem kleinen Bogen von a nach b, danach done()
  fly(html, a, b, { ms = 260, delay = 0, arc = 14, size = 1, done } = {}) {
    if (!a || !b) return;
    if (calm() || document.hidden) { done && done(); return; }
    const el = document.createElement('div');
    el.className = 'fly';
    el.innerHTML = html;
    el.style.left = `${a.x}px`; el.style.top = `${a.y}px`;
    this.$('flying').appendChild(el);
    const dx = b.x - a.x, dy = b.y - a.y;
    move(el, [
      { translate: '0 0', scale: 0.5 * size, opacity: 0 },
      { translate: `${dx * 0.12}px ${dy * 0.12 - arc * 0.7}px`, scale: 1.25 * size, opacity: 1, offset: 0.25 },
      { translate: `${dx * 0.55}px ${dy * 0.55 - arc}px`, scale: 1.1 * size, opacity: 1, offset: 0.62 },
      { translate: `${dx}px ${dy}px`, scale: 0.8 * size, opacity: 1 },
    ], ms, 'ease-in-out', { delay, fill: 'both' });
    setTimeout(() => { if (!el.isConnected) return; el.remove(); done && done(); }, ms + delay);
  }
  // Alles, was gerade fliegt, sofort wegnehmen (nach „Rückgängig“ kommt es nicht mehr an)
  clearFlying() { this.$('flying').replaceChildren(); }
  // Rohstoff kommt oben in der Leiste an: Das Symbol hüpft
  arrive(res, k = 0) {
    const el = this.root.querySelector(`[data-res="${res}"] img`);
    bump(el);
    this.app.sfx.play('collect', { step: k });
  }
  // Ausgespielte Karte fliegt aus der Hand auf ihr Feld
  flyCard(el, to, ms) {
    const a = this.spot(el);
    if (!a || calm()) return;
    const c = el.cloneNode(true);
    c.className = `${el.className.replace(/\b(sel|dim)\b/g, '')} flycard`;
    c.removeAttribute('data-act');
    c.style.left = `${a.x - 34}px`; c.style.top = `${a.y - 48}px`;
    this.$('flying').appendChild(c);
    move(c, [{ translate: '0 0', scale: 1 }, { translate: `${(to.x - a.x) * 0.5}px ${(to.y - a.y) * 0.6 - 10}px`, scale: 0.62, opacity: 1, offset: 0.55 }, { translate: `${to.x - a.x}px ${to.y - a.y}px`, scale: 0.16, opacity: 0.6 }], ms, 'ease-in', { fill: 'forwards' });
    setTimeout(() => c.remove(), ms);
  }

  // Bild unter dem Finger beim Ziehen einer Karte oder eines Bauknopfs
  dragStart(art, road, el) {
    const f = document.createElement('div');
    f.className = `dragfig ${road ? 'road' : ''}`;
    f.innerHTML = road ? img(buildIconUrl('road')) : `<img src="${art.toDataURL()}" alt="">`;
    this.$('flying').appendChild(f);
    f.from = this.spot(el);
    el.classList.add('taken');
    move(f, [{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1 }], 160, SPRING);
    return f;
  }
  dragTo(f, x, y) { f.at = { x, y }; f.style.translate = `${x}px ${y}px`; }
  // Losgelassen: el = zurück zu diesem Knopf (nicht gebaut), null = gebaut
  dragEnd(f, el) {
    this.root.querySelectorAll('.taken').forEach(n => n.classList.remove('taken'));
    const a = f.at, b = el && (this.spot(el) || f.from);
    if (!b || !a || calm()) { f.remove(); return; }
    move(f, [{ translate: `${a.x}px ${a.y}px`, opacity: 1 }, { translate: `${b.x}px ${b.y}px`, scale: 0.5, opacity: 0.2 }], 200, OUT, { fill: 'forwards' });
    setTimeout(() => f.remove(), 200);
  }
  noClick() { this.skipClick = true; }
  // Knopf oder Karte schüttelt kurz den Kopf (geht gerade nicht)
  refuse(sel) { refuse(this.root.querySelector(sel)); }

  // Der Computer ist am Zug (name = null blendet aus)
  thinking(name, level) {
    const el = this.$('thinking');
    el.classList.toggle('hidden', !name);
    if (name) el.innerHTML = `${img(portraitUrl(`bot-${level}`), 'tport')}<span>${name} ist am Zug</span><span class="dots"><i></i><i></i><i></i></span>`;
  }

  // Der Drache fliegt über das Tal (beim Angriff)
  dragonFly() {
    const el = this.$('dragonfly');
    this.dragonUrls = [url('dragon0', () => dragonBig(0)), url('dragon1', () => dragonBig(1)), url('dragons', dragonShadow)];
    const [a, b, sh] = this.dragonUrls;
    el.innerHTML = `<img class="dshadow" src="${sh}" alt=""><div class="dbody"><img class="f1" src="${a}" alt=""><img class="f2" src="${b}" alt=""></div>`;
    const { w, h } = this.app;
    el.style.setProperty('--fx', `${w + 20}px`); el.style.setProperty('--fy0', `${Math.round(h * 0.6)}px`); el.style.setProperty('--fy1', `${Math.round(h * 0.05)}px`);
    el.className = ''; void el.offsetWidth; el.className = 'go';
    clearTimeout(this.dragonT);
    this.dragonT = setTimeout(() => { el.className = 'hidden'; el.innerHTML = ''; }, 2700);
  }

  // ---------- Kleine Meldungen ----------
  toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast frame';
    el.innerHTML = msg;
    const box = this.$('toasts');
    box.appendChild(el);
    // Dieselbe Meldung steht schon da: nur neu anstupsen statt stapeln
    const twin = [...box.children].find(t => t !== el && !t.classList.contains('out') && t.dataset.msg === msg);
    el.dataset.msg = msg;
    if (twin) twin.remove();
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3000);
  }

  float(x, y, html, delay = 0) {
    const el = document.createElement('div');
    el.className = 'float';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.animationDelay = `${delay}ms`;
    el.innerHTML = html;
    this.$('floats').appendChild(el);
    setTimeout(() => el.remove(), 1800 + delay);
  }

  flash(color) {
    const f = this.$('flash');
    f.style.background = color;
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  shake(strong) {
    if (!this.set.shake) return;
    const s = document.getElementById('screen');
    s.classList.remove('shake', 'shake2'); void s.offsetWidth;
    s.classList.add(strong ? 'shake' : 'shake2');
  }

  spinClock() {
    const h = this.root.querySelector('#clock .hand');
    h.classList.remove('spin'); void h.offsetWidth; h.classList.add('spin');
  }

  // ---------- Großflächige Einblendungen ----------
  // Gerät weitergeben. t.title / t.hint: eigener Text (z. B. beim Handel)
  handoff(i, name, cb, t = {}) {
    const o = this.$('overlay');
    o.className = 'handoff';
    const coop = G.rules(this.g).coop;
    o.innerHTML = `<div class="hbox frame">${img(crestUrl(i), 'bigcrest')}<div class="big">${t.title || `${name} ist am Zug`}</div><div class="hint">${t.hint || (coop ? 'Gemeinsam für das Tal: Gerät weitergeben und tippen' : 'Gerät weitergeben und tippen')}</div></div>`;
    o.onclick = () => { o.onclick = null; this.app.sfx?.play('click'); cb(); };
  }

  // Nacht und Morgen (Einstellung „Schnell“: halb so lang). day = null: ohne Tageszahl (Duell)
  dayAnim(day, cb) {
    const o = this.$('overlay'), f = this.set.fast ? 0.5 : 1;
    o.onclick = null;
    o.className = 'night';
    o.innerHTML = `<div class="stars"></div><div class="sky">${img(moonUrl(), 'moon')}</div><div class="big">Die Nacht vergeht …</div>`;
    this.app.sfx.play('night');
    setTimeout(() => {
      this.app.sfx.play('morning');
      o.className = 'dawn';
      o.innerHTML = `<div class="sky">${img(sunUrl(), 'sun')}</div><div class="big">${day ? `Tag ${day}` : 'Ein neuer Morgen'}</div>`;
      this.spinClock();
    }, 900 * f);
    setTimeout(() => { o.className = 'fade'; }, 1900 * f);
    setTimeout(() => { o.className = 'hidden'; o.innerHTML = ''; cb(); }, 2250 * f);
  }

  hideOverlay() { const o = this.$('overlay'); o.className = 'hidden'; o.onclick = null; }

  // Herold-Fenster mit mehreren Seiten (Ereignis, dann Ernte)
  herald(pages, done) {
    const d = this.$('dialog');
    let i = 0;
    const show = () => {
      const p = pages[i];
      d.className = p.kind === 'raeuber' || p.kind === 'drache' ? 'evil' : p.kind === 'bot' ? 'bot' : p.kind === 'tipp' ? 'tipp' : '';
      this.coachGlow(p.glow || null);
      d.innerHTML = `
        <div class="dtext">
          <div class="dname">${p.speaker || (p.kind === 'drache' ? 'Der Glutwurm' : p.kind === 'tipp' ? 'Herold · Lernpartie' : 'Herold')}</div>
          <div class="dtitle">${p.icon ? ic(p.icon) : ''}<span>${p.title}</span></div>
          ${p.text ? `<div class="dline">${p.text}</div>` : ''}
          ${(p.lines || []).map(l => `<div class="dline small">${l}</div>`).join('')}
          ${p.html || ''}
        </div>
        <div class="dport">${img(portraitUrl(p.portrait || (p.kind === 'raeuber' ? 'raeuber' : p.kind === 'drache' ? 'drache' : 'herold')))}</div>
        <div class="dnext">${i < pages.length - 1 ? 'Weiter' : 'Los geht\'s'} ${ic('pfeil', 'tiny')}</div>`;
      p.onShow?.();
    };
    this.dnext = () => {
      if (++i < pages.length) show();
      else { d.className = 'hidden'; this.dnext = null; done && done(); }
    };
    show();
  }
  heraldOpen() { return !this.$('dialog').classList.contains('hidden'); }
  modalOpen() { const c = this.$('modalwrap').classList; return !c.contains('hidden') && !c.contains('closing'); }
  overlayOpen() { return !this.$('overlay').classList.contains('hidden'); }
  // Lernpartie: ein Teil der Oberfläche leuchtet golden (sel: CSS-Auswahl, null = keiner)
  coachGlow(sel) {
    this.root.querySelectorAll('.coach').forEach(el => el.classList.remove('coach'));
    if (sel) this.root.querySelectorAll(sel).forEach(el => el.classList.add('coach'));
  }

  clouds(mid, done) {
    const c = this.$('clouds'), f = this.set.fast ? 0.6 : 1;
    this.app.sfx.play('clouds');
    this.app.cloudsReady();
    c.style.setProperty('--cd', `${0.55 * f}s`);
    c.classList.add('in');
    setTimeout(() => {
      mid();
      setTimeout(() => {
        c.classList.remove('in');
        setTimeout(() => done && done(), 560 * f);
      }, 180);
    }, 600 * f);
  }
  setCloudImage(i, src) { this.root.querySelectorAll('#clouds .cl')[i].src = src; }

  // ---------- Fenster ----------
  // size: '' (normal), 'narrow' (Menü) oder 'wide' (Einstellungen)
  // Dasselbe Fenster nochmal (z. B. nach einer Auswahl) wird nur angepasst: Es bleibt an seiner Stelle stehen.
  openModal(html, size = '') {
    this.lobby = null; // Online-Fenster setzen das danach selbst
    const m = this.$('modal'), w = this.$('modalwrap'), open = this.modalOpen();
    const name = /class="(?:mtitle|mhead)"[^]*?<\/div>/.exec(html)?.[0].replace(/<[^>]*>/g, '').trim() || '';
    const again = open && name && name === this.modalName && !html.includes('<canvas') && !m.querySelector('canvas');
    this.modalName = name;
    m.className = `frame ${size}`;
    if (again) morph(m, html);
    else { forget(m); m.innerHTML = html; m.scrollTop = 0; }
    this.stopFade();
    w.className = '';
    if (!open) {
      move(w, [{ opacity: 0 }, { opacity: 1 }], 130, 'ease-out');
      move(m, [{ scale: 0.93, translate: '0 7px' }, { scale: 1, translate: '0 0' }], 230, SPRING);
    } else if (!again) move(m, [{ opacity: 0.35, translate: '0 4px' }, { opacity: 1, translate: '0 0' }], 150);
  }
  closeModal() {
    const w = this.$('modalwrap');
    if (!this.modalOpen()) return;
    this.stopFade();
    this.fades = [move(w, [{ opacity: 1 }, { opacity: 0 }], 110, 'ease-in', { fill: 'forwards' }),
      move(this.$('modal'), [{ scale: 1, translate: '0 0' }, { scale: 0.96, translate: '0 5px' }], 110, 'ease-in', { fill: 'forwards' })].filter(Boolean);
    if (!this.fades.length) { w.className = 'hidden'; return; }
    w.className = 'closing'; // zählt schon als zu (siehe modalOpen), blendet nur noch aus
    this.modalT = setTimeout(() => { w.className = 'hidden'; this.stopFade(); }, 110);
  }
  stopFade() {
    clearTimeout(this.modalT);
    for (const a of this.fades || []) a.cancel();
    this.fades = [];
  }

  // Handel: mit der Bank oder (Reiter „Mit …“) mit dem Mitspieler
  tradeModal() {
    const g = this.g, me = g.players[g.current], op = g.players[1 - g.current];
    const t = G.totals(me);
    const deal = this.trade.tab === 'deal' && G.canDeal(g);
    const tabs = G.canDeal(g) ? `<div class="gtabs">
        <button class="gtab ${deal ? '' : 'sel'}" data-act="ttab" data-v="bank">${ic('handel', 'inl')} Mit der Bank</button>
        <button class="gtab ${deal ? 'sel' : ''}" data-act="ttab" data-v="deal">${ic('tausch', 'inl')} Mit ${op.name}</button></div>` : '';
    if (deal) {
      const d = this.trade, to = G.totals(op);
      const box = (side, src, sel) => `<div class="rrow">${G.RES.map(r => {
        const n = sel[r] || 0;
        return `<div class="dcell"><button class="rbox ${n ? 'sel' : ''}" data-act="dplus" data-side="${side}" data-r="${r}" ${src[r] > n ? '' : 'disabled'}>${ic(r)}<b>${n}</b><i>von ${src[r]}</i></button>
          <button class="dminus" data-act="dminus" data-side="${side}" data-r="${r}" ${n ? '' : 'disabled'}>−</button></div>`;
      }).join('')}</div>`;
      const problem = G.offerProblem(g, g.current, d.dgive, d.dget);
      const empty = !Object.keys(d.dgive).length && !Object.keys(d.dget).length;
      this.openModal(`
        <div class="mtitle">${ic('tausch')} Handel mit ${op.name}</div>${tabs}
        <div class="mtext">Tippe an, was du ${op.name} gibst und was du dafür möchtest. ${G.isBot(g, 1 - g.current) ? `${op.name} entscheidet sofort.` : this.app.net ? `${op.name} sagt auf dem eigenen Gerät Ja oder Nein.` : `Danach gibst du das Gerät kurz an ${op.name}, der Ja oder Nein sagt.`}</div>
        <div class="lbl">Ich gebe</div>${box('give', t, d.dgive)}
        <div class="lbl">Ich möchte von ${op.name}</div>${box('get', to, d.dget)}
        ${problem && !empty ? `<div class="note">${problem}</div>` : ''}
        <div class="mbtns"><button class="btn" data-act="close">Fertig</button><button class="btn blue" data-act="doffer" ${problem ? 'disabled' : ''}>Anbieten</button></div>`);
      return;
    }
    const rate = r => G.tradeRate(g, g.current, r);
    const row = (act, sel, dis, sub) => G.RES.map(r =>
      `<button class="rbox ${sel === r ? 'sel' : ''}" data-act="${act}" data-r="${r}" ${dis(r) ? 'disabled' : ''}>${ic(r)}<b>${t[r]}</b>${sub ? `<i>${sub(r)}</i>` : ''}</button>`).join('');
    const { give, get } = this.trade;
    const ok = give && get && give !== get && t[give] >= rate(give);
    this.openModal(`
      <div class="mtitle">${ic('handel')} Handel mit der Bank</div>${tabs}
      <div class="mtext">Gib gleiche Rohstoffe ab und nimm dir <b>1 beliebigen</b>. Normal 3:1. Handelsflotten (2:1) und die Münzgießerei (Gold 1:1) machen es billiger.</div>
      <div class="lbl">Ich gebe${give ? ` ${rate(give)}×` : ''}</div><div class="rrow">${row('tgive', give, r => t[r] < rate(r), r => `${rate(r)}:1`)}</div>
      <div class="lbl">Ich bekomme 1×</div><div class="rrow">${row('tget', get, r => G.capacity(me, r) < 1 || r === give)}</div>
      <div class="mbtns"><button class="btn" data-act="close">Fertig</button><button class="btn blue" data-act="tradeDo" ${ok ? '' : 'disabled'}>Tauschen</button></div>`);
  }

  // Rohstoffe eines Angebots als kleine Reihe
  resList(o) { return Object.entries(o).map(([r, n]) => slot(r, n)).join(''); }

  // Der Mitspieler bekommt ein Angebot und sagt Ja oder Nein
  offerModal() {
    const g = this.g, o = g.offer;
    if (!o) return;
    const from = g.players[o.from], me = g.players[1 - o.from];
    const fits = !G.offerProblem(g, o.from, o.give, o.get);
    this.openModal(`
      <div class="mtitle">${ic('tausch')} Angebot von ${from.name}</div>
      <div class="deal">
        <div class="dside"><div class="lbl">Du bekommst</div><div class="row">${this.resList(o.give)}</div></div>
        <div class="darrow">${ic('tausch')}</div>
        <div class="dside"><div class="lbl">Du gibst dafür</div><div class="row">${this.resList(o.get)}</div></div>
      </div>
      <div class="lbl">Deine Rohstoffe, ${me.name}</div>
      <div class="rrow">${G.RES.map(r => `<div class="rbox still">${ic(r)}<b>${G.totals(me)[r]}</b></div>`).join('')}</div>
      ${fits ? '' : '<div class="warn">Das geht gerade nicht (zu wenig Rohstoffe oder kein Platz).</div>'}
      <div class="mbtns"><button class="btn" data-act="dno">Nein danke</button><button class="btn blue" data-act="dyes" ${fits ? '' : 'disabled'}>Einverstanden</button></div>`);
  }

  // Online: Warten auf die Antwort des anderen Geräts
  offerWaitModal() {
    const g = this.g, o = g.offer;
    if (!o) return;
    const op = g.players[1 - o.from];
    this.openModal(`
      <div class="mtitle">${ic('taube')} Angebot an ${op.name}</div>
      <div class="deal">
        <div class="dside"><div class="lbl">Du gibst</div><div class="row">${this.resList(o.give)}</div></div>
        <div class="darrow">${ic('tausch')}</div>
        <div class="dside"><div class="lbl">Du bekommst</div><div class="row">${this.resList(o.get)}</div></div>
      </div>
      <div class="netline wait"><span class="dots"><i></i><i></i><i></i></span><span>Warte auf die Antwort von ${op.name} …</span></div>
      <div class="mbtns"><button class="btn" data-act="dcancel">Angebot zurückziehen</button></div>`);
  }

  // Antwort auf ein Angebot: o = g.lastOffer, say: was der Computer dazu sagt
  dealResultModal(o, say) {
    const g = this.g, op = g.players[1 - o.from], bot = G.isBot(g, 1 - o.from);
    const text = o.done ? `${op.name} ist einverstanden. Ihr tauscht:` : o.yes ? 'Der Tausch geht nicht mehr.' : `${op.name} lehnt ab.`;
    this.openModal(`
      <div class="mtitle">${ic('tausch')} ${o.done ? 'Handel abgeschlossen' : 'Kein Handel'}</div>
      <div class="dres">${bot ? img(portraitUrl(`bot-${G.botLevel(g)}`), 'dport') : img(crestUrl(1 - o.from), 'dport')}
        <div>${say ? `<div class="say">„${say}“</div>` : ''}<div class="mtext">${text}</div>
        ${o.done ? `<div class="deal small"><div class="row">${this.resList(o.give)}</div><div class="darrow">${ic('tausch')}</div><div class="row">${this.resList(o.get)}</div></div>` : ''}</div></div>
      <div class="mbtns"><button class="btn blue" data-act="close">Weiter</button></div>`);
  }

  // Gelbe Karte: zeigen, was sie macht, dann ausspielen
  actionModal(idx) {
    const g = this.g, me = g.players[g.current], id = me.hand[idx], c = CARDS[id];
    const can = G.canPlayAction(g, g.current, idx);
    this.openModal(`
      <div class="mtitle">${ic('karte')} ${c.name}</div>
      <div class="aw">${cardFace(id, { tag: 'div', cls: 'still' })}<div class="mtext">${G.actionInfo(g, id)}<div class="free2">Aktionskarten kosten nichts. Danach kommt die Karte unter den Stapel.</div></div></div>
      ${can ? '' : `<div class="warn">${G.actionBlocker(g, g.current, idx)}</div>`}
      <div class="mbtns"><button class="btn" data-act="close">Abbrechen</button><button class="btn blue" data-act="aplay" data-idx="${idx}" ${can ? '' : 'disabled'}>Ausspielen</button></div>`);
  }

  // Eigene Auswahl: Rohstoff aussuchen, wegnehmen, tauschen (Wanderhändler), Karte nehmen (Spion)
  pickModal(o) {
    const g = this.g, me = g.players[g.current], op = g.players[1 - g.current];
    const t = G.totals(me);
    const row = (act, src, sel, enabled) => `<div class="rrow">${G.RES.map(r =>
      `<button class="rbox ${sel === r ? 'sel' : ''}" data-act="${act}" data-r="${r}" ${enabled(r) ? '' : 'disabled'}>${ic(r)}<b>${src[r]}</b></button>`).join('')}</div>`;
    let body = '';
    if (o.kind === 'gain') {
      body = `<div class="mtext">Such dir ${o.n > 1 ? `noch <b>${o.n} Rohstoffe</b>` : '<b>1 Rohstoff</b>'} aus.</div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}
        <div class="note">Ausgegraut: diese Landschaften sind schon voll.</div>`;
    } else if (o.kind === 'steal') {
      body = `<div class="mtext">Nimm ${op.name} ${o.n > 1 ? `noch <b>${o.n} Rohstoffe</b>` : '<b>1 Rohstoff</b>'} deiner Wahl weg.</div>
        <div class="lbl">Rohstoffe von ${op.name}</div>${row('pres', G.totals(op), null, r => o.options.includes(r))}`;
    } else if (o.kind === 'lose') {
      body = `<div class="mtext">Gib <b>1 Rohstoff</b> deiner Wahl ab.</div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}`;
    } else if (o.kind === 'give') {
      body = `<div class="mtext">Gib ${op.name} dafür <b>1 Rohstoff</b> deiner Wahl.</div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}
        <div class="note">Ausgegraut: Du hast keinen, oder bei ${op.name} ist kein Platz mehr.</div>`;
    } else if (o.kind === 'unbuild') {
      const q = g.players[o.who];
      const what = o.what === 'knight' ? 'welchen <b>Ritter</b>' : o.what === 'unit' ? 'welchen <b>Ritter</b> oder welche <b>Handelsflotte</b>' : 'welches <b>Gebäude</b>';
      body = `<div class="mtext">Bestimme, ${what} ${q.name} zurück auf die Hand nehmen muss.</div>
        <div class="cards">${o.options.map(k => cardFace(q.grid[k].id, { attrs: `data-act="pkey" data-k="${k}"` })).join('')}</div>
        ${o.why === 'Bürgerkrieg' && G.unbuildOptions(q, 'unit').length > o.options.length ? '<div class="note">Karten an einer Stadt mit Kirche sind sicher.</div>' : ''}`;
    } else if (o.kind === 'discard') {
      body = `<div class="mtext">Das sind die Handkarten von ${op.name}. Such ${o.n > 1 ? `noch <b>${o.n} Karten</b>` : '<b>1 Karte</b>'} aus, sie ${o.n > 1 ? 'kommen' : 'kommt'} unter den Stapel.</div>
        <div class="cards">${op.hand.map((id, i) => cardFace(id, { attrs: `data-act="pidx" data-idx="${i}"` })).join('')}</div>`;
    } else if (o.kind === 'search' && !o.card) {
      body = `<div class="mtext">Such dir eine beliebige Karte aus dem Stapel aus. Danach bezahlst du ${o.cost === 1 ? '<b>1 Rohstoff</b>' : o.cost ? `<b>${o.cost} Rohstoffe</b>` : '<b>nichts</b> (Rathaus)'} deiner Wahl.</div>
        <div class="cards deckpick">${o.options.map(id => cardFace(id, { cost: G.cardCost(me, id), have: t, attrs: `data-act="pid" data-id="${id}"` })).join('')}</div>
        <div class="mbtns"><button class="btn" data-act="pskip">Abbrechen</button></div>`;
    } else if (o.kind === 'search') {
      const left = o.cost - o.paid.length;
      body = `<div class="aw">${cardFace(o.card, { tag: 'div', cls: 'still' })}<div class="mtext">Für <b>${CARDS[o.card].name}</b> bezahlst du noch ${left > 1 ? `<b>${left} Rohstoffe</b>` : '<b>1 Rohstoff</b>'} deiner Wahl.</div></div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}
        <div class="mbtns"><button class="btn" data-act="pskip">Abbrechen</button></div>`;
    } else if (o.kind === 'master' && !o.card) {
      body = `<div class="mtext">Such dir eine beliebige Karte aus dem Stapel aus. Danach gibst du eine Handkarte zurück.</div>
        <div class="cards deckpick">${o.options.map(id => cardFace(id, { cost: G.cardCost(me, id), have: t, attrs: `data-act="pid" data-id="${id}"` })).join('')}</div>
        <div class="mbtns"><button class="btn" data-act="pskip">Keine Karte nehmen</button></div>`;
    } else if (o.kind === 'master') {
      body = `<div class="mtext">Welche Handkarte gibst du dafür zurück? Sie kommt unter den Stapel.</div>
        <div class="cards">${me.hand.map((id, i) => cardFace(id, { cost: G.cardCost(me, id), have: t, attrs: `data-act="pidx" data-idx="${i}"` })).join('')}</div>`;
    } else if (o.kind === 'swap') {
      const { give, get } = this.swapSel;
      body = `<div class="mtext">Tausche einen Rohstoff gegen einen anderen deiner Wahl. Noch <b>${o.n}</b> ${o.n > 1 ? 'Tausche' : 'Tausch'}.</div>
        <div class="lbl">Ich gebe 1×</div>${row('sgive', t, give, r => o.options.includes(r))}
        <div class="lbl">Ich bekomme 1×</div>${row('sget', t, get, r => G.capacity(me, r) > 0 && r !== give)}
        <div class="mbtns"><button class="btn" data-act="pskip">Fertig</button><button class="btn blue" data-act="sdo" ${give && get && give !== get ? '' : 'disabled'}>Tauschen</button></div>`;
    } else if (o.kind === 'fill') {
      body = `<div class="mtext">Welche Landschaft soll sofort <b>voll</b> werden? Such dir eine Sorte aus.</div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}
        <div class="note">Ausgegraut: diese Landschaften sind schon voll.</div>`;
    } else if (o.kind === 'card') {
      body = `<div class="mtext">Such dir eine Karte aus der Auslage aus. Sie kommt auf deine Hand.</div>
        <div class="cards">${g.market.map((id, i) => cardFace(id, { cost: G.cardCost(me, id), have: t, attrs: `data-act="pidx" data-idx="${i}"` })).join('')}</div>`;
    } else if (o.kind === 'gift') {
      body = `<div class="mtext">Welche Handkarte soll der Bote zu ${op.name} bringen?</div>
        <div class="cards">${me.hand.map((id, i) => cardFace(id, { cost: G.cardCost(me, id), have: t, attrs: `data-act="pidx" data-idx="${i}"` })).join('')}</div>`;
    } else if (o.kind === 'spy') {
      const any = G.isSolo(g) || G.rules(g).coop;
      body = `<div class="mtext">Das sind die Handkarten von ${op.name}. Nimm dir ${any ? 'eine davon' : 'einen Ritter, eine Handelsflotte oder eine Aktionskarte'}.</div>
        <div class="cards">${op.hand.map((id, i) => o.options.includes(i) ? cardFace(id, { attrs: `data-act="pspy" data-idx="${i}"` }) : cardFace(id, { tag: 'div', cls: 'still dim' })).join('')}</div>`;
    }
    const icon = { gain: 'sonne', steal: 'handel', swap: 'handel', give: 'handel', spy: 'lupe', lose: 'kampf', fill: 'trank', card: 'auslage', gift: 'geschenk', unbuild: 'kampf', discard: 'schwert', search: 'auslage', master: 'hammer' }[o.kind];
    const wide = ['spy', 'card', 'gift', 'unbuild', 'discard'].includes(o.kind) || (['search', 'master'].includes(o.kind) && (!o.card || o.kind === 'master'));
    this.openModal(`<div class="mtitle">${ic(icon)} ${o.why}</div>${body}`, wide ? 'xwide' : '');
  }

  // Gemeinsam: dem Partner 1 Rohstoff schicken (einmal pro Zug)
  giftModal() {
    const g = this.g, me = g.players[g.current], op = g.players[1 - g.current], t = G.totals(me);
    this.openModal(`
      <div class="mtitle">${ic('geschenk')} Geschenk an ${op.name}</div>
      <div class="mtext">Schick deinem Partner <b>1 Rohstoff</b>. Das geht einmal in jedem Zug.</div>
      <div class="lbl">Deine Rohstoffe</div><div class="rrow">${G.RES.map(r =>
        `<button class="rbox" data-act="giftdo" data-r="${r}" ${G.canGift(g, r) ? '' : 'disabled'}>${ic(r)}<b>${t[r]}</b></button>`).join('')}</div>
      <div class="note">Ausgegraut: Du hast keinen, oder bei ${op.name} ist kein Platz mehr.</div>
      <div class="mbtns"><button class="btn" data-act="close">Abbrechen</button></div>`);
  }

  // Ruhm und Titel (wachsendes Tal)
  fameModal() {
    const g = this.g, P = g.players;
    const row = i => `<div class="frow">${img(crestUrl(i, G.isBot(g, i) ? G.botLevel(g) : null), 'fcrest')}<b>${P[i].name}</b>
      <span>${ic('krone', 'inl')} ${G.vp(g, i)} Punkte</span><span>${ic('titel', 'inl')} ${G.titleCount(g, i)} Titel</span><span>${ic('ruhm', 'inl')} ${P[i].fame || 0} aus Funden</span><span class="ftot">= ${G.fame(g, i)} Ruhm</span></div>`;
    const ro = G.rules(g);
    const solo = G.isSolo(g);
    const titles = G.TITLES.filter(t => !t.need || (t.need === 'dragon' ? !!g.dragon : ro[t.need])).map(t => {
      const o = g.titles[t.id];
      const who = o === undefined ? '<i>noch frei</i>' : solo ? '<b>geschafft</b>' : o === 'both' ? '<b>beide</b>' : `<b>${P[o].name}</b>`;
      return `<div class="tcell ${o === undefined ? '' : 'got'}">${ic(t.icon)}<span><b>${t.name}</b><small>${t.text}</small></span><em>${who}</em></div>`;
    }).join('');
    const goal = G.goalOf(g);
    this.openModal(`
      ${head('Ruhm und Titel', 'ruhm')}
      <div class="mtext">${goal ? `Wer zuerst <b>${goal} Ruhm</b> hat, gewinnt.` : 'Das Tal hat kein Ende: Sammle so viel Ruhm, wie du magst.'} Ruhm = Siegpunkte + Titel + Funde (Riesenbaum, besiegte Räuberlager).</div>
      ${row(0)}${solo ? '' : row(1)}
      <div class="tgrid">${titles}</div>
      ${solo ? `<div class="shead chead">${ic('buch', 'inl')} Chronik</div><div class="chron">${(g.chronicle || []).length
        ? g.chronicle.slice().reverse().map(e => `<div class="cline"><b>Tag ${e.day}</b><span>${e.text}</span></div>`).join('')
        : '<div class="cline"><span>Noch ist nichts geschehen. Bau dein Fürstentum auf!</span></div>'}</div>` : ''}
      <div class="mbtns"><button class="btn" data-act="close">Schließen</button></div>`, 'wide');
  }

  // Der Glutwurm: Erklärung der Drachenleiste
  dragonModal() {
    const g = this.g, D = g.dragon, P = g.players, ro = G.rules(g);
    const left = G.DRAGON_TRACK - D.pos;
    this.openModal(`
      ${head('Der Glutwurm', 'drache')}
      <div class="mtext">Jeden Tag kommt der Drache ein Stück näher. In <b>${left} Tag${left === 1 ? '' : 'en'}</b> greift er an, mit Stärke <b>${G.dragonPower(g)}</b>.
        Wer mindestens so viel Ritterstärke ${ic('schwert', 'inl')} hat, wehrt ihn ab und sucht sich 1 Rohstoff aus. Sonst brennt er eine volle Landschaft leer${ro.dragon === 'danger' ? ' und ein Gebäude nieder' : ''}.
        Nach jedem Angriff wird er stärker (${DRAGON_NAME[ro.dragon]}).</div>
      ${ro.coop ? '' : `<div class="note">${G.isSolo(g) ? 'Wehrst du ihn ab, bekommst du eine Drachenschuppe.' : 'Wer ihn abwehrt und stärker ist als der andere, bekommt eine Drachenschuppe.'} 3 Schuppen sind 1 Siegpunkt.</div>`}
      <div class="drows">${(G.isSolo(g) ? [0] : [0, 1]).map(i => `<div class="frow">${img(crestUrl(i, G.isBot(g, i) ? G.botLevel(g) : null), 'fcrest')}<b>${P[i].name}</b><span>${ic('schwert', 'inl')} Stärke ${G.strength(P[i])}</span><span>${D.repelled[i]}× abgewehrt</span>${ro.coop ? '' : `<span>${D.scales[i]} Schuppen</span>`}</div>`).join('')}</div>
      <div class="mbtns"><button class="btn" data-act="close">Schließen</button></div>`);
  }

  // Gemeinsam: Unruhe im Tal
  unrestModal() {
    const g = this.g;
    this.openModal(`
      ${head('Gemeinsam für das Tal', 'unruhe')}
      <div class="mtext">Ihr spielt zusammen. Erreicht ihr <b>${G.teamGoal(g)} Punkte</b> zusammen (jetzt ${G.teamScore(g)}), habt ihr gewonnen. Steigt die Unruhe auf <b>${G.UNREST_MAX}</b> (jetzt ${g.unrest}), habt ihr verloren.</div>
      <div class="help">
        <p>${ic('unruhe')}<span>Die Unruhe steigt bei Seuche und Bürgerkrieg (wenn jemand ungeschützt ist), wenn Räuber reiche Beute machen (3 oder mehr) und für jeden, der den Drachen nicht abwehren kann.</span></p>
        <p>${ic('kampf')}<span>Sie sinkt, wenn ihr Raubzug, Schwarzer Ritter oder Feuerteufel ausspielt, und wenn ihr den Drachen beide abwehrt.</span></p>
        <p>${ic('geschenk')}<span>Einmal pro Zug darfst du deinem Partner 1 Rohstoff schicken (runder Knopf oben rechts). Der Spion wird zum Boten und bringt eine Handkarte.</span></p>
        <p>${ic('schwert')}<span>Rittermacht und Handelsmacht zählt ihr zusammen: Ab je 6 bringen sie dem Team 1 Punkt.</span></p>
      </div>
      <div class="mbtns"><button class="btn" data-act="close">Schließen</button></div>`);
  }


  // Kundschafter: Landschaften für die neue Siedlung aussuchen
  scoutModal() {
    const g = this.g, ch = G.scoutChoices(g);
    this.openModal(`
      <div class="mtitle">${ic('lupe')} Der Kundschafter berichtet</div>
      <div class="mtext">Such dir ${g.scoutPick > 1 ? '<b>2 Landschaften</b>' : '<b>noch 1 Landschaft</b>'} für deine neue Siedlung aus.</div>
      <div class="lands">${G.RES.filter(r => ch[r]).map(r => `<button class="lbox" data-act="scout" data-r="${r}">
        ${img(cardArtUrl(LAND_KIND[r], 26, 26))}<span>${G.LAND_NAME[r]}</span><i>${ch[r]}×</i></button>`).join('')}</div>`);
  }

  // Auslage ansehen. Wer noch tauschen darf, tippt eine Karte der Auslage und dann die Handkarte, die er dafür abgibt.
  marketModal(mi) {
    const g = this.g, cur = g.current, me = g.players[cur], tt = G.totals(me);
    const can = G.canSwap(g, cur);
    const left = G.swapLimit(g, cur) - g.swaps;
    if (mi === undefined) {
      this.openModal(`
        ${head('Die Auslage', 'auslage')}
        <div class="mtext">Diese Karten liegen offen. Am Ende deines Zugs ziehst du aus ihnen bis zu deinem Handkartenlimit nach.
          ${can ? `<br><b>Tauschen:</b> Tippe eine Karte, um sie gegen eine deiner Handkarten zu tauschen (noch ${left}× in diesem Zug).` : '<br>In diesem Zug kannst du nicht mehr tauschen.'}</div>
        <div class="cards">${g.market.map((id, k) => cardFace(id, { cost: G.cardCost(me, id), have: tt, tag: can ? 'button' : 'div', cls: can ? '' : 'still', attrs: can ? `data-act="mswap" data-mi="${k}"` : '' })).join('')}</div>
        <div class="note">${img(cardBackUrl(), 'mini inl')} Noch ${g.deck.length} Karten im verdeckten Stapel.</div>
        <div class="mbtns"><button class="btn" data-act="close">Schließen</button></div>`, 'xwide');
      return;
    }
    this.openModal(`
      ${head('Karte tauschen', 'tausch')}
      <div class="mtext">Du nimmst <b>${CARDS[g.market[mi]].name}</b>. Welche Handkarte legst du dafür in die Auslage?</div>
      <div class="cards">${me.hand.map((id, k) => cardFace(id, { cost: G.cardCost(me, id), have: tt, attrs: `data-act="mswapdo" data-mi="${mi}" data-idx="${k}"` })).join('')}</div>
      <div class="mbtns"><button class="btn" data-act="market">Zurück</button><button class="btn" data-act="close">Abbrechen</button></div>`, 'xwide');
  }

  // ---------- Info-Fenster zu einem Feld (Antippen, mit der Maus: darüberfahren) ----------
  tileInfo(x, y) {
    const app = this.app, g = this.g, p = g.players[app.viewIdx], c = p.grid[G.key(x, y)];
    if (!c && !(G.rules(g).tal && !G.inArea(g, p, x, y))) { this.hideTileInfo(); return false; }
    const near = G.neighbors(p, x, y), adj = G.adjacent(p, x, y); // adj: worauf Verdoppler und Lager wirken
    let side = '', main = '', rel = [];
    const box = (headCls, title, body) => `<div class="tibox"><div class="tihead ${headCls}">${title}</div><div class="titext">${body}</div></div>`;
    if (c.type === 'building') {
      const card = CARDS[c.id], extra = [];
      if (card.boost) {
        const l = adj.filter(o => o.c.type === 'land' && o.c.res === card.boost);
        rel = l.map(o => [o.x, o.y]);
        extra.push(l.length ? `Verdoppelt hier ${l.length === 1 ? `1 ${G.LAND_NAME[card.boost]}` : `${l.length}× ${G.LAND_NAME[card.boost]}`}.` : `Noch kein ${G.LAND_NAME[card.boost]} daneben.`);
      }
      if (card.protect) {
        const l = adj.filter(o => o.c.type === 'land');
        rel = l.map(o => [o.x, o.y]);
        extra.push(`${l.length} Landschaft${l.length === 1 ? ' zählt' : 'en zählen'} hier beim Räuber nicht mit.`);
      }
      if (card.knight && G.strength(p) > 0 && Object.values(p.grid).some(o => o.type === 'building' && CARDS[o.id].smith)) extra.push('Die Schmiede gibt diesem Ritter 1 Stärke mehr.');
      if (card.fleet && Object.values(p.grid).some(o => o.type === 'building' && CARDS[o.id].harbor)) extra.push('Der Hafen macht daraus 2 Handelspunkte.');
      if ((card.knight || card.fleet) && G.churchSafe(p, x, y)) extra.push('Beim Bürgerkrieg sicher (<b>Kirche</b> an dieser Stadt).');
      main = cardFace(c.id, { tag: 'div', cls: 'still' });
      side = box(card.color, COLOR_NAME[card.color], card.info + extra.map(e => `<div class="tiline">${ic('haken')}<span>${e}</span></div>`).join(''));
    } else if (c.type === 'land') {
      const lines = [];
      const boosters = adj.filter(o => o.c.type === 'building' && CARDS[o.c.id].boost === c.res);
      const guards = adj.filter(o => o.c.type === 'building' && CARDS[o.c.id].protect);
      if (boosters.length) { lines.push(`Doppelte Ernte durch <b>${CARDS[boosters[0].c.id].name}</b>`); rel.push(...boosters.map(o => [o.x, o.y])); }
      if (guards.length) { lines.push('Zählt beim Räuber nicht mit (<b>Lager</b>)'); rel.push(...guards.map(o => [o.x, o.y])); }
      if (G.nearCity(p, x, y)) lines.push(G.plagueSafe(p, x, y) ? 'Vor der Seuche geschützt' : 'Liegt an einer Stadt: Bei einer Seuche verliert es 1');
      const pips = [0, 1, 2].map(i => `<i class="${i < c.stock ? 'on' : ''}"></i>`).join('');
      main = `<div class="tiland">${img(cardArtUrl(LAND_KIND[c.res], 52, 40))}<div class="pips">${pips}</div></div>`;
      side = box('land', G.LAND_NAME[c.res], `Bringt <b>${G.RES_NAME[c.res]}</b> ${ic(c.res, 'inl')}. Hier liegen <b>${c.stock} von 3</b>.
        ${c.stock >= 3 ? '<div class="tiline warn">Voll: Weitere Ernte geht verloren.</div>' : ''}
        ${lines.map(e => `<div class="tiline">${ic('haken')}<span>${e}</span></div>`).join('')}`);
    } else if (!c) {
      // Wildnis im wachsenden Tal: was das Roden hier kostet
      const [bx, by] = G.blockOf(x, y), ring = G.ringOf(bx, by), k = G.bkey(bx, by);
      const camp = p.camps.includes(k), inside = ring >= 1 && ring <= G.RINGS;
      const open = inside && G.clearableBlocks(g, app.viewIdx).some(b => b.k === k);
      main = `<div class="tiland">${img(buildIconUrl('clear'), 'road')}</div>`;
      side = camp
        ? box('red', 'Räuberlager', 'Räuber haben sich hier eingenistet. Ab Ritterstärke 3 vertreibst du sie: +1 Ruhm, 2 Rohstoffe, und das Gebiet ist frei.')
        : !inside ? box('land', 'Tiefer Wald', 'Bis hierher reicht das Tal nicht.')
        : box('land', `Wildnis, Ring ${ring}`, `Roden kostet <span class="row">${costSlots(G.clearCost(ring), G.totals(p))}</span>
          <div class="tiline">${ic(open ? 'haken' : 'axt')}<span>${open ? 'Liegt am Rand deines Tals: Hier kannst du roden.' : 'Rode zuerst das Gebiet davor.'}</span></div>`);
    } else if (c.type === 'tree') {
      main = `<div class="tiland">${img(cardArtUrl('tree', 52, 40))}</div>`;
      side = box('land', 'Riesenbaum', `${ic('ruhm', 'inl')} <b>+1 Ruhm</b><br>Ein uralter Baum. Er darf nicht gefällt werden.`);
    } else if (c.type === 'settlement' || c.type === 'city' || c.type === 'castle') {
      const city = c.type === 'city', castle = c.type === 'castle', free = G.freeSlots(p, x, y), max = G.slotMax(c);
      const pts = castle ? 3 : city ? 2 : 1;
      rel = near.filter(o => o.c.type === 'building').map(o => [o.x, o.y]);
      main = `<div class="tiland">${img(cardArtUrl(c.type, 52, 40))}</div>`;
      const fits = castle ? 'Grüne, rote und violette Karten passen hierher. Die Burg zählt 1 Ritterstärke.'
        : city ? (G.rules(g).castles ? 'Grüne und rote Karten passen hierher. Als Burg (3 Erz, 2 Lehm, 1 Gold) auch violette.' : 'Grüne und rote Karten passen hierher.')
        : 'Grüne Karten passen hierher. Als Stadt (3 Erz, 2 Getreide) auch rote.';
      side = box(castle ? 'violet' : city ? 'red' : 'land', castle ? 'Burg' : city ? 'Stadt' : 'Siedlung',
        `${ic('krone', 'inl')} <b>${pts} Siegpunkt${pts > 1 ? 'e' : ''}</b><br>Ausbauplätze: <b>${free} von ${max} frei</b>.
        <div class="tiline">${ic('karte')}<span>${fits}</span></div>`);
    } else if (c.type === 'road') {
      main = `<div class="tiland">${img(buildIconUrl('road'), 'road')}</div>`;
      side = box('land', 'Straße', 'Verbindet dein Fürstentum. Neben einer Straße kannst du eine neue Siedlung bauen.');
    }
    if (c && c.type === 'land' && G.seasonOf(g) === 3 && (c.res === 'wolle' || (c.res === 'getreide' && !G.hasKitchen(p, x, y)))) {
      side = side.replace(/<\/div><\/div>$/, `<div class="tiline warn">${ic('schnee')}<span>Ruht im Winter.</span></div></div></div>`);
    }
    const el = this.$('tileinfo');
    el.innerHTML = `<div class="tiwrap frame">${main}${side}</div>`;
    el.className = '';
    // Neben das Feld setzen, mit einer Feldbreite Abstand (so bleiben die Nachbarfelder sichtbar):
    // rechts, sonst links, notfalls direkt daneben; nie aus dem Bild
    const pos = app.toScreen(app.world.cellPos(x, y)), cw = C * pos.z;
    const { width, height } = el.getBoundingClientRect(), W = width / app.s, H = height / app.s;
    const fits = l => l >= 4 && l + W <= app.w - 4;
    const left = [pos.x + cw + 28, pos.x - 28 - W, pos.x + cw + 4, pos.x - 4 - W].find(fits) ?? Math.max(4, app.w - 4 - W);
    const top = Math.max(38, Math.min(app.h - H - 4, pos.y + cw / 2 - H / 2));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    this.tileAt = G.key(x, y);
    app.world.focus = { cell: [x, y], rel };
    return true;
  }
  // Knopf „Ganzes Spielfeld zeigen“ nur, wenn vergrößert ist
  zoomed(on) { this.$('zoomBtn')?.classList.toggle('hidden', !on); }
  hideTileInfo() {
    this.$('tileinfo').className = 'hidden';
    this.tileAt = null;
    this.app.world.focus = null;
  }

  // ---------- Startbild ----------
  // info: gespeichertes Spiel ({ day, names }) oder null
  // layout: { side, cx } aus App.layoutTitle()
  showTitle(info, layout) {
    const t = this.$('title'), L = logoArt();
    this.root.classList.add('intitle');
    this.titleShown = true;
    const sub = 'Ein Fürstentum im Tal', rw = titleWidth(sub, 8) + 24, W = TITLE_MENU_W;
    const mask = `-webkit-mask-image:url(${L.maskUrl});mask-image:url(${L.maskUrl})`;
    t.innerHTML = `
      <div class="tvig"></div><div class="tshade top"></div><div class="tshade bottom"></div><div class="tshade left"></div>
      <div class="logo">
        <div class="lword" style="width:${L.w}px;height:${L.h}px">
          ${img(L.url, 'lart')}
          <div class="shine" style="${mask}"></div>
          ${L.sparks.map(([x, y], i) => `<img class="spark" src="${sparkUrl()}" alt="" style="left:${x - 3}px;top:${y - 3}px;animation-delay:${1.6 + i * 1.7}s">`).join('')}
          ${img(titleCrownUrl(), 'crown')}
        </div>
        <div class="rib" style="width:${rw + 2 * RIBBON_TAIL + 2}px;background-image:url(${ribbonUrl(rw)})"><span>${sub}</span></div>
      </div>
      <div class="tmenu" style="--mw:${W}px">
        ${info ? plankBtn('tcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.modeName} · ${info.sub}</small></span>`, 1, 'big') : ''}
        ${plankBtn('tplay', W, info ? 26 : 30, info ? 'wood' : 'royal', `${medal('krone')}<span>Spielen<small>Klassisch, Fürstenhof, online …</small></span>`, 2, 'big')}
        <div class="trow">
          ${plankBtn('settings', (W - 4) / 2, 22, 'wood', `${ic('zahnrad')}<span>Einstellungen</span>`, 3)}
          ${plankBtn('rules', (W - 4) / 2, 22, 'wood', `${ic('buch')}<span>Regeln</span>`, 4)}
        </div>
        ${plankBtn('looknext', W, 22, 'wood', `${ic('pinsel')}<span>Grafik: ${LOOKS[this.set.look].name}</span>`, 5, 'lnext')}
        ${this.titleUpdate()}
      </div>`;
    this.placeTitle(layout);
    this.titleInfo = info;
  }
  // Nach einem Wechsel des Looks: Schriftzug und Bänder neu aufbauen (die Schrift ist unterschiedlich breit)
  relook() {
    if (!this.titleShown) return;
    this.showTitle(this.titleInfo, this.app.titleLayout);
    this.$('title').classList.add('calm');
  }
  placeTitle(layout) {
    const t = this.$('title');
    t.className = layout.side ? 'side' : 'tall';
    t.style.setProperty('--cx', `${layout.cx}px`);
    t.style.setProperty('--mx', `${TITLE_MENU_X}px`);
  }
  hideTitle() {
    this.titleShown = false;
    this.root.classList.remove('intitle');
    this.$('title').className = 'hidden';
    this.$('title').innerHTML = '';
  }

  // „Spielen“ im Startbild: Spielart wählen
  playModal() {
    const W = 168;
    this.openModal(`
      ${head('Spielen', 'krone')}
      <div class="mlist">
        ${plankBtn('ptut', W, 28, loadRecords().games ? 'wood' : 'royal', `${medal('lehrer')}<span>Lernpartie<small>Schritt für Schritt erklärt</small></span>`, 24, 'big')}
        ${plankBtn('pclassic', W, 28, loadRecords().games ? 'royal' : 'wood', `${medal('krone')}<span>Klassisch<small>Wie in den Regeln: eine Reihe</small></span>`, 11, 'big')}
        ${plankBtn('phof', W, 28, 'wood', `${medal('laden')}<span>Der Fürstenhof<small>Aufbauen, verkaufen, automatisieren</small></span>`, 30, 'big')}
        ${plankBtn('ponline', W, 28, 'wood', `${medal('taube')}<span>Online<small>Zwei Geräte, mit Raumcode</small></span>`, 20, 'big')}
      </div>
      <div class="mbtns">${plankBtn('close', 72, 22, 'wood', '<span>Zurück</span>', 13)}${plankBtn('medals', 72, 22, 'wood', `${ic('ruhm')}<span>Erfolge</span>`, 25)}</div>`, 'narrow');
  }

  // Eine Spielart: gespeichertes Spiel fortsetzen oder neu beginnen
  modeModal(mode, info) {
    const W = 168;
    const M = {
      classic: { title: 'Klassisch', icon: 'krone', sub: 'Mensch, Computer oder online',
        about: 'Wie in den Regeln: Siedlungen und Straßen liegen in einer Reihe, du baust nach links und rechts. Landschaften liegen schräg darüber und darunter, Ausbauten direkt über und unter dem Ort. Du spielst gegen einen zweiten Menschen am selben Gerät, gegen den Computer oder online gegen jemanden auf einem anderen Gerät. Vor dem Start suchst du dir eine Landschaft aus.' },
    }[mode];
    this.openModal(`
      ${head(M.title, M.icon)}
      <div class="mtext">${M.about}</div>
      <div class="mlist">
        ${info ? plankBtn('pcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.sub}</small></span>`, 14, 'big') : ''}
        ${plankBtn('tnew', W, 30, info ? 'wood' : 'royal', `${medal(M.icon)}<span>Neues Spiel<small>${M.sub}</small></span>`, 15, 'big')}
      </div>
      <div class="mbtns">${plankBtn('tplay', 72, 22, 'wood', '<span>Zurück</span>', 16)}</div>`, 'narrow');
  }

  // Vor einem neuen Spiel: das gespeicherte geht verloren
  confirmNewModal(info) {
    this.openModal(`
      ${head('Neues Spiel beginnen?', 'krone')}
      <div class="mtext">Dein gespeichertes Spiel (${[info.modeName, info.day, info.names].filter(Boolean).join(', ')}) wird dabei ersetzt.</div>
      <div class="mbtns">${plankBtn('tnew', 76, 22, 'wood', '<span>Abbrechen</span>', 8)}${plankBtn('tnewok', 84, 22, 'royal', '<span>Neues Spiel</span>', 9)}</div>`);
  }

  // Klassisch: gegen wen? Ein zweiter Mensch am selben Gerät oder einer der drei Computer-Gegner
  classicSetupModal() {
    const cur = this.set.classicOpp, map = this.set.cmap;
    const maptile = n => `<button class="maptile ${map === n ? 'sel' : ''}" data-act="cmap" data-v="${n}">${img(cmapPreviewUrl(n))}<b>${CMAP_NAMES[n]}</b><small>${CMAP_TEXT[n]}</small></button>`;
    const tile = (o, label, sub, pic) => `<button class="vtile ${cur === o ? 'sel' : ''}" data-act="copp" data-v="${o}">${pic}<b>${label}</b><span>${sub}</span></button>`;
    const opp = ['human', 'easy', 'medium', 'hard'].map(o => o === 'human'
      ? tile('human', 'Mensch', '2 Spieler', img(crestUrl(1), 'otile'))
      : tile(o, G.BOTS[o].title, G.BOTS[o].name, img(portraitUrl(`bot-${o}`), 'otile'))).join('')
      + tile('online', 'Online', '2 Geräte', img(pigeonUrl(0), 'otile pig'));
    const note = cur === 'human' ? 'Ihr spielt zu zweit an einem Gerät und gebt es nach jedem Zug weiter.'
      : cur === 'online' ? 'Jeder spielt auf seinem eigenen Gerät, auch in verschiedenen WLANs. Einer erstellt einen Raum und sagt den Code, der andere tritt mit dem Code bei.'
      : G.BOTS[cur].text;
    this.openModal(`
      ${head('Klassisch: Neues Spiel', 'krone')}
      <div class="spanel"><div class="shead">Gegner</div><div class="vtiles opp">${opp}</div>
        <div class="snote">${note}</div></div>
      <div class="spanel"><div class="shead">Landschaft</div><div class="maps3">${[1, 2, 3].map(maptile).join('')}</div></div>
      <div class="mbtns">${plankBtn('pmode', 72, 22, 'wood', '<span>Zurück</span>', 17)}${plankBtn('setupgo', 96, 22, 'royal', `${ic('pfeil')}<span>Los geht's</span>`, 18)}</div>`, 'setup');
  }


  // Menü während des Spiels
  menuModal() {
    const W = 148;
    this.openModal(`
      ${head('Menü')}
      <div class="mlist">
        ${plankBtn('close', W, 26, 'royal', `${medal('pfeil')}<span>Weiterspielen</span>`, 5)}
        ${plankBtn('rules', W, 24, 'wood', `${medal('buch')}<span>Regeln</span>`, 6)}
        ${plankBtn('settings', W, 24, 'wood', `${medal('zahnrad')}<span>Einstellungen</span>`, 7)}
        ${plankBtn('medals', W, 24, 'wood', `${medal('ruhm')}<span>Erfolge</span>`, 9)}
        ${plankBtn('tomenu', W, 24, 'wood', `${medal('stadt')}<span>Hauptmenü</span>`, 8)}
        ${this.app.updateInfo ? plankBtn('update', W, 24, 'royal', `${medal('erneuern')}<span>Neue Version laden<small>Das Spiel bleibt gespeichert</small></span>`, 33) : ''}
      </div>
      <div class="note">${this.app.net ? `Online im Raum <b>${this.app.net.code}</b>. Die Partie bleibt auf beiden Geräten gespeichert.` : 'Das Spiel wird nach jedem Schritt automatisch gespeichert.'}</div>`, 'narrow');
  }

  // Einstellungen (werden sofort gespeichert)
  settingsModal() {
    const s = this.set, inGame = this.app.screen === 'game';
    const name = i => `<label class="nrow">${img(crestUrl(i), 'ncrest')}<input data-name="${i}" maxlength="12" value="${s.names[i].replace(/"/g, '&quot;')}" autocomplete="off" spellcheck="false">${ic('feder', 'pen')}</label>`;
    const tiles = [[10, 'Kurz'], [12, 'Normal'], [15, 'Lang']].map(([v, label]) =>
      `<button class="vtile ${s.winVp === v ? 'sel' : ''}" data-act="set" data-k="winVp" data-v="${v}">${ic('krone')}<b>${v}</b><span>${label}</span></button>`).join('');
    const sw = (k, label, sub) => `<button class="srow" data-act="set" data-k="${k}" data-v="${!s[k]}">
      <span>${label}<small>${sub}</small></span><i class="sw ${s[k] ? 'on' : ''}"><b>${s[k] ? 'An' : 'Aus'}</b></i></button>`;
    this.openModal(`
      ${head('Einstellungen', 'zahnrad')}
      <div class="spanel">
        <div class="shead">Grafik</div>
        <div class="looks">${[1, 2, 3].map(v => `<button class="maptile look ${s.look === v ? 'sel' : ''}" data-act="set" data-k="look" data-v="${v}">${img(lookPreviewUrl(v))}<b>${LOOKS[v].name}</b><small>${LOOKS[v].text}</small></button>`).join('')}</div>
      </div>
      <div class="sgrid three">
        <div class="spanel">
          <div class="shead">Spieler</div>
          <div class="names">${name(0)}${name(1)}</div>
        </div>
        <div class="spanel">
          <div class="shead">Siegpunkte zum Gewinnen</div>
          <div class="vtiles">${tiles}</div>
          ${inGame && s.winVp !== G.winTarget(this.g) ? `<div class="snote">Gilt ab dem nächsten Spiel (jetzt ${G.winTarget(this.g)}).</div>` : ''}
        </div>
        <div class="spanel">
          <div class="shead">Wolken beim Wechsel</div>
          <div class="vtiles clouds">${[1, 2, 3].map(v => `<button class="vtile ${s.cwall === v ? 'sel' : ''}" data-act="set" data-k="cwall" data-v="${v}">${img(cloudPreviewUrl(v), 'cwic')}<span>${CWALL_NAMES[v]}</span></button>`).join('')}</div>
        </div>
      </div>
      <div class="spanel">
        <div class="shead">Spielgefühl</div>
        <div class="switches">
          ${sw('fast', 'Schnelle Übergänge', 'Nacht und Wolken gehen schneller')}
          ${sw('hints', 'Tipps anzeigen', 'Hinweise unten links im Spiel')}
          ${sw('shake', 'Wackeln bei Räubern', 'Der Bildschirm bebt beim Überfall')}
          ${sw('showBot', 'Computer-Züge zeigen', 'Du siehst, was der Computer baut')}
          ${sw('music', 'Musik', 'Ruhige Musik im Hintergrund')}
          ${sw('sound', 'Klänge', 'Töne beim Tippen, Bauen und Ernten')}
          ${sw('test', 'Testmodus', 'Unendlich Rohstoffe für beide')}
          <div class="plain">${plankBtn('gallery', 116, 20, 'wood', `${ic('auslage')}<span>Alle Karten ansehen</span>`, 12)}</div>
        </div>
      </div>
      <div class="mbtns"><div class="note vnote">${this.versionNote()}</div>${this.updateButton(104)}${plankBtn('back', 72, 22, 'royal', '<span>Fertig</span>', 10)}</div>`, 'xwide settings');
  }
  // Knopf „Aktualisieren“ (blau, wenn eine neue Version online ist)
  updateButton(w) {
    const neu = !!this.app.updateInfo;
    return plankBtn('update', w, 22, neu ? 'royal' : 'wood', `${ic('erneuern')}<span>${neu ? 'Neue Version laden' : 'Aktualisieren'}</span>`, 31);
  }
  versionNote() {
    const u = this.app.updateInfo;
    return `Deine Version: ${versionText()}${u ? `. <b>Neu online: ${versionText(u)}</b>` : ''}`;
  }
  // Knopf im Startbild unter den anderen, sobald eine neue Version online ist
  titleUpdate() {
    return this.app.updateInfo ? `<div class="tupd">${plankBtn('update', TITLE_MENU_W, 24, 'royal', `${medal('erneuern')}<span>Neue Version laden<small>Dein Spiel bleibt gespeichert</small></span>`, 32, 'big')}</div>` : '';
  }
  showUpdate() {
    const menu = this.titleShown && this.$('title').querySelector('.tmenu');
    if (menu && !menu.querySelector('.tupd')) menu.insertAdjacentHTML('beforeend', this.titleUpdate());
    if (this.$('modal') && this.modalOpen() && this.$('modal').querySelector('.vnote')) this.settingsModal();
  }

  // Alle Karten der Basis-Version: jede Karte mit ihren 3 Bildversionen nebeneinander
  // (Vergleich, antippen wählt) oder nur mit den gewählten Bildern (mit Anzahl im Stapel)
  galleryModal(mode) {
    if (mode) this.gmode = mode;
    const cmp = (this.gmode || 'cmp') === 'cmp';
    const count = {};
    [...DECK, ...CASTLE_DECK].forEach(id => { count[id] = (count[id] || 0) + 1; });
    const n = id => count[id] > 1 ? `<i>${count[id]}×</i>` : '';
    const group = (color, title) => {
      const ids = Object.keys(CARDS).filter(id => CARDS[id].color === color && count[id]);
      const body = cmp && color !== 'violet'
        ? ids.map(id => `<div class="garow">${ART_VERSIONS.map(v => `<button class="gcard ${artVersion(id) === v ? 'cur' : ''}" data-act="gart" data-id="${id}" data-v="${v}">${cardFace(id, { tag: 'div', cls: 'still', art: v })}${v === 3 ? n(id) : ''}</button>`).join('')}</div>`).join('')
        : `<div class="cards">${ids.map(id => `<div class="gcard">${cardFace(id, { tag: 'div', cls: 'still' })}${n(id)}</div>`).join('')}</div>`;
      return `<div class="ghead ${color}">${title} <small>${ids.reduce((s, id) => s + count[id], 0)} Karten</small></div>${body}`;
    };
    this.openModal(`
      ${head('Alle Karten', 'auslage')}
      <div class="gtabs">
        <button class="gtab ${cmp ? 'sel' : ''}" data-act="gallery" data-mode="cmp">3 Bilder pro Karte vergleichen</button>
        <button class="gtab ${cmp ? '' : 'sel'}" data-act="gallery" data-mode="one">Nur meine Auswahl</button>
      </div>
      ${cmp ? `<div class="gcols">${ART_VERSIONS.map(v => `<button class="gcol" data-act="gartall" data-v="${v}"><b>Version ${v}</b><small>${ART_NOTE[v]}</small></button>`).join('')}</div>
        <div class="gnote">Tippe ein Bild an, um es für diese Karte zu wählen (gelb umrandet). Oben: alle Karten auf eine Version. <button class="greset" data-act="gartall" data-v="0">Standard-Auswahl</button></div>` : ''}
      <div class="gallery ${cmp ? 'cmp' : ''}">
        ${group('green', 'Grüne Ausbauten · an Siedlung oder Stadt')}
        ${group('red', 'Rote Ausbauten · nur an einer Stadt')}
        ${group('yellow', 'Gelbe Aktionskarten · kostenlos')}
              </div>
      <div class="mbtns">${plankBtn('settings', 72, 22, 'royal', '<span>Zurück</span>', 13)}</div>`, 'xwide');
    if (cmp && this.gscroll) { this.root.querySelector('#modal .gallery').scrollTop = this.gscroll; this.gscroll = 0; }
  }

  helpModal() {
    this.openModal(`
      ${head('So spielt man Crownlet', 'buch')}
      <div class="help">
        <p>${ic('krone')}<span>Wer zuerst <b>${this.winVp()} Siegpunkte</b> hat, wird Herzog von Kronental.</span></p>
        <p>${ic('sonne')}<span>Nach jedem Zug bricht ein <b>neuer Tag</b> an. Ein Teil deiner Landschaften trägt dann Ernte, und der Herold verkündet ein Ereignis. Tippe auf die Uhr, um die Meldung noch einmal zu sehen.</span></p>
        <p>${ic('holz')}<span>Die goldenen Punkte zeigen, wie viele Rohstoffe auf einer Landschaft liegen (höchstens 3).</span></p>
        <p>${img(buildIconUrl('settlement'), 'hicon')}<span>Baue Straßen, Siedlungen (1 Punkt) und Städte (2 Punkte). Jede Siedlung bringt 2 neue Landschaften. Jeder hat 10 Straßen, 5 Siedlungen und 4 Städte im Vorrat.</span></p>
        <p>${ic('stadt')}<span><b>Klassisch</b> liegen Siedlungen und Straßen in einer Reihe: Du baust nach links und rechts, Landschaften kommen schräg darüber und darunter, Ausbauten direkt über und unter den Ort.</span></p>
        <p>${ic('karte')}<span>Grüne Karten legst du neben deine Siedlungen (2 Plätze) und Städte (4 Plätze), rote nur an Städte. <b>Gelbe Aktionskarten</b> sind kostenlos: einmal ausspielen, danach kommen sie unter den Stapel.</span></p>
        <p>${ic('auslage')}<span><b>Die Auslage:</b> 5 Karten liegen immer offen. Am Ende deines Zugs suchst du dir daraus Karten bis zu deinem Handkartenlimit (3) aus. Für 1 Gold gibt es einmal pro Zug 5 neue Karten. Oder du <b>durchsuchst den Stapel</b> und nimmst dir eine beliebige Karte für 2 Rohstoffe deiner Wahl (mit Rathaus 1).</span></p>
        <p>${ic('tausch')}<span>Einmal pro Zug darfst du eine Handkarte gegen eine Karte der Auslage tauschen (runder Knopf oben rechts).</span></p>
        <p>${ic('lupe')}<span>Tippe auf ein gebautes Feld, um zu sehen, was es kann. Mit der Maus reicht es, darüberzufahren.</span></p>
        <p>${ic('hand')}<span>Bauen geht auch mit <b>Ziehen</b>: Zieh eine Karte oder einen Bauknopf direkt auf ein leuchtendes Feld. Zwei Finger oder ein Doppeltipp auf die Wiese holen das Dorf näher heran.</span></p>
        <p>${ic('sonne')}<span>Bei manchen Ereignissen suchst du dir einen Rohstoff aus. Trifft es deinen Gegner, wählt er, sobald er am Zug ist.</span></p>
        <p>${ic('raeuber')}<span>Räuber: Wer mehr als 7 Rohstoffe hat, verliert alle Wolle und alles Gold. Rohstoffe neben einem Befestigten Lager zählen dabei nicht mit.</span></p>
        <p>${ic('kampf')}<span>Raubzug, Feuerteufel und Schwarzer Ritter: Du würfelst. Bei 1 bis 5 gewinnst du, bei einer 6 dein Gegner. Hält er Bischof oder Kräuterhexe auf der Hand, wirken sie von selbst, dann gewinnst du nur bei 1 und 2.</span></p>
        <p>${ic('schwert')}<span>Die größte Rittermacht und die größte Handelsmacht ${ic('handel', 'inl')} bringen je 1 Punkt (jeweils mindestens 3).</span></p>
        <p>${ic('handel')}<span>Handel mit der Bank: 3 gleiche gegen 1 beliebigen. Handelsflotten tauschen ihren Rohstoff 2:1, die Münzgießerei Gold 1:1.</span></p>
        <p>${ic('bot')}<span><b>Gegen den Computer:</b> Klassisch kannst du auch gegen Müllerin Grete (leicht), Kaufherr Anselm (mittel) oder Herzog Raban (schwer) spielen.</span></p>
        <p>${ic('taube')}<span><b>Online:</b> Zwei Geräte, auch in verschiedenen WLANs. Einer tippt auf „Raum erstellen“ und sagt seinem Mitspieler den Code aus 4 Buchstaben, der andere tippt auf „Raum beitreten“ und gibt ihn ein. Jeder sieht nur seine eigenen Handkarten. Bricht die Verbindung kurz ab, geht es danach einfach weiter; die Partie bleibt auf beiden Geräten gespeichert.</span></p>
      </div>
      <div class="mbtns">${plankBtn('back', 72, 22, 'royal', '<span>Zurück</span>', 11)}</div>`);
  }

  // ---------- Online ----------
  // Online-Menü: Name, Raum erstellen, Raum beitreten, gespeicherte Partie fortsetzen
  onlineModal(info) {
    const W = 168, s = this.set;
    this.openModal(`
      ${head('Online spielen', 'taube')}
      <div class="mtext">Zwei Geräte, auch in verschiedenen WLANs: Einer erstellt einen Raum und sagt den Code, der andere tritt mit dem Code bei. Ihr spielt Klassisch, jeder auf seinem eigenen Gerät.</div>
      <div class="lbl">Dein Name</div>
      <label class="nrow">${img(crestUrl(0), 'ncrest')}<input data-name="0" maxlength="12" value="${s.names[0].replace(/"/g, '&quot;')}" autocomplete="off" spellcheck="false">${ic('feder', 'pen')}</label>
      <div class="mlist nlist">
        ${info ? plankBtn('ncont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.sub}</small></span>`, 21, 'big') : ''}
        ${plankBtn('nhost', W, 30, info ? 'wood' : 'royal', `${medal('krone')}<span>Raum erstellen<small>Du bekommst einen Code</small></span>`, 22, 'big')}
        ${plankBtn('njoin', W, 30, 'wood', `${medal('taube')}<span>Raum beitreten<small>Code eingeben</small></span>`, 23, 'big')}
      </div>
      <div class="mbtns">${plankBtn(this.app.onlineBack || 'tplay', 72, 22, 'wood', '<span>Zurück</span>', 16)}</div>`, 'online');
  }

  // Gastgeber: Raumcode zum Weitersagen, Landschaft wählen, auf den Mitspieler warten
  hostModal() {
    const net = this.app.net, map = this.set.cmap;
    if (!net) return;
    const ready = net.room.up && !net.probing;
    const maptile = n => `<button class="maptile ${map === n ? 'sel' : ''}" data-act="ncmap" data-v="${n}">${img(cmapPreviewUrl(n))}<b>${CMAP_NAMES[n]}</b></button>`;
    this.openModal(`
      ${head('Raum erstellen', 'krone')}
      <div class="nhost">
        <div class="npig">${img(pigeonUrl(0), 'f0')}${img(pigeonUrl(1), 'f1')}</div>
        <div class="ncol">
          <div class="mtext">Sag deinem Mitspieler diesen <b>Raumcode</b>. Er tippt auf „Raum beitreten“ und gibt ihn ein.</div>
          <div class="roomcode ${ready ? '' : 'dim'}">${[...(ready ? net.code : '····')].map(c => `<b>${c}</b>`).join('')}</div>
          <div class="netline"></div>
        </div>
      </div>
      <div class="spanel"><div class="shead">Landschaft</div><div class="maps3">${[1, 2, 3].map(maptile).join('')}</div></div>
      <div class="mbtns">${plankBtn('ncancel', 76, 22, 'wood', '<span>Abbrechen</span>', 17)}</div>`, 'setup');
    this.lobby = { kind: 'host', code: net.code, ready };
    this.netLobbyUpdate();
  }

  // Gast: Raumcode eingeben. code: gerade gesuchter Raum, err: Hinweis
  joinModal(code = null, err = '') {
    this.openModal(`
      ${head('Raum beitreten', 'taube')}
      <div class="mtext">Gib den Raumcode ein, den dir der Gastgeber sagt (4 Buchstaben).</div>
      <div class="njoin"><input class="codein" data-code maxlength="${CODE_LEN}" value="${code || ''}" placeholder="····" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"></div>
      <div class="netline"></div>
      <div class="mbtns">${plankBtn('ncancel', 72, 22, 'wood', '<span>Zurück</span>', 16)}${plankBtn('njoindo', 84, 22, 'royal', `${ic('pfeil')}<span>Beitreten</span>`, 18)}</div>`, 'online');
    this.lobby = { kind: 'join' };
    if (err) this.netLine(err, 'bad');
    else this.netLobbyUpdate();
  }

  // Statuszeile in den Online-Fenstern
  netLine(text, cls = '') {
    const el = this.root.querySelector('#modal .netline');
    if (!el) return;
    const html = text ? `${cls === 'wait' ? '<span class="dots"><i></i><i></i><i></i></span>' : ''}<span>${text}</span>` : '';
    if (el.dataset.html !== html + cls) { el.innerHTML = html; el.className = `netline ${cls}`; el.dataset.html = html + cls; }
  }

  // Online-Fenster an den Zustand der Verbindung anpassen
  netLobbyUpdate() {
    const net = this.app.net, L = this.lobby;
    if (!L || !this.modalOpen()) return;
    if (L.kind === 'host') {
      if (!net) return;
      const ready = net.room.up && !net.probing;
      if (ready !== L.ready || net.code !== L.code) { this.hostModal(); return; }
      if (!net.room.up) this.netLine('Verbinde mit dem Vermittlungsdienst …', 'wait');
      else if (net.probing) this.netLine('Der Raum wird vorbereitet …', 'wait');
      else this.netLine('Warte auf deinen Mitspieler …', 'wait');
    } else if (L.kind === 'join') {
      if (!net) return;
      if (!net.room.up) this.netLine('Verbinde mit dem Vermittlungsdienst …', 'wait');
      else if (Date.now() - net.since > 12000) this.netLine(`Noch kein Raum <b>${net.code}</b> gefunden. Stimmt der Code? Ist der Raum beim Gastgeber noch offen?`, 'wait');
      else this.netLine(`Suche Raum <b>${net.code}</b> …`, 'wait');
    }
  }

  // Leiste links oben im Online-Spiel: mit wem, Raumcode, Zustand der Verbindung
  netBar() {
    const net = this.app.net;
    if (!net || this.app.screen !== 'game' || !net.game) return '';
    const st = net.status, peer = net.peerName;
    const txt = { offline: 'Keine Verbindung …', search: `Warte auf ${peer} …`, lost: `${peer} ist nicht erreichbar …`, ok: `Online mit ${peer}` }[st];
    return `<div class="sbar frame net ${st}" title="Raum ${net.code}">${ic('taube')}<i class="ndot"></i><span>${txt}</span><b class="ncode">${net.code}</b></div>`;
  }

  // Online: Leiste und (vor dem Abgleich) der Hinweis in der Mitte
  netUpdate() {
    const app = this.app, net = app.net, game = app.screen === 'game';
    const bar = this.root.querySelector('#status .net'), html = this.netBar();
    if (bar && bar.outerHTML !== html) { if (html) bar.outerHTML = html; else bar.remove(); }
    else if (!bar && html) this.$('status').insertAdjacentHTML('beforeend', html);
    const box = this.$('netbox');
    const show = !!net && game && !!net.game && !net.synced && app.g === net.game;
    box.classList.toggle('hidden', !show);
    if (!show) { box.innerHTML = ''; delete box.dataset.html; return; }
    const st = net.status, peer = net.peerName;
    const text = st === 'offline' ? 'Keine Verbindung zum Internet. Ich versuche es weiter …'
      : st === 'ok' ? 'Der Spielstand wird abgeglichen …'
      : `Warte auf <b>${peer}</b>. Sobald ${peer} die Online-Partie auch öffnet, geht es weiter.`;
    const inner = `<div class="mtitle">Raum ${net.code}</div><div class="mtext">${text}</div>`;
    if (box.dataset.html === inner) return;
    box.dataset.html = inner;
    box.innerHTML = `<div class="nbox frame"><div class="npig">${img(pigeonUrl(0), 'f0')}${img(pigeonUrl(1), 'f1')}</div>
      <div class="ncol">${inner}<div class="mbtns">${plankBtn('tomenu', 84, 22, 'wood', '<span>Hauptmenü</span>', 8)}</div></div></div>`;
  }

  // Spielende: Feuerwerk, Rückblick auf die Partie und neue Erfolge (medals: neue Medaillen)
  winner(i, name, medals = []) {
    const g = this.g, ro = G.rules(g), net = this.app.net;
    const team = i === G.TEAM_WIN || i === G.TEAM_LOST;
    const happy = team ? i === G.TEAM_WIN : net ? i === net.seat : !G.isBot(g, i);
    this.app.sfx.play(happy ? 'win' : 'lose');
    if (happy) this.fireworks();
    const bot = !team && G.isBot(g, i);
    const btns = !net ? '<button class="btn" data-act="tomenu">Hauptmenü</button><button class="btn blue" data-act="newgame">Neues Spiel</button>'
      : net.role === 'host' ? '<button class="btn" data-act="tomenu">Hauptmenü</button><button class="btn blue" data-act="netagain">Noch eine Partie</button>'
      : '<button class="btn" data-act="tomenu">Hauptmenü</button>';
    const top = team
      ? `<div class="crests">${img(crestUrl(0), 'bigcrest')}${img(crestUrl(1), 'bigcrest')}</div><div class="wt">
        <div class="mtitle">${i === G.TEAM_WIN ? 'Gemeinsam geschafft: Das Tal blüht!' : 'Die Unruhe ist zu groß geworden'}</div>
        <div class="mtext">${i === G.TEAM_WIN ? `${ic('krone')} ${G.teamScore(g)} von ${G.teamGoal(g)} Punkten.` : `${ic('unruhe')} Das Volk hat sich erhoben. Ihr hattet ${G.teamScore(g)} von ${G.teamGoal(g)} Punkten. Versucht es noch einmal!`}</div></div>`
      : `${img(crestUrl(i, bot ? G.botLevel(g) : null), 'bigcrest')}<div class="wt"><div class="mtitle">${name} wird Herzog von Kronental!</div>
        <div class="mtext">${ro.tal ? `${ic('ruhm')} ${G.fame(g, i)} Ruhm` : `${ic('krone')} ${G.vp(g, i)} Siegpunkte`}${bot ? '. Beim nächsten Mal klappt es!' : net && i === net.seat ? '. Glückwunsch!' : ''}</div></div>`;
    this.openModal(`
      <div class="win wrow">${top}</div>
      <div class="wcols">${this.recap(g)}
      ${medals.length ? `<div class="newmedals"><div class="lbl">Neue Erfolge</div>${medals.map((id, k) => { const m = medalById(id); return `<div class="nmedal" style="animation-delay:${2.6 + k * 0.25}s">${ic('medaille')}<span><b>${m.name}</b><small>${m.text}</small></span></div>`; }).join('')}</div>` : ''}</div>
      ${net && net.role === 'guest' && !team ? `<div class="note">${g.players[0].name} kann eine neue Partie im selben Raum beginnen.</div>` : ''}
      <div class="mbtns">${btns}</div>`, medals.length ? 'xwide' : 'wide');
    if (medals.length) setTimeout(() => this.app.sfx.play('medal'), 2600);
  }

  // Rückblick: was beide Spieler in dieser Partie geschafft haben
  recap(g) {
    const P = g.players, ro = G.rules(g), st = i => (g.stats && g.stats[i]) || {};
    const count = (i, t) => Object.values(P[i].grid).filter(c => c.type === t).length;
    const rows = [
      [ro.tal ? 'ruhm' : 'krone', ro.tal ? 'Ruhm' : 'Siegpunkte', i => (ro.tal ? G.fame(g, i) : G.vp(g, i))],
      ['haus', 'Siedlungen', i => count(i, 'settlement')],
      ['stadt', ro.castles ? 'Städte / Burgen' : 'Städte', i => (ro.castles ? `${count(i, 'city')} / ${count(i, 'castle')}` : count(i, 'city'))],
      ['karte', 'Ausbauten', i => count(i, 'building')],
      ['schwert', 'Ritterstärke', i => G.strength(P[i])],
      ['handel', 'Handelspunkte', i => G.tradePoints(P[i])],
      ['getreide', 'Geerntet', i => st(i).harvest || 0],
      ['raeuber', 'An Räuber verloren', i => st(i).robbed || 0],
      ['tausch', 'Handel (Bank / Mitspieler)', i => `${st(i).trades || 0} / ${st(i).deals || 0}`],
    ];
    const better = (a, b) => (typeof a === 'number' && typeof b === 'number' && a !== b ? (a > b ? 0 : 1) : -1);
    return `<div class="recap"><div class="lbl">Rückblick nach ${Math.ceil(g.day / 2)} Zügen</div>
      <table><tr><th></th><th>${img(crestUrl(0, G.isBot(g, 0) ? G.botLevel(g) : null), 'rcrest')}${P[0].name}</th><th>${img(crestUrl(1, G.isBot(g, 1) ? G.botLevel(g) : null), 'rcrest')}${P[1].name}</th></tr>
      ${rows.map(([icon, label, f]) => {
        const a = f(0), b = f(1), w = label === 'An Räuber verloren' ? better(b, a) : better(a, b);
        return `<tr><td>${ic(icon, 'inl')} ${label}</td><td class="${w === 0 ? 'best' : ''}">${a}</td><td class="${w === 1 ? 'best' : ''}">${b}</td></tr>`;
      }).join('')}</table></div>`;
  }

  // Alle Erfolge auf diesem Gerät
  medalsModal() {
    const rec = loadRecords(), have = MEDALS.filter(m => rec.medals[m.id]).length;
    const w = rec.wins || {};
    this.openModal(`
      ${head('Erfolge', 'ruhm')}
      <div class="mtext">${have} von ${MEDALS.length} Medaillen · ${rec.games} Partie${rec.games === 1 ? '' : 'n'} gespielt · Siege gegen Grete ${w.easy || 0}, Anselm ${w.medium || 0}, Raban ${w.hard || 0}${w.online ? `, online ${w.online}` : ''}</div>
      <div class="medals">${MEDALS.map(m => `<div class="mdl ${rec.medals[m.id] ? 'on' : ''}">${ic(rec.medals[m.id] ? 'medaille' : 'medaille0')}<span><b>${m.name}</b><small>${m.text}</small></span></div>`).join('')}</div>
      <div class="mbtns">${plankBtn(this.app.screen === 'game' ? 'back' : 'tplay', 72, 22, 'royal', '<span>Zurück</span>', 13)}</div>`, 'xwide');
  }

  // Feuerwerk über dem Bildschirm (kleine Pixel, einige Sekunden lang)
  fireworks() {
    const cv = this.$('fireworks'), { w, h } = this.app;
    cv.width = w; cv.height = h;
    cv.classList.remove('hidden');
    const x = cv.getContext('2d');
    const COLS = [['#fff6c0', '#ffd84a', '#f0b42c'], ['#ffd0c8', '#e8504a', '#a83028'], ['#d8e8ff', '#6c92f2', '#3e64d0'], ['#e8ffd8', '#8ad86a', '#4a9a3a'], ['#ffffff', '#ffe0f0', '#ffb0d0']];
    const rockets = [], parts = [];
    let t0 = performance.now(), last = t0, launched = 0;
    cancelAnimationFrame(this.fwRaf);
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const age = (now - t0) / 1000;
      if (age < 5 && launched < age * 2.4 + 1) {
        launched++;
        rockets.push({ x: w * (0.12 + Math.random() * 0.76), y: h + 2, vy: -(h * 0.75 + Math.random() * h * 0.35), top: h * (0.12 + Math.random() * 0.35), col: COLS[Math.floor(Math.random() * COLS.length)] });
      }
      x.clearRect(0, 0, w, h);
      for (let k = rockets.length - 1; k >= 0; k--) {
        const r = rockets[k];
        r.y += r.vy * dt; r.vy *= 0.985;
        x.fillStyle = '#fff4d6'; x.fillRect(Math.round(r.x), Math.round(r.y), 1, 2);
        x.fillStyle = '#f0b42c'; x.fillRect(Math.round(r.x), Math.round(r.y) + 2, 1, 2);
        if (r.y <= r.top) {
          rockets.splice(k, 1);
          const n = 28 + Math.floor(Math.random() * 16);
          for (let j = 0; j < n; j++) {
            const a = (j / n) * Math.PI * 2 + Math.random() * 0.2, sp = 30 + Math.random() * 45;
            parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1 + Math.random() * 0.6, max: 1.7, col: r.col });
          }
          this.app.sfx.play('click');
        }
      }
      for (let k = parts.length - 1; k >= 0; k--) {
        const p = parts[k];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(k, 1); continue; }
        p.vy += 40 * dt; p.vx *= 0.97; p.vy *= 0.97;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const f = p.life / p.max;
        x.fillStyle = f > 0.6 ? p.col[0] : f > 0.3 ? p.col[1] : p.col[2];
        const sz = f > 0.7 ? 2 : 1;
        if (f > 0.15 || (Math.floor(now / 80) + k) % 2) x.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      }
      if (age < 5 || rockets.length || parts.length) this.fwRaf = requestAnimationFrame(step);
      else cv.classList.add('hidden');
    };
    this.fwRaf = requestAnimationFrame(step);
  }
}
