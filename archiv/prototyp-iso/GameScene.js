import Phaser from 'phaser';
import { makeTextures } from '../art.js';
import * as G from '../logic/game.js';
import { UI, ICON } from '../ui.js';

const iso = (x, y) => ({ x: (x - y) * 16, y: (x + y) * 8 });
const BORDER = 3;
const hash = (x, y) => {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

export class GameScene extends Phaser.Scene {
  constructor() { super('game'); }

  create() {
    makeTextures(this);
    this.g = G.createGame();
    this.viewIdx = 0;
    this.mode = null;
    this.targets = [];
    this.sprites = {};

    this.board = this.add.container(0, 0);
    this.hlLayer = this.add.container(0, 0);
    this.tweens.add({ targets: this.hlLayer, alpha: { from: 0.45, to: 1 }, yoyo: true, repeat: -1, duration: 650 });

    this.setupInput();
    this.fitCamera();
    this.scale.on('resize', () => this.fitCamera());

    this.ui = new UI(this);
    this.renderBoard();
    this.ui.update();
    this.beginTurn();
  }

  // ---------- Darstellung ----------
  renderBoard() {
    this.board.removeAll(true);
    this.sprites = {};
    const p = this.g.players[this.viewIdx];
    const N = G.GRID;
    for (let s = -2 * BORDER; s <= 2 * (N - 1 + BORDER); s++) {
      for (let x = -BORDER; x < N + BORDER; x++) {
        const y = s - x;
        if (y < -BORDER || y >= N + BORDER) continue;
        const { x: sx, y: sy } = iso(x, y);
        const inside = x >= 0 && y >= 0 && x < N && y < N;
        const r = hash(x, y);
        this.board.add(this.add.image(sx, sy, inside ? 'grass' + (r % 3) : 'border').setOrigin(0.5, 0.4));
        if (!inside) {
          const deco = ['deco_tree', 'deco_tree2', 'deco_tree', 'deco_bush', 'deco_tree2', 'deco_rock'][r % 6];
          if (r % 7 !== 0) this.board.add(this.add.image(sx, sy, deco).setOrigin(0.5, 0.75));
          continue;
        }
        const c = p.grid[G.key(x, y)];
        if (!c) continue;
        const tex = c.type === 'land' ? 'land_' + c.res : c.type === 'building' ? 'bld_' + c.id : 'obj_' + c.type;
        const img = this.add.image(sx, sy, tex).setOrigin(0.5, 0.75);
        this.board.add(img);
        this.sprites[G.key(x, y)] = img;
        if (c.type === 'land') {
          for (let i = 0; i < 3; i++) {
            this.board.add(this.add.image(sx - 5 + i * 4, sy + 4, i < c.stock ? 'pip_on' : 'pip_off').setOrigin(0, 0));
          }
        }
      }
    }
  }

  fitCamera() {
    const cam = this.cameras.main;
    const W = this.scale.width, H = this.scale.height;
    // Start nah am Dorf; mit zwei Fingern (oder Mausrad) kann man herauszoomen.
    const z = Math.max(1.5, Math.min(W / 440, (H - 190) / 230) * 1.7);
    cam.setZoom(z);
    const c = iso(5, 6);
    cam.centerOn(c.x, c.y + 20 / z);
  }

  // ---------- Eingabe: Tippen, Ziehen, Zoomen ----------
  setupInput() {
    this.input.addPointer(2);
    const cam = this.cameras.main;
    this.input.on('pointerdown', p => {
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false };
    });
    this.input.on('pointermove', p => {
      const p1 = this.input.pointer1, p2 = this.input.pointer2;
      if (p1.isDown && p2.isDown) {
        const d = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        if (!this.pinch) this.pinch = { d, z: cam.zoom };
        cam.setZoom(Phaser.Math.Clamp(this.pinch.z * d / this.pinch.d, 1, 7));
        if (this.drag) this.drag.moved = true;
        return;
      }
      if (!p.isDown || !this.drag) return;
      const dx = p.x - this.drag.x, dy = p.y - this.drag.y;
      if (Math.hypot(dx, dy) > 8) this.drag.moved = true;
      if (this.drag.moved && !this.pinch) {
        cam.scrollX = this.drag.sx - dx / cam.zoom;
        cam.scrollY = this.drag.sy - dy / cam.zoom;
      }
    });
    this.input.on('pointerup', p => {
      if (this.drag && !this.drag.moved && !this.pinch) this.tap(p);
      if (!this.input.pointer1.isDown && !this.input.pointer2.isDown) this.pinch = null;
      this.drag = null;
    });
    this.input.on('wheel', (p, objs, dx, dy) => {
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.9 : 1.1), 1, 7));
    });
  }

  tap(p) {
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const gx = Math.round((w.x / 16 + w.y / 8) / 2);
    const gy = Math.round((w.y / 8 - w.x / 16) / 2);
    this.onTile(gx, gy);
  }

  onTile(x, y) {
    if (!this.mode) return;
    if (!this.targets.some(([a, b]) => a === x && b === y)) {
      this.ui.toast('Tippe auf ein leuchtendes Feld.');
      return;
    }
    const g = this.g;
    const kind = this.mode.kind;
    const r = G.build(g, g.current, this.mode, x, y);
    if (!r.ok) { this.ui.toast(r.msg); return; }
    this.renderBoard();
    this.popAt(x, y);
    if (g.pendingLand.length) this.setMode({ kind: 'land' });
    else this.setMode(null);
    if (kind === 'settlement') this.ui.toast('Neue Siedlung! Lege jetzt 2 neue Landschaften daneben.');
    if (g.winner !== null) this.ui.winner(g.players[g.winner].name);
  }

  // ---------- Baumodus ----------
  setMode(mode) {
    this.mode = mode;
    this.hlLayer.removeAll(true);
    this.targets = [];
    if (mode) {
      this.targets = G.validTargets(this.g, this.g.current, mode);
      if (!this.targets.length && mode.kind === 'land' && (mode.anywhere || 0) < 2) {
        return this.setMode({ kind: 'land', anywhere: (mode.anywhere || 0) + 1 });
      }
      if (!this.targets.length) {
        if (mode.kind === 'land') {
          G.discardPendingLand(this.g);
          this.ui.toast('Kein Platz mehr für diese Landschaft.');
          return this.setMode(this.g.pendingLand.length ? { kind: 'land' } : null);
        }
        const red = mode.kind === 'card' && G.cardOf(this.g, this.g.current, mode.idx).color === 'red';
        this.ui.toast(red ? 'Rote Karten kommen nur an eine <b>Stadt</b>. Baue zuerst eine Stadt.'
          : 'Kein freier Bauplatz. Eine Siedlung hat 2 Plätze, eine Stadt 4.');
        this.mode = null;
      }
      for (const [x, y] of this.targets) {
        const { x: sx, y: sy } = iso(x, y);
        this.hlLayer.add(this.add.image(sx, sy, 'hl'));
      }
    }
    this.ui.update();
  }

  chooseBuild(mode) {
    const g = this.g;
    if (this.mode && this.mode.kind === mode.kind && this.mode.idx === mode.idx) return this.setMode(null);
    if (!G.canAfford(g.players[g.current], G.costOf(g, g.current, mode))) {
      this.ui.toast('Dir fehlen Rohstoffe dafür.');
      return;
    }
    this.setMode(mode);
  }

  // ---------- Animationen ----------
  popAt(x, y) {
    const s = this.sprites[G.key(x, y)];
    if (!s) return;
    s.setScale(0.4);
    this.tweens.add({ targets: s, scale: 1, duration: 380, ease: 'Back.Out' });
    const { x: sx, y: sy } = iso(x, y);
    for (let i = 0; i < 8; i++) {
      const d = this.add.rectangle(sx, sy + 2, 2, 2, 0xe8d9b0);
      const a = (i / 8) * Math.PI * 2;
      this.tweens.add({ targets: d, x: sx + Math.cos(a) * 14, y: sy + Math.sin(a) * 7, alpha: 0, duration: 450, onComplete: () => d.destroy() });
    }
  }

  floatText(x, y, str) {
    const t = this.add.text(x, y, str, {
      fontFamily: 'system-ui, sans-serif', fontSize: '9px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#3b2614', strokeThickness: 3, resolution: 4,
    }).setOrigin(0.5).setDepth(1000);
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, delay: 500, duration: 900, onComplete: () => t.destroy() });
  }

  eventFx(type) {
    const cam = this.cameras.main;
    if (type === 'raeuber') { cam.shake(450, 0.006); cam.flash(300, 160, 40, 30); }
    else if (type === 'sonne') cam.flash(500, 255, 230, 150);
    else if (type === 'handel') cam.flash(300, 230, 200, 120);
    else if (type === 'turnier') cam.shake(250, 0.003);
    else cam.flash(400, 200, 220, 255);
  }

  // ---------- Ablauf eines Zuges ----------
  beginTurn() {
    const g = this.g;
    this.viewIdx = g.current;
    this.renderBoard();
    this.ui.update();
    this.ui.handoff(`${g.players[g.current].name} ist am Zug`, () => {
      this.ui.dayAnim(g.day + 1, () => {
        const r = G.startTurn(g);
        this.renderBoard();
        this.ui.update();
        this.eventFx(r.ev.type);
        this.ui.eventBanner(r.ev, () => this.showProduction(r));
      });
    });
  }

  showProduction(r) {
    const g = this.g;
    const mine = r.produced.filter(o => o.p === this.viewIdx && o.gained > 0);
    mine.forEach((o, k) => this.time.delayedCall(k * 160, () => {
      const s = this.sprites[G.key(o.x, o.y)];
      if (s) this.tweens.add({ targets: s, scaleY: 1.15, scaleX: 0.92, yoyo: true, duration: 170 });
      const { x, y } = iso(o.x, o.y);
      this.floatText(x, y - 22, `+${o.gained} ${ICON[o.res]}`);
    }));
    g.players.forEach((p, i) => {
      const got = r.produced.filter(o => o.p === i);
      const txt = got.length ? got.map(o => (o.gained > 0 ? `+${o.gained} ${ICON[o.res]}` : `${ICON[o.res]} voll`)).join('  ') : 'heute keine Ernte';
      this.ui.toast(`${p.name}: ${txt}`);
    });
    if (g.winner !== null) this.ui.winner(g.players[g.winner].name);
    this.ui.update();
  }

  requestEnd() {
    const g = this.g;
    if (g.pendingLand.length) return;
    this.setMode(null);
    if (G.needsDraw(g)) {
      g.phase = 'draw';
      this.ui.update();
      this.ui.toast('Ziehe Karten nach: tippe auf einen Stapel.');
    } else this.finishTurn();
  }

  afterDraw() {
    if (G.needsDraw(this.g)) this.ui.update();
    else this.finishTurn();
  }

  finishTurn() {
    G.endTurn(this.g);
    this.mode = null;
    this.hlLayer.removeAll(true);
    this.switchView(this.g.current, () => this.beginTurn());
  }

  switchView(idx, done) {
    if (this.g.pendingLand.length) { this.ui.toast('Lege zuerst deine neuen Landschaften.'); return; }
    if (this.mode) this.setMode(null);
    this.ui.clouds(() => {
      this.viewIdx = idx;
      this.renderBoard();
      this.ui.update();
    }, done);
  }

  newGame() {
    this.g = G.createGame();
    this.mode = null;
    this.hlLayer.removeAll(true);
    this.fitCamera();
    this.beginTurn();
  }
}
