// 32.1.0 · ⚡ Speed round (23): 60″ — 10 γρήγορες εντολές στη σειρά από την TV, 6″ η καθεμία.
// Κάθε παίκτρια πατά «✓ ΤΟ ΕΚΑΝΑ» στο κινητό· +1 πόντος για κάθε εντολή που πρόλαβε.
import * as E from './campaignEngine.js';

export const SPEED_CMDS = [
  '👟 Βγάλε ένα παπούτσι', '🧦 Βγάλε μια κάλτσα', '🙌 Χέρια ψηλά', '🩰 Στάση στις μύτες', '✝️ Στάση «Τ»',
  '🦩 Στο ένα πόδι', '🙇 Χέρια πίσω από την πλάτη', '🦶 Πόδια ενωμένα', '😴 Κλειστά μάτια', '💃 Μία στροφή',
  '🧎 Γονατιστή', '🤫 Σιωπή — ούτε λέξη', '🪑 Κάτσε στο πάτωμα', '🫡 Προσοχή!', '😂 Γέλα δυνατά',
];
export const SPEED_N = 10;
export const SPEED_STEP_MS = 6000;
export const SPEED_LEAD_MS = 3000;

export function startSpeed(cg, pids = [], now = Date.now(), rnd = Math.random) {
  if (!pids.length) return cg;
  const pool = [...SPEED_CMDS].sort(() => rnd() - 0.5).slice(0, SPEED_N);
  return E.logLine({ ...cg, speed: { at: now, pids, cmds: pool, ok: Object.fromEntries(pids.map((p) => [p, []])), done: false, doneAt: null } }, '⚡ Speed round · 60″', now);
}
export const speedEndAt = (s) => s.at + SPEED_LEAD_MS + SPEED_N * SPEED_STEP_MS;
export function speedIndex(s, now = Date.now()) {
  if (!s || now < s.at + SPEED_LEAD_MS) return -1;
  const i = Math.floor((now - s.at - SPEED_LEAD_MS) / SPEED_STEP_MS);
  return i < SPEED_N ? i : SPEED_N;
}
// Από το κινητό: { i } = η εντολή που εκτέλεσε. Μετρά μόνο αν είναι η τρέχουσα εντολή.
export function applySpeed(cg, pid, i, now = Date.now()) {
  const s = cg?.speed;
  if (!s || s.done || !s.pids.includes(pid) || speedIndex(s, now) !== i || i < 0 || i >= SPEED_N) return { cg, line: '' };
  const mine = s.ok[pid] || [];
  if (mine.includes(i)) return { cg, line: '' };
  return { cg: { ...cg, speed: { ...s, ok: { ...s.ok, [pid]: [...mine, i] } } }, line: '' };
}
export function finishSpeed(cg, now = Date.now()) {
  const s = cg?.speed;
  if (!s || s.done) return cg;
  let out = E.withUndo(cg);
  for (const p of s.pids) { const n = (s.ok[p] || []).length; if (n) out = E.applyDelta(out, p, { points: n }, { undoable: false }); }
  const best = [...s.pids].sort((a, b) => (s.ok[b] || []).length - (s.ok[a] || []).length)[0];
  return E.logLine({ ...out, speed: { ...s, done: true, doneAt: now } }, `⚡ Speed round: πρώτη με ${(s.ok[best] || []).length}/${SPEED_N}`, now);
}
export const closeSpeed = (cg) => ({ ...cg, speed: null });
