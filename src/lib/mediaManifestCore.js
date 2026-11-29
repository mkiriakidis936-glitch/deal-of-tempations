// ---------- 13.0.1 · Αυτόματη τοποθέτηση: ό,τι ανεβαίνει με όνομα θέσης μπαίνει ΜΟΝΟ του στη θέση του ----------
const slugKey = (s) => String(s).toLowerCase().replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
// Όνομα αρχείου βιβλιοθήκης (<ts36>-<6hex>-<slug>.<ext>) → κλειδί χωρίς πρόθεμα.
const libKey = (name) => String(name).replace(/\.[a-z0-9]+$/i, '').replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '');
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
    const key = variantsOf(libKey(f.name)).find((k) => slots.has(k));
    if (!key) continue;
    for (const e of slots.get(key)) {
      if (!fileKindFits(e.kind, f.kind)) continue;
      if (skip[e.id] && modTime(f) <= Number(skip[e.id])) continue; // την άδειασες εσύ: μόνο νεότερο αρχείο ξαναμπαίνει
      const cur = best.get(e.id);
      if (!cur || modTime(f) > modTime(cur.file)) best.set(e.id, { entry: e, file: f });
    }
  }
  return [...best.values()].filter(({ entry, file }) => entry.url !== file.url && (overwrite || entry.status !== 'ok'));
}

// Φωτογραφίες/βίντεο της βιβλιοθήκης που δεν είναι σε καμία θέση (για «Βάλ' το σε θέση…»).
export function unplacedFiles(entries = [], library = [], ov = {}) {
  const used = new Set(entries.map((e) => e.url).filter(Boolean));
  const text = JSON.stringify([ov.heistPhotos, ov.pajamaPhotos, ov.siteVideos, ov.modeMedia, ov.sceneLibrary, ov.gameSounds]);
  return library.filter((f) => ['image', 'graphic', 'video'].includes(f.kind) && !used.has(f.url) && !text.includes(f.url));
}
