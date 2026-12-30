// Macht die Vorschaubilder zum Umbau (mehr Platz, neue Leute, Flussbau) aus dem laufenden Spiel.
// Vorher `npm run dev` starten. Aufruf: node tools/vorschau/aufnehmen.cjs <Ordner für die Bilder> [1 2 3 4 5]
// Das Spiel selbst benutzt nichts aus diesem Ordner.
const { chromium } = require('playwright');
const { readFileSync, mkdirSync } = require('fs');

const [ordner, ...wahl] = process.argv.slice(2);
if (!ordner) { console.log('Bitte einen Ordner für die Bilder angeben.'); process.exit(1); }
const nummern = wahl.length ? wahl : ['1', '2', '3', '4', '5'];

function tal(datei, tag) {
  const h = JSON.parse(readFileSync(`${__dirname}/${datei}`));
  h.day = tag; h.clock = 330; h.event = null; delete h.news;
  return h;
}

async function aufnehmen(browser, n) {
  const seite = await browser.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2 });
  seite.on('pageerror', e => { console.log(`Bild ${n}: ${e.message}`); process.exitCode = 1; });
  await seite.addInitScript(h => {
    // Ohne Verbindung zu Vite lädt die Seite nicht mitten in der Aufnahme neu
    window.WebSocket = class { addEventListener() {} close() {} send() {} };
    localStorage.setItem('kronental.hof', JSON.stringify(h));
    localStorage.setItem('kronental.hofT', String(Date.now()));
    localStorage.setItem('kronental.settings', JSON.stringify({ sound: false, music: false }));
  }, n === '5' ? tal('tal-spaet.json', 66) : tal('tal-frueh.json', 10));
  await seite.goto('http://localhost:5173');
  await seite.waitForFunction(() => window.kronental?.hof && kronental.screen === 'title');
  await seite.waitForTimeout(700);
  await seite.evaluate(() => kronental.hof.action('hofcont', {}));
  await seite.waitForFunction(() => kronental.screen === 'hof' && !kronental.busy, { timeout: 20000 });
  await seite.waitForTimeout(1500);
  await seite.evaluate(async nr => { (await import('/tools/vorschau/oberflaeche.js')).zeige(nr); }, +n);
  await seite.waitForTimeout(700);
  await seite.screenshot({ path: `${ordner}/vorschau-${n}.png` });
}

(async () => {
  mkdirSync(ordner, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(nummern.map(n => aufnehmen(browser, n)));
  await browser.close();
})().catch(e => { console.log(e.message); process.exit(1); });
