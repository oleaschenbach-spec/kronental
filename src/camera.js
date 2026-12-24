// Kamera: weiche Fahrten beim Zoomen, Schwung beim Verschieben.
// Der Ausschnitt selbst steht in app.zoom ({ z, x, y }), hier wird er nur über die Zeit bewegt.
import { calm } from './ui/feel.js';

const ease = k => 1 - (1 - k) ** 3;

export class Camera {
  constructor(app) {
    this.app = app;
    this.trip = null;  // laufende Fahrt { from, to, t0, ms }
    this.spin = null;  // Schwung nach dem Loslassen { x, y, vx, vy, t }
    this.trail = [];   // letzte Fingerpunkte, daraus kommt die Geschwindigkeit
  }
  get moving() { return !!this.trip || !!this.spin; }
  stop() { this.trip = null; this.spin = null; }

  // Weich zu einem Ausschnitt fahren
  to(z, x, y, ms = 280) {
    const to = this.app.clampView(z, x, y), from = { ...this.app.zoom };
    this.stop();
    if (calm() || (Math.abs(from.z - to.z) < 0.002 && Math.hypot(from.x - to.x, from.y - to.y) < 1)) { this.app.setZoom(to.z, to.x, to.y); return; }
    this.trip = { from, to, t0: performance.now(), ms };
  }
  // Um einen Punkt auf dem Bildschirm herum vergrößern (der Punkt bleibt, wo er ist)
  at(cx, cy, z, ms) {
    const f = this.app.zoom, wx = (cx - f.x) / f.z, wy = (cy - f.y) / f.z;
    z = this.app.clampZ(z);
    this.to(z, cx - wx * z, cy - wy * z, ms);
  }
  // Nach dem Zoomen mit zwei Fingern: auf eine Stufe einrasten, bei der alle Pixel gleich groß sind
  settle(cx, cy) {
    const { z } = this.app.zoom, k = this.app.s * (this.app.dpr || 1), nz = Math.round(z * k) / k;
    if (nz >= 1 && Math.abs(nz - z) > 0.001 && Math.abs(nz - z) < 0.26) this.at(cx, cy, nz, 160);
  }

  // Verschieben: Fingerspur merken, beim Loslassen gleitet die Karte weiter
  track(x, y) {
    const t = performance.now();
    this.trail.push({ x, y, t });
    while (this.trail.length > 2 && t - this.trail[0].t > 90) this.trail.shift();
  }
  fling() {
    const tr = this.trail, a = tr[0], b = tr[tr.length - 1];
    this.trail = [];
    if (!a || a === b || calm() || performance.now() - b.t > 60) return;
    const dt = Math.max(8, b.t - a.t), vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    if (Math.hypot(vx, vy) < 0.18) return;
    this.trip = null;
    this.spin = { x: this.app.zoom.x, y: this.app.zoom.y, vx, vy, t: performance.now() };
  }

  // Ein Schritt je Bild
  step(t) {
    const app = this.app;
    if (this.trip) {
      const { from, to, t0, ms } = this.trip, k = Math.max(0, Math.min(1, (t - t0) / ms)), e = ease(k);
      // Zoom gleichmäßig in Stufen (sonst wirkt der Anfang ruckartig), die Lage folgt dem Zoom
      const z = from.z * (to.z / from.z) ** e, q = Math.abs(to.z - from.z) > 0.002 ? (z - from.z) / (to.z - from.z) : e;
      if (k >= 1) { this.trip = null; app.setZoom(to.z, to.x, to.y); } else app.setZoom(z, from.x + (to.x - from.x) * q, from.y + (to.y - from.y) * q);
      return;
    }
    if (this.spin) {
      const p = this.spin, dt = Math.min(40, Math.max(0, t - p.t)), f = Math.exp(-dt / 240);
      p.t = t;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= f; p.vy *= f;
      const want = [p.x, p.y];
      app.setZoom(app.zoom.z, p.x, p.y);
      // Am Rand angekommen: in dieser Richtung anhalten
      if (Math.abs(app.zoom.x - want[0]) > 1) { p.vx = 0; p.x = app.zoom.x; }
      if (Math.abs(app.zoom.y - want[1]) > 1) { p.vy = 0; p.y = app.zoom.y; }
      if (Math.hypot(p.vx, p.vy) < 0.02) this.spin = null;
    }
  }
}
