// Vormalen in ruhigen Momenten: Bilder, die bald gebraucht werden (Wolkenwand, Vorschaubilder der Fenster, Karten),
// entstehen Stück für Stück, solange niemand tippt. Sonst würde das erste Öffnen eines Fensters haken.
export class Warm {
  constructor(app) { this.app = app; this.jobs = []; }
  // Neue Liste (ersetzt die alte). Was schon gemalt ist, kostet nichts mehr.
  plan(jobs, wait = 900) {
    this.jobs = jobs;
    clearTimeout(this.t);
    this.t = setTimeout(() => this.tick(), wait);
  }
  tick() {
    const { app } = this, w = app.world;
    // Im Fürstenhof nicht: Dort färbt die Jahreszeit die Bilder, die Vorschauen sollen aber immer gleich aussehen
    const quiet = !document.hidden && w.season < 0 && performance.now() - (app.lastPointer || 0) > 700 && !app.cam.moving && !w.pop && !w.parts.length;
    if (quiet) { const job = this.jobs.shift(); try { job?.(); } catch (e) { console.warn('Vormalen', e); } }
    if (this.jobs.length) this.t = setTimeout(() => this.tick(), quiet ? 110 : 450);
  }
}
