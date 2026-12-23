// 22.0.0 · THE ESCAPE EXPERIENCE · κατάλογοι (τρόποι, γρίφοι, κλειδαριές, αντικείμενα, σημεία).
export const MODES = [
  ['standalone', 'Standalone', 'Αυτόνομο Escape Room'],
  ['integrated', 'Integrated', 'Μέσα σε υπάρχουσα ήπειρο (το ξεκινάς από το Tablet στην πράξη της)'],
  ['team', 'Team Escape', 'Συνεργασία ομάδας'],
  ['parallel', 'Parallel Escape', 'Κάθε ομάδα σε διαφορετικό δωμάτιο'],
  ['marathon', 'Marathon Escape', 'Εξέλιξη σε περισσότερες ημέρες (παύση / συνέχεια)'],
  ['physical', 'Physical Escape', 'Σύνδεση με πραγματικά αντικείμενα (κωδικοί / QR)'],
  ['digital', 'Digital Escape', 'Εξ ολοκλήρου μέσα στις οθόνες'],
];
// [id, όνομα, μηχανισμός, είδος απάντησης] · answer: 'text' = σύγκριση κειμένου · 'done' = λύνεται μέσα στο widget
export const PUZZLES = [
  ['code', 'Αριθμητικός κωδικός', 'Εισαγωγή αριθμών', 'text'],
  ['word', 'Κωδικός λέξης', 'Εύρεση συγκεκριμένης λέξης', 'text'],
  ['symbols', 'Σύμβολα', 'Αντιστοίχιση συμβόλων', 'text'],
  ['colors', 'Χρωματική ακολουθία', 'Σωστή σειρά χρωμάτων', 'text'],
  ['order', 'Σειρά αντικειμένων', 'Ταξινόμηση στοιχείων', 'text'],
  ['hidden', 'Κρυμμένο αντικείμενο', 'Εντοπισμός μέσα σε εικόνα', 'spot'],
  ['jigsaw', 'Jigsaw', 'Συναρμολόγηση εικόνας', 'done'],
  ['sliding', 'Sliding Puzzle', 'Μετακίνηση πλακιδίων', 'done'],
  ['memory', 'Memory', 'Αντιστοίχιση ζευγαριών', 'done'],
  ['audio', 'Ηχητικός γρίφος', 'Αναγνώριση ήχων', 'text'],
  ['diff', 'Οπτική παρατήρηση', 'Εύρεση διαφορών', 'spot'],
  ['logic', 'Λογικός γρίφος', 'Συνδυασμός πληροφοριών', 'text'],
  ['maze', 'Λαβύρινθος', 'Εύρεση διαδρομής', 'done'],
  ['discs', 'Περιστρεφόμενοι δίσκοι', 'Ευθυγράμμιση στοιχείων', 'text'],
  ['wires', 'Συνδέσεις καλωδίων', 'Σωστή σύνδεση ψηφιακών σημείων', 'text'],
  ['qr', 'QR Hunt', 'Συλλογή στοιχείων από QR', 'codes'],
  ['message', 'Κρυφό μήνυμα', 'Αποκάλυψη με διαθέσιμο εργαλείο', 'text'],
  ['coop', 'Συνεργατικός γρίφος', 'Διαφορετικά στοιχεία ανά κινητό', 'text'],
  ['simul', 'Ταυτόχρονη ενεργοποίηση', 'Συντονισμός πολλών συσκευών', 'press'],
  ['combo', 'Συνδυαστικός γρίφος', 'Χρήση προηγούμενων λύσεων', 'text'],
];
export const puzzleType = (id) => PUZZLES.find((p) => p[0] === id) || PUZZLES[0];
export const LOCKS = [
  ['keypad', 'Αριθμητικό πληκτρολόγιο'], ['safe', 'Περιστρεφόμενο χρηματοκιβώτιο'], ['padlock', 'Ψηφιακό λουκέτο'],
  ['letters', 'Κλειδαριά γραμμάτων'], ['symbols', 'Κλειδαριά συμβόλων'], ['colors', 'Κλειδαριά χρωμάτων'],
  ['card', 'Μαγνητική κάρτα'], ['key', 'Ψηφιακό κλειδί'], ['switches', 'Διακόπτες'], ['multi', 'Συνδυασμός πολλαπλών κλειδιών'],
];
export const ITEM_KINDS = [['key', '🗝 Κλειδί'], ['folder', '📁 Φάκελος'], ['doc', '📄 Έγγραφο'], ['map', '🗺 Χάρτης'], ['photo', '🖼 Φωτογραφία'], ['card', '💳 Κάρτα πρόσβασης'], ['code', '🔢 Τμήμα κωδικού'], ['piece', '🧩 Κομμάτι γρίφου'], ['tool', '🔦 Εργαλείο']];
export const itemIcon = (k) => (ITEM_KINDS.find((x) => x[0] === k) || ['', '📦'])[1].split(' ')[0];
export const SPOTS = [['drawer', 'Συρτάρι'], ['door', 'Πόρτα'], ['painting', 'Πίνακας'], ['desk', 'Γραφείο'], ['folder', 'Φάκελος'], ['safe', 'Χρηματοκιβώτιο'], ['shelf', 'Βιβλιοθήκη'], ['object', 'Αντικείμενο']];
export const SPOT_ACTIONS = [['item', 'Δίνει αντικείμενο'], ['puzzle', 'Ανοίγει γρίφο'], ['text', 'Δείχνει μήνυμα'], ['room', 'Πάει σε δωμάτιο']];
export const DEVICES = [['tv', 'TV 1'], ['tv2', 'TV 2'], ['tv3', 'TV 3'], ['p1', 'Κινητό 1'], ['p2', 'Κινητό 2'], ['p3', 'Κινητό 3'], ['p4', 'Κινητό 4'], ['tablet', 'Tablet']];
export const BOARD_MODES = [['personal', 'Προσωπικός'], ['team', 'Ομαδικός'], ['tv', 'Κοινός στην TV']];
export const SYMBOL_SET = ['☾', '☀', '✦', '♢', '♤', '♧', '♡', '△', '◯', '✕', '⚷', '⌘'];
export const COLOR_SET = [['R', '#FF3B5C', 'Κόκκινο'], ['G', '#45D98A', 'Πράσινο'], ['Y', '#F2C94C', 'Κίτρινο'], ['W', '#F5F5F5', 'Λευκό'], ['K', '#1A1A1A', 'Μαύρο'], ['O', '#FF9F0A', 'Πορτοκαλί']];
export const ROOM_KEY = 'dot_escape_rooms_22';
export const emptyRoom = () => ({
  id: 'esc' + Date.now().toString(36), name: 'Νέο Escape Room', desc: '', story: '', cover: '', players: 4, teams: 1, mode: 'standalone', continent: '',
  minutes: 30, hintsMax: 3, board: 'team', music: '', scoring: { solve: 10, hint: -2, wrong: 0, perMinute: 1, toGame: false },
  outcomes: [{ id: 'win', name: 'Απόδραση' }, { id: 'lose', name: 'Εγκλωβισμός' }],
  rooms: [], items: [], puzzles: [], start: '',
});
