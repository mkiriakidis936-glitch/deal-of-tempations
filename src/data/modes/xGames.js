// 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα από τις παλιές μηχανές, ξαναγραμμένα πάνω στο σκορ της Ταινίας.
// Παιχνίδια (όλες οι ήπειροι): Πόκερ Ψεμάτων, Ρουλέτα Παπουτσιών, Η Δίκη, Το Τυφλό Μαντείο, Ο Κουλοχέρης.
// Ειδικά Γεγονότα (Ήπειρος 2 & 4 — Ληστεία): Το Θησαυροφυλάκιο, Η Αστυνομική Έφοδος.
import { MARATHON_TRIALS, MARATHON_GROUP_PENALTIES, ORACLE_DILEMMAS, ORACLE_FATE_LABELS } from '../gameContent.js';

const HEIST_CONTS = ['arrest_heist', 'marathon_4h'];

export const X_GAMES = [
  { id: 'poker', icon: '🃏', title: 'Πόκερ Ψεμάτων', kind: 'game', min: 3, photo: 'xg_poker',
    text: 'Κάθε παίκτρια τραβά κρυφά μια κάρτα: 💬 Αλήθεια ή 🔥 Τόλμη. Με τη σειρά ανεβάζουν την προσφορά («τουλάχιστον 3 Τόλμες»). Όποια δεν την πιστεύει λέει «ΨΕΜΑ» — ανοίγουν οι κάρτες.',
    win: { points: 2 }, lose: { points: -2 } },
  { id: 'roulette', icon: '👟', title: 'Ρουλέτα Παπουτσιών', kind: 'game', min: 2, photo: 'xg_roulette',
    text: 'Ο τροχός διαλέγει δύο. Η πρώτη βγάζει το επόμενο κομμάτι (παπούτσι ή κάλτσα) και το παραδίδει στη δεύτερη, που το κρατά ως Λεία.',
    win: { loot: 1 }, lose: {} },
  { id: 'trial', icon: '⚖️', title: 'Η Δίκη', kind: 'game', min: 3, photo: 'xg_trial',
    text: 'Η κατηγορούμενη απολογείται. Η παρέα ψηφίζει από τα κινητά: Ένοχη, Αθώα ή Ασυλία.',
    verdicts: { 'Ένοχη': { points: -3, wanted: 1 }, 'Αθώα': { points: 1, wanted: -1 }, 'Ασυλία': { tokens: 1 } },
    charges: ['Κλοπή Λείας από την παρέα', 'Προδοσία συμμαχίας', 'Ψευδής κατάθεση', 'Συνωμοσία εναντίον της Πιο Καταζητούμενης', 'Παράβαση κανονισμού'] },
  { id: 'oracle', icon: '🔮', title: 'Το Τυφλό Μαντείο', kind: 'game', min: 3, photo: 'xg_oracle',
    text: 'Μία παίκτρια με μάσκα γίνεται το Μαντείο. Οι υπόλοιπες γίνονται γράμματα (Α, Β, Γ…) χωρίς να ξέρει ποια είναι ποια. Μοιράζει τρεις μοίρες στα τυφλά.',
    dilemmas: ORACLE_DILEMMAS, fates: ORACLE_FATE_LABELS, done: { points: 1 }, pass: { points: -2 }, oracleBonus: { points: 2 } },
  { id: 'slots', icon: '🎰', title: 'Ο Κουλοχέρης', kind: 'game', min: 1, photo: 'xg_slots',
    text: 'Η παίκτρια ποντάρει και τραβά τον μοχλό. Δύο ίδια = κέρδος, τρία ίδια = Τζακπότ. 💀💀💀 = Κατάρα, 👁️👁️👁️ = Μαντεία.',
    stakes: [
      { id: 'points', label: 'Πόνταρε 2 πόντους', pay: { points: -2 }, win: { points: 4 }, jackpot: { points: 8 }, oracle: { points: 5 }, curse: { points: -2 } },
      { id: 'tokens', label: 'Πόνταρε 1 Token', pay: { tokens: -1 }, win: { tokens: 2 }, jackpot: { tokens: 3, points: 2 }, oracle: { tokens: 2 }, curse: { wanted: 1 } },
      { id: 'loot', label: 'Πόνταρε 1 Λεία', pay: { loot: -1 }, win: { loot: 2 }, jackpot: { loot: 4 }, oracle: { loot: 2, points: 1 }, curse: { loot: -1 } },
    ] },
  { id: 'vault', icon: '🏦', title: 'Το Θησαυροφυλάκιο', kind: 'event', conts: HEIST_CONTS, min: 1, photo: 'xg_vault',
    text: 'Μία παίκτρια προσπαθεί να ανοίξει το θησαυροφυλάκιο περνώντας μια δοκιμασία με χρόνο. Αν τα καταφέρει, παίρνει τη Λεία του.',
    trials: MARATHON_TRIALS, win: { loot: 2, points: 2 }, lose: { points: -2, wanted: 1 } },
  { id: 'raid', icon: '🚓', title: 'Η Αστυνομική Έφοδος', kind: 'event', conts: HEIST_CONTS, min: 2, photo: 'xg_raid',
    text: 'Η αστυνομία κάνει έφοδο: 2–3 παίκτριες δένονται μαζί σε ομαδική δοκιμασία. Αν αντέξουν, γλιτώνουν· αν όχι, ανεβαίνει η Καταζητούμενη όλων.',
    penalties: MARATHON_GROUP_PENALTIES, win: { points: 2 }, lose: { points: -1, wanted: 1 } },
];
export const xGameOf = (id) => X_GAMES.find((g) => g.id === id) || null;
export const X_GAME_PHOTOS = X_GAMES.map((g) => [g.photo, g.title]);
