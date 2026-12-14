// 24.2.0 · Έξτρα δοκιμασίες: οι διαδραστικές δοκιμασίες των παλιών μηχανών (Extreme Protocols, Βόμβα, Φυλακή)
// μπαίνουν μέσα στην Ταινία ως κανονικές δοκιμασίες (TRIALS). Ίδιο σκορ (applyDelta), ίδια TV, ίδιο κινητό, ίδιο ΣΤΟΠ.
// comp = ποιο διαδραστικό εργαλείο ανοίγει στο Tablet όσο τρέχει. pair = θέλει 2η παίκτρια (η 1η εκτελέστρια).
import { EXTREME_PROTOCOLS } from '../gameContent.js';

const EP = Object.fromEntries(EXTREME_PROTOCOLS.map((p) => [p.id, p]));
const X = (id, ep, title, comp, win, lose, extra = {}) => ({
  id, icon: EP[ep]?.icon || extra.icon || '⚡', title, text: extra.text || EP[ep]?.desc || '', secs: extra.secs ?? EP[ep]?.duration ?? 0,
  win, lose, comp, extra: true, screen: 3, ...extra,
});

export const EXTRA_TRIALS = [
  X('x_tpose', 'EP-01', 'Σταύρωση στον τοίχο (T-Pose)', 'TPoseRestraint', { points: 4 }, { points: -2, wanted: 1 }),
  X('x_tiptoe', 'EP-02', 'Μετέωρες μύτες με δεμένα δάχτυλα', 'TiptoeCounter', { points: 4, tokens: 1 }, { points: -2, wanted: 1 }, { state: { hands: 'tied_up', feet: 'toes' } }),
  X('x_chair', 'EP-03', 'Ανάκριση στην καρέκλα στα σκοτεινά', 'InterrogationCycle', { points: 5 }, { points: -3, wanted: 1 }, { state: { mask: true } }),
  X('x_double', 'EP-04', 'Διπλό δέσιμο σε άγκυρα', 'DoubleHogtie', { points: 5 }, { points: -3, wanted: 1 }, { pair: true, executors: true, state: { hands: 'hogtie', feet: 'hogtie' }, high: true }),
  X('x_gauntlet', 'EP-05', 'Πάγος, βούρτσα & φτερό', 'ToolGauntlet', { points: 6, tokens: 1 }, { points: -3, wanted: 1 }, { needsBare: true, executors: true }),
  X('x_frog', 'EP-06', 'Ισορροπία σε δέσιμο βατράχου', 'FrogTieBalance', { points: 4 }, { points: -2 }, { state: { feet: 'tied' } }),
  X('x_silence', 'EP-07', 'Αισθητηριακή απομόνωση · σίγαση', 'CurseOfSilence', { points: 3 }, { points: -2 }, { state: { mask: true } }),
  X('x_chairzap', 'EP-08', 'Η ηλεκτρική καρέκλα του γαργαλητού', 'ElectricChair', { points: 5 }, { points: -3, wanted: 1 }, { needsBare: true, executors: true }),
  X('x_eagle', 'EP-09', 'Δεμένη σε Χ στο πάτωμα', 'SpreadEagleLive', { points: 6, tokens: 1 }, { points: -3, wanted: 1 }, { executors: true, high: true }),
  X('x_oath', 'EP-10', 'Ο αμετάκλητος όρκος (γεμάτο ποτήρι)', 'UnbrokenOath', { points: 3 }, { points: -2 }, { executors: true }),
  X('x_suspense', null, 'Αγωνία στις μύτες', 'TiptoeSuspense', { points: 3 }, { points: -2 }, { icon: '🩰', secs: 30,
    text: 'ΑΓΩΝΙΑ ΣΤΙΣ ΜΥΤΕΣ. Σήκω στις μύτες για 30″. Κάθε φορά που ακουμπάς φτέρνα: +10″ γαργάλημα στα πέλματα.' }),
  X('x_wire', null, 'Κόψε το σωστό καλώδιο', 'WireCutGame', { points: 4, loot: 1 }, { points: -2, wanted: 1 }, { icon: '💣', secs: 0,
    text: 'Η ΒΟΜΒΑ. Κόψε τα τρία καλώδια με τη σωστή σειρά. Λάθος καλώδιο: η βόμβα «σκάει» και πληρώνεις την ποινή.' }),
  X('x_prison', null, 'Απόδραση από τη φυλακή', 'PrisonBreak', { points: 4, wanted: -1 }, { points: -2, wanted: 1 }, { icon: '🔓', secs: 0,
    text: 'ΑΠΟΔΡΑΣΗ. Ρίξε το ζάρι έως τρεις φορές: με 5 ή 6 δραπετεύεις (−1 Καταζητούμενη). Αλλιώς μένεις μέσα και πληρώνεις την ποινή.' }),
];

// Φωτογραφίες (προαιρετικές): mech_<id>.jpg για κινητό, mech_<id>_16x9.jpg για TV.
export const EXTRA_TRIAL_MECH = Object.fromEntries(EXTRA_TRIALS.map((t) => [t.id, `mech_${t.id}`]));
export const EXTRA_TRIAL_LABEL = Object.fromEntries(EXTRA_TRIALS.map((t) => [t.id, t.title]));
