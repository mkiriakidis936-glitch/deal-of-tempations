// 22.0.0 · Θέσεις φωτογραφιών της ταινίας (media_overrides → modeMedia.deal_movie.sections).
// Καθαρή λογική (χωρίς React) — ελέγχεται από tests/admin-v22.test.js.

// Η φωτογραφία μιας θέσης: πρώτα η αποθηκευμένη, αλλιώς η ενσωματωμένη (defaults).
export const sectionUrl = (ov, id, defaults = []) => {
  const saved = ov?.modeMedia?.deal_movie?.sections;
  const hit = Array.isArray(saved) ? saved.find((s) => s?.id === id) : null;
  if (hit && typeof hit.image === 'string') return hit.image;
  return (Array.isArray(defaults) ? defaults : []).find((s) => s?.id === id)?.image || '';
};

export function withSection(ov, id, url) {
  const modeMedia = { ...(ov.modeMedia || {}) };
  const saved = { ...(modeMedia.deal_movie || {}) };
  const sections = [...(Array.isArray(saved.sections) ? saved.sections : [])];
  const at = sections.findIndex((s) => s?.id === id);
  if (at === -1) sections.push({ id, image: url }); else sections[at] = { ...sections[at], image: url };
  return { ...ov, modeMedia: { ...modeMedia, deal_movie: { ...saved, sections } } };
}

