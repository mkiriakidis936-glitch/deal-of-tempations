// 21.1.0 · Όρια από τη φόρμα (/forms → movieProfile) για τα παιχνίδια της v21.
// Για κάθε ρόλο που ΔΕΧΕΤΑΙ τη δράση (δεμένη, στόχος…) βγάζει τι δεν επιτρέπει η παίκτρια. Χωρίς φόρμα = χωρίς περιορισμό.
// Το Tablet: ⚠️ στην επιλογή, δεν ξεκινά με ρόλο που παραβιάζει όριο, και οι προτάσεις ρόλων τις αποφεύγουν.

export const LIMIT_LABELS = {
  hogtieOk: 'πλήρες hogtie', cuffsOk: 'χειροπέδες / δέσιμο', chairOk: 'δέσιμο σε καρέκλα', tickleOk: 'γαργάλημα',
  shoesOffOk: 'βγάλσιμο παπουτσιών & καλτσών', toesOk: 'σχοινί στα μεγάλα δάχτυλα', blindfoldOk: 'μάσκα ύπνου', nightOk: 'νυχτερινές δοκιμασίες',
};
const profileOf = (players = [], pid) => players.find((p) => p.id === pid)?.movieProfile || null;
const no = (profile, key) => !!profile && profile[key] === false;

// Τι χρειάζεται ένας ρόλος παιχνιδιού: από το δέσιμό του (bind) και από το κείμενο της δοκιμασίας.
export function roleNeeds(def, roleKey) {
  const r = def?.roles?.[roleKey];
  if (!r) return [];
  const need = new Set();
  const b = r.bind || {};
  if (b.hands === 'hogtie') need.add('hogtieOk');
  if (['cuffs_front', 'cuffs_back', 'tied_back', 'tied_front', 'tied_up'].includes(b.hands) || b.feet === 'tied') need.add('cuffsOk');
  if (b.hands === 'chair') need.add('chairOk');
  if (b.feet === 'toes') need.add('toesOk');
  if (b.mask) need.add('blindfoldOk');
  if (r.bind) {
    const text = `${def.setup || ''} ${def.middle || ''} ${def.card?.text || ''}`;
    if (/γαργάλ/i.test(text)) need.add('tickleOk');
    if (/κάλτσ|ξυπόλυτ|γυμν.*πέλμ/i.test(text)) need.add('shoesOffOk');
  }
  return [...need];
}
// Ποια όρια παραβιάζει η παίκτρια σε αυτόν τον ρόλο (λίστα ετικετών).
export function roleIssues(def, roleKey, players, pid) {
  const p = profileOf(players, pid);
  return roleNeeds(def, roleKey).filter((k) => no(p, k)).map((k) => LIMIT_LABELS[k]);
}
export function gameIssues(def, roles = {}, players = []) {
  return Object.entries(roles).flatMap(([k, pid]) => (pid ? roleIssues(def, k, players, pid).map((l) => ({ pid, role: k, label: l })) : []));
}
// Ξεκίνημα: στα στάδια 1–2 (παπούτσια/κάλτσες) δεν μπαίνει όποια έκλεισε το βγάλσιμο· στο Στάδιο 3 ελέγχεται το δέσιμο.
export const skipsShoes = (players, pid) => no(profileOf(players, pid), 'shoesOffOk');
export function stage3Issues(players, { chair, hog } = {}) {
  const out = [];
  const pc = profileOf(players, chair); const ph = profileOf(players, hog);
  if (no(pc, 'chairOk')) out.push({ pid: chair, label: LIMIT_LABELS.chairOk });
  if (no(pc, 'tickleOk')) out.push({ pid: chair, label: LIMIT_LABELS.tickleOk });
  if (no(ph, 'hogtieOk')) out.push({ pid: hog, label: LIMIT_LABELS.hogtieOk });
  if (no(ph, 'tickleOk')) out.push({ pid: hog, label: LIMIT_LABELS.tickleOk });
  return out;
}
// Ασφάλεια από το PDF — φαίνεται στο Tablet σε κάθε φυσική δοκιμασία.
export const SAFETY_RULES = [
  ['⛓️ Χειροπέδες & σχοινιά', 'Να μην κλείνουν απότομα πάνω σε δέρμα ή αρθρώσεις και να ανοίγουν/λύνονται αμέσως μόλις λήξει ο χρόνος ή δοθεί εντολή διακοπής.'],
  ['🧵 Λεπτό σχοινί στα μεγάλα δάχτυλα', 'Δέσιμο σταθερό αλλά με άνετο περιθώριο, ώστε να μη σφίγγει υπερβολικά στην κίνηση και στο τέντωμα.'],
  ['🪢 Πλήρες hogtie', 'Πάντα με επίβλεψη, άνετη στάση κορμού και σαφές χρονικό όριο (90″–180″), χωρίς τραβήγματα ή απότομες ανατροπές θέσης.'],
];
