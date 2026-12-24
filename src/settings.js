// Einstellungen und Spielstand. Beides liegt im Speicher des Browsers (localStorage)
// und bleibt erhalten, wenn die App auf dem iPad geschlossen wird.
// Zum Testen mit zwei Tabs auf einem Rechner: „?platz=b“ in der Adresse gibt dem Tab einen eigenen
// Speicher (eigene Einstellungen, eigener Spielstand, eigene Geräte-Kennung für Online).
const PLATZ = (() => { try { return (new URLSearchParams(location.search).get('platz') || '').replace(/[^a-z0-9]/gi, '').slice(0, 8); } catch { return ''; } })();
export const storeKey = k => (PLATZ ? `${k}@${PLATZ}` : k);
const KEY_SETTINGS = storeKey('kronental.settings');
const KEY_SAVE = storeKey('kronental.save');
const SAVE_VERSION = 2; // erhöhen, wenn sich der Aufbau des Spielstands ändert (alte Stände werden dann verworfen)

export const DEFAULT_NAMES = ['Spieler 1', 'Spieler 2'];
// art: gewählte Bildversion (1–3) je Karte, z. B. { saegewerk: 2 }; fehlt eine Karte, gilt der Standard (DEFAULT_ART in src/pixel/sprites.js)
// test: Testmodus, alle Landschaften beider Spieler sind immer voll (unendlich Rohstoffe)
// look: Grafik des ganzen Spiels (1 Sonnental, 2 Bilderbuch, 3 Abendgold = Standard, siehe src/pixel/look.js)
// lookV: welcher Standard für look schon übernommen ist (siehe LOOK_V)
// cmap: zuletzt gewählte Landschaft für ein neues klassisches Spiel (1–3, siehe src/render/classicmaps.js)
// cwall: Design der Wolkendecke beim Spielerwechsel (1–3, siehe src/pixel/clouds.js)
// rules: zuletzt gewählte Bausteine für „Experimentell“ (siehe normRules in src/logic/game.js)
// showBot: Züge des Computer-Gegners Schritt für Schritt zeigen
// classicOpp: Gegner im klassischen Spiel ('human', Computer 'easy' / 'medium' / 'hard' oder 'online' = zwei Geräte mit Raumcode)
// solo: Bausteine für „Allein im Tal“ (Jahreszeiten, Burgen, Drache)
// sound / music: Klänge und Hintergrundmusik (src/audio/sound.js)
// Seit Fassung 2 ist Abendgold der Standard. Geräte, auf denen noch der alte Standard (Sonnental) gespeichert ist,
// wechseln einmal. Wer danach selbst eine Grafik wählt, behält sie.
const LOOK_V = 2;
export const DEFAULTS = { names: DEFAULT_NAMES, winVp: 12, fast: false, hints: true, shake: true, test: false, sound: true, music: true, look: 3, lookV: LOOK_V, cmap: 1, cwall: 1, art: {}, rules: { seasons: true, castles: true }, showBot: true,
  classicOpp: 'human', solo: { seasons: true, castles: true, dragon: 'off' } };

export function loadSettings() {
  try {
    const old = JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}');
    if (old.lookV !== LOOK_V && old.look === 1) delete old.look;
    const s = { ...DEFAULTS, ...old, lookV: LOOK_V };
    s.names = [0, 1].map(i => (typeof s.names?.[i] === 'string' && s.names[i].trim()) || DEFAULT_NAMES[i]);
    if (![10, 12, 15].includes(s.winVp)) s.winVp = DEFAULTS.winVp;
    if (![1, 2, 3].includes(s.look)) s.look = DEFAULTS.look;
    if (![1, 2, 3].includes(s.cmap)) s.cmap = DEFAULTS.cmap;
    if (![1, 2, 3].includes(s.cwall)) s.cwall = DEFAULTS.cwall;
    if (!s.rules || typeof s.rules !== 'object') s.rules = { ...DEFAULTS.rules };
    if (!['human', 'easy', 'medium', 'hard', 'online'].includes(s.classicOpp)) s.classicOpp = 'human';
    if (!s.solo || typeof s.solo !== 'object') s.solo = { ...DEFAULTS.solo };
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

// Ein Spielstand je Platz: 'classic', 'exp', 'solo' (allein im Tal; Spielart „Experimentell“ ohne Gegner)
// und 'online' (Partie über einen Raumcode, g.online, siehe src/net/netplay.js).
// Früher gab es nur einen (freie Fläche = heute „Experimentell“).
// 'tut': die Lernpartie (Klassisch gegen Müllerin Grete, mit Erklärungen, g.tut)
export const SLOTS = ['classic', 'online', 'tut']; // alte Plätze 'exp' und 'solo' (Experimentell, Allein im Tal) gibt es nicht mehr
export const slotOf = g => (g.online ? 'online' : g.tut ? 'tut' : g.mode === 'exp' && g.opts?.opp === 'solo' ? 'solo' : g.mode || 'classic');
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
    if (mode === 'online') {
      if (!g.online || typeof g.online.code !== 'string' || !Array.isArray(g.online.ids)) return null;
      g.mode = g.mode === 'exp' ? 'exp' : 'classic';
    } else g.mode = mode === 'exp' || mode === 'solo' ? 'exp' : 'classic';
    // Ältere Spielstände: woran Verdoppler und Lager grenzen, hängt an der Spielart
    g.players.forEach(p => { if (p.classic === undefined) p.classic = g.mode === 'classic'; });
    return { g, t: d.t || 0 };
  } catch {
    return null;
  }
}

// Gespeichertes Spiel einer Spielart laden; ohne Angabe das zuletzt gespielte. null, wenn keins da ist.
export function loadGame(mode) {
  migrateOldSave();
  if (mode) return readSave(mode)?.g || null;
  const all = SLOTS.map(readSave).filter(Boolean).sort((a, b) => b.t - a.t);
  return all[0]?.g || null;
}

export function saveGame(g) {
  try {
    const k = saveKey(slotOf(g));
    if (g.winner !== null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify({ v: SAVE_VERSION, t: Date.now(), g }));
  } catch { /* Speicher voll oder gesperrt */ }
}

// Erfolge und Zahlen über alle Partien auf diesem Gerät (siehe src/data/medals.js)
const KEY_RECORDS = storeKey('kronental.records');
export function loadRecords() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY_RECORDS) || '{}');
    return { games: +r.games || 0, wins: r.wins && typeof r.wins === 'object' ? r.wins : {}, medals: r.medals && typeof r.medals === 'object' ? r.medals : {} };
  } catch {
    return { games: 0, wins: {}, medals: {} };
  }
}
export function saveRecords(r) {
  try { localStorage.setItem(KEY_RECORDS, JSON.stringify(r)); } catch { /* egal */ }
}

export function clearGame(mode) {
  try { localStorage.removeItem(saveKey(mode || 'classic')); } catch { /* egal */ }
}

// Der Fürstenhof (eigener Modus, src/logic/hof.js): eigener Spielstand, unabhängig von den Partien oben
const KEY_HOF = storeKey('kronental.hof');
export function loadHof(valid) {
  try {
    const h = JSON.parse(localStorage.getItem(KEY_HOF) || 'null');
    return valid(h) ? h : null;
  } catch {
    return null;
  }
}
// Zeitpunkt des letzten Speicherns (für den Online-Speicher: der neuere Stand gewinnt)
const KEY_HOF_T = storeKey('kronental.hofT');
export function saveHof(h, t = Date.now()) {
  try { localStorage.setItem(KEY_HOF, JSON.stringify(h)); localStorage.setItem(KEY_HOF_T, String(t)); } catch { /* Speicher voll oder gesperrt */ }
  return t;
}
export function hofTime() { return Number(localStorage.getItem(KEY_HOF_T) || 0); }
export function clearHof() {
  try { localStorage.removeItem(KEY_HOF); localStorage.setItem(KEY_HOF_T, String(Date.now())); } catch { /* egal */ }
}
