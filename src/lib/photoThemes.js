// 29.2.0 · «📸 Ανά θέμα» — καθαρή λογική (χωρίς React), ελέγχεται από tests/update-29-2.test.js.
// Κάθε θέμα = ένα ζευγάρι θέσεων: «<όνομα>.jpg» (κινητό & Tablet) + «<όνομα>_16x9.jpg» (TV). Θέσεις χωρίς ζευγάρι μένουν μόνες.
// Εκδόσεις: ό,τι ανέβηκε ποτέ με το ίδιο όνομα (βιβλιοθήκη) + ό,τι ήταν ενεργό πριν (ov.photoHistory) → διαλέγεις ποια είναι ενεργή.
// Δανεικά: θέματα χωρίς δική τους φωτογραφία που δείχνουν μια ήδη ανεβασμένη (PHOTO_ALIAS) — «Δώσε δική της» = ανέβασμα στη θέση τους.

export const HISTORY_KEY = 'photoHistory';
export const HISTORY_MAX = 12;

const noExt = (f = '') => String(f).replace(/\.[a-z0-9]+$/i, '');
export const tvBase = (f = '') => noExt(f).replace(/_16x9$/i, '');
export const isTvFile = (f = '') => /_16x9$/i.test(noExt(f));
// Ίδιο slug με τον server (server/media.js · slugOf)
export const slugOf = (base = '') => String(base).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
const libSlug = (name = '') => noExt(name).replace(/^(public-)?[a-z0-9]+-[a-f0-9]{6}-/, '');
const isBuiltIn = (url = '') => !!url && !String(url).startsWith('/media/');

export const isPhotoEntry = (e) => (e.kind === 'image' || e.kind === 'image/video') && e.need !== 'inactive'
  && !/\.(mp4|mov|m4v|webm|mp3|wav|m4a|ogg|aac)$/i.test(e.filename || '');

// Ομάδα (καρτέλα) ενός θέματος
export const groupOf = (e) => {
  if (e.modeId === 'deal_movie' && e.field?.startsWith('section:')) {
    const at = String(e.label).indexOf(' · ');
    return at > 0 ? e.label.slice(0, at) : '🎬 Παιχνίδι · Φάσεις';
  }
  return e.groupLabel || 'Άλλες';
};
// Τίτλος θέματος χωρίς «— κινητό & Tablet» / «— TV 16:9»
export const titleOf = (e) => {
  const at = String(e.label).indexOf(' · ');
  const t = e.modeId === 'deal_movie' && at > 0 ? e.label.slice(at + 3) : e.label;
  return String(t).replace(/\s+—\s+(κινητό.*|TV.*|Tablet.*)$/i, '');
};

const needRank = { required: 0, recommended: 1, optional: 2 };
const slotMissing = (e) => e && (e.status === 'missing' || e.status === 'broken');
// 0 = λείπει κάτι απαραίτητο · 1 = λείπει κάτι προαιρετικό · 2 = πλήρες
export function themeState(t) {
  const slots = [t.phone, t.tv].filter(Boolean);
  if (slots.some((e) => slotMissing(e) && (e.status === 'broken' || needRank[e.need] <= 1))) return 0;
  if (slots.some(slotMissing)) return 1;
  return 2;
}

export function buildThemes(entries = []) {
  const map = new Map();
  for (const e of entries.filter(isPhotoEntry)) {
    const base = tvBase(e.filename || e.id);
    const key = `${groupOf(e)}::${base}`;
    const t = map.get(key) || { key, base, group: groupOf(e), title: titleOf(e), phone: null, tv: null, order: map.size };
    if (isTvFile(e.filename)) t.tv = e; else if (!t.phone) t.phone = e; else t.tv = t.tv || e;
    if (!isTvFile(e.filename)) t.title = titleOf(e);
    map.set(key, t);
  }
  return [...map.values()].map((t) => ({ ...t, state: themeState(t) }));
}

// Πρώτα όσα λείπουν (απαραίτητα → προαιρετικά), μετά τα πλήρη· μέσα σε κάθε κατηγορία η σειρά του παιχνιδιού.
export const sortThemes = (list) => [...list].sort((a, b) => a.state - b.state || a.order - b.order);

// Εκδόσεις μιας θέσης: τρέχουσα + ιστορικό + αρχεία βιβλιοθήκης με το ίδιο όνομα (και «x-1», «x-copy»).
export function versionsOf(entry, { ov = {}, library = [] } = {}) {
  if (!entry) return [];
  const want = slugOf(noExt(entry.filename || ''));
  const re = new RegExp(`^${want.replace(/[-]/g, '\\-')}(-\\d+|-copy(-\\d+)?)?$`);
  const fromLib = (library || []).filter((f) => f.kind === 'image' && re.test(libSlug(f.name))).sort((a, b) => b.modified - a.modified).map((f) => f.url);
  const hist = (ov?.[HISTORY_KEY]?.[entry.id] || []);
  const all = [entry.url, ...fromLib, ...hist].filter((u) => u && !isBuiltIn(u));
  return [...new Set(all)];
}

// Νέα τιμή μιας θέσης + η προηγούμενη μπαίνει στο ιστορικό (για να μπορείς να γυρίσεις πίσω).
export function withHistory(ov = {}, entry, nextUrl) {
  const prev = entry?.url;
  const map = { ...(ov[HISTORY_KEY] || {}) };
  const list = (map[entry.id] || []).filter((u) => u !== nextUrl);
  if (prev && !isBuiltIn(prev) && prev !== nextUrl && !list.includes(prev)) list.unshift(prev);
  map[entry.id] = list.slice(0, HISTORY_MAX);
  return { ...ov, [HISTORY_KEY]: map };
}
export function dropFromHistory(ov = {}, entryId, url) {
  const map = { ...(ov[HISTORY_KEY] || {}) };
  map[entryId] = (map[entryId] || []).filter((u) => u !== url);
  if (!map[entryId].length) delete map[entryId];
  return { ...ov, [HISTORY_KEY]: map };
}

// Δανεικά θέματα (v21/v22/v23): ψεύτικες θέσεις ίδιας μορφής με του καταλόγου, για να γράφει το setEntryValue.
export function borrowedThemes(allV21 = [], alias = {}, urlOf = () => '') {
  return allV21.filter(([, slot]) => alias[slot]).map(([g, slot, title, where], i) => {
    const mk = (id, file, tv) => {
      const own = urlOf(id);
      return { id: `deal_movie:section:${id}`, modeId: 'deal_movie', field: `section:${id}`, filename: file, label: title, where,
        url: own, status: own ? 'ok' : 'missing', need: 'optional', surfaces: tv ? ['tv'] : ['mobile', 'tablet'],
        borrowed: { from: tv ? `${alias[slot]}_tv` : alias[slot], url: urlOf(tv ? `${alias[slot]}_tv` : alias[slot]) } };
    };
    const t = { key: `borrowed::${slot}`, base: slot, group: `🔗 Δανεικά · ${g}`, title, borrowed: true, order: 100000 + i,
      phone: mk(slot, `${slot}.jpg`, false), tv: mk(`${slot}_tv`, `${slot}_16x9.jpg`, true) };
    return { ...t, state: 2 };
  });
}

// 29.3.0 · Μετρητές ΦΩΤΟΓΡΑΦΙΩΝ (θέσεων), όχι θεμάτων — και ανά οθόνη.
export const SURFACES = ['site', 'forms', 'tablet', 'mobile', 'tv']; // 34.0.0 · χωρίς Promo (η σελίδα δεν υπάρχει) · 27.1.0 · χωρίς Αναμνήσεις
export const slotsOf = (t, surface = 'all') => [t.phone, t.tv].filter((e) => e && (surface === 'all' || (e.surfaces || []).includes(surface)));
const slotState = (e) => (e.status === 'ok' ? 'ok' : e.status === 'default' ? 'default' : (e.status === 'missing' || e.status === 'broken') ? (e.status === 'broken' || needRank[e.need] <= 1 ? 'needed' : 'optional') : 'ok');
export function slotStats(themes, surface = 'all') {
  const own = themes.filter((t) => !t.borrowed);
  const slots = own.flatMap((t) => slotsOf(t, surface));
  const by = (k) => slots.filter((e) => slotState(e) === k).length;
  const lent = themes.filter((t) => t.borrowed).flatMap((t) => slotsOf(t, surface));
  return { total: slots.length, ok: by('ok'), builtIn: by('default'), needed: by('needed'), optional: by('optional'),
    borrowed: lent.length, borrowedOwn: lent.filter((e) => e.url).length };
}
// Η κατάσταση ενός θέματος μόνο για τις θέσεις μιας οθόνης
export function themeStateOn(t, surface = 'all') {
  if (surface === 'all') return t.state;
  return themeState({ phone: slotsOf({ phone: t.phone }, surface)[0] || null, tv: slotsOf({ tv: t.tv }, surface)[0] || null });
}

export function themeStats(themes) {
  const own = themes.filter((t) => !t.borrowed);
  const slots = own.flatMap((t) => [t.phone, t.tv].filter(Boolean));
  return {
    themes: own.length,
    complete: own.filter((t) => t.state === 2).length,
    needed: own.filter((t) => t.state === 0).length,
    optional: own.filter((t) => t.state === 1).length,
    slots: slots.length,
    filled: slots.filter((e) => !slotMissing(e)).length,
    borrowed: themes.filter((t) => t.borrowed).length,
    borrowedOwn: themes.filter((t) => t.borrowed && (t.phone?.url || t.tv?.url)).length,
  };
}
