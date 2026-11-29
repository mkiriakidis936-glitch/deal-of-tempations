// 13.1.0 · Πότε δείχνουμε 3D (three.js) και πότε μένουμε στην 2D εικόνα.
// Μόνο εμφάνιση: καμία αλλαγή σε κανόνες, πόντους ή κατάσταση του παιχνιδιού.
//
// Σειρά αποφάσεων:
//  1. ?3d=0 / ?3d=1 στη διεύθυνση (και το θυμάται η συσκευή)
//  2. «3D εφέ» κλειστό από το Tablet (state.fx3d = 'off') → 2D σε όλες τις οθόνες
//  3. Αυτόματο: χρειάζεται WebGL, όχι «λιγότερη κίνηση», όχι πολύ αδύναμη συσκευή
//  4. Αν η συσκευή αποδειχθεί αργή στην πράξη (< ~20 fps), γυρίζει μόνη της σε 2D μέχρι να κλείσει η σελίδα.

const KEY = 'dt.3d';
const SLOW_KEY = 'dt.3d.slow';
const listeners = new Set();
let remoteOff = false;
let webgl = null;

const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };
const hasWindow = () => typeof window !== 'undefined';

// Επιλογή της συσκευής: 'auto' | 'on' | 'off'
export function deviceChoice() {
  if (!hasWindow()) return 'off';
  const q = safe(() => new URLSearchParams(window.location.search).get('3d'), null);
  if (q === '0' || q === 'off') { safe(() => localStorage.setItem(KEY, 'off')); return 'off'; }
  if (q === '1' || q === 'on') { safe(() => localStorage.setItem(KEY, 'on')); safe(() => sessionStorage.removeItem(SLOW_KEY)); return 'on'; }
  if (q === 'auto') { safe(() => localStorage.removeItem(KEY)); return 'auto'; }
  const v = safe(() => localStorage.getItem(KEY), null);
  return v === 'on' || v === 'off' ? v : 'auto';
}

export function hasWebGL() {
  if (webgl !== null) return webgl;
  if (!hasWindow()) return (webgl = false);
  webgl = safe(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ok = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  }, false);
  return webgl;
}

// Smart TV (Samsung Tizen, LG webOS κ.λπ.) ή αδύναμο κινητό: 3D ναι, αλλά ελαφρύ (pixel ratio 1, 30 fps, χωρίς antialias).
const TV_UA = /Tizen|SMART-TV|SmartTV|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|Android TV/i;
export function isSmartTV() {
  return hasWindow() && TV_UA.test(navigator.userAgent || '');
}

export function isLowPower() {
  if (!hasWindow()) return true;
  const tv = isSmartTV();
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return tv || cores <= 4 || mem <= 2;
}

function tooWeak() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return cores <= 1 || mem < 1;
}

const reducedMotion = () => hasWindow() && safe(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, false);
const isPreview = () => hasWindow() && safe(() => new URLSearchParams(window.location.search).get('preview') === '1', false);

export function can3D() {
  if (!hasWindow()) return false;
  const choice = deviceChoice();
  if (choice === 'off') return false;
  if (!hasWebGL()) return false;
  if (choice === 'on') return true;
  if (remoteOff) return false;
  // Οι προεπισκοπήσεις του Admin ανοίγουν πολλές οθόνες μαζί: εκεί 2D για να μη γεμίσουν τα WebGL contexts.
  if (isPreview()) return false;
  if (reducedMotion() || tooWeak()) return false;
  if (safe(() => sessionStorage.getItem(SLOW_KEY) === '1', false)) return false;
  return true;
}

const emit = () => listeners.forEach((fn) => safe(fn));
export function subscribe3D(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Από το Tablet: «3D εφέ» ανοιχτά/κλειστά για όλες τις οθόνες της βραδιάς.
export function setRemote3D(value) {
  const off = value === 'off';
  if (off === remoteOff) return;
  remoteOff = off;
  emit();
}

// Η συσκευή αποδείχθηκε αργή: 2D μέχρι να κλείσει η σελίδα (όχι για πάντα, ώστε ένα στιγμιαίο κόλλημα να μη χαλάει την επόμενη βραδιά).
export function markSlow() {
  if (deviceChoice() === 'on') return;
  safe(() => sessionStorage.setItem(SLOW_KEY, '1'));
  emit();
}

// Μετρητής καρέ: μετά από τα πρώτα ~45 καρέ (εκτός από το «ζέσταμα»), αν ο μέσος χρόνος > 55ms → αργή.
export function createFpsWatch({ warmup = 12, sample = 45, limitMs = 55 } = {}) {
  let n = 0; let sum = 0; let last = 0; let done = false;
  return (now) => {
    if (done) return false;
    if (last) {
      const dt = now - last;
      n += 1;
      if (n > warmup && dt < 1000) sum += dt; // >1″ = καρτέλα στο παρασκήνιο, δεν μετράει
    }
    last = now;
    if (n >= warmup + sample) {
      done = true;
      return sum / sample > limitMs;
    }
    return false;
  };
}

// Καθαρή συνάρτηση για tests: πρόοδος 0→1 από «at» σε «ms».
export function progressAt(at, ms, now = Date.now()) {
  if (!at || !ms) return 1;
  return Math.max(0, Math.min(1, (now - at) / ms));
}
