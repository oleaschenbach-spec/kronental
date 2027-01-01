// Fürstenhof: das Können der Leute. Reiter „Können“ im Fenster „Leute“, die Berufe im Personen-Fenster und die Wahl der Fähigkeiten.
// Gehört zu HofScreen (src/ui/hof.js), s = der Bildschirm. Regeln stehen in src/logic/hof.js, Daten in src/data/hof.js.
import * as H from '../logic/hof.js';
import { KINDS, KIND_MANY, kindName, masterName, SKILLS, TRAITS, XP_LEVELS, LEVEL_TEMPO, MASTER, PICK_AT, RELEARN, QUIET_FROM } from '../data/hof.js';
import { ic, img, head, plankBtn } from './hud.js';
import { faceUrl } from './uiart.js';
import { skillIcon } from '../pixel/leute.js';

export const she = f => f.n % 2 === 0;
export const traitName = f => (she(f) && TRAITS[f.trait]?.nameF) || TRAITS[f.trait]?.name || '';
// Kopf mit dem Hut des Berufs, den jemand gerade ausübt (oder kind)
export const face = (h, f, kind = H.workKind(h, f), cls = '') => img(faceUrl(f.id, kind, { ritter: f.ritter, master: !!kind && H.isMaster(f, kind) }), `face ${cls}`);
// Kleines Schild mit der Stufe (golden = Meister)
export const lvlHtml = (f, kind) => (kind ? `<i class="lv ${H.isMaster(f, kind) ? 'gold' : ''}">${H.levelIn(f, kind)}</i>` : '');
const progress = (f, kind) => { const l = H.levelIn(f, kind), x = f.xp?.[kind] || 0, a = XP_LEVELS[l - 1] || 0, b = XP_LEVELS[l]; return b ? Math.round(100 * (x - a) / (b - a)) : 100; };
const barHtml = (f, kind) => `<span class="skbar ${H.isMaster(f, kind) ? 'gold' : ''}"><u style="width:${progress(f, kind)}%"></u></span>`;
const picked = (f, kind, tier) => { const i = f.skill?.[kind]?.[tier] ?? null; return i === null ? null : SKILLS[kind][tier][i]; };
const isOpen = (f, kind, tier) => H.levelIn(f, kind) >= PICK_AT[tier] && !picked(f, kind, tier);

// ---------- Reiter „Können“ ----------
export function skillHtml(s) {
  const h = s.h, open = H.allPicks(h), sort = s.psort || 'beruf';
  const card = f => {
    const now = H.workKind(h, f), best = H.kindsOf(f)[0], kind = now || best, better = now && best !== now && H.levelIn(f, best) >= H.levelIn(f, now) + 2;
    const icons = [TRAITS[f.trait] ? `<span title="${traitName(f)}">${ic(`tr_${f.trait}`)}</span>` : '', ...[0, 1].map(t => (picked(f, kind, t) ? ic(skillIcon(picked(f, kind, t))) : isOpen(f, kind, t) ? '<em>?</em>' : ''))].join('');
    return `<button class="fcard ${now ? '' : 'idle'}" data-act="hofperson" data-id="${f.id}">${face(h, f, now)}<span class="fc"><b>${H.nameOf(f)}</b>${kind ? barHtml(f, kind) : ''}<span class="fi">${icons}${better ? `<small title="Kann etwas anderes besser">besser: ${ic(`job_${best}`)}${H.levelIn(f, best)}</small>` : !now && best ? `<small title="${kindName(f, best)}">kann: ${ic(`job_${best}`)}</small>` : ''}</span></span>${lvlHtml(f, kind)}</button>`;
  };
  const lvl = f => { const k = H.workKind(h, f); return k ? H.levelIn(f, k) : -1; };
  const byLevel = (a, b) => lvl(b) - lvl(a) || a.id - b.id;
  const group = (icon, name, l) => {
    if (!l.length) return '';
    const m = l.filter(f => { const k = H.workKind(h, f); return k && H.isMaster(f, k); }).length;
    // Viele Leute: je Beruf nur die drei Besten, der Rest auf Knopfdruck
    const all = h.folk.length < QUIET_FROM || l.length <= 3 || s.pAll === name, more = h.folk.length >= QUIET_FROM && l.length > 3;
    return `<div class="fsec kind">${ic(icon)}${name} <small>${l.length}${m ? `, davon ${m} Meister` : ''}</small>${more ? `<button class="btn tiny" data-act="hofpmore" data-k="${name}">${all ? 'Weniger zeigen' : `Alle ${l.length} zeigen`}</button>` : ''}</div><div class="fcards">${l.sort(byLevel).slice(0, all ? undefined : 3).map(card).join('')}</div>`;
  };
  const list = sort === 'beruf' ? group('leute', 'Ohne Arbeit', H.freeFolk(h)) + KINDS.map(k => group(`job_${k}`, KIND_MANY[k], h.folk.filter(f => H.workKind(h, f) === k))).join('')
    : `<div class="fcards">${[...h.folk].sort(sort === 'stufe' ? byLevel : (a, b) => H.nameOf(a).localeCompare(H.nameOf(b), 'de')).map(card).join('')}</div>`;
  const wait = open.slice(0, 6).map(p => `<button class="pchip big" data-act="hofpick" data-id="${p.f.id}" data-kind="${p.kind}" data-tier="${p.tier}">${face(h, p.f, p.kind)}<span>${H.nameOf(p.f)}<small>${kindName(p.f, p.kind)} ${p.lvl}</small></span></button>`).join('');
  return `${open.length ? `<div class="picks"><div class="pickt">${ic('fx_guete')}<b>${open.length === 1 ? 'Eine Fähigkeit wartet' : `${open.length} Fähigkeiten warten`} auf deine Wahl</b></div>
      <div class="pickl">${wait}${open.length > 6 ? `<small>und ${open.length - 6} weitere</small>` : ''}</div>
      ${open.length > 1 ? '<button class="btn small blue" data-act="hofpickall">Alle passend aussuchen lassen</button>' : ''}</div>` : ''}
    <div class="pdo">${plankBtn('hofsort', 140, 20, 'royal', `${ic('beides')}<span>Alle nach Können verteilen</span>`, 58)}<button class="btn small ${h.autoSkill ? 'blue' : ''}" data-act="hofautoskill">Fähigkeiten: ${h.autoSkill ? 'suchen sie selbst aus' : 'suche ich aus'}</button></div>
    <div class="phint">Wer arbeitet, lernt. Jede Stufe macht ${LEVEL_TEMPO} % schneller, auf Stufe ${PICK_AT[0]} und ${PICK_AT[1]} gibt es eine Fähigkeit. Beim Verteilen bleiben alle Aufgaben gleich, aber jede bekommt, wer sie am besten kann.</div>
    <div class="filter">Sortieren: ${[['beruf', 'Beruf'], ['stufe', 'Stufe'], ['name', 'Name']].map(([k, n]) => `<button class="btn tiny ${sort === k ? 'blue' : ''}" data-act="hofpsort" data-k="${k}">${n}</button>`).join('')}</div>
    ${list}`;
}

// ---------- Berufe im Personen-Fenster ----------
export function personHead(s, f, job) {
  const h = s.h, kind = H.workKind(h, f), t = TRAITS[f.trait];
  return `<div class="phead">${face(h, f, kind, 'xl')}<span><b>${kind ? `${kindName(f, kind)}, ${H.isMaster(f, kind) ? `${masterName(f)} auf ` : ''}Stufe ${H.levelIn(f, kind)}` : f.rode ? 'Fällt gerade Bäume' : 'Hat gerade nichts zu tun'}</b>${job ? `<small>${job}</small>` : ''}
    ${t ? `<span class="trait">${ic(`tr_${f.trait}`)}<span><b>${traitName(f)}</b> ${t.text}</span></span>` : ''}</span></div>`;
}
export function skillsHtml(s, f) {
  const h = s.h, now = H.workKind(h, f), all = H.kindsOf(f).sort((a, b) => (b === now) - (a === now)), main = all.filter((k, i) => k === now || k === f.talent || H.openPicks(f).some(p => p.kind === k) || (i < 3 && H.levelIn(f, k) > 0)).slice(0, 4), rest = all.filter(k => !main.includes(k) && H.levelIn(f, k) > 0);
  const slot = (kind, tier) => {
    const p = picked(f, kind, tier), at = `data-act="hofpick" data-id="${f.id}" data-kind="${kind}" data-tier="${tier}"`;
    return p ? `<button class="sks on" ${at}>${ic(skillIcon(p))}<span>${p.name}</span></button>` : isOpen(f, kind, tier) ? `<button class="sks open" ${at}><span>Fähigkeit wählen</span></button>` : `<span class="sks lock">ab Stufe ${PICK_AT[tier]}</span>`;
  };
  const row = kind => `<div class="skrow ${kind === now ? 'now' : ''}"><span class="skn">${ic(`job_${kind}`)}<b>${kindName(f, kind)}</b>${kind === f.talent ? '<i>Talent</i>' : ''}</span><span class="skl">${H.isMaster(f, kind) ? ic('m_meister') : ''}Stufe ${H.levelIn(f, kind)}</span>${barHtml(f, kind)}${kind === now || H.levelIn(f, kind) >= PICK_AT[0] ? `<span class="skslots">${slot(kind, 0)}${slot(kind, 1)}</span>` : ''}</div>`;
  // Warum lernt er gerade schneller?
  const crew = H.crewOf(h, f), why = now && !H.isMaster(f, now) ? [f.talent === now && 'Talent', f.trait === 'schlau' && 'Schlaukopf', crew.masters && 'neben einem Meister'].filter(Boolean) : [];
  const fast = why.length ? `<div class="skwhy">${ic('m_lehrling')}<span>Lernt gerade <b>${String(Math.round(H.learnRate(h, f, crew) * 10) / 10).replace('.', ',')}-mal so schnell</b>: ${why.join(', ')}</span></div>`
    : now && H.isMaster(f, now) ? `<div class="skwhy">${ic('m_meister')}<span>Wer hier neben ${she(f) ? 'ihr' : 'ihm'} arbeitet, lernt doppelt so schnell.</span></div>` : '';
  return `<div class="skills">${main.map(row).join('')}${fast}${rest.length ? `<small class="skrest">Kann außerdem: ${rest.map(k => `${kindName(f, k)} ${H.levelIn(f, k)}`).join(', ')}</small>` : ''}</div>`;
}

// ---------- Fähigkeit aussuchen ----------
export function pickModal(s, f, kind, tier) {
  const h = s.h, now = f.skill?.[kind]?.[tier] ?? null, tip = H.bestPick(h, f, kind, tier);
  if (s.open !== 'pickskill') s.pickFrom = s.open === 'person' ? 'person' : 'people';
  s.open = 'pickskill';
  const cards = SKILLS[kind][tier].map((p, i) => `<button class="skcard ${now === i ? 'on' : ''}" data-act="hofpickok" data-id="${f.id}" data-kind="${kind}" data-tier="${tier}" data-i="${i}" ${now === i ? 'disabled' : ''}>
      ${ic(skillIcon(p))}<b>${p.name}</b><small>${p.text}</small><i>${now === i ? `Kann ${she(f) ? 'sie' : 'er'} schon` : now !== null ? `Umlernen für ${RELEARN} ${ic('taler', 'inl')}` : tip === i ? 'Mein Vorschlag' : 'Nehmen'}</i></button>`).join('<span class="or">oder</span>');
  s.hud.openModal(`${head(now === null ? 'Eine neue Fähigkeit!' : 'Fähigkeit', 'fx_guete')}
    <div class="phead">${face(h, f, kind, 'xl')}<span><b>${H.nameOf(f)}, ${kindName(f, kind)}</b><small>${now !== null ? `Gelernt auf Stufe ${PICK_AT[tier]}. Du kannst sie gegen die andere tauschen.` : tier ? `${masterName(f)} auf Stufe ${MASTER}. Such die zweite Fähigkeit aus.` : `Stufe ${PICK_AT[0]} ist geschafft. Was soll ${she(f) ? 'sie' : 'er'} lernen?`}</small></span></div>
    <div class="skcards">${cards}</div>
    <div class="phint">Die Fähigkeit gilt nur im Beruf ${kindName(f, kind)}.${now === null ? ' Du kannst sie später für Taler tauschen.' : ''}</div>
    <div class="mbtns">${plankBtn('hofpickback', 64, 22, 'wood', '<span>Zurück</span>', 51)}</div>`.replace('data-act="hofpickback"', `data-act="hofpickback" data-id="${f.id}"`), 'narrow');
}

// ---------- Nacht-Bericht ----------
export function grownPages(h, list) {
  const who = list.map(g => ({ ...g, f: h.folk.find(f => f.id === g.id) })).filter(g => g.f), five = who.filter(g => g.lvl < MASTER), top = who.filter(g => g.lvl >= MASTER), out = { lines: [], pages: [] };
  if (five.length) out.lines.push(`<b>Viel gelernt:</b> ${five.slice(0, 4).map(g => `${H.nameOf(g.f)} (${kindName(g.f, g.kind)} Stufe ${g.lvl})`).join(', ')}${five.length > 4 ? ` und ${five.length - 4} weitere` : ''}.${H.allPicks(h).length ? ' Suche ihnen unter „Leute“ eine Fähigkeit aus.' : ''}`.replace('Suche ihnen', five.length > 1 ? 'Suche ihnen' : she(five[0].f) ? 'Suche ihr' : 'Suche ihm'));
  if (top.length) {
    const one = top[0];
    out.pages.push({ title: top.length === 1 ? `${H.nameOf(one.f)} ist jetzt ${masterName(one.f)}!` : `${top.length} neue Meister!`, icon: 'm_meister',
      text: top.length === 1 ? `Niemand im Tal kann es besser: ${H.nameOf(one.f)} hat als ${kindName(one.f, one.kind)} die höchste Stufe erreicht.` : top.map(g => `${H.nameOf(g.f)} (${kindName(g.f, g.kind)})`).join(', '),
      html: `<div class="faces">${top.slice(0, 5).map(g => img(faceUrl(g.f.id, g.kind, { ritter: g.f.ritter, master: true }), 'face xl')).join('')}</div>`,
      lines: ['Wer im selben Beruf daneben arbeitet, lernt jetzt doppelt so schnell.', ...(H.allPicks(h).length ? ['Eine zweite Fähigkeit wartet auf deine Wahl (Knopf „Leute“).'] : [])] });
  }
  return out;
}

// ---------- Knöpfe ----------
export function leuteAction(s, act, d) {
  const h = s.h, sfx = s.app.sfx, hud = s.hud, f = d.id !== undefined ? h.folk.find(o => o.id === +d.id) : null;
  const goal = () => { const done = H.checkGoal(h); if (done) s.goalDone(done); };
  switch (act) {
    case 'hofpick': if (f) pickModal(s, f, d.kind, +d.tier); return true;
    case 'hofpickok': {
      const e = f && H.pickSkill(h, f, d.kind, +d.tier, +d.i);
      if (e) { sfx.play('nope'); hud.toast(e); return true; }
      sfx.play('medal');
      hud.toast(`<b>${H.nameOf(f)}</b> kann jetzt „${SKILLS[d.kind][d.tier][d.i].name}“.`);
      s.save(); s.refresh();
      goal();
      if (s.pickFrom === 'person') s.personModal(f); else { s.ptab = 'skill'; s.peopleModal(); }
      return true;
    }
    case 'hofpickback': if (s.pickFrom === 'person' && f) s.personModal(f); else s.peopleModal(); return true;
    case 'hofpickall': {
      const n = H.pickAll(h);
      sfx.play('medal'); hud.toast(`${n === 1 ? 'Eine Fähigkeit ist' : `${n} Fähigkeiten sind`} ausgesucht. Tippe auf jemanden, um sie anzusehen.`);
      s.save(); s.refresh(); goal(); s.peopleModal();
      return true;
    }
    case 'hofautoskill':
      h.autoSkill = !h.autoSkill; sfx.play('click');
      if (h.autoSkill && H.pickAll(h)) { s.refresh(); goal(); }
      hud.toast(h.autoSkill ? 'Ab jetzt sucht sich jeder selbst eine passende Fähigkeit aus.' : 'Ab jetzt suchst du die Fähigkeiten aus.');
      s.save(); s.peopleModal();
      return true;
    case 'hofsort': {
      const r = H.sortFolk(h), n = r.moved.length;
      sfx.play(n || r.added ? 'build' : 'click');
      hud.toast([n ? `${n} Leute haben eine Aufgabe bekommen, die besser zu ihnen passt.` : 'Alle arbeiten schon dort, wo sie am besten sind.', r.added && `${r.added === 1 ? 'Einer hatte' : `${r.added} hatten`} noch keine Arbeit.`].filter(Boolean).join(' '));
      s.save(); s.refresh(); s.peopleModal();
      return true;
    }
    case 'hofpmore': s.pAll = s.pAll === d.k ? null : d.k; sfx.play('click'); s.peopleModal(); return true;
    case 'hofpsort': s.psort = d.k; s.peopleModal(); return true;
    default: return false;
  }
}
