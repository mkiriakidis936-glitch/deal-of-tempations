// 32.8.0 · Release 3.0 Beta 8 · 🎰 Η ΤΕΛΙΚΗ ΜΟΝΟΜΑΧΙΑ — SLOT ARENA (μηχανή).
// cg.arena = { stage, at, team{pid:'A'|'B'}, score{A,B}, leader, spin, rounds[], tied[], coins, correct, extraMin,
//              asked[], q, qAt, qUntil, last, verdict, pen, tie, order, orderAt, result, final }
// Στάδια: teams → leader → p1 → p2 → verdict → (penalty | tie → penalty | safe) → p3 → result → end.
// Οι πόντοι της ομάδας πάνε και σε κάθε μέλος της (όπως στις Ομαδικές Δοκιμασίες).
import * as E from './campaignEngine.js';
import { ROUND_MINS, P, SECS, ARENA_CARDS, ARENA_QUESTIONS, ARENA_ORDERS, FINAL_PENALTIES, arenaCardOf, arenaOrderOf } from '../data/modes/slotArena.js';

export const SPIN_MS = 3500; // ο κουλοχέρης γυρίζει στην TV πριν σταματήσει
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const put = (cg, patch) => ({ ...cg, arena: { ...cg.arena, ...patch } });
const ids = (players) => players.map((p) => (typeof p === 'string' ? p : p.id)).slice(0, 8);

// ---------- Έναρξη & ομάδες ----------
export function arenaStart(cg, players = [], now = Date.now()) {
  const list = ids(players);
  if (list.length < 2) return cg;
  const half = Math.ceil(list.length / 2);
  const team = Object.fromEntries(list.map((p, i) => [p, i < half ? 'A' : 'B']));
  return E.logLine({ ...cg, arena: { stage: 'teams', at: now, team, score: { A: 0, B: 0 }, leader: null, spin: null, rounds: [], tied: [], coins: 0, correct: 0, extraMin: 0, asked: [], q: null, last: null, verdict: null, pen: null, tie: null, order: null, result: null, final: null } }, '🎰 SLOT ARENA · Η Τελική Μονομαχία ξεκινά', now);
}
export const setTeam = (cg, pid, t) => (cg?.arena?.stage === 'teams' && (t === 'A' || t === 'B') ? put(cg, { team: { ...cg.arena.team, [pid]: t } }) : cg);
export const teamPids = (cg, t) => Object.entries(cg?.arena?.team || {}).filter(([, x]) => x === t).map(([p]) => p);
export const teamOf = (cg, pid) => cg?.arena?.team?.[pid] || null;
export const teamLabel = (t) => (t === 'A' ? 'ΟΜΑΔΑ Α' : 'ΟΜΑΔΑ Β');
export const teamsReady = (cg) => teamPids(cg, 'A').length > 0 && teamPids(cg, 'B').length > 0;
export function lockTeams(cg, now = Date.now()) {
  if (cg?.arena?.stage !== 'teams' || !teamsReady(cg)) return cg;
  return E.logLine(put(cg, { stage: 'leader' }), `🎰 Ομάδες: Α (${teamPids(cg, 'A').length}) · Β (${teamPids(cg, 'B').length})`, now);
}

// Πόντοι ομάδας: σκορ ομάδας + σε κάθε μέλος της.
function teamPoints(cg, t, n) {
  if (!t || !n) return cg;
  let out = cg;
  for (const p of teamPids(cg, t)) out = E.applyDelta(out, p, { points: n }, { penalty: n < 0, undoable: false });
  return put(out, { score: { ...out.arena.score, [t]: (out.arena.score[t] || 0) + n } });
}

// ---------- Κλήρωση Αρχηγού ----------
export function drawLeader(cg, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'leader' || a.leader) return cg;
  const pid = pick(Object.keys(a.team), rnd);
  return put(cg, { spin: { kind: 'leader', pid, at: now } });
}
export function confirmLeader(cg, now = Date.now()) {
  const a = cg?.arena;
  if (!a || a.stage !== 'leader' || !a.spin?.pid) return cg;
  const out = put(cg, { leader: a.spin.pid, spin: null, stage: 'p1', lockedAt: now });
  return E.logLine(out, `👑 Αρχηγός κλειδώθηκε · απέναντι στο ίδιο το Παιχνίδι (${teamLabel(teamOf(cg, a.spin.pid))})`, now);
}

// ---------- Φάση 1η · Slot ----------
// Γύροι = min(5, παίκτριες − 1): μία δεμένη ανά γύρο, ποτέ η Αρχηγός, ποτέ δύο φορές η ίδια.
export const roundsTotal = (cg) => Math.min(ROUND_MINS.length, Math.max(0, Object.keys(cg?.arena?.team || {}).length - 1));
export const curRound = (cg) => (cg?.arena?.rounds || []).slice(-1)[0] || null;
export function spinSlot(cg, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p1') return cg;
  const last = curRound(cg);
  if (last && !last.res) return cg; // ο τρέχων γύρος δεν καταγράφηκε
  const n = a.rounds.length;
  if (n >= roundsTotal(cg)) return cg;
  const free = Object.keys(a.team).filter((p) => p !== a.leader && !a.tied.includes(p) && !a.rounds.some((r) => r.pid === p));
  if (!free.length) return cg;
  const used = a.rounds.map((r) => r.card);
  const cards = ARENA_CARDS.filter((c) => !used.includes(c.id));
  const r = { n: n + 1, pid: pick(free, rnd), card: pick(cards.length ? cards : ARENA_CARDS, rnd).id, mins: ROUND_MINS[n], at: now, startAt: null, until: null, res: null, extra: 0 };
  return E.logLine(put(cg, { rounds: [...a.rounds, r], tied: [...a.tied, r.pid] }), `🎰 Γύρος ${r.n}/${roundsTotal(cg)} · Κάρτα ${arenaCardOf(r.card).no}: ${arenaCardOf(r.card).title} · ${r.mins}′`, now);
}
const patchRound = (cg, patch) => put(cg, { rounds: cg.arena.rounds.map((r, i, arr) => (i === arr.length - 1 ? { ...r, ...patch } : r)) });
export function startRound(cg, now = Date.now()) {
  const r = curRound(cg);
  if (cg?.arena?.stage !== 'p1' || !r || r.startAt || now - r.at < SPIN_MS) return cg;
  return patchRound(cg, { startAt: now, until: now + r.mins * 60000 });
}
export const roundLeft = (cg, now = Date.now()) => { const r = curRound(cg); return r?.until && !r.res ? Math.max(0, Math.ceil((r.until - now) / 1000)) : 0; };
// ΟΛΟΚΛΗΡΩΘΗΚΕ +3 (ομάδα της) · ΠΑΡΑΒΙΑΣΗ −2 (ομάδα της) & +1′. Η παίκτρια ΔΕΝ λύνεται.
export function recordRound(cg, res, now = Date.now()) {
  const r = curRound(cg);
  if (cg?.arena?.stage !== 'p1' || !r || r.res || !r.startAt) return cg;
  let out = E.withUndo(cg);
  const t = teamOf(cg, r.pid);
  if (res === 'done') out = patchRound(teamPoints(out, t, P.clean), { res: 'done', resAt: now });
  else out = patchRound(teamPoints(out, t, P.viol), { res: 'viol', resAt: now, extra: (r.extra || 0) + P.violMin });
  return E.logLine(out, res === 'done' ? `✅ Γύρος ${r.n}: ΟΛΟΚΛΗΡΩΘΗΚΕ +${P.clean}` : `⚠️ Γύρος ${r.n}: ΠΑΡΑΒΙΑΣΗ ${P.viol} & +${P.violMin}′`, now);
}
export const p1Done = (cg) => { const a = cg?.arena; return !!a && a.stage === 'p1' && a.rounds.length >= roundsTotal(cg) && a.rounds.every((r) => r.res); };
// ΚΛΕΙΔΩΜΑ ΦΑΣΗΣ 1ΗΣ — ΕΝΑΡΞΗ ΦΑΣΗΣ 2ΗΣ: ο χρόνος των ερωτήσεων (24′) ξεκινά.
export function startP2(cg, now = Date.now()) {
  if (!p1Done(cg)) return cg;
  return E.logLine(put(cg, { stage: 'p2', p2At: now, p2Until: now + SECS.questions * 1000 }), '🕯️ ΦΑΣΗ 2Η · ΑΝΑΚΡΙΣΗ ΑΡΧΗΓΟΥ & DEAD-COINS', now);
}

// ---------- Φάση 2η · Ανάκριση ----------
export const qLeft = (cg, now = Date.now()) => (cg?.arena?.stage === 'p2' ? Math.max(0, Math.ceil((cg.arena.p2Until - now) / 1000)) : 0);
// Παίζονται όσες χωράνε στον χρόνο· τελειώνει νωρίτερα αν λυθούν όλες ή τελειώσουν οι 15.
export const questionsOver = (cg, now = Date.now()) => { const a = cg?.arena; return !a || !a.tied.length || a.asked.length >= ARENA_QUESTIONS.length || qLeft(cg, now) <= 0; };
export function nextQuestion(cg, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p2' || (a.q != null && !a.qRes) || questionsOver(cg, now)) return cg;
  const left = ARENA_QUESTIONS.map((_, i) => i).filter((i) => !a.asked.includes(i));
  const q = pick(left, rnd);
  return put(cg, { q, qRes: null, qAt: now, asked: [...a.asked, q], last: null });
}
export function answer(cg, ok, freePid = null, now = Date.now()) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p2' || a.q == null || a.qRes) return cg;
  let out = E.withUndo(cg);
  if (ok) {
    const pid = a.tied.includes(freePid) ? freePid : a.tied[0];
    out = teamPoints(out, teamOf(cg, a.leader), P.correct);
    out = put(out, { tied: a.tied.filter((p) => p !== pid), correct: a.correct + 1, qRes: 'ok', last: { kind: 'ok', pid, at: now } });
    return E.logLine(out, `🔓 Σωστή απάντηση · λύνεται 1 δεμένη · +${P.correct}`, now);
  }
  out = put(out, { coins: a.coins + 1, extraMin: a.extraMin + 1, qRes: 'bad', last: { kind: 'bad', at: now } });
  return E.logLine(out, '💀 Λάθος / υπεκφυγή · +1′ στις δεμένες · +1 DEAD-COIN', now);
}
// Κρίση: DEAD-COINS > σωστές → ποινή · ίσα → μονομαχία 1′ · λιγότερα → πέρασμα (+5 αν 0 DEAD-COINS).
export const verdictOf = (cg) => { const a = cg?.arena; if (!a) return null; if (a.coins === 0) return 'safe'; return a.coins > a.correct ? 'penalty' : a.coins === a.correct ? 'tie' : 'safe'; };
export function endQuestions(cg, now = Date.now()) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p2' || (a.q != null && !a.qRes)) return cg;
  const v = verdictOf(cg);
  let out = put(cg, { stage: 'verdict', verdict: v, verdictAt: now, q: null });
  if (v === 'safe' && a.coins === 0) out = teamPoints(out, teamOf(cg, a.leader), P.zeroCoins);
  return E.logLine(out, `⚖️ Κρίση DEAD-COINS: ${a.coins} DEAD-COINS · ${a.correct} σωστές → ${v === 'penalty' ? 'ΠΟΙΝΗ' : v === 'tie' ? 'ΙΣΟΒΑΘΜΙΑ' : 'ΠΕΡΑΣΜΑ'}`, now);
}
// Ποινή (02:00, ή 01:00 μειωμένη): λύνονται όλες οι δεμένες για να τη συλλάβουν.
export function startPenalty(cg, pid = null, secs = SECS.penalty, now = Date.now()) {
  const a = cg?.arena;
  if (!a || !['verdict', 'tie'].includes(a.stage) || a.pen) return cg;
  const who = pid || a.leader;
  return E.logLine(put(cg, { stage: 'penalty', tied: [], pen: { pid: who, secs, at: now, startAt: null, until: null } }), `💀 Ποινή DEAD-COINS · ${secs / 60}′ σε κανονικό hogtie μόνο με εσώρουχα`, now);
}
export function startPenaltyTimer(cg, now = Date.now()) {
  const p = cg?.arena?.pen;
  if (!p || p.startAt) return cg;
  return put(cg, { pen: { ...p, startAt: now, until: now + p.secs * 1000 } });
}
export const penLeft = (cg, now = Date.now()) => { const p = cg?.arena?.pen; return p?.until ? Math.max(0, Math.ceil((p.until - now) / 1000)) : p ? p.secs : 0; };
// Μονομαχία ισοβαθμίας 1′: η Αρχηγός απέναντι σε 1 παίκτρια της αντίπαλης ομάδας που βγάζει ο κύλινδρος.
export function startTie(cg, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'verdict' || a.verdict !== 'tie') return cg;
  const opp = teamPids(cg, teamOf(cg, a.leader) === 'A' ? 'B' : 'A');
  const pool = opp.length ? opp : Object.keys(a.team).filter((p) => p !== a.leader);
  const left = ARENA_QUESTIONS.map((_, i) => i).filter((i) => !a.asked.includes(i));
  const tie = { rival: pick(pool, rnd), q: left.length ? pick(left, rnd) : null, at: now, until: now + SECS.tie * 1000, res: null };
  return E.logLine(put(cg, { stage: 'tie', tie }), '⚖️ ΙΣΟΒΑΘΜΙΑ DEAD-COINS — 1′ ΜΟΝΟΜΑΧΙΑ', now);
}
export const tieLeft = (cg, now = Date.now()) => (cg?.arena?.tie && !cg.arena.tie.res ? Math.max(0, Math.ceil((cg.arena.tie.until - now) / 1000)) : 0);
// leader | rival = ποια έχασε (παίρνει +1 DEAD-COIN & ποινή 2′) · none = χωρίς νικήτρια → Αρχηγός μειωμένη ποινή 1′.
export function resolveTie(cg, res, now = Date.now()) {
  const a = cg?.arena;
  if (!a || a.stage !== 'tie' || a.tie?.res) return cg;
  let out = put(cg, { tie: { ...a.tie, res, resAt: now } });
  if (res === 'leader') return startPenalty(put(out, { coins: a.coins + 1 }), a.leader, SECS.penalty, now);
  if (res === 'rival') return startPenalty(put(out, { rivalCoins: 1 }), a.tie.rival, SECS.penalty, now);
  return startPenalty(out, a.leader, SECS.tieReduced, now);
}

// ---------- Φάση 3η · Τελική εντολή ----------
export function startP3(cg, now = Date.now()) {
  const a = cg?.arena;
  const ok = a && ((a.stage === 'verdict' && a.verdict === 'safe') || (a.stage === 'penalty' && a.pen));
  if (!ok) return cg;
  return E.logLine(put(cg, { stage: 'p3', p3At: now, tied: [] }), '📜 ΦΑΣΗ 3Η · ΤΕΛΙΚΟΣ ΓΥΡΟΣ ΜΕ ΤΟ ΠΑΙΧΝΙΔΙ', now);
}
export function setOrder(cg, id, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p3' || a.orderStart) return cg;
  const o = id === 'random' ? pick(ARENA_ORDERS, rnd) : arenaOrderOf(id);
  if (!o) return cg;
  return E.logLine(put(cg, { order: o.id, orderAt: now }), `📜 Εντολή ${o.no}: ${o.title}`, now);
}
export const startOrder = (cg, now = Date.now()) => (cg?.arena?.stage === 'p3' && cg.arena.order && !cg.arena.orderStart ? put(cg, { orderStart: now }) : cg);
export function judge(cg, win, now = Date.now(), rnd = Math.random) {
  const a = cg?.arena;
  if (!a || a.stage !== 'p3' || !a.order || !a.orderStart) return cg;
  let out = E.withUndo(cg);
  const t = teamOf(cg, a.leader);
  out = teamPoints(out, t, win ? P.win : P.lose);
  out = put(out, { stage: 'result', result: win ? 'win' : 'lose', resultAt: now, final: win ? null : { kind: pick(FINAL_PENALTIES, rnd).id, secs: SECS.final, startAt: null, until: null } });
  return E.logLine(out, win ? `🏆 ΝΙΚΗ · η Αρχηγός νίκησε το Παιχνίδι · +${P.win} · ΜΕΓΑΛΟ ΔΩΡΟ` : `⛓️ ΗΤΤΑ · ${P.lose} · τελική ποινή 03:00`, now);
}
export function startFinal(cg, now = Date.now()) {
  const f = cg?.arena?.final;
  if (cg?.arena?.stage !== 'result' || !f || f.startAt) return cg;
  return put(cg, { final: { ...f, startAt: now, until: now + f.secs * 1000 } });
}
export const finalLeft = (cg, now = Date.now()) => { const f = cg?.arena?.final; return f?.until ? Math.max(0, Math.ceil((f.until - now) / 1000)) : f ? f.secs : 0; };
export function finishArena(cg, now = Date.now()) {
  const a = cg?.arena;
  if (!a || a.stage !== 'result') return cg;
  return E.logLine(put(cg, { stage: 'end', endAt: now }), `🎰 ΤΕΛΟΣ ΤΕΛΙΚΗΣ ΜΟΝΟΜΑΧΙΑΣ · Α ${a.score.A} · Β ${a.score.B}`, now);
}
export const closeArena = (cg) => ({ ...cg, arena: null });

// Πόσα λεπτά ποινής έχει τώρα κάθε δεμένη: λεπτά κάρτας + παραβιάσεις + +1′ ανά λάθος της Φάσης 2ης.
export const tiedMinutes = (cg, pid) => { const a = cg?.arena; const r = a?.rounds.find((x) => x.pid === pid); return r ? r.mins + (r.extra || 0) + (a.extraMin || 0) : 0; };
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
