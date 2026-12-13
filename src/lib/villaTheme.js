// 34.7.0 · Θεματικό ντύσιμο της TV. Δυναμώνει όσο προχωρούν οι πράξεις.
export const THEMES = [
  { id: 'royal', label: '👑 Βασιλική', color: '#e8c26b', deco: '👑', rooms: ['Αίθουσα του Θρόνου', 'Βασιλικοί Κήποι', 'Το Θησαυροφυλάκιο', 'Η Αίθουσα Στέψης'] },
  { id: 'neon', label: '🪩 Neon Club', color: '#ff2bd6', deco: '🪩', rooms: ['Η Πίστα', 'Το VIP', 'Πίσω από το Booth', 'Το After'] },
  { id: 'summer', label: '🌴 Καλοκαίρι', color: '#2dd4bf', deco: '🌴', rooms: ['Η Πισίνα', 'Το Beach Bar', 'Η Βεράντα', 'Το Ηλιοβασίλεμα'] },
  { id: 'noir', label: '🕵️ Μυστήριο', color: '#a78bfa', deco: '🗝️', rooms: ['Η Βιβλιοθήκη', 'Το Γραφείο', 'Το Υπόγειο', 'Η Αποκάλυψη'] },
];
export function villaScene(cg, totalActs = 4) {
  const theme = THEMES.find((t) => t.id === cg?.villa);
  if (!theme) return null;
  const finale = cg.status === 'finale';
  const progress = finale ? 1 : Math.min(1, Math.max(0, (cg.act || 0) / Math.max(1, totalActs - 1)));
  const room = finale ? theme.rooms.at(-1) : theme.rooms[Math.min(theme.rooms.length - 2, Math.floor(progress * (theme.rooms.length - 1)))];
  return { ...theme, room, finale, count: finale ? 12 : 2 + Math.round(progress * 6), glow: 40 + Math.round(progress * 100) };
}
