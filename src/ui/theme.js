// Look des ganzen Spiels einschalten (Einstellungen → Grafik): Farben der Welt und der gezeichneten
// Oberfläche (src/pixel/look.js), dazu Schrift und Farben der Fenster als CSS-Variablen (src/style.css, src/looks.css).
import { LOOK, useLook } from '../pixel/look.js';

export function applyLook(n) {
  useLook(n);
  const root = document.documentElement;
  root.dataset.look = LOOK.id;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', LOOK.css.bg);
  root.style.setProperty('--font', `"${LOOK.font}"`); // Schrift für alle Texte
  root.style.setProperty('--tfont', `"${LOOK.tfont || LOOK.font}"`); // Zierschrift für die Titelbänder
  for (const [k, v] of Object.entries(LOOK.css)) root.style.setProperty(`--${k}`, v);
}
