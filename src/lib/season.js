// 23.3.0 · Summer Edition: «Χειμώνας / Καλοκαίρι / Αυτόματα ανά μήνα» (Admin → Φωτογραφίες → ☀️ Εποχή).
// Οι καλοκαιρινές φωτογραφίες αποθηκεύονται στο overrides.summer, στην ΙΔΙΑ μορφή με τις κανονικές.
// Το καλοκαίρι, κάθε θέση που έχει καλοκαιρινή φωτογραφία τη δείχνει· όπου δεν έχει, μένει η τωρινή (τίποτα δεν σπάει).
export const SEASON_DEFAULT = { mode: 'winter', months: [6, 7, 8, 9] };
export const SUMMER_KEY = 'summer';
const SKIP = new Set(['photoHistory']);

export function seasonOf(o = {}, now = new Date()) {
  const s = { ...SEASON_DEFAULT, ...(o.season || {}) };
  if (s.mode === 'summer') return 'summer';
  if (s.mode === 'auto') return (s.months || []).includes(now.getMonth() + 1) ? 'summer' : 'winter';
  return 'winter';
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const filled = (v) => v !== '' && v != null && !(Array.isArray(v) && !v.some(filled));
// Η καλοκαιρινή τιμή κερδίζει μόνο όπου υπάρχει· πίνακες με id ενώνονται ανά id, οι υπόλοιποι ανά θέση.
export function mergeSummer(base, summer) {
  if (!filled(summer)) return base;
  if (Array.isArray(summer)) {
    const b = Array.isArray(base) ? [...base] : [];
    if (summer.some((x) => isObj(x) && x.id)) {
      for (const it of summer) {
        if (!isObj(it) || !it.id) continue;
        const at = b.findIndex((x) => isObj(x) && x.id === it.id);
        if (at === -1) b.push(it); else b[at] = mergeSummer(b[at], it);
      }
      return b;
    }
    summer.forEach((v, i) => { if (filled(v)) b[i] = mergeSummer(b[i], v); });
    return b;
  }
  if (isObj(summer)) {
    const out = isObj(base) ? { ...base } : {};
    for (const [k, v] of Object.entries(summer)) if (!SKIP.has(k) && filled(v) && (typeof v === 'string' || typeof v === 'object')) out[k] = mergeSummer(out[k], v); // σημαίες (π.χ. coverCleared) μένουν του χειμώνα
    return out;
  }
  return summer;
}
export function withSeason(o = {}, now = new Date()) {
  if (seasonOf(o, now) !== 'summer' || !isObj(o[SUMMER_KEY])) return o;
  const { [SUMMER_KEY]: summer, ...rest } = o;
  return { ...mergeSummer(rest, summer), [SUMMER_KEY]: summer };
}
// Ό,τι χρησιμοποιεί η ΑΛΛΗ εποχή (για τον Χάρτη): αυτά τα αρχεία δεν προτείνονται ποτέ για σβήσιμο.
const META = ['photoHistory', 'libraryCategories', 'libraryFocalPoints', 'librarySurfaces'];
export function otherSeasonMedia(o = {}, layer = 'winter') {
  const src = { ...((layer === 'summer' ? o : o?.[SUMMER_KEY]) || {}) };
  for (const k of [SUMMER_KEY, ...META]) delete src[k];
  return src;
}
// Όνομα αρχείου της καλοκαιρινής έκδοσης: «x.jpg» → «x_summer.jpg», «x_16x9.jpg» → «x_summer_16x9.jpg».
export const summerName = (f = '') => (/_16x9(\.[^.]+)$/i.test(f) ? f.replace(/_16x9(\.[^.]+)$/i, '_summer_16x9$1') : f.replace(/(\.[^.]+)$/, '_summer$1'));
