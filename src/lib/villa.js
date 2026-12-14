// 34.0.0 · PDF #6 «Villa Customization — Προσωποποίηση Βίλας». Ρυθμίσεις της διοργάνωσης στο state.villa
// (όχι στο παιχνίδι): θέμα/αισθητική, χώροι/δωμάτια, φωτισμός, σύμβολα ομάδων, σκηνικό που εξελίσσεται και σκηνή φινάλε.
// state.villa = { at, theme, rooms:[…], room, light, emblems:{ A:'🦁', … }, decor:true, finaleScene:true }

export const VILLA_THEMES = [
  { id: 'classic', label: 'Κλασική (χρώμα κάθε ηπείρου)', icon: '🏛️', tone: null },
  { id: 'glam', label: 'Ροζ Glam', icon: '💗', tone: 'pink' },
  { id: 'pool', label: 'Pool Party', icon: '🏝️', tone: 'pool' },
  { id: 'midnight', label: 'Μεσάνυχτα', icon: '🌙', tone: 'night' },
  { id: 'gold', label: 'Χρυσή Σουίτα', icon: '✨', tone: 'gold' },
  { id: 'noir', label: 'Φυλακή / Noir', icon: '🚨', tone: 'siren' },
];
export const VILLA_ROOMS = ['Σαλόνι', 'Πισίνα', 'Δωμάτιο ανάκρισης', 'Κελί / Φυλακή', 'Κουζίνα', 'Κήπος', 'Υπνοδωμάτιο', 'Βεράντα'];
export const DEFAULT_ROOMS = ['Σαλόνι', 'Πισίνα', 'Δωμάτιο ανάκρισης', 'Κελί / Φυλακή'];
export const VILLA_LIGHTS = [
  { id: 'auto', label: 'Αυτόματα (ακολουθεί τη στιγμή)', icon: '🪄' },
  { id: 'warm', label: 'Ζεστό', icon: '🕯️', color: '255,170,90' },
  { id: 'party', label: 'Πάρτι', icon: '🪩', color: '255,80,200', pulse: true },
  { id: 'blue', label: 'Νυχτερινό', icon: '🌌', color: '90,120,255' },
  { id: 'red', label: 'Ένταση', icon: '🚨', color: '255,50,70', pulse: true },
  { id: 'dim', label: 'Χαμηλό', icon: '🌑', color: '10,6,20' },
];
export const EMBLEMS = ['🦁', '🐍', '🦋', '🔥', '👑', '💎', '🌙', '⚡', '🍒', '🦩'];

export const villaOf = (state) => ({ theme: 'classic', rooms: DEFAULT_ROOMS, room: '', light: 'auto', emblems: {}, decor: true, finaleScene: true, ...(state?.villa || {}) });
// Νέο «at» σε κάθε αλλαγή → ο server αντικαθιστά ολόκληρο το αντικείμενο (καμία παλιά τιμή δεν μένει).
export const villaPatch = (state, patch) => ({ villa: { ...villaOf(state), ...patch, at: Date.now() } });

// Τόνος στούντιο της TV: φινάλε → χρυσή σκηνή · αλλιώς το θέμα · «κλασική» → ο τόνος της ηπείρου.
export function villaTone(villa, cg, continentTone) {
  if (cg?.status === 'finale' && villa.finaleScene) return 'gold';
  return VILLA_THEMES.find((t) => t.id === villa.theme)?.tone || continentTone;
}
// Φωτισμός «αυτόματα»: Τροχός/δοκιμασία → ένταση · διάλειμμα → χαμηλό · φινάλε → πάρτι · νύχτα → νυχτερινό · αλλιώς ζεστό.
export function villaLight(villa, cg, { night = false } = {}) {
  if (villa.light && villa.light !== 'auto') return VILLA_LIGHTS.find((l) => l.id === villa.light) || null;
  const pick = (id) => VILLA_LIGHTS.find((l) => l.id === id);
  if (!cg) return pick('warm');
  if (cg.status === 'finale') return pick('party');
  if (cg.status === 'standby') return pick('dim');
  if ((cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || cg.chair?.active) return pick('red');
  if (night) return pick('blue');
  return pick('warm');
}
// Πρόοδος της βραδιάς 0–1: πόσες πράξεις έχουν κλείσει (το σκηνικό «ανάβει» σταδιακά).
export const villaProgress = (cg, actsTotal = 1) => Math.max(0, Math.min(1, Object.keys(cg?.conquered || {}).length / Math.max(1, actsTotal)));
