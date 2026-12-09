// 29.0.0 · 💎 VIP «χωρίς όρια» — για εξαιρετικές περιπτώσεις και παρέες κοριτσιών που ΔΕΝ έχουν όρια.
// Η πρόσκληση είναι προσωπική (ένα link ανά κοπέλα). Η φόρμα ΔΕΝ ρωτά «Δεν επιθυμώ…»: ρωτά τι θέλει να της τύχει
// ΟΠΩΣΔΗΠΟΤΕ και ζητά μυστικά για τις άλλες. Το 18+ και η λέξη ΣΤΟΠ μένουν πάντα υποχρεωτικά.

export const VIP_BADGE = '💎 VIP';
export const VIP_REFUSE_PENALTY = 4; // «⏭ Skip / Εναλλακτική» σε VIP βραδιά (κανονικά 2). Το ΣΤΟΠ μένει πάντα δωρεάν.

// «Τι θέλω να μου τύχει οπωσδήποτε»
export const VIP_WANTS = [
  { id: 'cuffs', icon: '⛓️', label: 'Χειροπέδες' },
  { id: 'rope', icon: '🪢', label: 'Δέσιμο χεριών / ποδιών' },
  { id: 'toes', icon: '🦶', label: 'Δέσιμο μεγάλων δαχτύλων' },
  { id: 'hogtie', icon: '🎀', label: 'Hogtie' },
  { id: 'chair', icon: '🪑', label: 'Δεμένη στην καρέκλα' },
  { id: 'tickle_feet', icon: '🪶', label: 'Γαργάλημα στις πατούσες' },
  { id: 'tickle_body', icon: '🤭', label: 'Γαργάλημα σε πλευρά / μέση / μασχάλες' },
  { id: 'mask', icon: '😶‍🌫️', label: 'Μάσκα ύπνου / τυφλά' },
  { id: 'barefoot', icon: '🩴', label: 'Ξυπόλυτη / σαγιονάρες' },
  { id: 'clothes', icon: '👙', label: 'Βγάλσιμο ρούχων έως εσώρουχα (1vs1)' },
  { id: 'dance', icon: '💃', label: 'Χορός μπροστά στην παρέα' },
  { id: 'shots', icon: '🥃', label: 'Σφηνάκια' },
  { id: 'q18', icon: '🔥', label: 'Ερωτήσεις & εξομολογήσεις 18+' },
  { id: 'wheel', icon: '🎡', label: 'Ο Τροχός Ποινών να με διαλέξει' },
];
export const VIP_WANT_IDS = VIP_WANTS.map((w) => w.id);
export const VIP_SECRETS_MAX = 5;

// Επιλογές της φόρμας (ίδιες τιμές με την κανονική φόρμα, για να διαβάζονται σωστά από το Tablet)
export const VIP_SHOES = [{ id: 'sneakers', label: 'Αθλητικά', icon: '👟' }, { id: 'heels', label: 'Τακούνια', icon: '👠' }, { id: 'boots', label: 'Μποτάκια', icon: '🥾' }, { id: 'flats', label: 'Μπαλαρίνες', icon: '🥿' }, { id: 'flipflops', label: 'Σαγιονάρες', icon: '🩴' }];
export const VIP_SOCKS = [{ id: 'short', label: 'Κοντές', icon: '🧦' }, { id: 'long', label: 'Ψηλές', icon: '🧦' }, { id: 'fluffy', label: 'Χνουδωτές', icon: '☁️' }, { id: 'none', label: 'Χωρίς', icon: '⭕' }];

// Προτεραιότητα στις πιο έντονες ΥΠΑΡΧΟΥΣΕΣ δοκιμασίες και ποινές (σε VIP βραδιά)
export const VIP_INTENSE_TRIALS = ['hogtie', 'x_prison', 'x_chairzap', 'x_gauntlet', 'x_double', 'x_wire', 'x_suspense', 'tickle', 'feettie', 'toetie', 'cuffs', 'mask', 'nightsock'];
export const VIP_INTENSE_WHEEL = [
  'w1_mask', 'w1_barefoot',
  'w2_cuffs', 'w2_feettoes', 'w2_hogtie', 'w2_chair',
  'w3_tickle_feet', 'w3_tickle_both', 'w3_tickle_hogtie',
  'w4_hogtie_rug', 'w4_hogtie_sofa', 'w4_tickle_hogtie', 'w4_tickle_chair', 'w4_tickle_group', 'w4_cuffs_arrest', 'w4_chair_heels', 'w4_cuffs_ankle',
];
export const VIP_WHEEL_WEIGHT = 5; // 29.3.0 · στον Τροχό, οι έντονες ποινές έχουν 5 φορές περισσότερες πιθανότητες
export const VIP_PHOTOS = [
  ['vip_invite_envelope', 'VIP πρόσκληση · φάκελος με σφραγίδα (μαύρο-χρυσό)'],
  ['vip_invite_card', 'VIP πρόσκληση · κάρτα μέσα στον φάκελο'],
];
