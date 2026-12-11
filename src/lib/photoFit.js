// 15.15.0 · Έξυπνο κάδρο φωτογραφιών: κάθε φωτογραφία μπαίνει σωστά ανάλογα με το ΘΕΜΑ της.
// - Πόδια / πέλματα / γαργάλημα / σαγιονάρες / παπούτσια / κάλτσες / δεμένα πόδια → κρατά το ΚΑΤΩ μέρος.
// - Χέρια / χειροπέδες / δεμένα χέρια / σχοινί → κρατά τη ΜΕΣΗ (λίγο χαμηλά).
// - Πρόσωπα / ομάδα / πορτρέτα → κρατά το ΠΑΝΩ μέρος.
// - Φόντα / wallpapers → κέντρο, γεμίζουν την οθόνη.
// Σειρά προτεραιότητας: σημείο εστίασης που όρισε ο Admin → θέμα από τη θέση (slot) → θέμα από το όνομα αρχείου → κέντρο.
// Τιμή σημείου εστίασης: '50% 80%' ή με zoom: '50% 80% 1.4' (το zoom μεγεθύνει γύρω από το σημείο).
import { MEDIA_FOCAL_POINTS } from '@/data/brandArt';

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
    if (node.tagName === 'IMG') apply(node);
    node.querySelectorAll?.('img.object-cover').forEach(apply);
  };
  scan(root);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') apply(m.target);
      else m.addedNodes.forEach(scan);
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
}
