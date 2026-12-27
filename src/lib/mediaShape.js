// 24.1.0 · Admin → Φωτογραφίες: ζευγάρι Κινητό/TV, σχήμα θέσης, διπλότυπα, αριθμός prompt.
import PROMPTS from '@/data/promptIndex.json';

const base = (f = '') => String(f).toLowerCase().replace(/\.[^.]+$/, '');
const ext = (f = '') => (String(f).match(/\.[^.]+$/) || ['.jpg'])[0];

// Η άλλη έκδοση της ίδιας θέσης: «x.jpg» ↔ «x_16x9.jpg».
export function partnerOf(entry, entries = []) {
  if (!entry?.filename) return null;
  const b = base(entry.filename);
  const want = /_16x9$/.test(b) ? b.replace(/_16x9$/, '') : `${b}_16x9`;
  return entries.find((e) => e !== entry && base(e.filename) === want) || null;
}
export const isWide = (entry) => /_16x9|_4x3/.test(base(entry?.filename));

// Τι σχήμα θέλει η θέση: 'wide' | 'tall' | null (άγνωστο → χωρίς έλεγχο).
export function expectedShape(entry, entries = []) {
  const b = base(entry?.filename);
  if (!b || (entry.kind && !['image', 'graphic'].includes(entry.kind))) return null;
  if (/_16x9|_4x3/.test(b)) return 'wide';
  if (/_9x16|_4x5/.test(b)) return 'tall';
  if (partnerOf(entry, entries)) return 'tall'; // έχει ξεχωριστή έκδοση 16:9 → αυτή είναι του κινητού
  return null;
}
export const SHAPE_LABEL = { wide: 'οριζόντια 16:9', tall: 'κάθετη 9:16' };
export const shapeOf = (d) => (!d?.w || !d?.h ? null : d.w >= d.h * 1.15 ? 'wide' : d.h >= d.w * 1.15 ? 'tall' : 'square');
export const shapeFits = (d, want) => !want || !d?.w || shapeOf(d) === want;

export function readDims(fileOrUrl) {
  return new Promise((resolve) => {
    const isFile = typeof fileOrUrl !== 'string';
    if (isFile && !/^image\//.test(fileOrUrl.type || '') && !/\.(jpe?g|png|webp|gif|avif)$/i.test(fileOrUrl.name || '')) { resolve(null); return; }
    const src = isFile ? URL.createObjectURL(fileOrUrl) : fileOrUrl;
    const img = new Image();
    const done = (v) => { if (isFile) URL.revokeObjectURL(src); resolve(v); };
    img.onload = () => done({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => done(null);
    img.src = src;
  });
}

// Ίδιο αρχείο σε πολλές θέσεις (μόνο όσα ανέβηκαν από σένα, όχι οι ενσωματωμένες).
export function sharedUrls(entries = []) {
  const m = new Map();
  for (const e of entries) if (e.url && e.status === 'ok' && e.need !== 'inactive') { if (!m.has(e.url)) m.set(e.url, []); m.get(e.url).push(e); }
  for (const [u, list] of m) if (list.length < 2) m.delete(u);
  return m;
}

// Αριθμός prompt: από τα .txt των prompts (το πιο πρόσφατο αρχείο που έχει τη θέση).
// 25.0.1 · χωρίς κατάληξη: το «x.jpeg» των prompts ταιριάζει με τη θέση «x.jpg» (και το ανάποδο)
const stripImg = (f) => String(f).toLowerCase().replace(/\.(jpe?g|png|webp|avif)$/i, '');
let PROMPTS_BASE = null;
const baseMap = () => { if (!PROMPTS_BASE) { PROMPTS_BASE = {}; for (const [k, v] of Object.entries(PROMPTS.map || {})) { const b = stripImg(k); if (!(b in PROMPTS_BASE) || /\.jpe?g$/.test(k)) PROMPTS_BASE[b] = v; } } return PROMPTS_BASE; };
export function promptOf(filename = '') {
  const hit = PROMPTS.map?.[String(filename).toLowerCase()] || baseMap()[stripImg(filename)];
  return hit ? { n: hit[1], file: PROMPTS.files[hit[0]] } : null;
}
// 25.0.1 · Θέσεις χωρίς αριθμό prompt («📋 Τι λείπει» & φίλτρο του Χάρτη). Καλοκαιρινοί ήχοι δεν υπάρχουν, δεν μετριούνται.
export const NO_PROMPT = 'no-prompt';
export const noPrompt = (e, layer = 'winter') => !!e?.filename && !promptOf(e.filename) && !(layer === 'summer' && e.kind === 'audio');
export const PROMPT_FILES = PROMPTS.files || [];

// Πραγματική οθόνη για «▶ Δες τη στην οθόνη».
export const SCREEN_OF = {
  site: { src: '/', w: 1440, h: 900, label: '🌐 Site' },
  promo: { src: '/', w: 1440, h: 900, label: '📣 Promo' },
  tv: { src: '/tv', w: 1920, h: 1080, label: '📺 TV' },
  mobile: { src: '/play/preview', w: 390, h: 844, label: '📱 Κινητό' },
  tablet: { src: '/host', w: 1180, h: 820, label: '📟 Tablet' },
  forms: { src: '/forms', w: 390, h: 844, label: '📝 Φόρμα' },
};
export const screenSrc = (surface, entry) => (surface === 'site' && /^s23_/.test(base(entry?.filename)) ? '/?draft=1' : SCREEN_OF[surface]?.src);
export { ext as fileExt };

// 25.0.1 · Το όνομα της θέσης χωρίς κατάληξη: η εφαρμογή ταιριάζει .jpeg / .png / .jpg το ίδιο.
const IMG_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;
export const shownName = (f = '') => (IMG_EXT_RE.test(f) ? `${String(f).replace(IMG_EXT_RE, '')} · jpeg / png` : f);
export const copyableName = (f = '') => (IMG_EXT_RE.test(f) ? String(f).replace(IMG_EXT_RE, '.jpeg') : f);
