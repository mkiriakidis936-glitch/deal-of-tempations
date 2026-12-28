// 25.1.0 · Εγκεκριμένες διορθώσεις ορθογραφίας (Admin → Επιχείρηση → 🩺 Έλεγχοι → Ορθογραφία).
// Κάθε διόρθωση που εγκρίνεις εφαρμόζεται παντού: σε TV, κινητά, Tablet, Site, φόρμες και στη φωνή της TV.
// Αλλάζει μόνο ολόκληρες λέξεις, ποτέ μέσα σε πεδία που γράφεις.
const FIX = new Map();
let RE = null;
let started = false;
const LETTER = 'A-Za-z\\u0370-\\u03FF\\u1F00-\\u1FFF';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile() {
  RE = FIX.size ? new RegExp(`(?<![${LETTER}])(${[...FIX.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![${LETTER}])`, 'gu') : null;
}
// Για το Admin: μπορεί να εγκριθεί η διόρθωση w → to μαζί με τις ήδη εγκεκριμένες;
export function safeFix(w, to, fixes = {}) {
  const before = Object.fromEntries(FIX);
  setTextFixes({ ...fixes, [w]: to });
  const ok = FIX.has(w);
  setTextFixes(before);
  return ok;
}
export function setTextFixes(obj) {
  FIX.clear();
  if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) if (k && typeof v === 'string' && v && k !== v) FIX.set(k, v);
  compile();
  // Κάθε διόρθωση πρέπει να «σταθεροποιείται»: όποια ξαναβγάζει τον εαυτό της («σφηνάκι» → «το σφηνάκι», ή α→β και β→α)
  // θα άλλαζε το κείμενο ασταμάτητα και θα κολλούσε την οθόνη, οπότε δεν εφαρμόζεται.
  const final = [...FIX].map(([k, v]) => { let s = v; for (let i = 0; i < 6; i++) { const n = fixText(s); if (n === s) return [k, s]; s = n; } return null; }).filter((x) => x && x[0] !== x[1]);
  if (final.length !== FIX.size || final.some(([k, v]) => FIX.get(k) !== v)) { FIX.clear(); for (const [k, v] of final) FIX.set(k, v); compile(); }
  if (FIX.size) startTextFixer();
}
export const fixText = (s) => (RE && typeof s === 'string' ? s.replace(RE, (m) => FIX.get(m) ?? m) : s);

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'NOSCRIPT']);
function fixNode(n) {
  if (!RE) return;
  if (n.nodeType === 3) {
    const p = n.parentNode;
    if (!p || SKIP.has(p.nodeName) || p.isContentEditable) return;
    const v = n.nodeValue; const f = fixText(v);
    if (f !== v) n.nodeValue = f;
    return;
  }
  if (n.nodeType !== 1 || SKIP.has(n.nodeName) || n.isContentEditable || n.closest?.('[data-no-textfix]')) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) fixNode(t);
}
export function startTextFixer() {
  if (started || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  started = true;
  const run = () => {
    if (!document.body) return;
    fixNode(document.body);
    new MutationObserver((list) => {
      if (!RE) return;
      for (const m of list) {
        if (m.type === 'characterData') fixNode(m.target);
        else m.addedNodes.forEach(fixNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) run(); else document.addEventListener('DOMContentLoaded', run, { once: true });
}
