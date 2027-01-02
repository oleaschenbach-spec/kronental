// Fürstenhof: Minispiele zum Mithelfen (eines je Landschaft). Gezeichnet als kleine Pixel-Szene (128 × 72),
// scharf vergrößert. Jedes Spiel dauert etwa 10 Sekunden und endet mit 0 bis 3 Sternen.
// Die Regeln (wie viel es gibt) stehen in src/logic/hof.js (help), hier ist nur das Spiel selbst.
import { cv, px, hash, sprite } from '../pixel/core.js';
import { LOOK, lookCache, mixHex, tone } from '../pixel/look.js';
import { PAL, pine, treeRound, bush } from '../pixel/sprites.js';
import { festTent } from '../pixel/funde.js';
import { url } from './uiart.js';

export const MG_W = 128, MG_H = 72;
const TIME = 10;  // Sekunden für die Spiele mit Uhr

// Name, Erklärung und Sterne je Punktzahl ([1 Stern ab, 2 Sterne ab, 3 Sterne ab])
export const GAMES = {
  holz: { name: 'Holz hacken', text: 'Tippe, wenn der Zeiger im goldenen Feld ist. 4 Scheite, je genauer, desto besser.', stars: [2, 5, 7], unit: 'Punkte' },
  getreide: { name: 'Ähren schneiden', text: 'Tippe auf die goldenen, reifen Ähren, bevor sie wieder verschwinden.', stars: [4, 8, 12], unit: 'Ähren' },
  lehm: { name: 'Ziegel stapeln', text: 'Tippe, um den Ziegel fallen zu lassen. Was übersteht, bricht ab. Schaffst du 7?', stars: [2, 5, 7], unit: 'Ziegel' },
  wolle: { name: 'Schafe scheren', text: 'Tippe auf die wolligen Schafe, die über die Weide laufen.', stars: [3, 6, 9], unit: 'Schafe' },
  erz: { name: 'Erz schlagen', text: 'Tippe auf den Felsen, in dem Erz glitzert. Daneben schlagen kostet Kraft.', stars: [3, 7, 10], unit: 'Erz' },
  gold: { name: 'Gold waschen', text: 'Fische die Goldkörner aus dem Fluss. Die grauen Kiesel lässt du schwimmen.', stars: [2, 5, 8], unit: 'Gold' },
  // Zweite Ernte: gleiche Spiele mit anderen Bildern (like = Spiel dahinter)
  milch: { like: 'wolle', name: 'Kühe melken', text: 'Tippe auf die Kühe mit vollem Euter, die über die Weide laufen.', stars: [3, 6, 9], unit: 'Kühe' },
  sand: { like: 'gold', name: 'Sand sieben', text: 'Fische die hellen Sandklumpen aus dem Bach. Die grauen Kiesel lässt du schwimmen.', stars: [2, 5, 8], unit: 'Sand' },
  edel: { like: 'erz', name: 'Edelsteine schlagen', text: 'Tippe auf den Felsen, in dem ein Edelstein funkelt. Daneben schlagen kostet Kraft.', stars: [3, 7, 10], unit: 'Steine' },
  honig: { like: 'erz', name: 'Honig holen', text: 'Tippe auf den Bienenkorb, aus dem Honig tropft. Falsche Körbe machen die Bienen wütend.', stars: [3, 7, 10], unit: 'Honig' },
  flachs: { like: 'getreide', name: 'Flachs ernten', text: 'Tippe auf den Flachs, der blau blüht, bevor die Blüten wieder zugehen.', stars: [4, 8, 12], unit: 'Flachs' },
  fisch: { like: 'gold', name: 'Fische fangen', text: 'Tippe auf die Fische im Fluss. Die grauen Kiesel lässt du schwimmen.', stars: [2, 5, 8], unit: 'Fische' },
  // Turnierspiel beim Sommerfest: Die Lanze folgt dem Finger
  ring: { name: 'Ringstechen', text: 'Dein Pferd läuft von selbst. Zieh mit dem Finger hoch und runter und triff mit der Lanze möglichst viele Ringe.', stars: [4, 7, 9], unit: 'Ringe' },
};
export const starsFor = (res, score) => GAMES[res].stars.filter(s => score >= s).length;

// ---------- Kleine Hilfen ----------
const rnd = (a, b) => a + Math.random() * (b - a);
// Ruhiger Boden: eine Fläche mit weichen, helleren und dunkleren Flecken und ein paar Punkten
function ground(g, x0, y0, w, h, [base, dark, light], seed) {
  px(g, base, x0, y0, w, h);
  const n = Math.max(2, Math.round((w * h) / 700));
  for (let i = 0; i < n; i++) {
    const hh = hash(i, seed), rw = 9 + hh % 15, rh = 2 + (hh >>> 5) % 4;
    const cx = x0 + (hh >>> 8) % w, cy = y0 + (hh >>> 16) % h, col = mixHex(tone(base), tone(i % 2 ? dark : light), 0.38);
    for (let y = -rh; y <= rh; y++) {
      const half = Math.round(rw * Math.sqrt(1 - (y / (rh + 0.5)) ** 2)), yy = cy + y;
      if (yy < y0 || yy >= y0 + h) continue;
      const l = Math.max(x0, cx - half), r = Math.min(x0 + w, cx + half);
      if (r > l) px(g, col, l, yy, r - l, 1);
    }
  }
  for (let i = 0; i < (w * h) / 170; i++) {
    const hh = hash(i, seed + 71);
    px(g, i % 3 ? dark : light, x0 + hh % (w - 1), y0 + (hh >>> 9) % h, 2, 1);
  }
}
function flowers(g, x0, y0, w, h, n, seed) {
  for (let i = 0; i < n; i++) {
    const hh = hash(i, seed);
    const x = x0 + hh % w, y = y0 + (hh >>> 8) % h;
    px(g, ['#ffffff', '#ffd84a', '#f2a0c8', '#9ac0ff'][(hh >>> 4) % 4], x, y);
  }
}
// Kleiner Stern (für die Bewertung), 13 × 13
export function starUrl(on) {
  return url(on ? 'staron' : 'staroff', () => sprite(13, 13, g => {
    const pts = [];
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
      const dx = x - 5, dy = y - 5.4;
      const a = Math.atan2(dy, dx), r = Math.hypot(dx, dy);
      const lim = 2.6 + 2.7 * Math.pow(Math.abs(Math.cos((a + Math.PI / 2) * 2.5)), 2.2);
      if (r <= lim) pts.push([x, y]);
    }
    for (const [x, y] of pts) px(g, on ? (x + y < 9 ? '#fff6b0' : x + y < 13 ? '#ffd84a' : '#e0a020') : (x + y < 10 ? '#8a7a62' : '#5e5040'), x + 1, y + 1);
  }));
}

// ---------- Das Spiel ----------
export class MiniGame {
  // res: Rohstoff der Landschaft. canvas: <canvas> 128 × 72. ui: { time, score, over } (DOM-Elemente). sfx: Klänge.
  constructor(res, canvas, ui, sfx, onEnd) {
    this.skin = GAMES[res] ? res : 'holz';
    this.info = GAMES[this.skin];
    this.res = this.info.like || this.skin;
    this.c = canvas; this.g = canvas.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.ui = ui; this.sfx = sfx; this.onEnd = onEnd;
    this.state = 'ready';  // 'ready', 'play', 'end'
    this.t = 0; this.score = 0; this.parts = []; this.texts = [];
    this.bg = this.makeBg();
    this.setup();
    this.onDown = e => this.down(e);
    canvas.addEventListener('pointerdown', this.onDown);
    this.onDrag = e => { if (this.res === 'ring') { const r = this.c.getBoundingClientRect(); this.aim = (e.clientY - r.top) / r.height * MG_H; } };
    canvas.addEventListener('pointermove', this.onDrag);
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    this.updateUi();
  }
  stop() { this.dead = true; this.c.removeEventListener('pointerdown', this.onDown); this.c.removeEventListener('pointermove', this.onDrag); }

  down(e) {
    e.preventDefault();
    const r = this.c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * MG_W, y = (e.clientY - r.top) / r.height * MG_H;
    if (this.state === 'ready') { this.state = 'play'; this.ui.over.classList.add('hidden'); this.sfx('click'); return; }
    if (this.state !== 'play') return;
    this.tap(x, y);
    this.updateUi();
  }
  loop(now) {
    if (this.dead || !this.c.isConnected) { this.stop(); return; }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.state === 'play') {
      this.t += dt;
      this.step(dt);
      if (this.timed && this.t >= TIME) this.finish();
      this.updateUi();
    } else this.idle(dt);
    for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.grav ?? 90) * dt; q.life -= dt; }
    this.parts = this.parts.filter(q => q.life > 0);
    for (const q of this.texts) { q.y -= 10 * dt; q.life -= dt; }
    this.texts = this.texts.filter(q => q.life > 0);
    this.draw();
    requestAnimationFrame(this.loop);
  }
  finish() {
    if (this.state === 'end') return;
    this.state = 'end';
    this.stars = starsFor(this.skin, this.score);
    this.sfx(this.stars >= 3 ? 'fanfare' : this.stars ? 'find' : 'click');
    setTimeout(() => !this.dead && this.onEnd(this.stars, this.score), 500);
  }
  updateUi() {
    const u = this.ui;
    if (this.timed) u.time.style.width = `${Math.max(0, 1 - this.t / TIME) * 100}%`;
    else u.time.style.width = `${this.progress() * 100}%`;
    const txt = `${this.score} ${this.info.unit}`;
    if (u.score.textContent !== txt) u.score.textContent = txt;
  }
  progress() {
    if (this.res === 'holz') return this.round / this.rounds;
    if (this.res === 'lehm') return Math.min(1, this.score / this.goal);
    return 0;
  }
  pop(x, y, text, col = '#fff4d6') { this.texts.push({ x, y, text, col, life: 0.8 }); }
  burst(x, y, cols, n = 8, sp = 40, grav = 90) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(sp * 0.4, sp);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.5, col: cols[i % cols.length], life: rnd(0.35, 0.7), grav, s: Math.random() < 0.4 ? 2 : 1 });
    }
  }
  draw() {
    const g = this.g;
    g.drawImage(this.bg, 0, 0);
    this.paint(g);
    for (const q of this.parts) px(g, q.col, q.x, q.y, q.s, q.s);
    g.font = `600 8px "${LOOK.font}", sans-serif`;
    g.textAlign = 'center';
    for (const q of this.texts) {
      g.globalAlpha = Math.min(1, q.life * 2);
      g.fillStyle = tone('#20180f'); g.fillText(q.text, Math.round(q.x) + 1, Math.round(q.y) + 1);
      g.fillStyle = tone(q.col); g.fillText(q.text, Math.round(q.x), Math.round(q.y));
      g.globalAlpha = 1;
    }
  }

  // ---------- Je Spiel: Hintergrund, Start, Schritt, Antippen, Zeichnen ----------
  makeBg() {
    const [c, g] = cv(MG_W, MG_H);
    const G = PAL.grass;
    switch (this.skin === 'honig' ? 'honig' : this.res) {
      case 'honig': {
        // Lichtung im Wald mit zwei Bänken für die Bienenkörbe
        ground(g, 0, 0, MG_W, MG_H, [G[1], G[2], G[0]], 3);
        px(g, '#2a5a2a', 0, 0, MG_W, 7);
        g.drawImage(sprite(MG_W, 26, o => { for (let x = -4; x < MG_W + 8; x += 13) treeRound(o, x + (hash(x, 1) % 5), 15 + (hash(x, 2) % 4), 6); }), 0, -5);
        flowers(g, 0, 16, MG_W, 56, 60, 5);
        for (const y of [33, 59]) g.drawImage(sprite(108, 9, o => { px(o, PAL.wood[0], 1, 1, 106, 2); px(o, PAL.wood[2], 1, 3, 106, 1); for (const x of [5, 52, 100]) { px(o, PAL.wood[1], x, 4, 3, 4); px(o, PAL.wood[2], x + 2, 4, 1, 4); } }), 10, y);
        break;
      }
      case 'holz': {
        ground(g, 0, 0, MG_W, MG_H, [G[1], G[2], G[0]], 3);
        // Waldrand hinten
        px(g, '#2a5a2a', 0, 0, MG_W, 14);
        const back = sprite(MG_W, 34, o => {
          for (let x = -4; x < MG_W + 8; x += 11) pine(o, x + (hash(x, 1) % 5), 22 + (hash(x, 2) % 6), 16 + (hash(x, 3) % 6));
          for (let x = 6; x < MG_W; x += 23) treeRound(o, x + (hash(x, 4) % 7), 31 + (hash(x, 5) % 3), 5);
        });
        g.drawImage(back, 0, -4);
        flowers(g, 0, 36, MG_W, 30, 30, 5);
        // Baumstumpf zum Hacken
        const S = sprite(30, 16, o => {
          px(o, '#7a4a28', 3, 4, 24, 10); px(o, '#54301a', 20, 4, 7, 10); px(o, '#94603a', 3, 4, 5, 10);
          px(o, '#54301a', 1, 12, 4, 2); px(o, '#54301a', 25, 12, 4, 2);
          px(o, '#d8b078', 4, 1, 22, 5); px(o, '#e8c890', 6, 1, 14, 3);
          px(o, '#b08850', 10, 2, 10, 2); px(o, '#c8a068', 12, 2, 6, 1);
        });
        g.drawImage(S, 49, 44);
        // Holzstapel und Korb am Rand
        const pile = sprite(26, 14, o => { for (const [lx, ly] of [[1, 10], [8, 10], [15, 10], [4, 6], [11, 6], [8, 2]]) { px(o, PAL.wood[1], lx, ly, 7, 4); px(o, PAL.wood[2], lx, ly + 3, 7, 1); px(o, '#e8c890', lx + 6, ly, 2, 4); px(o, '#c8a068', lx + 7, ly + 1, 1, 2); } });
        g.drawImage(pile, 98, 46);
        break;
      }
      case 'getreide': {
        ground(g, 0, 0, MG_W, 16, [G[1], G[2], G[0]], 7);
        for (let x = 2; x < MG_W; x += 8) { px(g, PAL.wood[2], x, 4, 2, 9); }
        px(g, PAL.wood[1], 0, 6, MG_W, 1); px(g, PAL.wood[1], 0, 10, MG_W, 1);
        ground(g, 0, 16, MG_W, MG_H - 16, ['#8a5a32', '#7a4e2a', '#9a6838'], 9);
        for (let y = 20; y < MG_H; y += 6) { px(g, '#6e4422', 0, y, MG_W, 1); px(g, '#a8784a', 0, y + 1, MG_W, 1); }
        // Stoppeln vom schon geernteten Feld
        for (let i = 0; i < 70; i++) { const hh = hash(i, 13); px(g, this.skin === 'flachs' ? '#6a9a4a' : '#c8a040', hh % MG_W, 18 + (hh >>> 8) % 52, 1, 2); }
        flowers(g, 0, 0, MG_W, 3, 12, 8);
        break;
      }
      case 'lehm': {
        ground(g, 0, 0, MG_W, MG_H, [PAL.clay[1], PAL.clay[2], PAL.clay[0]], 11);
        // Grasrand oben, Lehmgrube, Brennofen-Wand
        ground(g, 0, 0, MG_W, 8, [G[1], G[2], G[0]], 12);
        for (let x = 0; x < MG_W; x += 3) px(g, G[2], x, 8 + (hash(x, 9) % 2), 2, 1);
        const kiln = sprite(28, 30, o => {
          for (let r = 0; r < 9; r++) for (let b = 0; b < 4; b++) { const bx = 1 + b * 6 + (r % 2) * 3, by = 2 + r * 3; px(o, r % 3 === 1 ? '#a85a40' : '#b8684a', bx, by, 6, 3); px(o, '#7a3a28', bx, by + 2, 6, 1); px(o, '#7a3a28', bx + 5, by, 1, 3); }
          px(o, '#3a2418', 8, 16, 10, 12); px(o, '#ff8a2a', 9, 21, 8, 6); px(o, '#ffd84a', 11, 23, 4, 4);
        });
        g.drawImage(kiln, 4, 30);
        // Holzpalette unten in der Mitte
        const pal = sprite(52, 6, o => { px(o, PAL.wood[0], 1, 1, 50, 2); px(o, PAL.wood[2], 1, 3, 50, 2); for (const x of [2, 24, 46]) px(o, PAL.wood[1], x, 3, 4, 2); });
        g.drawImage(pal, 38, 64);
        break;
      }
      case 'wolle': {
        ground(g, 0, 0, MG_W, MG_H, [G[0], G[1], mixHex(G[0], '#ffffff', 0.25)], 15);
        flowers(g, 0, 16, MG_W, 56, 40, 16);
        const fence = sprite(MG_W, 14, o => { for (let x = 1; x < MG_W; x += 10) { px(o, PAL.wood[1], x, 2, 3, 10); px(o, PAL.wood[0], x, 2, 1, 10); } px(o, PAL.wood[0], 0, 4, MG_W, 2); px(o, PAL.wood[0], 0, 8, MG_W, 2); px(o, PAL.wood[2], 0, 5, MG_W, 1); px(o, PAL.wood[2], 0, 9, MG_W, 1); });
        g.drawImage(fence, 0, 2);
        for (let x = 8; x < MG_W; x += 31) bush(g, x + hash(x, 3) % 9, 19, PAL.leaf, 2);
        break;
      }
      case 'erz': {
        ground(g, 0, 0, MG_W, MG_H, ['#6e5a4a', '#5a4a3e', '#84705c', '#4a3c32'], 21);
        // Felsschichten in der Wand
        for (let i = 0; i < 9; i++) { const hh = hash(i, 22); const y = 4 + (hh % 60), x = (hh >>> 6) % MG_W; px(g, '#4a3c32', x, y, 10 + (hh >>> 3) % 20, 1); px(g, '#8a7660', x + 2, y - 1, 6, 1); }
        // Grubenbalken links und rechts
        for (const x of [1, 121]) { px(g, '#20180f', x - 1, 0, 8, MG_H); px(g, PAL.wood[1], x, 0, 6, MG_H); px(g, PAL.wood[0], x, 0, 2, MG_H); }
        px(g, '#20180f', 0, 0, MG_W, 6); px(g, PAL.wood[1], 0, 0, MG_W, 5); px(g, PAL.wood[0], 0, 0, MG_W, 1);
        // Laternen
        for (const x of [12, 112]) { px(g, '#20180f', x, 6, 1, 3); px(g, '#20180f', x - 2, 9, 5, 5); px(g, '#ffd84a', x - 1, 10, 3, 3); px(g, 'rgba(255,210,100,0.18)', x - 6, 6, 13, 13); }
        // Boden mit Schienen
        px(g, '#4a3c32', 0, 66, MG_W, 6); px(g, '#8e929e', 0, 67, MG_W, 1); px(g, '#8e929e', 0, 70, MG_W, 1);
        for (let x = 2; x < MG_W; x += 7) px(g, PAL.wood[2], x, 66, 3, 6);
        break;
      }
      case 'gold': {
        ground(g, 0, 0, MG_W, 14, [PAL.sand[0], PAL.sand[1], mixHex(PAL.sand[0], '#ffffff', 0.4)], 31);
        ground(g, 0, 62, MG_W, 10, [PAL.sand[0], PAL.sand[1], mixHex(PAL.sand[0], '#ffffff', 0.4)], 32);
        px(g, PAL.water[0], 0, 14, MG_W, 48);
        px(g, PAL.water[4], 0, 40, MG_W, 10);
        px(g, '#ffffff', 0, 14, MG_W, 1); px(g, '#ffffff', 0, 61, MG_W, 1);
        for (let x = 0; x < MG_W; x += 3) { px(g, PAL.water[2], x, 15 + hash(x, 5) % 2, 2, 1); px(g, PAL.water[2], x, 59 + hash(x, 6) % 2, 2, 1); }
        for (let x = 6; x < MG_W; x += 40) bush(g, x + hash(x, 7) % 11, 11, PAL.leaf, 2);
        break;
      }
      case 'ring': {
        // Turnierplatz am Abend: Zelte, Zuschauer und ein Zaun
        for (let y = 0; y < 30; y++) px(g, y < 10 ? '#5a5aa4' : y < 20 ? '#a06a9a' : '#f0a878', 0, y, MG_W, 1);
        g.drawImage(sprite(MG_W, 34, o => { for (const [x, a] of [[14, '#e4523e'], [42, '#f0b83a'], [86, '#5a8ade'], [114, '#4f9a3a']]) festTent(o, x, 32, a); }), 0, -1);
        for (let i = 0; i < 24; i++) { const hh = hash(i, 41), x = 2 + i * 5.4 + hh % 2, y = 32 + hh % 2; px(g, ['#d8463a', '#3e64d0', '#4f9a3a', '#e0a020', '#8a50c8'][hh % 5], x, y, 3, 4); px(g, '#f2c49c', x, y - 2, 3, 2); px(g, ['#6a3e1e', '#2a1a10', '#e0b050'][(hh >>> 4) % 3], x, y - 3, 3, 1); }
        ground(g, 0, 38, MG_W, MG_H - 38, [PAL.sand[1], PAL.sand[2], PAL.sand[0]], 43);
        g.drawImage(sprite(MG_W, 12, o => { for (let x = 2; x < MG_W; x += 12) px(o, PAL.wood[1], x, 1, 2, 9); px(o, PAL.wood[0], 0, 3, MG_W, 2); px(o, PAL.wood[0], 0, 7, MG_W, 1); }), 0, 34);
        break;
      }
      default: break;
    }
    return c;
  }

  setup() {
    switch (this.res) {
      case 'holz':
        this.round = 0; this.rounds = 4; this.pos = 0; this.dir = 1; this.anim = null; this.log = true; this.halves = null; this.rating = null;
        break;
      case 'getreide':
        this.timed = true;
        this.spots = [];
        for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) this.spots.push({ x: 16 + i * 24, y: 38 + r * 24, ripe: 0, cut: 0 });
        this.next = 0.3;
        break;
      case 'lehm':
        this.stack = [{ x: 44, w: 40 }];  // unterster Ziegel liegt schon
        this.cur = { x: 8, w: 40, dir: 1 }; this.speed = 50; this.fall = null; this.lost = false; this.goal = 7;
        break;
      case 'wolle':
        this.timed = true; this.sheep = []; this.next = 0.2;
        break;
      case 'erz':
        this.timed = true; this.next = 0.6; this.misses = 0;
        this.rocks = [];
        for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) this.rocks.push({ x: 30 + i * 34, y: 34 + r * 26, glint: 0, flash: 0, seed: r * 3 + i });
        this.rockArt = this.rocks.map(k => sprite(26, 20, o => (this.skin === 'honig' ? drawHive(o, 4, 1) : boulder(o, 13, 18, k.seed))));
        break;
      case 'gold':
        this.timed = true; this.items = []; this.next = 0.2;
        break;
      case 'ring':
        this.timed = true; this.rings = []; this.next = 0.1; this.aim = 30; this.lance = 30; this.run = 0;
        break;
      default: break;
    }
  }
  idle(dt) {
    // Vor dem Start: der Zeiger beim Holzhacken bewegt sich schon langsam
    if (this.res === 'holz' && this.state === 'ready') this.movePointer(dt * 0.5);
    if (this.res === 'gold') this.flow = (this.flow || 0) + dt;
    if (this.res === 'ring') this.moveLance(dt);
  }
  // ---- Ringstechen: Die Lanze folgt dem Finger, aber nicht beliebig schnell ----
  moveLance(dt) { const to = Math.max(9, Math.min(56, this.aim)), d = to - this.lance; this.lance += Math.sign(d) * Math.min(Math.abs(d), 95 * dt); }

  // ---- Holz ----
  movePointer(dt) {
    const sp = 0.9 + this.round * 0.22;
    this.pos += this.dir * sp * dt;
    if (this.pos > 1) { this.pos = 1; this.dir = -1; }
    if (this.pos < 0) { this.pos = 0; this.dir = 1; }
  }
  // ---- Schritt je Spiel ----
  step(dt) {
    switch (this.res) {
      case 'holz':
        if (this.anim) {
          this.anim.t += dt;
          if (this.anim.t > 0.55) {
            this.anim = null; this.halves = null; this.round++;
            if (this.round >= this.rounds) { this.finish(); return; }
            this.log = true;
          }
        } else this.movePointer(dt);
        break;
      case 'getreide': {
        const life = Math.max(0.75, 1.25 - this.t * 0.045);
        for (const s of this.spots) { if (s.ripe > 0) { s.ripe -= dt; if (s.ripe <= 0) s.ripe = -0.6; } else if (s.ripe < 0) s.ripe = Math.min(0, s.ripe + dt); if (s.cut > 0) s.cut -= dt; }
        this.next -= dt;
        if (this.next <= 0) {
          const free = this.spots.filter(s => s.ripe === 0 && s.cut <= 0);
          if (free.length) free[Math.floor(Math.random() * free.length)].ripe = life;
          this.next = Math.max(0.32, 0.6 - this.t * 0.025) * rnd(0.8, 1.2);
        }
        break;
      }
      case 'lehm': {
        if (this.fall) {
          this.fall.t += dt;
          if (this.fall.t > 0.12) {
            const f = this.fall; this.fall = null;
            const top = this.stack[this.stack.length - 1];
            const l = Math.max(f.x, top.x), r = Math.min(f.x + f.w, top.x + top.w);
            const y = 64 - 6 * (this.stack.length + 1);
            if (r - l <= 0) {
              this.lost = true; this.sfx('nope');
              this.parts.push(...brickBits(f.x + f.w / 2, y));
              this.pop(64, 30, 'Daneben!', '#ffb0a0');
              setTimeout(() => this.finish(), 400);
              return;
            }
            let x = l, w = r - l;
            if (Math.abs(f.x - top.x) <= 2) { x = top.x; w = top.w; this.pop(x + w / 2, y - 4, 'Perfekt!', '#ffe27a'); this.sfx('coin'); this.burst(x + w / 2, y, ['#fff6b0', '#ffd84a'], 8, 30); }
            else {
              this.sfx('build');
              // Überstand bricht ab
              const cut = f.x < top.x ? { x: f.x, w: top.x - f.x } : { x: top.x + top.w, w: f.x + f.w - top.x - top.w };
              for (let i = 0; i < Math.min(6, cut.w); i++) this.parts.push({ x: cut.x + rnd(0, cut.w), y: y + rnd(0, 5), vx: rnd(-15, 15), vy: rnd(-10, 5), col: ['#c84a32', '#e06a4a', '#8e2e1e'][i % 3], life: 0.7, grav: 160, s: 2 });
            }
            this.stack.push({ x, w });
            this.score = this.stack.length - 1;
            if (this.score >= this.goal) { setTimeout(() => this.finish(), 300); return; }
            this.cur = { x: this.score % 2 ? 120 - w : 8, w, dir: this.score % 2 ? -1 : 1 };
            this.speed = 50 + this.score * 9;
          }
        } else if (!this.lost && this.state === 'play') {
          const c = this.cur;
          c.x += c.dir * this.speed * dt;
          if (c.x + c.w > 124) { c.x = 124 - c.w; c.dir = -1; }
          if (c.x < 4) { c.x = 4; c.dir = 1; }
        }
        break;
      }
      case 'wolle': {
        this.next -= dt;
        if (this.next <= 0) {
          const left = Math.random() < 0.5, lanes = [28, 40, 52, 64];
          const lane = lanes[Math.floor(Math.random() * lanes.length)];
          if (!this.sheep.some(s => s.y === lane && Math.abs(s.x - (left ? -10 : 138)) < 30)) {
            this.sheep.push({ x: left ? -10 : 138, y: lane, vx: (left ? 1 : -1) * rnd(16, 26 + this.t * 1.6), wool: true, ph: rnd(0, 6) });
          }
          this.next = Math.max(0.5, 0.9 - this.t * 0.03) * rnd(0.8, 1.2);
        }
        for (const s of this.sheep) { s.x += s.vx * dt * (s.wool ? 1 : 1.8); s.ph += dt * 10; }
        this.sheep = this.sheep.filter(s => s.x > -20 && s.x < 148);
        break;
      }
      case 'erz': {
        for (const k of this.rocks) { if (k.glint > 0) k.glint -= dt; if (k.flash > 0) k.flash -= dt; }
        this.next -= dt;
        if (this.next <= 0) {
          const free = this.rocks.filter(k => k.glint <= 0 && k.flash <= 0);
          if (free.length) free[Math.floor(Math.random() * free.length)].glint = Math.max(0.6, 1.05 - this.t * 0.04);
          this.next = Math.max(0.45, 0.8 - this.t * 0.03) * rnd(0.8, 1.2);
        }
        break;
      }
      case 'gold': {
        this.flow = (this.flow || 0) + dt;
        this.next -= dt;
        if (this.next <= 0) {
          const nug = Math.random() < 0.55;
          this.items.push({ x: -6, y: rnd(20, 56), vx: rnd(18, 26 + this.t * 1.5), nug, ph: rnd(0, 6) });
          this.next = rnd(0.35, 0.65);
        }
        for (const it of this.items) { it.x += it.vx * dt; it.ph += dt * 3; }
        this.items = this.items.filter(it => it.x < 134 && !it.got);
        break;
      }
      case 'ring': {
        const sp = 62 + this.t * 5;
        this.moveLance(dt); this.run += dt * (sp / 62);
        this.next -= dt;
        // Der nächste Ring hängt höher oder tiefer, aber immer erreichbar. Zum Schluss kommt keiner mehr.
        if (this.next <= 0 && this.t < TIME - 1.4) { const was = this.hang ?? 30; let y = was; while (Math.abs(y - was) < 8) y = rnd(11, 54); this.hang = y; this.rings.push({ x: 134, y, ph: rnd(0, 6) }); this.next = Math.max(0.68, 0.95 - this.t * 0.03); }
        for (const r of this.rings) {
          const was = r.x;
          r.x -= sp * dt;
          if (r.hit || was < TIP || r.x > TIP) continue;
          if (Math.abs(r.y - this.lance) <= 5.5) {
            r.hit = true; this.score++;
            this.burst(TIP, r.y, ['#ffd84a', '#fff6b0', '#ffffff'], 9, 40); this.pop(TIP + 8, r.y - 8, '+1', '#ffe27a'); this.sfx('coin');
          } else { r.miss = true; this.sfx('click'); }
        }
        this.rings = this.rings.filter(r => r.x > -10 && !r.hit);
        break;
      }
      default: break;
    }
  }

  // ---- Antippen je Spiel ----
  tap(x, y) {
    switch (this.res) {
      case 'holz': {
        if (this.anim || !this.log) return;
        const p = this.pos, d = Math.abs(p - 0.5);
        const pts = d <= 0.06 ? 2 : d <= 0.18 ? 1 : 0;
        this.score += pts;
        this.anim = { t: 0, pts };
        if (pts) {
          this.log = false;
          this.halves = true;
          this.burst(64, 40, ['#e8c890', '#c8a068', '#9a6838'], 12, 45);
          this.pop(64, 24, pts === 2 ? 'Perfekt!' : 'Gut!', pts === 2 ? '#ffe27a' : '#fff4d6');
          this.sfx(pts === 2 ? 'coin' : 'build');
        } else {
          this.pop(64, 24, 'Daneben', '#ffb0a0');
          this.sfx('nope');
        }
        break;
      }
      case 'getreide': {
        const s = this.spots.find(s => Math.abs(s.x - x) <= 11 && y >= s.y - 17 && y <= s.y + 5);
        if (s && s.ripe > 0) {
          s.ripe = 0; s.cut = 0.9;
          this.score++;
          const cols = this.skin === 'flachs' ? ['#6a8aec', '#a8c0ff', '#4f9a3a'] : ['#f6d65a', '#e4b22c', '#fff0a8'];
          this.parts.push({ x: s.x - 2, y: s.y - 12, vx: 50, vy: -70, col: cols[0], life: 0.6, grav: 60, s: 3 });
          this.burst(s.x, s.y - 8, cols, 6, 30);
          this.pop(s.x, s.y - 16, '+1', '#ffe27a');
          this.sfx('harvest');
        }
        break;
      }
      case 'lehm':
        if (!this.fall && !this.lost) { this.fall = { ...this.cur, t: 0 }; }
        break;
      case 'wolle': {
        const s = this.sheep.filter(s => s.wool && Math.abs(s.x - x) <= 10 && Math.abs(s.y - 4 - y) <= 9).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        if (s) {
          s.wool = false; this.score++;
          for (let i = 0; i < 5; i++) this.parts.push({ x: s.x + rnd(-4, 4), y: s.y - 6 + rnd(-2, 2), vx: rnd(-20, 20), vy: rnd(-50, -25), col: i % 2 ? '#ffffff' : '#e8eaf2', life: 0.8, grav: 30, s: 3 });
          this.pop(s.x, s.y - 12, '+1', '#ffffff');
          this.sfx('harvest');
        }
        break;
      }
      case 'erz': {
        const k = this.rocks.find(k => Math.abs(k.x - x) <= 13 && y >= k.y - 18 && y <= k.y + 2);
        if (!k) return;
        if (k.glint > 0) {
          k.glint = 0; k.flash = 0.25; this.score++;
          this.burst(k.x, k.y - 8, this.skin === 'honig' ? ['#ffd84a', '#f0a81e', '#fff0a8'] : ['#9ad6ff', '#ffffff', '#4e7ab0', '#555c6e'], 10, 45);
          this.pop(k.x, k.y - 18, '+1', this.skin === 'honig' ? '#ffe27a' : '#c8ecff');
          this.sfx('coin');
        } else {
          this.misses++;
          k.flash = 0.12;
          this.burst(k.x, k.y - 8, this.skin === 'honig' ? ['#3a2410', '#ffd84a'] : ['#8e929e', '#b8bcc6'], this.skin === 'honig' ? 8 : 4, this.skin === 'honig' ? 45 : 20);
          this.sfx('click');
          // Zweimal daneben kostet einen Punkt
          if (this.misses % 2 === 0 && this.score > 0) { this.score--; this.pop(k.x, k.y - 18, '−1', '#ffb0a0'); }
        }
        break;
      }
      case 'gold': {
        const it = this.items.filter(it => Math.abs(it.x - x) <= 8 && Math.abs(it.y - y) <= 8).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        if (!it) return;
        it.got = true;
        if (it.nug) { this.score++; this.burst(it.x, it.y, this.skin === 'fisch' ? ['#8ac4ea', '#ffffff', '#a0d8ff'] : ['#ffd84a', '#fff6b0', '#ffffff'], 8, 35); this.pop(it.x, it.y - 6, '+1', '#ffe27a'); this.sfx('coin'); }
        else { this.burst(it.x, it.y, ['#a0d8ff', '#ffffff'], 6, 25); this.pop(it.x, it.y - 6, 'Kiesel', '#c8d8e0'); this.sfx('click'); }
        break;
      }
      case 'ring': this.aim = y; break;
      default: break;
    }
  }

  // ---- Zeichnen je Spiel ----
  paint(g) {
    switch (this.res) {
      case 'holz': {
        // Scheit auf dem Stumpf
        if (this.log) drawLog(g, 58, 26);
        if (this.halves && this.anim) {
          const k = this.anim.t;
          drawHalf(g, 58 - k * 40, 26 + k * k * 60, false); drawHalf(g, 64 + k * 40, 26 + k * k * 60, true);
        }
        // Axt: schlägt beim Tippen herunter
        const swing = this.anim ? Math.min(1, this.anim.t / 0.1) : 0;
        drawAxe(g, 74, 6 + swing * 14, swing);
        // Kraftbalken unten
        const bx = 14, bw = 100, by = 63;
        px(g, '#20180f', bx - 1, by - 1, bw + 2, 8);
        px(g, '#c8453a', bx, by, bw, 6); px(g, '#e8685a', bx, by, bw, 1);
        px(g, '#4f9a3a', bx + bw * 0.32, by, bw * 0.36, 6); px(g, '#7ccf5a', bx + bw * 0.32, by, bw * 0.36, 1);
        px(g, '#ffd84a', bx + bw * 0.44, by, bw * 0.12, 6); px(g, '#fff6b0', bx + bw * 0.44, by, bw * 0.12, 1);
        const mx = Math.round(bx + this.pos * bw);
        px(g, '#20180f', mx - 2, by - 4, 5, 3); px(g, '#ffffff', mx - 1, by - 3, 3, 1);
        px(g, '#20180f', mx - 1, by - 1, 3, 8); px(g, '#ffffff', mx, by, 1, 6);
        // Scheite übrig
        for (let i = 0; i < this.rounds; i++) {
          const x = 6 + i * 7, y = 5;
          px(g, '#20180f', x - 1, y - 1, 6, 5);
          px(g, i < this.round ? '#5a4a3a' : PAL.wood[1], x, y, 4, 3); px(g, i < this.round ? '#6a5a4a' : '#e8c890', x + 3, y, 1, 3);
        }
        break;
      }
      case 'getreide':
        for (const s of this.spots) (this.skin === 'flachs' ? drawFlax : drawStalk)(g, s, this.t);
        break;
      case 'lehm': {
        this.stack.forEach((b, i) => drawBrick(g, b.x, 64 - 6 * (i + 1), b.w, i === 0));
        if (!this.lost) {
          const y0 = 64 - 6 * (this.stack.length + 1) - 12;
          if (this.fall) drawBrick(g, this.fall.x, y0 + 12 * Math.min(1, this.fall.t / 0.12), this.fall.w);
          else {
            const c = this.cur;
            // Schatten zeigt, wo der Ziegel landet
            px(g, 'rgba(32,24,15,0.3)', c.x, 64 - 6 * this.stack.length - 1, c.w, 1);
            drawBrick(g, c.x, y0, c.w);
            // Seil und Haken
            px(g, '#6a4a2a', c.x + c.w / 2, 0, 1, y0);
            px(g, '#20180f', c.x + c.w / 2 - 2, y0 - 2, 5, 2);
          }
        }
        // Ziel-Fähnchen auf Höhe 7
        const fy = 64 - 6 * (this.goal + 1);
        px(g, '#20180f', 116, fy - 1, 1, 9); px(g, '#d8463a', 117, fy - 1, 5, 3); px(g, 'rgba(255,244,214,0.5)', 96, fy + 5, 26, 1);
        break;
      }
      case 'wolle':
        for (const s of [...this.sheep].sort((a, b) => a.y - b.y)) (this.skin === 'milch' ? drawCow : drawSheep)(g, s);
        break;
      case 'erz':
        this.rocks.forEach((k, i) => {
          const shake = k.flash > 0 ? Math.round(Math.sin(k.flash * 80)) : 0;
          g.drawImage(this.rockArt[i], k.x - 13 + shake, k.y - 19);
          if (k.glint > 0 && this.skin === 'honig') drawHoney(g, k.x, k.y, this.t);
          else if (k.glint > 0) drawOre(g, k.x, k.y, this.t, this.skin === 'edel' ? [['#a82c74', '#ffc0e4'], ['#1c7c40', '#d0ffd8'], ['#1e6ab0', '#b4e8ff']][Math.floor(this.t * 0.7) % 3] : undefined);
          if (k.flash > 0.13) px(g, 'rgba(255,255,255,0.5)', k.x - 9, k.y - 14, 18, 12);
        });
        break;
      case 'gold': {
        const f = this.flow || 0;
        for (let i = 0; i < 14; i++) {
          const hh = hash(i, 77), y = 18 + hh % 42, w = 4 + (hh >>> 5) % 8;
          const x = Math.round(((hh >>> 9) % 140 + f * (22 + i % 5)) % 150 - 10);
          px(g, i % 3 ? PAL.water[1] : PAL.water[2], x, y, w, 1);
        }
        for (const it of this.items) {
          const x = Math.round(it.x), y = Math.round(it.y + Math.sin(it.ph) * 1.5);
          px(g, 'rgba(36,120,220,0.6)', x - 4, y + 2, 9, 2);
          if (it.nug && this.skin === 'fisch') g.drawImage(fishArt(Math.floor(it.ph * 1.5) % 2), x - 7, y - 5);
          else if (it.nug) {
            px(g, '#20180f', x - 3, y - 2, 7, 5); px(g, this.skin === 'sand' ? '#d09a3c' : '#e0a020', x - 2, y - 1, 5, 3); px(g, this.skin === 'sand' ? '#ffe69a' : '#ffd84a', x - 2, y - 1, 3, 2); px(g, '#ffffff', x - 2, y - 1, 1, 1);
            if (Math.sin(it.ph * 3) > 0.6) { px(g, '#ffffff', x + 3, y - 4, 1, 1); px(g, '#fff6b0', x + 2, y - 4, 3, 1); px(g, '#fff6b0', x + 3, y - 5, 1, 3); }
          } else {
            px(g, '#20180f', x - 3, y - 2, 7, 5); px(g, '#8e929e', x - 2, y - 1, 5, 3); px(g, '#b8bcc6', x - 2, y - 1, 2, 1);
          }
        }
        break;
      }
      case 'ring': {
        // Boden zieht vorbei
        for (let i = 0; i < 16; i++) { const hh = hash(i, 97), x = Math.round(((hh % 150) - this.run * 62) % 150 + 150) % 150 - 10; px(g, i % 3 ? PAL.sand[2] : PAL.sand[0], x, 46 + (hh >>> 8) % 24, 4 + hh % 4, 1); }
        for (const r of this.rings) {
          const x = Math.round(r.x), y = Math.round(r.y);
          px(g, '#6a4a2a', x, 0, 1, y - 5);
          for (let j = -4; j <= 4; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i / 3, j / 4); if (d <= 1.12 && d > 0.55) px(g, d > 0.98 ? '#20180f' : r.miss ? '#a89878' : i < 0 ? '#fff0a8' : '#f4c22a', x + i, y + j, 1, 1); }
        }
        // Pferd und Reiter, die Lanze zeigt auf die Höhe des Fingers
        const up = Math.sin(this.run * 15) > 0 ? 1 : 0, art = this.riders ||= [0, 1].map(k => sprite(40, 40, o => drawRider(o, 16, 38, k)));
        px(g, 'rgba(32,24,15,0.28)', 8, 66, 30, 3);
        g.drawImage(art[up], 4, 28 - up);
        const hx = 27, hy = 50 - up, n = TIP - hx;
        for (let i = 0; i <= n; i++) { const y = Math.round(hy + (this.lance - hy) * i / n); px(g, '#20180f', hx + i, y - 1, 1, 4); }
        for (let i = 0; i <= n; i++) { const y = Math.round(hy + (this.lance - hy) * i / n); px(g, i > n - 4 ? '#e6eaf2' : i % 6 < 3 ? '#e4523e' : '#fff4d6', hx + i, y, 1, 2); }
        break;
      }
      default: break;
    }
  }
}

// ---------- Figuren für die Spiele ----------
const TIP = 52; // hier ist die Spitze der Lanze
// Großer Reiter fürs Ringstechen, (x, y) = Mitte am Boden, k = Schritt
function drawRider(o, x, y, k) {
  const H = '#9a6838', D = '#6e4422', M = '#3a2414';
  for (const [lx, a] of [[-9, k], [-5, 1 - k], [5, k], [9, 1 - k]]) { px(o, D, x + lx + (a ? 1 : -1), y - 8, 2, 7); px(o, '#2a1a10', x + lx + (a ? 2 : -1), y - 2, 2, 1); }
  px(o, H, x - 11, y - 16, 22, 9); px(o, D, x - 11, y - 9, 22, 2); px(o, '#c08a50', x - 9, y - 16, 14, 1);
  px(o, H, x + 8, y - 23, 6, 9); px(o, H, x + 11, y - 26, 8, 6); px(o, D, x + 17, y - 23, 2, 3); px(o, '#20180f', x + 14, y - 24, 1, 1); px(o, H, x + 12, y - 28, 2, 2);
  px(o, M, x + 6, y - 25, 3, 10); px(o, M, x + 9, y - 27, 3, 3); px(o, M, x - 13, y - 15, 2, 9);
  px(o, '#3e64d0', x - 10, y - 15, 16, 6); px(o, '#ffd84a', x - 10, y - 10, 16, 1); px(o, '#ffd84a', x - 4, y - 14, 3, 3);
  px(o, '#c8ccd6', x - 4, y - 26, 8, 11); px(o, '#3e64d0', x - 2, y - 25, 4, 10); px(o, '#ffffff', x + 2, y - 26, 1, 8); px(o, '#9aa0ae', x - 1, y - 16, 3, 8);
  px(o, '#c8ccd6', x - 3, y - 33, 7, 7); px(o, '#20180f', x, y - 31, 5, 1); px(o, '#9aa0ae', x - 3, y - 28, 7, 1); px(o, '#e4523e', x - 4, y - 36, 5, 3); px(o, '#ff9a86', x - 2, y - 36, 2, 1);
  px(o, '#c8ccd6', x + 3, y - 23, 6, 3); px(o, '#9aa0ae', x + 7, y - 23, 3, 3);
}
function drawLog(g, x, y) {
  px(g, '#20180f', x - 1, y, 14, 19);
  px(g, PAL.wood[1], x, y + 2, 12, 16); px(g, '#94603a', x, y + 2, 3, 16); px(g, PAL.wood[2], x + 9, y + 2, 3, 16);
  for (let i = 0; i < 4; i++) px(g, PAL.trunkD, x + 2 + (i * 3) % 9, y + 5 + i * 3, 1, 3);
  px(g, '#e8c890', x, y + 1, 12, 3); px(g, '#c8a068', x + 3, y + 2, 6, 1); px(g, '#20180f', x - 1, y - 1, 14, 1);
}
function drawHalf(g, x, y, right) {
  px(g, '#20180f', x - 1, y - 1, 8, 20);
  px(g, right ? '#e8c890' : PAL.wood[1], x, y, 6, 18);
  px(g, right ? PAL.wood[1] : '#e8c890', x + (right ? 4 : 0), y, 2, 18);
}
function drawAxe(g, x, y, swing) {
  const tilt = Math.round(swing * 3);
  px(g, '#20180f', x - 1 - tilt, y - 1, 4, 22);
  px(g, '#9a6838', x - tilt, y, 2, 20); px(g, '#c89058', x - tilt, y, 1, 20);
  // Axtkopf
  px(g, '#20180f', x - 9 - tilt, y + 13, 10, 8);
  px(g, '#b8bcc6', x - 8 - tilt, y + 14, 8, 6); px(g, '#e0e2e8', x - 8 - tilt, y + 14, 2, 6); px(g, '#62666f', x - 2 - tilt, y + 14, 2, 6);
}
// Flachs: erst grün, reif mit blauen Blüten
function drawFlax(g, s, t) {
  const x = Math.round(s.x), y = s.y;
  if (s.cut > 0) { px(g, '#20180f', x - 5, y - 1, 11, 3); px(g, '#8a9a4a', x - 4, y - 1, 9, 2); return; }
  const ripe = s.ripe > 0, sway = ripe ? Math.round(Math.sin(t * 5 + x) * 1) : 0;
  px(g, 'rgba(32,24,15,0.35)', x - 7, y + 1, 15, 2);
  for (const [dx, h] of [[-6, 9], [-3, 12], [0, 14], [3, 12], [6, 9]]) {
    px(g, '#2a5a2a', x + dx - 1, y - h, 3, h + 1); px(g, '#6ab04a', x + dx, y - h, 1, h + 1); px(g, '#8ccc60', x + dx - 1, y - h + 4, 1, 1); px(g, '#8ccc60', x + dx + 1, y - h + 7, 1, 1);
    const X = x + dx + sway, Y = y - h - 3;
    if (ripe) { px(g, '#1e2a6a', X - 2, Y - 1, 5, 5); px(g, '#6a8aec', X - 1, Y - 1, 3, 5); px(g, '#6a8aec', X - 2, Y, 5, 3); px(g, '#a8c0ff', X - 1, Y, 2, 1); px(g, '#fff0a8', X, Y + 1, 1, 1); }
    else { px(g, '#2a5a2a', X - 1, Y + 1, 3, 3); px(g, '#8ccc60', X, Y + 1, 1, 2); }
  }
}
// Bienenkorb (18 × 18) und der Honig, der heraustropft
function drawHive(o, x, y) {
  [[7, 4], [5, 8], [4, 10], [3, 12], [2, 14], [2, 14], [1, 16], [1, 16], [1, 16]].forEach(([a, w], i) => {
    const Y = y + i * 2, c = i % 2 ? ['#e0b048', '#f4d074', '#b07c24'] : ['#c8923a', '#dcae54', '#94661c'];
    px(o, c[0], x + a, Y, w, 2); px(o, c[1], x + a + 1, Y, Math.max(2, Math.round(w / 3)), 1); px(o, c[2], x + a + w - Math.max(1, Math.round(w / 5)), Y, Math.max(1, Math.round(w / 5)), 2);
  });
  px(o, '#3a2410', x + 7, y + 12, 5, 5); px(o, '#1e1208', x + 8, y + 13, 3, 4);
}
function drawHoney(g, x, y, t) {
  const d = Math.round((t * 6) % 4);
  px(g, '#a8660c', x - 4, y - 8, 9, 3); px(g, '#ffc02c', x - 3, y - 8, 7, 2); px(g, '#fff0a8', x - 3, y - 8, 3, 1);
  px(g, '#a8660c', x - 3, y - 6, 3, 5 + (d >> 1)); px(g, '#ffc02c', x - 2, y - 6, 1, 4 + (d >> 1)); px(g, '#a8660c', x + 1, y - 6, 3, 4); px(g, '#ffc02c', x + 2, y - 6, 1, 3);
  for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1, X = Math.round(x + Math.cos(a) * 12), Y = Math.round(y - 11 + Math.sin(a * 1.3) * 6); px(g, '#ffffff', X, Y - 1, 2, 1); px(g, '#ffd84a', X, Y, 1, 1); px(g, '#3a2410', X + 1, Y, 1, 1); }
  if (Math.sin(t * 9) > 0) { px(g, '#ffffff', x + 7, y - 18, 1, 3); px(g, '#ffffff', x + 6, y - 17, 3, 1); }
}
const fishes = lookCache();
const fishArt = k => fishes(`fisch${k}`, () => sprite(15, 10, o => {
  px(o, '#5a9cd0', 4, 3, 7, 4); px(o, '#5a9cd0', 5, 2, 5, 6); px(o, '#8ac4ea', 5, 3, 5, 1); px(o, '#e8f6ff', 5, 6, 5, 1); px(o, '#14202c', 10, 4, 1, 1);
  px(o, '#2a5a86', 1, k ? 2 : 3, 2, k ? 2 : 1); px(o, '#2a5a86', 1, k ? 5 : 6, 2, 1); px(o, '#5a9cd0', 2, 4, 2, 2); px(o, '#2a5a86', 6, 1, 3, 1);
}));
function drawStalk(g, s, t) {
  const { x, y } = s;
  if (s.cut > 0) {
    for (const dx of [-3, -1, 1, 3]) px(g, '#c8a040', x + dx, y - 2, 1, 2);
    return;
  }
  if (s.ripe > 0) {
    // Reife Ähre: hoch, golden, glitzert
    px(g, 'rgba(255,230,120,0.25)', x - 7, y - 20, 15, 22);
    for (const dx of [-4, 0, 4]) {
      const h = dx ? 14 : 17;
      px(g, '#20180f', x + dx - 1, y - h - 1, 3, h + 2);
      px(g, '#b88214', x + dx, y - h + 5, 1, h - 5);
      px(g, '#e4b22c', x + dx, y - h, 1, 6); px(g, '#f6d65a', x + dx - 1, y - h + 1, 1, 4); px(g, '#f6d65a', x + dx + 1, y - h + 1, 1, 4);
      px(g, '#fff0a8', x + dx, y - h, 1, 1);
    }
    px(g, '#7ab040', x - 2, y - 5, 2, 1); px(g, '#7ab040', x + 2, y - 7, 2, 1);
    if (Math.sin(t * 14 + x) > 0.4) { px(g, '#ffffff', x + 5, y - 18, 1, 1); px(g, '#fff6b0', x + 4, y - 18, 3, 1); px(g, '#fff6b0', x + 5, y - 19, 1, 3); }
    return;
  }
  // Junges, grünes Korn (noch nicht reif)
  const h = s.ripe < 0 ? 4 : 6;
  for (const dx of [-3, 0, 3]) { px(g, '#3a7a2a', x + dx, y - h, 1, h); px(g, '#6ab04a', x + dx - 1, y - h + 1, 1, 1); }
}
function drawBrick(g, x, y, w, base) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w);
  px(g, '#20180f', x - 1, y - 1, w + 2, 7);
  px(g, base ? '#a85a40' : '#c84a32', x, y, w, 5); px(g, '#e06a4a', x, y, w, 1); px(g, '#8e2e1e', x, y + 4, w, 1);
  px(g, '#8e2e1e', x + w - 1, y, 1, 5);
  for (let i = 8; i < w - 2; i += 9) px(g, '#b04030', x + i, y + 1, 1, 3);
}
function brickBits(x, y) {
  return Array.from({ length: 8 }, (_, i) => ({ x: x + rnd(-10, 10), y, vx: rnd(-25, 25), vy: rnd(-30, 0), col: ['#c84a32', '#e06a4a', '#8e2e1e'][i % 3], life: 0.9, grav: 170, s: 2 }));
}
function drawSheep(g, s) {
  const x = Math.round(s.x), y = Math.round(s.y), f = s.vx > 0 ? 1 : -1;
  const step = Math.sin(s.ph) > 0 ? 1 : 0;
  // Schatten und Beine
  px(g, 'rgba(32,60,20,0.25)', x - 6, y, 13, 2);
  for (const [lx, o] of [[-4, step], [-1, 1 - step], [2, step], [4, 1 - step]]) px(g, '#3a3a40', x + lx * f, y - 3 + o, 1, 3 - o);
  if (s.wool) {
    px(g, '#20180f', x - 7, y - 11, 14, 9);
    for (const [bx, by, bw, bh] of [[-6, -10, 12, 7], [-5, -11, 4, 1], [0, -11, 4, 1], [-7, -8, 1, 3], [6, -8, 1, 3]]) px(g, '#ffffff', x + bx, y + by, bw, bh);
    px(g, '#dcdee8', x - 6, y - 4, 12, 1); px(g, '#e8eaf2', x + (f > 0 ? -4 : 1), y - 9, 3, 2);
  } else {
    px(g, '#20180f', x - 5, y - 9, 10, 7);
    px(g, '#f0d0c0', x - 4, y - 8, 8, 5); px(g, '#d8b0a0', x - 4, y - 4, 8, 1);
  }
  // Kopf
  const hx = x + (f > 0 ? 5 : -9);
  px(g, '#20180f', hx - 1, y - 11, 6, 6);
  px(g, '#4a4a54', hx, y - 10, 4, 4); px(g, '#ffffff', hx + (f > 0 ? 2 : 1), y - 9, 1, 1);
  px(g, '#4a4a54', hx + (f > 0 ? -1 : 4), y - 11, 1, 2);
}
// Kuh: wool = noch nicht gemolken (volles Euter)
function drawCow(g, s) {
  const x = Math.round(s.x), y = Math.round(s.y), f = s.vx > 0 ? 1 : -1, step = Math.sin(s.ph) > 0 ? 1 : 0;
  px(g, 'rgba(32,60,20,0.25)', x - 7, y, 15, 2);
  for (const [lx, o] of [[-5, step], [-3, 1 - step], [3, step], [5, 1 - step]]) { px(g, '#20180f', x + lx * f - 1, y - 4 + o, 3, 4 - o); px(g, '#e8e4dc', x + lx * f, y - 4 + o, 1, 3 - o); }
  if (s.wool) { px(g, '#20180f', x - 2 * f - 2, y - 4, 5, 3); px(g, '#f4a8a8', x - 2 * f - 1, y - 4, 3, 2); px(g, '#ffffff', x - 2 * f, y - 2, 1, 1); }
  px(g, '#20180f', x - 8, y - 11, 16, 8); px(g, '#ffffff', x - 7, y - 10, 14, 6); px(g, '#d8d8de', x - 7, y - 5, 14, 1);
  for (const [dx, dy, w, h] of [[-5, -10, 4, 3], [1, -8, 3, 3], [5, -10, 2, 2]]) px(g, '#3a3038', x + (f > 0 ? dx : -dx - w), y + dy, w, h);
  const hx = x + (f > 0 ? 6 : -11);
  px(g, '#20180f', hx - 1, y - 14, 7, 7); px(g, '#ffffff', hx, y - 13, 5, 5); px(g, '#3a3038', hx + (f > 0 ? 0 : 3), y - 13, 2, 3);
  px(g, '#f4a8a8', hx + (f > 0 ? 3 : 0), y - 10, 2, 2); px(g, '#20180f', hx + (f > 0 ? 3 : 1), y - 12, 1, 1); px(g, '#e8d8b0', hx, y - 15, 1, 2); px(g, '#e8d8b0', hx + 4, y - 15, 1, 2);
}
function boulder(o, cx, by, seed) {
  const S = PAL.stone;
  for (let y = 0; y < 16; y++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((15 - y) / 16) ** 2)) * 11) - (y < 3 ? 2 - y : 0);
    for (let x = -half; x <= half; x++) {
      const v = hash(x + seed * 31, y + seed * 7) % 9;
      px(o, x < -half * 0.3 && y < 9 ? (v === 0 ? S[1] : S[0]) : x > half * 0.5 || y > 12 ? (v === 0 ? S[2] : S[3]) : (v === 0 ? S[0] : v === 1 ? S[2] : S[1]), cx + x, by - 16 + y);
    }
  }
  px(o, S[3], cx - 3 + seed % 4, by - 10, 5, 1); px(o, S[3], cx + 1, by - 9, 1, 3);
}
function drawOre(g, x, y, t, [dark, light] = ['#2a4a80', '#9ad6ff']) {
  const pts = [[-4, -10], [-2, -9], [1, -11], [3, -8], [-1, -6], [4, -12], [-5, -7]];
  for (const [dx, dy] of pts) { px(g, dark, x + dx, y + dy, 2, 2); px(g, light, x + dx, y + dy, 1, 1); }
  const k = Math.sin(t * 16) > 0;
  px(g, 'rgba(160,220,255,0.3)', x - 8, y - 15, 16, 12);
  if (k) { px(g, '#ffffff', x + 5, y - 15, 1, 5); px(g, '#ffffff', x + 3, y - 13, 5, 1); }
  else { px(g, '#ffffff', x - 6, y - 12, 1, 3); px(g, '#ffffff', x - 7, y - 11, 3, 1); }
}
