// 33.3.0 · Κατάσταση εμφάνισης & δεσιμάτων (καθαρή λογική).
export const ITEMS = [
  { id: 'shoeL', label: 'Αρ. παπούτσι εκτός', re: /αριστερού παπουτσιού/i },
  { id: 'shoeR', label: 'Δεξί παπούτσι εκτός', re: /δεξιού παπουτσιού/i },
  { id: 'sockL', label: 'Αρ. κάλτσα εκτός', re: /αριστερής κάλτσας/i },
  { id: 'sockR', label: 'Δεξιά κάλτσα εκτός', re: /δεξιάς κάλτσας/i },
  { id: 'barefoot', label: 'Ξυπόλητη', re: /ξυπόλητ/i },
  { id: 'mask', label: 'Μάσκα ύπνου', re: /μάσκα|κλειστά μάτια/i, tied: true },
  { id: 'wrists', label: 'Δεμένοι καρποί', re: /καρπ|χεριών|δέσιμο τα χέρια|δεμένα χέρια|χέρια (δεμένα|και πόδια)|& πόδια/i, tied: true },
  { id: 'ankles', label: 'Δεμένα πόδια', re: /δεμένους αστραγάλους|δεμένοι αστράγαλοι|αστραγάλους με|δέσιμο.*(ποδιών|πόδια)|χέρια (&|και) πόδια/i, tied: true },
  { id: 'cuffs', label: 'Χειροπέδες', re: /χειροπέδ/i, tied: true },
  { id: 'hogtie', label: 'Hogtie', re: /hogtie/i, tied: true },
  { id: 'bound', label: 'Δεμένη (άλλο)', re: /(?!)/, tied: true },
  { id: 'chair', label: 'Δεμένη σε καρέκλα', re: /(δεμέν|δέσιμο).*καρέκλα/i, tied: true },
];
export const CHECK_MINUTES = 5;

export const itemsFromTitle = (title) => {
  const t = String(title || '');
  const ids = ITEMS.filter((i) => i.re.test(t)).map((i) => i.id);
  if (/καλτσών/i.test(t)) ids.push('sockL', 'sockR');
  // Δέσιμο που δεν ταιριάζει σε συγκεκριμένη κατηγορία δεν πρέπει να χαθεί.
  if (/δεμέν|δέσιμο|σούβλα/i.test(t) && !ids.some((id) => ITEMS.find((i) => i.id === id).tied)) ids.push('bound');
  return ids;
};
// flags: { [pid]: { [itemId]: από πότε } }
export const add = (flags, pid, ids, now) => ({ ...flags, [pid]: { ...Object.fromEntries(ids.map((id) => [id, now])), ...flags[pid] } });
export const toggle = (flags, pid, id, now) => {
  const mine = { ...flags[pid] };
  if (id in mine) delete mine[id]; else mine[id] = now;
  return { ...flags, [pid]: mine };
};
// Λύσιμο: φεύγουν δεσίματα & μάσκα, τα ρούχα μένουν.
export const releaseAll = (flags) => Object.fromEntries(Object.entries(flags).map(([pid, mine]) => [pid,
  Object.fromEntries(Object.entries(mine).filter(([id]) => !ITEMS.find((i) => i.id === id)?.tied))]));
export const overdue = (mine = {}, now = Date.now()) => ITEMS.some((i) => i.tied && i.id in mine && now - mine[i.id] >= CHECK_MINUTES * 60000);
