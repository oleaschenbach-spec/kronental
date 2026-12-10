// Online-Partie zwischen zwei Geräten (Gastgeber = Spieler 1, Gast = Spieler 2).
//
// So funktioniert der Abgleich:
// - Die Spielregeln laufen unverändert in src/logic/game.js. Es rechnet immer nur das Gerät, dessen
//   Spieler gerade am Zug ist („owner“). Das andere Gerät schaut zu und ändert nichts.
// - Nach jeder Änderung schickt der Spieler am Zug den ganzen Spielstand (nur wenige KB) mit einer
//   laufenden Nummer (g.online.seq). Am Zugende geht der Spielstand mit dem neuen Spieler am Zug hinüber,
//   ab dann rechnet dessen Gerät.
// - Beide Geräte melden sich alle 3 Sekunden mit ihrer Nummer. Hat eins einen älteren Stand (z. B. nach
//   einem Verbindungsabbruch), schickt das andere seinen neueren. So geht nach einer Unterbrechung
//   nichts verloren, und der Spieler am Zug kann sogar ohne Verbindung weiterspielen.
// - Beide Geräte speichern die Partie (Platz 'online'). Beim Fortsetzen wartet das Gerät erst auf den
//   Abgleich mit dem anderen, bevor gespielt wird.
// - Der Gastgeber nimmt den Gast auf und beginnt die Partie. Ist das Gast-Gerät länger weg, darf ein
//   neues Gerät mit demselben Code seinen Platz übernehmen.
import { Room, makeCode, deviceId } from './online.js';

const PING = 3000;  // so oft melden sich die Geräte
const LOST = 10000; // so lange ohne Nachricht gilt die Verbindung als unterbrochen
const TAKEOVER = 20000; // so lange weg, dann darf ein neues Gerät den Platz des Gasts übernehmen
const rand = n => Array.from({ length: n }, () => 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)]).join('');
export const newGid = () => 'g' + rand(8);
export const cleanName = s => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12);

export class NetPlay {
  // role: 'host' oder 'guest'; code: Raumcode (Gastgeber ohne Code: neuer Raum); g: gespeicherte Partie
  constructor(app, { role, code = null, g = null }) {
    this.app = app;
    this.role = role;
    this.id = deviceId();
    this.seat = role === 'host' ? 0 : 1;
    this.game = null;
    this.peerAt = 0;        // wann zuletzt vom anderen Gerät gehört
    this.everSeen = false;  // schon einmal vom anderen Gerät gehört?
    this.synced = false;    // erst nach dem Abgleich mit dem anderen Gerät wird gespielt
    this.owner = false;     // darf dieses Gerät den Spielstand ändern (eigener Zug)?
    this.lastJson = '';
    this.lastPing = 0;
    this.lastStatus = null;
    this.since = Date.now();
    if (g) {
      this.game = g;
      this.owner = g.current === this.seat;
      this.lastJson = JSON.stringify(g);
    }
    // Neuer Raum: erst prüfen, ob der Code gerade frei ist
    this.probing = role === 'host' && !g && !code;
    this.open(code || makeCode());
    this.timer = setInterval(() => this.tick(), 1000);
  }

  open(code) {
    this.code = code;
    this.room?.close();
    this.probeSent = false;
    this.room = new Room(code, { onMessage: m => this.onMessage(m), onLink: () => this.linkChanged() });
  }

  linkChanged() {
    if (this.probing && this.room.up && !this.probeSent) {
      this.probeSent = true;
      this.room.send('probe');
      clearTimeout(this.probeT);
      this.probeT = setTimeout(() => { if (this.probing) { this.probing = false; this.app.netChanged(); } }, 1600);
    }
    if (this.room.up) this.ping();
    this.app.netChanged();
  }

  // Zustand der Verbindung für die Anzeige
  // 'offline': kein Vermittlungsdienst erreichbar; 'search': noch nie vom Mitspieler gehört;
  // 'lost': Mitspieler meldet sich nicht mehr; 'ok': alles gut
  get status() {
    if (!this.room.up) return 'offline';
    if (!this.everSeen) return 'search';
    return Date.now() - this.peerAt > LOST ? 'lost' : 'ok';
  }
  get peerName() { return this.game ? this.game.players[1 - this.seat].name : ''; }

  tick() {
    const now = Date.now();
    if (now - this.lastPing >= PING) this.ping();
    const st = this.status;
    if (st !== this.lastStatus) {
      const was = this.lastStatus;
      this.lastStatus = st;
      this.app.netChanged(st, was);
    } else if (!this.game) this.app.netChanged(); // Wartefenster vor der Partie auffrischen
  }

  ping() {
    this.lastPing = Date.now();
    if (!this.room.up || this.probing) return;
    if (this.game) this.room.send('ping', { seq: this.game.online.seq, gid: this.game.online.gid });
    else if (this.role === 'guest') this.room.send('hello', { name: cleanName(this.app.settings.names[0]) });
  }

  // App kommt auf dem iPad wieder nach vorne: sofort neu verbinden und melden
  wake() { this.room.kick(); this.ping(); }

  seen() {
    const back = this.status === 'lost';
    this.peerAt = Date.now();
    this.everSeen = true;
    if (back || this.lastStatus !== 'ok') this.tick();
  }

  onMessage(m) {
    if (m.to && m.to !== this.id) return;
    const g = this.game;
    switch (m.t) {
      case 'probe': if (this.role === 'host' && !this.probing) this.room.send('taken', { to: m.from }); return;
      case 'taken':
        // Code ist schon vergeben: einen neuen nehmen
        if (this.probing) { this.probing = true; clearTimeout(this.probeT); this.open(makeCode()); this.app.netChanged(); }
        return;
      case 'hello': if (this.role === 'host' && !this.probing) this.onHello(m); return;
      case 'full': if (this.role === 'guest' && !g) this.app.netFull(); return;
    }
    // Ab hier nur Nachrichten vom eigenen Mitspieler
    const ok = g ? m.from === g.online.ids[1 - this.seat]
      : this.role === 'guest' && m.t === 'state' && m.g?.online?.ids?.[1] === this.id;
    if (!ok) return;
    this.seen();
    if (m.t === 'state') this.onState(m.g);
    else if (m.t === 'ping') this.onPing(m);
    else if (m.t === 'answer') this.app.netAnswer(m);
    else if (m.t === 'bye') { this.peerAt = 0; this.tick(); this.app.netPeerLeft(); }
  }

  onHello(m) {
    const g = this.game, name = cleanName(m.name) || 'Gast';
    if (!g) { this.app.netCreateGame(m.from, name); return; }
    const ids = g.online.ids;
    if (m.from === ids[1]) { this.seen(); this.sendState(); return; }
    if (!this.everSeen || Date.now() - this.peerAt > TAKEOVER) {
      // Das alte Gast-Gerät ist weg: das neue übernimmt seinen Platz (mit dem Stand des Gastgebers)
      ids[1] = m.from;
      g.online.seq++;
      this.owner = g.current === this.seat;
      this.lastJson = JSON.stringify(g);
      this.seen();
      this.synced = true;
      this.sendState();
      this.app.saveNow();
      this.app.netSettle();
      return;
    }
    this.room.send('full', { to: m.from });
  }

  onState(g2) {
    if (!g2 || typeof g2 !== 'object' || !g2.online || !Array.isArray(g2.players) || g2.players.length !== 2) return;
    const g = this.game;
    const mine = g ? g.online.seq : -1, theirs = +g2.online.seq || 0;
    if (g && theirs < mine) { this.sendState(); this.markSynced(); return; }
    if (g && theirs === mine) { this.markSynced(); return; }
    this.adopt(g2);
  }

  onPing(m) {
    const g = this.game;
    if (!g) return;
    const mine = g.online.seq, theirs = +m.seq || 0;
    if (theirs < mine) { this.sendState(); this.markSynced(); }
    else if (theirs === mine) this.markSynced();
    // Hat das andere Gerät einen neueren Stand, schickt es ihn, sobald es unsere Meldung bekommt
  }

  markSynced() {
    if (this.synced) return;
    this.synced = true;
    this.app.netSettle();
  }

  // Neueren Spielstand des anderen Geräts übernehmen
  adopt(g2) {
    this.game = g2;
    this.owner = g2.current === this.seat;
    this.lastJson = JSON.stringify(g2);
    this.synced = true;
    this.app.netAdopt(g2);
    this.app.saveNow();
  }

  // Eine Partie beginnt (Gastgeber: neue Partie oder Revanche)
  start(g) {
    this.game = g;
    this.owner = g.current === this.seat;
    this.synced = true;
    this.lastJson = JSON.stringify(g);
    this.sendState();
  }

  sendState() { if (this.game) this.room.send('state', { g: this.game }); }

  // Antwort auf ein Handelsangebot des Spielers am Zug (n: Nummer des Angebots)
  answer(n, yes) { this.room.send('answer', { n, yes: !!yes }); }

  // Nach jeder Änderung im eigenen Zug: Spielstand an das andere Gerät schicken
  sync() {
    const g = this.game;
    if (!g || !this.owner || g !== this.app.g) return;
    const json = JSON.stringify(g);
    if (json === this.lastJson) return;
    g.online.seq++;
    this.lastJson = JSON.stringify(g);
    this.sendState();
    // Zug beendet: ab jetzt rechnet das andere Gerät
    if (g.current !== this.seat) this.owner = false;
    this.app.saveNow();
  }

  // Raum verlassen (die Partie bleibt auf beiden Geräten gespeichert)
  leave() {
    clearInterval(this.timer);
    clearTimeout(this.probeT);
    if (this.room.up && (this.game || this.role === 'host')) this.room.send('bye');
    this.room.close();
  }
}
