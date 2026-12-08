// Bedienoberfläche als HTML über dem Spielfeld (gut für Touch und scharfe Schrift).
import * as G from './logic/game.js';
import { CARDS } from './data/cards.js';

export const ICON = { holz: '🪵', lehm: '🧱', wolle: '🐑', getreide: '🌾', erz: '🪨', gold: '🪙' };
const LAND_ICON = { holz: '🌲', lehm: '⛰', wolle: '🐑', getreide: '🌾', erz: '🏔', gold: '✨' };
const costHtml = cost => Object.entries(cost).map(([r, n]) => ICON[r].repeat(n)).join(' ');

const TEMPLATE = `
  <div id="top" class="panel">
    <div id="res"></div>
    <div id="center"><div id="day"></div><div id="turn"></div></div>
    <div id="score"></div>
  </div>
  <button id="viewBtn" class="btn" data-act="view"></button>
  <div id="viewTag" class="panel hidden"></div>
  <div id="buildbar"></div>
  <div id="hand"></div>
  <div id="side">
    <div id="stacks" class="panel hidden"></div>
    <button id="tradeBtn" class="btn" data-act="trade">⚖️ Handel (3:1)</button>
    <button id="endBtn" class="btn primary" data-act="end">Zug beenden 🌙</button>
  </div>
  <div id="modebar" class="panel hidden"><span id="modeText"></span><button id="cancelBtn" class="btn small" data-act="cancel">Abbrechen</button></div>
  <div id="banner" class="panel hidden"></div>
  <div id="overlay" class="hidden"></div>
  <div id="clouds">${'<div class="cloud l"></div><div class="cloud r"></div>'.repeat(3)}</div>
  <div id="modal" class="hidden"></div>
  <div id="toasts"></div>
`;

export class UI {
  constructor(scene) {
    this.s = scene;
    this.root = document.getElementById('ui');
    this.root.innerHTML = TEMPLATE;
    this.$ = id => document.getElementById(id);
    this.trade = { give: null, get: null };
    this.root.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      this.action(el.dataset.act, el.dataset);
    });
  }

  get g() { return this.s.g; }

  action(act, d) {
    const s = this.s, g = this.g;
    switch (act) {
      case 'build': s.chooseBuild({ kind: d.kind }); break;
      case 'card': s.chooseBuild({ kind: 'card', idx: +d.idx }); break;
      case 'cancel': s.setMode(null); break;
      case 'view': s.switchView(s.viewIdx === g.current ? 1 - g.current : g.current); break;
      case 'end': s.requestEnd(); break;
      case 'draw': if (G.drawFrom(g, +d.si)) s.afterDraw(); break;
      case 'search': this.searchModal(+d.si); break;
      case 'pick':
        if (G.searchTake(g, +d.si, +d.idx)) { this.closeModal(); s.renderBoard(); s.afterDraw(); }
        else this.toast('Du brauchst mindestens 2 Rohstoffe.');
        break;
      case 'trade': this.trade = { give: null, get: null }; this.tradeModal(); break;
      case 'tgive': this.trade.give = d.r; this.tradeModal(); break;
      case 'tget': this.trade.get = d.r; this.tradeModal(); break;
      case 'tradeDo':
        if (G.bankTrade(g, this.trade.give, this.trade.get)) {
          this.toast(`Getauscht: 3 ${ICON[this.trade.give]} → 1 ${ICON[this.trade.get]}`);
          this.trade = { give: null, get: null };
          s.renderBoard(); this.update(); this.tradeModal();
        } else this.toast('Tausch nicht möglich.');
        break;
      case 'close': this.closeModal(); break;
      case 'newgame': this.closeModal(); s.newGame(); break;
    }
  }

  update() {
    const g = this.g, s = this.s;
    const cur = g.current, vi = s.viewIdx;
    const me = g.players[cur], viewed = g.players[vi];
    const t = G.totals(viewed);
    this.$('res').innerHTML = G.RES.map(r =>
      `<span class="r" title="${G.RES_NAME[r]}">${ICON[r]}<b>${t[r]}</b></span>`).join('');
    this.$('day').textContent = g.day ? `Tag ${g.day}` : 'Kronental';
    this.$('turn').textContent = `${me.name} ist am Zug`;
    this.$('score').innerHTML = g.players.map((p, i) =>
      `<span class="sc ${i === cur ? 'cur' : ''}">${p.name}: <b>${G.vp(g, i)}</b>/${G.WIN_VP}
        ${g.knightOwner === i ? '<span title="Stärkste Rittermacht">⚔️</span>' : ''}
        ${g.millOwner === i ? '<span title="Größte Handelsmacht">⚖️</span>' : ''}</span>`).join('');

    const other = g.players[1 - cur];
    this.$('viewBtn').textContent = vi === cur ? `☁️ ${other.name} ansehen ➜` : '☁️ Zurück zu dir ➜';
    const tag = this.$('viewTag');
    tag.classList.toggle('hidden', vi === cur);
    tag.textContent = `Fürstentum von ${viewed.name} (nur ansehen)`;

    const canAct = g.phase === 'action' && vi === cur && !g.pendingLand.length && g.winner === null;
    const mode = s.mode;

    // Bauleiste: Straße, Siedlung, Stadt
    const items = [['road', 'Straße', '🛤️'], ['settlement', 'Siedlung', '🏠'], ['city', 'Stadt', '🏰']];
    this.$('buildbar').innerHTML = items.map(([k, name, ic]) => {
      const ok = canAct && g.stacks[k] > 0 && G.canAfford(me, G.COST[k]);
      return `<button class="bcard ${mode && mode.kind === k ? 'sel' : ''}" data-act="build" data-kind="${k}" ${ok ? '' : 'disabled'}>
        <div class="bt">${ic} ${name}</div><div class="cost">${costHtml(G.COST[k])}</div><div class="left">noch ${g.stacks[k]}</div></button>`;
    }).join('');

    // Handkarten
    this.$('hand').innerHTML = me.hand.map((id, i) => {
      const c = CARDS[id];
      const ok = canAct && G.canAfford(me, c.cost);
      return `<button class="card ${c.color} ${mode && mode.kind === 'card' && mode.idx === i ? 'sel' : ''}" data-act="card" data-idx="${i}" ${ok ? '' : 'disabled'}>
        <div class="head">${c.name}</div>
        <div class="where">${c.color === 'red' ? 'an eine Stadt' : 'an Siedlung oder Stadt'}</div>
        <div class="txt">${c.text}</div>
        <div class="cost">${costHtml(c.cost)}</div></button>`;
    }).join('') + `<div class="handinfo">${me.hand.length}/${G.handLimit(me)}</div>`;

    // Nachziehstapel
    const st = this.$('stacks');
    const drawing = g.phase === 'draw' && vi === cur;
    st.classList.toggle('hidden', !drawing);
    if (drawing) {
      const need = G.handLimit(me) - me.hand.length;
      st.innerHTML = `<div class="sthead">Ziehe noch ${need} Karte${need > 1 ? 'n' : ''}</div>` +
        g.cardStacks.map((s, i) => `<div class="stack">
          <button class="btn small" data-act="draw" data-si="${i}" ${s.length ? '' : 'disabled'}>🂠 Stapel ${i + 1} (${s.length})</button>
          <button class="btn small ghost" data-act="search" data-si="${i}" ${s.length && G.totalStock(me) >= 2 ? '' : 'disabled'}>🔍</button></div>`).join('');
    }
    this.$('endBtn').classList.toggle('hidden', g.phase !== 'action' || vi !== cur);
    this.$('endBtn').disabled = !canAct;
    this.$('tradeBtn').disabled = !canAct;
    this.$('viewBtn').disabled = !!g.pendingLand.length;

    // Hinweisleiste im Baumodus
    const mb = this.$('modebar');
    mb.classList.toggle('hidden', !mode);
    if (mode) {
      let txt = '';
      if (mode.kind === 'land') {
        const l = g.pendingLand[0];
        txt = `${LAND_ICON[l.res]} Neue Landschaft: <b>${G.LAND_NAME[l.res]}</b>. Tippe ein leuchtendes Feld (startet mit 0 Rohstoffen).`;
      } else if (mode.kind === 'card') txt = `Wohin mit <b>${CARDS[me.hand[mode.idx]].name}</b>? Tippe ein leuchtendes Feld.`;
      else txt = `Wohin mit der <b>${{ road: 'Straße', settlement: 'Siedlung', city: 'Stadt' }[mode.kind]}</b>? Tippe ein leuchtendes Feld.`;
      this.$('modeText').innerHTML = txt;
      this.$('cancelBtn').classList.toggle('hidden', mode.kind === 'land');
    }
  }

  // ---------- Einblendungen ----------
  toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast panel';
    el.innerHTML = msg;
    this.$('toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3300);
  }

  handoff(text, cb) {
    const o = this.$('overlay');
    o.className = 'handoff';
    o.innerHTML = `<div class="crown">👑</div><div class="big">${text}</div><div class="hint">Gerät weitergeben und tippen</div>`;
    o.onclick = () => { o.onclick = null; cb(); };
  }

  dayAnim(day, cb) {
    const o = this.$('overlay');
    o.onclick = null;
    o.className = 'night';
    o.innerHTML = `<div class="sky">🌙</div><div class="big">Die Nacht vergeht …</div>`;
    setTimeout(() => {
      o.className = 'dawn';
      o.innerHTML = `<div class="sky rise">☀️</div><div class="big">Tag ${day}</div>`;
    }, 800);
    setTimeout(() => { o.className = 'hidden'; cb(); }, 1800);
  }

  eventBanner(ev, cb) {
    const b = this.$('banner');
    b.className = `panel ev-${ev.type}`;
    b.innerHTML = `<div class="evicon">${ev.icon}</div><div class="evtitle">${ev.title}</div>
      <div class="evtext">${ev.text}</div>${ev.lines.map(l => `<div class="evline">${l}</div>`).join('')}
      <div class="hint">tippen zum Weiterspielen</div>`;
    let done = false;
    const close = () => { if (done) return; done = true; b.className = 'panel hidden'; cb(); };
    b.onclick = close;
    setTimeout(close, 4500);
  }

  clouds(mid, done) {
    const c = this.$('clouds');
    c.classList.add('in');
    setTimeout(() => {
      mid();
      setTimeout(() => { c.classList.remove('in'); setTimeout(() => done && done(), 500); }, 150);
    }, 520);
  }

  // ---------- Fenster ----------
  closeModal() { this.$('modal').className = 'hidden'; }

  tradeModal() {
    const me = this.g.players[this.g.current];
    const t = G.totals(me);
    const row = (act, sel, dis) => G.RES.map(r =>
      `<button class="btn res ${sel === r ? 'sel' : ''}" data-act="${act}" data-r="${r}" ${dis(r) ? 'disabled' : ''}>${ICON[r]}<small>${t[r]}</small></button>`).join('');
    const ok = this.trade.give && this.trade.get && this.trade.give !== this.trade.get;
    const m = this.$('modal');
    m.className = 'panel';
    m.innerHTML = `<h2>⚖️ Handel mit der Bank</h2>
      <p>Gib <b>3 gleiche</b> Rohstoffe ab und nimm dir <b>1 beliebigen</b>.</p>
      <div class="lbl">Ich gebe 3×</div><div class="row">${row('tgive', this.trade.give, r => t[r] < 3)}</div>
      <div class="lbl">Ich bekomme 1×</div><div class="row">${row('tget', this.trade.get, r => G.capacity(me, r) < 1 || r === this.trade.give)}</div>
      <div class="row end"><button class="btn" data-act="close">Fertig</button>
      <button class="btn primary" data-act="tradeDo" ${ok ? '' : 'disabled'}>Tauschen</button></div>`;
  }

  searchModal(si) {
    const m = this.$('modal');
    m.className = 'panel';
    m.innerHTML = `<h2>🔍 Stapel ${si + 1} durchsuchen</h2>
      <p>Kostet <b>2 Rohstoffe</b> (werden von deinen vollsten Landschaften genommen).</p>
      <div class="row wrap">${this.g.cardStacks[si].map((id, i) =>
        `<button class="btn pick" data-act="pick" data-si="${si}" data-idx="${i}">${CARDS[id].name}<small>${costHtml(CARDS[id].cost)}</small></button>`).join('')}</div>
      <div class="row end"><button class="btn" data-act="close">Abbrechen</button></div>`;
  }

  winner(name) {
    const m = this.$('modal');
    m.className = 'panel';
    m.innerHTML = `<div class="crown">👑</div><h2>${name} wird Herzog von Kronental!</h2>
      <div class="row end"><button class="btn primary" data-act="newgame">Neues Spiel</button></div>`;
  }
}
