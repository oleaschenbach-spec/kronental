// Einstellungen und Spielstand. Beides liegt im Speicher des Browsers (localStorage)
// und bleibt erhalten, wenn die App auf dem iPad geschlossen wird.
const KEY_SETTINGS = 'kronental.settings';
const KEY_SAVE = 'kronental.save';
const SAVE_VERSION = 2; // erhöhen, wenn sich der Aufbau des Spielstands ändert (alte Stände werden dann verworfen)

export const DEFAULT_NAMES = ['Spieler 1', 'Spieler 2'];
// art: gewählte Bildversion (1–3) je Karte, z. B. { saegewerk: 2 }; fehlt eine Karte, gilt Version 1
export const DEFAULTS = { names: DEFAULT_NAMES, winVp: 12, fast: false, hints: true, shake: true, art: {} };

export function loadSettings() {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}') };
    s.names = [0, 1].map(i => (typeof s.names?.[i] === 'string' && s.names[i].trim()) || DEFAULT_NAMES[i]);
    if (![10, 12, 15].includes(s.winVp)) s.winVp = DEFAULTS.winVp;
    delete s.design; // früher: Auswahl zwischen drei Kartendesigns (jetzt immer „Wappen“)
    s.art = Object.fromEntries(Object.entries(s.art && typeof s.art === 'object' ? s.art : {}).filter(([, v]) => [1, 2, 3].includes(v)));
    return s;
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY_SETTINGS, JSON.stringify(s)); } catch { /* Speicher voll oder gesperrt */ }
}

// Gespeichertes Spiel laden; null, wenn keins da ist oder es nicht passt
export function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY_SAVE) || 'null');
    if (!d || d.v !== SAVE_VERSION) return null;
    const g = d.g;
    const ok = g && Array.isArray(g.players) && g.players.length === 2 && g.players.every(p => p.grid && p.stacks && Array.isArray(p.hand))
      && Array.isArray(g.market) && Array.isArray(g.deck) && g.winner === null;
    return ok ? g : null;
  } catch {
    return null;
  }
}

export function saveGame(g) {
  try {
    if (g.winner !== null) localStorage.removeItem(KEY_SAVE);
    else localStorage.setItem(KEY_SAVE, JSON.stringify({ v: SAVE_VERSION, g }));
  } catch { /* Speicher voll oder gesperrt */ }
}

export function clearGame() {
  try { localStorage.removeItem(KEY_SAVE); } catch { /* egal */ }
}
