// Bedienoberfläche aus Holz (HTML über der Pixel-Welt, in logischen Pixeln).
import * as G from '../logic/game.js';
import { CARDS } from '../data/cards.js';
import {
  iconUrl, clockUrl, handUrl, roundButtonUrl, cardArtUrl, crestUrl, portraitUrl,
  buildIconUrl, cardBackUrl, sunUrl, moonUrl, logoArt, titleCrownUrl, ribbonUrl, plankUrl,
  cornerUrl, woodUrl, sparkUrl, textWidth, RIBBON_TAIL,
} from './uiart.js';
import { kindOf } from '../render/world.js';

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
// Kleine Karte zum Antippen in Fenstern (Suchen, Tauschen, Spion)
const pickCard = (id, attrs) => {
  const c = CARDS[id];
  return `<button class="pick ${c.color}" ${attrs}><div class="pname">${c.name}</div>${img(cardArtUrl(kindOf({ type: 'building', id }), 34, 24))}<div class="pcost">${costSlots(c.cost)}</div></button>`;
};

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
    <button class="rbtn" data-act="swap" id="swapBtn" title="Karte tauschen">${img(roundButtonUrl('tausch'))}</button>
    <button class="rbtn" data-act="menu" title="Menü">${img(roundButtonUrl('menue'))}</button>
  </div>
  <div id="buildbar" class="frame"></div>
  <div id="buildtip" class="frame hidden"></div>
  <button id="viewtab" class="frame" data-act="view"></button>
  <div id="viewbanner" class="frame hidden"></div>
  <div id="quest" class="frame"></div>
  <div id="hand"></div>
  <div id="stacks" class="frame hidden"></div>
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
    this.trade = { give: null, get: null };
    this.swapSel = { give: null, get: null }; // Auswahl beim Wanderhändler
    this.tip = null; // Bauleisten-Hinweis ohne Baumodus (z. B. wenn Rohstoffe fehlen)
    this.root.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      e.stopPropagation();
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
      tipHtml = `<div class="ttl">Sterndeuterin</div><div class="hint">Tippe eine deiner Landschaften. Am nächsten Morgen erntet sie, zusammen mit allen, die mit ihr ernten.</div>
        <button class="btn small" data-act="cancel">Abbrechen</button>`;
    } else if (mode || this.tip) {
      const k = mode ? mode.kind : this.tip;
      const tt = G.totals(me);
      const gainTxt = k === 'settlement' && me.scout ? '+1 Siegpunkt. Dein Späher lässt dich die 2 Landschaften wählen.' : BUILD_GAIN[k];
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

    // Handkarten des Spielers am Zug
    const limit = G.handLimit(me);
    const tt = G.totals(me);
    this.$('hand').innerHTML = me.hand.map((id, i) => {
      const c = CARDS[id];
      const yellow = c.color === 'yellow';
      const ok = canAct && (yellow ? G.canPlayAction(g, cur, i) : G.canAfford(me, c.cost));
      const sel = mode && (mode.kind === 'card' || mode.kind === 'stars') && mode.idx === i;
      return `<button class="card ${c.color} ${sel ? 'sel' : ''} ${ok ? '' : 'dim'}" data-act="card" data-idx="${i}">
        <div class="cname">${c.name}</div>
        <div class="cart">${img(cardArtUrl(kindOf({ type: 'building', id }), 60, 30))}</div>
        <div class="ctext">${c.text}${c.color === 'red' ? '<br><em>Nur an Stadt.</em>' : ''}</div>
        <div class="ccost">${Object.keys(c.cost).length ? costSlots(c.cost, tt) : '<span class="free">kostenlos</span>'}</div>
      </button>`;
    }).join('') + `<div class="handinfo frame">${me.hand.length}/${limit}</div>`;
    // Beim Platzieren rutschen die Karten nach unten, damit keine Bauplätze verdeckt sind
    const hand = this.$('hand');
    hand.classList.toggle('low', !!mode && app.targets.length > 0);
    // Viele Karten schieben sich übereinander, damit sie nebeneinander passen
    const n = me.hand.length;
    const ml = n > 1 ? Math.min(4, Math.floor((300 - 68 * n) / (n - 1))) : 4;
    hand.style.setProperty('--ml', `${ml}px`);

    // Nachziehstapel
    const st = this.$('stacks');
    const drawing = g.phase === 'draw' && own && !app.busy;
    st.classList.toggle('hidden', !drawing);
    if (drawing) {
      const need = limit - me.hand.length;
      const canSearch = G.totalStock(me) >= 2;
      st.innerHTML = `<div class="ttl">Ziehe noch ${need} Karte${need > 1 ? 'n' : ''}</div>
        <div class="row">${g.cardStacks.map((s, i) => `
          <div class="stk">
            <button class="cardback" data-act="draw" data-si="${i}" ${s.length ? '' : 'disabled'}>${img(cardBackUrl())}<i>${s.length}</i></button>
            <button class="btn tiny" data-act="search" data-si="${i}" ${s.length && canSearch ? '' : 'disabled'} title="Durchsuchen für 2 Rohstoffe">${ic('lupe')}<span>suchen</span></button>
          </div>`).join('')}</div>
        <div class="hint">Tippe einen Stapel. Suchen kostet 2 Rohstoffe.</div>`;
    }

    const et = this.$('endturn');
    et.classList.toggle('hidden', g.phase !== 'action' || !own || g.winner !== null);
    et.disabled = !canAct;
    this.$('tradeBtn').disabled = !canAct;
    this.$('swapBtn').disabled = !canAct || !G.canSwap(g, cur);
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
    const me = this.g.players[this.g.current];
    const t = G.totals(me);
    const row = (act, sel, dis) => G.RES.map(r =>
      `<button class="rbox ${sel === r ? 'sel' : ''}" data-act="${act}" data-r="${r}" ${dis(r) ? 'disabled' : ''}>${ic(r)}<b>${t[r]}</b></button>`).join('');
    const { give, get } = this.trade;
    const ok = give && get && give !== get;
    this.openModal(`
      <div class="mtitle">${ic('handel')} Handel mit der Bank</div>
      <div class="mtext">Gib <b>3 gleiche</b> Rohstoffe ab und nimm dir <b>1 beliebigen</b>.</div>
      <div class="lbl">Ich gebe 3×</div><div class="rrow">${row('tgive', give, r => t[r] < 3)}</div>
      <div class="lbl">Ich bekomme 1×</div><div class="rrow">${row('tget', get, r => G.capacity(me, r) < 1 || r === give)}</div>
      <div class="mbtns"><button class="btn" data-act="close">Fertig</button><button class="btn blue" data-act="tradeDo" ${ok ? '' : 'disabled'}>Tauschen</button></div>`);
  }

  searchModal(si) {
    const g = this.g;
    this.openModal(`
      <div class="mtitle">${ic('lupe')} Stapel ${si + 1} durchsuchen</div>
      <div class="mtext">Nimm dir eine Karte deiner Wahl. Kostet <b>2 Rohstoffe</b> (von deinen vollsten Landschaften).</div>
      <div class="picks">${g.cardStacks[si].map((id, i) => pickCard(id, `data-act="pick" data-si="${si}" data-idx="${i}"`)).join('')}</div>
      <div class="mbtns"><button class="btn" data-act="close">Abbrechen</button></div>`);
  }

  // Gelbe Karte: zeigen, was sie macht, dann ausspielen
  actionModal(idx) {
    const g = this.g, me = g.players[g.current], id = me.hand[idx], c = CARDS[id];
    const can = G.canPlayAction(g, g.current, idx);
    this.openModal(`
      <div class="mtitle">${ic('karte')} ${c.name}</div>
      <div class="aw">${img(cardArtUrl(kindOf({ type: 'building', id }), 50, 36), 'aart')}<div class="mtext">${c.info}</div></div>
      <div class="lbl">Kosten</div><div class="crow">${costSlots(c.cost, G.totals(me))}</div>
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
    } else if (o.kind === 'swap') {
      const { give, get } = this.swapSel;
      body = `<div class="mtext">Tausche einen Rohstoff gegen einen anderen deiner Wahl. Noch <b>${o.n}</b> ${o.n > 1 ? 'Tausche' : 'Tausch'}.</div>
        <div class="lbl">Ich gebe 1×</div>${row('sgive', t, give, r => o.options.includes(r))}
        <div class="lbl">Ich bekomme 1×</div>${row('sget', t, get, r => G.capacity(me, r) > 0 && r !== give)}
        <div class="mbtns"><button class="btn" data-act="pskip">Fertig</button><button class="btn blue" data-act="sdo" ${give && get && give !== get ? '' : 'disabled'}>Tauschen</button></div>`;
    } else if (o.kind === 'spy') {
      body = `<div class="mtext">Das sind die Handkarten von ${op.name}. Nimm dir eine davon.</div>
        <div class="picks">${op.hand.map((id, i) => pickCard(id, `data-act="pspy" data-idx="${i}"`)).join('')}</div>`;
    }
    const icon = { gain: 'sonne', steal: 'handel', swap: 'handel', spy: 'lupe' }[o.kind];
    this.openModal(`<div class="mtitle">${ic(icon)} ${o.why}</div>${body}`);
  }

  // Späher: Landschaften für die neue Siedlung aussuchen
  scoutModal() {
    const g = this.g, ch = G.scoutChoices(g);
    this.openModal(`
      <div class="mtitle">${ic('lupe')} Der Späher berichtet</div>
      <div class="mtext">Such dir ${g.scoutPick > 1 ? '<b>2 Landschaften</b>' : '<b>noch 1 Landschaft</b>'} für deine neue Siedlung aus.</div>
      <div class="lands">${G.RES.filter(r => ch[r]).map(r => `<button class="lbox" data-act="scout" data-r="${r}">
        ${img(cardArtUrl(LAND_KIND[r], 26, 26))}<span>${G.LAND_NAME[r]}</span><i>${ch[r]}×</i></button>`).join('')}</div>`);
  }

  // Karte tauschen: erst die Handkarte wählen, dann den Stapel
  swapModal(idx) {
    const g = this.g, me = g.players[g.current];
    if (idx === undefined) {
      this.openModal(`
        <div class="mtitle">${ic('tausch')} Karte tauschen</div>
        <div class="mtext">Einmal pro Zug: Lege eine Handkarte unter einen Stapel und nimm dafür dessen oberste Karte. Welche Karte gibst du ab?</div>
        <div class="picks">${me.hand.map((id, i) => pickCard(id, `data-act="swpick" data-idx="${i}"`)).join('')}</div>
        <div class="mbtns"><button class="btn" data-act="close">Abbrechen</button></div>`);
      return;
    }
    this.openModal(`
      <div class="mtitle">${ic('tausch')} Karte tauschen</div>
      <div class="mtext">Du gibst <b>${CARDS[me.hand[idx]].name}</b> ab. Von welchem Stapel nimmst du die oberste Karte?</div>
      <div class="backs">${g.cardStacks.map((s, i) => `<button class="cardback" data-act="swstack" data-idx="${idx}" data-si="${i}" ${s.length ? '' : 'disabled'}>${img(cardBackUrl())}<i>${s.length}</i></button>`).join('')}</div>
      <div class="mbtns"><button class="btn" data-act="swap">Zurück</button><button class="btn" data-act="close">Abbrechen</button></div>`);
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
        ${info ? plankBtn('tcont', W, 30, 'royal', `${medal('pfeil')}<span>Weiterspielen<small>Tag ${info.day} · ${info.pair}</small></span>`, 1, 'big') : ''}
        ${plankBtn('tnew', W, info ? 26 : 30, info ? 'wood' : 'royal', `${medal('krone')}<span>Neues Spiel<small>2 Spieler, ein Gerät</small></span>`, 2, 'big')}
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

  // Vor einem neuen Spiel: das gespeicherte geht verloren
  confirmNewModal(info) {
    this.openModal(`
      ${head('Neues Spiel beginnen?', 'krone')}
      <div class="mtext">Dein gespeichertes Spiel (Tag ${info.day}, ${info.names}) wird dabei ersetzt.</div>
      <div class="mbtns">${plankBtn('close', 76, 22, 'wood', '<span>Abbrechen</span>', 8)}${plankBtn('tnewok', 84, 22, 'royal', '<span>Neues Spiel</span>', 9)}</div>`);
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
      <div class="spanel">
        <div class="shead">Spielgefühl</div>
        ${sw('fast', 'Schnelle Übergänge', 'Nacht und Wolken ziehen schneller vorbei')}
        ${sw('hints', 'Tipps anzeigen', 'Hinweise unten links im Spiel')}
        ${sw('shake', 'Wackeln bei Räubern', 'Der Bildschirm bebt bei einem Überfall')}
      </div>
      <div class="mbtns">${plankBtn('back', 72, 22, 'royal', '<span>Fertig</span>', 10)}</div>`, 'wide');
  }

  helpModal() {
    this.openModal(`
      ${head('So spielt man Kronental', 'buch')}
      <div class="help">
        <p>${ic('krone')}<span>Wer zuerst <b>${this.winVp()} Siegpunkte</b> hat, wird Herzog von Kronental.</span></p>
        <p>${ic('sonne')}<span>Nach jedem Zug bricht ein <b>neuer Tag</b> an. Ein Teil deiner Landschaften trägt dann Ernte, und der Herold verkündet ein Ereignis. Tippe auf die Uhr, um die Meldung noch einmal zu sehen.</span></p>
        <p>${ic('holz')}<span>Die goldenen Punkte zeigen, wie viele Rohstoffe auf einer Landschaft liegen (höchstens 3).</span></p>
        <p>${img(buildIconUrl('settlement'), 'hicon')}<span>Baue Straßen, Siedlungen (1 Punkt) und Städte (2 Punkte). Jede Siedlung bringt 2 neue Landschaften. Jeder hat 10 Straßen, 5 Siedlungen und 4 Städte im Vorrat.</span></p>
        <p>${ic('karte')}<span>Grüne und rote Karten legst du neben deine Siedlungen (2 Plätze) und Städte (4 Plätze), rote nur an Städte. <b>Gelbe Aktionskarten</b> spielst du einmal aus, danach kommen sie zurück unter einen Stapel.</span></p>
        <p>${ic('tausch')}<span>Einmal pro Zug darfst du eine Handkarte gegen die oberste Karte eines Stapels tauschen. Beim Nachziehen kannst du für 2 Rohstoffe einen Stapel durchsuchen.</span></p>
        <p>${ic('sonne')}<span>Bei manchen Ereignissen suchst du dir einen Rohstoff aus. Trifft es deinen Gegner, wählt er, sobald er am Zug ist.</span></p>
        <p>${ic('raeuber')}<span>Räuber: Wer mehr als 7 Rohstoffe hat, verliert alle Wolle und alles Gold. Das Lager schützt.</span></p>
        <p>${ic('schwert')}<span>Die größte Rittermacht und die größte Handelsmacht ${ic('handel', 'inl')} bringen je 1 Punkt.</span></p>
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
