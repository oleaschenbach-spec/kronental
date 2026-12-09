// Online-Raum: zwei Geräte finden sich über einen Raumcode.
// Beide verbinden sich mit denselben öffentlichen MQTT-Vermittlungsdiensten (siehe mqtt.js) und
// abonnieren das Thema „kronental/v1/<Raumcode>“. Was ein Gerät dorthin schickt, bekommt das andere.
// Wir nutzen zwei Dienste gleichzeitig: Fällt einer aus, läuft es über den anderen weiter.
import { MqttLink } from './mqtt.js';
import { storeKey } from '../settings.js';

export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const PREFIX = 'kronental/v1/';

// Raumcode: 4 Buchstaben ohne I und O (leicht vorzulesen, keine Verwechslung mit 1 und 0)
export const CODE_LEN = 4;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const makeCode = () => Array.from({ length: CODE_LEN }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').replace(/I/g, 'J').replace(/O/g, 'Q').slice(0, CODE_LEN);

const rand = n => Array.from({ length: n }, () => 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)]).join('');
// Jedes Gerät hat eine feste, zufällige Kennung (bleibt im Browser-Speicher)
export function deviceId() {
  const k = storeKey('kronental.netid');
  try {
    let id = localStorage.getItem(k);
    if (!id) { id = 'd' + rand(12); localStorage.setItem(k, id); }
    return id;
  } catch {
    return (deviceId.tmp ||= 'd' + rand(12));
  }
}

export class Room {
  // onMessage(nachricht) für alles, was das andere Gerät schickt; onLink(verbunden) bei Änderung der Verbindung
  constructor(code, { onMessage, onLink }) {
    this.code = code;
    this.id = deviceId();
    this.sid = rand(6); // diese Sitzung (doppelte Nachrichten über beide Dienste erkennen)
    this.n = 0;
    this.seen = new Set();
    this.topic = PREFIX + code;
    this.onMessage = onMessage;
    this.links = BROKERS.map(u => new MqttLink(u, {
      onMessage: (t, text) => this.rx(text),
      onStatus: () => onLink?.(this.up),
    }));
    this.links.forEach(l => l.subscribe(this.topic));
  }
  get up() { return this.links.some(l => l.up); }

  send(t, data = {}) {
    const msg = JSON.stringify({ ...data, t, from: this.id, s: this.sid, k: ++this.n });
    let ok = false;
    for (const l of this.links) ok = l.publish(this.topic, msg) || ok;
    return ok;
  }

  rx(text) {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object' || m.from === this.id || typeof m.t !== 'string') return;
    // Dieselbe Nachricht kommt über beide Dienste: nur einmal verarbeiten
    const k = `${m.s}:${m.k}`;
    if (this.seen.has(k)) return;
    this.seen.add(k);
    if (this.seen.size > 400) this.seen = new Set([...this.seen].slice(-200));
    this.onMessage(m);
  }

  kick() { this.links.forEach(l => l.kick()); }
  close() { this.links.forEach(l => l.close()); }
}
