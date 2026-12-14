// 34.5.0 · Κουτιά Έκπληξη (ξεχωριστά από το Μυστικό Κουτί «Deal or No Deal»).
import { applyDelta, ranking, logLine } from './campaignEngine.js';

export const BOXES = [
  { id: 'gift', kind: 'Κρυφό δώρο', icon: '🎁', w: 20, title: 'Δώρο από τη βίλα', text: '+1 Token', self: { tokens: 1 } },
  { id: 'bonus', kind: 'Μπόνους', icon: '💎', w: 20, title: 'Χρυσή στιγμή', text: '+3 πόντοι', self: { points: 3 } },
  { id: 'loot', kind: 'Μπόνους', icon: '💰', w: 15, title: 'Ο θησαυρός', text: '+2 Λεία', self: { loot: 2 } },
  { id: 'trap', kind: 'Ανατροπή', icon: '💣', w: 10, title: 'Άδειο χρηματοκιβώτιο', text: '−2 πόντοι', self: { points: -2 } },
  { id: 'robin', kind: 'Ανατροπή', icon: '🔄', w: 10, title: 'Ρομπέν της βίλας', text: 'Η πρώτη δίνει 2 πόντους στην τελευταία', robin: 2 },
  { id: 'team', kind: 'Ομαδική ανταμοιβή', icon: '👯', w: 10, title: 'Όλες μαζί', text: '+1 πόντος σε όλες', all: { points: 1 } },
  { id: 'compliment', kind: 'Προσωπική αποστολή', icon: '🤫', w: 8, title: 'Μυστική αποστολή', text: 'Δες το κινητό σου', mission: 'Κάνε τρεις διαφορετικές κοπέλες να γελάσουν πριν τελειώσει η πράξη, χωρίς να καταλάβουν ότι είναι αποστολή.' },
  { id: 'word', kind: 'Προσωπική αποστολή', icon: '🤫', w: 7, title: 'Μυστική αποστολή', text: 'Δες το κινητό σου', mission: 'Βάλε τη λέξη «στέμμα» σε τρεις συζητήσεις χωρίς να σε πάρουν χαμπάρι.' },
  { id: 'crown', kind: 'Σπάνιο συλλεκτικό', icon: '👑', w: 3, title: 'Το χρυσό στέμμα', text: 'Συλλεκτικό της βραδιάς · +2 πόντοι', self: { points: 2 }, collect: '👑' },
];
export const boxById = (id) => BOXES.find((b) => b.id === id);
// Ο ρόλος από την Ιστορία αλλάζει τις πιθανότητες: [είδος, πολλαπλασιαστής].
export const ROLE_LUCK = { 'Ύποπτη': ['Προσωπική αποστολή', 3], 'Άσος στο μανίκι': ['Προσωπική αποστολή', 3], 'Μάρτυρας': ['Κρυφό δώρο', 2], 'Εκδικήτρια': ['Ανατροπή', 2], 'Βασίλισσα': ['Ανατροπή', 2], 'Στόχος': ['Ανατροπή', 2], 'Ηρωίδα': ['Σπάνιο συλλεκτικό', 3] };
export function draw(rnd = Math.random, role = '') {
  const [kind, times] = ROLE_LUCK[role] || [];
  const weight = (b) => (b.kind === kind ? b.w * times : b.w);
  let n = rnd() * BOXES.reduce((s, b) => s + weight(b), 0);
  return BOXES.find((b) => (n -= weight(b)) < 0) || BOXES[0];
}

export function openBox(cg, pid, players, { rnd = Math.random, now = Date.now() } = {}) {
  if (!players.some((p) => p.id === pid)) return cg;
  if (cg.sbox && now - cg.sbox.at < 8000) return cg; // διπλό πάτημα: καμία δεύτερη εφαρμογή
  const role = [...(cg.story?.history || [])].reverse().find((h) => h.pid === pid)?.role;
  const b = draw(rnd, role);
  let out = cg;
  if (b.self) out = applyDelta(out, pid, b.self);
  if (b.all) players.forEach((p) => { out = applyDelta(out, p.id, b.all); });
  if (b.robin) {
    const rank = ranking(out, players);
    const first = rank[0]; const last = rank[rank.length - 1];
    if (first && last && first.id !== last.id) out = applyDelta(applyDelta(out, first.id, { points: -b.robin }), last.id, { points: b.robin });
  }
  const mine = out.boxItems?.[pid] || { missions: [], collect: [] };
  out = { ...out, sbox: { at: now, pid, id: b.id }, boxItems: { ...out.boxItems, [pid]: {
    missions: b.mission ? [...mine.missions, b.mission] : mine.missions,
    collect: b.collect ? [...mine.collect, b.collect] : mine.collect,
  } } };
  return logLine(out, `📦 Κουτί Έκπληξη · ${players.find((p) => p.id === pid).name}: ${b.kind}`, now);
}
