// 28.0.0 · 🔐 ESCAPE EXPERIENCE
// 21 · Κατανεμημένοι γρίφοι: κάθε κομμάτι πληροφορίας (p.split) έχει συσκευή, «πότε» (μετά από γρίφο) και «ποια ομάδα».
//      Όταν δεν υπάρχουν τόσες συσκευές, τα κομμάτια πάνε κυκλικά: κινητό 5 → κινητό 1 κ.λπ. · TV 2 / TV 3 → TV 1.
// 23 · Αλληλεξαρτώμενα δωμάτια (αυτόματα): όταν μια ομάδα λύνει γρίφο, η επόμενη ομάδα παίρνει ένα βοηθητικό στοιχείο
//      για τον δικό της ανοιχτό γρίφο (την επόμενη υπόδειξή του).
export const GIFTS_MAX = 20;
const phoneNo = (dev) => (/^p(\d+)$/.test(dev || '') ? Number(dev.slice(1)) : 0);
const isTv = (dev) => /^tv\d?$/.test(dev || '');
// Το κομμάτι φαίνεται τώρα σε αυτή την ομάδα;
export function shown(s, team, r) {
  if (s.team && team && s.team !== team.id) return false;
  if (s.after && !r?.solved?.[s.after]) return false;
  return true;
}
// Κινητό της παίκτριας στη θέση `slot` (1…n) μιας ομάδας με n παίκτριες.
export function piecesForPhone(p, team, r, slot) {
  const n = Math.max(1, team?.pids?.length || 1);
  return (p?.split || []).filter((s) => phoneNo(s.dev) && ((phoneNo(s.dev) - 1) % n) + 1 === slot && shown(s, team, r));
}
// Μία TV για όλες: τα κομμάτια της TV 2 και TV 3 φαίνονται στην TV 1.
export const piecesForTv = (p, team, r) => (p?.split || []).filter((s) => isTv(s.dev) && shown(s, team, r));
export const piecesForTablet = (p, team, r) => (p?.split || []).filter((s) => s.dev === 'tablet' && shown(s, team, r));

// ---- 23 · αυτόματη σύνδεση ομάδων ----
function openOf(d, r) {
  return (d?.puzzles || []).filter((p) => !r.solved[p.id] && (!p.room || r.open.includes(p.room)) && !(p.needPuzzles || []).some((x) => !r.solved[x]));
}
export function linkSolve(e, team, now = Date.now()) {
  const teams = e?.teams || [];
  if (teams.length < 2 || !team) return e;
  const next = teams[(teams.findIndex((t) => t.id === team.id) + 1) % teams.length];
  const r = e.runs[next.id]; const d = e.defs[r?.def];
  if (!r || r.outcome) return e;
  const given = (r.gifts || []).map((g) => g.key);
  for (const p of openOf(d, r)) {
    const used = (r.hints?.[p.id] || 0) + given.filter((k) => k.startsWith(p.id + ':')).length;
    const text = (p.hints || [])[used];
    if (!text) continue;
    const gift = { key: `${p.id}:${used}`, puzzle: p.id, title: p.title, text, from: team.id, fromName: team.name, at: now };
    return { ...e, runs: { ...e.runs, [next.id]: { ...r, gifts: [...(r.gifts || []), gift].slice(-GIFTS_MAX) } } };
  }
  return e;
}
export const giftsOf = (r) => r?.gifts || [];
