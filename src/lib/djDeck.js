// 28.0.0 · 🎧 DJ Κονσόλα: τα κουμπιά του Tablet. Το Tablet γράφει state.dj = { id, at }· η TV παίζει τον ήχο και δείχνει το εικονίδιο.
export const DJ_PADS = [
  { id: 'airhorn', src: 'dj', icon: '📯', label: 'Airhorn' },
  { id: 'drumroll', src: 'studio', icon: '🥁', label: 'Τύμπανα', arg: 2.4 },
  { id: 'applause', src: 'studio', icon: '👏', label: 'Χειροκρότημα', arg: 4 },
  { id: 'ooh', src: 'dj', icon: '😮', label: 'Ουουου' },
  { id: 'wow', src: 'dj', icon: '🤩', label: 'Ουάου' },
  { id: 'suspense', src: 'dj', icon: '😱', label: 'Σασπένς' },
  { id: 'rimshot', src: 'dj', icon: '🥁', label: 'Ba-dum-tss' },
  { id: 'scratch', src: 'dj', icon: '💿', label: 'Scratch' },
  { id: 'correct', src: 'dj', icon: '✅', label: 'Σωστό' },
  { id: 'wrong', src: 'dj', icon: '❌', label: 'Λάθος' },
  { id: 'sad', src: 'studio', icon: '📉', label: 'Κακό νέο' },
  { id: 'party', src: 'dj', icon: '🎉', label: 'Πάρτι' },
];
export const djPad = (id) => DJ_PADS.find((p) => p.id === id) || null;
// Μόνο φρέσκο πάτημα (≤ 6″) παίζει· έτσι μια TV που μόλις άνοιξε δεν παίζει παλιούς ήχους.
export const djFresh = (dj, now = Date.now()) => !!(dj?.at && djPad(dj.id) && now - dj.at <= 6000);
export const djPress = (id, now = Date.now()) => (djPad(id) ? { dj: { id, at: now } } : {});
// «Πες στην TV»: καθαρό κείμενο, ως 220 χαρακτήρες.
export const sayPatch = (text, now = Date.now()) => {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 220);
  return t ? { say: { text: t, at: now } } : {};
};
