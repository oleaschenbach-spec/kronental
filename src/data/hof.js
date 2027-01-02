// Der Fürstenhof (eigener Modus, siehe INCREMENTAL.md): Tage, Laden, Preise und Ziele.
// Alle Zahlen sind erste Werte und werden mit tools/hofsim.mjs eingestellt.
import { CARDS } from './cards.js';

export const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
export const RES_NAME = { holz: 'Holz', lehm: 'Lehm', wolle: 'Wolle', getreide: 'Getreide', erz: 'Erz', gold: 'Gold' };
export const LAND_NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };

// So viele Taler bringt 1 Rohstoff auf dem Marktkarren (Gold wird später in der Münzgießerei geprägt)
export const PRICE = {
  holz: 1, lehm: 2, wolle: 2, getreide: 1, erz: 2, gold: 0, milch: 2, sand: 2, edel: 4,
  mehl: 1, brot: 2, bier: 3, tuch: 6, kleider: 20, geschirr: 4, bretter: 3, moebel: 14, ziegel: 5, baustoff: 12,
  kohle: 3, eisen: 7, holzw: 8, eisenw: 18, schmuck: 24,
  kaese: 7, kuchen: 9, fass: 11, fassbier: 10, teppich: 30, pracht: 52, fein: 11, truhe: 36, raedchen: 14, ruestung: 66, diadem: 54,
  glas: 9, fenster: 34, standuhr: 96,
  // Paket 3: drei neue Rohstoffe und was man daraus macht
  honig: 2, flachs: 2, fisch: 2, kerzen: 5, laterne: 42, lebkuchen: 9, met: 5, raeucher: 4, pastete: 15, leinen: 6, stiefel: 16, papier: 6, buecher: 42, laute: 36, brille: 26,
  // Mit Wasserkraft: Hammerwerk und Ölmühle
  feinstahl: 14, stahlw: 32, oel: 5, seife: 8,
  kutsche: 160, tafel: 115, ritter: 210, schatz: 175, bankett: 26, kronen: 185, turmuhr: 310, hofkutsche: 490, thron: 690,
};

// ---------- Zweite Ernte ----------
// Jede Landschaft kann statt ihres Rohstoffs auch etwas anderes liefern (am Feld umschalten).
// need: das geht, sobald das im Forschungsbaum freigeschaltet ist. part: so viel weniger ist im Korb.
// mult: eigene Jahreszeiten (sonst gilt dasselbe wie für die Landschaft, siehe SEASON_MULT)
export const LAND_ALT = {
  holz: { good: 'honig', need: 'kerzenzieherei', mult: [1, 2, 1, 0] },
  getreide: { good: 'flachs', need: 'leinen' },
  gold: { good: 'fisch', need: 'raeucherei', mult: [1, 1, 1, 1] },
  wolle: { good: 'milch', need: 'kaeserei' },
  lehm: { good: 'sand', need: 'glashuette' },
  erz: { good: 'edel', need: 'goldschmiede', part: 0.5 },
};
export const ALT = Object.values(LAND_ALT).map(a => a.good);
export const RAW = [...RES, ...ALT];

// ---------- Waren (entstehen in den Werkstätten) ----------
export const GOODS = ['mehl', 'brot', 'kaese', 'kuchen', 'lebkuchen', 'raeucher', 'pastete', 'bier', 'fassbier', 'met', 'tuch', 'kleider', 'stiefel', 'teppich', 'pracht', 'leinen', 'papier', 'buecher',
  'bretter', 'holzw', 'moebel', 'laute', 'fass', 'truhe', 'kohle', 'kerzen', 'laterne', 'oel', 'seife',
  'ziegel', 'baustoff', 'geschirr', 'fein', 'glas', 'brille', 'fenster', 'eisen', 'eisenw', 'feinstahl', 'stahlw', 'raedchen', 'ruestung', 'schmuck', 'diadem', 'standuhr',
  'kutsche', 'tafel', 'ritter', 'schatz', 'bankett', 'kronen', 'turmuhr', 'hofkutsche', 'thron'];
// Meisterwerke: Es gibt jedes nur einmal. Man verkauft sie nicht, sondern stellt sie im Tal auf (Laden, Reiter „Gebäude“).
export const MEISTER = ['turmuhr', 'hofkutsche', 'thron'];
export const ALL = [...RAW, ...GOODS];
Object.assign(RES_NAME, {
  mehl: 'Mehl', brot: 'Brot', bier: 'Bier', tuch: 'Tuch', kleider: 'Kleider', geschirr: 'Geschirr', bretter: 'Bretter', moebel: 'Möbel',
  ziegel: 'Ziegel', baustoff: 'Baustoffe', kohle: 'Holzkohle', eisen: 'Eisen', holzw: 'Holzwerkzeug', eisenw: 'Eisenwerkzeug', schmuck: 'Schmuck',
  milch: 'Milch', sand: 'Sand', edel: 'Edelsteine', kaese: 'Käse', kuchen: 'Kuchen', fass: 'Fässer', fassbier: 'Fassbier', teppich: 'Teppiche', pracht: 'Prachtkleider',
  fein: 'Feines Geschirr', truhe: 'Truhen', raedchen: 'Zahnräder', ruestung: 'Rüstungen', diadem: 'Diademe', glas: 'Glas', fenster: 'Fenster', standuhr: 'Standuhren',
  kutsche: 'Kutschen', tafel: 'Festtafeln', ritter: 'Ritterausrüstung', schatz: 'Schatztruhen', bankett: 'Festbankett', kronen: 'Kronen', turmuhr: 'Turmuhr', hofkutsche: 'Königskutsche', thron: 'Thronsaal',
  honig: 'Honig', flachs: 'Flachs', fisch: 'Fisch', kerzen: 'Kerzen', laterne: 'Laternen', lebkuchen: 'Lebkuchen', met: 'Met', raeucher: 'Räucherfisch', pastete: 'Pasteten',
  leinen: 'Leinen', stiefel: 'Filzstiefel', papier: 'Papier', buecher: 'Bücher', laute: 'Lauten', brille: 'Brillen',
  feinstahl: 'Stahl', stahlw: 'Stahlwerkzeug', oel: 'Leinöl', seife: 'Seife',
});
// „Alles aufladen“ am Marktkarren nimmt nur Rohstoffe und diese fertigen Waren (kein Essen, kein Werkzeug, nichts zum Weiterverarbeiten)
export const LUXURY = ['kuchen', 'fassbier', 'kleider', 'teppich', 'pracht', 'moebel', 'truhe', 'geschirr', 'fein', 'ruestung', 'schmuck', 'diadem', 'standuhr', 'kutsche', 'tafel', 'ritter', 'schatz', 'kronen', 'lebkuchen', 'pastete', 'laterne', 'buecher', 'laute', 'brille'];
// Braucht eine Werkstatt so eine fertige Ware als Zutat, bleiben beim Aufladen so viele davon liegen
export const KEEP_USED = 30;
// Das Warenbuch: alle Waren, geordnet nach Ketten
export const CHAINS = [
  ['essen', 'Essen und Trinken', ['getreide', 'mehl', 'brot', 'bier', 'fassbier', 'milch', 'kaese', 'kuchen', 'fisch', 'raeucher', 'pastete']],
  ['honig', 'Honig und Kerzen', ['honig', 'kerzen', 'laterne', 'lebkuchen', 'met']],
  ['stoff', 'Wolle und Stoff', ['wolle', 'tuch', 'kleider', 'stiefel', 'teppich', 'pracht']],
  ['papier', 'Flachs, Papier und Öl', ['flachs', 'leinen', 'papier', 'buecher', 'oel', 'seife']],
  ['holz', 'Holz', ['holz', 'bretter', 'holzw', 'moebel', 'fass', 'truhe', 'kohle', 'laute']],
  ['lehm', 'Lehm und Glas', ['lehm', 'ziegel', 'baustoff', 'geschirr', 'fein', 'sand', 'glas', 'fenster', 'brille']],
  ['metall', 'Metall', ['erz', 'eisen', 'eisenw', 'feinstahl', 'stahlw', 'raedchen', 'ruestung']],
  ['gold', 'Gold und Edles', ['gold', 'edel', 'schmuck', 'diadem', 'standuhr']],
  ['hof', 'Hofwaren', ['kutsche', 'tafel', 'ritter', 'schatz', 'bankett', 'kronen']],
  ['meister', 'Meisterwerke', MEISTER],
];
// Diese Waren stehen von selbst oben in der Leiste (Baustoffe und Essen). Im Warenbuch kann man das ändern.
export const PINS = ['brot', 'bier', 'tuch', 'bretter', 'ziegel', 'baustoff', 'eisen', 'eisenw'];
// Ab so vielen Einwohnern wird das Tal aufgeräumt gezeigt (weniger Figuren, Schilder und Zahlen)
export const QUIET_FROM = 21;
export const QUIET_WALK = 10;   // so viele Träger sind dann höchstens unterwegs zu sehen
export const PINS_QUIET = ['brot', 'bier'];

// Was eine Werkstatt auf Stufe 1 aus einem Korb macht. Jede Stufe verarbeitet noch einmal so viel je Korb.
// lvl: dieses Rezept gibt es erst ab dieser Ausbaustufe. max: Grenze am Anfang (so viel im Vorrat genügt, einstellbar).
// 'taler' geht direkt in die Kasse.
// Hofwaren und Meisterwerke: rank = erst ab diesem Rang. time = dauert so viel Mal so lange wie ein normaler Korb.
// tech = dieses Rezept muss erst im Forschungsbaum freigeschaltet werden (unter dem Namen der Ware).
// bin = so viele Körbe voll Zutaten liegen höchstens in der Werkstatt (sonst BIN). one = Meisterwerk: nur ein einziges Mal, egal wie groß die Werkstatt ist.
export const RECIPES = {
  muehle: [{ in: { getreide: 4 }, out: 'mehl', n: 4 }],
  baeckerei: [{ in: { mehl: 4 }, out: 'brot', n: 4 }, { in: { mehl: 2, milch: 2 }, out: 'kuchen', n: 2, lvl: 2 }, { in: { mehl: 2, honig: 2 }, out: 'lebkuchen', n: 2, lvl: 3, tech: true }],
  kaeserei: [{ in: { milch: 4 }, out: 'kaese', n: 2 }],
  brauhaus: [{ in: { getreide: 3 }, out: 'bier', n: 3 }, { in: { getreide: 3, fass: 1 }, out: 'fassbier', n: 3, lvl: 3 }, { in: { honig: 2, getreide: 2 }, out: 'met', n: 3, lvl: 2, tech: true }],
  raeucherei: [{ in: { fisch: 3, holz: 1 }, out: 'raeucher', n: 3 }, { in: { raeucher: 2, mehl: 2, kaese: 1 }, out: 'pastete', n: 2, lvl: 3, tech: true }],
  weberei: [{ in: { wolle: 4 }, out: 'tuch', n: 2 }, { in: { tuch: 2, wolle: 2 }, out: 'teppich', n: 1, lvl: 3 }, { in: { flachs: 4 }, out: 'leinen', n: 2, lvl: 2, tech: true }],
  schneiderei: [{ in: { tuch: 2 }, out: 'kleider', n: 1 }, { in: { tuch: 3, gold: 2 }, out: 'pracht', n: 1, lvl: 3 }, { in: { tuch: 1, wolle: 2 }, out: 'stiefel', n: 1, lvl: 2, tech: true, max: 25 }],
  papiermuehle: [{ in: { leinen: 2 }, out: 'papier', n: 3 }, { in: { papier: 3, kohle: 1, tuch: 1 }, out: 'buecher', n: 1, lvl: 3, tech: true }],
  toepferei: [{ in: { lehm: 3 }, out: 'geschirr', n: 3 }, { in: { geschirr: 2, kohle: 1 }, out: 'fein', n: 2, lvl: 2 }],
  saegewerk: [{ in: { holz: 4 }, out: 'bretter', n: 2 }],
  tischlerei: [{ in: { bretter: 2 }, out: 'holzw', n: 1, max: 10 }, { in: { bretter: 2 }, out: 'moebel', n: 1 },
    { in: { bretter: 2, eisen: 1 }, out: 'fass', n: 2, lvl: 2, max: 25 }, { in: { bretter: 3, eisen: 1 }, out: 'truhe', n: 1, lvl: 3 },
    { in: { bretter: 3, leinen: 1, eisen: 1 }, out: 'laute', n: 1, lvl: 4, tech: true }],
  ziegelei: [{ in: { lehm: 4 }, out: 'ziegel', n: 2 }],
  bauhof: [{ in: { bretter: 2, ziegel: 2 }, out: 'baustoff', n: 2 }],
  koehlerei: [{ in: { holz: 4 }, out: 'kohle', n: 2 }],
  kerzenzieherei: [{ in: { honig: 3 }, out: 'kerzen', n: 2 }, { in: { kerzen: 2, glas: 1, eisen: 1 }, out: 'laterne', n: 1, lvl: 3, tech: true }],
  giesserei: [{ in: { erz: 4 }, out: 'eisen', n: 2 }],
  schmiede: [{ in: { eisen: 1, kohle: 1 }, out: 'eisenw', n: 1 }, { in: { eisen: 2, kohle: 1 }, out: 'raedchen', n: 2, lvl: 2, max: 25 },
    { in: { eisen: 3, kohle: 2, tuch: 1 }, out: 'ruestung', n: 1, lvl: 3 }],
  muenze: [{ in: { gold: 3 }, out: 'taler', n: 15 }],
  goldschmiede: [{ in: { gold: 2, kohle: 1 }, out: 'schmuck', n: 1 }, { in: { gold: 2, edel: 2, kohle: 1 }, out: 'diadem', n: 1, lvl: 3 },
    { in: { truhe: 1, schmuck: 2 }, out: 'schatz', n: 1, lvl: 4, rank: 3, time: 2, bin: 3 }, { in: { diadem: 1, schmuck: 1, edel: 2 }, out: 'kronen', n: 1, lvl: 4, rank: 3, time: 2, bin: 3 }],
  glashuette: [{ in: { sand: 3, kohle: 1 }, out: 'glas', n: 2 }, { in: { glas: 2, bretter: 1 }, out: 'fenster', n: 1, lvl: 2 }, { in: { glas: 1, eisen: 1 }, out: 'brille', n: 1, lvl: 3, tech: true }],
  uhrmacher: [{ in: { raedchen: 2, glas: 1, gold: 1, bretter: 1 }, out: 'standuhr', n: 1 },
    { in: { standuhr: 1, raedchen: 2, baustoff: 2 }, out: 'turmuhr', n: 1, lvl: 3, rank: 5, time: 6, bin: 1, one: true }],
  wagnerei: [{ in: { moebel: 1, raedchen: 2, fenster: 1 }, out: 'kutsche', n: 1, time: 2, bin: 3 },
    { in: { kutsche: 1, pracht: 1, schmuck: 1 }, out: 'hofkutsche', n: 1, lvl: 3, rank: 5, time: 6, bin: 1, one: true }],
  ausstatter: [{ in: { moebel: 2, fein: 2, tuch: 1 }, out: 'tafel', n: 1, time: 2, bin: 3 },
    { in: { tafel: 1, teppich: 1, kronen: 1 }, out: 'thron', n: 1, lvl: 3, rank: 5, time: 6, bin: 1, one: true }],
  waffenkammer: [{ in: { ruestung: 1, eisenw: 1, kleider: 1 }, out: 'ritter', n: 1, time: 2, bin: 3 }],
  hofkueche: [{ in: { kuchen: 2, fassbier: 2, kaese: 2 }, out: 'bankett', n: 4, max: 100 }],
  // Laufen nur mit einem Wasserrad daneben (siehe DRIVEN)
  hammerwerk: [{ in: { eisen: 2, kohle: 1 }, out: 'feinstahl', n: 2 }, { in: { feinstahl: 1, bretter: 1 }, out: 'stahlw', n: 1, lvl: 2, max: 25 }],
  oelmuehle: [{ in: { flachs: 3 }, out: 'oel', n: 2 }, { in: { oel: 2, kohle: 1 }, out: 'seife', n: 3, lvl: 2, max: 50 }],
};
// Wo entsteht eine Ware? { Ware: [Werkstatt, Nummer des Rezepts] }
export const MADE_IN = Object.fromEntries(Object.entries(RECIPES).flatMap(([id, l]) => l.map((r, i) => [r.out, [id, i]])));
// Mögliche Grenzen in der Produktionsliste (0 = immer weiter)
export const LIMITS = [0, 1, 5, 10, 25, 50, 100, 200];

// ---------- Anbauten: ab Stufe 3 bekommt jede Werkstatt einen davon ----------
export const ADD_FROM = 3;
export const ADDONS = {
  rad: { name: 'Schwungrad', text: 'Jeder Korb ist ein Viertel schneller fertig.' },
  spar: { name: 'Sparkammer', text: 'Braucht ein Viertel weniger Zutaten.' },
  meister: { name: 'Meisterstube', text: 'Die Güte steigt um 25 Punkte.' },
};
export const ADD_COST = { taler: 400, raedchen: 5 };
export const ADD_TIME = 0.75, ADD_USE = 0.75, ADD_GUETE = 25;

// ---------- Güte: Wie gut ist eine Ware? 0 bis 100 Punkte ----------
// Das Können der Leute, gute Zutaten und die Meisterstube zählen zusammen.
export const GUETE_LEVEL = 6;     // je Stufe im Beruf (1 bis 10)
export const GUETE_IN = 0.4;      // so viel der Güte der Zutaten geht in die Ware über
export const GUETE_PRICE = 0.5;   // bei 100 Punkten zahlt der Markt so viel mehr
export const GUETE_DAYS = 3;      // Werkzeug mit 100 Punkten hält so viele Tage länger
export const GUETE_NAME = [[0, 'Einfach'], [25, 'Gut'], [50, 'Fein'], [80, 'Meisterhaft']];
// ---------- Wofür Hofwaren und Meisterwerke gut sind ----------
export const WAGEN = 2;           // Träger mit Kutsche: so viel Mal so viele Körbe (hält für immer)
export const SCHATZ_CAP = 20;     // jede aufgestellte Schatztruhe: so viel mehr Platz für jede Ware
export const SCHATZ_MAX = 10;     // so viele kann man aufstellen
export const BAND_POP = 12;       // Räuberbande: einer je so viele Einwohner (mindestens 2)
export const LOOT = 40;           // Beute je Räuber, wenn genug Ritter da sind
export const CLOCK_MIN = 60;      // Turmuhr: so viele Minuten früher beginnt die Arbeit
// ---------- Wofür die neuen Waren gut sind ----------
export const EVENING = 14 * 60;   // 20 Uhr: So lange arbeitet, wer abends eine Kerze (Werkstatt) oder eine Laterne (Träger) hat
export const BOOT_WALK = 20;      // Filzstiefel: so viel Prozent schneller zu Fuß (und nie krank) ...
export const BOOT_DAYS = 14;      // ... und so viele Tage halten sie
export const MET_BEER = 2;        // ein Met zählt im Wirtshaus wie so viele Bier
export const BOOK_WISSEN = 10;    // ein Buch lesen (die Gelehrten schaffen eins je Nacht)
export const PAPER_WISSEN = 2;    // Schreibstube mit Papier (1 je Stufe und Nacht): so viel Wissen mehr je Stufe
export const GLASSES_WISSEN = 1;  // Schreibstube mit Brillen (1 je Stufe, halten für immer): so viel Wissen mehr je Stufe
export const LAUTEN = 3;          // so viele Lauten braucht die Musik auf einem Fest ...
export const LAUTEN_DAYS = 2;     // ... dann hält die gute Laune so viele Tage länger
// Wasserrad: steht am großen Fluss und treibt alle passenden Werkstätten an, die direkt daneben stehen (auch schräg).
export const WHEEL = 25;          // so viel Prozent schneller arbeiten diese Werkstätten damit (außer im Winter, da ist der Fluss zugefroren)
export const MILLS = new Set(['muehle', 'saegewerk', 'papiermuehle', 'giesserei', 'schmiede', 'weberei']);
export const DRIVEN = new Set(['hammerwerk', 'oelmuehle']);   // diese hier laufen ohne Wasserrad gar nicht ...
export const BY_HAND = 0.5;       // ... und im Winter wird von Hand gedreht, dann sind sie nur halb so schnell
export const WHEEL_COST = { taler: 300, bretter: 20, eisen: 5 };
// Seife: Das Badhaus braucht jede Nacht ein Stück für so viele Einwohner. Dann bringt jede Stufe am nächsten Tag so viel Prozent Tempo mehr.
export const SEIFE_FOR = 5, SEIFE_TEMPO = 2;

// Zuzug: Mehr als so viele ziehen in einer Nacht nicht von selbst zu (je Rang). 0.5 heißt: nur jede zweite Nacht.
// Königsstatue, Rathaus, Wirtshaus und so weiter kommen noch dazu.
export const MOVE_MAX = [0.5, 0.75, 1, 2, 2, 3, 3, 4];
export const WISH_PAY_KUTSCHE = 3; // Königskutsche: so viel Mal den normalen Preis zahlt der König (sonst WISH_PAY)
export const KING_TEMPO = 10;     // Rang König: Tempo für alle
// Wirtshaus: trinkt jeden Abend so viel Bier je Stufe. Dafür zieht je Stufe 1 Einwohner mehr zu (auch im Winter).
export const PUB_BEER = 3;
export const PUB_BEDS = 2;      // Gästezimmer: Wohnplätze je Stufe

// ---------- Tragen ----------
export const WALK = 17;         // Minuten für ein Feld Weg (bei 100 % Tempo). Straßen und Orte zählen halb.
export const CARRY = 4;         // „Nur Tragen“: so viele Körbe auf einmal
export const STACK = 6;         // so viele Körbe passen vor ein Feld oder eine Werkstatt
export const BIN = 8;           // Zutaten für so viele Körbe passen in eine Werkstatt

// ---------- Flussbau und Flöße (Regeln in src/logic/hoffluss.js) ----------
// Der Bach fließt in den Lücken zwischen den Feldern und nimmt keinen Platz weg. Dafür passt auf einen Kahn nur wenig.
export const BACH = 5;                       // Taler für das erste Stück Bach
export const BACH_MORE = 0.5;                // jedes weitere Stück kostet so viel mehr (abgerundet)
export const BACH_RAFT = 2;                  // so viele Körbe passen auf einen Kahn
export const BACH_GAP = 40;                  // so viele Minuten nach einem Kahn legt am selben Steg frühestens der nächste ab
// Der große Fluss braucht ganze Felder, trägt aber richtige Flöße
export const DIG = 10;                       // Taler für das erste Feld Fluss
export const DIG_MORE = 1;                   // jedes weitere Feld kostet so viel mehr
export const BRIDGE = { taler: 15, holz: 5 }; // eine Brücke über den Fluss
export const WADE = 4;          // durch den Fluss waten (ohne Brücke) dauert so lange wie so viele Felder
export const RAFT = 8;          // so viele Körbe passen auf ein Floß (nur auf dem großen Fluss)
export const RAFT_LOAD = 15;    // so viele Minuten braucht ein Arbeiter am Steg, um einen Korb zu verladen
export const RAFT_MIN = 9;      // so viele Minuten treibt es für ein Feld
export const RAFT_KEEP = 0.25;  // liegt weniger als dieser Teil im Vorrat, fährt jedes zweite Floß dorthin statt in eine Werkstatt
export const RAFT_REST = 0.2;    // dieser Teil bleibt im Vorrat liegen, wenn Flöße Zutaten zu den Werkstätten bringen
export const RAFT_GAP = 28;     // so viele Minuten nach einem Floß legt am selben Steg frühestens das nächste ab

// ---------- Tempo: Essen und Werkzeug (in Prozent, werden zusammengezählt) ----------
export const FOODS = ['bankett', 'mahl', 'fest', 'brot', 'raeucher', 'getreide'];
// Was ein Einwohner dafür isst (bei Getreide kommt es auf die Jahreszeit an, siehe SEASON_EAT)
export const FOOD_NEED = { bankett: { bankett: 1 }, mahl: { brot: 1, kaese: 1, bier: 1 }, fest: { brot: 1, bier: 1 }, brot: { brot: 1 }, raeucher: { raeucher: 1 } };
export const FOOD_NAME = { bankett: 'Festbankett', mahl: 'Königsmahl', fest: 'Festessen', brot: 'Brot', raeucher: 'Räucherfisch', getreide: 'Getreide', hunger: 'Hunger' };
export const FOOD_TEMPO = { bankett: 140, mahl: 125, fest: 110, brot: 100, raeucher: 90, getreide: 70, hunger: 50 };
export const TOOLS = ['stahlw', 'eisenw', 'holzw'];
export const TOOL_TEMPO = { stahlw: 40, eisenw: 25, holzw: 10 };
export const TOOL_DAYS = 7;     // so viele Tage hält ein Werkzeug
export const STATUE_TEMPO = 5;  // Königsstatue: alle sind stolz

// Wer bekommt zuerst gutes Essen und Werkzeug? (Reihenfolge im Fenster „Leute“ einstellbar)
export const GROUPS = ['carry', 'craft', 'field'];
export const GROUP_NAME = { carry: 'Träger', craft: 'Handwerker', field: 'Feldarbeiter' };
export const JOB_NAME = { both: 'Arbeiten und Tragen', work: 'Nur Arbeiten', carry: 'Nur Tragen' };

// Vornamen der Einwohner, abwechselnd Frauen und Männer (danach geht es mit „Anna II“ weiter)
export const NAMES = ['Anna', 'Karl', 'Grete', 'Jakob', 'Lene', 'Hannes', 'Marie', 'Veit', 'Ida', 'Konrad', 'Frieda', 'Lorenz', 'Klara', 'Anton', 'Rosa', 'Michel',
  'Elsa', 'Georg', 'Berta', 'Kaspar', 'Hedwig', 'Simon', 'Agnes', 'Wendel', 'Johanna', 'Paul', 'Martha', 'Emil', 'Luise', 'Gustav', 'Käthe', 'Oskar',
  'Barbara', 'Ludwig', 'Trude', 'Albert', 'Helene', 'Fritz', 'Magda', 'Bruno', 'Sophie', 'Ulrich', 'Dora', 'Franz', 'Elise', 'Valentin', 'Gerda', 'Otto'];

// ---------- Der Tag ----------
// Die Uhr zählt Minuten im Spiel ab 6 Uhr morgens. Ein Tag geht bis 2 Uhr nachts (20 Stunden).
export const DAY_START = 6;           // Uhr
export const DAY_MIN = 20 * 60;       // Minuten von 6 bis 2 Uhr
export const WORK_FROM = 2 * 60;      // 8 Uhr: Arbeitsbeginn
export const WORK_TO = 12 * 60;       // 18 Uhr: Feierabend (ab jetzt „Schlafen gehen“)
export const FIRST_CLOCK = 90;        // ein neues Spiel beginnt um 7:30
// Echte Sekunden für einen ganzen Tag (Einstellung im Menü des Fürstenhofs)
export const PACES = [['gemuetlich', 'Gemütlich', 480], ['normal', 'Normal', 300], ['flott', 'Flott', 180]];
export const paceSec = id => (PACES.find(p => p[0] === id) || PACES[1])[2];

export const BASKET_MIN = 50;   // so viele Minuten braucht ein Korb bei 100 % Tempo. Mit Getreide (70 %) und kurzem Heimweg sind es 2 Stunden je Korb.
export const BASKET = 1;        // so viel ist in einem Korb (ein Gebäude daneben legt etwas dazu)
export const MAX_WORKERS = 3;   // so viele Arbeiter passen auf eine Landschaft oder in eine Werkstatt
export const DEEDS = 3;         // so oft kann der Fürst pro Tag mithelfen
// Mithelfen ist ein kleines Minispiel (src/ui/minigame.js). So viele Körbe gibt es für 0, 1, 2 oder 3 Sterne:
export const HELP_BASKETS = [1, 1, 2, 3];
export const BASE_CAP = 50;     // so viel passte früher ohne Lager in den Vorrat (nur noch für alte Spielstände)
export const STORE = 50;        // jede Stufe eines Lagers fasst so viel mehr
export const HOMES = { settlement: 5, city: 10 };  // Wohnplätze
export const LEVEL_MAX = 5;     // höchste Ausbaustufe eines Gebäudes

// ---------- Jahreszeiten ----------
export const SEASON_DAYS = 7;
export const SEASON_NAME = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
// Korb-Faktor je Jahreszeit (0 = die Landschaft ruht)
export const SEASON_MULT = [{ wolle: 2 }, { gold: 2 }, { getreide: 2 }, { holz: 2, getreide: 0, wolle: 0 }];
export const SEASON_EAT = [1, 1, 1, 2];  // so viel Getreide isst jeder Einwohner pro Tag (von Brot reicht immer 1)
export const SEASON_TEXT = [
  'Die Weiden geben doppelt so viel Wolle (Lämmer), und neue Einwohner ziehen leichter zu.',
  'Lange helle Abende. Goldflüsse geben doppelt so viel.',
  'Die Äcker geben doppelt so viel Getreide. Lege Vorräte für den Winter an!',
  'Die Wälder geben doppelt so viel Holz. Äcker und Weiden ruhen, jeder Einwohner isst 2 Getreide am Tag (von Brot reicht 1), und niemand zieht zu.',
];

// ---------- Laden ----------
// tab: Reiter. kind: was gestellt wird. cost: Startpreis, add: jedes weitere Stück kostet so viel (Anteil) mehr.
// need: freigeschaltet ab so vielen insgesamt verdienten Talern.
const land = (res, taler, need = 0) => ({
  id: `land_${res}`, tab: 'land', kind: 'land', res, name: LAND_NAME[res], cost: { taler }, add: 0.5, need,
  text: `Bringt ${RES_NAME[res]}. Muss neben einer Siedlung liegen, am besten nah an einem Lager.`,
});
// Werkstatt: { Zutaten } werden zu einer Ware
// Name passend zur Menge: „1 Brett“, aber „2 Bretter“
const ONE = { kleider: 'Kleid', bretter: 'Brett', moebel: 'Möbelstück', baustoff: 'Baustoff', teppich: 'Teppich', pracht: 'Prachtkleid', truhe: 'Truhe', fass: 'Fass',
  raedchen: 'Zahnrad', ruestung: 'Rüstung', diadem: 'Diadem', edel: 'Edelstein', standuhr: 'Standuhr', kutsche: 'Kutsche', tafel: 'Festtafel', schatz: 'Schatztruhe', kronen: 'Krone',
  kerzen: 'Kerze', laterne: 'Laterne', pastete: 'Pastete', stiefel: 'Paar Filzstiefel', buecher: 'Buch', laute: 'Laute', brille: 'Brille' };
export const nameFor = (n, g) => (g === 'taler' ? 'Taler' : (n === 1 && ONE[g]) || RES_NAME[g]);
const listed = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}` : l[0]);
const menge = r => `${listed(Object.entries(r.in).map(([k, v]) => `${v} ${nameFor(v, k)}`))} ergeben ${r.n} ${nameFor(r.n, r.out)}`;
const werk = (card, name, taler, extra, need, text, rank) => ({
  id: card, tab: 'werk', kind: 'building', card, name, cost: { taler, ...extra }, add: 0.5, need, ...(rank ? { rank } : {}),
  text: `${text} ${menge(RECIPES[card][0])}.${RECIPES[card].slice(1).filter(r => !r.lvl).map(r => ` Oder ${menge(r)}.`).join('')}${RECIPES[card].filter(r => r.lvl).map(r => ` Ab Stufe ${r.lvl}: ${RES_NAME[r.out]}.`).join('')}`,
});
const boost = (card, res, taler, extra, need) => ({
  id: card, tab: 'bau', kind: 'building', card, name: CARDS[card].name, cost: { taler, ...extra }, add: 0.5, need, boost: res,
  text: `Jede Landschaft mit ${RES_NAME[res]} direkt daneben (auch schräg) bekommt +1 in jeden Korb, je Stufe +1 mehr. Mit Arbeitern ist es auch eine Werkstatt: ${menge(RECIPES[card][0])}.${RECIPES[card].filter(r => r.lvl).map(r => ` Ab Stufe ${r.lvl}: ${RES_NAME[r.out]}.`).join('')}`,
});

// Festschmuck: gibt es nur auf den Festen (3 Sterne), aufstellen kostet nichts
export const DEKO_TEMPO = 5;     // wer direkt daneben arbeitet, ist so viel schneller (mehrere Stücke zählen nicht doppelt)
export const DEKO = {
  maibaum: { name: 'Maibaum', text: 'Mit bunten Bändern, mitten im Dorf.', fest: 0 },
  fahnen: { name: 'Fahnenmast', text: 'Die Fahnen vom Turnier wehen das ganze Jahr.', fest: 1 },
  brunnen: { name: 'Dorfbrunnen', text: 'Hier trifft sich das ganze Dorf.', fest: 2 },
  laternen: { name: 'Laternenbaum', text: 'Abends leuchtet er über den ganzen Platz.', fest: 3 },
};
export const SHOP = [
  land('holz', 15),
  land('getreide', 15),
  land('lehm', 25, 30),
  land('wolle', 30, 80),
  land('erz', 60, 300),
  land('gold', 120, 700),
  { id: 'road', tab: 'orte', kind: 'road', name: 'Straße', cost: { taler: 15, holz: 5, lehm: 5 }, add: 0.25, need: 100,
    text: 'Verbindet dein Fürstentum. Neue Siedlungen brauchen eine Straße.' },
  { id: 'bach', tab: 'orte', kind: 'bach', name: 'Bach graben', cost: { taler: BACH }, add: 0, need: 100,
    text: `Läuft zwischen den Häusern hindurch und braucht kein eigenes Feld. Kähne bringen die Waren von selbst weiter, höchstens ${BACH_RAFT} Körbe auf einmal.` },
  { id: 'settlement', tab: 'orte', kind: 'settlement', name: 'Siedlung', cost: { taler: 60, holz: 15, lehm: 15, wolle: 5, getreide: 10 }, add: 1, need: 100,
    text: 'Hier wohnen und schlafen 5 Leute. Bringt auch Platz für Landschaften und Gebäude. Muss an einer Straße liegen. Wie viele Leute zuziehen, hängt von deinem Rang ab.' },
  { id: 'fluss', tab: 'orte', kind: 'fluss', name: 'Großer Fluss', cost: { taler: DIG }, add: 0, need: 0,
    text: `Braucht ganze Felder, trägt aber richtige Flöße mit ${RAFT} Körben. An seinem Ufer darfst du auch ohne Siedlung bauen, und hier passt ein Wasserrad hin.` },
  { id: 'wasserrad', tab: 'orte', kind: 'rad', name: 'Wasserrad', cost: { ...WHEEL_COST }, add: 0, need: 0,
    text: `Kommt an den großen Fluss. Mühle, Sägewerk, Weberei, Eisengießerei, Schmiede und Papiermühle direkt daneben arbeiten ${WHEEL} % schneller. Hammerwerk und Ölmühle laufen nur damit.` },
  { id: 'roden', tab: 'orte', kind: 'roden', name: 'Wald roden', cost: {}, rank: 2,
    text: 'Rund um dein Tal liegen fünf Waldstücke. Jedes bringt viele neue Felder, und irgendwo darin gibt es etwas zu entdecken.' },
  ...Object.entries(DEKO).map(([id, d]) => ({ id, tab: 'orte', kind: 'deko', name: d.name, cost: {}, text: `${d.text} Wer direkt daneben arbeitet, ist ${DEKO_TEMPO} % schneller.`, fest: d.fest })),
  boost('saegewerk', 'holz', 30, { holz: 10 }, 30),
  boost('muehle', 'getreide', 30, { holz: 10, getreide: 10 }, 30),
  boost('ziegelei', 'lehm', 50, { holz: 10, lehm: 10 }, 100),
  boost('weberei', 'wolle', 70, { holz: 10, wolle: 10 }, 150),
  boost('giesserei', 'erz', 100, { holz: 15, lehm: 10, erz: 10 }, 300),
  { id: 'lager', tab: 'bau', kind: 'building', card: 'scheune', name: 'Lager', cost: { taler: 40, holz: 10, lehm: 5 }, add: 0.5, need: 60, store: STORE,
    text: `Hier geben alle ihre Körbe ab. Ein zweites nah an deinen Feldern spart viel Weg, es darf auch einfach an einer Straße stehen. Jedes Lager und jede Ausbaustufe fasst ${STORE} mehr von allem.` },
  { id: 'denkmal', tab: 'bau', kind: 'building', card: 'denkmal', name: CARDS.denkmal.name, cost: { taler: 400, gold: 25, ziegel: 20 }, add: 1, need: 1200, max: 1,
    text: `Alle sind stolz: ${STATUE_TEMPO} % mehr Tempo für jeden, und jede Nacht zieht 1 Einwohner mehr zu. Nur einmal.` },
  { id: 'markt', tab: 'bau', kind: 'building', card: 'markt', name: 'Marktplatz', cost: { taler: 500, bretter: 15, ziegel: 10 }, add: 1, need: 0, rank: 1, max: 1, grow: true,
    text: 'Je Stufe 5 % bessere Preise, und die Preise fallen langsamer, wenn du viel verkaufst. Nur einmal, bis Stufe 5.' },
  { id: 'badhaus', tab: 'bau', kind: 'building', card: 'badhaus', name: 'Badhaus', cost: { taler: 400, holz: 20, ziegel: 15 }, add: 1, need: 0, rank: 1, max: 1, grow: true,
    text: 'Niemand wird mehr krank, und alle arbeiten je Stufe 3 % schneller. Nur einmal, bis Stufe 5.' },
  { id: 'rathaus', tab: 'bau', kind: 'building', card: 'rathaus', name: 'Rathaus', cost: { taler: 1200, baustoff: 12, bretter: 15 }, add: 1, need: 0, rank: 2, max: 1, grow: true,
    text: 'Je Stufe zieht jede Nacht 1 Einwohner mehr zu, und der König zahlt 20 % mehr für seine Wünsche. Nur einmal, bis Stufe 5.' },
  { id: 'kathedrale', tab: 'bau', kind: 'building', card: 'kathedrale', name: 'Kathedrale', cost: { taler: 0 }, add: 0, need: 0, rank: 5, max: 1,
    text: 'Dein großes Werk! Alle arbeiten 10 % schneller, und jede Nacht ziehen 2 Einwohner mehr zu. Du hast sie schon bezahlt, such nur noch einen Platz aus.' },
  // Meisterwerke: bezahlt wird mit dem fertigen Stück aus der Werkstatt
  { id: 'turmuhr', tab: 'bau', kind: 'building', card: 'turmuhr', name: 'Turmuhr', cost: { turmuhr: 1 }, add: 0, need: 0, rank: 5, max: 1, work: true,
    text: 'Meisterwerk vom Uhrmacher. Ihr Läuten weckt das ganze Tal: Alle fangen schon um 7 Uhr an zu arbeiten, eine Stunde früher.' },
  { id: 'hofkutsche', tab: 'bau', kind: 'building', card: 'hofkutsche', name: 'Königskutsche', cost: { hofkutsche: 1 }, add: 0, need: 0, rank: 5, max: 1, work: true,
    text: `Meisterwerk aus der Wagnerei. Du fährst selbst beim König vor: Er zahlt für seine Wünsche das Dreifache statt das Doppelte.` },
  { id: 'thron', tab: 'bau', kind: 'building', card: 'thron', name: 'Thronsaal', cost: { thron: 1 }, add: 0, need: 0, rank: 5, max: 1, work: true,
    text: 'Meisterwerk vom Hofausstatter. Ohne Thronsaal kann niemand König werden. Jede Nacht zieht 1 Einwohner mehr zu.' },
  { id: 'schreibstube', tab: 'bau', kind: 'building', card: 'bibliothek', name: 'Schreibstube', cost: { taler: 150, holz: 15, bretter: 10 }, add: 1, need: 350, max: 1, grow: true,
    text: 'Gelehrte schreiben auf, was dein Tal lernt: Jede Nacht gibt es Wissen (je Stufe 2, mit Papier 4). Damit erforschst du neue Waren und triffst große Entscheidungen. Nur einmal, bis Stufe 5.' },
  werk('baeckerei', 'Bäckerei', 60, { holz: 15, lehm: 10 }, 120, `Brot macht satt: ${FOOD_TEMPO.brot} % Tempo statt ${FOOD_TEMPO.getreide} %.`),
  werk('toepferei', 'Töpferei', 50, { holz: 10, lehm: 15 }, 120, 'Geschirr verkauft sich gut.'),
  werk('tischlerei', 'Tischlerei', 80, { holz: 20, bretter: 5 }, 200, 'Holzwerkzeug macht schneller, Möbel bringen Taler.'),
  werk('kaeserei', 'Käserei', 90, { holz: 15, bretter: 5 }, 250, 'Käse für das Königsmahl. Mit ihr kannst du deine Weiden auf Milch umstellen.'),
  werk('brauhaus', 'Brauhaus', 80, { holz: 15, lehm: 10, getreide: 15 }, 300, 'Bier für das Wirtshaus und das Festessen.'),
  werk('schneiderei', 'Schneiderei', 100, { holz: 15, tuch: 5 }, 350, 'Kleider sind teuer.'),
  { id: 'wirtshaus', tab: 'werk', kind: 'building', card: 'wirtshaus', name: 'Wirtshaus', cost: { taler: 120, bretter: 10, ziegel: 5 }, add: 0.5, need: 400,
    text: `${PUB_BEDS} Wohnplätze. Stehen abends ${PUB_BEER} Bier bereit, zieht 1 Einwohner mehr zu, auch im Winter. Braucht keinen Arbeiter, nur jemanden, der Bier bringt.` },
  werk('koehlerei', 'Köhlerei', 70, { holz: 20, lehm: 10 }, 400, 'Holzkohle für Schmiede und Goldschmiede.'),
  werk('schmiede', CARDS.schmiede.name, 140, { ziegel: 10, eisen: 5 }, 500, `Eisenwerkzeug: ${TOOL_TEMPO.eisenw} % mehr Tempo.`),
  werk('bauhof', 'Bauhof', 150, { bretter: 10, ziegel: 10 }, 500, 'Baustoffe für Städte und die Ausbaustufen 4 und 5.'),
  werk('muenze', CARDS.muenze.name, 180, { bretter: 10, ziegel: 10 }, 700, 'Prägt Gold sofort zu Geld, ganz ohne Marktkarren.'),
  werk('goldschmiede', 'Goldschmiede', 220, { ziegel: 10, eisen: 5 }, 900, 'Schmuck ist klein und teuer. Mit ihr kannst du im Gebirge Edelsteine suchen.'),
  werk('glashuette', 'Glashütte', 260, { ziegel: 15, eisen: 5 }, 1100, 'Mit ihr kannst du dein Hügelland auf Sand umstellen.'),
  werk('uhrmacher', 'Uhrmacher', 500, { bretter: 20, ziegel: 15, raedchen: 5 }, 2500, 'Standuhren sind ein echtes Meisterstück.'),
  werk('kerzenzieherei', 'Kerzenzieherei', 120, { holz: 15, lehm: 5 }, 0, 'Mit Kerzen arbeiten deine Werkstätten abends bis 20 Uhr. Honig kommt aus dem Wald (am Feld umstellen).'),
  werk('raeucherei', 'Räucherei', 140, { bretter: 10, ziegel: 10 }, 0, `Räucherfisch ist gutes Essen für den Winter: ${FOOD_TEMPO.raeucher} % Tempo, und einer je Einwohner reicht. Fisch kommt aus dem Goldfluss (am Feld umstellen).`),
  werk('papiermuehle', 'Papiermühle', 250, { bretter: 15, ziegel: 10 }, 0, 'Mit Papier schreibt deine Schreibstube doppelt so viel Wissen auf.'),
  // Mit Wasserkraft: Der Platz muss direkt neben einem Wasserrad liegen
  { ...werk('hammerwerk', 'Hammerwerk', 900, { ziegel: 20, eisen: 10, baustoff: 5 }, 0, `Braucht ein Wasserrad direkt daneben. Stahlwerkzeug ist das beste Werkzeug: ${TOOL_TEMPO.stahlw} % mehr Tempo.`), wheel: true },
  { ...werk('oelmuehle', 'Ölmühle', 700, { bretter: 20, ziegel: 15, baustoff: 5 }, 0, 'Braucht ein Wasserrad direkt daneben. Aus dem Öl wird Seife, damit bringt dein Badhaus viel mehr Tempo.'), wheel: true },
  // Hofwerkstätten: ab dem Rang Herzog
  werk('wagnerei', 'Wagnerei', 1500, { baustoff: 10, eisen: 10 }, 0, 'Mit einer Kutsche nimmt ein Träger doppelt so viel mit.', 3),
  werk('hofkueche', 'Hofküche', 1500, { baustoff: 8, ziegel: 15, geschirr: 20 }, 0, `Festbankett ist das beste Essen: ${FOOD_TEMPO.bankett} % Tempo.`, 3),
  werk('ausstatter', 'Hofausstatter', 1800, { baustoff: 10, teppich: 3 }, 0, 'Festtafeln für die feinsten Häuser im Land.', 3),
  werk('waffenkammer', 'Waffenkammer', 2000, { baustoff: 10, eisen: 15 }, 0, 'Mit der Ausrüstung schlägst du deine Leute zu Rittern. Sie vertreiben Räuber.', 3),
];
export const shopItem = id => SHOP.find(s => s.id === id);

// ---------- Forschungsbaum ----------
// Sechs Äste, fünf Reihen (Regeln in src/logic/hofbaum.js). Die Reihen gehen mit dem Rang auf.
//   Ein Eintrag aus dem Laden kostet Taler, alles Neue (Waren, neue Werkstätten, Weggabelungen) kostet Wissen.
//   pre = das muss vorher freigeschaltet sein   plus = das auch   x = Spalte im Ast   wissen = Preis (sonst Taler, siehe techCost)
export const ROWS = [['Anfang', 0], ['Freiherr', 0], ['Graf', 1], ['Markgraf', 2], ['Herzog', 3]];
export const BRANCHES = [['kueche', 'Feld und Küche', 'mehl', 3], ['holz', 'Wald und Holz', 'bretter', 2], ['wolle', 'Wolle und Papier', 'tuch', 2], ['lehm', 'Lehm und Glas', 'ziegel', 2], ['berg', 'Berg und Gold', 'eisen', 3], ['dorf', 'Dorf und Hof', 'krone', 3]];
const nd = (id, ast, row, x, pre, wissen = 0, plus = []) => ({ id, ast, row, x, pre, wissen, plus, rank: ROWS[row][1] });
export const NODES = [
  nd('muehle', 'kueche', 0, 1, null), nd('baeckerei', 'kueche', 1, 0, 'muehle'), nd('brauhaus', 'kueche', 1, 2, 'muehle'),
  nd('kaeserei', 'kueche', 2, 0, 'baeckerei', 0, ['land_wolle']), nd('feld', 'kueche', 2, 1, 'muehle', 25), nd('wirtshaus', 'kueche', 2, 2, 'brauhaus'),
  nd('raeucherei', 'kueche', 3, 0, 'kaeserei', 25, ['land_gold']), nd('lebkuchen', 'kueche', 3, 1, 'feld', 30, ['baeckerei', 'kerzenzieherei']), nd('met', 'kueche', 3, 2, 'wirtshaus', 25, ['kerzenzieherei']),
  nd('pastete', 'kueche', 4, 0, 'raeucherei', 45), nd('back', 'kueche', 4, 1, 'lebkuchen', 55), nd('oelmuehle', 'kueche', 4, 2, 'met', 45, ['leinen', 'wasserrad']),
  nd('saegewerk', 'holz', 0, 0, null), nd('tischlerei', 'holz', 1, 0, 'saegewerk'), nd('koehlerei', 'holz', 1, 1, 'saegewerk'),
  nd('forst', 'holz', 2, 0, 'tischlerei', 35), nd('kerzenzieherei', 'holz', 2, 1, 'koehlerei', 20),
  nd('laterne', 'holz', 3, 1, 'kerzenzieherei', 40, ['glashuette', 'giesserei']), nd('laute', 'holz', 4, 0, 'forst', 45, ['leinen', 'giesserei']),
  nd('land_wolle', 'wolle', 0, 0, null), nd('weberei', 'wolle', 1, 0, 'land_wolle'), nd('schneiderei', 'wolle', 2, 0, 'weberei'), nd('leinen', 'wolle', 2, 1, 'weberei', 15),
  nd('stiefel', 'wolle', 3, 0, 'schneiderei', 25), nd('papiermuehle', 'wolle', 3, 1, 'leinen', 25), nd('stoff', 'wolle', 4, 0, 'stiefel', 50), nd('buecher', 'wolle', 4, 1, 'papiermuehle', 45, ['koehlerei']),
  nd('land_lehm', 'lehm', 0, 0, null), nd('ziegelei', 'lehm', 1, 0, 'land_lehm'), nd('toepferei', 'lehm', 1, 1, 'land_lehm'),
  nd('bauhof', 'lehm', 2, 0, 'ziegelei', 0, ['saegewerk']), nd('glashuette', 'lehm', 2, 1, 'toepferei', 0, ['koehlerei']),
  nd('ofen', 'lehm', 3, 0, 'bauhof', 45), nd('brille', 'lehm', 3, 1, 'glashuette', 35, ['giesserei']),
  nd('land_erz', 'berg', 1, 0, null), nd('giesserei', 'berg', 2, 0, 'land_erz'), nd('land_gold', 'berg', 2, 1, 'land_erz'),
  nd('schmiede', 'berg', 3, 0, 'giesserei', 0, ['koehlerei']), nd('goldschmiede', 'berg', 3, 1, 'land_gold', 0, ['koehlerei']), nd('muenze', 'berg', 3, 2, 'land_gold'),
  nd('uhrmacher', 'berg', 4, 0, 'schmiede', 0, ['glashuette']), nd('stahl', 'berg', 4, 1, 'schmiede', 55), nd('hammerwerk', 'berg', 4, 2, 'schmiede', 50, ['wasserrad']),
  nd('lager', 'dorf', 0, 0, null), nd('weg', 'dorf', 1, 0, 'lager', 20), nd('schreibstube', 'dorf', 1, 1, 'lager'),
  nd('handel', 'dorf', 2, 0, 'weg', 30), nd('zuzug', 'dorf', 2, 1, 'schreibstube', 35), nd('denkmal', 'dorf', 3, 0, 'handel'), nd('winter', 'dorf', 3, 1, 'zuzug', 35),
  nd('chronik', 'dorf', 4, 1, 'winter', 100),
  nd('fluss', 'dorf', 2, 2, 'lager', 20), nd('wasserrad', 'dorf', 3, 2, 'fluss', 30, ['saegewerk', 'giesserei']),
];
export const nodeOf = id => NODES.find(n => n.id === id) || null;
// Die zehn Weggabelungen: Man bekommt nur eins von beiden. Später umentscheiden kostet noch einmal so viel Wissen.
const fo = (name, icon, text) => ({ name, icon, text });
export const FORKS = {
  weg: [fo('Pflasterwege', 'pflaster', 'Auf Straßen und durch Orte braucht man nur noch ein Drittel der Zeit statt der Hälfte.'), fo('Große Flöße', 'floss', 'Auf dem großen Fluss passen 12 statt 8 Körbe auf ein Floß. Das Verladen dauert überall nur 8 statt 15 Minuten, auch am Bach.')],
  feld: [fo('Fruchtwechsel', 'pflug', 'Liegt neben einem Acker eine andere Landschaft (auch schräg), ist in jedem Korb 1 mehr.'), fo('Wintersaat', 'schnee', 'Deine Äcker ruhen im Winter nicht mehr. Die Körbe sind dann halb voll.')],
  handel: [fo('Stammkunden', 'leute', 'Gefallene Preise erholen sich doppelt so schnell.'), fo('Fernhandel', 'karren', 'In jeder Jahreszeit sind 5 statt 3 Waren gefragt. Die bringen anderthalbmal so viel.')],
  zuzug: [fo('Schule', 'buch', 'Neue Einwohner beginnen in dem, was ihnen liegt, schon auf Stufe 4 statt 2.'), fo('Gästehaus', 'haus', 'Jede Nacht zieht 1 Einwohner mehr zu, außer im Winter.')],
  forst: [fo('Aufforsten', 'holz', 'In jedem Korb aus deinen Wäldern ist 1 mehr.'), fo('Guter Meiler', 'kohle', 'Die Köhlerei macht aus jedem Korb 3 statt 2 Holzkohle.')],
  winter: [fo('Warme Stuben', 'bett', 'Im Winter reicht jedem Einwohner 1 Getreide am Tag statt 2.'), fo('Schlitten', 'schlitten', 'Im Winter laufen deine Träger doppelt so schnell.')],
  ofen: [fo('Doppelter Ofen', 'ziegel', 'Ziegelei und Glashütte machen aus jedem Korb 3 statt 2 Ziegel oder Glas.'), fo('Feine Glasur', 'fein', 'Alles aus der Töpferei wird 25 Punkte besser.')],
  stoff: [fo('Trittwebstuhl', 'tuch', 'Weberei und Schneiderei brauchen für jeden Korb ein Viertel weniger Zeit.'), fo('Färberei', 'pracht', 'Kleider, Teppiche und Prachtkleider bringen auf dem Markt ein Viertel mehr.')],
  back: [fo('Sauerteig', 'brot', 'Aus 4 Mehl werden 5 Brote statt 4.'), fo('Zuckerguss', 'kuchen', 'Kuchen, Lebkuchen und Pasteten bringen auf dem Markt ein Viertel mehr.')],
  stahl: [fo('Blasebalg', 'kohle', 'Die Schmiede braucht keine Holzkohle mehr.'), fo('Meisterstahl', 'eisenw', 'Eisenwerkzeug hält 14 statt 7 Tage.')],
};
export const FORK_NAME = { weg: 'Wege', feld: 'Äcker', handel: 'Handel', zuzug: 'Neue Leute', forst: 'Wald', winter: 'Winter', ofen: 'Öfen', stoff: 'Stoffe', back: 'Backstube', stahl: 'Schmiede' };
export const FORK_FOLK = 4, FORK_GUEST = 1;         // Schule: Anfangsstufe, Gästehaus: so viele mehr je Nacht
export const FORK_RAFT = 12, FORK_LOAD = 8;         // Große Flöße: Körbe und Minuten zum Verladen
export const FORK_TREND = 5;                        // Fernhandel: gefragte Waren
export const FORK_GUETE = 25, FORK_PRICE = 0.25, FORK_TOOL = 14;
export const DYED = new Set(['kleider', 'teppich', 'pracht']), SWEET = new Set(['kuchen', 'lebkuchen', 'pastete']);
// Die Chronik geht immer weiter: Jedes Kapitel kostet mehr Wissen, und man sucht sich etwas aus
export const CHRONIK_MORE = 20;
export const CHRONIK = {
  platz: { name: 'Größere Keller', icon: 'waren', n: 10, text: 'In den Vorrat passen 10 mehr von jeder Ware.' },
  preis: { name: 'Guter Ruf', icon: 'taler', n: 2, text: 'Alle Preise auf dem Markt sind 2 % besser.' },
  wohnen: { name: 'Anbauten in der Stadt', icon: 'haus', n: 1, text: 'In jeder Stadt ist Platz für 1 Einwohner mehr.' },
};
export const isTech = it => !!nodeOf(it.id);
// Was es im Laden schon immer gab, kostet Taler
export const techCost = n => (n.wissen ? { wissen: n.wissen } : { taler: Math.max(10, Math.round(shopItem(n.id).cost.taler * 0.6 / 5) * 5) });
export const GOAL_WISSEN = 2;     // jedes geschaffte Ziel
export const RANK_WISSEN = 15;    // jeder neue Rang
export const WISSEN = 2;  // Wissen je Stufe der Schreibstube und Nacht

// ---------- Berufe, Stufen, Fähigkeiten und Eigenschaften der Einwohner ----------
// Jede Arbeit gehört zu einem Beruf. Für die Felder ist es der Rohstoff, für die Werkstätten steht er in TRADE.
export const TRADE = {
  kerzenzieherei: 'koch', raeucherei: 'koch', papiermuehle: 'schneider', hammerwerk: 'schmied', oelmuehle: 'koch',
  muehle: 'koch', baeckerei: 'koch', kaeserei: 'koch', brauhaus: 'koch', hofkueche: 'koch',
  weberei: 'schneider', schneiderei: 'schneider',
  saegewerk: 'schreiner', tischlerei: 'schreiner', koehlerei: 'schreiner', wagnerei: 'schreiner', ausstatter: 'schreiner',
  giesserei: 'schmied', schmiede: 'schmied', muenze: 'schmied', goldschmiede: 'schmied', uhrmacher: 'schmied', waffenkammer: 'schmied',
  ziegelei: 'bau', toepferei: 'bau', bauhof: 'bau', glashuette: 'bau',
};
export const CRAFTS = ['koch', 'schneider', 'schreiner', 'schmied', 'bau'];
export const KINDS = ['holz', 'getreide', 'lehm', 'wolle', 'erz', 'gold', ...CRAFTS, 'carry'];
export const KIND_NAME = {
  holz: 'Holzfäller', getreide: 'Bauer', lehm: 'Lehmstecher', wolle: 'Schäfer', erz: 'Bergmann', gold: 'Goldwäscher',
  koch: 'Koch', schneider: 'Schneider', schreiner: 'Schreiner', schmied: 'Schmied', bau: 'Baumeister', carry: 'Läufer',
};
// Dieselben Berufe für die Einwohnerinnen (gerade Nummern in NAMES sind Frauennamen)
export const KIND_NAME_F = {
  holz: 'Holzfällerin', getreide: 'Bäuerin', lehm: 'Lehmstecherin', wolle: 'Schäferin', erz: 'Bergfrau', gold: 'Goldwäscherin',
  koch: 'Köchin', schneider: 'Schneiderin', schreiner: 'Schreinerin', schmied: 'Schmiedin', bau: 'Baumeisterin', carry: 'Läuferin',
};
// Mehrzahl für Überschriften
export const KIND_MANY = {
  holz: 'Holzfäller', getreide: 'Bauern', lehm: 'Lehmstecher', wolle: 'Schäfer', erz: 'Bergleute', gold: 'Goldwäscher',
  koch: 'Köche', schneider: 'Schneider', schreiner: 'Schreiner', schmied: 'Schmiede', bau: 'Baumeister', carry: 'Läufer',
};
export const kindName = (f, kind) => (f.n % 2 === 0 ? KIND_NAME_F : KIND_NAME)[kind];
export const masterName = f => (f.n % 2 === 0 ? 'Meisterin' : 'Meister');
// Wer arbeitet, lernt: Nach so vielen Arbeitsminuten ist Stufe 1, 2, 3 ... 10 erreicht (ein Arbeitstag hat 600).
// Jede Stufe bringt LEVEL_TEMPO Prozent Tempo und in den Werkstätten GUETE_LEVEL Punkte Güte.
export const XP_LEVELS = [500, 1200, 2400, 4000, 6000, 9000, 13000, 18500, 26000, 36000];
export const LEVEL_TEMPO = 4;
export const MASTER = 10;         // ab dieser Stufe ist man Meister
export const PICK_AT = [5, MASTER];  // auf diesen Stufen sucht man eine Fähigkeit aus
export const TALENT_START = 2;    // mit seinem Talent beginnt jeder schon auf dieser Stufe ...
export const TALENT_LEARN = 1.5;  // ... und lernt dort so viel Mal so schnell
export const MASTER_LEARN = 2;    // neben einem Meister im selben Beruf lernt man so viel Mal so schnell
export const RELEARN = 100;       // Taler, um eine Fähigkeit gegen die andere zu tauschen
// Was Fähigkeiten und Eigenschaften bewirken (alles zählt zusammen):
//   more   so viel Prozent der Körbe sind doppelt voll     free   so viel Prozent der Körbe brauchen keine Zutaten     guete  Punkte Güte
//   tempo  Prozent Tempo     team   Prozent Tempo für alle am selben Ort (nur der Beste zählt)     load   Körbe mehr beim Tragen
//   walk   Prozent schneller zu Fuß     winter arbeitet auch auf ruhenden Feldern (so voll sind die Körbe)     find   [Ware, Menge je Korb]
//   start  Minuten früher bei der Arbeit     eat    so viel Mal so viel Essen     learn  Prozent schneller lernen     wear   so schnell nutzt sich Werkzeug ab
const sk = (name, text, fx) => ({ name, text, fx });
const KORB = 'Jeder achte Korb ist doppelt voll.';
const SPAR = 'Jeder sechste Korb braucht keine Zutaten.';
const FEIN = 'Die Ware wird 15 Punkte besser.';
const DOPPELT = 'Jeder sechste Korb bringt doppelt so viele Waren.';
const HAND = 'Arbeitet 20 % schneller.';
const TEAM = 'Alle am selben Ort arbeiten 10 % schneller.';
// Je Beruf zwei Mal eine Wahl aus zwei Fähigkeiten: [Stufe 5, Stufe 10]
export const SKILLS = {
  holz: [[sk('Breite Axt', KORB, { more: 100 / 8 }), sk('Beerenkorb', 'Bringt mit jedem zweiten Korb noch 1 Getreide aus dem Wald mit.', { find: ['getreide', 1, 50] })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Gutes Vorbild', TEAM, { team: 10 })]],
  getreide: [[sk('Volle Ähren', KORB, { more: 100 / 8 }), sk('Winterkorn', 'Arbeitet auch im Winter auf dem Acker. Die Körbe sind dann halb voll.', { winter: 0.5 })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Großer Hof', TEAM, { team: 10 })]],
  lehm: [[sk('Tiefe Grube', KORB, { more: 100 / 8 }), sk('Erzader', 'Findet bei jedem zweiten Korb noch 1 Erz.', { find: ['erz', 1, 50] })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Gute Handgriffe', TEAM, { team: 10 })]],
  wolle: [[sk('Scharfe Schere', KORB, { more: 100 / 8 }), sk('Winterstall', 'Arbeitet auch im Winter auf der Weide. Die Körbe sind dann halb voll.', { winter: 0.5 })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Ruhige Herde', TEAM, { team: 10 })]],
  erz: [[sk('Starker Arm', KORB, { more: 100 / 8 }), sk('Edelsteinauge', 'Findet bei jedem vierten Korb noch 1 Edelstein.', { find: ['edel', 1, 25] })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Klare Zeichen', TEAM, { team: 10 })]],
  gold: [[sk('Feines Sieb', KORB, { more: 100 / 8 }), sk('Glitzerblick', 'Findet bei jedem zweiten Korb noch 1 Edelstein.', { find: ['edel', 1, 50] })],
    [sk('Meisterhand', HAND, { tempo: 20 }), sk('Goldenes Beispiel', TEAM, { team: 10 })]],
  koch: [[sk('Resteküche', SPAR, { free: 100 / 6 }), sk('Feine Zunge', FEIN, { guete: 15 })],
    [sk('Große Töpfe', DOPPELT, { more: 100 / 6 }), sk('Klare Ansagen', TEAM, { team: 10 })]],
  schneider: [[sk('Kluger Zuschnitt', SPAR, { free: 100 / 6 }), sk('Feine Naht', FEIN, { guete: 15 })],
    [sk('Flinke Nadel', DOPPELT, { more: 100 / 6 }), sk('Schnittmuster', TEAM, { team: 10 })]],
  schreiner: [[sk('Sparsame Säge', SPAR, { free: 100 / 6 }), sk('Glatter Hobel', FEIN, { guete: 15 })],
    [sk('Serienbau', DOPPELT, { more: 100 / 6 }), sk('Gute Ordnung', TEAM, { team: 10 })]],
  schmied: [[sk('Kein Funken zu viel', SPAR, { free: 100 / 6 }), sk('Feiner Hammer', FEIN, { guete: 15 })],
    [sk('Doppelschlag', DOPPELT, { more: 100 / 6 }), sk('Fester Takt', TEAM, { team: 10 })]],
  bau: [[sk('Alte Scherben', SPAR, { free: 100 / 6 }), sk('Ruhige Hand', FEIN, { guete: 15 })],
    [sk('Großer Ofen', DOPPELT, { more: 100 / 6 }), sk('Guter Plan', TEAM, { team: 10 })]],
  carry: [[sk('Breite Schultern', 'Trägt 2 Körbe mehr auf einmal.', { load: 2 }), sk('Schnelle Füße', 'Läuft jeden Weg ein Viertel schneller.', { walk: 25 })],
    [sk('Bärenkräfte', 'Trägt noch 3 Körbe mehr auf einmal.', { load: 3 }), sk('Abkürzungen', 'Läuft jeden Weg noch einmal ein Drittel schneller.', { walk: 33 })]],
};
// Jeder bringt eine Eigenschaft mit, die immer gilt
export const TRAITS = {
  frueh: { name: 'Frühaufsteher', nameF: 'Frühaufsteherin', text: 'Fängt jeden Tag eine Stunde früher an.', fx: { start: 60 } },
  lang: { name: 'Langschläfer', nameF: 'Langschläferin', text: 'Kommt eine Stunde später, ist dann aber ausgeruht: 15 % schneller.', fx: { start: -60, tempo: 15 } },
  vielfrass: { name: 'Vielfraß', text: 'Isst doppelt so viel und ist dafür bärenstark: 20 % schneller.', fx: { eat: 2, tempo: 20 } },
  genuegsam: { name: 'Genügsam', text: 'Braucht nur jeden zweiten Tag etwas zu essen.', fx: { eat: 0.5 } },
  schlau: { name: 'Schlaukopf', text: 'Lernt jeden Beruf anderthalbmal so schnell.', fx: { learn: 50 } },
  gesellig: { name: 'Gesellig', text: 'Gute Laune steckt an: Alle am selben Ort arbeiten 5 % schneller.', fx: { team: 5 } },
  flink: { name: 'Flinke Beine', text: 'Läuft jeden Weg ein Viertel schneller.', fx: { walk: 25 } },
  glueck: { name: 'Glückspilz', text: 'Jeder zehnte Korb ist doppelt voll.', fx: { more: 10 } },
  genau: { name: 'Sehr genau', text: 'Stellt in den Werkstätten bessere Ware her: 10 Punkte mehr.', fx: { guete: 10 } },
  ordentlich: { name: 'Ordentlich', text: 'Geht gut mit allem um: Werkzeug hält doppelt so lange.', fx: { wear: 0.5 } },
};
export const TABS = [['land', 'Land'], ['orte', 'Orte'], ['bau', 'Gebäude'], ['werk', 'Werkstätten']];
// Aus einer Siedlung wird eine Stadt
// Große Gebäude, die es erst mit einem Rang gibt
export const MARKET_BONUS = 5;   // Marktplatz: so viel Prozent bessere Preise je Stufe
export const BATH_TEMPO = 3;     // Badhaus: so viel Prozent Tempo je Stufe (und niemand wird krank)
export const HALL_BONUS = 20;    // Rathaus: so viel Prozent mehr Lohn für Wünsche des Königs je Stufe
export const DOM_TEMPO = 10;     // Kathedrale: Tempo für alle
export const DOM_MOVE = 2;       // Kathedrale: so viele ziehen jede Nacht zusätzlich zu
export const CITY_COST = { taler: 200, baustoff: 12, getreide: 20 };
// Für die hohen Ausbaustufen braucht es Baustoffe vom Bauhof und Fenster aus der Glashütte
export const LEVEL_STUFF = { 4: { baustoff: 6 }, 5: { baustoff: 12, fenster: 3 } };

// ---------- Ränge und Aufträge des Königs ----------
// Jeder Rang hat drei Aufträge. Sind alle geschafft, steigt man auf und bekommt etwas Neues.
//   need + get: so weit muss das Tal sein (wird von selbst gezählt)      give: muss geliefert werden (auch in Teilen)
const built = (h, test) => Object.values(h.grid).filter(test).length;
export const RANKS = [
  { name: 'Freiherr', orders: [
    { id: 'leute10', icon: 'leute', text: '8 Einwohner leben in deinem Tal.', need: 8, get: h => h.folk.length },
    { id: 'haus3', icon: 'laden', text: 'In deinem Tal stehen 4 Gebäude.', need: 4, get: h => built(h, c => c.type === 'building') },
    { id: 'bretter', icon: 'bretter', text: 'Der König baut eine Brücke. Liefere ihm Bretter.', give: { bretter: 15 } },
  ] },
  { name: 'Graf', taler: 150, gift: ['berta', 'Marktfrau Berta', 'Sie belädt den Marktkarren jeden Abend für dich. Du schaltest sie im Fenster „Markt“ ein.'],
    more: 'Im Laden gibt es jetzt Marktplatz und Badhaus.', orders: [
      { id: 'leute20', icon: 'leute', text: '18 Einwohner leben in deinem Tal.', need: 18, get: h => h.folk.length },
      { id: 'wunsch2', icon: 'krone', text: 'Erfülle 2 Wünsche des Königs.', need: 2, get: h => h.wishes },
      { id: 'mahl', icon: 'brot', text: 'Der König gibt ein Festmahl. Liefere Brot und Geschirr.', give: { brot: 40, geschirr: 20 } },
    ] },
  { name: 'Markgraf', taler: 500, gift: ['konrad', 'Vogt Konrad', 'Er gibt jeden Morgen allen freien Leuten eine Arbeit. Im Winter holt er sie von den ruhenden Feldern und schickt sie im Frühling zurück. Du schaltest ihn im Fenster „Leute“ ein.'],
    more: 'Du kannst jetzt 4-mal am Tag mithelfen, und im Laden gibt es das Rathaus.', orders: [
      { id: 'stadt1', icon: 'haus', text: 'Aus einer Siedlung ist eine Stadt geworden.', need: 1, get: h => built(h, c => c.type === 'city') },
      { id: 'leute45', icon: 'leute', text: '35 Einwohner leben in deinem Tal.', need: 35, get: h => h.folk.length },
      { id: 'hofstaat', icon: 'kleider', text: 'Der Hofstaat braucht neue Kleider und Möbel.', give: { kleider: 20, moebel: 20 } },
    ] },
  { name: 'Herzog', taler: 1500, gift: ['handkarren', 'Handkarren', 'Deine Träger nehmen jetzt 6 Körbe auf einmal mit statt 4.'], orders: [
    { id: 'statue', icon: 'krone', text: 'Die Königsstatue steht in deinem Tal.', need: 1, get: h => built(h, c => c.id === 'denkmal') },
    { id: 'wunsch7', icon: 'krone', text: 'Erfülle insgesamt 7 Wünsche des Königs.', need: 7, get: h => h.wishes },
    { id: 'garde', icon: 'eisenw', text: 'Die Garde des Königs braucht Eisenwerkzeug und Schmuck.', give: { eisenw: 30, schmuck: 20 } },
  ] },
  { name: 'Großherzog', taler: 4000, gift: ['dom', 'Das große Werk', 'Der König erlaubt dir, eine Kathedrale zu bauen! Die nächsten drei Aufträge sind ihre Bauabschnitte.'], orders: [
    { id: 'dom1', icon: 'ziegel', text: 'Kathedrale: das Fundament.', give: { ziegel: 200, taler: 5000 } },
    { id: 'dom2', icon: 'baustoff', text: 'Kathedrale: Mauern und Türme.', give: { baustoff: 200, taler: 10000 } },
    { id: 'dom3', icon: 'schmuck', text: 'Kathedrale: Dach, Fenster und Glocken.', give: { schmuck: 60, fenster: 20, taler: 15000 } },
  ] },
  { name: 'Erzherzog', taler: 0, gift: ['domfertig', 'Die Kathedrale ist bezahlt', 'Du findest sie im Laden unter „Gebäude“. Such ihr einen schönen Platz aus!'], orders: [
    { id: 'uhren', icon: 'standuhr', text: 'Jeder Saal im Schloss bekommt eine Standuhr.', give: { standuhr: 20 } },
    { id: 'kroenung', icon: 'diadem', text: 'Die Prinzessin wird gekrönt. Es fehlen Diademe und Prachtkleider.', give: { diadem: 12, pracht: 25 } },
    { id: 'tafel', icon: 'fein', text: 'Das große Festmahl: feines Geschirr, Kuchen und Fassbier.', give: { fein: 80, kuchen: 80, fassbier: 60 } },
  ] },
  { name: 'Reichsfürst', taler: 20000, gift: ['zunft', 'Meister aller Zünfte', 'Die besten Handwerker des Landes ziehen in dein Tal: Alles, was du herstellst, ist 10 Punkte besser.'], more: 'Nur ein Titel ist noch höher. Der alte König sucht einen Nachfolger.', orders: [
    { id: 'thronsaal', icon: 'thron', text: 'In deinem Tal steht ein Thronsaal.', need: 1, get: h => built(h, c => c.id === 'thron') },
    { id: 'garde', icon: 'ritter', text: 'Eine Garde aus 8 Rittern beschützt dich.', need: 8, get: h => h.folk.filter(f => f.ritter).length },
    { id: 'kroenungsfest', icon: 'kutsche', text: 'Gäste aus aller Welt kommen zur Krönung.', give: { kutsche: 6, kronen: 4, bankett: 120, taler: 50000 } },
  ] },
  { name: 'König', taler: 0, gift: ['koenig', 'Das ganze Tal jubelt', `Du hast es geschafft: Aus einer kleinen Lichtung ist ein Königreich geworden! Alle arbeiten ${KING_TEMPO} % schneller.`],
    more: 'Höher geht es nicht. Der alte König genießt seinen Ruhestand und schickt dir weiter seine Wünsche.', orders: [] },
];
// Wünsche des Königs: eine Ware bis zu einem bestimmten Tag, gut bezahlt
export const WISH_FROM = 9;      // ab diesem Tag kommt der erste Wunsch
export const WISH_DAYS = 8;      // so viele Tage hat man Zeit
export const WISH_PAUSE = 2;     // Tage Ruhe nach einem Wunsch
export const WISH_PAY = 2;       // so viel Mal den normalen Preis zahlt der König
export const CARRY_PLUS = 2;     // Handkarren: so viele Körbe mehr
export const ZUNFT_GUETE = 10;   // Reichsfürst: so viele Punkte Güte mehr

// ---------- Marktpreise ----------
export const SAT = 60;           // verkauft man Waren für so viele Taler (Grundpreis), fällt ihr Preis um SAT_DROP
export const SAT_DROP = 0.05;
export const SAT_MIN = 0.5;      // tiefer fällt ein Preis nie
export const SAT_BACK = 0.1;     // so viel erholt sich ein Preis jede Nacht
export const TREND = 1.5;        // gefragte Waren bringen so viel mehr (wechselt mit jeder Jahreszeit)
export const SEASON_PRICE = [{}, { wolle: 1.5 }, {}, { getreide: 2, brot: 1.5, lebkuchen: 1.5 }];  // jedes Jahr gleich

// ---------- Ereignisse ----------
export const EVENT_FROM = 4;     // ab diesem Tag
export const EVENTS = {
  ernte: { name: 'Gute Ernte', good: true, art: null, text: e => (e.pick ? `Alle, die dort arbeiten, lernen heute dreimal so schnell.` : `Heute liegt in jedem Korb doppelt so viel ${e.good ? RES_NAME[e.good] : RES_NAME[e.res]}. Oder die Leute dort nehmen sich Zeit und lernen dreimal so schnell.`) },
  baumeister: { name: 'Ein Baumeister ist da', good: true, art: 'bauhof', text: e => `Heute kostet „${shopItem(e.item).name}“ im Laden nur halb so viele Taler.` },
  haendler: { name: 'Ein Wanderhändler ist da', good: true, art: 'haendler', text: () => 'Er bleibt nur heute und tauscht gern. Jedes Angebot gilt einmal.' },
  familie: { name: 'Neue Familien', good: true, art: 'settlement', text: e => `Am Tor stehen Leute, die gern bleiben würden: ${e.n === 1 ? 'ein Wanderer' : `eine Familie mit ${e.n} Leuten`} und ${e.kind ? `jemand, der ein Handwerk richtig gut kann (${KIND_NAME[e.kind]})` : 'noch jemand'}. Für eine Seite musst du dich entscheiden.` },
  fest: { name: 'Das Dorf möchte feiern', good: true, art: 'markt', text: e => `Spendierst du ${e.n} ${RES_NAME[e.res]}, arbeiten alle 3 Tage lang 10 % schneller.` },
  sturm: { name: 'Ein Sturm zieht durch', good: false, art: 'wasser', text: () => 'Die Wege sind voller Matsch. Heute dauert jeder Weg anderthalbmal so lange. Dafür liegen im Wald viele umgestürzte Bäume.' },
  krank: { name: 'Eine Erkältung geht um', good: false, art: 'kraeuterhexe', text: e => `${e.n} Einwohner ${e.n === 1 ? 'ist' : 'sind'} krank und ${e.n === 1 ? 'schafft' : 'schaffen'} heute viel weniger.${e.again ? '' : ' Ohne Tee stecken sie bis morgen noch 2 andere an.'} Ein Badhaus schützt davor, warme Filzstiefel auch.` },
  raeuber: { name: 'Räuber in der Nähe!', good: false, art: 'raubzug', text: e => `Heute Nacht ${e.band ? `kommen ${e.band} Räuber und stehlen` : 'stehlen sie'} die Hälfte von allem, was über ${e.limit} Stück im Vorrat liegt.` },
  gesell: { name: 'Ein Wandergeselle klopft an', good: true, art: 'settlement', text: e => `Er ist ${KIND_NAME[e.kind]} und versteht sein Handwerk (Stufe ${GESELL_LEVEL}). Für ${GESELL_COST} Taler bleibt er für immer. Sonst zieht er morgen weiter und lässt dir aufgeschrieben da, was er weiß: ${GESELL_WISSEN} Wissen.` },
  streit: { name: 'Streit unter Nachbarn', good: false, art: 'markt', text: () => 'Zwei Werkstätten streiten, wer von ihnen die bessere ist. Wem du recht gibst, der strengt sich eine Woche lang besonders an.' },
  pruefer: { name: 'Ein Prüfer des Königs', good: true, art: 'markt', text: () => `Er möchte sehen, was dein Tal kann. Zeig ihm ein feines Stück: Er nimmt es mit, und ${SIEGEL_DAYS} Tage lang zahlt jeder dafür das Doppelte. Schickst du ihn mit leeren Händen weg, sinkt die Gunst des Königs.` },
};
export const GESELL_LEVEL = 6, GESELL_COST = 100, GESELL_WISSEN = 10;
export const FAMILIE_LEVEL = 4;   // so gut kann es der Handwerker, der statt der Familie kommt
export const TEE = 5;             // Taler je Krankem
export const STREIT_TEMPO = 10, STREIT_DAYS = 7;
export const SIEGEL_DAYS = 7, SIEGEL_PRICE = 2;
// Gunst des Königs (Herzen): ein erfüllter Wunsch bringt eins, ein verpasster kostet eins
export const GUNST_MAX = 5, GUNST_START = 3;
export const GUNST_GOOD = 4, GUNST_PAY = 1.25;   // ab so vielen zahlt er mehr
export const GUNST_BAD = 14;                     // bei null kommt so viele Tage lang kein Wunsch
export const CHEER_DAYS = 3;
export const CHEER_TEMPO = 10;
export const ILL_TEMPO = 30;     // Kranke: so viel Tempo weniger
export const MUD = 1.5;          // Sturm: Wege dauern so viel Mal länger


// ---------- Das Land: Waldstücke roden (Regeln in logic/hofland.js) ----------
export const GRID = 20, OPEN = 14;   // Felder je Seite im ganzen Raster, und wie viele davon am Anfang offen sind
// Die fünf Stücke (Felder von x0, y0 bis x1, y1). after = geht erst, wenn eins davon gerodet ist
export const AREAS = [
  { id: 'no', name: 'Hasenwald', x0: 14, y0: 0, x1: 19, y1: 6 },
  { id: 'o', name: 'Eichenwald', x0: 14, y0: 7, x1: 19, y1: 13 },
  { id: 'sw', name: 'Tannenwald', x0: 0, y0: 14, x1: 6, y1: 19 },
  { id: 's', name: 'Mooswald', x0: 7, y0: 14, x1: 13, y1: 19 },
  { id: 'so', name: 'Finsterwald', x0: 14, y0: 14, x1: 19, y1: 19, after: ['o', 's'] },
];
// Preis, Leute und Tage für das erste, zweite ... Stück (die Reihenfolge ist egal)
export const CLEAR = [
  { cost: { taler: 3000, eisenw: 10, bretter: 40 }, folk: 4, days: 3 },
  { cost: { taler: 8000, eisenw: 15, bretter: 80 }, folk: 5, days: 4 },
  { cost: { taler: 20000, eisenw: 20, baustoff: 40 }, folk: 6, days: 5 },
  { cost: { taler: 45000, eisenw: 30, baustoff: 80 }, folk: 8, days: 6 },
  { cost: { taler: 90000, eisenw: 40, baustoff: 120 }, folk: 10, days: 7 },
];
export const CLEAR_RANK = 2;      // ab diesem Rang (Markgraf)
export const CLEAR_WOOD = 1;      // so viel Holz bringt jedes gerodete Feld
// Was man beim Roden findet (in jedem Stück etwas anderes, zufällig verteilt)
export const MINE_PLUS = 2;       // Mine und Eiche: so viel mehr in jedem Korb direkt daneben
export const FIND_WISSEN = 50;    // Kloster: Wissen auf einmal ...
export const KLOSTER_WISSEN = 2;  // ... und jede Nacht
export const TOWER_COST = { ziegel: 40 };
export const FINDS = {
  quelle: { name: 'Heiße Quelle', text: 'Das warme Wasser spricht sich herum: Jede Nacht zieht ein Einwohner mehr zu, sogar im Winter.' },
  mine: { name: 'Alte Mine', res: 'erz', text: `Stell ein Gebirge direkt daneben: Jeder Korb bringt dort ${MINE_PLUS} Erz mehr.` },
  eiche: { name: 'Uralte Eiche', res: 'holz', text: `Stell einen Wald direkt daneben: Jeder Korb bringt dort ${MINE_PLUS} Holz mehr.` },
  kloster: { name: 'Verlassenes Kloster', text: `In der Bibliothek lag noch vieles: ${FIND_WISSEN} Wissen auf einmal, und jede Nacht kommen ${KLOSTER_WISSEN} dazu.` },
  turm: { name: 'Alter Wachturm', text: `Nur noch eine Ruine. Mit ${TOWER_COST.ziegel} Ziegeln steht er wieder, dann stehlen Räuber nur noch halb so viel.` },
};

// ---------- Feste (Regeln in logic/hoffest.js) ----------
// Am Abend des siebten Tags jeder Jahreszeit. Jede Aufgabe ist ein Stern.
//   give = abgeben, chain = [Ware, Menge je Einwohner] (die erste, die das Tal gerade herstellen kann)   stock = nur im Vorrat haben
//   sell = Waren für so viele Taler je Einwohner auf dem Marktkarren   guete = so viele Waren mit der Güte „Gut“   game = Turnierspiel
export const FEST_FROM = 8;       // ab diesem Tag wird gefeiert (das erste Sommerturnier)
export const FEST_GUETE = 25;
export const FEST_GAMES = 3;      // Versuche beim Turnierspiel
export const FESTE = [
  { name: 'Frühlingsmarkt', deko: 'maibaum', text: 'Alle bringen ihre besten Waren auf den Dorfplatz, und mittendrin steht dein Marktkarren.',
    tasks: [{ kind: 'sell', per: 10 }, { kind: 'guete', n: 3 }, { kind: 'give', chain: [['pastete', 0.25], ['kuchen', 0.5], ['brot', 0.5], ['getreide', 1]] }] },
  { name: 'Sommerturnier', deko: 'fahnen', text: 'Bunte Zelte, schnelle Pferde und ein Ringstechen, bei dem du selbst mitreitest.',
    tasks: [{ kind: 'give', chain: [['bier', 0.5], ['brot', 0.5], ['getreide', 1]] }, { kind: 'give', chain: [['eisenw', 0.1], ['holzw', 0.1], ['bretter', 0.5], ['holz', 1]] }, { kind: 'game' }] },
  { name: 'Erntefest', deko: 'brunnen', text: 'Die Ernte ist eingebracht. Jetzt wird gegessen, getanzt und der Winter kann kommen.',
    tasks: [{ kind: 'stock', g: 'getreide', per: 3 }, { kind: 'give', chain: [['brot', 0.5], ['mehl', 1], ['wolle', 1]] }, { kind: 'give', chain: [['met', 0.25], ['kuchen', 0.25], ['kaese', 0.5], ['geschirr', 0.25], ['lehm', 1]] }] },
  { name: 'Wintermarkt', deko: 'laternen', text: 'Warme Lichter im Schnee, und an jeder Ecke riecht es nach etwas Gutem.',
    tasks: [{ kind: 'give', chain: [['kerzen', 0.5], ['glas', 0.25], ['geschirr', 0.25], ['holz', 1]] }, { kind: 'give', chain: [['stiefel', 0.1], ['kleider', 0.1], ['tuch', 0.25], ['wolle', 1]] }, { kind: 'give', chain: [['lebkuchen', 0.5], ['kuchen', 0.5], ['brot', 0.5], ['bretter', 0.5]] }] },
];
export const FEST_WISSEN = 10;    // zwei Sterne
export const FEST_GIFT_WISSEN = 15;
export const FEST_FOLK = [1, 1, 2, 3];   // drei Sterne: so viele neue Einwohner kann man sich wünschen (je Rang, ab Herzog 3)
export const SCHWUNG = 25;        // drei Sterne beim Mithelfen: so viel schneller arbeiten alle auf diesem Feld bis zum Abend

export const MOVE_COST = 0.25;    // Versetzen kostet so viel vom Kaufpreis (nur Taler) ...
export const MOVE_MIN = 10;       // ... aber mindestens so viel
export const HIST_DAYS = 28;      // so viele Tage merkt sich das Warenbuch für die Kurven (ein Jahr)
// Ziele für die ersten Tage (der Herold gibt eine kleine Belohnung in Talern). So viele stehen gleichzeitig da:
export const GOALS_OPEN = 3;
export const GOALS = [
  { id: 'help', text: 'Tippe auf den Wald und hilf mit („Mithelfen“).', test: h => h.helped >= 1, reward: 5 },
  { id: 'worker', text: 'Setze einen Einwohner auf den Wald (Wald antippen, dann „+“).', test: h => h.folk.some(f => f.at && h.grid[f.at]?.res === 'holz'), reward: 5 },
  { id: 'cart', text: 'Lege Holz auf den Marktkarren (Knopf Markt). Er verkauft über Nacht.', test: h => h.loaded >= 5, reward: 5 },
  { id: 'night', text: 'Erlebe deinen ersten Abend. Ab 18 Uhr kannst du schlafen gehen.', test: h => h.day >= 2, reward: 5 },
  { id: 'land', text: 'Kaufe im Laden eine neue Landschaft.', test: h => Object.keys(h.bought).some(k => k.startsWith('land_')), reward: 10 },
  { id: 'boost', text: 'Kaufe ein Sägewerk und stelle es neben deine Wälder.', test: h => (h.bought.saegewerk || 0) >= 1, reward: 15 },
  { id: 'store', text: 'Baue ein zweites Lager. Dort geben alle ihre Körbe ab, nah an den Feldern spart es Wege.', test: h => (h.bought.lager || 0) >= 1, reward: 15 },
  { id: 'planks', text: 'Setze jemanden ins Sägewerk (antippen, dann „+“) und mache die ersten Bretter.', test: h => h.made.bretter >= 1, reward: 20 },
  { id: 'road', text: 'Baue eine Straße an deine Siedlung.', test: h => (h.bought.road || 0) >= 1, reward: 15 },
  { id: 'river', since: 9, text: 'Grabe einen Bach ins Tal (Laden, dann „Orte“). Am nächsten Morgen kommt das Wasser.', test: h => [...Object.values(h.bach || {}), ...Object.values(h.grid).filter(c => c.type === 'water')].some(c => !c.neu), reward: 40 },
  { id: 'town', text: 'Gründe eine zweite Siedlung an der Straße.', test: h => (h.bought.settlement || 0) >= 1, reward: 30 },
  { id: 'people', text: 'Dein Tal wächst: Erreiche 8 Einwohner.', test: h => h.folk.length >= 8, reward: 30 },
  { id: 'bread', text: 'Besseres Essen: Baue Getreidemühle und Bäckerei und backe das erste Brot.', test: h => h.made.brot >= 1, reward: 40 },
  { id: 'carry', text: 'Gib jemandem die Aufgabe „Nur Tragen“ (Knopf Leute) und lass 20 Stück tragen.', test: h => h.carried >= 20, reward: 30 },
  { id: 'raft', since: 9, text: 'Lass 50 Stück auf dem Wasser fahren. Dafür müssen zwei Orte am selben Bach liegen.', test: h => (h.geflossen || 0) >= 50, reward: 40 },
  { id: 'fork', since: 12, text: 'Triff deine erste große Entscheidung: Im Forschungsbaum (oben auf das Buch tippen) wählst du an jeder Weggabelung eins von beiden.', test: h => Object.keys(h.wahl || {}).length >= 1, reward: 40 },
  { id: 'level', text: 'Baue ein Gebäude auf Stufe 3 aus (Gebäude antippen).', test: h => Object.values(h.grid).some(c => c.type === 'building' && c.lvl >= 3), reward: 40 },
  { id: 'skill', since: 8, text: 'Wer Stufe 5 in seinem Beruf erreicht, lernt eine Fähigkeit. Suche die erste aus (Knopf Leute, dann „Können“).', test: h => h.folk.some(f => Object.values(f.skill || {}).some(s => s.some(i => i !== null))), reward: 50 },
  { id: 'feast', since: 11, text: 'Feiere ein Fest mit mindestens zwei Sternen. Was du dafür brauchst, steht im Kalender (oben rechts).', test: h => (h.feste?.best || 0) >= 2, reward: 60 },
  { id: 'tool', text: 'Stelle das erste Werkzeug her (Tischlerei oder Schmiede).', test: h => h.made.holzw + h.made.eisenw >= 1, reward: 50 },
  { id: 'candle', since: 12, text: 'Stelle Kerzen her (Kerzenzieherei, der Honig kommt aus dem Wald). Abends arbeiten deine Werkstätten damit bis 20 Uhr.', test: h => h.made.kerzen >= 1, reward: 80 },
  { id: 'city', text: 'Baue eine Siedlung zur Stadt aus (Baustoffe vom Bauhof, dann Siedlung antippen).', test: h => Object.values(h.grid).some(c => c.type === 'city'), reward: 100 },
  { id: 'winter', text: 'Bringe dein Tal ohne Hunger durch einen Winter.', test: h => h.fedWinters >= 1, reward: 60 },
  { id: 'iron', text: 'Schmiede Eisenwerkzeug (Eisengießerei, Köhlerei und Schmiede).', test: h => h.made.eisenw >= 1, reward: 100 },
  { id: 'clear', since: 11, text: 'Rode dein erstes Waldstück (ab dem Rang Markgraf im Laden unter „Orte“).', test: h => (h.rode?.done.length || 0) >= 1, reward: 400 },
  { id: 'wheel', since: 13, text: 'Grabe einen großen Fluss und baue ein Wasserrad daran (beides steht im Forschungsbaum unter „Dorf und Hof“).', test: h => Object.values(h.grid).some(c => c.rad), reward: 250 },
  { id: 'statue', text: 'Errichte die Königsstatue.', test: h => (h.bought.denkmal || 0) >= 1, reward: 200 },
  { id: 'guru', since: 8, text: 'Bilde deinen ersten Meister aus (Stufe 10 in einem Beruf). Wer neben ihm arbeitet, lernt doppelt so schnell.', test: h => h.folk.some(f => Object.values(f.xp || {}).some(x => x >= XP_LEVELS[MASTER - 1])), reward: 300 },
  { id: 'paper', since: 12, text: 'Stelle Papier her (Flachs, dann Leinen, dann die Papiermühle). Deine Schreibstube bringt damit doppelt so viel Wissen.', test: h => h.made.papier >= 1, reward: 150 },
  { id: 'gears', text: 'Baue die Schmiede auf Stufe 2 aus und stelle Zahnräder her.', test: h => h.made.raedchen >= 1, reward: 150 },
  { id: 'addon', text: 'Gib einer Werkstatt ab Stufe 3 einen Anbau (Werkstatt antippen, dann „Einstellen“).', test: h => Object.values(h.grid).some(c => c.add), reward: 200 },
  { id: 'glass', text: 'Stelle Fenster her (Glashütte Stufe 2, Sand kommt aus dem Hügelland).', test: h => h.made.fenster >= 1, reward: 300 },
  { id: 'master', text: 'Stelle eine Ware mit der Güte „Fein“ her (geübte Leute, gute Zutaten, Meisterstube).', test: h => Object.values(h.q || {}).some(q => q >= 50), reward: 300 },
  { id: 'steel', since: 13, text: 'Stelle Stahlwerkzeug her (Hammerwerk auf Stufe 2, direkt neben einem Wasserrad).', test: h => h.made.stahlw >= 1, reward: 500 },
  { id: 'clock', text: 'Das Meisterstück: Baue eine Standuhr beim Uhrmacher.', test: h => h.made.standuhr >= 1, reward: 500 },
  { id: 'coach', text: 'Werde Herzog, kaufe eine Wagnerei und baue die erste Kutsche.', test: h => h.made.kutsche >= 1, reward: 800 },
  { id: 'knight', text: 'Schlage jemanden zum Ritter. Die Ausrüstung kommt aus der Waffenkammer.', test: h => h.folk.some(f => f.ritter), reward: 800 },
  { id: 'chronik', since: 12, text: 'Schreibe das erste Kapitel deiner Chronik (ganz unten im Forschungsbaum).', test: h => (h.chronik?.n || 0) >= 1, reward: 1000 },
  { id: 'masterwork', text: 'Stelle ein Meisterwerk in deinem Tal auf (ab dem Rang Erzherzog).', test: h => MEISTER.some(g => h.bought[g]), reward: 3000 },
];
