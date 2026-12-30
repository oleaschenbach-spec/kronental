// Vorschau (noch nicht im Spiel): legt eine Szene aus bilder.js in das laufende Spiel (Fürstenhof) und schreibt die Erklärungen darüber.
// Aufruf in der offenen App: (await import('/tools/vorschau/oberflaeche.js')).zeige(1)
import { BILDER, KASTEN, KW, KH } from './bilder.js';
import { px, sprite, wareIcon, PAL } from './szene.js';
import { plankBtn, ic, img } from '../../src/ui/hud.js';

const bild = (w, h, f) => img(sprite(w, h, f).toDataURL());
const SPATEN = () => bild(11, 11, o => { for (let i = 0; i < 5; i++) px(o, '#9a5e34', 8 - i, 1 + i, 2, 1); px(o, '#9a5e34', 7, 1, 3, 1); px(o, '#c8ccd8', 1, 5, 4, 4); px(o, '#eef0f6', 1, 5, 2, 3); px(o, '#c8ccd8', 1, 9, 2, 1); px(o, '#c8ccd8', 5, 6, 1, 1); });
const ERDE = () => bild(11, 11, o => { for (let i = 0; i < 5; i++) px(o, i < 2 ? '#c88850' : '#8e5a34', 5 - i, 4 + i, i * 2 + 1, 1); px(o, '#74b84a', 1, 9, 9, 1); px(o, '#9ad86c', 2, 9, 3, 1); });
const STEG = () => bild(11, 11, o => { for (let i = 0; i < 4; i++) px(o, i % 2 ? '#c08548' : '#e6b072', 1 + i * 2, 2, 2, 6); for (const x of [1, 7]) px(o, '#6e4422', x, 8, 2, 2); });
const BRUECKE = () => bild(11, 11, o => { px(o, '#3e8ad0', 1, 7, 9, 3); px(o, '#80d0f4', 2, 8, 3, 1); for (let i = 0; i < 9; i++) px(o, i % 2 ? '#c08548' : '#e6b072', 1 + i, 4 - Math.round(Math.sin(i / 8 * Math.PI) * 2), 1, 3); for (const x of [1, 9]) px(o, '#6e4422', x, 3, 1, 5); });
const w = n => ic(n), knopf = (b, t, art = 'wood', seed = 3) => plankBtn('', b, 26, art, t, seed, 'big');

const CSS = `
#dialog, #toast, .toast, #hofleft, #hofsleep, #hofpanel, #hofpill, #floats, .fly { display: none !important; }
#vs { position: absolute; inset: 0; pointer-events: none; font-family: var(--font, 'Crownlet Lese'); color: var(--ink); z-index: 5; }
#vs img { display: inline-block; vertical-align: -2px; image-rendering: pixelated; }
#vs .karte { position: absolute; background: var(--paper); border: 1px solid var(--line); border-radius: 3px; box-shadow: inset 0 0 0 1px var(--paper-hi), 0 0 0 1px var(--gold), 0 0 0 2px var(--line), 0 3px 5px rgba(30,10,30,.45); padding: 5px 8px 6px; }
#vs h1 { margin: 0; font: 600 12.5px 'Crownlet Edel'; color: var(--ink); line-height: 1.1; }
#vs p { margin: 2px 0 0; font-size: 8.5px; line-height: 1.25; }
#vs .nr { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; border-radius: 50%; background: var(--gold); border: 1px solid var(--line); box-shadow: inset 0 1px 0 #fff2bc, inset 0 -1px 0 var(--gold-lo); font: 700 9px 'Crownlet Lese'; color: var(--ongold); flex: none; }
#vs .punkt { position: absolute; transform: translate(-50%, -50%); }
#vs .punkt.gross { width: 16px; height: 16px; font-size: 11px; box-shadow: inset 0 1px 0 #fff2bc, inset 0 -1px 0 var(--gold-lo), 0 2px 3px rgba(30,10,30,.5); }
#vs .schild { position: absolute; background: var(--wood); color: var(--on); border: 1px solid var(--line); border-radius: 3px; box-shadow: inset 0 0 0 1px var(--wood-hi), 0 2px 4px rgba(30,10,30,.45); padding: 3px 6px 4px; font-size: 8.5px; font-weight: 600; text-shadow: var(--ts); white-space: nowrap; line-height: 1.2; }
#vs .schild small { display: block; font-size: 7.5px; font-weight: 400; color: var(--on2); }
#vs .schritte { display: flex; gap: 8px; margin-top: 4px; }
#vs .schritte > div { flex: 1; display: flex; gap: 4px; font-size: 8.2px; line-height: 1.22; }
#vs .schritte b { display: block; }
#vs .knoepfe { position: absolute; right: 8px; bottom: 8px; display: flex; gap: 4px; }
#vs .knoepfe .pbtn { justify-content: center; gap: 4px; }
`;
const punkt = (n, x, y) => `<span class="nr punkt gross" style="left:${x}px;top:${y}px">${n}</span>`;
const schild = (x, y, t, k = '') => `<div class="schild" style="left:${x}px;top:${y}px">${t}${k ? `<small>${k}</small>` : ''}</div>`;
const schritt = (n, t, k) => `<div><span class="nr">${n}</span><span><b>${t}</b>${k}</span></div>`;

const TEXT = {
  1: () => `<div class="karte" style="left:8px;bottom:42px;width:150px"><h1>Mehr Platz im Tal</h1><p>Zwischen allen Häusern liegt Wiese, der Fluss läuft bis ans Meer.</p></div>`,
  2: () => {
    const T = [['Heute', 'fast so groß wie das Haus, ein Auge'], ['A · Klein und knuffig', 'zwei Augen, helle Farben, passt zum Haus'], ['B · Schlank', 'lange Beine, eher realistisch'], ['C · Große Köpfe', 'viel Gesicht, wie Sammelfiguren']];
    return `<div style="position:absolute;left:12px;right:12px;top:8px;color:var(--on);text-shadow:var(--ts)"><h1 style="color:var(--gold);font-size:15px">Welche Leute gefallen dir?</h1><p style="font-size:9px">Gleiches Haus, gleicher Weg, gleiche Berufe. So groß sind sie im Vergleich.</p></div>`
      + T.map(([a, b], i) => schild(KASTEN[i][0] * 2 + 5, KASTEN[i][1] * 2 + 5, a, b)).join('');
  },
  3: () => schild(262, 118, `${SPATEN()} 4 Felder`, `kostet 40 ${w('taler')} und 1 Tag`)
    + `<div class="karte" style="left:8px;bottom:9px;width:172px"><h1>Fluss graben</h1><p>Mit dem Finger vom Fluss aus ziehen. Häuser am Wasser bekommen von selbst einen Steg.</p></div>`
    + `<div class="knoepfe">${knopf(68, `${SPATEN()}<span>Graben</span>`, 'royal')}${knopf(80, `${ERDE()}<span>Zuschütten</span>`)}${knopf(66, `${BRUECKE()}<span>Brücke</span>`)}${knopf(56, '<span>Fertig</span>')}</div>`,
  4: () => punkt(1, 72, 128) + punkt(2, 181, 142) + punkt(3, 304, 256) + punkt(4, 433, 126)
    + `<div class="karte" style="left:8px;right:8px;bottom:9px"><h1>Die Waren fahren von selbst</h1><div class="schritte">${schritt(1, `Holz ${w('holz')}`, 'landet am Steg und fährt los.')}${schritt(2, `Bretter ${w('bretter')}`, 'Das Sägewerk nimmt Holz und schickt Bretter weiter.')}${schritt(3, `Möbel ${w('moebel')}`, 'Die Tischlerei holt sich die Bretter.')}${schritt(4, `Lager ${w('lager')}`, 'Fertig, ganz ohne Träger.')}</div></div>`,
  5: () => punkt(1, 205, 196) + punkt(2, 117, 176) + punkt(3, 478, 172)
    + `<div class="karte" style="left:8px;right:8px;bottom:9px"><h1>Später: ein ganzes Flussnetz</h1><div class="schritte">${schritt(1, 'Weiche', `Du stellst ein, was wohin fährt, z. B. ${w('bretter')} hoch und ${w('getreide')} runter.`)}${schritt(2, 'Wasserrad', 'Sägewerk und Mühle am Fluss arbeiten schneller.')}${schritt(3, 'Hafen', 'Was am Meer ankommt, verkauft das Schiff.')}</div></div>`,
};
const UHR = { 1: 330, 3: 250, 4: 420, 5: 880 };

export function zeige(n) {
  const app = window.kronental, B = BILDER[n], s = B.szene(), fertig = s.malen ? s.malen(B.licht ?? null) : s;
  if (app.hof.h && UHR[n]) { app.hof.h.clock = UHR[n]; app.hof.updateBar?.(); }
  document.getElementById('vs')?.remove(); document.getElementById('vscss')?.remove();
  document.head.insertAdjacentHTML('beforeend', `<style id="vscss">${CSS}${n === 2 ? '#hofui { display: none; }' : ''}${n > 2 ? '#hofbtns { display: none !important; }' : ''}</style>`);
  document.getElementById('ui').insertAdjacentHTML('beforeend', `<div id="vs">${TEXT[n]()}</div>`);
  app.present = function () { const c = this.vctx; c.imageSmoothingEnabled = false; c.drawImage(fertig, 0, 0, fertig.width * B.s, fertig.height * B.s); };
  app.moved = true;
}
