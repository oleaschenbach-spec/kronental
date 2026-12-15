// Offline-Speicher für die iPad-App.
// Nach dem ersten Öffnen läuft Kronental auch ohne Internet.
// Die Seite selbst kommt immer zuerst aus dem Netz, damit neue Versionen sofort ankommen;
// Bilder, Schrift und Code kommen aus dem Speicher (ihre Dateinamen ändern sich bei jeder neuen Version).
const CACHE = 'kronental-3'; // erhöhen, wenn sich App-Symbole ändern

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './manifest.webmanifest', './icons/icon-192.png'])));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.cache === 'no-store') return; // Suche nach neuer Version (src/main.js): immer direkt ins Netz

  if (req.mode === 'navigate') {
    e.respondWith(
      // no-cache: am Zwischenspeicher des Browsers vorbei immer beim Server nachfragen
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./'))),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    })),
  );
});
