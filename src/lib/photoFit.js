// 15.15.0 · Έξυπνο κάδρο φωτογραφιών: κάθε φωτογραφία μπαίνει σωστά ανάλογα με το ΘΕΜΑ της.
// - Πόδια / πέλματα / γαργάλημα / σαγιονάρες / παπούτσια / κάλτσες / δεμένα πόδια → κρατά το ΚΑΤΩ μέρος.
// - Χέρια / χειροπέδες / δεμένα χέρια / σχοινί → κρατά τη ΜΕΣΗ (λίγο χαμηλά).
// - Πρόσωπα / ομάδα / πορτρέτα → κρατά το ΠΑΝΩ μέρος.
// - Φόντα / wallpapers → κέντρο, γεμίζουν την οθόνη.
// Σειρά προτεραιότητας: σημείο εστίασης που όρισε ο Admin → θέμα από τη θέση (slot) → θέμα από το όνομα αρχείου → κέντρο.
// Τιμή σημείου εστίασης: '50% 80%' ή με zoom: '50% 80% 1.4' (το zoom μεγεθύνει γύρω από το σημείο).
import { MEDIA_FOCAL_POINTS, CINEMA } from '@/data/brandArt';

const FEET = /(feet|foot|toe|tickle|barefoot|ankle|sole|flip ?flop|sagion|σαγιον|shoe|sock|tiptoe|onefoot|one_leg|one-leg|feettie|toetie|nightsock|slipper|heel|πόδ|πελμ|γαργαλ|παπουτσ|καλτσ)/i;
const HANDS = /(hand|cuff|wrist|rope|tied|hogtie|capture|bound|χέρι|χερι|χειροπ|δεμέν|δεμεν)/i;
const FACES = /(portrait|face|group|crew|cast|hero|poster|selfie|vip|invitation|brand_group|πρόσωπ|ομάδ)/i;
const BACKGROUND = /(wallpaper|background|bg_|_bg|backdrop|tv_waiting|stage|lounge|room|vault|map|continent|_16x9|_9x16)/i;

// url → θέση/κλειδί (γεμίζει όταν μια θέση media λύνεται σε URL, π.χ. movieArt('mech_tickle'))
const HINTS = new Map();
// 32.9.4 · /media/x.jpg?w=1080 (ελαφριά έκδοση) = ίδια φωτογραφία με το /media/x.jpg (ίδιο κάδρο / σημείο εστίασης)
export const baseUrl = (url = '') => String(url).split('?')[0];
export function noteHint(url, hint) {
  if (url && hint && !HINTS.has(baseUrl(url))) HINTS.set(baseUrl(url), String(hint));
  return url;
}

export function subjectOf(url = '', hint = '') {
  const text = `${hint || ''} ${HINTS.get(baseUrl(url)) || ''} ${decodeURIComponent(baseUrl(url).split('/').pop() || '')}`;
  if (FEET.test(text)) return 'feet';
  if (HANDS.test(text)) return 'hands';
  if (FACES.test(text)) return 'faces';
  if (BACKGROUND.test(text)) return 'background';
  return 'other';
}

const DEFAULT_POS = { feet: '50% 86%', hands: '50% 58%', faces: '50% 28%', background: '50% 50%', other: '50% 42%' };

// Επιστρέφει { pos, zoom, subject, custom }
export function focalOf(url = '', hint = '') {
  const subject = subjectOf(url, hint);
  const fp = MEDIA_FOCAL_POINTS[url] ?? MEDIA_FOCAL_POINTS[baseUrl(url)];
  const raw = typeof fp === 'string' ? fp.trim() : '';
  if (raw) {
    const parts = raw.split(/\s+/);
    const zoom = parts.length >= 3 ? Math.max(1, Math.min(3, Number(parts[2]) || 1)) : 1;
    return { pos: `${parts[0] || '50%'} ${parts[1] || '50%'}`, zoom, subject, custom: true };
  }
  return { pos: DEFAULT_POS[subject], zoom: 1, subject, custom: false };
}

// Θέματα όπου ΔΕΝ πρέπει να κοπεί τίποτα (πόδια, χέρια, σαγιονάρες…) όταν το κάδρο είναι μικρό/διαφορετικής αναλογίας.
export const mustShowWhole = (subject) => subject === 'feet' || subject === 'hands';

// Στυλ για <img class="object-cover">: σωστό σημείο εστίασης (+ zoom αν το όρισε ο Admin).
export function coverStyle(url, hint) {
  const f = focalOf(url, hint);
  return f.zoom > 1 ? { objectPosition: f.pos, transform: `scale(${f.zoom})`, transformOrigin: f.pos } : { objectPosition: f.pos };
}

// Παγκόσμιο «δίχτυ ασφαλείας»: όποια <img class="object-cover"> δεν έχει δικό της objectPosition παίρνει
// το σωστό σημείο εστίασης αυτόματα (TV, κινητά, Tablet, Site, φόρμες). Ελαφρύ: ένας MutationObserver.
let installed = false;
export function installAutoFocal(root = typeof document !== 'undefined' ? document.body : null) {
  if (installed || !root || typeof MutationObserver === 'undefined') return;
  installed = true;
  const apply = (img) => {
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('object-cover') || img.dataset.focal === 'own') return;
    const src = img.getAttribute('src') || '';
    if (!src || img.dataset.focalSrc === src) return;
    if (img.style.objectPosition && !img.dataset.focalSrc) { img.dataset.focal = 'own'; return; } // έχει ήδη δικό του (π.χ. MediaSpot)
    const f = focalOf(src, img.dataset.hint || img.alt || '');
    img.style.objectPosition = f.pos;
    if (f.zoom > 1) { img.style.transform = `scale(${f.zoom})`; img.style.transformOrigin = f.pos; }
    img.dataset.focalSrc = src;
  };
  const scan = (node) => {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') { apply(node); cine(node); }
    node.querySelectorAll?.('img.object-cover').forEach(apply);
    node.querySelectorAll?.(CINE_IMG).forEach(cine);
  };
  scan(root);
  cinemaClasses();
  new MutationObserver((list) => {
    cinemaClasses();
    for (const m of list) {
      if (m.type === 'attributes') { apply(m.target); cine(m.target); }
      else m.addedNodes.forEach(scan);
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
}

// ---------- 36.1.0 · Εφέ ταινίας ----------
// Οι μεγάλες φωτογραφίες του παιχνιδιού (φόντα, κάρτες, δοκιμασίες) κάνουν αργό ζουμ «σαν ταινία» και μπαίνουν με σβήσιμο.
// Μόνο σε TV / κινητό / Tablet του παιχνιδιού και μόνο όπου το επιτρέπει το Admin (CINEMA). Πρόσωπα, εικονίδια και
// μικρές φωτογραφίες δεν κινούνται. Η κίνηση γίνεται με την ιδιότητα «scale» (όχι transform), ώστε να μη χαλάει
// το κάδρο/zoom που όρισε ο Admin. Όσοι έχουν «λιγότερη κίνηση» στη συσκευή τους δεν βλέπουν κίνηση (CSS).
const CINE_IMG = 'img.object-cover, img.object-contain, img.st-photo';
const MIN_CINE_PX = 220;
function screenOf() {
  const b = document.body?.classList;
  if (!b) return '';
  if (b.contains('dot-tv-experience')) return 'tv';
  if (b.contains('dot-tablet-experience')) return 'tablet';
  if (b.contains('dot-mobile-experience')) return 'mobile';
  return '';
}
let lastCine = '';
function cinemaClasses() {
  const scr = screenOf();
  const on = !!scr && CINEMA[scr] !== false;
  const key = `${scr}|${on}|${CINEMA.motion}|${CINEMA.fade}|${CINEMA.vignette}|${CINEMA.bars}`;
  if (key === lastCine) return;
  lastCine = key;
  const h = document.documentElement.classList;
  ['cine-on', 'cine-fade', 'cine-vignette', 'cine-bars', 'cine-soft', 'cine-medium', 'cine-strong', 'cine-still'].forEach((c) => h.remove(c));
  if (!on) return;
  h.add('cine-on', `cine-${['soft', 'medium', 'strong', 'still'].includes(CINEMA.motion) ? CINEMA.motion : 'soft'}`);
  if (CINEMA.fade) h.add('cine-fade');
  if (CINEMA.vignette) h.add('cine-vignette');
  if (CINEMA.bars && scr === 'tv') {
    h.add('cine-bars');
    for (const side of ['top', 'bottom']) {
      if (document.querySelector(`.dot-cine-bar--${side}`)) continue;
      const bar = document.createElement('div');
      bar.className = `dot-cine-bar dot-cine-bar--${side}`;
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
  }
}
function cine(img) {
  if (!img || img.tagName !== 'IMG' || img.dataset.cine) return;
  if (!img.matches?.(CINE_IMG) || img.closest('[data-nocine], .st-face, header, nav')) return;
  const mark = () => {
    if (img.dataset.cine) return;
    const w = img.clientWidth || 0; const h = img.clientHeight || 0;
    if (w < MIN_CINE_PX || h < MIN_CINE_PX * 0.5) { img.dataset.cine = 'small'; return; }
    // το ζουμ μένει μέσα στο κάδρο: χρειάζεται γονέα που κόβει (ή μοναδικό παιδί που μπορεί να κόψει)
    const parent = img.parentElement;
    const clip = parent && getComputedStyle(parent).overflow !== 'visible';
    if (!clip && parent && parent.children.length === 1 && parent !== document.body) parent.style.overflow = 'hidden';
    img.dataset.cine = clip || (parent && parent.children.length === 1) ? 'move' : 'fade';
    // κάθε φωτογραφία λίγο διαφορετική κατεύθυνση, να μη μοιάζουν όλες ίδιες
    const n = (img.getAttribute('src') || '').length % 4;
    img.style.setProperty('--cine-x', ['-1.2%', '1.2%', '-0.8%', '0.8%'][n]);
    img.style.setProperty('--cine-y', ['-0.8%', '0.6%', '0.9%', '-0.6%'][n]);
  };
  if (img.complete && img.naturalWidth) mark(); else img.addEventListener('load', mark, { once: true });
}
