// Kurze Lernpartie im Fürstenhof: Wann lohnt sich ein Träger?
// Sie beginnt von selbst, sobald sich im Tal zum ersten Mal ein Träger lohnt, und lässt sich in „So geht's“ neu starten.
// h.lesson: nicht gesetzt = noch nicht dran, 'go' = läuft (h.lessonAt = das Feld, um das es geht), 'done' = geschafft
import * as H from '../logic/hof.js';
import { ic } from './hud.js';

const tip = p => ({ kind: 'tipp', icon: 'traeger', ...p });

// Erklärung am Anfang. k = Feld, name = Landschaft
export const lessonPages = (h, k, name) => {
  const g = H.teamGain(h, k), w = H.workersAt(h, k).length;
  return [
    tip({ title: 'Ein Träger lohnt sich!', text: `Bisher macht jeder alles allein: Korb füllen, wegbringen, zurücklaufen. Sieh dir dein Feld <b>${name}</b> an: Dort arbeiten ${w} Leute, und alle ${w} sind ständig mit nur einem Korb unterwegs.` }),
    tip({ title: 'So geht es schneller', text: `Einer wird Träger und nimmt <b>${H.carry(h)} Körbe auf einmal</b> mit. Die anderen bleiben am Platz und füllen nur noch Körbe.`,
      lines: [`Jetzt schafft ihr dort etwa <span class="hofinl"><b>${Math.round(g.now)}</b> ${ic(g.g)}</span> am Tag. Mit einem Träger sind es etwa <span class="hofinl"><b>${Math.round(g.then)}</b> ${ic(g.g)}</span>, mit genauso vielen Leuten.`] }),
    tip({ title: 'Probier es aus', text: `Tippe auf das leuchtende Feld <b>${name}</b> und dann auf den Knopf <b>„Träger einsetzen“</b>.` }),
  ];
};
export const lessonEnd = (h, k, name) => [
  tip({ title: 'Gut gemacht!', text: `Beim Feld <b>${name}</b> trägt jetzt einer, und die anderen arbeiten durch. Ihre Körbe stapeln sich, bis der Träger sie abholt.` }),
  tip({ title: 'Die Faustregel', text: 'Ein Träger lohnt sich meistens, sobald <b>3 Leute</b> an einem Ort arbeiten. Bei 1 oder 2 Leuten trägt besser jeder selbst.',
    lines: ['Der Knopf „Träger einsetzen“ erscheint nur dann, wenn es sich wirklich lohnt. Führt eine Straße bis zum Feld, sind die Wege so kurz, dass man ihn oft gar nicht braucht.', 'Siehst du ein Warnzeichen mit vollem Stapel? Dann fehlt dort ein Träger.'] }),
];
