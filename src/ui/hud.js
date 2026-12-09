// Bedienoberfläche aus Holz (HTML über der Pixel-Welt, in logischen Pixeln).
import * as G from '../logic/game.js';
import { CARDS, COLOR_NAME, DECK } from '../data/cards.js';
import {
  iconUrl, clockUrl, handUrl, roundButtonUrl, cardArtUrl, crestUrl, portraitUrl,
  buildIconUrl, cardBackUrl, sunUrl, moonUrl, logoArt, titleCrownUrl, ribbonUrl, plankUrl,
  cornerUrl, woodUrl, sparkUrl, textWidth, RIBBON_TAIL,
  cardFrameUrl, plaqueUrl, pennantUrl, feltUrl,
  cmapIconUrl,
} from './uiart.js';
import { kindOf, C } from '../render/world.js';
import { CMAP_NAMES } from '../render/classicmaps.js';
import { artVersion } from '../pixel/sprites.js';

const img = (src, cls = '') => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
const ic = (name, cls = '') => img(iconUrl(name), cls);
const medal = name => img(roundButtonUrl(name), 'medal');
// Rotes Stoffband als Überschrift eines Fensters (genau so breit wie der Text)
const head = (text, icon) => {
  const w = textWidth(text, 9) + (icon ? 13 : 0) + 20;
  return `<div class="mhead"><div class="rib" style="width:${w + 2 * RIBBON_TAIL + 2}px;background-image:url(${ribbonUrl(w)})">${icon ? ic(icon) : ''}<span>${text}</span></div></div>`;
};
// Knopf als Holzbrett (kind: 'wood' oder 'royal' = blau mit Goldrand)
const plankBtn = (act, w, h, kind, inner, seed = 1, cls = '') =>
  `<button class="pbtn ${kind} ${cls}" data-act="${act}" style="width:${w}px;height:${h}px;background-image:url(${plankUrl(w, h, kind, seed)})">${inner}</button>`;
export const slot = (r, n, cls = '') => `<span class="slot ${cls}">${ic(r)}<b>${n}</b></span>`;
const costSlots = (cost, have) => Object.entries(cost).map(([r, n]) => slot(r, n, have && have[r] < n ? 'miss' : '')).join('');

// ---------- Karten ----------
// Kartendesign „Wappen“: Kartenfarbe mit Goldrahmen, Bild im Medaillon, Werte auf Wimpeln
export const CARD_W = 68, CARD_H = 96;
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
  if (c.fleet) b.push([c.fleet, c.fleet === 'gold' ? '1:1' : '2:1', 'boost', 'Handel']);
  if (c.protect || c.shield) b.push(['schild', '', 'shield', 'Schutz']);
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
  const city = c.color === 'red' ? ic('stadt', 'ctype') : '';
  const costHtml = `<div class="ccost">${Object.keys(cost).length ? costSlots(cost, o.have) : '<span class="free">kostenlos</span>'}</div>`;
  return `<${tag} class="card d-c ${c.color} ${o.cls || ''}" ${o.attrs || ''} style="background-image:url(${cardFrameUrl(c.color, CARD_W, CARD_H)})">
    <div class="cart">${img(cardArtUrl(kind, 60, 42, 'c', o.art))}<div class="bdgs">${badges(c)}</div></div>
    <div class="cname" style="font-size:${nameSize(c.name, c.color === 'red' ? 46 : 54)}px;background-image:url(${plaqueUrl(62)})">${city}<span>${c.name}</span></div>
    <div class="ctext">${c.text}</div>${costHtml}
  </${tag}>`;
}

// Startbild: Knopfspalte links (Querformat) und Unterkante des Schriftzugs, in logischen Pixeln
export const TITLE_MENU_X = 16, TITLE_MENU_W = 160, TITLE_LOGO_B = 92;

const BUILD = [['road', 'Straße'], ['settlement', 'Siedlung'], ['city', 'Stadt']];
const BUILD_NAME = { road: 'Straße', settlement: 'Siedlung', city: 'Stadt' };
const BUILD_GAIN = { road: 'Verbindet dein Fürstentum.', settlement: '+1 Siegpunkt, 2 neue Landschaften.', city: 'Aus einer Siedlung: +1 Siegpunkt.' };
const LAND_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };

const TEMPLATE = `
  <div id="top">
    <div id="player" class="frame">
      <div class="portrait"><img id="crest" alt=""></div>
      <div class="pinfo">
        <div class="pname" id="pname"></div>
        <div class="vp">${ic('krone')}<div class="bar"><div class="fill" id="vpfill"></div><span id="vptext"></span></div></div>
      </div>
    </div>
    <div id="resbar" class="frame"></div>
    <div id="powers" class="frame"></div>
  </div>
  <div id="clock" data-act="herald" title="Meldung des Tages">
    <div class="face">${img(clockUrl())}${img(handUrl(), 'hand')}</div>
    <div class="plaque frame" id="daytext"></div>
  </div>
  <div id="rbtns">
    <button class="rbtn" data-act="trade" id="tradeBtn" title="Handel mit der Bank">${img(roundButtonUrl('handel'))}</button>
    <button class="rbtn" data-act="market" id="marketBtn" title="Auslage ansehen und tauschen">${img(roundButtonUrl('auslage'))}</button>
    <button class="rbtn" data-act="menu" title="Menü">${img(roundButtonUrl('menue'))}</button>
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
  <div id="title" class="hidden"></div>
  <div id="toasts"></div>
  <div id="modalwrap" class="hidden"><div id="modal" class="frame"></div></div>
  <div id="flash"></div>
  <div id="clouds"><img class="cl l" alt=""><img class="cl r" alt=""></div>
  <div id="overlay" class="hidden"></div>
`;

export class Hud {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.root.innerHTML = TEMPLATE;
    this.$ = id => document.getElementById(id);
    // Holzmaserung und Goldecken für die Fenster
    this.root.style.setProperty('--wood', `url(${woodUrl()})`);
    for (let r = 0; r < 4; r++) this.root.style.setProperty(`--cn${r}`, `url(${cornerUrl(r)})`);
    // Grüner Filz unter der Auslage
    this.root.style.setProperty('--felt', `url(${feltUrl(32, 32)})`);
    this.trade = { give: null, get: null };
    this.swapSel = { give: null, get: null }; // Auswahl beim Wanderhändler
    this.tip = null; // Bauleisten-Hinweis ohne Baumodus (z. B. wenn Rohstoffe fehlen)
    this.root.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      e.stopPropagation();
      this.hideTileInfo();
      app.action(el.dataset.act, el.dataset);
    });
    // Namen in den Einstellungen: jede Änderung sofort übernehmen, Enter schließt die Tastatur
    this.root.addEventListener('input', e => {
      if (e.target.dataset.name !== undefined) app.setName(+e.target.dataset.name, e.target.value);
    });
    this.root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  }

  get set() { return this.app.settings; }
  // Siegpunkte zum Gewinnen: im Spiel aus dem Spielstand, im Startbild aus den Einstellungen
  winVp() { return this.app.screen === 'game' ? G.winTarget(this.g) : this.set.winVp; }

  get g() { return this.app.g; }

  // ---------- Alles neu anzeigen ----------
  update() {
    const app = this.app, g = this.g;
    const cur = g.current, vi = app.viewIdx;
    const me = g.players[cur], viewed = g.players[vi];
    const own = vi === cur;
    const canAct = app.canAct();
    const mode = app.mode;

    // Spieler oben links
    this.$('crest').src = crestUrl(vi);
    this.$('pname').textContent = viewed.name;
    const v = G.vp(g, vi);
    this.$('vpfill').style.width = `${Math.min(100, (v / G.winTarget(g)) * 100)}%`;
    this.$('vptext').textContent = `${v} / ${G.winTarget(g)}`;
    const t = G.totals(viewed);
    this.$('resbar').innerHTML = G.RES.map(r => `<span class="slot" title="${G.RES_NAME[r]}">${ic(r)}<b>${t[r]}</b></span>`).join('');
    this.$('powers').innerHTML =
      `<span class="slot ${g.knightOwner === vi ? 'owner' : ''}" title="Rittermacht (Stärke)">${ic('schwert')}<b>${G.strength(viewed)}</b></span>` +
      `<span class="slot ${g.millOwner === vi ? 'owner' : ''}" title="Handelsmacht">${ic('handel')}<b>${G.tradePoints(viewed)}</b></span>`;

    this.$('daytext').textContent = g.day ? `TAG ${g.day}` : 'TAG 1';

    // Bauleiste
    this.$('buildbar').classList.toggle('off', !own);
    this.$('buildbar').innerHTML = BUILD.map(([k, name]) => {
      const ok = canAct && me.stacks[k] > 0 && G.canAfford(me, G.COST[k]);
      const sel = (mode && mode.kind === k) || (!mode && this.tip === k);
      return `<button class="bslot ${sel ? 'sel' : ''} ${ok ? '' : 'dim'}" data-act="build" data-kind="${k}">
        ${img(buildIconUrl(k))}<span>${name}</span><i class="left">${me.stacks[k]}</i></button>`;
    }).join('');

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
      tipHtml = `<div class="ttl">${c.name}</div><div class="hint">Tippe ein leuchtendes Feld neben ${c.color === 'red' ? 'einer Stadt' : 'einer Siedlung oder Stadt'}.</div>${keepRoad}
        <button class="btn small" data-act="cancel">Abbrechen</button>`;
    } else if (mode && mode.kind === 'stars') {
      tipHtml = `<div class="ttl">Alchimist</div><div class="hint">Tippe eine deiner Landschaften. Am nächsten Morgen erntet sie, zusammen mit allen, die mit ihr ernten.</div>
        <button class="btn small" data-act="cancel">Abbrechen</button>`;
    } else if (mode || this.tip) {
      const k = mode ? mode.kind : this.tip;
      const tt = G.totals(me);
      const gainTxt = k === 'settlement' && me.scout ? '+1 Siegpunkt. Dein Kundschafter lässt dich die 2 Landschaften wählen.' : BUILD_GAIN[k];
      tipHtml = `<div class="ttl">${BUILD_NAME[k]} bauen</div><div class="row">${costSlots(G.COST[k], tt)}</div>
        <div class="hint">${mode ? 'Tippe ein leuchtendes Feld.' : me.stacks[k] ? 'Dir fehlen noch Rohstoffe.' : 'Dein Vorrat ist leer.'}</div>
        <div class="gain">${gainTxt}</div>
        ${mode ? '<button class="btn small" data-act="cancel">Abbrechen</button>' : ''}`;
    }
    tip.classList.toggle('hidden', !tipHtml || !own);
    tip.innerHTML = tipHtml;

    // Pfeil zum anderen Fürstentum
    const other = 1 - vi;
    this.$('viewtab').innerHTML = own
      ? `${ic('wolke')}<span>${g.players[other].name}</span><span class="mini">${ic('krone')}${G.vp(g, other)}</span>${ic('pfeil')}`
      : `${ic('pfeilL')}<span>Zurück</span>`;
    this.$('viewtab').disabled = !!g.pendingLand.length || !!app.busy;
    const vb = this.$('viewbanner');
    vb.classList.toggle('hidden', own);
    vb.innerHTML = `${ic('wolke')} Fürstentum von ${viewed.name} – nur ansehen`;

    // Aufgabe / Tipp unten links
    this.$('quest').innerHTML = `<span class="check"></span>${app.hint()}`;
    this.$('quest').classList.toggle('hidden', !this.set.hints);
    this.$('testtag').classList.toggle('hidden', !this.set.test);

    // Handkarten des Spielers am Zug
    const limit = G.handLimit(me);
    const tt = G.totals(me);
    this.$('hand').innerHTML = me.hand.map((id, i) => {
      const c = CARDS[id], cost = G.cardCost(me, id);
      const yellow = c.color === 'yellow';
      const ok = canAct && (yellow ? G.canPlayAction(g, cur, i) : G.canAfford(me, cost));
      const sel = mode && (mode.kind === 'card' || mode.kind === 'stars') && mode.idx === i;
      return cardFace(id, { cost, have: tt, cls: `${sel ? 'sel' : ''} ${ok ? '' : 'dim'}`, attrs: `data-act="card" data-idx="${i}"` });
    }).join('') + `<div class="handinfo frame">${me.hand.length}/${limit}</div>`;
    // Beim Platzieren rutschen die Karten nach unten, damit keine Bauplätze verdeckt sind
    const hand = this.$('hand');
    hand.classList.toggle('low', !!mode && app.targets.length > 0);
    // Viele Karten schieben sich übereinander, damit sie nebeneinander passen
    const n = me.hand.length;
    const ml = n > 1 ? Math.min(4, Math.floor((310 - 70 * n) / (n - 1))) : 4;
    hand.style.setProperty('--ml', `${ml}px`);

    // Offene Auslage: am Zugende zieht man daraus nach
    const mk = this.$('market');
    const drawing = g.phase === 'draw' && own && !app.busy;
    mk.classList.toggle('hidden', !drawing);
    if (drawing) {
      const need = limit - me.hand.length;
      mk.innerHTML = `<div class="ttl">${ic('auslage')}<span>Wähle ${need > 1 ? `noch <b>${need} Karten</b>` : '<b>1 Karte</b>'} aus der Auslage</span></div>
        <div class="row">${g.market.map((id, mi) => cardFace(id, { cost: G.cardCost(me, id), have: tt, attrs: `data-act="mpick" data-mi="${mi}"` })).join('')}</div>
        <div class="foot"><span class="deck">${img(cardBackUrl(), 'mini')}<b>${g.deck.length}</b> im Stapel</span>
          <button class="btn tiny" data-act="mrefresh" ${G.canRefresh(g, cur) ? '' : 'disabled'}>${ic('gold')}<span>1 Gold: 5 neue Karten</span></button></div>`;
    }

    const et = this.$('endturn');
    et.classList.toggle('hidden', g.phase !== 'action' || !own || g.winner !== null);
    et.disabled = !canAct;
    this.$('tradeBtn').disabled = !canAct;
    this.$('marketBtn').disabled = !canAct;
  }

  // ---------- Kleine Meldungen ----------
  toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast frame';
    el.innerHTML = msg;
    const box = this.$('toasts');
    box.appendChild(el);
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
  handoff(i, name, cb) {
    const o = this.$('overlay');
    o.className = 'handoff';
    o.innerHTML = `<div class="hbox frame">${img(crestUrl(i), 'bigcrest')}<div class="big">${name} ist am Zug</div><div class="hint">Gerät weitergeben und tippen</div></div>`;
    o.onclick = () => { o.onclick = null; cb(); };
  }

  // Nacht und Morgen (Einstellung „Schnell“: halb so lang)
  dayAnim(day, cb) {
    const o = this.$('overlay'), f = this.set.fast ? 0.5 : 1;
    o.onclick = null;
    o.className = 'night';
    o.innerHTML = `<div class="stars"></div><div class="sky">${img(moonUrl(), 'moon')}</div><div class="big">Die Nacht vergeht …</div>`;
    setTimeout(() => {
      o.className = 'dawn';
      o.innerHTML = `<div class="sky">${img(sunUrl(), 'sun')}</div><div class="big">Tag ${day}</div>`;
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
      d.className = p.kind === 'raeuber' ? 'evil' : '';
      d.innerHTML = `
        <div class="dtext">
          <div class="dname">${p.speaker || 'Herold'}</div>
          <div class="dtitle">${p.icon ? ic(p.icon) : ''}<span>${p.title}</span></div>
          ${p.text ? `<div class="dline">${p.text}</div>` : ''}
          ${(p.lines || []).map(l => `<div class="dline small">${l}</div>`).join('')}
          ${p.html || ''}
        </div>
        <div class="dport">${img(portraitUrl(p.kind === 'raeuber' ? 'raeuber' : 'herold'))}</div>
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

  clouds(mid, done) {
    const c = this.$('clouds'), f = this.set.fast ? 0.6 : 1;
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
  setCloudImages(left, right) {
    const [l, r] = this.root.querySelectorAll('#clouds .cl');
    l.src = left; r.src = right;
  }

  // ---------- Fenster ----------
  // size: '' (normal), 'narrow' (Menü) oder 'wide' (Einstellungen)
  openModal(html, size = '') {
    const m = this.$('modal');
    m.className = `frame ${size}`;
    m.innerHTML = html;
    this.$('modalwrap').className = '';
  }
  closeModal() { this.$('modalwrap').className = 'hidden'; }

  tradeModal() {
    const g = this.g, me = g.players[g.current];
    const t = G.totals(me);
    const rate = r => G.tradeRate(g, g.current, r);
    const row = (act, sel, dis, sub) => G.RES.map(r =>
      `<button class="rbox ${sel === r ? 'sel' : ''}" data-act="${act}" data-r="${r}" ${dis(r) ? 'disabled' : ''}>${ic(r)}<b>${t[r]}</b>${sub ? `<i>${sub(r)}</i>` : ''}</button>`).join('');
    const { give, get } = this.trade;
    const ok = give && get && give !== get && t[give] >= rate(give);
    this.openModal(`
      <div class="mtitle">${ic('handel')} Handel mit der Bank</div>
      <div class="mtext">Gib gleiche Rohstoffe ab und nimm dir <b>1 beliebigen</b>. Normal 3:1, Gold 2:1. Handelsflotten und der Hafen machen es billiger.</div>
      <div class="lbl">Ich gebe${give ? ` ${rate(give)}×` : ''}</div><div class="rrow">${row('tgive', give, r => t[r] < rate(r), r => `${rate(r)}:1`)}</div>
      <div class="lbl">Ich bekomme 1×</div><div class="rrow">${row('tget', get, r => G.capacity(me, r) < 1 || r === give)}</div>
      <div class="mbtns"><button class="btn" data-act="close">Fertig</button><button class="btn blue" data-act="tradeDo" ${ok ? '' : 'disabled'}>Tauschen</button></div>`);
  }

  // Gelbe Karte: zeigen, was sie macht, dann ausspielen
  actionModal(idx) {
    const g = this.g, me = g.players[g.current], id = me.hand[idx], c = CARDS[id];
    const can = G.canPlayAction(g, g.current, idx);
    this.openModal(`
      <div class="mtitle">${ic('karte')} ${c.name}</div>
      <div class="aw">${cardFace(id, { tag: 'div', cls: 'still' })}<div class="mtext">${c.info}<div class="free2">Aktionskarten kosten nichts. Danach kommt die Karte unter den Stapel.</div></div></div>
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
      body = `<div class="mtext">Nimm ${op.name} <b>1 Rohstoff</b> deiner Wahl weg.</div>
        <div class="lbl">Rohstoffe von ${op.name}</div>${row('pres', G.totals(op), null, r => o.options.includes(r))}`;
    } else if (o.kind === 'lose') {
      body = `<div class="mtext">Gib <b>1 Rohstoff</b> deiner Wahl ab.</div>
        <div class="lbl">Deine Rohstoffe</div>${row('pres', t, null, r => o.options.includes(r))}`;
    } else if (o.kind === 'swap') {
      const { give, get } = this.swapSel;
      body = `<div class="mtext">Tausche einen Rohstoff gegen einen anderen deiner Wahl. Noch <b>${o.n}</b> ${o.n > 1 ? 'Tausche' : 'Tausch'}.</div>
        <div class="lbl">Ich gebe 1×</div>${row('sgive', t, give, r => o.options.includes(r))}
        <div class="lbl">Ich bekomme 1×</div>${row('sget', t, get, r => G.capacity(me, r) > 0 && r !== give)}
        <div class="mbtns"><button class="btn" data-act="pskip">Fertig</button><button class="btn blue" data-act="sdo" ${give && get && give !== get ? '' : 'disabled'}>Tauschen</button></div>`;
    } else if (o.kind === 'spy') {
      body = `<div class="mtext">Das sind die Handkarten von ${op.name}. Nimm dir eine davon.</div>
        <div class="cards">${op.hand.map((id, i) => cardFace(id, { attrs: `data-act="pspy" data-idx="${i}"` })).join('')}</div>`;
    }
    const icon = { gain: 'sonne', steal: 'handel', swap: 'handel', spy: 'lupe', lose: 'kampf' }[o.kind];
    this.openModal(`<div class="mtitle">${ic(icon)} ${o.why}</div>${body}`, o.kind === 'spy' ? 'xwide' : '');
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
    if (!c) { this.hideTileInfo(); return false; }
    const near = G.neighbors(p, x, y);
    let side = '', main = '', rel = [];
    const box = (headCls, title, body) => `<div class="tibox"><div class="tihead ${headCls}">${title}</div><div class="titext">${body}</div></div>`;
    if (c.type === 'building') {
      const card = CARDS[c.id], extra = [];
      if (card.boost) {
        const l = near.filter(o => o.c.type === 'land' && o.c.res === card.boost);
        rel = l.map(o => [o.x, o.y]);
        extra.push(l.length ? `Verdoppelt hier ${l.length === 1 ? `1 ${G.LAND_NAME[card.boost]}` : `${l.length}× ${G.LAND_NAME[card.boost]}`}.` : `Noch kein ${G.LAND_NAME[card.boost]} daneben.`);
      }
      if (card.protect) {
        const l = near.filter(o => o.c.type === 'land');
        rel = l.map(o => [o.x, o.y]);
        extra.push(`Schützt hier ${l.length} Landschaft${l.length === 1 ? '' : 'en'}.`);
      }
      main = cardFace(c.id, { tag: 'div', cls: 'still' });
      side = box(card.color, COLOR_NAME[card.color], card.info + extra.map(e => `<div class="tiline">${ic('haken')}<span>${e}</span></div>`).join(''));
    } else if (c.type === 'land') {
      const lines = [];
      const boosters = near.filter(o => o.c.type === 'building' && CARDS[o.c.id].boost === c.res);
      const guards = near.filter(o => o.c.type === 'building' && CARDS[o.c.id].protect);
      if (boosters.length) { lines.push(`Doppelte Ernte durch <b>${CARDS[boosters[0].c.id].name}</b>`); rel.push(...boosters.map(o => [o.x, o.y])); }
      if (guards.length) { lines.push('Vor Räubern und Feuer geschützt (<b>Lager</b>)'); rel.push(...guards.map(o => [o.x, o.y])); }
      const pips = [0, 1, 2].map(i => `<i class="${i < c.stock ? 'on' : ''}"></i>`).join('');
      main = `<div class="tiland">${img(cardArtUrl(LAND_KIND[c.res], 52, 40))}<div class="pips">${pips}</div></div>`;
      side = box('land', G.LAND_NAME[c.res], `Bringt <b>${G.RES_NAME[c.res]}</b> ${ic(c.res, 'inl')}. Hier liegen <b>${c.stock} von 3</b>.
        ${c.stock >= 3 ? '<div class="tiline warn">Voll: Weitere Ernte geht verloren.</div>' : ''}
        ${lines.map(e => `<div class="tiline">${ic('haken')}<span>${e}</span></div>`).join('')}`);
    } else if (c.type === 'settlement' || c.type === 'city') {
      const city = c.type === 'city', free = G.freeSlots(p, x, y), max = city ? 4 : 2;
      rel = near.filter(o => o.c.type === 'building').map(o => [o.x, o.y]);
      main = `<div class="tiland">${img(cardArtUrl(c.type, 52, 40))}</div>`;
      side = box(city ? 'red' : 'land', city ? 'Stadt' : 'Siedlung',
        `${ic('krone', 'inl')} <b>${city ? 2 : 1} Siegpunkt${city ? 'e' : ''}</b><br>Ausbauplätze: <b>${free} von ${max} frei</b>.
        <div class="tiline">${ic('karte')}<span>${city ? 'Grüne und rote Karten passen hierher.' : 'Grüne Karten passen hierher. Als Stadt (3 Erz, 2 Getreide) auch rote.'}</span></div>`);
    } else if (c.type === 'road') {
      main = `<div class="tiland">${img(buildIconUrl('road'), 'road')}</div>`;
      side = box('land', 'Straße', 'Verbindet dein Fürstentum. Neben einer Straße kannst du eine neue Siedlung bauen.');
    }
    const el = this.$('tileinfo');
    el.innerHTML = `<div class="tiwrap frame">${main}${side}</div>`;
    el.className = '';
    // Neben das Feld setzen, mit einer Feldbreite Abstand (so bleiben die Nachbarfelder sichtbar):
    // rechts, sonst links, notfalls direkt daneben; nie aus dem Bild
    const pos = app.toScreen(app.world.cellPos(x, y)), cw = C * pos.z, W = el.offsetWidth, H = el.offsetHeight;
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
    const sub = 'Ein Fürstentum im Tal', rw = textWidth(sub, 8) + 24, W = TITLE_MENU_W;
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
        ${info ? plankBtn('tcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>${info.modeName} · Tag ${info.day} · ${info.pair}</small></span>`, 1, 'big') : ''}
        ${plankBtn('tplay', W, info ? 26 : 30, info ? 'wood' : 'royal', `${medal('krone')}<span>Spielen<small>Klassisch oder Experimentell</small></span>`, 2, 'big')}
        <div class="trow">
          ${plankBtn('settings', (W - 4) / 2, 22, 'wood', `${ic('zahnrad')}<span>Einstellungen</span>`, 3)}
          ${plankBtn('rules', (W - 4) / 2, 22, 'wood', `${ic('buch')}<span>Regeln</span>`, 4)}
        </div>
      </div>`;
    this.placeTitle(layout);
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
        ${plankBtn('pclassic', W, 30, 'royal', `${medal('krone')}<span>Klassisch<small>Wie in den Regeln: eine Reihe</small></span>`, 11, 'big')}
        ${plankBtn('pexp', W, 30, 'wood', `${medal('trank')}<span>Experimentell<small>Freie Fläche, neue Ideen</small></span>`, 12, 'big')}
      </div>
      <div class="mbtns">${plankBtn('close', 72, 22, 'wood', '<span>Zurück</span>', 13)}</div>`, 'narrow');
  }

  // Eine Spielart: gespeichertes Spiel fortsetzen oder neu beginnen
  modeModal(mode, info) {
    const W = 168, exp = mode === 'exp';
    const about = exp
      ? 'Freie Fläche: Du baust Straßen und Siedlungen in alle Richtungen, auch nach oben und unten. Hier probieren wir neue Ideen aus.'
      : 'Wie in den Regeln: Siedlungen und Straßen liegen in einer Reihe, du baust nach links und rechts. Landschaften liegen schräg darüber und darunter, Ausbauten direkt über und unter dem Ort.';
    this.openModal(`
      ${head(exp ? 'Experimentell' : 'Klassisch', exp ? 'trank' : 'krone')}
      <div class="mtext">${about}</div>
      <div class="mlist">
        ${info ? plankBtn('pcont', W, 30, 'royal', `${medal('pfeil')}<span>Fortsetzen<small>Tag ${info.day} · ${info.pair}</small></span>`, 14, 'big') : ''}
        ${plankBtn('tnew', W, 30, info ? 'wood' : 'royal', `${medal(exp ? 'trank' : 'krone')}<span>Neues Spiel<small>2 Spieler, ein Gerät</small></span>`, 15, 'big')}
      </div>
      <div class="mbtns">${plankBtn('tplay', 72, 22, 'wood', '<span>Zurück</span>', 16)}</div>`, 'narrow');
  }

  // Vor einem neuen Spiel: das gespeicherte geht verloren
  confirmNewModal(info) {
    this.openModal(`
      ${head('Neues Spiel beginnen?', 'krone')}
      <div class="mtext">Dein gespeichertes Spiel (${info.modeName}, Tag ${info.day}, ${info.names}) wird dabei ersetzt.</div>
      <div class="mbtns">${plankBtn('pmode', 76, 22, 'wood', '<span>Abbrechen</span>', 8)}${plankBtn('tnewok', 84, 22, 'royal', '<span>Neues Spiel</span>', 9)}</div>`);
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
        ${plankBtn('tomenu', W, 24, 'wood', `${medal('stadt')}<span>Hauptmenü</span>`, 8)}
      </div>
      <div class="note">Das Spiel wird nach jedem Schritt automatisch gespeichert.</div>`, 'narrow');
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
      <div class="sgrid">
        <div class="spanel">
          <div class="shead">Spieler</div>
          <div class="names">${name(0)}${name(1)}</div>
          <div class="snote">Tippe auf einen Namen, um ihn zu ändern.</div>
        </div>
        <div class="spanel">
          <div class="shead">Siegpunkte zum Gewinnen</div>
          <div class="vtiles">${tiles}</div>
          ${inGame && s.winVp !== G.winTarget(this.g) ? `<div class="snote">Gilt ab dem nächsten Spiel (jetzt ${G.winTarget(this.g)}).</div>` : ''}
        </div>
      </div>
      <div class="sgrid">
        <div class="spanel">
          <div class="shead">Kartenbilder</div>
          <div class="snote">Jedes Gebäude und jede Figur gibt es in 3 Versionen.</div>
          <div class="srow2">${plankBtn('gallery', 104, 20, 'wood', `${ic('auslage')}<span>Alle Karten ansehen</span>`, 12)}</div>
        </div>
        <div class="spanel">
          <div class="shead">Landschaft im klassischen Spiel</div>
          <div class="vtiles maps">${[1, 2, 3, 4].map(v => `<button class="vtile ${s.cmap === v ? 'sel' : ''}" data-act="set" data-k="cmap" data-v="${v}">${img(cmapIconUrl(v), 'mapic')}<span>${CMAP_NAMES[v]}</span></button>`).join('')}</div>
        </div>
      </div>
      <div class="spanel">
        <div class="shead">Spielgefühl</div>
        ${sw('fast', 'Schnelle Übergänge', 'Nacht und Wolken ziehen schneller vorbei')}
        ${sw('hints', 'Tipps anzeigen', 'Hinweise unten links im Spiel')}
        ${sw('shake', 'Wackeln bei Räubern', 'Der Bildschirm bebt bei einem Überfall')}
        ${sw('test', 'Testmodus: unendlich Rohstoffe', 'Alle Landschaften beider Spieler sind immer voll')}
      </div>
      <div class="mbtns">${plankBtn('back', 72, 22, 'royal', '<span>Fertig</span>', 10)}</div>`, 'wide');
  }

  // Alle Karten der Basis-Version: jede Karte mit ihren 3 Bildversionen nebeneinander
  // (Vergleich, antippen wählt) oder nur mit den gewählten Bildern (mit Anzahl im Stapel)
  galleryModal(mode) {
    if (mode) this.gmode = mode;
    const cmp = (this.gmode || 'cmp') === 'cmp';
    const count = {};
    DECK.forEach(id => { count[id] = (count[id] || 0) + 1; });
    const n = id => count[id] > 1 ? `<i>${count[id]}×</i>` : '';
    const group = (color, title) => {
      const ids = Object.keys(CARDS).filter(id => CARDS[id].color === color && count[id]);
      const body = cmp
        ? ids.map(id => `<div class="grow">${ART_VERSIONS.map(v => `<button class="gcard ${artVersion(id) === v ? 'cur' : ''}" data-act="gart" data-id="${id}" data-v="${v}">${cardFace(id, { tag: 'div', cls: 'still', art: v })}${v === 3 ? n(id) : ''}</button>`).join('')}</div>`).join('')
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
      ${head('So spielt man Kronental', 'buch')}
      <div class="help">
        <p>${ic('krone')}<span>Wer zuerst <b>${this.winVp()} Siegpunkte</b> hat, wird Herzog von Kronental.</span></p>
        <p>${ic('sonne')}<span>Nach jedem Zug bricht ein <b>neuer Tag</b> an. Ein Teil deiner Landschaften trägt dann Ernte, und der Herold verkündet ein Ereignis. Tippe auf die Uhr, um die Meldung noch einmal zu sehen.</span></p>
        <p>${ic('holz')}<span>Die goldenen Punkte zeigen, wie viele Rohstoffe auf einer Landschaft liegen (höchstens 3).</span></p>
        <p>${img(buildIconUrl('settlement'), 'hicon')}<span>Baue Straßen, Siedlungen (1 Punkt) und Städte (2 Punkte). Jede Siedlung bringt 2 neue Landschaften. Jeder hat 10 Straßen, 5 Siedlungen und 4 Städte im Vorrat.</span></p>
        <p>${ic('stadt')}<span><b>Klassisch</b> liegen Siedlungen und Straßen in einer Reihe: Du baust nach links und rechts, Landschaften kommen schräg darüber und darunter, Ausbauten direkt über und unter den Ort. <b>Experimentell</b> baust du frei in alle Richtungen.</span></p>
        <p>${ic('karte')}<span>Grüne Karten legst du neben deine Siedlungen (2 Plätze) und Städte (4 Plätze), rote nur an Städte. <b>Gelbe Aktionskarten</b> sind kostenlos: einmal ausspielen, danach kommen sie unter den Stapel.</span></p>
        <p>${ic('auslage')}<span><b>Die Auslage:</b> 5 Karten liegen immer offen. Am Ende deines Zugs suchst du dir daraus Karten bis zu deinem Handkartenlimit (3) aus. Für 1 Gold gibt es einmal pro Zug 5 neue Karten.</span></p>
        <p>${ic('tausch')}<span>Einmal pro Zug darfst du eine Handkarte gegen eine Karte der Auslage tauschen (runder Knopf oben rechts).</span></p>
        <p>${ic('lupe')}<span>Tippe auf ein gebautes Feld, um zu sehen, was es kann. Mit der Maus reicht es, darüberzufahren.</span></p>
        <p>${ic('sonne')}<span>Bei manchen Ereignissen suchst du dir einen Rohstoff aus. Trifft es deinen Gegner, wählt er, sobald er am Zug ist.</span></p>
        <p>${ic('raeuber')}<span>Räuber: Wer mehr als 7 Rohstoffe hat, verliert alle Wolle und alles Gold. Das Befestigte Lager schützt die Landschaften daneben.</span></p>
        <p>${ic('schwert')}<span>Die größte Rittermacht und die größte Handelsmacht ${ic('handel', 'inl')} bringen je 1 Punkt (jeweils mindestens 3).</span></p>
        <p>${ic('handel')}<span>Handel mit der Bank: 3 gleiche gegen 1 beliebigen, Gold 2:1. Handelsflotten tauschen ihren Rohstoff 2:1.</span></p>
      </div>
      <div class="mbtns">${plankBtn('back', 72, 22, 'royal', '<span>Zurück</span>', 11)}</div>`);
  }

  winner(i, name) {
    this.openModal(`
      <div class="win">${img(crestUrl(i), 'bigcrest')}<div class="mtitle">${name} wird Herzog von Kronental!</div>
      <div class="mtext">${ic('krone')} ${G.vp(this.g, i)} Siegpunkte</div></div>
      <div class="mbtns"><button class="btn" data-act="tomenu">Hauptmenü</button><button class="btn blue" data-act="newgame">Neues Spiel</button></div>`);
  }
}
