// Vergleichsseite: drei Entwürfe für die Landschaften, einzeln und im Dorf.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './landschaften.css';
import { cv, px, vnoise, bayer } from './pixel/core.js';
import * as S from './pixel/sprites.js';
import { LAND_VERSIONS, landSprite } from './pixel/lands.js';
import { World, cellArt } from './render/world.js';

const RES = ['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold'];
const NAME = { holz: 'Wald', lehm: 'Hügelland', wolle: 'Weide', getreide: 'Acker', erz: 'Gebirge', gold: 'Goldfluss' };
const OLD_KIND = { holz: 'wald', lehm: 'huegel', wolle: 'weide', getreide: 'acker', erz: 'gebirge', gold: 'gold' };

// Beispiel-Dorf für die Vorschau
const L = (res, stock) => ({ type: 'land', res, stock, num: 1 });
const B = id => ({ type: 'building', id });
const GRID = {
  '3,6': { type: 'settlement' }, '4,6': { type: 'road' }, '5,6': { type: 'city' }, '6,6': { type: 'road' }, '7,6': { type: 'settlement' },
  '5,5': { type: 'road' }, '5,4': { type: 'road' }, '5,3': { type: 'settlement' },
  '2,5': L('holz', 2), '4,5': L('getreide', 3), '2,7': L('wolle', 1), '4,7': L('lehm', 2), '6,5': L('erz', 2), '6,7': L('gold', 1),
  '8,5': L('holz', 1), '8,7': L('getreide', 2), '4,2': L('wolle', 3), '6,2': L('lehm', 0), '4,4': L('erz', 1), '6,4': L('gold', 2),
  '3,5': B('muehle'), '3,7': B('weberei'), '5,7': B('markt'), '7,5': B('konrad'), '7,7': B('lager'), '4,3': B('saegewerk'), '5,2': B('kloster'),
};

const versions = [
  ...LAND_VERSIONS.map(v => ({ key: String(v.id), title: `Entwurf ${v.id}`, name: v.name, text: v.text, art: res => landSprite(v.id, res) })),
  { key: 'alt', title: 'Alt', name: 'zum Vergleich', text: 'So sahen die Landschaften vor dem Umbau aus. Im Spiel ist jetzt Entwurf 1.', art: res => cellArt(OLD_KIND[res]) },
];

// Gras-Hintergrund wie im Spiel
function grass(w, h) {
  const [c, g] = cv(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(g, vnoise(x + 40, y, 22) + bayer(x, y) * 0.22 > 0.6 ? S.PAL.grass[0] : S.PAL.grass[1], x, y);
  return [c, g];
}

function tileCanvas(art) {
  const [c, g] = grass(40, 44);
  g.drawImage(art, 2, -12);
  c.className = 'tile';
  return c;
}

// Dorf mit dem Entwurf rendern und den Ausschnitt um das Dorf zeigen
const CROP = { x: 146, y: 60, w: 196, h: 192 };
function villageCanvas(art) {
  const off = document.createElement('canvas');
  const w = new World(off);
  w.landArt = art;
  w.resize(512, 384);
  w.setGrid(GRID);
  w.frame(0);
  const [c, g] = cv(CROP.w, CROP.h);
  g.drawImage(off, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w, CROP.h);
  c.className = 'village';
  return c;
}

const page = document.getElementById('page');
page.innerHTML = `
  <header>
    <h1>Kronental – Landschaften</h1>
    <p>Drei Entwürfe für Wald, Hügelland, Weide, Acker, Gebirge und Goldfluss. Tippe oben auf einen Entwurf.</p>
    <nav>${versions.map(v => `<button data-k="${v.key}"><b>${v.title}</b><span>${v.name}</span></button>`).join('')}<button data-k="all"><b>Alle</b><span>nebeneinander</span></button></nav>
  </header>
  <main id="view"></main>`;

const view = document.getElementById('view');
const villages = {};
const village = v => (villages[v.key] ||= villageCanvas(v.art));

function show(k) {
  page.querySelectorAll('nav button').forEach(b => b.classList.toggle('sel', b.dataset.k === k));
  view.innerHTML = '';
  if (k === 'all') {
    const row = document.createElement('div');
    row.className = 'allrow';
    for (const v of versions) {
      const box = document.createElement('div');
      box.className = 'allbox';
      box.innerHTML = `<div class="lbl"><b>${v.title}</b> ${v.name}</div>`;
      box.appendChild(village(v).cloneNode());
      box.lastChild.getContext('2d').drawImage(village(v), 0, 0);
      const tiles = document.createElement('div');
      tiles.className = 'minitiles';
      for (const r of RES) tiles.appendChild(tileCanvas(v.art(r)));
      box.appendChild(tiles);
      row.appendChild(box);
    }
    view.appendChild(row);
    return;
  }
  const v = versions.find(x => x.key === k);
  const desc = document.createElement('div');
  desc.className = 'desc';
  desc.innerHTML = `<h2>${v.title}: ${v.name}</h2><p>${v.text}</p>`;
  view.appendChild(desc);
  const tiles = document.createElement('div');
  tiles.className = 'tiles';
  for (const r of RES) {
    const f = document.createElement('figure');
    f.appendChild(tileCanvas(v.art(r)));
    f.insertAdjacentHTML('beforeend', `<figcaption>${NAME[r]}</figcaption>`);
    tiles.appendChild(f);
  }
  view.appendChild(tiles);
  const vbox = document.createElement('div');
  vbox.className = 'vbox';
  vbox.innerHTML = '<div class="lbl">Im Dorf (so groß wie auf dem iPad, etwas vergrößert)</div>';
  vbox.appendChild(village(v));
  view.appendChild(vbox);
}

page.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { show(b.dataset.k); history.replaceState(null, '', '#' + b.dataset.k); }
});
addEventListener('hashchange', () => show(location.hash.slice(1) || '1'));
show(location.hash.slice(1) || '1');
