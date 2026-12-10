// 31.5.0 · 🎭 Επιλογή χαρακτήρα (class): ΜΟΝΟ ΕΜΦΑΝΙΣΗ — δεν αλλάζει πόντους, κανόνες ή ποινές.
export const CLASSES = [
  { id: 'thief', icon: '🦹', label: 'Ληστής', color: '#ff3b5c' },
  { id: 'detective', icon: '🕵️', label: 'Ντετέκτιβ', color: '#7cf9ff' },
  { id: 'queen', icon: '👑', label: 'Βασίλισσα', color: '#ffe14d' },
  { id: 'ninja', icon: '🥷', label: 'Νίντζα', color: '#8e8e93' },
  { id: 'star', icon: '🎤', label: 'Σταρ', color: '#ff7ad9' },
  { id: 'witch', icon: '🧙‍♀️', label: 'Μάγισσα', color: '#bf5af2' },
];
export const classOf = (id) => CLASSES.find((c) => c.id === id) || null;
