// 25.0.0 · Ρυθμίσεις από το Admin (media overrides) χωρίς να φορτώνεται ο κώδικας του παιχνιδιού σε κάθε σελίδα.
// Το brandArt δημοσιεύει τις ρυθμίσεις· κάθε κομμάτι του παιχνιδιού (DEAL, Βραδιά, World, 24.0.0…) τις παίρνει
// μόλις φορτωθεί (αμέσως την τρέχουσα τιμή) και σε κάθε αλλαγή. Έτσι Site και κινητά δεν κατεβάζουν τις μηχανές του παιχνιδιού.
let last = null;
const subs = new Map();
export function publishSettings(o = {}) {
  last = o || {};
  for (const [key, list] of subs) for (const fn of list) { try { fn(last[key], last); } catch { /* μία ρύθμιση δεν σπάει τις άλλες */ } }
}
export function onSetting(key, fn) {
  if (!subs.has(key)) subs.set(key, []);
  subs.get(key).push(fn);
  if (last) { try { fn(last[key], last); } catch { /* ό.π. */ } }
}
