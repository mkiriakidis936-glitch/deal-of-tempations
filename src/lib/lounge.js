// 34.0.0 · «Διάλειμμα με Δυναμικές Κάρτες Συζήτησης & Σχολιασμό» (PDF #12): όταν η βραδιά μπαίνει σε ΔΙΑΛΕΙΜΜΑ,
// η TV και τα κινητά περνούν σε «Lounge / After-Scene»: ανακεφαλαίωση της πράξης που έκλεισε και κάρτες συζήτησης/σχολιασμού
// που εναλλάσσονται μόνες τους, μέχρι η διοργανώτρια να ξεκινήσει την επόμενη πράξη. Δεν αλλάζει σκορ ούτε κατάσταση.
import { actRecap } from './actRecap.js';

export const LOUNGE_CARD_MS = 15000;
export const LOUNGE_CARDS = [
  { icon: '🥂', kind: 'Κάρτα συζήτησης', text: 'Ποια στιγμή της πράξης θα θυμάστε αύριο το πρωί;' },
  { icon: '😂', kind: 'Ερώτηση παρέας', text: 'Ποια γέλασε περισσότερο μέχρι τώρα — και γιατί;' },
  { icon: '🎯', kind: 'Σχολιασμός', text: 'Ποια πιστεύετε ότι κρύβει τον πιο δύσκολο μυστικό στόχο;' },
  { icon: '🕵️', kind: 'Ερώτηση παρέας', text: 'Ποια θα έκανε την καλύτερη ληστεία στην επόμενη ήπειρο;' },
  { icon: '💅', kind: 'Κάρτα συζήτησης', text: 'Ποιο look της βραδιάς σας άρεσε περισσότερο;' },
  { icon: '🔥', kind: 'Σχολιασμός', text: 'Ποια ανατροπή δεν την περίμενε καμία;' },
  { icon: '🤝', kind: 'Ερώτηση παρέας', text: 'Αν κάνατε συμμαχία τώρα, με ποια θα τη κάνατε;' },
  { icon: '👑', kind: 'Σχολιασμός', text: 'Ποια βλέπετε στο στέμμα στο φινάλε;' },
  { icon: '🍕', kind: 'Κάρτα συζήτησης', text: 'Τι τρώμε και τι πίνουμε μέχρι την επόμενη πράξη;' },
  { icon: '📸', kind: 'Ερώτηση παρέας', text: 'Ποια φωτογραφία Paparazzi πρέπει να μπει στο τελικό βίντεο;' },
  { icon: '🌙', kind: 'Κάρτα συζήτησης', text: 'Ποια θα αντέξει περισσότερο ξύπνια απόψε;' },
  { icon: '🎬', kind: 'Σχολιασμός', text: 'Αν η βραδιά ήταν ταινία, ποιος θα ήταν ο τίτλος της;' },
];
// Η κάρτα που φαίνεται τώρα (ίδια σε TV και κινητά, γιατί βγαίνει από την ώρα έναρξης του διαλείμματος).
// 34.0.0 · Η διοργανώτρια μπορεί να διαλέξει κάρτα από το Tablet: μένει στην TV/κινητά για 2 γύρους, μετά συνεχίζει η εναλλαγή.
export const loungePick = (cg, card, now = Date.now()) => ({ ...cg, loungePick: { at: now, card: ((Number(card) || 0) % LOUNGE_CARDS.length + LOUNGE_CARDS.length) % LOUNGE_CARDS.length } });
export function loungeCard(cg, now = Date.now()) {
  const pk = cg?.loungePick;
  if (pk && pk.at >= (cg?.standbyAt || 0) && now - pk.at < LOUNGE_CARD_MS * 2) return { ...LOUNGE_CARDS[pk.card], index: 1, card: pk.card, picked: true };
  const from = cg?.standbyAt || cg?.lastClosed || 0;
  const i = Math.floor(Math.max(0, now - from) / LOUNGE_CARD_MS);
  return { ...LOUNGE_CARDS[i % LOUNGE_CARDS.length], index: i, card: i % LOUNGE_CARDS.length };
}
// Ανακεφαλαίωση της πράξης που έκλεισε (ίδια με «Στα Προηγούμενα»).
export function loungeRecap(cg) {
  try { return cg?.lastClosed ? actRecap(cg) : null; } catch { return null; }
}
