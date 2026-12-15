// Kronental – Einstieg. Lädt Schrift und Stil, dann startet das Spiel.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './style.css';
import { App } from './app.js';

// Nach „Aktualisieren“ hängt ?neu=… an der Adresse (damit wirklich frisch geladen wird): wieder entfernen
if (location.search.includes('neu=')) {
  const u = new URL(location.href);
  u.searchParams.delete('neu');
  history.replaceState(null, '', u.pathname + u.search + u.hash);
}

// Erst starten, wenn die Pixel-Schrift geladen ist (sonst springt die Oberfläche).
const start = () => { window.kronental = new App(); };
if (document.fonts?.load) {
  Promise.all([document.fonts.load('400 8px "Pixelify Sans"'), document.fonts.load('600 8px "Pixelify Sans"')])
    .catch(() => {}).then(start);
} else start();

// Offline-Speicher für die iPad-App (nur in der veröffentlichten Version, siehe public/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
