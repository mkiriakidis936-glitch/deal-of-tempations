// 14.0.0 · Στιγμιότυπα βραδιάς («⏪ Επαναφορά»): καθαρή λογική, χωρίς βάση, για να ελέγχεται με tests.

export const REWIND_EVERY_MS = 5 * 60 * 1000; // ένα στιγμιότυπο κάθε 5′ όσο αλλάζει η βραδιά
export const REWIND_KEEP = 12; // ≈ 1 ώρα πίσω (+ όσα κρατήθηκαν «πριν από επαναφορά»)
export const REWIND_KEEP_MANUAL = 5;

// Πότε κρατάμε νέο στιγμιότυπο: πρώτη φορά, ή αν πέρασαν 5′ από το τελευταίο.
export function shouldCapture(lastAt, now = Date.now(), every = REWIND_EVERY_MS) {
  const last = Number(lastAt) || 0;
  return !last || now - last >= every;
}

// Σύντομη περιγραφή για να αναγνωρίζει η διοργανώτρια το σημείο: mode, πράξη/φάση, παίκτριες, πρώτη στην κατάταξη.
export function summarizeState(state = {}) {
  const s = state && typeof state === 'object' ? state : {};
  const mg = s.mg && typeof s.mg === 'object' ? s.mg : {};
  const players = Array.isArray(s.players) ? s.players : [];
  const nameOf = (id) => players.find((p) => p && String(p.id) === String(id))?.name || '';
  const scores = mg.score && typeof mg.score === 'object' ? mg.score : (mg.tokens && typeof mg.tokens === 'object' ? mg.tokens : {});
  const top = Object.entries(scores).sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))[0];
  const cg = mg.cg && typeof mg.cg === 'object' ? mg.cg : null;
  const phase = cg ? (cg.status === 'finale' ? 'Φινάλε' : `Πράξη ${(Number(cg.act) || 0) + 1}`) : (mg.phase || s.phase || s.status || '');
  return {
    mode: String(s.mode || ''),
    phase: String(phase || ''),
    players: players.length,
    leader: top ? `${nameOf(top[0]) || top[0]} (${top[1]})` : '',
  };
}

// Ποια στιγμιότυπα σβήνονται: κρατά τα τελευταία REWIND_KEEP αυτόματα και τα τελευταία REWIND_KEEP_MANUAL «πριν από επαναφορά».
// list: [{ id, created, kind }] οποιαδήποτε σειρά.
export function pruneList(list = [], keep = REWIND_KEEP, keepManual = REWIND_KEEP_MANUAL) {
  const newest = [...list].sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0));
  const auto = newest.filter((r) => r.kind !== 'before-restore');
  const manual = newest.filter((r) => r.kind === 'before-restore');
  return [...auto.slice(keep), ...manual.slice(keepManual)].map((r) => r.id);
}
