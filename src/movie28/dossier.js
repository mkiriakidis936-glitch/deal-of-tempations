// 28.0.0 · 🌍 Η ΤΑΙΝΙΑ · 13 · Πλήρης φάκελος καταζητούμενης — καταγραφή τη στιγμή που γίνεται κάθε γεγονός.
// Μένει μόνο μέσα στη βραδιά (cg.dossier). Καθαρές συναρτήσεις: καμία εξάρτηση από τα engines.
export const DOSSIER_MAX = 80;
export const KINDS = {
  warrant: '🚨 Έκδοση εντάλματος',
  warrant_off: '✅ Λήξη εντάλματος',
  arrest: '⛓️ Σύλληψη',
  court: '⚖️ Απόφαση δικαστηρίου',
  fine: '💸 Πρόστιμο',
  jail: '🔒 Φυλακή',
  release: '🔓 Αποφυλάκιση',
};
export function rec(cg, pid, kind, data = {}, now = Date.now()) {
  if (!cg || !pid || !KINDS[kind]) return cg;
  const list = Array.isArray(cg.dossier?.[pid]) ? cg.dossier[pid] : [];
  return { ...cg, dossier: { ...(cg.dossier || {}), [pid]: [...list, { kind, at: now, act: cg.act || 0, ...data }].slice(-DOSSIER_MAX) } };
}
export const entriesOf = (cg, pid) => (Array.isArray(cg?.dossier?.[pid]) ? cg.dossier[pid] : []);
// Ο φάκελος μιας παίκτριας: ενεργά/προηγούμενα εντάλματα με αιτία, συλλήψεις, αποφάσεις, πρόστιμα, φυλακή.
export function dossierOf(cg, pid) {
  const all = entriesOf(cg, pid);
  const warrants = [];
  for (const e of all) {
    if (e.kind === 'warrant') warrants.push({ at: e.at, act: e.act, reason: e.reason || '', closedAt: null });
    if (e.kind === 'warrant_off') { const w = [...warrants].reverse().find((x) => !x.closedAt); if (w) w.closedAt = e.at; }
  }
  const active = cg?.players?.[pid]?.flags?.warrant ? warrants.filter((w) => !w.closedAt).slice(-1) : [];
  return {
    active,
    past: warrants.filter((w) => !active.includes(w)),
    arrests: all.filter((e) => e.kind === 'arrest'),
    court: all.filter((e) => e.kind === 'court'),
    fines: all.filter((e) => e.kind === 'fine'),
    jail: all.filter((e) => e.kind === 'jail' || e.kind === 'release'),
    all,
  };
}
