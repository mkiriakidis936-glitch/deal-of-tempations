// 32.5.0 · 📺 Δεύτερη TV: οι 4 μικρές οθόνες (2×2) και τι μπορεί να δείξει η καθεμία.
// Η επιλογή αποθηκεύεται στη βραδιά (state.tv2.views) από το Control Panel.
export const TV2_VIEWS = [
  { id: 'tv', icon: '📺', label: 'Κεντρική TV (ζωντανά)' },
  { id: 'rank', icon: '👑', label: 'Κατάταξη' },
  { id: 'map', icon: '🌍', label: 'Παγκόσμιος χάρτης' },
  { id: 'board', icon: '🎲', label: 'Ταμπλό' },
  { id: 'moment', icon: '🎬', label: 'Μεγάλες στιγμές' },
  { id: 'levels', icon: '🆙', label: 'Level & συλλογή' },
  { id: 'tour', icon: '🏆', label: 'Πρωτάθλημα (ταμπλό)' }, // 34.0.0
  { id: 'phone', icon: '📱', label: 'Κινητό παίκτριας' },
];
export const TV2_DEFAULT = ['tv', 'rank', 'map', 'moment'];
const valid = (v) => typeof v === 'string' && (TV2_VIEWS.some((x) => x.id === v && x.id !== 'phone') || /^phone:[\w-]{1,80}$/.test(v));
export function tv2Views(state = {}) {
  const got = Array.isArray(state?.tv2?.views) ? state.tv2.views : [];
  return TV2_DEFAULT.map((d, i) => (valid(got[i]) ? got[i] : d));
}
export function setTv2View(state = {}, i, view) {
  const views = tv2Views(state);
  if (i < 0 || i > 3 || !valid(view)) return { tv2: { views } };
  views[i] = view;
  return { tv2: { views } };
}
