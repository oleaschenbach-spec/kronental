// Alle Handkarten.
// color: 'green' = Ausbau an Siedlung oder Stadt, 'red' = Ausbau nur an einer Stadt,
//        'yellow' = Aktionskarte: einmal ausspielen, danach kommt sie zurück unter einen Stapel.
// boost: verdoppelt den Ertrag angrenzender Landschaften dieses Rohstoffs.
// Kosten (Dezember 2026, mit der Simulation abgestimmt): Verdoppler und Ritter kosten 2–3 Rohstoffe,
// Siegpunkt-Ausbauten 4 und sind nur an Städten möglich. Gold wird vor allem für rote und gelbe Karten gebraucht.

export const CARDS = {
  saegewerk:   { name: 'Sägewerk',        color: 'green', cost: { lehm: 1, erz: 1, wolle: 1 },     boost: 'holz',     text: 'Doppelte Ernte für Wälder daneben.' },
  ziegelei:    { name: 'Ziegelei',        color: 'green', cost: { holz: 1, erz: 1, wolle: 1 },     boost: 'lehm',     text: 'Doppelte Ernte für Hügel daneben.' },
  weberei:     { name: 'Weberei',         color: 'green', cost: { holz: 1, lehm: 1, getreide: 1 }, boost: 'wolle',    text: 'Doppelte Ernte für Weiden daneben.' },
  muehle:      { name: 'Getreidemühle',   color: 'green', cost: { holz: 1, lehm: 1, erz: 1 },      boost: 'getreide', text: 'Doppelte Ernte für Äcker daneben.' },
  giesserei:   { name: 'Eisengießerei',   color: 'green', cost: { holz: 1, getreide: 1, gold: 1 }, boost: 'erz',      text: 'Doppelte Ernte für Gebirge daneben.' },
  kloster:     { name: 'Kloster',         color: 'green', cost: { holz: 1, lehm: 1, wolle: 1 },    hand: 1,           text: 'Du darfst 1 Handkarte mehr halten.' },
  lager:       { name: 'Befestigtes Lager', color: 'green', cost: { holz: 2, lehm: 1 },            protect: true,     text: 'Schützt Landschaften daneben vor Räubern.' },
  konrad:      { name: 'Ritter Konrad',   color: 'green', cost: { erz: 1, wolle: 1, getreide: 1 }, strength: 2, tourney: 1, text: 'Stärke 2, Turnier 1.' },
  hilde:       { name: 'Ritterin Hilde',  color: 'green', cost: { erz: 1, wolle: 1 },              strength: 1, tourney: 2, text: 'Stärke 1, Turnier 2.' },
  otto:        { name: 'Ritter Otto',     color: 'green', cost: { wolle: 1, getreide: 1 },         strength: 1, tourney: 1, text: 'Stärke 1, Turnier 1.' },
  gunter:      { name: 'Ritter Gunter',   color: 'green', cost: { erz: 2, getreide: 1 },           strength: 3, tourney: 0, text: 'Stärke 3, Turnier 0.' },
  markt:       { name: 'Markt',           color: 'red',   cost: { wolle: 1, getreide: 1 },         trade: 1,          text: '1 Handelspunkt.' },
  handelshaus: { name: 'Handelshaus',     color: 'red',   cost: { gold: 1, wolle: 1, erz: 1 },     trade: 2,          text: '2 Handelspunkte.' },
  rathaus:     { name: 'Rathaus',         color: 'red',   cost: { gold: 2, erz: 1, lehm: 1 },      vp: 1,             text: '1 Siegpunkt.' },
  kapelle:     { name: 'Kapelle',         color: 'red',   cost: { gold: 1, lehm: 1, holz: 1, wolle: 1 }, vp: 1,       text: '1 Siegpunkt.' },

  sterndeuterin: { name: 'Sterndeuterin', color: 'yellow', action: 'stars', cost: { gold: 1 },
    text: 'Du bestimmst die nächste Ernte.',
    info: 'Tippe eine deiner Landschaften. Am nächsten Morgen erntet sie, zusammen mit allen Landschaften, die mit ihr ernten (auch beim Gegner).' },
  haendler:    { name: 'Wanderhändler',   color: 'yellow', action: 'swap', cost: { getreide: 1 },
    text: 'Tausche 2 Rohstoffe 1:1.',
    info: 'Du tauschst zweimal einen deiner Rohstoffe gegen einen anderen deiner Wahl.' },
  goldschmied: { name: 'Goldschmied',     color: 'yellow', action: 'gold', cost: { gold: 2 },
    text: '2 Gold gegen 3 Rohstoffe deiner Wahl.',
    info: 'Du gibst 2 Gold ab und suchst dir dafür 3 Rohstoffe aus.' },
  spaeher:     { name: 'Späher',          color: 'yellow', action: 'scout', cost: { wolle: 1 },
    text: 'Du wählst deine nächsten 2 Landschaften.',
    info: 'Wenn du das nächste Mal eine Siedlung baust, suchst du dir die beiden neuen Landschaften selbst aus dem Stapel aus.' },
  spion:       { name: 'Spion',           color: 'yellow', action: 'spy', cost: { wolle: 1, gold: 1 },
    text: 'Nimm dir eine Handkarte des Gegners.',
    info: 'Du siehst die Handkarten deines Gegners und nimmst dir eine davon.' },
};

export const DECK = [
  'saegewerk', 'saegewerk', 'ziegelei', 'ziegelei', 'weberei', 'weberei',
  'muehle', 'muehle', 'giesserei', 'giesserei', 'kloster', 'kloster',
  'lager', 'lager', 'konrad', 'hilde', 'otto', 'gunter',
  'markt', 'markt', 'markt', 'handelshaus', 'rathaus', 'rathaus', 'kapelle', 'kapelle',
  'sterndeuterin', 'sterndeuterin', 'haendler', 'haendler', 'goldschmied', 'goldschmied',
  'spaeher', 'spaeher', 'spion', 'spion',
];
