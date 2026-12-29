// 27.1.1 · Προφύλαξη οθόνης του Tablet: ποτέ όσο τρέχει παιχνίδι (θα σκέπαζε το ΣΤΟΠ και τα χρονόμετρα) και ποτέ σε προεπισκόπηση.
export const gameRunning = (s) => !!(s && (s.gameStartedAt || s.tower || s.factory || s.intro?.active || s.stopActive || s.suiteStop || s.mg?.stop));
let busy = false;
const subs = new Set();
export const tabletBusy = () => busy;
export function setTabletBusy(v) { if (busy === !!v) return; busy = !!v; subs.forEach((f) => f()); }
export function onTabletBusy(f) { subs.add(f); return () => { subs.delete(f); }; }
// Το κανονικό Tablet: ολόκληρη η σελίδα ή το δικό της πλαίσιο ζουμ/περιστροφής (scrframe=1).
export const ownTablet = (w = window) => w.self === w.top || new URLSearchParams(w.location.search).get('scrframe') === '1';
