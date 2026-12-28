// 23.3.0 · Summer Edition: «Χειμώνας / Καλοκαίρι» (Admin → Φωτογραφίες → ☀️ Καλοκαιρινές). 23.3.4 · μόνο με το χέρι, ποτέ αυτόματα.
// Οι καλοκαιρινές φωτογραφίες αποθηκεύονται στο overrides.summer, στην ΙΔΙΑ μορφή με τις κανονικές.
// Το καλοκαίρι, κάθε θέση που έχει καλοκαιρινή φωτογραφία τη δείχνει· όπου δεν έχει, μένει η τωρινή (τίποτα δεν σπάει).
export const SEASON_DEFAULT = { mode: 'winter' };
export const SUMMER_KEY = 'summer';
const SKIP = new Set(['photoHistory']);

export function seasonOf(o = {}) {
  const s = { ...SEASON_DEFAULT, ...(o.season || {}) };
  return s.mode === 'summer' ? 'summer' : 'winter'; // 23.3.4 · ενεργοποιείται ΜΟΝΟ όταν το επιλέξεις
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
export function withSeason(o = {}) {
  if (seasonOf(o) !== 'summer' || !isObj(o[SUMMER_KEY])) return o;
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

// 24.0.1 · Οι καλοκαιρινές φωτογραφίες όπως ανέβηκαν (και όταν η Εποχή είναι Χειμώνας): για την ενότητα «☀️ Summer Edition» του site.
let SUMMER_ART = {};
export function setSummerArt(sum) {
  SUMMER_ART = {};
  for (const x of sum?.modeMedia?.deal_movie?.sections || []) if (x?.id && typeof x.image === 'string' && x.image) SUMMER_ART[x.id] = x.image;
}
export const summerArt = (id) => SUMMER_ART[id] || '';

// 26.0.0 · η εποχή που ισχύει τώρα (για το Admin: ☀️ = φωτεινό θέμα + καλοκαιρινό φόντο)
let SEASON_NOW = 'winter';
export const seasonNow = () => SEASON_NOW;
export function setSeasonNow(s) {
  const v = s === 'summer' ? 'summer' : 'winter';
  if (v === SEASON_NOW) return;
  SEASON_NOW = v;
  try { window.dispatchEvent(new CustomEvent('dot:season', { detail: v })); } catch { /* χωρίς window */ }
}
