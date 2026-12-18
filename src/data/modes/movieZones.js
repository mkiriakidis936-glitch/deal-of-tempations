import { NEW_CARDS } from './newCards.js'; // 11.7.0
const NEW_CARD_IDS = NEW_CARDS.map((c) => c.id);
// 15.0.0 · Οι 5 υποκατηγορίες της Ταινίας (PDF «Version 15», σελ. 10–11).
// ΔΕΝ αλλάζουν κανόνες ή μηχανισμούς: οργανώνουν ό,τι ήδη υπάρχει στη μηχανή της Ταινίας
// (δοκιμασίες, 3 τροχοί, Θάρρος ή Αλήθεια, Beerpong, Μάντεψε τι είναι, Deal or No Deal, Καρέκλα, εντάλματα, κλήρωση).
// Καθαρή λογική χωρίς imports: τη χρησιμοποιούν Tablet, TV, κινητό και tests.

// screen: οθόνη της κονσόλας του Tablet (ActCampaign) όπου βρίσκονται τα κουμπιά.
export const MOVIE_ZONES = [
  {
    id: 'start',
    icon: '👟',
    label: 'Αρχή & Υποδήματα',
    desc: 'Γρήγορες κάρτες εκκίνησης, βγάλσιμο παπουτσιών/καλτσών/σαγιοναρών, σφηνάκι, παγάκι και 1ος Τροχός (Αρχή).',
    tv: 'Κάρτα-διαταγή εκκίνησης ή αφαίρεσης υποδήματος/κάλτσας/σαγιονάρας, ή γύρισμα του 1ου Τροχού.',
    play: 'Άμεση εντολή στην παίκτρια (υπόδημα, κάλτσα, σφηνάκι, παγάκι) ή αναμονή όσο κληρώνεται άλλη.',
    trials: ['shoe', 'sock', 'flipflops'],
    wheels: [1],
    games: ['beerpong'],
    actions: [
      { label: '🎰 Κλήρωση & βγάλσιμο υποδημάτων', screen: 2 },
      { label: '🎡 1ος Τροχός · Μπιρ πονγκ', screen: 7 },
    ],
    screen: 2,
  },
  {
    id: 'interro',
    icon: '🔦',
    label: 'Ανάκριση & Εντάλματα',
    desc: 'Καρέκλα Ανάκρισης (δέσιμο χεριών και ποδιών), Θάρρος ή Αλήθεια, πόντοι, Λεία, Tokens, εντάλματα, Επίπεδο Καταδίωξης και Καταζητούμενη.',
    tv: 'Είσοδος στην Καρέκλα Ανάκρισης, κάρτα Θάρρος ή Αλήθεια και ένδειξη Καταζητούμενης / Επιπέδου Καταδίωξης.',
    play: 'Κουμπιά απάντησης/αποδοχής, ή άμεση ποινή από τους τροχούς σε άρνηση, δισταγμό ή λάθος.',
    trials: [],
    wheels: [],
    games: ['tod'],
    actions: [
      { label: '🪑 Καρέκλα · Θάρρος ή Αλήθεια', screen: 7 },
      { label: '👑 Πόντοι, εντάλματα & Καταζητούμενη', screen: 5 },
    ],
    screen: 7,
  },
  {
    id: 'bind',
    icon: '⛓️',
    label: 'Δεσίματα & Πράξεις',
    desc: '2ος Τροχός (Συνέχεια): μεταλλικές χειροπέδες, σχοινί, hogtie, μύτες, καρέκλα/καναπές/κρεβάτι · 3ος Τροχός (Πράξεις): γαργάλημα, σερβίρισμα, χοροί.',
    tv: 'Κάρτα-διαταγή δεσίματος (2ος Τροχός) ή πράξης (3ος Τροχός), με χρονόμετρο όπου χρειάζεται.',
    play: 'Προσωπική διαταγή δεσίματος ή πράξης και κουμπί επιβεβαίωσης ολοκλήρωσης.',
    trials: ['cuffs', 'feettie', 'toetie', 'bounddance', 'tiptoe', 'hogtie', 'onefoot', 'tickle',
      // 24.2.0 · Έξτρα δοκιμασίες
      'x_tpose', 'x_tiptoe', 'x_chair', 'x_double', 'x_gauntlet', 'x_frog', 'x_silence', 'x_chairzap', 'x_eagle', 'x_oath', 'x_suspense', 'x_wire', 'x_prison',
      // 11.7.0 · 50 νέες κάρτες (δεσίματα, στάσεις, εντολές, σκληρά)
      ...NEW_CARD_IDS],
    wheels: [2, 3, 4],
    games: [],
    actions: [
      { label: '⛓️ Δεσίματα, χοροί & πράξεις', screen: 3 },
      { label: '🎡 2ος & 3ος Τροχός', screen: 7 },
    ],
    screen: 3,
  },
  {
    id: 'night',
    icon: '🌙',
    label: 'Νύχτα, Μάσκα & Ύπνος',
    desc: 'Μάντεψε τι είναι με κλειστά μάτια (μάσκα ύπνου ή μαντήλα), βγάλσιμο καλτσών μέσα στον ύπνο και Διάλειμμα.',
    tv: 'Διαταγή για κλειστά μάτια, έναρξη «Μάντεψε τι είναι», νυχτερινή ποινή καλτσών ή μετάβαση σε Διάλειμμα.',
    play: 'Διαταγή κλεισίματος ματιών, επιλογή μαντέματος ή κάρτα Διαλείμματος.',
    trials: ['mask', 'nightsock'],
    wheels: [],
    games: ['guess'],
    actions: [
      { label: '🌙 Βράδυ στον ύπνο', screen: 4 },
      { label: '🙈 Μάντεψε τι είναι', screen: 7 },
      { label: '⏸ Διάλειμμα', screen: 1 },
    ],
    screen: 4,
  },
  {
    id: 'crisis',
    icon: '👑',
    label: 'Κρίση & Τελικό Έπαθλο',
    desc: 'Deal or No Deal (κουτιά, ΣΥΜΦΩΝΙΑ / ΟΧΙ ΣΥΜΦΩΝΙΑ, ελευθερία κοπέλας + δώρο) και υποχρεωτική κλήρωση κοπέλας + Τροχός Ποινής μετά από κάθε ήπειρο.',
    tv: 'Επιλογή κουτιού στο Deal or No Deal, απόφαση ΣΥΜΦΩΝΙΑ / ΟΧΙ ΣΥΜΦΩΝΙΑ, ελευθερία + δώρο, ή υποχρεωτική κλήρωση + Τροχός στο κλείσιμο της ηπείρου.',
    play: 'Πλήκτρα ΣΥΜΦΩΝΙΑ / ΟΧΙ ΣΥΜΦΩΝΙΑ, επιλογή κουτιού ή διαταγή στόχου στην υποχρεωτική κλήρωση.',
    trials: [],
    wheels: [],
    games: ['dond'],
    actions: [
      { label: '💼 Deal or No Deal', screen: 7 },
      { label: '🎯 Υποχρεωτική κλήρωση + Τροχός', screen: 7 },
      { label: '🗺️ Πράξεις & Φινάλε', screen: 1 },
    ],
    screen: 7,
  },
];

export const zoneById = (id) => MOVIE_ZONES.find((z) => z.id === id) || null;

const TRIAL_ZONE = Object.fromEntries(MOVIE_ZONES.flatMap((z) => z.trials.map((t) => [t, z.id])));
const WHEEL_ZONE = Object.fromEntries(MOVIE_ZONES.flatMap((z) => z.wheels.map((w) => [w, z.id])));
const GAME_ZONE = Object.fromEntries(MOVIE_ZONES.flatMap((z) => z.games.map((g) => [g, z.id])));

// Σε ποια υποκατηγορία βρίσκεται ΤΩΡΑ η Ταινία (για TV, κινητό, Tablet). null = ανάμεσα σε στιγμές (χάρτης/ταμπλό).
// night: isNight(cg) από τη μηχανή (το περνά ο καλών, για να μένει καθαρό το αρχείο).
export function zoneOf(cg = {}, { night = false } = {}) {
  if (!cg || typeof cg !== 'object') return null;
  if (cg.status === 'finale' || cg.mandatory?.pending || (cg.game === 'dond' && cg.dond)) return 'crisis';
  if (cg.status === 'standby' || (cg.game === 'guess' && cg.guess)) return 'night';
  if (cg.trial && !cg.trial.done && TRIAL_ZONE[cg.trial.id]) return TRIAL_ZONE[cg.trial.id];
  if (cg.wheel && !cg.wheel.done && WHEEL_ZONE[cg.wheel.id]) return cg.wheel.reason === 'mandatory' ? 'crisis' : WHEEL_ZONE[cg.wheel.id];
  if (cg.chair?.active) return 'interro';
  if (cg.game && GAME_ZONE[cg.game]) return GAME_ZONE[cg.game];
  if (night) return 'night';
  return null;
}
