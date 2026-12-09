// Einstellungen und Spielstand. Beides liegt im Speicher des Browsers (localStorage)
// und bleibt erhalten, wenn die App auf dem iPad geschlossen wird.
const KEY_SETTINGS = 'kronental.settings';
const KEY_SAVE = 'kronental.save';
const SAVE_VERSION = 2; // erhöhen, wenn sich der Aufbau des Spielstands ändert (alte Stände werden dann verworfen)

export const DEFAULT_NAMES = ['Spieler 1', 'Spieler 2'];
// art: gewählte Bildversion (1–3) je Karte, z. B. { saegewerk: 2 }; fehlt eine Karte, gilt der Standard (DEFAULT_ART in src/pixel/sprites.js)
// test: Testmodus, alle Landschaften beider Spieler sind immer voll (unendlich Rohstoffe)
// cmap: Hintergrund im klassischen Modus (1–4, siehe src/render/classicmaps.js)
// rules: zuletzt gewählte Bausteine für „Experimentell“ (siehe normRules in src/logic/game.js)
// showBot: Züge des Computer-Gegners Schritt für Schritt zeigen
export const DEFAULTS = { names: DEFAULT_NAMES, winVp: 12, fast: false, hints: true, shake: true, test: false, cmap: 1, art: {}, rules: { seasons: true, castles: true }, showBot: true };

export function loadSettings() {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}') };
    s.names = [0, 1].map(i => (typeof s.names?.[i] === 'string' && s.names[i].trim()) || DEFAULT_NAMES[i]);
    if (![10, 12, 15].includes(s.winVp)) s.winVp = DEFAULTS.winVp;
    if (![1, 2, 3, 4].includes(s.cmap)) s.cmap = DEFAULTS.cmap;
    if (!s.rules || typeof s.rules !== 'object') s.rules = { ...DEFAULTS.rules };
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

// Ein Spielstand je Spielart ('classic', 'exp'). Früher gab es nur einen (freie Fläche = heute „Experimentell“).
const saveKey = mode => `${KEY_SAVE}.${mode}`;
function migrateOldSave() {
  try {
    const old = localStorage.getItem(KEY_SAVE);
    if (!old) return;
    const d = JSON.parse(old);
    if (d && d.v === SAVE_VERSION && d.g && !localStorage.getItem(saveKey('exp'))) {
      d.g.mode = 'exp';
      localStorage.setItem(saveKey('exp'), JSON.stringify({ ...d, t: d.t || 1 }));
    }
    localStorage.removeItem(KEY_SAVE);
  } catch { /* egal */ }
}
function readSave(mode) {
  try {
    const d = JSON.parse(localStorage.getItem(saveKey(mode)) || 'null');
    if (!d || d.v !== SAVE_VERSION) return null;
    const g = d.g;
    const ok = g && Array.isArray(g.players) && g.players.length === 2 && g.players.every(p => p.grid && p.stacks && Array.isArray(p.hand))
      && Array.isArray(g.market) && Array.isArray(g.deck) && g.winner === null;
    if (!ok) return null;
    g.mode = mode;
    return { g, t: d.t || 0 };
  } catch {
    return null;
  }
}

// Gespeichertes Spiel einer Spielart laden; ohne Angabe das zuletzt gespielte. null, wenn keins da ist.
export function loadGame(mode) {
  migrateOldSave();
  if (mode) return readSave(mode)?.g || null;
  const all = ['classic', 'exp'].map(readSave).filter(Boolean).sort((a, b) => b.t - a.t);
  return all[0]?.g || null;
}

export function saveGame(g) {
  try {
    const k = saveKey(g.mode || 'classic');
    if (g.winner !== null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify({ v: SAVE_VERSION, t: Date.now(), g }));
  } catch { /* Speicher voll oder gesperrt */ }
}

export function clearGame(mode) {
  try { localStorage.removeItem(saveKey(mode || 'classic')); } catch { /* egal */ }
}
