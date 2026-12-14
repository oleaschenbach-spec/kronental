// Pixel-Symbole für den Fürstenhof (9 × 9 im 11 × 11 großen Bild, mit dunklem Umriss wie S.icon)
import { px, sprite } from './core.js';

export const HOF_ICONS = new Set(['taler', 'leute', 'laden', 'stufe', 'hunger']);

export function icon(name, size = 9) {
  return sprite(size + 2, size + 2, g => {
    const o = 1;
    switch (name) {
      case 'taler': {
        // Silbermünze mit kleiner Krone
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const d = Math.hypot(x - 4, y - 4);
          if (d > 4.4) continue;
          px(g, d > 3.4 ? (x + y < 8 ? '#f4f6fa' : '#8a94a8') : x + y < 7 ? '#dfe4ee' : '#b8c0d0', o + x, o + y);
        }
        px(g, '#f0b42c', o + 2, o + 4, 5, 2); px(g, '#f0b42c', o + 2, o + 3, 1, 1); px(g, '#f0b42c', o + 4, o + 2, 1, 2); px(g, '#f0b42c', o + 6, o + 3, 1, 1);
        px(g, '#ffe27a', o + 2, o + 4, 2, 1);
        break;
      }
      case 'leute':
        // zwei Einwohner (blaues und rotes Hemd)
        for (const [x, c, d] of [[0, '#3e64d0', '#2a4a90'], [4, '#d8463a', '#a8302a']]) {
          px(g, '#f2c79a', o + x + 1, o + 1, 3, 3); px(g, '#6a3e1e', o + x + 1, o + 1, 3, 1);
          px(g, c, o + x, o + 4, 5, 3); px(g, d, o + x + 4, o + 4, 1, 3);
          px(g, '#4a2c14', o + x + 1, o + 7, 1, 2); px(g, '#4a2c14', o + x + 3, o + 7, 1, 2);
        }
        break;
      case 'laden':
        // Marktstand mit gestreiftem Dach
        for (let x = 0; x < 9; x++) px(g, x % 2 ? '#fff4d6' : '#c8453a', o + x, o, 1, 3);
        px(g, '#a8302a', o, o + 3, 9, 1);
        px(g, '#8a5a32', o + 1, o + 4, 1, 5); px(g, '#8a5a32', o + 7, o + 4, 1, 5);
        px(g, '#c08548', o, o + 6, 9, 2); px(g, '#e6b072', o, o + 6, 9, 1);
        px(g, '#f0b42c', o + 2, o + 5, 2, 1); px(g, '#4f9a3a', o + 5, o + 5, 2, 1);
        break;
      case 'stufe':
        // Pfeil nach oben (ausbauen)
        for (let y = 0; y < 4; y++) px(g, '#4f9a3a', o + 4 - y, o + y, y * 2 + 1, 1);
        px(g, '#7ccf5a', o + 4, o, 1, 1);
        px(g, '#4f9a3a', o + 3, o + 4, 3, 5); px(g, '#7ccf5a', o + 3, o + 4, 1, 5);
        break;
      case 'hunger':
        // leere Schüssel
        px(g, '#8a5a32', o, o + 4, 9, 2); px(g, '#c08548', o + 1, o + 6, 7, 1); px(g, '#8a5a32', o + 2, o + 7, 5, 1);
        px(g, '#e6b072', o, o + 4, 9, 1); px(g, '#4a2c14', o + 1, o + 3, 7, 1);
        break;
      default: break;
    }
  });
}
