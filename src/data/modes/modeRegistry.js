import { MOVIE_MEGA_SECTIONS } from './movieMedia.js';
// Τα ενεργά ψηφιακά modes (ξεχωριστά από τις μηχανές παιχνιδιού Classic / Arrest Heist).
export const NEW_MODES = [
  {
    id: 'deal_movie',
    name: 'DEAL OF TEMPATIONS',
    icon: '🎬',
    desc: 'Το μεγάλο ψηφιακό παιχνίδι / Ζωντανό Τηλεοπτικό Σόου: ο χάρτης των 6 ηπείρων (Κλασική, Σύλληψη & Ληστεία, Κλείδωμα με Πιτζάμες 18+, Ληστεία με Πιτζάμες & Σύλληψη, Κατάληψη της Βίλας, Φυλακή Υψίστης Ασφαλείας στα 48h/72h) σε πράξεις — Γρήγορο σετ, 48ωρο ή 72ωρο — με Στα Προηγούμενα, Διάλειμμα, κοινό σκορ, Λεία, Tokens, Επίπεδο Καταδίωξης, κληρώσεις, νύχια, παπούτσια/κάλτσες ένα-ένα, χορούς, δεσίματα, νυχτερινή φάση και Μεγάλο Δώρο.',
    min: 3,
    max: 10,
    acts: ['campaign'],
    actDurations: { campaign: 2880 },
    minutes: 2880,
  },
  {
    id: 'lockdown',
    name: 'ΚΛΕΙΔΩΜΑ ΜΕ ΠΙΤΖΑΜΕΣ 18+',
    icon: '🚨',
    desc: 'Χρονομετρημένο Δωμάτιο Απόδρασης 60 λεπτών με ομαδικούς γρίφους, αισθησιακές δοκιμασίες, δολιοφθορά, μίνι παιχνίδια, κωδικό εξόδου και VIP Θησαυροφυλάκιο.',
    min: 3,
    max: 8,
    acts: ['lockdown'],
    actDurations: { lockdown: 60 },
    minutes: 60,
  },

  {
    id: 'marathon_4h',
    name: 'ΛΗΣΤΕΙΑ ΜΕ ΠΙΤΖΑΜΕΣ & ΣΥΛΛΗΨΗ',
    icon: '🚔',
    desc: 'Το Απόλυτο Κλείδωμα στο Σαλόνι: ταμπλό 21 τετραγώνων, Αστυνόμος & Φυγάδες, αστέρια Καταζητούμενης, Λεία, σαγιονάρες/κάλτσες ως άμυνα, χειροπέδες, ανάκριση με μυστική ψηφοφορία, Μετρητής Ντεσιμπέλ και φινάλε Ξυπόλυτη Απόδραση. 18+.',
    min: 3,
    max: 10,
    acts: ['lounge'],
    actDurations: { lounge: 105 },
    minutes: 105,
  },
  {
    id: 'villa_takeover',
    name: 'ΚΑΤΑΛΗΨΗ ΤΗΣ ΒΙΛΑΣ 48/72',
    icon: '🏝️',
    desc: 'Πολυήμερο ψηφιακό παιχνίδι 18+ σε βίλα / Airbnb, σε έκδοση 48 ή 72 ωρών: ταμπλό 3 κύκλων και 48/72 τετραγώνων, Γύρος Αφαίρεσης σε 4 βήματα, σαγιονάρες & χρώμα νυχιών, δεσίματα, μύτες, γαργάλημα, χορός, σφηνάκια με δεμένα χέρια, Απόλυτες Διαταγές, Κλέφτρες & Αστυνομικίνες, διπλή Νυχτερινή Ληστεία Καλτσών, μυστικοί ρόλοι, συμμαχίες και τετραψήφιος κωδικός για την Τελική Αναμέτρηση.',
    min: 3,
    max: 8,
    acts: ['villa'],
    actDurations: { villa: 2880 },
    minutes: 2880,
  },
  // 23.0.0 · ξανά ενεργό: ήπιο / warm-up παιχνίδι, ξεχωριστό από την Ταινία
  {
    id: 'pedi_glam',
    name: 'ΠΙΤΖΑΜΕΣ & ΠΕΝΤΙΚΙΟΥΡ · 90′',
    icon: '💅',
    desc: 'Ψηφιακή εμπειρία 90 λεπτών με Περιποίηση Ποδιών, ASMR, μάσκες, φτερά, κρέμες, Μάρκες Γκλαμ και εξομολογήσεις.',
    min: 3,
    max: 8,
    acts: ['board', 'midnight'],
    actDurations: { board: 60, midnight: 30 },
    minutes: 90,
  },

];

// Αποσυρμένα modes: δεν εμφανίζονται πουθενά, μένουν μόνο για να ανοίγουν παλιές αποθηκευμένες συνεδρίες.
export const RETIRED_MODES = [
  // 23.0.0 · Το «Μπιτς Μπαρ» (αφαιρέθηκε στην 7.5.0) σβήστηκε τελείως.
  {
    id: 'pedi_extended',
    name: 'ΠΙΤΖΑΜΕΣ & ΠΕΝΤΙΚΙΟΥΡ — ΕΚΤΕΤΑΜΕΝΟ',
    icon: '💅',
    desc: 'Εκτεταμένη εμπειρία 2–2,5 ωρών με διαδοχικές κάρτες, mini-games, χρονόμετρα και κλιμακούμενες προκλήσεις.',
    min: 3,
    max: 8,
    acts: ['board', 'midnight'],
    actDurations: { board: 90, midnight: 60 },
    retired: true,
    minutes: 150,
  },
];

// alt: η ενότητα είναι «εναλλακτική εικόνα» της φάσης alt — εναλλάσσεται ζωντανά μαζί της (βλ. src/lib/sectionVariants.js).
export const MODE_MEDIA_SECTIONS = {
  classic: [
    { id: 'setup', label: 'Προετοιμασία', filename: 'classic_setup.jpg' },
    { id: 'board', label: 'Ταμπλό 24 θέσεων · Περιπολία', filename: 'classic_board.jpg' },
    { id: 'truth_dare', label: 'Αλήθεια ή Θάρρος', filename: 'classic_truth_dare.jpg' },
    { id: 'police', label: 'Αστυνομικός έλεγχος · Ανάκριση', filename: 'classic_police.jpg' },
    { id: 'black_market', label: 'Μαύρη αγορά', filename: 'classic_black_market.jpg' },
    { id: 'warrant', label: 'Ένταλμα', filename: 'classic_warrant.jpg' },
    { id: 'finale', label: 'Φινάλε', filename: 'classic_finale.jpg' },
  ],
  arrest_heist: [
    { id: 'teams', label: 'Alpha vs Beta', filename: 'heist_teams.jpg' },
    { id: 'rounds', label: 'Γύροι ληστείας', filename: 'heist_rounds.jpg' },
    { id: 'penalties', label: 'Στάδια ποινών', filename: 'heist_penalties.jpg' },
    { id: 'escape', label: 'Η Μεγάλη Απόδραση', filename: 'heist_escape.jpg' },
    { id: 'victory', label: 'Νίκη & στέψη', filename: 'heist_victory.jpg' },
    { id: 'planning', label: 'Σχεδιασμός ληστείας', filename: 'heist_planning.jpg', alt: 'teams' },
    { id: 'arrest', label: 'Σύλληψη & ανάκριση', filename: 'heist_arrest.jpg', alt: 'penalties' },
  ],
  deal_movie: [
    { id: 'classic', label: 'Ήπειρος 1 — Κλασική', filename: 'movie_continent_classic.jpg' },
    { id: 'arrest_heist', label: 'Ήπειρος 2 — Σύλληψη & Ληστεία', filename: 'movie_continent_arrest_heist.jpg' },
    { id: 'lockdown', label: 'Ήπειρος 3 — Κλείδωμα με Πιτζάμες 18+', filename: 'movie_continent_lockdown.jpg' },
    { id: 'marathon_4h', label: 'Ήπειρος 4 — Ληστεία με Πιτζάμες & Σύλληψη', filename: 'movie_continent_pajama_heist.jpg' },
    { id: 'villa_takeover', label: 'Ήπειρος 5 — Κατάληψη της Βίλας', filename: 'movie_continent_villa.jpg' },
    { id: 'transition', label: 'Μετάβαση — Στα Προηγούμενα', filename: 'movie_previously_on.jpg' },
    { id: 'standby', label: 'Διάλειμμα — αναμονή επόμενης πράξης', filename: 'movie_standby.jpg' },
    { id: 'night', label: 'Βράδυ στον Ύπνο', filename: 'movie_night.jpg' },
    { id: 'finale', label: 'Μεγάλο Φινάλε & Μεγάλο Δώρο', filename: 'movie_finale.jpg' },
    { id: 'chair', label: 'Καρέκλα Ανάκρισης', filename: 'movie_chair.jpg' },
    { id: 'tod', label: '1ο παιχνίδι — Θάρρος ή Αλήθεια', filename: 'movie_truth_dare.jpg' },
    { id: 'beerpong', label: '2ο παιχνίδι — Μπιρ πονγκ', filename: 'movie_beerpong.jpg' },
    { id: 'guess', label: '3ο παιχνίδι — Μάντεψε τι είναι', filename: 'movie_guess.jpg' },
    { id: 'dond', label: '4ο παιχνίδι — Deal or No Deal', filename: 'movie_deal_or_no_deal.jpg' },
    { id: 'wheel', label: 'Τροχοί Ποινών', filename: 'movie_wheels.jpg' },
    { id: 'mandatory', label: 'Υποχρεωτική κλήρωση μετά την ήπειρο', filename: 'movie_mandatory_draw.jpg' },
    { id: 'warrant', label: 'Ένταλμα, Επίπεδο Καταδίωξης & Καταζητούμενη', filename: 'movie_warrant.jpg' },
    ...MOVIE_MEGA_SECTIONS,
  ],
  villa_takeover: [
    { id: 'arrival', label: 'Ημέρα 1 — Άφιξη & Γύρος Αφαίρεσης', filename: 'villa_day1.jpg' },
    { id: 'temptation', label: 'Ημέρα 2 — Ένταση & Μίνι-Παιχνίδια', filename: 'villa_day2.jpg' },
    { id: 'takeover', label: 'Ημέρα 3 — Ανατροπή Συμμαχιών', filename: 'villa_day3.jpg' },
    { id: 'night', label: 'Νύχτες — Νυχτερινή Ληστεία Καλτσών', filename: 'villa_night.jpg' },
    { id: 'strip', label: '4-Βήμα Γύρου Αφαίρεσης', filename: 'villa_round_strip.jpg', alt: 'arrival' },
    { id: 'restraint', label: 'Δεσίματα, μύτες & γαργάλημα', filename: 'villa_restraint.jpg', alt: 'temptation' },
    { id: 'nails', label: 'Σαγιονάρες & χρώμα νυχιών', filename: 'villa_nails.jpg', alt: 'arrival' },
    { id: 'command', label: 'Απόλυτη Διαταγή & Άγαλμα', filename: 'villa_command.jpg' },
    { id: 'cops', label: 'Κλέφτρες & Αστυνομικίνες', filename: 'villa_cops.jpg' },
    { id: 'roles', label: 'Μυστικοί ρόλοι, συμμαχίες & ψηφοφορίες', filename: 'villa_roles.jpg', alt: 'takeover' },
    { id: 'finale', label: 'Τελική Αναμέτρηση & κωδικός', filename: 'villa_finale.jpg' },
    { id: 'crown', label: 'Απονομή — Βασίλισσα της Βίλας', filename: 'villa_crown.jpg' },
    { id: 'mega_cycle1', label: 'Κύκλος 1 — Άφιξη', filename: 'villa_cycle1_arrival.jpg', alt: 'arrival' },
    { id: 'mega_cycle2', label: 'Κύκλος 2 — Πειρασμός', filename: 'villa_cycle2_temptation.jpg', alt: 'temptation' },
    { id: 'mega_cycle3', label: 'Κύκλος 3 — Ανατροπή', filename: 'villa_cycle3_takeover.jpg', alt: 'takeover' },
    { id: 'mega_night_one', label: 'Πρώτη νύχτα', filename: 'villa_night_one.jpg', alt: 'night' },
    { id: 'mega_second_night', label: 'Δεύτερη νύχτα', filename: 'villa_second_night.jpg', alt: 'night' },
    { id: 'mega_after_dark', label: 'Μετά τα Μεσάνυχτα', filename: 'villa_after_dark.jpg', alt: 'night' },
    { id: 'mega_night_sock', label: 'Νυχτερινή Ληστεία Καλτσών', filename: 'villa_night_sock_heist.jpg', alt: 'night' },
    { id: 'mega_midnight', label: 'Ειδοποίηση μεσάνυχτα', filename: 'villa_midnight_notification.jpg', alt: 'night' },
    { id: 'mega_footwear_strip', label: 'Γύρος Αφαίρεσης παπουτσιών', filename: 'villa_footwear_round_strip.jpg', alt: 'strip' },
    { id: 'mega_locked_feet', label: 'Κλειδωμένα πόδια', filename: 'villa_locked_feet.jpg', alt: 'restraint' },
    { id: 'mega_hand_lock', label: 'Κλείδωμα χεριών', filename: 'villa_hand_lock.jpg', alt: 'restraint' },
    { id: 'mega_high_hands', label: 'Χέρια ψηλά', filename: 'villa_high_hands.jpg', alt: 'restraint' },
    { id: 'mega_big_toe', label: 'Αποστολή αντίχειρα', filename: 'villa_big_toe_mission.jpg', alt: 'restraint' },
    { id: 'mega_balance', label: 'Ισορροπία στο ένα πόδι', filename: 'villa_balance_one_leg.jpg', alt: 'restraint' },
    { id: 'mega_barefoot_dance', label: 'Ξυπόλητος χορός', filename: 'villa_barefoot_dance.jpg', alt: 'restraint' },
    { id: 'mega_free_dance', label: 'Χορός χωρίς χέρια', filename: 'villa_hands_free_dance.jpg', alt: 'restraint' },
    { id: 'mega_partner', label: 'Συντονισμός ζευγαριού', filename: 'villa_partner_coordination.jpg', alt: 'restraint' },
    { id: 'mega_blackmail', label: 'Μαύρη αγορά εκβιασμών', filename: 'villa_blackmail_market.jpg', alt: 'temptation' },
    { id: 'mega_double', label: 'Διπλά ή τίποτα', filename: 'villa_double_or_nothing.jpg', alt: 'temptation' },
    { id: 'mega_roulette', label: 'Ρουλέτα αλήθειας', filename: 'villa_truth_roulette.jpg', alt: 'temptation' },
    { id: 'mega_confessions', label: 'Μυστικές εξομολογήσεις', filename: 'villa_secret_confessions.jpg', alt: 'temptation' },
    { id: 'mega_sensory', label: 'Μάντεψε με τις αισθήσεις', filename: 'villa_sensory_guess.jpg', alt: 'temptation' },
    { id: 'mega_escape', label: 'Δοκιμασία απόδρασης', filename: 'villa_escape_challenge.jpg', alt: 'takeover' },
    { id: 'mega_last_pair', label: 'Το τελευταίο ζευγάρι', filename: 'villa_last_pair.jpg', alt: 'takeover' },
    { id: 'mega_last_temptation', label: 'Ο τελευταίος πειρασμός', filename: 'villa_last_temptation.jpg', alt: 'takeover' },
    { id: 'mega_alliance', label: 'Ίντριγκα — συμμαχία', filename: 'villa_intrigue_alliance.jpg', alt: 'roles' },
    { id: 'mega_double_agent', label: 'Ίντριγκα — διπλή πράκτορας', filename: 'villa_intrigue_double_agent.jpg', alt: 'roles' },
    { id: 'mega_secret_msgs', label: 'Ίντριγκα — μυστικά μηνύματα', filename: 'villa_intrigue_secret_messages.jpg', alt: 'roles' },
    { id: 'mega_velvet', label: 'Ρόλος — Velvet Interrogator', filename: 'villa_role_velvet_interrogator.jpg', alt: 'roles' },
    { id: 'mega_final_vote', label: 'Τελική ψηφοφορία', filename: 'villa_final_vote.jpg', alt: 'roles' },
    { id: 'mega_showdown', label: 'Τελική αναμέτρηση', filename: 'villa_showdown.jpg', alt: 'finale' },
    { id: 'mega_keypad', label: 'Κωδικός θησαυροφυλακίου', filename: 'villa_vault_keypad.jpg', alt: 'finale' },
    { id: 'mega_award_queen', label: 'Βραβείο — Βασίλισσα', filename: 'villa_award_queen.jpg', alt: 'crown' },
  ],
  // 23.0.0 · Πιτζάμες & Πεντικιούρ (warm-up): 2 πράξεις + εναλλακτικές εικόνες
  pedi_glam: [
    { id: 'board', label: 'Πράξη 1 — Το Ταμπλό Γκλαμ & Χάους', filename: 'pedi_board.jpg' },
    { id: 'midnight', label: 'Πράξη 2 — Μεταμεσονύχτιο ASMR & Θησαυροφυλάκιο', filename: 'pedi_midnight.jpg' },
    { id: 'pedicure', label: 'Περιποίηση ποδιών & βερνίκι', filename: 'pedi_pedicure.jpg', alt: 'board' },
    { id: 'glam_tokens', label: 'Μάρκες Γκλαμ & Αγορά', filename: 'pedi_glam_tokens.jpg', alt: 'board' },
    { id: 'chaos', label: 'Κάρτες Χάους', filename: 'pedi_chaos.jpg', alt: 'board' },
    { id: 'asmr', label: 'Τυφλό Τεστ ASMR & Ψίθυροι', filename: 'pedi_asmr.jpg', alt: 'midnight' },
    { id: 'vault', label: 'Είσοδος στο Θησαυροφυλάκιο', filename: 'pedi_vault.jpg', alt: 'midnight' },
  ],
  marathon_4h: [
    { id: 'phase1', label: 'Φάση 1 — Warm-up & Slipper Grabbing', filename: 'lounge_phase1.jpg' },
    { id: 'phase2', label: 'Φάση 2 — The Handcuff Escalation', filename: 'lounge_phase2.jpg' },
    { id: 'phase3', label: 'Φάση 3 — Κλείδωμα & Πρόκληση Ντεσιμπέλ', filename: 'lounge_phase3.jpg' },
    { id: 'phase4', label: 'Φάση 4 — Ξυπόλητη Απόδραση & Στέμμα', filename: 'lounge_phase4.jpg' },
    { id: 'prep', label: 'Προετοιμασία & Ρόλοι', filename: 'lounge_prep.jpg', alt: 'phase1' },
    { id: 'interrogation', label: 'Ανάκριση & μυστική ψηφοφορία', filename: 'lounge_interrogation.jpg', alt: 'phase2' },
    { id: 'loot', label: 'Αστέρια Καταζητούμενης & Λεία', filename: 'lounge_loot.jpg', alt: 'phase4' },
  ],
  lockdown: [
    { id: 'level1', label: 'Επίπεδο 1 — Η θυσία της ομήρου', filename: 'section1_Level1_Hostage_Sacrifice.jpg' },
    { id: 'level2', label: 'Επίπεδο 2 — Ο αισθησιακός γρίφος', filename: 'section2_Level2_Sensory_Cipher.jpg' },
    { id: 'level3', label: 'Επίπεδο 3 — Δολιοφθορά', filename: 'section3_Level3_Sabotage_Override.jpg' },
    { id: 'level4', label: 'Επίπεδο 4 — Ο κωδικός εξόδου', filename: 'section4_Level4_Exit_Code.jpg' },
    { id: 'level5', label: 'Επίπεδο 5 — VIP Θησαυροφυλάκιο', filename: 'section5_Level5_VIP_Vault.jpg' },
    { id: 'briefing', label: 'Ενημέρωση — Έναρξη Κλειδώματος', filename: 'lockdown_briefing.jpg', alt: 'level1' },
    { id: 'escape', label: 'Escape — Έξοδος', filename: 'lockdown_escape.jpg', alt: 'level5' },
  ],
};

export const isNewMode = (id) => NEW_MODES.some((m) => m.id === id) || RETIRED_MODES.some((m) => m.id === id);
export const modeMeta = (id) => NEW_MODES.find((m) => m.id === id) || RETIRED_MODES.find((m) => m.id === id);

// iOS 27 · μαύρο & χρυσό. Κάθε mode έχει δική του απόχρωση χρυσού (όχι άλλο χρώμα).
export const MODE_THEMES = {
  lockdown: { bg: '#000000', accent: '#E8C26B', accent2: '#F7E3A8', danger: '#FF453A' },
  pedi_glam: { bg: '#000000', accent: '#E8C26B', accent2: '#F7E3A8', danger: '#FF453A' },
  pedi_extended: { bg: '#000000', accent: '#E8C26B', accent2: '#F7E3A8', danger: '#FF453A' },
  marathon_4h: { bg: '#000000', accent: '#D9B45B', accent2: '#F7E3A8', danger: '#FF453A' },
  villa_takeover: { bg: '#000000', accent: '#E8C26B', accent2: '#F7E3A8', danger: '#FF453A' },
  deal_movie: { bg: '#000000', accent: '#FF3B5C', accent2: '#F7E3A8', danger: '#FF453A' },
};

export const ACT_META = {
  board: { title: 'Πράξη 1 · Το Ταμπλό Γκλαμ & Χάους', minutes: 60 },
  midnight: { title: 'Πράξη 2 · Μεταμεσονύχτιο ASMR & Μυστικό Θησαυροφυλάκιο', minutes: 45 },
  lockdown: { title: 'Κλείδωμα με Πιτζάμες (18+)', minutes: 60 },
  morning: { title: 'Πράξη 4 · Εκτεταμένη Πρωινή Απόδραση & VIP Θησαυροφυλάκιο', minutes: 45 },
  lounge: { title: 'Το Απόλυτο Κλείδωμα στο Σαλόνι', minutes: 105 },
  villa: { title: 'Κατάληψη της Βίλας · 48/72', minutes: 2880 },
  campaign: { title: 'DEAL OF TEMPATIONS', minutes: 2880 },
};


// Μηχανές παιχνιδιού (ταμπλό με ζάρι) — ξεχωριστή κατηγορία από τα ψηφιακά modes.
export const ENGINE_MODES = [
  { id: 'classic', name: 'ΚΛΑΣΙΚΗ', icon: '🎲', kind: 'engine' },
  { id: 'arrest_heist', name: 'ΣΥΛΛΗΨΗ & ΛΗΣΤΕΙΑ', icon: '🚨', kind: 'engine' },
];

// Όλα τα ενεργά modes για το MODE MEDIA CENTER: πρώτα οι μηχανές, μετά τα ψηφιακά.
export const MEDIA_MODES = [
  ...ENGINE_MODES,
  ...NEW_MODES.map(({ id, name, icon }) => ({ id, name, icon, kind: 'digital' })),
];

// Διάρκεια για Site, Promo και φόρμες: «105′», «3 ώρες», «48 ή 72 ώρες».
export function durationLabel(meta) {
  if (!meta?.minutes) return '';
  if (meta.id === 'villa_takeover') return '48 ή 72 ώρες';
  if (meta.id === 'deal_movie') return 'Βραδιά, 48 ή 72 ώρες';
  if (meta.minutes < 120) return `${meta.minutes}′`;
  const h = meta.minutes / 60;
  return `${h.toLocaleString('el-GR', { maximumFractionDigits: 1 })} ώρες`;
}
