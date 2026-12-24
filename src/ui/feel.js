// Spielgefühl der Oberfläche: Anzeige gezielt anpassen (statt neu erzeugen), Knöpfe, die federn,
// Zahlen, die hüpfen, und Dinge, die über den Bildschirm fliegen.
// Bewegt werden nur „translate“, „scale“ und „opacity“: das schafft das iPad ohne Neuberechnen der Seite.

const still = matchMedia('(prefers-reduced-motion: reduce)');
// Wer am Gerät „Bewegung reduzieren“ eingestellt hat, bekommt eine ruhige Oberfläche
export const calm = () => still.matches;

export const SPRING = 'cubic-bezier(.3,1.7,.5,1)', OUT = 'cubic-bezier(.2,.8,.3,1)';

// Kurze Bewegung an einem Element (tut nichts, wenn es fehlt oder Ruhe gewünscht ist)
export function move(el, frames, ms, easing = OUT, o = {}) {
  if (!el || !el.animate || calm()) return null;
  return el.animate(frames, { duration: ms, easing, ...o });
}

// ---------- Anzeige anpassen ----------
// Setzt den Inhalt eines Elements. Was gleich geblieben ist, bleibt als Element stehen: keine flackernden Bilder,
// und CSS-Übergänge funktionieren (Karte hebt sich, Balken wächst). data-key hält Karten auch beim Umsortieren fest.
const tpl = document.createElement('template'), known = new WeakMap();
export function morph(el, html) {
  if (known.get(el) === html) return false;
  known.set(el, html);
  tpl.innerHTML = html;
  sync(el, tpl.content);
  tpl.innerHTML = '';
  return true;
}
// Inhalt wurde anders gesetzt: beim nächsten Mal wieder vergleichen
export const forget = el => known.delete(el);

const keyOf = n => (n.nodeType === 1 ? n.dataset.key : undefined);
function sync(a, b) {
  let keys = null;
  for (const n of a.children) if (n.dataset.key) (keys ||= new Map()).set(n.dataset.key, n);
  let cur = a.firstChild;
  for (let n = b.firstChild; n;) {
    const next = n.nextSibling, k = keyOf(n);
    let hit = null;
    if (k) {
      hit = keys?.get(k) || null;
      if (hit) { keys.delete(k); if (hit === cur) cur = cur.nextSibling; else a.insertBefore(hit, cur); }
    } else if (cur && !keyOf(cur) && cur.nodeType === n.nodeType && cur.nodeName === n.nodeName) { hit = cur; cur = cur.nextSibling; }
    if (hit) patch(hit, n); else a.insertBefore(n, cur);
    n = next;
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
}
function patch(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.isEqualNode(b)) return;
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  if (a.nodeName === 'INPUT') { if (document.activeElement !== a && b.hasAttribute('value')) a.value = b.getAttribute('value'); return; }
  sync(a, b);
}

// Leiste mit Zahlen anpassen: Geänderte Zahlen hüpfen, größere Sprünge zählen hoch
export function morphNumbers(el, html) {
  const num = b => (/^\d[\d.]*$/.test(b.textContent) ? +b.textContent.replace(/\./g, '') : null);
  const before = new Map([...el.querySelectorAll('b')].map(b => [b, num(b)]));
  if (!morph(el, html)) return;
  for (const b of el.querySelectorAll('b')) {
    const was = before.get(b), now = num(b);
    if (was === undefined || was === null || now === null || was === now) continue;
    bump(b, now > was);
    if (Math.abs(now - was) > 3) count(b, was, now);
  }
}
export function bump(el, up = true) {
  move(el, [{ scale: 1 }, { scale: up ? 1.55 : 0.75, offset: 0.35 }, { scale: 1 }], up ? 340 : 240, 'ease-out');
}
function count(b, from, to) {
  if (calm()) return;
  const end = b.textContent, dots = end.includes('.') || to >= 1000, t0 = performance.now();
  let last = null;
  const step = t => {
    if (last !== null && b.textContent !== last) return; // inzwischen steht schon etwas Neues da
    const k = Math.min(1, Math.max(0, (t - t0) / 420)), v = Math.round(from + (to - from) * (1 - (1 - k) ** 2));
    last = b.textContent = k >= 1 ? end : dots ? v.toLocaleString('de-DE') : String(v);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- Knöpfe federn ----------
// Sofort beim Berühren, nicht erst beim Loslassen. Kleine Knöpfe geben mehr nach als große Flächen.
export function setupPress(root) {
  // iPad: Safari zeigt „gedrückt“ (:active) nur, wenn die Seite auf Berührungen hört
  document.body.addEventListener('touchstart', () => {}, { passive: true });
  let held = null;
  const free = () => {
    if (!held) return;
    const { el, a, k, t } = held;
    held = null;
    setTimeout(() => { a.cancel(); move(el, [{ scale: k }, { scale: 1 + (1 - k) * 0.45, offset: 0.5 }, { scale: 1 }], 210, 'ease-out'); }, Math.max(0, 60 - (performance.now() - t)));
  };
  root.addEventListener('pointerdown', e => {
    free();
    const el = e.target.closest('button, [data-act]');
    if (!el || el.disabled || !el.offsetWidth) return;
    const k = 1 - Math.min(0.09, 3.5 / Math.max(el.offsetWidth, el.offsetHeight)), a = move(el, [{ scale: 1 }, { scale: k }], 60, 'ease-out', { fill: 'forwards' });
    if (a) held = { el, a, k, t: performance.now() };
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, free, true);
}
// „Geht nicht“: kurz den Kopf schütteln
export function refuse(el) {
  move(el, [0, -3, 3, -2, 2, 0].map(x => ({ translate: `${x}px 0` })), 260, 'ease-in-out');
}
