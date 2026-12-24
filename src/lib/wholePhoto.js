// 23.0.4 · ΟΛΟΚΛΗΡΕΣ ΦΩΤΟΓΡΑΦΙΕΣ ΠΑΝΤΟΥ (παιχνίδι, Admin, Tablet, όλες οι TV, κινητά, Site).
// Όπου μια φωτογραφία «γεμίζει» το πλαίσιο κόβοντας κομμάτια της (object-fit / background-size: cover) και η αναλογία της
// διαφέρει από το πλαίσιο, δείχνεται ολόκληρη (contain) και το περιθώριο γεμίζει με την ίδια φωτογραφία σκοτεινιασμένη.
// Εξαιρούνται: μικρά στοιχεία (εικονίδια, avatar κάτω από 160px), στρογγυλά (avatar), θολά φόντα, όσα έχουν data-fit="cover".
const MIN = 160;
const SHADE = 'linear-gradient(rgba(8,6,12,.74),rgba(8,6,12,.74))';
const ratios = new Map(); // url → natural w/h
const MARK = /rgba\(8, ?6, ?12/; // το δικό μας σκοτείνιασμα: αν λείπει (π.χ. η οθόνη ξανάγραψε το στυλ), εφαρμόζεται ξανά
let installed = false;

function exempt(el, r) {
  if (!el.isConnected || el.closest('[data-fit="cover"]')) return true;
  if (r.width < MIN || r.height < MIN) return true;
  const cs = getComputedStyle(el);
  if (/blur/.test(cs.filter || '')) return true; // θολά φόντα: επίτηδες «γεμάτα»
  const rad = parseFloat(cs.borderTopLeftRadius) || 0;
  return rad >= Math.min(r.width, r.height) / 2 - 1;
}
const differs = (a, b) => Math.abs(a - b) / b > 0.04;

// Όταν αλλάζει η φωτογραφία σε στοιχείο που έχουμε ήδη πειράξει (data-whole), ανανεώνεται και το περιθώριο με τη νέα.
export function fixMedia(el) {
  const src = el.currentSrc || el.getAttribute('src') || el.getAttribute('poster') || '';
  if (!src || el.dataset.whole === src) return;
  const cs = getComputedStyle(el);
  const ours = !!el.dataset.whole;
  if (cs.objectFit !== 'cover' && !ours) return;
  const nw = el.naturalWidth || el.videoWidth, nh = el.naturalHeight || el.videoHeight;
  if (!nw || !nh) return; // ξανά στο load
  const r = el.getBoundingClientRect();
  if (exempt(el, r) || (!ours && !differs(nw / nh, r.width / r.height))) return;
  el.dataset.whole = src;
  el.style.objectFit = 'contain';
  if (/scale\(/.test(el.style.transform || '')) el.style.transform = '';
  el.style.objectPosition = '50% 50%';
  el.style.background = el.tagName === 'IMG' ? `${SHADE},url("${src}") center/cover no-repeat` : '#08060c';
}

// Χωρίζει λίστα CSS σε επίπεδα (κόμματα εκτός παρενθέσεων).
function layers(v) { const out = []; let d = 0, cur = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
const urlOf = (layer) => (layer.match(/url\(["']?(.*?)["']?\)/) || [])[1] || '';

export function fixBg(el) {
  const cs = getComputedStyle(el);
  const imgs = layers(cs.backgroundImage);
  const i = imgs.findIndex((l) => l.startsWith('url('));
  if (i < 0) return;
  const url = urlOf(imgs[i]);
  if (!url || (el.dataset.whole === url && MARK.test(el.style.backgroundImage))) return;
  const sizes = layers(cs.backgroundSize);
  if ((sizes[i] || sizes[sizes.length - 1] || '').trim() !== 'cover' && !el.dataset.whole) return;
  const r = el.getBoundingClientRect();
  if (exempt(el, r)) return;
  const go = (ratio) => {
    if (!el.isConnected || (el.dataset.whole === url && MARK.test(el.style.backgroundImage)) || !differs(ratio, r.width / r.height)) return;
    el.dataset.whole = url;
    const pos = layers(cs.backgroundPosition), rep = layers(cs.backgroundRepeat);
    const n = imgs.length;
    const S = imgs.map((_, k) => (k === i ? 'contain' : sizes[k] || sizes[sizes.length - 1] || 'auto'));
    const P = imgs.map((_, k) => (k === i ? 'center' : pos[k] || pos[pos.length - 1] || '0% 0%'));
    const R = imgs.map((_, k) => (k === i ? 'no-repeat' : rep[k] || rep[rep.length - 1] || 'repeat'));
    el.style.backgroundImage = [...imgs, SHADE, `url("${url}")`].join(',');
    el.style.backgroundSize = [...S, 'cover', 'cover'].join(',');
    el.style.backgroundPosition = [...P, 'center', 'center'].join(',');
    el.style.backgroundRepeat = [...R, 'no-repeat', 'no-repeat'].join(',');
    if (n && cs.backgroundColor === 'rgba(0, 0, 0, 0)') el.style.backgroundColor = '#08060c';
  };
  if (ratios.has(url)) return go(ratios.get(url));
  const im = new Image();
  im.onload = () => { if (im.naturalWidth && im.naturalHeight) { ratios.set(url, im.naturalWidth / im.naturalHeight); go(ratios.get(url)); } };
  im.src = url;
}

let queue = new Set(), scheduled = false;
function flush() {
  scheduled = false;
  const list = [...queue]; queue = new Set();
  for (const el of list.slice(0, 300)) { try { if (el.tagName === 'IMG' || el.tagName === 'VIDEO') fixMedia(el); else fixBg(el); } catch { /* ποτέ δεν σπάει την οθόνη */ } }
  if (list.length > 300) { list.slice(300).forEach((x) => queue.add(x)); schedule(); }
}
function schedule() { if (!scheduled) { scheduled = true; (window.requestIdleCallback || window.requestAnimationFrame)(flush); } }
const add = (el) => { queue.add(el); schedule(); };
function scan(node) {
  if (node.nodeType !== 1) return;
  if (node.tagName === 'IMG' || node.tagName === 'VIDEO' || (node.getAttribute('style') || '').includes('url(')) add(node);
  node.querySelectorAll?.('img,video,[style*="url("]').forEach(add);
}

export function installWholePhotos(root = typeof document !== 'undefined' ? document.body : null) {
  if (installed || !root || typeof MutationObserver === 'undefined') return;
  installed = true;
  scan(root);
  // φωτογραφίες που φορτώνουν αργότερα
  document.addEventListener('load', (e) => { const t = e.target; if (t && (t.tagName === 'IMG')) add(t); }, true);
  document.addEventListener('loadedmetadata', (e) => { const t = e.target; if (t && t.tagName === 'VIDEO') add(t); }, true);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') { m.addedNodes.forEach(scan); continue; }
      const t = m.target;
      if (t.nodeType !== 1) continue;
      if (m.attributeName === 'src' || m.attributeName === 'poster') add(t);
      else if (m.attributeName === 'style') { const st = t.getAttribute('style') || ''; if (st.includes('url(') && !MARK.test(st)) add(t); else if (t.dataset.whole && (t.tagName === 'IMG' || t.tagName === 'VIDEO') && !/contain/.test(st)) { delete t.dataset.whole; add(t); } }
      else if (m.attributeName === 'class') add(t);
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'poster', 'style', 'class'] });
  // ελέγχει ξανά όταν αλλάζει το μέγεθος της οθόνης (π.χ. TV ↔ κινητό, περιστροφή)
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => scan(root), 400); });
}
