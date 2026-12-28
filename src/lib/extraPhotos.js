// 25.0.3 · ΚΑΘΕ φωτογραφία που ανεβαίνει φαίνεται κάπου: όσες δεν είναι σε θέση που φαίνεται
// (χωρίς θέση ή σε θέση που δεν εμφανίζεται πια) μπαίνουν στην εναλλαγή της Αναμονής (TV & κινητά).
// Η λίστα (ov.extraPhotos) ενημερώνεται μόνη της από το Admin → Φωτογραφίες.
import { useEffect, useState } from 'react';

// Φωτογραφίες που έστειλαν παίκτριες (σέλφι, Paparazzi, «Στιγμή Σταχτοπούτας») ή καλεσμένοι: ΠΟΤΕ στην Αναμονή.
export const isPersonal = (url) => /(^|\/)(selfie|snap|look|public|private)-[^/]*$/.test(String(url || ''));

export const EXTRA_PHOTOS = [];
export function setExtraPhotos(list) {
  EXTRA_PHOTOS.splice(0, EXTRA_PHOTOS.length, ...(Array.isArray(list) ? list.filter((u) => typeof u === 'string' && u && !isPersonal(u)) : []));
}

// Ποιες φωτογραφίες της βιβλιοθήκης ΔΕΝ φαίνονται σε καμία οθόνη (χειμώνα ή καλοκαίρι).
// otherText = οι άλλες ρυθμίσεις (Site, Δώρα, Αναμνήσεις, Villa…) σε κείμενο: ό,τι αναφέρεται εκεί φαίνεται ήδη εκεί.
const restOf = (o = {}) => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k, v]) => !['modeMedia', 'summer', 'extraPhotos'].includes(k) && typeof v !== 'string')));
export function extraPhotosOf(entriesWinter = [], entriesSummer = [], library = [], ov = {}, otherText = '', used365 = []) {
  const shown = new Set(used365); // όσες έχει πρόγραμμα 365 μένουν για τη σκηνή τους
  const text = restOf(ov) + restOf(ov.summer || {}) + otherText;
  for (const e of [...entriesWinter, ...entriesSummer]) if (e.url && e.need !== 'inactive') shown.add(e.url);
  for (const o of [ov, ov.summer || {}]) for (const k of ['heistPhotos', 'pajamaPhotos']) (o[k] || []).forEach((u) => u && shown.add(u));
  return library
    .filter((f) => f.kind === 'image' && f.url && !isPersonal(f.url) && !shown.has(f.url) && !text.includes(f.url))
    .sort((a, b) => (b.modified || 0) - (a.modified || 0))
    .map((f) => f.url);
}

// Εναλλαγή: βασικές φωτογραφίες + EXTRA_PHOTOS, μία κάθε ms.
export function useRotation(base = [], ms = 8000, on = true) {
  const list = [...base.filter(Boolean), ...EXTRA_PHOTOS];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on || list.length < 2) return undefined;
    const t = setInterval(() => setI((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [list.length, ms, on]);
  return list.length ? list[i % list.length] : '';
}
