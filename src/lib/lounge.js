// 34.2.0 · Διάλειμμα: σύνοψη της πράξης + κάρτες συζήτησης, ίδιες σε TV και κινητά.
import { ranking } from './campaignEngine.js';

export const CARD_MS = 45000;
export const CARDS = [
  'Ποια ήταν η πιο αστεία στιγμή μέχρι τώρα;', 'Ποια σε εξέπληξε σήμερα και γιατί;', 'Αν η βραδιά ήταν ταινία, ποιος θα ήταν ο τίτλος της;',
  'Ποια θα έπαιρνε το βραβείο «καλύτερης ηθοποιού» απόψε;', 'Με ποια θα έκανες συμμαχία στην επόμενη πράξη;', 'Ποια νομίζεις ότι κρύβει τη στρατηγική της;',
  'Πες μια ανάμνηση με κάποια από την παρέα που σε κάνει ακόμα να γελάς.', 'Πες ένα κομπλιμέντο στην κοπέλα που κάθεται δίπλα σου.',
  'Ποιο τραγούδι ταιριάζει στη βραδιά μέχρι τώρα;', 'Ποια θα επιβίωνε περισσότερο σε ένα reality;', 'Τι προβλέπεις για τη συνέχεια;',
  'Ποια ήταν η πιο τολμηρή κίνηση στο σκορ;',
];
export const cardAt = (cg, now = Date.now()) => {
  const since = cg.standbyAt || cg.lastClosed || now;
  const i = Math.max(0, Math.floor((now - since) / CARD_MS)) + (cg.loungeSkip || 0);
  return CARDS[i % CARDS.length];
};
export const nextCard = (cg) => ({ ...cg, loungeSkip: (cg.loungeSkip || 0) + 1 });

export function recap(cg, players = []) {
  const log = cg.log || []; // νεότερα πρώτα
  const start = log.findIndex((l) => /Έναρξη πράξης|▶ Πράξη/i.test(l.text));
  const moments = (start < 0 ? log : log.slice(0, start)).filter((l) => !/Διάλειμμα|Επιστροφή|Σημείο επαναφοράς/i.test(l.text)).slice(0, 4).map((l) => l.text);
  return { top: ranking(cg, players).slice(0, 3).map((p) => ({ id: p.id, name: p.name, score: p.score })), moments };
}
