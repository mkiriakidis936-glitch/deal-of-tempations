// 27.0.0 · «🎬 Αυτόματος Σκηνοθέτης» της αληθινής βραδιάς.
// Ρωτά την ίδια σειρά με την Πρόβα (fullAutoStep) «τι ακολουθεί» και:
//  · αν είναι βήμα ΡΟΗΣ (έναρξη πράξης, ταμπλό, παιχνίδι, κάρτα, κλείσιμο, μετάβαση, φινάλε…) → το προτείνει
//    σε ένα κουμπί «▶ Κάνε το» και η διοργανώτρια εγκρίνει·
//  · αν το βήμα αποφασίζει ΑΠΟΤΕΛΕΣΜΑ (κέρδισε/έχασε, επιλογή παίκτριας, προσφορά κ.λπ.) → ΔΕΝ το κάνει ποτέ μόνο του·
//    γράφει «⏳ Περιμένει εσένα» και η διοργανώτρια το κάνει από τα κανονικά κουμπιά.
// Τα βήματα που υπάρχουν μόνο για την Πρόβα (παράλειψη λόγω λίγων εικονικών) δεν εμφανίζονται.
import { fullAutoStep } from './movieFullAuto.js';

const FLOW = [
  'start', 'board-start', 'kick-start', 'kick-s2', 'kick-s3', 'kick-close', 'close', 'next', 'to-finale', 'standby',
  'cg-start', 'vc-start', 'dg-start', 'x-start', 'xt-start', 'mand-spin', 'mand-draw', 'dond-start', 'duel', 'whoq', 'gold',
  'day-roulette', 'mvp', 'b-go', 'b-f1', 'b-f2', 'b-f3', 'b-f4', 'x-close', 'vc-clear', 'cg-clear', 'dg-clear', 'b-clear',
  'px-missions', 'px-battle', 'px-boss', 'px-reveal', 'px-close', // 27.0.0
];
const REHEARSAL_ONLY = ['cg-skip', 'vc-skip', 'px-tick', 'px-end']; // px-tick/px-end: τα κάνει μόνο του το Tablet (27.0.0)
const prefixOf = (key = '') => String(key).split(':')[0];

export function stepKind(key) {
  const p = prefixOf(key);
  if (REHEARSAL_ONLY.includes(p)) return 'skip';
  return FLOW.includes(p) ? 'flow' : 'wait';
}

// { kind: 'flow' | 'wait', key, label, run } ή null (τίποτα να προταθεί — π.χ. περιμένει τις παίκτριες).
export function directorNext({ cg, players, now = Date.now(), rnd = Math.random, polls = {} }) {
  if (!cg || !players?.length) return null;
  const s = fullAutoStep({ cg, players, now, rnd, polls, director: true });
  if (!s) return null;
  const kind = stepKind(s.key);
  if (kind === 'skip') return null;
  return { kind, key: s.key, label: s.label, run: kind === 'flow' ? s.run : null };
}
