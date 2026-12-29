// 27.2.0 · 🔐 Δεμένες στο Escape — φωτογραφίες (Admin → Φωτογραφίες → 🔐 Δεμένες στο Escape)
// Α: κάθε δέσιμο δεμένο (TV 16:9 + κινητό 9:16) · Β: η στιγμή που λύνεται (TV) · Γ: 8 σκηνές (TV + κινητό).
// Το καλοκαίρι δείχνονται αυτόματα οι καλοκαιρινές όπου υπάρχουν.
import { movieArt } from '../lib/movieArt.js';
import { lockedCount } from './bound.js';

export const poseArt = (pose, phone = false) => movieArt(`esc_bp_${pose}${phone ? '_m' : ''}`) || '';
export const unlockArt = (pose) => movieArt(`esc_bu_${pose}`) || poseArt(pose);
export const sceneArt = (n, phone = false) => movieArt(`esc_bs_${n}${phone ? '_m' : ''}`) || '';

// Πολλές ομάδες στην TV: όποια παίζει ακόμα με τον λιγότερο χρόνο, αλλιώς όποια έμεινε από χρόνο.
export function boundRun(e, leftOf) {
  const runs = (e?.teams || []).map((t) => e.runs[t.id]).filter(Boolean);
  const live = runs.filter((r) => !r.outcome).sort((a, b) => (leftOf(a) ?? Infinity) - (leftOf(b) ?? Infinity));
  return live[0] || runs.find((r) => r.timeout) || runs[0] || null;
}

// Σε ποια σκηνή είμαστε (1–7· η 8 είναι ο Τροχός μετά το τέλος)
export function boundScene(b, run, left) {
  if (!b) return 0;
  const ids = Object.keys(b.players);
  const opened = ids.reduce((s, id) => s + b.players[id].locks.filter((l) => l.open).length, 0);
  const tied = ids.filter((id) => lockedCount(b, id) > 0);
  if (!tied.length) return 7;
  if (run?.timeout) return 6; // μόνο όταν τέλειωσε ο χρόνος, όχι όταν κέρδισαν
  if (!run?.outcome && left != null && left < 60000) return 5;
  if (tied.length < ids.length) return 4;
  if (opened === 0) return 1;
  if (opened === 1) return 2;
  return 3;
}
