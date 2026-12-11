// 32.9.0 · Bachelorette: ΜΟΝΟ ό,τι δείχνει το δημόσιο Site (τίτλος, μία πρόταση, δρόμοι Νύφη/Κουμπάρα).
// Ξεχωριστό από το bachelorette.js ώστε το Site να μην κατεβάζει το περιεχόμενο του παιχνιδιού.
export const BACH_ICON = '👰';
export const BACH_TITLE = 'Bachelorette — η τελευταία νύχτα πριν το «ναι»';
export const BACH_CARD_TITLE = `${BACH_ICON} ${BACH_TITLE}`;
export const BACH_SITE_SUMMARY = 'Ειδική έκδοση για bachelorette: ιδιωτική βραδιά-παιχνίδι 18+ για τη νύφη και την παρέα της.';
export const BACH_FORM_PATH = '/bachelorette';
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const ROLES = {
  bride: { id: 'bride', icon: '👑', photo: 'bach_route_bride', label: 'Η Νύφη', path: 'Δρόμος Α' },
  kumpara: { id: 'kumpara', icon: '💐', photo: 'bach_route_maid', label: 'Η Κουμπάρα', path: 'Δρόμος Β' },
  guest: { id: 'guest', icon: '🥂', photo: 'bach_route_guest', label: 'Καλεσμένη', path: 'Σύνδεσμος Καλεσμένων' },
};
