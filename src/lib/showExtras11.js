import { sessionNow } from './sessionClock.js';
// 11.0.0 · ⭐ Χρυσή ερώτηση & 🎲 Τυχαίο γεγονός ηπείρου — καθαρές συναρτήσεις (Tablet, τεστ).
import * as E from './campaignEngine.js';
import { GOLDEN_QS, GOLDEN_POINTS, GOLDEN_SECS, goldenOf, TWISTS } from '../data/modes/showExtras11.js';

const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Παίκτρια';
export const goldenOpen = (cg, now = sessionNow()) => !!(cg?.golden && !cg.golden.done && now <= cg.golden.until);

export const goldenOrder = (g, q) => g.order || q.o.map((_, i) => i);
export function goldenPreview(cg, pid) {
  const s = E.statsOf(cg, pid);
  if (s.flags?.frozenAct === cg.act) return 0;
  const doubled = cg.actRule?.id === 'double' && cg.actRule.act === cg.act;
  return GOLDEN_POINTS * (doubled ? 2 : 1) * (s.flags?.double ? 2 : 1);
}
// Μία ανά πράξη, σε ενεργή πράξη.
export function canGolden(cg) {
  if (!cg || cg.status !== 'active') return 'μόνο σε ενεργή πράξη';
  if (goldenOpen(cg)) return 'τρέχει ήδη Χρυσή ερώτηση';
  if (cg.golden?.act === (cg.act || 0)) return 'έγινε ήδη σε αυτή την πράξη';
  return '';
}
export function startGolden(cg, rnd = Math.random, now = sessionNow()) {
  if (canGolden(cg)) return cg;
  const used = new Set(cg.goldenUsed || []);
  const pool = GOLDEN_QS.filter((q) => !used.has(q.id));
  const list = pool.length ? pool : GOLDEN_QS;
  const q = list[Math.floor(rnd() * list.length) % list.length];
  const order = q.o.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return E.logLine({ ...cg, golden: { id: q.id, order, at: now, until: now + GOLDEN_SECS * 1000, act: cg.act || 0, answers: {}, winner: null, done: false }, goldenUsed: [...used, q.id].slice(-60) }, `⭐ Χρυσή ερώτηση: ${q.q}`, now);
}
// Η πρώτη σωστή κερδίζει. Κάθε παίκτρια απαντά μία φορά.
export function answerGolden(cg, pid, opt, players = [], now = sessionNow()) {
  const g = cg?.golden;
  if (cg.finalLock || cg.status !== 'active' || !goldenOpen(cg, now) || !cg.players?.[pid] || g.answers?.[pid] != null) return cg;
  const q = goldenOf(g.id);
  if (!q || !Number.isInteger(opt) || opt < 0 || opt >= q.o.length) return cg;
  let out = { ...cg, golden: { ...g, answers: { ...g.answers, [pid]: opt } } };
  if (opt === q.a && !g.winner) {
    out = E.applyDelta(out, pid, { points: GOLDEN_POINTS }, { eid: `golden:${g.at}`, why: 'Χρυσή ερώτηση' });
    const award = E.statsOf(out, pid).points - E.statsOf(cg, pid).points;
    out = { ...out, golden: { ...out.golden, winner: pid, award, done: true, doneAt: now }, winFx: { pid, at: now } };
    out = E.logLine(out, `⭐ ${nameOf(players, pid)} βρήκε πρώτη τη Χρυσή ερώτηση: +${award} πόντοι!`, now);
  }
  return out;
}
export function endGolden(cg, now = sessionNow()) {
  if (!cg?.golden || cg.golden.done) return cg;
  return E.logLine({ ...cg, golden: { ...cg.golden, done: true, doneAt: now } }, '⭐ Η Χρυσή ερώτηση έκλεισε χωρίς νικήτρια.', now);
}

// 🎲 Γεγονός ηπείρου: μία φορά ανά πράξη, τυχαίο από τα γεγονότα της τρέχουσας ηπείρου.
export function canTwist(cg) {
  if (!cg || cg.status !== 'active') return 'μόνο σε ενεργή πράξη';
  if (cg.twist?.act === (cg.act || 0)) return 'έγινε ήδη σε αυτή την πράξη';
  let a = null; try { a = E.currentAct(cg); } catch { /* */ }
  if (!TWISTS[a?.continent]?.length) return 'δεν υπάρχουν γεγονότα για αυτή την ήπειρο';
  return '';
}
export function startTwist(cg, players = [], rnd = Math.random, now = sessionNow()) {
  if (canTwist(cg)) return cg;
  const a = E.currentAct(cg);
  const list = TWISTS[a.continent];
  const t = list[Math.floor(rnd() * list.length) % list.length];
  const ids = players.map((p) => p.id).filter((id) => cg.players?.[id]);
  if (!ids.length) return cg;
  let rank = []; try { rank = E.ranking(cg, players).map((r) => r.id).filter((id) => ids.includes(id)); } catch { rank = ids; }
  const pids = t.who === 'all' ? ids : t.who === 'leader' ? [rank[0]] : t.who === 'last' ? [rank[rank.length - 1]] : [ids[Math.floor(rnd() * ids.length) % ids.length]];
  let out = cg;
  for (const pid of pids.filter(Boolean)) out = E.applyDelta(out, pid, t.d, { penalty: (t.d.points || 0) < 0 || (t.d.loot || 0) < 0, eid: `twist:${now}:${pid}`, why: t.title });
  out = { ...out, twist: { id: t.id, cont: a.continent, at: now, act: cg.act || 0, pids } };
  return E.logLine(out, `${t.icon} ${t.title} ${t.text}${t.who === 'all' ? '' : ` · ${pids.map((id) => nameOf(players, id)).join(', ')}`}`, now);
}
export const twistOf = (tw) => (tw ? (TWISTS[tw.cont] || []).find((t) => t.id === tw.id) || null : null);
