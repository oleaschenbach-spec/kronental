// Lernpartie: Der Herold erklärt Schritt für Schritt, was man tun kann.
// Jeder Schritt kommt genau einmal (g.tut.done), sobald seine Bedingung erfüllt ist.
// glow: CSS-Auswahl des Teils der Oberfläche, der dabei golden leuchtet.
import * as G from '../logic/game.js';
import { iconUrl } from './uiart.js';

const ic = n => `<img class="inl" src="${iconUrl(n)}" alt="">`;
const cost = k => Object.entries(G.COST[k]).map(([r, n]) => `${n} ${ic(r)}`).join(' ');
const count = (p, t) => Object.values(p.grid).filter(c => c.type === t).length;
const act = g => g.phase === 'action';

export const COACH = [
  {
    id: 'hallo', when: act,
    pages: g => [
      { title: 'Willkommen in Crownlet!', text: `Ich bin der Herold und zeige dir in dieser Lernpartie alles Wichtige. Du spielst gegen Müllerin Grete. Wer zuerst <b>${G.winTarget(g)} Siegpunkte</b> hat, gewinnt.` },
      { title: 'Dein Fürstentum', text: 'In der Mitte liegen deine 2 Siedlungen mit einer Straße dazwischen. Rundherum sind 6 Landschaften: Wald, Hügelland, Weide, Acker, Gebirge und Goldfluss. Die goldenen Punkte zeigen, wie viele Rohstoffe auf einer Landschaft liegen (höchstens 3).' },
      { title: 'Deine Rohstoffe', text: 'Oben links siehst du, wie viele Rohstoffe du von jeder Sorte hast. Jeden Morgen ernten einige deiner Landschaften neue dazu.', glow: '#resbar' },
      { title: 'Bauen', text: `Links ist die Bauleiste. Ein heller Knopf heißt: Das kannst du dir leisten. Tippe auf einen Knopf und dann auf ein leuchtendes Feld, oder zieh ihn direkt dorthin. Probier es gleich mit einer <b>Straße</b> (${cost('road')}).`, glow: '#buildbar' },
    ],
  },
  {
    id: 'strasse', when: (g, p) => act(g) && count(p, 'road') > 1,
    pages: () => [
      { title: 'Gut gemacht!', text: `Neben einer Straße kannst du eine <b>Siedlung</b> bauen (${cost('settlement')}). Jede Siedlung bringt 1 Siegpunkt und 2 neue Landschaften, die du schräg daneben legst.` },
    ],
  },
  {
    id: 'karten', when: (g, p, T) => act(g) && (T.done.includes('strasse') || g.day >= 3),
    pages: () => [
      { title: 'Deine Handkarten', text: 'Unten liegen deine Handkarten. <b>Grüne</b> Karten baust du über oder unter eine Siedlung oder Stadt, <b>rote</b> nur an eine Stadt. <b>Gelbe</b> Aktionskarten kosten nichts: einmal ausspielen, fertig. Tippe eine Karte an, um sie zu bauen.', glow: '#hand' },
    ],
  },
  {
    id: 'ende', when: (g, p, T) => act(g) && T.done.includes('karten'),
    pages: () => [
      { title: 'Zug beenden', text: 'Kannst du nichts mehr bauen, tippe auf <b>„Zug beenden“</b>. Danach suchst du dir neue Handkarten aus.', glow: '#endturn' },
    ],
  },
  {
    id: 'auslage', when: g => g.phase === 'draw',
    pages: () => [
      { title: 'Die Auslage', text: 'Hier liegen 5 Karten offen. Tippe eine an, sie kommt auf deine Hand, bis du 3 Karten hast. Für 1 Gold gibt es 5 neue Karten, oder du durchsuchst den Stapel nach einer bestimmten Karte.', glow: '#market' },
    ],
  },
  {
    id: 'raeuber', when: (g, p, T) => act(g) && T.sawRobber,
    pages: () => [
      { title: 'Vorsicht vor Räubern', text: 'Wer beim Räuberüberfall mehr als 7 Rohstoffe hat, verliert alle Wolle und alles Gold. Gib deine Rohstoffe also lieber aus, bevor es zu viele werden. Ein <b>Befestigtes Lager</b> schützt die Landschaften daneben.' },
    ],
  },
  {
    id: 'stadt', when: (g, p) => act(g) && p.stacks.city > 0 && G.canAfford(p, G.COST.city) && G.validTargets(g, 0, { kind: 'city' }).length > 0,
    pages: () => [
      { title: 'Eine Stadt!', text: `Du kannst eine <b>Stadt</b> bauen (${cost('city')}). Aus einer Siedlung wird eine Stadt: 2 Siegpunkte statt 1 und 4 Plätze für Ausbauten. Rote Karten passen nur an Städte.`, glow: '#buildbar' },
    ],
  },
  {
    id: 'grete', when: g => act(g) && g.day >= 3,
    pages: g => [
      { title: 'Der Zug von Grete', text: `Während der Nacht war ${g.players[1].name} am Zug. Mit dem Pfeil rechts schaust du in ihr Fürstentum und siehst, was sie gebaut hat.`, glow: '#viewtab' },
      { title: 'Ein neuer Tag', text: 'Jeden Morgen gibt es ein Ereignis und eine Ernte. Die Ernte trifft beide Fürstentümer. Tippe auf die Uhr, um die Meldung noch einmal zu lesen.', glow: '#clock' },
    ],
  },
  {
    id: 'handel', when: g => act(g) && g.day >= 5,
    pages: g => [
      { title: 'Handeln', text: `Fehlt dir ein Rohstoff? Mit diesem Knopf tauschst du 3 gleiche Rohstoffe bei der Bank gegen 1 beliebigen. Du kannst auch ${g.players[1].name} einen Handel anbieten.`, glow: '#tradeBtn' },
      { title: 'Vertippt?', text: `Nach einem Bau erscheint unter dem Menü-Knopf ein runder Pfeil ${ic('zurueck')}. Damit nimmst du den letzten Schritt zurück, solange nichts Neues aufgedeckt wurde.` },
    ],
  },
  {
    id: 'info', when: g => act(g) && g.day >= 7,
    pages: () => [
      { title: 'Was kann dieses Feld?', text: 'Tippe auf ein gebautes Feld oder eine Landschaft. Ein Fenster zeigt dann, was es kann und wie viele Rohstoffe dort liegen.' },
      { title: 'Ritter und Handel', text: `Hier stehen deine Ritterstärke ${ic('schwert')} und deine Handelspunkte ${ic('handel')}. Wer mehr hat (mindestens 3), bekommt dafür je 1 Siegpunkt.`, glow: '#powers' },
    ],
  },
  {
    id: 'fertig', when: (g, p, T) => act(g) && g.day >= 9 && ['grete', 'handel', 'info'].every(id => T.done.includes(id)),
    pages: () => [
      { title: 'Jetzt kennst du alles Wichtige', text: 'Den Rest lernst du beim Spielen. Die ganzen Regeln findest du jederzeit im Menü. Viel Spaß und viel Glück gegen Grete!' },
    ],
  },
];

// Nächster fälliger Schritt (oder null)
export function nextCoach(g) {
  const T = g.tut;
  if (!T) return null;
  T.done ||= [];
  return COACH.find(s => !T.done.includes(s.id) && s.when(g, g.players[0], T)) || null;
}
