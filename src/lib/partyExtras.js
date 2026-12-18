// 27.0.0 · 🕵️ Μυστικοί Στόχοι · 📱 Μάχη Κινητών · 👹 Ο Τελικός Εχθρός.
// Καθαρές συναρτήσεις στο cg (ίδιο μοτίβο με xGames). Τα κινητά στέλνουν ΜΙΑ κίνηση με το αποτέλεσμά τους
// (cg_battle) ή μικρές δέσμες χτυπημάτων ανά 2″ (cg_boss) — όχι ένα αίτημα ανά πάτημα.
import * as E from './campaignEngine.js';

// ---------------------------------------------------------------- 🕵️ Μυστικοί Στόχοι
// Κάθε αποστολή ελέγχεται ΑΥΤΟΜΑΤΑ από τα στοιχεία της βραδιάς (η διοργανώτρια μπορεί να το αλλάξει στο Tablet).
// base: τιμές τη στιγμή που μοιράστηκε η αποστολή (για «από τώρα και πέρα»).
export const MISSION_BONUS = 3;
export const MISSIONS = [
  { id: 'loot3', text: 'Μάζεψε 3 Λεία μέχρι το φινάλε.', check: (cg, pid, m) => E.statsOf(cg, pid).loot - (m.base.loot || 0) >= 3 },
  { id: 'nopass', text: 'Μην πεις κανένα ΠΑΣΟ μέχρι το φινάλε.', check: (cg, pid, m) => (E.statsOf(cg, pid).passes || 0) === (m.base.passes || 0) },
  { id: 'makepass', target: true, text: 'Κάνε την {t} να πει ΠΑΣΟ.', check: (cg, pid, m) => (E.statsOf(cg, m.target).passes || 0) > (m.base.tPasses || 0) },
  { id: 'top3', text: 'Τελείωσε στις 3 πρώτες.', check: (cg, pid, m, players) => E.ranking(cg, players, { final: true }).slice(0, 3).some((p) => p.id === pid) },
  { id: 'clean', text: 'Φτάσε στο φινάλε χωρίς καθόλου Καταζητούμενη.', check: (cg, pid) => E.statsOf(cg, pid).wanted === 0 },
  { id: 'beat', target: true, text: 'Τελείωσε πάνω από την {t} στην κατάταξη.', check: (cg, pid, m, players) => { const r = E.ranking(cg, players, { final: true }).map((p) => p.id); return r.indexOf(pid) >= 0 && r.indexOf(pid) < r.indexOf(m.target); } },
  { id: 'tokens4', text: 'Φτάσε στα 4 Tokens.', check: (cg, pid, m) => (m.maxTokens || 0) >= 4 || E.statsOf(cg, pid).tokens >= 4 },
  { id: 'points8', text: 'Κέρδισε 8 πόντους από τώρα μέχρι το φινάλε.', check: (cg, pid, m) => E.statsOf(cg, pid).points - (m.base.points || 0) >= 8 },
];
export const missionOf = (id) => MISSIONS.find((m) => m.id === id);
export const missionText = (m, nameOf = (x) => x) => (missionOf(m?.id)?.text || '').replace('{t}', m?.target ? nameOf(m.target) : '');

export function dealMissions(cg, players = [], { rng = Math.random, now = Date.now() } = {}) {
  if (players.length < 2) return cg;
  const pool = MISSIONS.filter((m) => m.id !== 'top3' || players.length > 3);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out = {};
  players.forEach((p, i) => {
    const def = pool[i % pool.length];
    const others = players.filter((x) => x.id !== p.id);
    const target = def.target ? others[Math.floor(rng() * others.length)].id : null;
    const s = E.statsOf(cg, p.id);
    out[p.id] = { id: def.id, target, at: now, done: null, base: { loot: s.loot, passes: s.passes || 0, points: s.points, tPasses: target ? (E.statsOf(cg, target).passes || 0) : 0 } };
  });
  return E.logLine({ ...cg, missions: out, missionReveal: null }, '🕵️ Μοιράστηκαν οι Μυστικοί Στόχοι', now);
}
// Η διοργανώτρια μπορεί να σημειώσει χειροκίνητα (true/false) ή να επιστρέψει στο αυτόματο (null).
export const setMissionDone = (cg, pid, done) => (cg.missions?.[pid] ? { ...cg, missions: { ...cg.missions, [pid]: { ...cg.missions[pid], done } } } : cg);
export function missionDone(cg, pid, players = []) {
  const m = cg.missions?.[pid];
  if (!m) return false;
  if (m.done === true || m.done === false) return m.done;
  try { return !!missionOf(m.id)?.check(cg, pid, m, players); } catch { return false; }
}
// 34.0.0 · «Έλεγχος Μυστικού Στόχου» (PDF #13): διακριτικός μετρητής προόδου 0–100 ΜΟΝΟ για τον δικό της στόχο (κινητό)
// και ένδειξη στο Tablet πότε πλησιάζει ή πέτυχε. Ό,τι «κρατιέται μέχρι το φινάλε» προχωρά με τις πράξεις που πέρασαν.
export function missionProgress(cg, pid, players = []) {
  const m = cg?.missions?.[pid];
  if (!m) return null;
  if (missionDone(cg, pid, players) && !['nopass', 'clean', 'top3', 'beat'].includes(m.id)) return 100;
  const st = E.statsOf(cg, pid);
  const pct = (v) => Math.max(0, Math.min(100, Math.round(v * 100)));
  const acts = E.actsOf(cg).length || 1;
  const run = pct((Object.keys(cg.conquered || {}).length + 0.5) / acts);
  switch (m.id) {
    case 'loot3': return pct((st.loot - (m.base.loot || 0)) / 3);
    case 'points8': return pct((st.points - (m.base.points || 0)) / 8);
    case 'tokens4': return pct(Math.max(m.maxTokens || 0, st.tokens) / 4);
    case 'nopass': return (st.passes || 0) === (m.base.passes || 0) ? run : 0;
    case 'clean': return st.wanted === 0 ? run : 0;
    case 'makepass': return missionDone(cg, pid, players) ? 100 : 0;
    case 'top3': { const i = E.ranking(cg, players).findIndex((p) => p.id === pid); return i >= 0 && i < 3 ? run : pct(Math.max(0, 1 - (i - 2) * 0.25) * 0.5); }
    case 'beat': { const r = E.ranking(cg, players).map((p) => p.id); return r.indexOf(pid) < r.indexOf(m.target) ? run : 20; }
    default: return missionDone(cg, pid, players) ? 100 : 0;
  }
}
// Κρατά το μέγιστο Tokens (για «Φτάσε στα 4 Tokens» ακόμα κι αν μετά τα ξόδεψε).
export function trackMissions(cg) {
  if (!cg.missions) return cg;
  let changed = false;
  const missions = { ...cg.missions };
  Object.entries(missions).forEach(([pid, m]) => {
    const t = E.statsOf(cg, pid).tokens;
    if (m.id === 'tokens4' && t > (m.maxTokens || 0)) { missions[pid] = { ...m, maxTokens: t }; changed = true; }
  });
  return changed ? { ...cg, missions } : cg;
}
// Στο φινάλε: αποκάλυψη μία-μία στην TV και +3 πόντοι σε όσες τα κατάφεραν (μία φορά).
export const REVEAL_EACH_MS = 6000;
export function revealMissions(cg, players = [], now = Date.now()) {
  if (!cg.missions || cg.missionReveal) return cg;
  const order = players.map((p) => p.id).filter((id) => cg.missions[id]);
  const results = Object.fromEntries(order.map((id) => [id, missionDone(cg, id, players)]));
  let out = { ...cg, missionReveal: { at: now, order, results } };
  order.forEach((id) => { if (results[id]) out = E.applyDelta(out, id, { bonus: MISSION_BONUS }, { undoable: false }); });
  const n = order.filter((id) => results[id]).length;
  return E.logLine(out, `🕵️ Αποκάλυψη Μυστικών Στόχων · ${n}/${order.length} τα κατάφεραν (+${MISSION_BONUS})`, now);
}
export const revealIndex = (cg, now = Date.now()) => (cg?.missionReveal ? Math.floor((now - cg.missionReveal.at) / REVEAL_EACH_MS) : -1);
export const revealVisible = (cg, now = Date.now()) => !!cg?.missionReveal && revealIndex(cg, now) <= (cg.missionReveal.order || []).length;

// ---------------------------------------------------------------- 📱 Μάχη Κινητών
export const BATTLES = {
  tap: { id: 'tap', icon: '👆', title: 'Ποια πατάει πιο γρήγορα', text: 'Πάτα την οθόνη όσο πιο γρήγορα μπορείς για 10″.', secs: 10, best: 'high', unit: 'πατήματα' },
  shake: { id: 'shake', icon: '📳', title: 'Ποια κουνάει πιο δυνατά', text: 'Κούνα το κινητό όσο πιο δυνατά μπορείς για 10″ (αν δεν γίνεται, πάτα την οθόνη).', secs: 10, best: 'high', unit: 'κουνήματα' },
  react: { id: 'react', icon: '⚡', title: 'Ποια αντιδρά πρώτη', text: 'Περίμενε το «ΤΩΡΑ!» και πάτα αμέσως. Αν πατήσεις πριν, χάνεις.', secs: 12, best: 'low', unit: 'ms' },
};
export const BATTLE_PRIZE = [3, 2, 1]; // 1η, 2η, 3η → πόντοι
export const READY_MS = 3000;

export function battleStart(cg, kind, players = [], { rng = Math.random, now = Date.now() } = {}) {
  const def = BATTLES[kind];
  if (!def || players.length < 2) return cg;
  const startAt = now + READY_MS;
  const goAt = kind === 'react' ? startAt + 2000 + Math.round(rng() * 5000) : startAt; // τυχαία στιγμή για το «ΤΩΡΑ!»
  return E.logLine({ ...cg, battle: { kind, at: now, startAt, goAt, until: startAt + def.secs * 1000, results: {}, doneAt: null } }, `📱 Μάχη Κινητών · ${def.title}`, now);
}
export const battleActive = (cg) => !!cg?.battle && !cg.battle.doneAt;
export const battleVisible = (cg, now = Date.now()) => !!cg?.battle && (!cg.battle.doneAt || now - cg.battle.doneAt < 15000);
// Αποτέλεσμα από κινητό: tap/shake = πλήθος · react = χιλιοστά (−1 = πάτησε πριν το «ΤΩΡΑ!»).
export function battleResult(cg, pid, value) {
  const b = cg.battle;
  if (!b || b.doneAt || b.results?.[pid] != null || !Number.isFinite(value)) return cg;
  const v = b.kind === 'react' ? (value < 0 ? -1 : Math.max(80, Math.min(5000, Math.round(value)))) : Math.max(0, Math.min(b.kind === 'tap' ? 200 : 400, Math.round(value)));
  return { ...cg, battle: { ...b, results: { ...b.results, [pid]: v } } };
}
export function battleRanking(b) {
  const def = BATTLES[b?.kind];
  if (!def) return [];
  const rows = Object.entries(b.results || {}).map(([pid, v]) => ({ pid, v }));
  const valid = rows.filter((r) => !(b.kind === 'react' && r.v < 0));
  valid.sort((x, y) => (def.best === 'high' ? y.v - x.v : x.v - y.v));
  return [...valid, ...rows.filter((r) => b.kind === 'react' && r.v < 0)];
}
export function battleFinish(cg, players = [], now = Date.now()) {
  const b = cg.battle;
  if (!b || b.doneAt) return cg;
  const rank = battleRanking(b).filter((r) => !(b.kind === 'react' && r.v < 0));
  let out = cg;
  rank.slice(0, BATTLE_PRIZE.length).forEach((r, i) => { out = E.applyDelta(out, r.pid, { points: BATTLE_PRIZE[i] }, { undoable: i === 0 }); });
  out = { ...out, battle: { ...b, doneAt: now, rank } };
  const name = (id) => players.find((p) => p.id === id)?.name || '—';
  return E.logLine(out, `📱 ${BATTLES[b.kind].title}: ${rank.slice(0, 3).map((r, i) => `${i + 1}. ${name(r.pid)}`).join(' · ') || 'καμία απάντηση'}`, now);
}
export const battleClose = (cg) => ({ ...cg, battle: null });

// 29.1.2 · ΣΤΟΠ: παγώνει Μάχη Κινητών & Τελικό Εχθρό· ▶ συνέχεια από το ίδιο δευτερόλεπτο.
const shift = (o, d, keys) => keys.reduce((acc, k) => (acc[k] != null ? { ...acc, [k]: acc[k] + d } : acc), o);
export function pxFreeze(cg, on, now = Date.now()) {
  if (!cg) return cg;
  let out = cg;
  for (const k of ['battle', 'boss']) {
    const x = out[k];
    if (!x || x.doneAt) continue;
    if (on && !x.pausedAt) out = { ...out, [k]: { ...x, pausedAt: now } };
    if (!on && x.pausedAt) out = { ...out, [k]: { ...shift(x, Math.max(0, now - x.pausedAt), ['startAt', 'goAt', 'until']), pausedAt: null } };
  }
  return out;
}
export const pxPaused = (cg) => !!(cg?.battle?.pausedAt && !cg.battle.doneAt) || !!(cg?.boss?.pausedAt && !cg.boss.doneAt);

// ---------------------------------------------------------------- 👹 Ο Τελικός Εχθρός
export const BOSS_SECS = 45;
export const BOSS_WINDOW_MS = 2000;
export const BOSS_HEAL = 4; // % ζωής που ξαναπαίρνει σε κάθε «ασυγχρόνιστο» παράθυρο
export const BOSS_WIN = { points: 2 }; // σε ΟΛΕΣ αν τον νικήσουν
export function bossStart(cg, players = [], now = Date.now()) {
  if (players.length < 2) return cg;
  const hp = 60 * players.length; // ~6 πατήματα/″ ανά παίκτρια για να πέσει στον χρόνο αν συγχρονιστούν
  return E.logLine({ ...cg, boss: { at: now, startAt: now + READY_MS, until: now + READY_MS + BOSS_SECS * 1000, hp, max: hp, windows: {}, hits: {}, doneAt: null, won: null } }, '👹 Ο Τελικός Εχθρός εμφανίστηκε!', now);
}
export const bossActive = (cg) => !!cg?.boss && !cg.boss.doneAt;
export const bossVisible = (cg, now = Date.now()) => !!cg?.boss && (!cg.boss.doneAt || now - cg.boss.doneAt < 15000);
// Δέσμη χτυπημάτων από ένα κινητό (στέλνεται κάθε ~2″).
export function bossHit(cg, pid, n, players = [], now = Date.now()) {
  const b = cg.boss;
  if (!b || b.doneAt || b.pausedAt || now < b.startAt || !Number.isFinite(n) || n <= 0) return cg;
  const hits = Math.min(40, Math.round(n));
  const w = Math.floor((now - b.startAt) / BOSS_WINDOW_MS);
  const win = { ...(b.windows[w] || {}), [pid]: ((b.windows[w] || {})[pid] || 0) + hits };
  const together = Object.keys(win).length;
  const need = Math.max(2, Math.ceil(players.length / 2));
  // Συγχρονισμός: όσο περισσότερες χτυπούν στο ίδιο παράθυρο, τόσο μεγαλύτερη η ζημιά.
  const dmg = Math.round(hits * (1 + 0.25 * (together - 1)));
  const hp = Math.max(0, b.hp - dmg);
  let out = { ...cg, boss: { ...b, hp, windows: { ...b.windows, [w]: win }, hits: { ...b.hits, [pid]: (b.hits[pid] || 0) + hits }, sync: together >= need } };
  if (hp === 0) out = bossFinish(out, players, now);
  return out;
}
// Κάθε παράθυρο όπου χτύπησαν λιγότερες από τις μισές → ο Εχθρός ξαναπαίρνει ζωή (καλείται από το Tablet κάθε 2″).
export function bossTick(cg, players = [], now = Date.now()) {
  const b = cg.boss;
  if (!b || b.doneAt || b.pausedAt || now < b.startAt) return cg;
  if (now >= b.until) return bossFinish(cg, players, now);
  const w = Math.floor((now - b.startAt) / BOSS_WINDOW_MS) - 1; // το παράθυρο που μόλις έκλεισε
  if (w < 0 || (b.healed || []).includes(w)) return cg;
  const need = Math.max(2, Math.ceil(players.length / 2));
  const together = Object.keys(b.windows[w] || {}).length;
  const heal = together < need ? Math.round((b.max * BOSS_HEAL) / 100) : 0;
  return { ...cg, boss: { ...b, hp: Math.min(b.max, b.hp + heal), healed: [...(b.healed || []), w], sync: together >= need } };
}
export function bossFinish(cg, players = [], now = Date.now()) {
  const b = cg.boss;
  if (!b || b.doneAt) return cg;
  const won = b.hp <= 0;
  let out = { ...cg, boss: { ...b, doneAt: now, won } };
  if (won) players.forEach((p, i) => { out = E.applyDelta(out, p.id, BOSS_WIN, { undoable: i === 0 }); });
  return E.logLine(out, won ? `👹 Ο Τελικός Εχθρός νικήθηκε! Όλες +${BOSS_WIN.points}` : '👹 Ο Τελικός Εχθρός άντεξε…', now);
}
export const bossClose = (cg) => ({ ...cg, boss: null });
