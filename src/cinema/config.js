// 20.0.0 · THE CINEMATIC EXPERIENCE · ρυθμίσεις (Admin → Παιχνίδι → Cinematic) και οπτική ταυτότητα.
// Αποθηκεύονται μαζί με τα media (AppSetting) και φτάνουν σε TV / Tablet / κινητά όπως το Photo Studio.

export const LOOKS = {
  classic: { name: 'Κλασικό Deal', a: '#E8C26B', b: '#0b0a0f', c: '#F7E3A8', mood: 'Μαύρο, χρυσό, πολυτελές τηλεοπτικό studio', fx: 'curtain' },
  arrest_heist: { name: 'Σύλληψη & Ληστεία', a: '#9fb4c8', b: '#0b1016', c: '#ff4d4d', mood: 'Τραπεζικό θησαυροφυλάκιο, μέταλλο, συναγερμοί', fx: 'vault' },
  lockdown: { name: 'Κλείδωμα με Πιτζάμες', a: '#b98cff', b: '#120b1d', c: '#f0d9ff', mood: 'Νυχτερινή ατμόσφαιρα, μωβ, βελούδινες υφές', fx: 'door' },
  pajama_heist: { name: 'Ληστεία με Πιτζάμες & Σύλληψη', a: '#ff7a59', b: '#130c0a', c: '#ffd2a8', mood: 'Κινηματογραφική καταδίωξη και αποστολή', fx: 'map' },
  villa_takeover: { name: 'Κατάληψη της Βίλας', a: '#5de0c8', b: '#06100f', c: '#c8fff4', mood: 'Πολυτελής βίλα, ψηφιακά συστήματα ελέγχου', fx: 'decode' },
  max_prison: { name: 'Φυλακή Υψίστης Ασφάλειας', a: '#c7c9cc', b: '#0c0d0e', c: '#ffcc00', mood: 'Βιομηχανικό σκηνικό, μεταλλικές πόρτες', fx: 'door' },
  vip: { name: 'VIP', a: '#f3e2b3', b: '#050507', c: '#ffffff', mood: 'Μαύρο διαμάντι, σαμπανί και χρυσό', fx: 'coin' },
  bach: { name: 'Bachelorette', a: '#ffb3c8', b: '#16090f', c: '#ffe3ec', mood: 'Ειδική οπτική ταυτότητα (θα οριστεί μαζί σου)', fx: 'envelope' },
  tower: { name: 'Black Tower', a: '#d9a653', b: '#05040a', c: '#f5daac', mood: 'Σκοτεινή αρχιτεκτονική, πολυτελές μυστήριο', fx: 'elevator' },
  hotel: { name: 'Black Hotel', a: '#c9a46a', b: '#08070a', c: '#efe0c4', mood: 'Κινηματογραφικό ξενοδοχείο πολυτελείας', fx: 'door' },
};
// Συνώνυμα ηπείρων του κώδικα → ταυτότητα
export const lookOf = (id = '') => LOOKS[id] || LOOKS[{ marathon_4h: 'pajama_heist', h48: 'classic', h72: 'classic' }[id]] || LOOKS.classic;

export const TRANSITIONS = {
  vault: 'Άνοιγμα χρηματοκιβωτίου', coin: 'Περιστροφή χρυσού νομίσματος', door: 'Πέρασμα μέσα από πόρτα', map: 'Κάμερα πάνω στον χάρτη',
  envelope: 'Άνοιγμα φακέλου', decode: 'Ψηφιακή αποκρυπτογράφηση', elevator: 'Μετακίνηση ανελκυστήρα', curtain: 'Άνοιγμα κουρτίνας studio',
  flip: 'Περιστροφή κάρτας', reveal: 'Αποκάλυψη αποτελέσματος', day: 'Μετάβαση ημέρας',
};
export const OPENING_STAGES = [
  ['logo', 'Λογότυπο DEAL OF TEMPATIONS', 5], ['set', 'Τρισδιάστατη αποκάλυψη σκηνικού', 6], ['experience', 'Παρουσίαση εμπειρίας', 6],
  ['cast', 'Παρουσίαση συμμετεχουσών', 0], ['map', 'Εμφάνιση χάρτη', 6], ['acts', 'Πράξεις που προβλέπονται', 7], ['countdown', 'Αντίστροφη μέτρηση', 10], ['start', 'Έναρξη', 3],
];
export const CARD_STYLES = {
  gold: { name: 'Χρυσή', face: '#17121c', edge: '#E8C26B', ink: '#F7E3A8', back: 'repeating-linear-gradient(45deg,#2a2010 0 12px,#3a2c14 12px 24px)' },
  noir: { name: 'Noir', face: '#0c0c10', edge: '#9aa0aa', ink: '#ffffff', back: 'radial-gradient(circle,#2a2a33 0,#0c0c10 70%)' },
  velvet: { name: 'Βελούδο', face: '#1d0f22', edge: '#b98cff', ink: '#f0d9ff', back: 'repeating-radial-gradient(circle,#2b1533 0 6px,#1d0f22 6px 12px)' },
  ruby: { name: 'Ρουμπίνι', face: '#1c0a0d', edge: '#ff6576', ink: '#ffe0e4', back: 'repeating-linear-gradient(-45deg,#3a1016 0 10px,#250a0e 10px 20px)' },
  emerald: { name: 'Σμαράγδι', face: '#071512', edge: '#5de0c8', ink: '#c8fff4', back: 'repeating-linear-gradient(90deg,#0d2a24 0 8px,#071512 8px 16px)' },
  steel: { name: 'Ατσάλι', face: '#101317', edge: '#c7c9cc', ink: '#eef2f6', back: 'linear-gradient(135deg,#2b3038,#101317 60%,#3b414b)' },
};
export const REVEALS = { flip: 'Περιστροφή', rise: 'Ανάδυση', slide: 'Σύρσιμο', shuffle: 'Ανακάτεμα & επιλογή', tap: 'Άνοιγμα με άγγιγμα' };
export const TIMER_STYLES = { ring: 'Κυκλικό', digital: 'Ψηφιακό', bar: 'Μπάρα προόδου' };

export const DEFAULTS = {
  enabled: true,
  quality: 'high', // high | light (παλαιότερες TV / κινητά)
  speed: 1, // 0.5 γρήγορα · 1 κανονικά · 1.5 αργά
  presentations: { opening: true, transitions: true, players: true, scoreboard: true, cards3d: true, deal3d: true, arena: true },
  transitions: {}, // ανά ήπειρο: κλειδί TRANSITIONS
  usePhotos: true,
  tvInfo: 'full', // full | compact | minimal
  opening: OPENING_STAGES.map(([k]) => k),
  cards: {}, // ανά κατηγορία τράπουλας: { style, font, photo, timer, reveal, border }
  timers: {}, // ανά δοκιμασία ή 'default': TIMER_STYLES
  previous: null, // για «Επαναφορά της προηγούμενης εμφάνισης»
};

let current = { ...DEFAULTS };
export function setCinema(cfg) { current = { ...DEFAULTS, ...(cfg || {}), presentations: { ...DEFAULTS.presentations, ...(cfg?.presentations || {}) } }; }
export function cinema() { return current; }
export const on = (key) => current.enabled !== false && current.presentations?.[key] !== false;
export const light = () => current.quality === 'light';
export const dur = (sec) => sec * (Number(current.speed) || 1);
export function cardLook(category = '') {
  const c = current.cards?.[category] || current.cards?.default || {};
  return { style: 'gold', font: 'Georgia', photo: 'top', timer: true, reveal: 'flip', border: 2, ...c, palette: CARD_STYLES[c.style || 'gold'] || CARD_STYLES.gold };
}
export const transitionFor = (continent) => current.transitions?.[continent] || lookOf(continent).fx;
