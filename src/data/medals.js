// Erfolge (Medaillen) auf diesem Gerät. Sie werden am Ende jeder Partie geprüft und bleiben gespeichert
// (settings.js: loadRecords / saveRecords). Kein DOM, nur Prüfungen am Spielstand.
import * as G from '../logic/game.js';

export const MEDALS = [
  { id: 'erste', name: 'Erste Partie', text: 'Eine Partie bis zum Ende gespielt.' },
  { id: 'lern', name: 'Gelehrig', text: 'Die Lernpartie zu Ende gespielt.' },
  { id: 'zehn', name: 'Alter Hase', text: '10 Partien zu Ende gespielt.' },
  { id: 'grete', name: 'Mühlenmeister', text: 'Müllerin Grete besiegt.' },
  { id: 'anselm', name: 'Schlauer Kaufmann', text: 'Kaufherr Anselm besiegt.' },
  { id: 'raban', name: 'Neuer Herzog', text: 'Herzog Raban besiegt.' },
  { id: 'staedte', name: 'Städtebauer', text: '4 Städte in einer Partie.' },
  { id: 'ritter', name: 'Tafelrunde', text: 'Ritterstärke 6 in einer Partie.' },
  { id: 'handel', name: 'Handelsfürst', text: '5 Handelspunkte in einer Partie.' },
  { id: 'ernte', name: 'Volle Scheunen', text: '50 Rohstoffe in einer Partie geerntet.' },
  { id: 'feilschen', name: 'Feilscher', text: '3-mal mit dem Mitspieler gehandelt (in einer Partie).' },
  { id: 'blitz', name: 'Blitzsieg', text: 'In höchstens 18 eigenen Zügen gewonnen.' },
  { id: 'sicher', name: 'Räuberschreck', text: 'Gewonnen, ohne etwas an Räuber zu verlieren.' },
  { id: 'online', name: 'Brieftaube', text: 'Eine Online-Partie gewonnen.' },
  { id: 'gemeinsam', name: 'Hand in Hand', text: 'Gemeinsam das Tal gerettet.' },
];
export const medalById = id => MEDALS.find(m => m.id === id);

// Welche Spieler sitzen an diesem Gerät? (Gegen den Computer der Mensch, online der eigene Platz, sonst beide)
export function localSeats(g, seat = null) {
  if (seat !== null) return [seat];
  if (G.botLevel(g)) return [0];
  return [0, 1];
}

// Am Ende einer Partie: Zahlen fortschreiben und neue Medaillen finden. Gibt die neuen Medaillen zurück.
export function checkMedals(g, rec, seat = null) {
  const seats = localSeats(g, seat), got = [];
  const give = id => { if (!rec.medals[id] && !got.includes(id)) got.push(id); };
  const st = i => (g.stats && g.stats[i]) || {};
  const won = g.winner === G.TEAM_WIN || seats.includes(g.winner);
  rec.games++;
  give('erste');
  if (g.tut) give('lern');
  if (rec.games >= 10) give('zehn');
  if (g.winner === G.TEAM_WIN) give('gemeinsam');
  const lv = G.botLevel(g);
  if (lv && g.winner === 0) {
    rec.wins[lv] = (rec.wins[lv] || 0) + 1;
    give({ easy: 'grete', medium: 'anselm', hard: 'raban' }[lv]);
  }
  if (g.online && won) { rec.wins.online = (rec.wins.online || 0) + 1; give('online'); }
  for (const i of seats) {
    const p = g.players[i];
    if (Object.values(p.grid).filter(c => c.type === 'city').length >= 4) give('staedte');
    if (G.strength(p) >= 6) give('ritter');
    if (G.tradePoints(p) >= 5) give('handel');
    if ((st(i).harvest || 0) >= 50) give('ernte');
    if ((st(i).deals || 0) >= 3) give('feilschen');
    if (g.winner === i) {
      if (Math.ceil(g.day / 2) <= 18) give('blitz');
      if (!st(i).robbed) give('sicher');
    }
  }
  const now = Date.now();
  got.forEach(id => { rec.medals[id] = now; });
  return got;
}
