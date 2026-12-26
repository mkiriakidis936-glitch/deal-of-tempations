// ---------- 13.0.1 · Αυτόματη τοποθέτηση: ό,τι ανεβαίνει με όνομα θέσης μπαίνει ΜΟΝΟ του στη θέση του ----------
// 13.4.0 · Αρίθμηση μπροστά στο όνομα («01_», «1.», «E3.», «ep2-», «no4_») αγνοείται, ώστε
// «E3.movie_night_sock_heist.mp4» = «movie_night_sock_heist.mp4». Το κλειδί κόβεται στους 36 χαρακτήρες
// γιατί ο server κόβει το slug στους 40 ΜΑΖΙ με την αρίθμηση.
export const LEADING_NUMBER = /^(?:e|ep|no)?\d{1,2}-(?=[a-z])/;
export const nameKey = (s) => (String(s).toLowerCase().replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(LEADING_NUMBER, '').slice(0, 36) || 'file');
const slugKey = nameKey;
// Όνομα αρχείου βιβλιοθήκης (<ts36>-<6hex>-<slug>.<ext>) → κλειδί χωρίς πρόθεμα.
const libKey = (name) => String(name).replace(/\.[a-z0-9]+$/i, '').replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '').replace(LEADING_NUMBER, '');
// Παραλλαγές που βγάζουν κινητά/υπολογιστές: «x (1)», «x-2», «x copy», «x αντίγραφο» (μετά το slug: x-1, x-copy, x-copy-2).
const variantsOf = (key) => {
  const out = [key];
  const noCopy = key.replace(/-(copy|kopia|antigrafo)(-\d+)?$/, '');
  if (noCopy !== key) out.push(noCopy);
  const noNum = noCopy.replace(/-\d$/, '');
  if (noNum !== noCopy) out.push(noNum);
  return out;
};
export const fileKindFits = (entryKind, fileKind) => entryKind === 'video' ? fileKind === 'video'
  : entryKind === 'audio' ? fileKind === 'audio'
    : entryKind === 'image/video' ? ['image', 'graphic', 'video'].includes(fileKind)
      : ['image', 'graphic'].includes(fileKind);
// 13.4.1 · Αριθμημένη θέση γκαλερί (heist_05 = θέση 5): γράφει στη σωστή σειρά, κρατά τις ενδιάμεσες κενές
// θέσεις ως '' (το Site τις αγνοεί) και κόβει τις κενές στο τέλος.
export function setGallerySlot(list, index, url) {
  const next = Array.isArray(list) ? list.map((item) => (typeof item === 'string' ? item : '')) : [];
  const at = Math.max(0, Number(index) || 0);
  while (next.length <= at) next.push('');
  next[at] = url || '';
  while (next.length && !next[next.length - 1]) next.pop();
  return next;
}
const modTime = (f) => Number(f.modified) || Date.parse(f.modified) || 0;

// entries: buildMediaManifest(...) · library: listMedia() · skip: { [entryId]: clearedAt } (θέσεις που άδειασες εσύ).
// Επιστρέφει [{ entry, file }]: μόνο κενές θέσεις ή με ενσωματωμένη εικόνα (εκτός αν overwrite).
export function planSlotLinks(entries = [], library = [], { overwrite = false, skip = {} } = {}) {
  const slots = new Map();
  for (const e of entries) {
    if (e.need === 'inactive' || !e.filename) continue;
    for (const n of [e.filename, ...(e.aliases || [])]) if (n) { const k = slugKey(n); if (!slots.has(k)) slots.set(k, []); slots.get(k).push(e); }
  }
  const best = new Map();
  for (const f of library) {
    const key = variantsOf(libKey(f.name)).map((k) => k.slice(0, 36)).find((k) => slots.has(k));
    if (!key) continue;
    for (const e of slots.get(key)) {
      if (!fileKindFits(e.kind, f.kind)) continue;
      if (skip[e.id] && modTime(f) <= Number(skip[e.id])) continue; // την άδειασες εσύ: μόνο νεότερο αρχείο ξαναμπαίνει
      const cur = best.get(e.id);
      if (!cur || modTime(f) > modTime(cur.file)) best.set(e.id, { entry: e, file: f });
    }
  }
  // 20.0.0 · «Το νεότερο κερδίζει»: αν η θέση έχει ήδη ΠΑΛΙΟΤΕΡΟ αρχείο με το ίδιο όνομα, το νέο ανέβασμα το αντικαθιστά
  // (πριν, το διορθωμένο αρχείο έμενε «χωρίς θέση» και η εφαρμογή έδειχνε το παλιό).
  const byUrl = new Map(library.map((f) => [f.url, f]));
  const olderSame = (entry, file) => {
    const cur = byUrl.get(entry.url);
    if (!cur || cur.url === file.url) return false;
    const k = variantsOf(libKey(cur.name)).map((x) => x.slice(0, 36));
    const fk = variantsOf(libKey(file.name)).map((x) => x.slice(0, 36));
    return k.some((x) => fk.includes(x)) && modTime(cur) < modTime(file);
  };
  return [...best.values()].filter(({ entry, file }) => entry.url !== file.url && (overwrite || entry.status !== 'ok' || olderSame(entry, file)));
}

// Φωτογραφίες/βίντεο της βιβλιοθήκης που δεν είναι σε καμία θέση (για «Βάλ' το σε θέση…»).
// other = οι φωτογραφίες της άλλης εποχής (season.js · otherSeasonMedia): μετράνε κι αυτές σαν «σε χρήση».
export function unplacedFiles(entries = [], library = [], ov = {}, other = null) {
  const used = new Set(entries.map((e) => e.url).filter(Boolean));
  const text = JSON.stringify([ov.heistPhotos, ov.pajamaPhotos, ov.siteVideos, ov.modeMedia, ov.sceneLibrary, ov.gameSounds, other]);
  return library.filter((f) => ['image', 'graphic', 'video'].includes(f.kind) && !used.has(f.url) && !text.includes(f.url));
}

// ---------- 14.0.0 · Γκαλερί Site, διπλά αρχεία, αχρησιμοποίητα ----------
// «heist_01.jpg» … «heist_12.jpg» → γκαλερί Heist, «pajama_01.jpg» … → γκαλερί Pajama (θέσεις 1–12 του Admin).
export const GALLERY_PREFIX = { heist: 'heistPhotos', pajama: 'pajamaPhotos' };
export const GALLERY_SIZE = 12;
const galleryFromKey = (key) => {
  const m = /^(heist|pajama)-(\d{1,2})$/.exec(key);
  const n = m ? Number(m[2]) : 0;
  return m && n >= 1 && n <= GALLERY_SIZE ? { gallery: GALLERY_PREFIX[m[1]], index: n - 1 } : null;
};
// Τοπικό αρχείο (όπως το ονόμασες) → θέση γκαλερί, ή null.
export const galleryTargetOf = (filename) => galleryFromKey(nameKey(filename));
// Αρχείο της βιβλιοθήκης του server (<ts36>-<6hex>-<slug>) → θέση γκαλερί, ή null.
export const galleryTargetOfLibrary = (name) => {
  for (const k of variantsOf(libKey(name))) { const t = galleryFromKey(k); if (t) return t; }
  return null;
};
// Βάζει url στη θέση index της γκαλερί (κρατά τις άλλες). Χωρίς overwrite δεν αλλάζει γεμάτη θέση.
export function placeInGallery(list, index, url, overwrite = false) {
  const out = Array.isArray(list) ? [...list] : [];
  while (out.length <= index) out.push('');
  if (!overwrite && out[index]) return { list: out, changed: false };
  out[index] = url;
  return { list: out, changed: true };
}
// Από διπλά αρχεία (ίδιο όνομα θέσης, π.χ. ίδια φωτογραφία σε δύο φακέλους) κρατά το ΕΛΑΦΡΥΤΕΡΟ:
// φορτώνει πιο γρήγορα σε TV και κινητό. Ίσο μέγεθος → το πρώτο.
export function pickLightest(files = [], keyFn = (f) => nameKey(f.name)) {
  const best = new Map();
  for (const f of files) {
    const k = keyFn(f);
    const cur = best.get(k);
    if (!cur || (Number(f.size) || Infinity) < (Number(cur.size) || Infinity)) best.set(k, f);
  }
  return [...best.values()];
}
// Σύνοψη αρχείων της βιβλιοθήκης που δεν μπαίνουν πουθενά (μπορούν να σβηστούν για χώρο).
// 20.0.0 · Παλιά διπλά: αρχεία χωρίς θέση που έχουν όνομα θέσης, ενώ η θέση έχει ήδη ΝΕΟΤΕΡΟ αρχείο με το ίδιο όνομα.
export function staleDuplicates(entries = [], library = [], ov = {}, other = null) {
  const keys = new Set(entries.flatMap((e) => [e.filename, ...(e.aliases || [])]).filter(Boolean).map((n) => slugKey(n)));
  const urlsInUse = new Set(entries.map((e) => e.url).filter(Boolean));
  const newestByKey = new Map();
  for (const f of library) {
    if (!urlsInUse.has(f.url)) continue;
    for (const k of variantsOf(libKey(f.name)).map((x) => x.slice(0, 36))) if (keys.has(k)) newestByKey.set(k, Math.max(newestByKey.get(k) || 0, modTime(f)));
  }
  return unplacedFiles(entries, library, ov, other).filter((f) => variantsOf(libKey(f.name)).map((x) => x.slice(0, 36)).some((k) => newestByKey.has(k) && newestByKey.get(k) >= modTime(f)));
}

export function unusedSummary(entries = [], library = [], ov = {}, other = null) {
  const files = unplacedFiles(entries, library, ov, other);
  return { files, count: files.length, bytes: files.reduce((n, f) => n + (Number(f.size) || 0), 0) };
}
