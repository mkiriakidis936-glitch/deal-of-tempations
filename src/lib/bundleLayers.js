// 26.1.1 · Μαζικό ανέβασμα από τον Χάρτη: κάθε αρχείο πάει στη σωστή εποχή από το ΟΝΟΜΑ του
// («…_summer.jpg» → ☀️ Καλοκαιρινές, αλλιώς ❄️), από όποια σελίδα κι αν το ρίξεις.
import { summerName } from './season.js';
import { photoKey } from './photoMatch.js';

// Οι καλοκαιρινές θέσεις: ίδιες με τις χειμωνιάτικες, με όνομα «…_summer». Η ενσωματωμένη χειμερινή δεν μετράει.
export const asSummer = (list = []) => list.map((e) => (e.filename ? { ...e, filename: summerName(e.filename), ...(e.status === 'default' ? { url: '', status: 'missing' } : {}) } : e));

// lists = { winter: [...], summer: [...] } · current = η σελίδα που είσαι. Κερδίζει η σελίδα σου, μετά η άλλη εποχή.
export function bundleLayers(lists, current, keyOf) {
  const other = current === 'summer' ? 'winter' : 'summer';
  const names = {}; const exact = {}; const want = {};
  for (const l of [current, other]) {
    names[l] = new Set(); exact[l] = new Set(); want[l] = new Map();
    for (const e of lists[l] || []) {
      if (e.filename) { names[l].add(keyOf(e.filename)); exact[l].add(photoKey(e.filename)); }
      for (const n of [e.filename, ...(e.aliases || [])]) {
        if (!n) continue;
        const k = keyOf(n);
        if (!want[l].has(k)) want[l].set(k, []);
        want[l].get(k).push({ ...e, layer: l });
      }
    }
  }
  // Πρώτα ολόκληρο το όνομα: το keyOf κόβει τα μεγάλα ονόματα και χάνει το «_summer» στο τέλος τους.
  const layerOf = (name) => {
    const x = photoKey(name); const k = keyOf(name);
    if (exact[current].has(x)) return current;
    if (exact[other].has(x)) return other;
    return !names[current].has(k) && names[other].has(k) ? other : current;
  };
  return { layerOf, wantOf: (name) => want[layerOf(name)].get(keyOf(name)) || [] };
}
