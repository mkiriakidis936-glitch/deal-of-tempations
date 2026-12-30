// 28.2.0 · 🗺️ Η ΟΔΟΣ: 15 στάσεις (0–14) σαν χάρτης· η κοπέλα προχωρά από στάση σε στάση ως τη ✝️ Σταύρωση «Τ».
// Ο host αποφασίζει πότε προχωρά (Tablet: ▶ Επόμενη / ◀ Πίσω). Μόνο μέσα στη βραδιά (cg.odos).
export const STATIONS = [
  { pose: 'w4_cuffs_arrest', name: 'Σύλληψη με τα τακούνια' },
  { pose: 'w2_cuffs', name: 'Χειροπέδες, χέρια πίσω από την πλάτη' },
  { pose: 'w4_cuffs_ankle', name: 'Χειροπέδες στους αστραγάλους με τις πλατφόρμες' },
  { pose: 'w4_cuffs_flipflops', name: 'Χειροπέδες πίσω και μόνο σαγιονάρες' },
  { pose: 'w2_feettoes', name: 'Δέσιμο ποδιών και μεγάλων δαχτύλων' },
  { pose: 'w4_hogtie_rug', name: 'Hogtie στο χαλί με τις γούνινες παντόφλες' },
  { pose: 'w4_hogtie_sofa', name: 'Hogtie στον καναπέ, τα παπούτσια κρέμονται' },
  { pose: 'w3_tickle_tiptoe', name: 'Γαργάλημα δεμένη στις μύτες' },
  { pose: 'w4_armsup_spreader', name: 'Χέρια ψηλά και spreader bar' },
  { pose: 'w2_bed', name: 'Στο κρεβάτι, χέρια και πόδια ανοιχτά' },
  { pose: 'w2_tiptoe', name: 'Χέρια δεμένα ψηλά, πόδια δεμένα ενωμένα, στις μύτες' },
  { pose: 'w4_xcross', name: 'Σταύρωση σε Χ' },
  { pose: 'w4_foot_stocks', name: 'Ξύλο σε καρπούς και αστραγάλους' },
  { pose: 'w4_souvla', name: 'Σούβλα, μεταφορά από το Α στο Β' },
  { pose: 'tcross', name: 'Η Σταύρωση «Τ»' },
];
export const LAST = STATIONS.length - 1;
export const SHOW_MS = 8000; // πόσο μένει μεγάλη η φωτογραφία της στάσης στην TV όταν φτάνει
export const odosSlot = (n) => `odos_${n}`;

export function odosStart(cg, pid, now = Date.now()) {
  if (!cg || !pid) return cg;
  return { ...cg, odos: { pid, at: 0, since: now, passed: [now] } };
}
export function odosNext(cg, now = Date.now()) {
  const o = cg?.odos; if (!o || o.at >= LAST) return cg;
  return { ...cg, odos: { ...o, at: o.at + 1, since: now, passed: [...(o.passed || []), now] } };
}
export function odosBack(cg, now = Date.now()) {
  const o = cg?.odos; if (!o || o.at <= 0) return cg;
  return { ...cg, odos: { ...o, at: o.at - 1, since: now, passed: (o.passed || []).slice(0, -1) } };
}
export function odosEnd(cg) {
  if (!cg?.odos) return cg;
  const { odos, ...rest } = cg; void odos; return rest;
}
// TV: η φωτογραφία της στάσης ανοίγει μεγάλη όταν φτάνει (και στη 14 μένει)
export const odosBig = (o, now = Date.now()) => !!o && (o.at === LAST || now - (o.since || 0) < SHOW_MS);
// TV: δίνει τη θέση της στη δοκιμασία που τρέχει, σε κάρτα που άνοιξε μετά την τελευταία στάση και στο φινάλε.
export const odosTvVisible = (cg) => !!cg?.odos && cg.status !== 'finale' && !(cg.trial && !cg.trial.done) && !((cg.card?.at || 0) > (cg.odos.since || 0));
