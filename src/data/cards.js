// Alle Handkarten der Basis-Version (Kosten und Werte nach der Kartenliste des Nutzers, Dezember 2026).
// Eigene Namen für alle Personen und besonderen Bauwerke (Ritter, Statue), damit Kronental sein eigenes Spiel bleibt.
//
// color: 'green' = Ausbau an Siedlung oder Stadt, 'red' = Ausbau nur an einer Stadt (oder Burg),
//        'violet' = Burg-Ausbau, nur an einer Burg (Experimentell, Baustein „Burgen“),
//        'yellow' = Aktionskarte: kostenlos ausspielen, danach kommt sie unter den Stapel.
// Werte der Ausbauten:
//   vp       Siegpunkte                  strength / tourney  Ritterstärke / Turnierpunkte
//   trade    Handelspunkte               hand     mehr Handkarten
//   boost    verdoppelt den Ertrag angrenzender Landschaften dieses Rohstoffs
//   fleet    Bankhandel 2:1 für diesen Rohstoff
//   protect  Rohstoffe der Landschaften daneben zählen beim Räuber nicht mit
//   plague   Schutz vor der Seuche: 'city' = Land an dieser Stadt (Badhaus), 'all' = ganzes Fürstentum (Wasserversorgung)
//   church   schützt Ritter und Handelsflotten an dieser Stadt vor dem Bürgerkrieg (Kirche)
//   water    löscht das Feuer des Drachen (Experimentell)
//   smith    jeder Ritter zählt 1 Stärke mehr   harbor  jede Handelsflotte zählt 1 Handelspunkt mehr
//   mint     Gold 1:1 mit der Bank tauschen   townhall  Stapel durchsuchen kostet 1 Rohstoff weniger
// Die Kartenfunktionen folgen der Kartenliste des Grundspiels (vom Nutzer, Dezember 2026).
//   moat     Burggraben: schützt vor Konflikt und Schwarzem Ritter
//   kitchen  Burgküche: Äcker daneben ernten auch im Winter (Baustein „Jahreszeiten“)

const fleet = (res, name, word = name) => ({
  name: `${name}-Handelsflotte`, color: 'green', cost: { holz: 1, wolle: 1 }, trade: 1, fleet: res,
  text: `Tausche ${word} 2:1 mit der Bank.`,
  info: `Beim Handel mit der Bank gibst du nur 2 ${word} für einen beliebigen Rohstoff. Zählt 1 Handelspunkt.`,
});
const knight = (name, cost, strength, tourney, info) => ({
  name, color: 'green', cost, strength, tourney, knight: true,
  text: `Stärke ${strength}, Turnier ${tourney}.`,
  info: `${info} Ritterstärke hilft bei der Rittermacht (1 Siegpunkt) und bei Konflikten, Turnierpunkte beim Ritterturnier.`,
});

export const CARDS = {
  // ---------- Grüne Ausbauten (an Siedlung oder Stadt) ----------
  lager:      { name: 'Befestigtes Lager', color: 'green', cost: { holz: 1, lehm: 1 }, trade: 1, protect: true,
    text: 'Land daneben zählt beim Räuber nicht mit.',
    info: 'Die Rohstoffe der Landschaften direkt neben dem Lager (klassisch links und rechts, experimentell auch schräg) zählen beim Räuber nicht mit. Beim Ertragreichen Jahr bekommen sie 1 Rohstoff dazu. Zählt 1 Handelspunkt.' },
  saegewerk:  { name: 'Sägewerk', color: 'green', cost: { holz: 2 }, boost: 'holz',
    text: 'Doppelte Ernte für Wälder daneben.', info: 'Jeder Wald direkt daneben (klassisch links und rechts, experimentell auch schräg) bringt bei seiner Ernte 2 Holz statt 1.' },
  ziegelei:   { name: 'Ziegel-Brennerei', color: 'green', cost: { lehm: 1, erz: 1 }, boost: 'lehm',
    text: 'Doppelte Ernte für Hügel daneben.', info: 'Jedes Hügelland direkt daneben (klassisch links und rechts, experimentell auch schräg) bringt bei seiner Ernte 2 Lehm statt 1.' },
  weberei:    { name: 'Woll-Manufaktur', color: 'green', cost: { wolle: 1, lehm: 1 }, boost: 'wolle',
    text: 'Doppelte Ernte für Weiden daneben.', info: 'Jede Weide direkt daneben (klassisch links und rechts, experimentell auch schräg) bringt bei ihrer Ernte 2 Wolle statt 1.' },
  muehle:     { name: 'Getreidemühle', color: 'green', cost: { getreide: 1, lehm: 1 }, boost: 'getreide',
    text: 'Doppelte Ernte für Äcker daneben.', info: 'Jeder Acker direkt daneben (klassisch links und rechts, experimentell auch schräg) bringt bei seiner Ernte 2 Getreide statt 1.' },
  giesserei:  { name: 'Eisengießerei', color: 'green', cost: { erz: 1, lehm: 1 }, boost: 'erz',
    text: 'Doppelte Ernte für Gebirge daneben.', info: 'Jedes Gebirge direkt daneben (klassisch links und rechts, experimentell auch schräg) bringt bei seiner Ernte 2 Erz statt 1.' },
  flotte_holz:     fleet('holz', 'Holz'),
  flotte_lehm:     fleet('lehm', 'Lehm'),
  flotte_wolle:    fleet('wolle', 'Woll', 'Wolle'),
  flotte_getreide: fleet('getreide', 'Getreide'),
  flotte_erz:      fleet('erz', 'Erz'),
  flotte_gold:     fleet('gold', 'Gold'),
  kloster:    { name: 'Kloster', color: 'green', cost: { holz: 1, erz: 1, lehm: 1 }, hand: 1,
    text: 'Du darfst 1 Handkarte mehr halten.', info: 'Dein Handkartenlimit steigt um 1. Beim Nachziehen nimmst du dir also eine Karte mehr aus der Auslage.' },
  schmiede:   { name: 'Schmiede', color: 'green', cost: { erz: 2, holz: 1 }, smith: true,
    text: 'Jeder Ritter zählt 1 Stärke mehr.', info: 'Jeder deiner Ritter zählt 1 Stärkepunkt mehr. Das hilft bei der Rittermacht, beim Konflikt und gegen den Drachen.' },

  till:     knight('Knappe Till', { erz: 1 }, 1, 1, 'Ein junger Knappe mit großem Mut.'),
  hilde:    knight('Ritterin Hilde', { getreide: 1, erz: 1 }, 1, 2, 'Hilde reitet geschickt bei jedem Turnier.'),
  bertold:  knight('Ritter Bertold', { erz: 1, getreide: 1 }, 2, 1, 'Bertold ist schnell zur Stelle.'),
  walburga: knight('Ritterin Walburga', { wolle: 1, getreide: 1, erz: 1 }, 3, 1, 'Walburga kämpft mit der Kraft eines Bären.'),
  gunter:   knight('Ritter Gunter', { wolle: 1, getreide: 1, erz: 2 }, 3, 2, 'Gunter ist stark und erfahren.'),
  rosamund: knight('Ritterin Rosamund', { wolle: 1, getreide: 2, erz: 2 }, 1, 5, 'Rosamund ist der Liebling jedes Turniers.'),
  eckhard:  knight('Ritter Eckhard', { wolle: 2, getreide: 2, erz: 2 }, 5, 2, 'Eckhard trägt die schwerste Rüstung im Tal.'),
  brandolf: knight('Recke Brandolf', { wolle: 3, getreide: 2, erz: 2 }, 7, 1, 'Der mächtigste Recke weit und breit.'),

  // ---------- Rote Ausbauten (nur an einer Stadt) ----------
  badhaus:    { name: 'Badhaus', color: 'red', cost: { lehm: 2, erz: 1, wolle: 1 }, vp: 1, plague: 'city',
    text: '1 Siegpunkt. Schützt Land an dieser Stadt vor der Seuche.', info: 'Zählt 1 Siegpunkt. Die 4 Landschaften rund um diese Stadt verlieren bei einer Seuche nichts.' },
  bibliothek: { name: 'Bibliothek', color: 'red', cost: { holz: 2, erz: 2, lehm: 1 }, vp: 1, hand: 1,
    text: '1 Siegpunkt. 1 Handkarte mehr.', info: 'Zählt 1 Siegpunkt, und dein Handkartenlimit steigt um 1.' },
  denkmal:    { name: 'Königsstatue', color: 'red', cost: { erz: 3, lehm: 3, getreide: 3 }, vp: 2,
    text: '2 Siegpunkte.', info: 'Ein riesiges goldenes Standbild des Königs. Zählt 2 Siegpunkte.' },
  hafen:      { name: 'Hafen', color: 'red', cost: { wolle: 1, erz: 1, lehm: 1 }, trade: 1, harbor: true,
    text: '1 Handelspunkt. Jede Flotte zählt 1 mehr.', info: 'Zählt 1 Handelspunkt. Jede deiner Handelsflotten zählt 1 Handelspunkt mehr.' },
  handelshaus:{ name: 'Handelskontor', color: 'red', cost: { wolle: 2, getreide: 1, lehm: 1 }, trade: 3,
    text: '3 Handelspunkte.', info: 'Zählt 3 Handelspunkte. Wer die meisten Handelspunkte hat (mindestens 3), hat die Handelsmacht.' },
  zunft:      { name: 'Händlerzunft', color: 'red', cost: { lehm: 2, wolle: 3, getreide: 1 }, trade: 4,
    text: '4 Handelspunkte.', info: 'Zählt 4 Handelspunkte. Wer die meisten Handelspunkte hat (mindestens 3), hat die Handelsmacht.' },
  kirche:     { name: 'Kirche', color: 'red', cost: { erz: 2, getreide: 2, lehm: 1 }, vp: 1, church: true,
    text: '1 Siegpunkt. Schützt Ritter und Flotten dieser Stadt.', info: 'Zählt 1 Siegpunkt. Ritter und Handelsflotten an dieser Stadt sind beim Bürgerkrieg sicher.' },
  markt:      { name: 'Markt', color: 'red', cost: { wolle: 1, getreide: 1 }, trade: 2,
    text: '2 Handelspunkte.', info: 'Zählt 2 Handelspunkte. Wer die meisten Handelspunkte hat (mindestens 3), hat die Handelsmacht.' },
  muenze:     { name: 'Münzgießerei', color: 'red', cost: { holz: 2, erz: 2, lehm: 2 }, trade: 1, mint: true,
    text: '1 Handelspunkt. Tausche Gold 1:1.', info: 'Zählt 1 Handelspunkt. Beim Handel mit der Bank bekommst du für 1 Gold einen beliebigen Rohstoff.' },
  rathaus:    { name: 'Rathaus', color: 'red', cost: { wolle: 2, erz: 2, lehm: 1 }, vp: 1, townhall: true,
    text: '1 Siegpunkt. Stapel durchsuchen kostet 1 weniger.', info: 'Zählt 1 Siegpunkt. Wenn du beim Nachziehen den Stapel durchsuchst und dir eine Karte aussuchst, zahlst du 1 Rohstoff weniger.' },
  wasser:     { name: 'Wasserversorgung', color: 'red', cost: { erz: 2, holz: 2, lehm: 2 }, vp: 1, plague: 'all', water: true,
    text: '1 Siegpunkt. Schützt vor der Seuche.', info: 'Zählt 1 Siegpunkt. Bei einer Seuche verliert keine deiner Landschaften etwas.' },

  // ---------- Violette Burg-Ausbauten (nur an einer Burg, Baustein „Burgen“) ----------
  bergfried:  { name: 'Bergfried', color: 'violet', cost: { lehm: 2, erz: 1 }, vp: 1,
    text: '1 Siegpunkt.', info: 'Der hohe Hauptturm der Burg. Zählt 1 Siegpunkt.' },
  thronsaal:  { name: 'Thronsaal', color: 'violet', cost: { gold: 2, wolle: 1 }, vp: 1, hand: 1,
    text: '1 Siegpunkt. 1 Handkarte mehr.', info: 'Ein prächtiger Saal mit Thron und Teppichen. Zählt 1 Siegpunkt, und dein Handkartenlimit steigt um 1.' },
  burggraben: { name: 'Burggraben', color: 'violet', cost: { lehm: 2, holz: 1 }, moat: true,
    text: 'Schutz vor Konflikt und Schwarzem Ritter.', info: 'Ein tiefer Wassergraben mit Zugbrücke. Bei einem Konflikt und gegen den Schwarzen Ritter verlierst du nichts.' },
  turnierplatz:{ name: 'Turnierplatz', color: 'violet', cost: { holz: 1, wolle: 1, getreide: 1 }, tourney: 2,
    text: 'Turnier 2.', info: 'Ein Platz mit Schranken und Tribüne. Zählt 2 Turnierpunkte beim Ritterturnier.' },
  burgkueche: { name: 'Burgküche', color: 'violet', cost: { getreide: 1, holz: 1 }, kitchen: true,
    text: 'Äcker daneben ernten auch im Winter.', info: 'Die Burgküche hält Vorräte und Saatgut warm: Mit Jahreszeiten ernten die Äcker direkt daneben (auch schräg) auch im Winter.' },

  // ---------- Gelbe Aktionskarten (kostenlos, einmal ausspielen) ----------
  alchimist:  { name: 'Alchimist', color: 'yellow', action: 'stars', cost: {},
    text: 'Du bestimmst deine nächste Ernte.',
    info: 'Tippe eine deiner Landschaften. Zu Beginn deines nächsten Zugs erntet ihre Zahl statt eines Wurfs (auch beim Gegner).' },
  bischof:    { name: 'Bischof', color: 'yellow', action: 'bishop', cost: {}, guard: 'bishop',
    text: 'Hilft gegen Raubzug und Feuerteufel.',
    info: 'Spielt dein Gegner Raubzug oder Feuerteufel gegen dich, setzt du den Bischof von selbst ein: Dann verliert dein Gegner nicht nur bei einer 6, sondern auch bei 3, 4 und 5.' },
  feuerteufel:{ name: 'Feuerteufel', color: 'yellow', action: 'fire', cost: {},
    text: 'Würfeln: Gegner nimmt ein Gebäude zurück.',
    info: 'Du würfelst. Bei 1 bis 5 muss dein Gegner ein Gebäude deiner Wahl zurück auf die Hand nehmen. Bei einer 6 nimmst du ein Gebäude seiner Wahl zurück. (Gebäude sind alle Ausbauten außer Rittern und Handelsflotten.)' },
  haendler:   { name: 'Händler', color: 'yellow', action: 'trader', cost: {},
    text: 'Nimm 2 Rohstoffe, gib 1 zurück.', info: 'Du nimmst deinem Gegner 2 Rohstoffe deiner Wahl weg und gibst ihm dafür 1 beliebigen deiner Rohstoffe.' },
  karawane:   { name: 'Karawane', color: 'yellow', action: 'swap', cost: {},
    text: 'Tausche 2 Rohstoffe gegen 2 andere.', info: 'Du gibst 2 deiner Rohstoffe ab und nimmst dir dafür 2 beliebige andere.' },
  kraeuterhexe:{ name: 'Kräuterhexe', color: 'yellow', action: 'herbs', cost: {}, guard: 'herbs',
    text: 'Hilft gegen den Schwarzen Ritter.', info: 'Spielt dein Gegner den Schwarzen Ritter gegen dich, setzt du die Kräuterhexe von selbst ein: Dann verliert dein Gegner nicht nur bei einer 6, sondern auch bei 3, 4 und 5.' },
  kundschafter:{ name: 'Kundschafter', color: 'yellow', action: 'scout', cost: {},
    text: 'Du wählst deine nächsten 2 Landschaften.',
    info: 'Wenn du das nächste Mal eine Siedlung baust, suchst du dir die beiden neuen Landschaften selbst aus dem Stapel aus.' },
  raubzug:    { name: 'Raubzug', color: 'yellow', action: 'raid', cost: {},
    text: 'Würfeln: 2 Rohstoffe stehlen.',
    info: 'Du würfelst. Bei 1 bis 5 nimmst du deinem Gegner 2 Rohstoffe deiner Wahl weg. Bei einer 6 nimmt er dir 2 Rohstoffe seiner Wahl weg.' },
  schwarzritter:{ name: 'Schwarzer Ritter', color: 'yellow', action: 'duel', cost: {},
    text: 'Würfeln: Gegner nimmt einen Ritter zurück.',
    info: 'Du würfelst. Bei 1 bis 5 muss dein Gegner einen Ritter deiner Wahl zurück auf die Hand nehmen. Bei einer 6 nimmst du einen Ritter seiner Wahl zurück.' },
  spion:      { name: 'Spion', color: 'yellow', action: 'spy', cost: {},
    text: 'Nimm dir eine Karte des Gegners.', info: 'Du siehst die Handkarten deines Gegners und nimmst dir einen Ritter, eine Handelsflotte oder eine Aktionskarte davon. Du kannst sie sofort einsetzen.' },
};

// Stapel der Basis-Version (wie in der Kartenliste)
const COUNT = {
  lager: 3, giesserei: 1, saegewerk: 1, ziegelei: 1, weberei: 1, muehle: 1,
  flotte_holz: 1, flotte_lehm: 1, flotte_wolle: 1, flotte_getreide: 1, flotte_erz: 1, flotte_gold: 1,
  kloster: 2, schmiede: 1,
  till: 1, hilde: 1, bertold: 1, walburga: 1, gunter: 1, rosamund: 1, eckhard: 1, brandolf: 1,
  badhaus: 2, bibliothek: 2, denkmal: 1, hafen: 1, handelshaus: 1, zunft: 1, kirche: 2, markt: 1, muenze: 1, rathaus: 2, wasser: 2,
  alchimist: 2, bischof: 2, feuerteufel: 2, haendler: 2, karawane: 1, kraeuterhexe: 2, kundschafter: 2, raubzug: 1, schwarzritter: 3, spion: 3,
};
export const DECK = Object.entries(COUNT).flatMap(([id, n]) => Array(n).fill(id));
// Burg-Ausbauten: kommen mit dem Baustein „Burgen“ dazu (je 2)
export const CASTLE_DECK = ['bergfried', 'thronsaal', 'burggraben', 'turnierplatz', 'burgkueche'].flatMap(id => [id, id]);

// Ereigniskarten (kommen beim Ereignis „Ereigniskarte“ dran)
export const EVENTS = {
  baumeister:   { title: 'Der Baumeister kommt', icon: 'hammer', text: 'Jeder darf sich eine beliebige Karte aus dem Stapel aussuchen und gibt dafür eine Handkarte zurück.' },
  buergerkrieg: { title: 'Bürgerkrieg', icon: 'kampf', text: 'Jeder nimmt einen Ritter oder eine Handelsflotte zurück auf die Hand. Welche, bestimmt der Gegner. Eine Kirche schützt die Karten an ihrer Stadt.' },
  ertrag:       { title: 'Ertragreiches Jahr', icon: 'getreide', text: 'Jede Landschaft bekommt für jedes Befestigte Lager daneben 1 Rohstoff dazu.' },
  fortschritt:  { title: 'Fortschritt', icon: 'fortschritt', text: 'Für jedes Kloster und jede Bibliothek sucht sich jeder 1 Rohstoff aus.' },
  jahreswechsel:{ title: 'Jahreswechsel', icon: 'schnee', text: 'Die Ereigniskarten werden neu gemischt.' },
  konflikt:     { title: 'Konflikt', icon: 'schwert', text: 'Wer die Rittermacht hat, sucht 2 Handkarten des Gegners aus. Sie kommen unter den Stapel.' },
  seuche:       { title: 'Seuche', icon: 'seuche', text: 'Jede Landschaft an einer Stadt verliert 1 Rohstoff. Badhaus und Wasserversorgung schützen.' },
};
export const EVENT_DECK = ['baumeister', 'buergerkrieg', 'ertrag', 'ertrag', 'fortschritt', 'fortschritt', 'jahreswechsel', 'konflikt', 'seuche', 'seuche'];

// Art der Karte für Überschriften und das Info-Fenster
export const COLOR_NAME = { green: 'Ausbau', red: 'Stadtausbau', violet: 'Burgausbau', yellow: 'Aktion' };
