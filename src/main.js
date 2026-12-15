// Kronental – Einstieg. Lädt Schrift und Stil, dann startet das Spiel.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './style.css';
import { App } from './app.js';

// Erst starten, wenn die Pixel-Schrift geladen ist (sonst springt die Oberfläche).
const start = () => { window.kronental = new App(); };
if (document.fonts?.load) {
  Promise.all([document.fonts.load('400 8px "Pixelify Sans"'), document.fonts.load('600 8px "Pixelify Sans"')])
    .catch(() => {}).then(start);
} else start();

// Offline-Speicher für die iPad-App (nur in der veröffentlichten Version, siehe public/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  // Neue Version da? Die iPad-App lädt beim Zurückholen nicht neu. Darum fragen wir beim Start
  // und beim Zurückkommen nach und laden neu, aber nur im Startbild (nie mitten im Spiel).
  const mine = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  const checkUpdate = () => {
    if (!mine || !navigator.onLine) return;
    fetch('./', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(html => {
      const m = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/) || html.match(/<script[^>]+src="([^"]+)"[^>]+type="module"/);
      if (!m || m[1] === mine) return;
      const tried = sessionStorage.getItem('kronental.reload');
      if (tried === m[1]) return; // schon einmal versucht, nicht endlos neu laden
      const reload = () => { sessionStorage.setItem('kronental.reload', m[1]); location.reload(); };
      const wait = () => (window.kronental?.screen === 'title' ? reload() : setTimeout(wait, 2000));
      wait();
    }).catch(() => {});
  };
  window.addEventListener('load', () => setTimeout(checkUpdate, 1500));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
}
