// Kleiner MQTT-Client über WebSocket: verbinden, abonnieren, Nachrichten senden und empfangen.
// MQTT ist ein einfaches Nachrichten-Protokoll. Öffentliche, kostenlose Vermittlungsdienste („Broker“)
// leiten jede Nachricht an alle weiter, die dasselbe Thema (hier: den Raumcode) abonniert haben.
// So finden sich zwei Geräte in verschiedenen Netzen, ganz ohne eigenen Server und ohne Konto.
// Nur das Nötigste ist eingebaut (MQTT 3.1.1, Zustellung „höchstens einmal“, QoS 0);
// verlorene Nachrichten gleicht die Spiellogik aus (siehe src/net/online.js).
const enc = new TextEncoder(), dec = new TextDecoder();

function concat(...parts) {
  const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
const str = s => { const b = enc.encode(s); return concat([b.length >> 8, b.length & 255], b); };
// Paket: Kopfbyte, Länge (in 7-Bit-Stücken), Inhalt
function packet(type, body) {
  const len = [];
  let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
  return concat([type], len, body);
}
const randId = n => Array.from({ length: n }, () => 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)]).join('');

export class MqttLink {
  // url: wss://… des Brokers. onMessage(topic, text), onStatus(up)
  constructor(url, { onMessage, onStatus } = {}) {
    this.url = url;
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});
    this.topics = new Set();
    this.up = false;
    this.closed = false;
    this.tries = 0;
    this.pid = 1;
    this.connect();
  }

  connect() {
    if (this.closed) return;
    clearTimeout(this.retryT);
    let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch { this.retry(); return; }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.buf = new Uint8Array(0);
    this.lastRx = Date.now();
    const lost = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      clearInterval(this.pingT); clearTimeout(this.openT);
      try { ws.close(); } catch { /* egal */ }
      this.setUp(false);
      this.retry();
    };
    ws.onopen = () => {
      // CONNECT: Protokoll „MQTT“ 3.1.1, frische Sitzung, alle 30 s ein Lebenszeichen
      ws.send(packet(0x10, concat(str('MQTT'), [4, 2, 0, 30], str('kt' + randId(14)))));
    };
    ws.onmessage = e => { if (this.ws === ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = lost;
    ws.onerror = lost;
    // Kommt die Verbindung nicht zustande, neu versuchen
    this.openT = setTimeout(() => { if (!this.up) lost(); }, 9000);
    this.lost = lost;
  }

  retry() {
    if (this.closed) return;
    clearTimeout(this.retryT);
    const wait = Math.min(15000, 800 * 2 ** Math.min(this.tries++, 5));
    this.retryT = setTimeout(() => this.connect(), wait);
  }

  // Sofort neu verbinden (z. B. wenn die App auf dem iPad wieder nach vorne kommt)
  kick() {
    if (this.closed) return;
    if (this.ws && this.up && Date.now() - this.lastRx < 20000) return;
    if (this.ws) this.lost?.();
    this.tries = 0;
    this.connect();
  }

  setUp(v) {
    if (this.up === v) return;
    this.up = v;
    this.onStatus(v);
  }

  feed(chunk) {
    this.lastRx = Date.now();
    let b = this.buf.length ? concat(this.buf, chunk) : chunk;
    for (;;) {
      if (b.length < 2) break;
      let len = 0, mul = 1, i = 1, done = false;
      for (; i < b.length && i <= 4; i++) {
        len += (b[i] & 127) * mul; mul *= 128;
        if (!(b[i] & 128)) { done = true; i++; break; }
      }
      if (!done || b.length < i + len) break;
      this.handle(b[0], b.subarray(i, i + len));
      b = b.subarray(i + len);
    }
    this.buf = b.slice();
  }

  handle(type, body) {
    const kind = type >> 4;
    if (kind === 2) { // CONNACK
      if (body[1] !== 0) { this.lost?.(); return; }
      clearTimeout(this.openT);
      this.tries = 0;
      for (const t of this.topics) this.sendSub(t);
      clearInterval(this.pingT);
      this.pingT = setInterval(() => {
        if (Date.now() - this.lastRx > 45000) { this.lost?.(); return; }
        this.raw(new Uint8Array([0xc0, 0]));
      }, 15000);
      this.setUp(true);
    } else if (kind === 3) { // PUBLISH
      const qos = (type >> 1) & 3, tl = (body[0] << 8) | body[1];
      const topic = dec.decode(body.subarray(2, 2 + tl));
      const payload = dec.decode(body.subarray(2 + tl + (qos ? 2 : 0)));
      try { this.onMessage(topic, payload); } catch (e) { console.error(e); }
    }
    // SUBACK (9) und PINGRESP (13) brauchen keine Antwort
  }

  raw(bytes) {
    try { if (this.ws && this.ws.readyState === 1) { this.ws.send(bytes); return true; } } catch { /* egal */ }
    return false;
  }

  sendSub(topic) {
    const id = this.pid = (this.pid % 65000) + 1;
    this.raw(packet(0x82, concat([id >> 8, id & 255], str(topic), [0])));
  }

  subscribe(topic) {
    this.topics.add(topic);
    if (this.up) this.sendSub(topic);
  }

  publish(topic, text) {
    if (!this.up) return false;
    return this.raw(packet(0x30, concat(str(topic), enc.encode(text))));
  }

  close() {
    this.closed = true;
    clearTimeout(this.retryT); clearTimeout(this.openT); clearInterval(this.pingT);
    if (this.ws) {
      this.raw(new Uint8Array([0xe0, 0]));
      const ws = this.ws;
      this.ws = null;
      try { ws.close(); } catch { /* egal */ }
    }
    this.setUp(false);
  }
}
