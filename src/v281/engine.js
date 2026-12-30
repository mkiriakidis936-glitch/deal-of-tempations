// 28.1.0 · 🕵️ Ο Προδότης · 🎰 Καζίνο (ευρωπαϊκή ρουλέτα) · 📺 Σκάλα των ποινών · 🎤 Δικαστήριο της παρέας — μόνο για τη βραδιά (cg).
import * as E from '../lib/campaignEngine.js';
import { spinWheel } from '../lib/movieGamesEngine.js';
import { TIE_POSES, poseName } from '../auction/auction.js';

// Τροχός που γυρίζει ή περιμένει να ολοκληρωθεί: κανένα παιχνίδι δεν τον σβήνει.
export const wheelBusy = (cg) => !!(cg?.wheel && !cg.wheel.done);
const ids = (cg) => Object.keys(cg?.players || {});
const pick = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];
export const wheelOfPose = (pose) => Number(String(pose).slice(1, 2)) || 2;
// Δένει την παίκτρια σε συγκεκριμένη στάση μέσα από τον Τροχό της (μόνο αυτή η στάση επιτρέπεται).
export const tiePose = (cg, pid, pose, reason, now = Date.now()) => spinWheel(cg, wheelOfPose(pose), pid, { allowedIds: [pose], reason, now }).cg;

// ---------- 🕵️ Ο Προδότης ----------
export function trStart(cg, now = Date.now(), rnd = Math.random) {
  const all = ids(cg);
  if (all.length < 3) return cg;
  return { ...cg, tr: { at: now, act: cg.act || 0, traitor: pick(all, rnd), phase: 'play', votes: {}, result: null } };
}
export const trOpenVote = (cg) => (cg?.tr?.phase === 'play' ? { ...cg, tr: { ...cg.tr, phase: 'vote' } } : cg);
export function trVote(cg, pid, who) {
  const t = cg?.tr;
  if (!t || t.phase !== 'vote' || !cg.players?.[pid] || !cg.players?.[who] || pid === who) return cg;
  return { ...cg, tr: { ...t, votes: { ...t.votes, [pid]: who } } };
}
// Πλειοψηφία στην Προδότρια → 2ος Τροχός σε αυτήν · αλλιώς σε όσες ψήφισαν λάθος · ισοπαλία → καμία.
export function trClose(cg, now = Date.now()) {
  const t = cg?.tr;
  if (!t || t.phase !== 'vote') return cg;
  const tally = {};
  for (const w of Object.values(t.votes)) tally[w] = (tally[w] || 0) + 1;
  const top = Math.max(0, ...Object.values(tally));
  const leaders = Object.keys(tally).filter((k) => tally[k] === top);
  let outcome = 'tie'; let wheel = [];
  if (top > 0 && leaders.length === 1) {
    if (leaders[0] === t.traitor) { outcome = 'found'; wheel = [t.traitor]; }
    else { outcome = 'missed'; wheel = Object.entries(t.votes).filter(([, w]) => w !== t.traitor).map(([p]) => p); }
  }
  return E.logLine({ ...cg, tr: { ...t, phase: 'reveal', result: { outcome, tally, wheel, at: now }, queue: wheel } }, `🕵️ Προδότρια: ${outcome === 'found' ? 'βρέθηκε' : outcome === 'missed' ? 'δεν βρέθηκε' : 'ισοψηφία'}`, now);
}
export function trNextWheel(cg, now = Date.now()) {
  const q = cg?.tr?.queue || [];
  if (!q.length || wheelBusy(cg)) return cg;
  if (!cg.players?.[q[0]]) return { ...cg, tr: { ...cg.tr, queue: q.slice(1) } };
  const out = spinWheel(cg, 2, q[0], { reason: 'traitor', now }).cg;
  return { ...out, tr: { ...out.tr, queue: q.slice(1) } };
}
export const trEnd = (cg) => (cg?.tr?.queue?.length ? cg : { ...cg, tr: null });

// ---------- 🎰 Καζίνο · ευρωπαϊκή ρουλέτα (0–36) ----------
export const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const colorOf = (n) => (n === 0 ? 'green' : RED.includes(n) ? 'red' : 'black');
// Είδη στοιχήματος και πληρωμή (κέρδος ανά μάρκα): νούμερο 35 · δωδεκάδα/στήλη 2 · τα υπόλοιπα 1
export const BETS = {
  n: { pay: 35, ok: (v) => Number.isInteger(v) && v >= 0 && v <= 36, win: (v, n) => v === n },
  red: { pay: 1, win: (v, n) => colorOf(n) === 'red' }, black: { pay: 1, win: (v, n) => colorOf(n) === 'black' },
  odd: { pay: 1, win: (v, n) => n > 0 && n % 2 === 1 }, even: { pay: 1, win: (v, n) => n > 0 && n % 2 === 0 },
  low: { pay: 1, win: (v, n) => n >= 1 && n <= 18 }, high: { pay: 1, win: (v, n) => n >= 19 && n <= 36 },
  dozen: { pay: 2, ok: (v) => [1, 2, 3].includes(v), win: (v, n) => n > 0 && Math.ceil(n / 12) === v },
  column: { pay: 2, ok: (v) => [1, 2, 3].includes(v), win: (v, n) => n > 0 && ((n - 1) % 3) + 1 === v },
};
export const SPIN_MS_CAS = 9000;
export const casOpen = (cg, now = Date.now()) => (cg?.cas?.queue?.length ? cg : { ...cg, cas: { at: now, phase: 'bets', bets: {}, num: null, spinAt: null, results: null, queue: [], picks: {}, history: cg.cas?.history || [] } });
export const staked = (cg, pid) => (cg?.cas?.bets?.[pid] || []).reduce((a, b) => a + b.amt, 0);
export function casBet(cg, pid, t, v = null, amt = 1) {
  const c = cg?.cas; const B = BETS[t];
  amt = Number(amt);
  if (!c || c.phase !== 'bets' || !B || !cg.players?.[pid] || !Number.isInteger(amt) || amt < 1) return cg;
  if (B.ok && !B.ok(Number(v))) return cg;
  if (staked(cg, pid) + amt > E.statsOf(cg, pid).tokens) return cg;
  const list = [...(c.bets[pid] || [])];
  const k = list.findIndex((b) => b.t === t && b.v === (B.ok ? Number(v) : null));
  if (k >= 0) list[k] = { ...list[k], amt: list[k].amt + amt }; else list.push({ t, v: B.ok ? Number(v) : null, amt });
  return { ...cg, cas: { ...c, bets: { ...c.bets, [pid]: list } } };
}
export const casClear = (cg, pid) => (cg?.cas?.phase === 'bets' ? { ...cg, cas: { ...cg.cas, bets: { ...cg.cas.bets, [pid]: [] } } } : cg);
export function casSpin(cg, now = Date.now(), rnd = Math.random) {
  const c = cg?.cas;
  if (!c || c.phase !== 'bets') return cg;
  return { ...cg, cas: { ...c, phase: 'spin', num: Math.floor(rnd() * 37), spinAt: now } };
}
// Μετά το γύρισμα: πληρωμές σε μάρκες · όποια χάνει → 1ος Τροχός · όποια κερδίζει → διαλέγει ποια πάει στον 1ο Τροχό.
export function casResolve(cg, now = Date.now()) {
  const c = cg?.cas;
  if (!c || c.phase !== 'spin' || now - c.spinAt < SPIN_MS_CAS) return cg;
  let out = cg; const results = {}; const losers = [];
  for (const [pid, list] of Object.entries(c.bets)) {
    if (!list.length) continue;
    const net = list.reduce((a, b) => a + (BETS[b.t].win(b.v, c.num) ? b.amt * BETS[b.t].pay : -b.amt), 0);
    results[pid] = net;
    if (net) out = E.applyDelta(out, pid, { tokens: net }, { undoable: false });
    if (net < 0) losers.push(pid);
  }
  out = E.logLine(out, `🎰 Ρουλέτα: ${c.num} ${colorOf(c.num) === 'red' ? '🔴' : colorOf(c.num) === 'black' ? '⚫' : '🟢'}`, now);
  return { ...out, cas: { ...c, phase: 'done', results, queue: losers, history: [c.num, ...(c.history || [])].slice(0, 12) } };
}
export function casPick(cg, pid, target) {
  const c = cg?.cas;
  if (!c || c.phase !== 'done' || !(c.results?.[pid] > 0) || c.picks?.[pid] || !cg.players?.[target] || target === pid) return cg;
  return { ...cg, cas: { ...c, picks: { ...c.picks, [pid]: target }, queue: [...c.queue, target] } };
}
export function casNextWheel(cg, now = Date.now()) {
  const q = cg?.cas?.queue || [];
  if (!q.length || wheelBusy(cg)) return cg;
  if (!cg.players?.[q[0]]) return { ...cg, cas: { ...cg.cas, queue: q.slice(1) } };
  const out = spinWheel(cg, 1, q[0], { reason: 'casino', now }).cg;
  return { ...out, cas: { ...out.cas, queue: q.slice(1) } };
}
export const casEnd = (cg) => (cg?.cas?.queue?.length ? cg : { ...cg, cas: null });

// ---------- 📺 Σκάλα των ποινών ----------
export const LADDER = ['w2_chair', 'w2_sofa', 'w2_bed', 'w4_barre_tiptoe', 'w4_mermaid', 'w4_frogtie', 'w2_hogtie', 'w4_ladder', 'w4_suspension', 'w4_souvla'];
export function ladStart(cg, pid, questions = [], now = Date.now(), rnd = Math.random) {
  if (!cg?.players?.[pid] || !questions.length) return cg;
  const qs = [...questions].sort(() => rnd() - 0.5).slice(0, 20);
  return { ...cg, lad: { pid, at: now, step: 0, right: 0, qi: 0, qs, phase: 'play', last: null } };
}
export function ladAnswer(cg, ok, now = Date.now()) {
  const l = cg?.lad;
  if (!l || l.phase !== 'play' || wheelBusy(cg)) return cg;
  const step = ok ? l.step : Math.min(10, l.step + 1);
  const next = { ...l, step, right: l.right + (ok ? 1 : 0), qi: l.qi + 1, last: { ok, at: now } };
  if (step >= 10 || next.qi >= l.qs.length) return ladStop({ ...cg, lad: next }, l.pid, now);
  return { ...cg, lad: next };
}
// «Σταματάω» (ή τέλος): +1 πόντος ανά σωστή · δέσιμο στη στάση του σκαλιού που έφτασε (καμία αν είναι στο 0).
export function ladStop(cg, pid, now = Date.now()) {
  const l = cg?.lad;
  if (!l || l.phase !== 'play' || l.pid !== pid || wheelBusy(cg)) return cg;
  let out = l.right ? E.applyDelta(cg, pid, { points: l.right }, { exact: true, why: 'Σκάλα των ποινών' }) : cg;
  const pose = l.step > 0 ? LADDER[l.step - 1] : null;
  if (pose) out = tiePose(out, pid, pose, 'ladder', now);
  return E.logLine({ ...out, lad: { ...l, phase: 'done', pose, doneAt: now } }, `📺 Σκάλα: ${l.right} σωστές · ${pose ? poseName(pose) : 'καμία ποινή'}`, now);
}
export const ladEnd = (cg) => ({ ...cg, lad: null });

// ---------- 🎤 Δικαστήριο της παρέας ----------
export const APOLOGY_MS = 60000;
export function gcStart(cg, pid, now = Date.now(), rnd = Math.random) {
  if (!cg?.players?.[pid]) return cg;
  const pool = [...TIE_POSES].sort(() => rnd() - 0.5).slice(0, 3);
  return { ...cg, gc: { pid, at: now, poses: pool, phase: 'apology', votes: {}, winner: null } };
}
export const gcOpenVote = (cg) => (cg?.gc?.phase === 'apology' ? { ...cg, gc: { ...cg.gc, phase: 'vote', voteAt: Date.now() } } : cg);
export function gcVote(cg, pid, pose) {
  const g = cg?.gc;
  if (!g || g.phase !== 'vote' || pid === g.pid || !cg.players?.[pid] || !g.poses.includes(pose)) return cg;
  return { ...cg, gc: { ...g, votes: { ...g.votes, [pid]: pose } } };
}
export function gcTally(g) { const t = Object.fromEntries((g?.poses || []).map((p) => [p, 0])); for (const v of Object.values(g?.votes || {})) if (v in t) t[v]++; return t; }
// Κλείσιμο: η στάση με τις περισσότερες ψήφους · ισοπαλία → διαλέγει η διοργανώτρια (choice).
export function gcClose(cg, choice = null, now = Date.now()) {
  const g = cg?.gc;
  if (!g || g.phase !== 'vote' || wheelBusy(cg)) return cg;
  const t = gcTally(g); const top = Math.max(...Object.values(t));
  const lead = Object.keys(t).filter((p) => t[p] === top);
  const winner = lead.length === 1 ? lead[0] : (lead.includes(choice) ? choice : null);
  if (!winner) return { ...cg, gc: { ...g, phase: 'tie', tie: lead } };
  return E.logLine(tiePose({ ...cg, gc: { ...g, phase: 'done', winner, doneAt: now } }, g.pid, winner, 'groupcourt', now), `🎤 Δικαστήριο: ${poseName(winner)}`, now);
}
export function gcTieChoose(cg, pose, now = Date.now()) {
  const g = cg?.gc;
  if (!g || g.phase !== 'tie' || !g.tie.includes(pose) || wheelBusy(cg)) return cg;
  return E.logLine(tiePose({ ...cg, gc: { ...g, phase: 'done', winner: pose, doneAt: now } }, g.pid, pose, 'groupcourt', now), `🎤 Δικαστήριο: ${poseName(pose)}`, now);
}
export const gcEnd = (cg) => ({ ...cg, gc: null });
