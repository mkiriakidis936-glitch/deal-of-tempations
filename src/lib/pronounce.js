// 25.1.0 · Προφορά ονομάτων για τη φωνή της TV (Admin → Ήχος & κάμερες → Προφορά ονομάτων).
// Το όνομα στην οθόνη μένει ίδιο· μόνο η φωνή λέει τη γραφή που όρισες (π.χ. «Τζένη» → «Τζέ-νη»).
const MAP = new Map();
export const nameKeyOf = (n) => String(n || '').trim().toLocaleLowerCase('el-GR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function setPronounce(obj) {
  MAP.clear();
  if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) if (k && typeof v === 'string' && v.trim()) MAP.set(nameKeyOf(k), v.trim());
}
export const spokenName = (name) => MAP.get(nameKeyOf(name)) || String(name || '');
