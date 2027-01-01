// Klänge und Musik, ganz im Code erzeugt (Web Audio), ohne Tondateien.
// - play(name, { delay, step }): kurzer Klang (Bauen, Münzen, Karten, Räuber, Drache, ...). delay: Sekunden Verzögerung,
//   step: wievielter gleicher Klang nacheinander (die Töne steigen dann an, z. B. wenn Rohstoffe ankommen)
// - event(type): passender Klang zu einem Ereignis des Herolds
// - Musik: eine leise mittelalterliche Weise (Laute und Flöte im Dreiertakt), läuft in Schleife.
// Auf dem iPad darf Ton erst nach dem ersten Antippen starten; darum wartet alles auf die erste Berührung.
// Einstellungen: settings.sound (Klänge) und settings.music (Musik), getrennt abschaltbar.

const midi = n => 440 * 2 ** ((n - 69) / 12);
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16]; // ansteigende Töne, die immer zusammenpassen

// ---------- Die Weise (D-dorisch, 3/4-Takt) ----------
// Jede Phrase: 4 Takte zu 3 Schlägen. [Ton, Schläge]; Ton 0 = Pause. roots: Grundton je Takt (Bass)
const PHRASES = {
  A: { mel: [[69, 1], [74, 1], [72, 0.5], [71, 0.5], [69, 1.5], [67, 0.5], [65, 1], [64, 1], [65, 0.5], [67, 0.5], [69, 1], [62, 3]], roots: [50, 48, 45, 50] },
  B: { mel: [[69, 1], [72, 1], [74, 1], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [69, 1], [67, 1], [69, 3]], roots: [50, 45, 43, 45] },
  C: { mel: [[74, 1], [72, 0.5], [71, 0.5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 0.5], [67, 0.5], [65, 1], [64, 1], [65, 1.5], [64, 0.5], [62, 1]], roots: [50, 43, 48, 50] },
  D: { mel: [[62, 1], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [64, 1], [62, 1], [64, 1], [60, 1], [62, 3]], roots: [50, 48, 45, 50] },
  R: { mel: [[0, 6]], roots: [50, 0] }, // zwei ruhige Takte
};
const SONG = ['A', 'B', 'A', 'C', 'D', 'R'];
const BPM = 92;

export class Sound {
  constructor(settings) {
    this.set = settings;
    this.ctx = null;
    this.loop = 0;       // wievielter Durchgang der Weise (abwechselnd Laute und Flöte)
    this.musicOn = false;
    const unlock = () => {
      this.ensure();
      if (this.ctx?.state === 'running') {
        removeEventListener('pointerdown', unlock, true);
        removeEventListener('touchend', unlock, true);
        removeEventListener('keydown', unlock, true);
      }
    };
    addEventListener('pointerdown', unlock, true);
    addEventListener('touchend', unlock, true);
    addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else if (this.wanted()) this.ctx.resume();
    });
  }

  wanted() { return this.set.sound || this.set.music; }

  // Ton-Umgebung beim ersten Antippen anlegen (iPad erlaubt es nur dann)
  ensure() {
    if (!this.wanted()) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.master = ctx.createDynamicsCompressor();
      this.master.threshold.value = -18; this.master.ratio.value = 4;
      this.master.connect(ctx.destination);
      this.sfx = ctx.createGain(); this.sfx.gain.value = 0.5; this.sfx.connect(this.master);
      this.mus = ctx.createGain(); this.mus.gain.value = 0; this.mus.connect(this.master);
      // Ein kleiner Hall für die Musik (kurze Verzögerung mit Rückkopplung)
      const dl = ctx.createDelay(); dl.delayTime.value = 0.23;
      const fb = ctx.createGain(); fb.gain.value = 0.28;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      this.musIn = ctx.createGain();
      this.musIn.connect(this.mus);
      this.musIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.mus);
      this.noiseBuf = this.makeNoise();
      // iPad: einmal einen stillen Ton abspielen, damit die Ausgabe wirklich frei ist
      const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    this.updateMusic();
  }

  makeNoise() {
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Einstellungen geändert
  changed() {
    if (this.wanted()) this.ensure();
    this.updateMusic();
  }

  // ---------- Bausteine ----------
  // Einfacher Ton mit Hüllkurve. o: type, vol, a (Anstieg), d (Ausklingen), slide (Zielfrequenz), out, detune
  tone(freq, t, dur, o = {}) {
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const v = o.vol ?? 0.3, a = o.a ?? 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(o.out || this.sfx);
    if (o.vib) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.2; lg.gain.value = freq * 0.012;
      l.connect(lg); lg.connect(osc.frequency); l.start(t + 0.12); l.stop(t + dur + 0.05);
    }
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  // Rauschen durch einen Filter (Wischen, Klopfen, Grollen). f0 → f1: Filterfrequenz
  noise(t, dur, o = {}) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf;
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    f.Q.value = o.q ?? 1;
    const v = o.vol ?? 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.a ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.out || this.sfx);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  // Glocke: Grundton mit unharmonischen Obertönen
  bell(freq, t, vol = 0.18, dur = 1.2) {
    [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.9, 0.07]].forEach(([m, v]) => this.tone(freq * m, t, dur / Math.sqrt(m), { vol: vol * v, a: 0.002 }));
  }
  // Holz klopfen
  knock(t, freq = 180, vol = 0.35) {
    this.tone(freq, t, 0.12, { vol, slide: freq * 0.6, a: 0.002 });
    this.noise(t, 0.05, { f0: 900, q: 2, vol: vol * 0.6 });
  }
  // Gezupfte Saite (Laute)
  pluck(freq, t, dur, vol = 0.2, out) {
    this.tone(freq, t, dur, { type: 'triangle', vol, a: 0.004, out });
    this.tone(freq * 2, t, dur * 0.5, { type: 'sawtooth', vol: vol * 0.18, a: 0.003, lp: 2200, out });
  }
  // Blechbläser (Fanfare)
  brass(freq, t, dur, vol = 0.16) {
    this.tone(freq, t, dur, { type: 'sawtooth', vol, a: 0.04, lp: 1600 });
    this.tone(freq * 1.003, t, dur, { type: 'square', vol: vol * 0.35, a: 0.05, lp: 1200 });
  }

  // ---------- Klänge ----------
  play(name, { delay = 0, step = 0 } = {}) {
    if (!this.set.sound) return;
    this.ensure();
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    // Derselbe Klang nicht mehrmals im selben Augenblick (wird sonst nur laut)
    const at = c.currentTime + delay, was = (this.lastAt ||= {})[name];
    if (was !== undefined && Math.abs(at - was) < 0.03) return;
    this.lastAt[name] = at;
    // Kleine Klänge jedes Mal eine Spur anders, damit sie nicht nach Maschine klingen
    const t = at + 0.005, v = 0.95 + Math.random() * 0.1, up = PENTA[Math.min(step, PENTA.length - 1)];
    switch (name) {
      case 'click': this.knock(t, 420 * v, 0.12); break;
      case 'lift': this.noise(t, 0.09, { f0: 2400 * v, f1: 4600, q: 0.9, vol: 0.11, a: 0.015 }); this.tone(520 * v, t, 0.07, { vol: 0.05, slide: 700, a: 0.004 }); break;
      case 'drop': this.noise(t, 0.09, { f0: 3400 * v, f1: 1500, q: 0.9, vol: 0.09, a: 0.01 }); this.tone(480 * v, t, 0.08, { vol: 0.05, slide: 330, a: 0.004 }); break;
      case 'snap': this.knock(t, 640 * v, 0.07); break;
      case 'soft': this.tone(210 * v, t, 0.13, { type: 'triangle', vol: 0.16, slide: 150, a: 0.004 }); this.noise(t, 0.05, { type: 'lowpass', f0: 700, vol: 0.08 }); break;
      case 'tick': this.knock(t, midi(74 + up), 0.06); break;
      case 'collect': this.pluck(midi(76 + up), t, 0.28, 0.09); this.tone(midi(88 + up), t, 0.16, { vol: 0.03, a: 0.002 }); break;
      case 'card': this.noise(t, 0.16, { f0: 1800, f1: 5200, q: 0.8, vol: 0.16, a: 0.03 }); break;
      case 'road':
        this.knock(t, 150 * v, 0.34); this.knock(t + 0.1, 170 * v, 0.25);
        this.noise(t + 0.05, 0.25, { type: 'lowpass', f0: 1200, vol: 0.12 });
        break;
      case 'build':
        // Erst der dumpfe Aufsetzer, dann zwei Hammerschläge
        this.tone(105 * v, t, 0.16, { vol: 0.42, slide: 62, a: 0.002 });
        this.knock(t, 170 * v, 0.35); this.knock(t + 0.12, 200 * v, 0.3); this.knock(t + 0.24, 190 * v, 0.32);
        this.bell(1046, t + 0.36, 0.12, 0.8);
        break;
      case 'city':
        this.tone(95, t, 0.2, { vol: 0.46, slide: 55, a: 0.002 });
        this.knock(t, 160, 0.35); this.knock(t + 0.12, 190, 0.32);
        [784, 988, 1175, 1568].forEach((f, k) => this.bell(f, t + 0.26 + k * 0.09, 0.1, 0.9));
        break;
      case 'castle':
        this.brass(midi(62), t, 0.25); this.brass(midi(69), t + 0.22, 0.25); this.brass(midi(74), t + 0.44, 0.7);
        this.noise(t, 0.3, { type: 'lowpass', f0: 300, vol: 0.25 });
        break;
      case 'land': this.noise(t, 0.2, { type: 'lowpass', f0: 600, vol: 0.18 }); this.pluck(midi(67), t + 0.05, 0.4, 0.12); break;
      case 'coin': this.bell(1568, t, 0.1, 0.4); this.bell(2093, t + 0.07, 0.1, 0.5); this.bell(2637, t + 0.14, 0.06, 0.4); break;
      case 'harvest': [67, 71, 74, 79].forEach((n, k) => this.pluck(midi(n), t + k * 0.08, 0.5, 0.13)); break;
      case 'morning': [79, 84, 88, 91].forEach((n, k) => this.bell(midi(n), t + k * 0.18, 0.08, 1.4)); break;
      case 'night': [64, 60, 57].forEach((n, k) => this.tone(midi(n), t + k * 0.25, 0.9, { type: 'triangle', vol: 0.07, a: 0.1 })); break;
      case 'clouds': this.noise(t, 0.9, { type: 'lowpass', f0: 250, f1: 1400, vol: 0.09, a: 0.35 }); break;
      case 'event': this.brass(midi(67), t, 0.18, 0.12); this.brass(midi(74), t + 0.16, 0.45, 0.12); break;
      case 'sun': [72, 76, 79, 84].forEach((n, k) => this.bell(midi(n), t + k * 0.1, 0.09, 1.1)); break;
      case 'season': [76, 79, 83].forEach((n, k) => this.bell(midi(n), t + k * 0.14, 0.08, 1.3)); break;
      case 'fanfare':
        [[67, 0.16], [72, 0.16], [76, 0.16], [79, 0.5]].reduce((tt, [n, d]) => { this.brass(midi(n), tt, d + 0.05); return tt + d; }, t);
        break;
      case 'robber':
        this.tone(70, t, 0.35, { vol: 0.5, slide: 40, a: 0.003 }); this.tone(70, t + 0.25, 0.35, { vol: 0.45, slide: 40, a: 0.003 });
        this.tone(midi(50), t + 0.1, 0.6, { type: 'sawtooth', vol: 0.09, lp: 900 }); this.tone(midi(53), t + 0.1, 0.6, { type: 'sawtooth', vol: 0.08, lp: 900 }); this.tone(midi(56), t + 0.1, 0.6, { type: 'sawtooth', vol: 0.07, lp: 900 });
        break;
      case 'dragon':
        this.noise(t, 1.4, { type: 'lowpass', f0: 180, f1: 90, vol: 0.5, a: 0.2 });
        this.tone(140, t + 0.1, 1.1, { type: 'sawtooth', vol: 0.18, slide: 55, lp: 700, a: 0.1 });
        this.tone(147, t + 0.1, 1.1, { type: 'sawtooth', vol: 0.14, slide: 58, lp: 700, a: 0.1 });
        break;
      case 'fire': this.noise(t, 0.7, { f0: 600, f1: 2500, q: 0.6, vol: 0.25, a: 0.05 }); this.tone(220, t, 0.4, { type: 'sawtooth', vol: 0.08, slide: 110, lp: 800 }); break;
      case 'sword': this.noise(t, 0.12, { f0: 4000, q: 3, vol: 0.2 }); this.bell(1760, t + 0.02, 0.08, 0.5); this.bell(1865, t + 0.02, 0.06, 0.4); break;
      case 'nope': this.tone(midi(64), t, 0.18, { type: 'triangle', vol: 0.14 }); this.tone(midi(60), t + 0.14, 0.3, { type: 'triangle', vol: 0.14 }); break;
      case 'undo': this.noise(t, 0.22, { f0: 4000, f1: 1200, q: 0.8, vol: 0.14, a: 0.05 }); this.knock(t + 0.2, 300, 0.12); break;
      case 'find': [72, 79, 84, 88].forEach((n, k) => this.bell(midi(n), t + k * 0.07, 0.08, 0.9)); break;
      // Fest: eine kurze Tanzmelodie mit Laute, Trommel und Glöckchen
      case 'feier': {
        // Die Musik macht so lange Platz
        if (this.musicOn) { const m = this.mus.gain; m.cancelScheduledValues(t); m.setValueAtTime(m.value, t); m.linearRampToValueAtTime(0.04, t + 0.3); m.setValueAtTime(0.04, t + 5.6); m.linearRampToValueAtTime(0.32, t + 7.5); }
        const q = 0.17, mel = [79, 76, 79, 84, 83, 79, 76, 74, 76, 79, 76, 72, 74, 79, 78, 79, 79, 76, 79, 84, 86, 84, 83, 79, 81, 83, 84, 83, 81, 79, 84, 84];
        mel.forEach((n, k) => { this.pluck(midi(n), t + k * q, 0.35, 0.1); if (k % 4 === 0) this.pluck(midi([48, 52, 53, 55, 48, 52, 53, 48][k / 4]), t + k * q, 0.6, 0.11); if (k % 2 === 0) this.knock(t + k * q, k % 4 ? 260 : 150, 0.09); if (k % 8 === 7) this.bell(midi(n + 12), t + k * q, 0.04, 0.8); });
        break;
      }
      case 'medal': [79, 83, 86, 91, 95].forEach((n, k) => this.bell(midi(n), t + k * 0.06, 0.08, 1.2)); break;
      case 'win':
        [[60, 0.2], [64, 0.2], [67, 0.2], [72, 0.4], [67, 0.2], [72, 0.9]].reduce((tt, [n, d]) => { this.brass(midi(n), tt, d + 0.05, 0.15); this.brass(midi(n - 12), tt, d + 0.05, 0.08); return tt + d; }, t);
        [84, 88, 91, 96].forEach((n, k) => this.bell(midi(n), t + 2.1 + k * 0.1, 0.07, 1.5));
        break;
      case 'lose': [67, 65, 64, 60].forEach((n, k) => this.tone(midi(n), t + k * 0.3, 0.5, { type: 'triangle', vol: 0.12 })); break;
    }
  }

  // Klang zu einem Ereignis des Herolds
  event(type) {
    const map = { raeuber: 'robber', sonne: 'sun', handel: 'coin', turnier: 'fanfare', karte: 'event', fest: 'harvest', drache: 'dragon', fund: 'find', season: 'season', lager: 'sword' };
    this.play(map[type] || 'event');
  }

  // ---------- Musik ----------
  updateMusic() {
    const on = !!this.set.music && !!this.ctx;
    if (on === this.musicOn) return;
    this.musicOn = on;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.mus.gain.cancelScheduledValues(t);
    this.mus.gain.setValueAtTime(this.mus.gain.value, t);
    this.mus.gain.linearRampToValueAtTime(on ? 0.32 : 0, t + (on ? 2 : 0.6));
    clearInterval(this.musT);
    if (on) {
      this.nextAt = Math.max(this.nextAt || 0, t + 0.3);
      this.musT = setInterval(() => this.schedule(), 250);
      this.schedule();
    }
  }

  // Immer eine Phrase im Voraus planen
  schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.musicOn) return;
    while (this.nextAt < c.currentTime + 1.5) {
      const phrase = PHRASES[SONG[this.part || 0]];
      this.playPhrase(phrase, this.nextAt);
      const beats = phrase.mel.reduce((s, [, b]) => s + b, 0);
      this.nextAt += beats * 60 / BPM;
      this.part = ((this.part || 0) + 1) % SONG.length;
      if (!this.part) this.loop++;
    }
  }

  playPhrase(ph, t0) {
    const beat = 60 / BPM, out = this.musIn, flute = this.loop % 2 === 1;
    let t = t0;
    for (const [n, b] of ph.mel) {
      if (n) {
        if (flute) this.tone(midi(n), t, b * beat * 0.95, { vol: 0.07, a: 0.06, vib: true, out });
        else this.pluck(midi(n), t, Math.min(1.6, b * beat * 1.4), 0.075, out);
      }
      t += b * beat;
    }
    // Begleitung: Grundton, Quinte, Oktave (wie eine zweite Laute)
    ph.roots.forEach((r, k) => {
      if (!r) return;
      const tb = t0 + k * 3 * beat;
      this.pluck(midi(r - 12), tb, 1.4, 0.07, out);
      this.pluck(midi(r - 5), tb + beat, 0.7, 0.035, out);
      this.pluck(midi(r), tb + 2 * beat, 0.7, 0.035, out);
    });
  }
}
