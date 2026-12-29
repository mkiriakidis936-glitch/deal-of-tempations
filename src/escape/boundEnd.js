// 27.2.0 · 🔐 Δεμένες στο Escape — τέλος: Τροχός ποινής για όσες έμειναν δεμένες (μία-μία, από το Tablet).
import { spinWheel, isFree } from '../lib/movieGamesEngine.js';
import { boundLosers, boundCfg } from './bound.js';

const spinFor = (cg, pid, wheel, now) => spinWheel(cg, wheel, pid, { reason: 'escape', now }).cg;

// Όποια έχει κερδίσει ελευθερία από τους Τροχούς μένει έξω από την ποινή.
export const losersOf = (cg) => boundLosers(cg?.escRoom?.bound).filter((id) => !isFree(cg, id));
// Όσο τρέχει άλλος Τροχός δεν γυρίζει δεύτερος από πάνω (θα έσβηνε την ποινή που παίζεται).
export const wheelBusy = (cg) => !!cg?.wheel && !cg.wheel.done;

// Πατήθηκε «■ Τέλος Escape»: κρατά τις χαμένες στο cg.escBound και γυρίζει τον Τροχό για την πρώτη.
export function endBound(cg, now = Date.now()) {
  const e = cg?.escRoom; const b = e?.bound;
  if (!b) return cg;
  const losers = losersOf(cg);
  if (!losers.length) return cg;
  const def = e.defs[e.runs[e.teams[0]?.id]?.def];
  const wheel = Number(boundCfg(def).wheel) || 4;
  if (wheelBusy(cg)) return { ...cg, escBound: { losers, spun: [], wheel, at: now } };
  const out = { ...cg, escBound: { losers, spun: [losers[0]], wheel, at: now } };
  return spinFor(out, losers[0], wheel, now);
}
export const nextLoser = (cg) => { const q = cg?.escBound; return q ? q.losers.find((id) => !q.spun.includes(id)) || null : null; };
export function spinNextLoser(cg, now = Date.now()) {
  const pid = nextLoser(cg); if (!pid || wheelBusy(cg)) return cg;
  const q = cg.escBound;
  return spinFor({ ...cg, escBound: { ...q, spun: [...q.spun, pid] } }, pid, q.wheel, now);
}
