// Neue Version laden, ohne die App vom Home-Bildschirm zu löschen und neu anzulegen.
// Die laufende Version kennt ihre Kennung (BUILD), version.json auf dem Server die neueste.
/* global __BUILD__ */
export const BUILD = typeof __BUILD__ === 'object' && __BUILD__ ? __BUILD__ : { id: 'dev', time: null };

// Datum der laufenden Version zum Anzeigen, z. B. „15.12.2026, 10:26 Uhr“
export function versionText(v = BUILD) {
  if (!v.time) return 'Entwicklerversion';
  const d = new Date(v.time);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())} Uhr`;
}

// Neueste Version vom Server fragen (am Speicher vorbei). null = keine Verbindung.
export async function fetchLatest() {
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const v = await r.json();
    return v && typeof v.id === 'string' ? v : null;
  } catch {
    return null;
  }
}

export const isNewer = v => !!v && BUILD.id !== 'dev' && v.id !== BUILD.id;

// Alles frisch laden: Offline-Speicher leeren, Hintergrund-Helfer erneuern, Seite neu öffnen.
// Spielstände liegen woanders (localStorage) und bleiben erhalten.
export async function reloadFresh() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) || [];
    await Promise.all(regs.map(r => r.update().catch(() => {})));
  } catch { /* egal */ }
  try {
    if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
  } catch { /* egal */ }
  const u = new URL(location.href);
  u.searchParams.set('neu', Date.now().toString(36));
  location.replace(u.toString());
}
