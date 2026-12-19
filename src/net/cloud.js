// Online-Speicher für den Fürstenhof: Anmeldung mit E-Mail und Passwort (Firebase Authentication)
// und ein Dokument pro Person (Firestore, Pfad hof/<uid>). Nur über die REST-Schnittstellen, ohne Zusatzpaket.
// Der Spielstand liegt weiter im Browser; der Online-Speicher hält nur eine Kopie, die neuere gewinnt.
import { CLOUD } from './cloudconfig.js';
import { storeKey } from '../settings.js';

const KEY = storeKey('kronental.cloud');
const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const TOKEN = 'https://securetoken.googleapis.com/v1/token';

export const cloudOn = () => !!(CLOUD.apiKey && CLOUD.projectId);

function readAcc() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
function writeAcc(a) { try { a ? localStorage.setItem(KEY, JSON.stringify(a)) : localStorage.removeItem(KEY); } catch { /* egal */ } }

// Eine Kennung für dieses Gerät, damit man weiß, ob ein Stand von woanders kommt
export function deviceId() {
  const k = storeKey('kronental.device');
  let d = localStorage.getItem(k);
  if (!d) { d = Math.random().toString(36).slice(2, 10); try { localStorage.setItem(k, d); } catch { /* egal */ } }
  return d;
}

export const account = () => readAcc();

const MSG = {
  EMAIL_EXISTS: 'Diese E-Mail hat schon ein Konto. Melde dich an.',
  EMAIL_NOT_FOUND: 'E-Mail oder Passwort stimmt nicht.',
  INVALID_PASSWORD: 'E-Mail oder Passwort stimmt nicht.',
  INVALID_LOGIN_CREDENTIALS: 'E-Mail oder Passwort stimmt nicht.',
  INVALID_EMAIL: 'Die E-Mail sieht nicht richtig aus.',
  MISSING_PASSWORD: 'Bitte ein Passwort eingeben.',
  WEAK_PASSWORD: 'Das Passwort braucht mindestens 6 Zeichen.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Zu viele Versuche. Bitte später nochmal.',
  USER_DISABLED: 'Dieses Konto ist gesperrt.',
  OPERATION_NOT_ALLOWED: 'Anmeldung mit E-Mail ist in Firebase noch nicht eingeschaltet.',
};
const errText = code => MSG[String(code).split(' ')[0].split(':')[0]] || 'Das hat nicht geklappt. Bist du online?';

async function post(url, body, form) {
  let r;
  try {
    r = await fetch(url, form
      ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('Keine Verbindung zum Internet.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(errText(j.error?.message));
  return j;
}

// Anmelden oder neues Konto. Gibt das Konto zurück oder wirft einen Fehler mit deutschem Text.
export async function signIn(email, password, create) {
  const j = await post(`${AUTH}${create ? 'signUp' : 'signInWithPassword'}?key=${CLOUD.apiKey}`, { email: email.trim(), password, returnSecureToken: true });
  const a = { email: j.email, uid: j.localId, refresh: j.refreshToken, id: j.idToken, exp: Date.now() + (Number(j.expiresIn) - 60) * 1000 };
  writeAcc(a);
  return a;
}
export function signOut() { writeAcc(null); }

async function idToken() {
  const a = readAcc();
  if (!a) return null;
  if (a.id && a.exp > Date.now()) return a;
  const j = await post(`${TOKEN}?key=${CLOUD.apiKey}`, { grant_type: 'refresh_token', refresh_token: a.refresh }, true);
  Object.assign(a, { id: j.id_token, refresh: j.refresh_token, uid: j.user_id, exp: Date.now() + (Number(j.expires_in) - 60) * 1000 });
  writeAcc(a);
  return a;
}

const docUrl = uid => `https://firestore.googleapis.com/v1/projects/${CLOUD.projectId}/databases/(default)/documents/hof/${uid}`;

// Stand aus dem Online-Speicher: { h, t, dev } oder null (noch nichts gespeichert). Wirft bei Fehlern.
export async function pull() {
  const a = await idToken();
  if (!a) return null;
  const r = await fetch(docUrl(a.uid), { headers: { Authorization: `Bearer ${a.id}` }, cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Online-Speicher nicht erreichbar.');
  const f = (await r.json()).fields || {};
  try {
    return { h: JSON.parse(f.data?.stringValue || 'null'), t: Number(f.t?.integerValue || 0), dev: f.dev?.stringValue || '' };
  } catch { return null; }
}

// Stand hochladen. keepalive: klappt auch noch, wenn die App gerade geschlossen wird.
export async function push(h, t) {
  const a = await idToken();
  if (!a) return false;
  const body = JSON.stringify({ fields: { data: { stringValue: JSON.stringify(h) }, t: { integerValue: String(t) }, dev: { stringValue: deviceId() } } });
  const r = await fetch(docUrl(a.uid), { method: 'PATCH', headers: { Authorization: `Bearer ${a.id}`, 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 });
  return r.ok;
}
