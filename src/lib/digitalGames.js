// 21.0.0 · Ψηφιακά παιχνίδια που ενσωματώνουν φυσικές δοκιμασίες (PDF): Ρουλέτα Εντολών, Πάνελ Ληστείας,
// Νυχτερινό Radar. (Η 4η, Τελική Αναμέτρηση Ζωνών, είναι το παιχνίδι 5Δ.) state.mg.cg.dgame · κινητά → /poll kind 'dg'.
import * as E from './campaignEngine.js';
import * as CG from './continentGames.js';
import { contGameOf } from '../data/modes/continentGames.js';
import { gameIssues } from './v21Limits.js';

export const SPIN_MS = 6000;
export const DECIDE_MS = 30_000;
export const ROULETTE_TESTS = [
  { id: 's1', label: 'Πλήρες hogtie + γαργάλημα', map: (t, x) => ({ b: t, o: x }) },
  { id: 's3', label: 'Λεπτό σχοινί στα μεγάλα δάχτυλα + σαγιονάρες', map: (t) => ({ p: t }) },
  { id: 's2', label: 'Αφαίρεση καλτσών μία-μία', map: (t, x) => ({ b: t, e: x }) },
];
export const HEIST_AMOUNT = { loot: 2, points: 3 };
export const RADAR_MISSIONS = [
  'Οδήγησε μια δεμένη/με μάσκα παίκτρια σε δοκιμασία 2 λεπτών.',
  'Βγάλε κάλτσες μία-μία σε παίκτρια σε πλήρες hogtie.',
  'Βάλε σαγιονάρες και σχοινί στα δάχτυλα σε μια παίκτρια.',
  'Διάλεξε στόχο για το επόμενο παιχνίδι «Hogtie & Κάλτσες Μία-Μία» ή «Τυφλό Hogtie».',
];

export const dgameActive = (cg) => !!cg?.dgame && !cg.dgame.done;
// Το Radar τρέχει στο παρασκήνιο της νύχτας: δεν σταματά τα υπόλοιπα παιχνίδια.
export const dgameBlocking = (cg) => dgameActive(cg) && cg.dgame.kind !== 'radar';
const played = (cg, kind, now) => ({ dgamesPlayed: [...(cg.dgamesPlayed || []), { kind, act: cg.act || 0, at: now }].slice(-60) });
export const dgameVisible = (cg, now = Date.now()) => !!cg?.dgame && (!cg.dgame.done || now - cg.dgame.doneAt < 10_000);
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || '—';
const pickOf = (arr, rng) => arr[Math.floor(rng() * arr.length) % arr.length];

// ---------- 1 · Ρουλέτα Εντολών & Φυσικής Εκτέλεσης ----------
export function startRoulette(cg, players = [], { now = Date.now(), rng = Math.random } = {}) {
  if (dgameActive(cg) || players.length < 2) return cg;
  const exec = pickOf(players, rng).id;
  const test = pickOf(ROULETTE_TESTS, rng).id;
  // 21.1.0 · στόχος μόνο όποια επιτρέπουν τα όριά της για τη δοκιμασία που κληρώθηκε
  const t = ROULETTE_TESTS.find((x) => x.id === test);
  const def = contGameOf(test);
  const okFor = (p) => p.id !== exec && gameIssues(def, t.map(p.id, exec), players).filter((x) => x.pid === p.id).length === 0;
  const pool = players.filter(okFor);
  if (!pool.length) return cg;
  const target = pickOf(pool, rng).id;
  return E.logLine({ ...cg, ...played(cg, 'roulette', now), dgame: { kind: 'roulette', at: now, exec, target, test, phase: 'spin', decideUntil: now + SPIN_MS + DECIDE_MS, done: false } }, '🎡 Ρουλέτα Εντολών', now);
}
// Ο στόχος αποφασίζει: Token Ασυλίας ή δοκιμασία (χρόνος > 1′).
export function decideRoulette(cg, choice, players = [], { now = Date.now(), scale = 1 } = {}) {
  const d = cg?.dgame;
  if (!d || d.kind !== 'roulette' || d.done) return cg;
  if (choice === 'immune' && E.statsOf(cg, d.target).tokens >= 1) {
    const out = E.applyDelta(cg, d.target, { tokens: -1 }, { undoable: false });
    return E.logLine({ ...out, dgame: { ...d, phase: 'done', choice, done: true, doneAt: now } }, `🛡️ ${nameIn(players, d.target)}: Token Ασυλίας — γλιτώνει`, now);
  }
  const t = ROULETTE_TESTS.find((x) => x.id === d.test) || ROULETTE_TESTS[0];
  let out = { ...cg, dgame: { ...d, phase: 'done', choice: 'go', done: true, doneAt: now } };
  out = CG.startContGame(out, t.id, t.map(d.target, d.exec), players, { now, scale });
  return E.logLine(out, `⛓️ ${nameIn(players, d.target)} μπαίνει στη δοκιμασία: ${t.label}`, now);
}

// ---------- 2 · Πάνελ Ληστείας & Φυσικής Αντίστασης ----------
export function startHeistPanel(cg, att, def, kind = 'loot', now = Date.now()) {
  if (dgameActive(cg) || !att || !def || att === def || !HEIST_AMOUNT[kind]) return cg;
  return E.logLine({ ...cg, ...played(cg, 'hpanel', now), dgame: { kind: 'hpanel', at: now, att, def, loot: kind, amount: HEIST_AMOUNT[kind], decideUntil: now + DECIDE_MS, done: false } }, '🦹 Πάνελ Ληστείας', now);
}
// 21.1.0 · η μονομαχία (Σ1: hogtie & γαργάλημα) μόνο αν το επιτρέπουν τα όρια της αμυνόμενης
export const duelAllowed = (d, players = []) => gameIssues(contGameOf('s1'), { b: d.def, o: d.att }, players).length === 0;
// Η αμυνόμενη: «give» = παραδίδει · «duel» = μονομαχία (Σ1, 02:00) — αν αντέξει, κερδίζει εκείνη το ποσό.
export function decideHeist(cg, choice, players = [], { now = Date.now(), scale = 1 } = {}) {
  const d = cg?.dgame;
  if (!d || d.kind !== 'hpanel' || d.done) return cg;
  if (choice === 'duel' && !duelAllowed(d, players)) return cg;
  if (choice === 'duel') {
    let out = { ...cg, dgame: { ...d, choice, done: true, doneAt: now } };
    out = CG.startContGame(out, 's1', { b: d.def, o: d.att }, players, { now, scale, link: { type: 'hpanel', att: d.att, def: d.def, kind: d.loot, amount: d.amount } });
    return E.logLine(out, `⚔️ ${nameIn(players, d.def)} δέχεται φυσική μονομαχία για να μπλοκάρει την κλοπή`, now);
  }
  const n = d.loot === 'loot' ? Math.min(d.amount, E.statsOf(cg, d.def).loot) : d.amount;
  let out = cg;
  if (n > 0) out = E.applyDelta(E.applyDelta(out, d.def, { [d.loot]: -n }, { undoable: false }), d.att, { [d.loot]: n }, { undoable: false });
  return E.logLine({ ...out, dgame: { ...d, choice: 'give', done: true, doneAt: now } }, `🦹 ${nameIn(players, d.att)} έκλεψε ${n} ${d.loot === 'loot' ? 'Λεία' : 'πόντους'} από την ${nameIn(players, d.def)}`, now);
}

// ---------- 3 · Νυχτερινό Radar ----------
export function startRadar(cg, players = [], { now = Date.now(), mins = 10, rng = Math.random } = {}) {
  if (dgameActive(cg) || !players.length) return cg;
  const missions = Object.fromEntries(players.map((p) => [p.id, Math.floor(rng() * RADAR_MISSIONS.length) % RADAR_MISSIONS.length]));
  return E.logLine({ ...cg, ...played(cg, 'radar', now), dgame: { kind: 'radar', at: now, until: now + mins * 60_000, missions, done: false } }, '📡 Νυχτερινό Radar', now);
}
// Κλείσιμο: η πιο ψηφισμένη μπαίνει σε Ένταλμα (+1 ★) για την επόμενη ήπειρο· η πιο δηλωμένη παίρνει +2 Λεία.
export function closeRadar(cg, polls = {}, players = [], now = Date.now()) {
  const d = cg?.dgame;
  if (!d || d.kind !== 'radar' || d.done) return cg;
  const votes = polls?.dg && Number(polls.dg.at) === Number(d.at) ? polls.dg.votes || {} : {};
  const top = (key) => {
    const t = {};
    for (const v of Object.values(votes)) if (v?.[key]) t[v[key]] = (t[v[key]] || 0) + 1;
    return Object.entries(t).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  };
  const w = top('w'); const b = top('b');
  let out = cg;
  if (w) out = E.applyDelta(out, w, { wanted: 1 }, { undoable: false });
  if (b) out = E.applyDelta(out, b, { loot: 2 }, { undoable: false });
  out = { ...out, dgame: { ...d, done: true, doneAt: now, warrant: w, bonus: b } };
  return E.logLine(out, `📡 Radar: ένταλμα → ${w ? nameIn(players, w) : '—'} · +2 Λεία → ${b ? nameIn(players, b) : '—'}`, now);
}
export const clearDgame = (cg) => (cg?.dgame?.done ? { ...cg, dgame: null } : cg);
export const abortDgame = (cg) => ({ ...cg, dgame: null });

// Βήμα «σκηνοθέτη» (κάθε δευτερόλεπτο στο Tablet): απαντήσεις κινητών, λήξη χρόνου.
export function stepDgame(cg, polls = {}, players = [], { now = Date.now(), scale = 1 } = {}) {
  const d = cg?.dgame;
  if (!d || d.done) return cg;
  const mine = polls?.dg && Number(polls.dg.at) === Number(d.at) ? polls.dg.votes || {} : {};
  if (d.kind === 'roulette') {
    if (now < d.at + SPIN_MS) return cg;
    const c = mine[d.target]?.c;
    if (c) return decideRoulette(cg, c, players, { now, scale });
    if (now > d.decideUntil) return decideRoulette(cg, 'go', players, { now, scale });
  }
  if (d.kind === 'hpanel') {
    const c = mine[d.def]?.c;
    if (c && (c !== 'duel' || duelAllowed(d, players))) return decideHeist(cg, c, players, { now, scale });
    if (now > d.decideUntil) return decideHeist(cg, 'give', players, { now, scale });
  }
  if (d.kind === 'radar' && now > d.until) return closeRadar(cg, polls, players, now);
  return cg;
}
