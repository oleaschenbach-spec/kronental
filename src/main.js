// Kronental – Einstieg. Lädt Schrift und Stil, dann startet das Spiel.
import './style.css';
import './looks.css';
import { App } from './app.js';
import { applyLook } from './ui/theme.js';
import { LOOK } from './pixel/look.js';
import { loadSettings } from './settings.js';

// Nach „Aktualisieren“ hängt ?neu=… an der Adresse (damit wirklich frisch geladen wird): wieder entfernen
if (location.search.includes('neu=')) {
  const u = new URL(location.href);
  u.searchParams.delete('neu');
  history.replaceState(null, '', u.pathname + u.search + u.hash);
}

applyLook(loadSettings().look); // Grafik wie in den Einstellungen gewählt

// Erst starten, wenn die Schrift des Looks geladen ist (sonst springt die Oberfläche).
const start = () => { window.kronental = new App(); };
if (document.fonts?.load) {
  Promise.all([document.fonts.load(`400 8px "${LOOK.font}"`), document.fonts.load(`600 8px "${LOOK.font}"`), document.fonts.load(`600 8px "${LOOK.tfont || LOOK.font}"`)])
    .catch(() => {}).then(start);
} else start();

// Offline-Speicher für die iPad-App (nur in der veröffentlichten Version, siehe public/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
