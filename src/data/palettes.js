// 7.1.0 · 🎨 Παλέτες: Admin → Οθόνες & Φώτα → 🎨 Παλέτα. Η 0 = ακριβώς όπως είναι το app (καμία αλλαγή).
// Κάθε παλέτα δίνει 5 βασικά χρώματα (χρυσό/τόνισμα, ροζ/δεύτερο, σκούρο/φόντο, μωβ, κυανό)· όλες οι αποχρώσεις
// του app (π.χ. 13 χρυσές) μετακινούνται μαζί, κρατώντας την ίδια σχέση φωτεινότητας με το βασικό τους.
export const PALETTE_FAMILIES = {"gold": ["e8c26b", "f7e3a8", "f3d49b", "f6d27a", "d6a743", "b8892b", "c99b2e", "f6c544", "f3cf6b", "e2b96a", "fff1c4", "f8e2b4", "f2c14e", "b88a3e", "c9a24d", "fff4e2", "b99a45", "d4af37", "e5c76b", "f3dfae", "f4e6bd", "f5f1e8", "faf4ec", "fdf9f4", "ffd58a", "ffe4ad"], "dark": ["1c1820", "141117", "07060a", "1c1c1e", "1e1424", "120d0a", "17140c", "0e1420", "161f2e", "1c2738", "0b0814", "1a1428", "221b33", "140d18", "2a1733", "3b2048", "4d2a5f", "050403", "090909", "0a0a0a", "0b0b0b", "0f141f", "121214", "141a26", "151108", "17110a", "1e2638", "200f1c", "24101f", "241c20", "260d1c", "26202b", "291b10", "2a2433", "2c2c2e", "3a1530", "411323", "491826", "4d192e"], "pink": ["ff3b5c", "c2305e", "e0577f", "ff4fa3", "7a1840", "f4a7b9", "ff6b7f", "b3123a", "8c1d4a", "e0336b", "803754", "ff6482", "ff95bc", "ffafbd"], "purple": ["7c3aed", "a679c4", "9c86d9", "5e5ce6", "bf5af2"], "cyan": ["5ce1e6", "5eead4", "64d2ff", "9be2ff"]};
const BASE0 = { gold: 'e8c26b', dark: '141117', pink: 'ff3b5c', purple: '7c3aed', cyan: '5ce1e6' };
export const PALETTES = [
  { id: 'p0', no: 0, name: 'Όπως τώρα (βασική)', desc: 'Χρυσό, σκούρο & ροζ νέον — το σημερινό app.', base: null },
  { id: 'p1', no: 1, name: 'Μαύρο & Χρυσό (Casino Royale)', desc: 'Πολυτελές, σαν βραδιά καζίνο.', base: { gold: 'd4af37', dark: '121115', pink: 'a3243b', purple: '7a5c1e', cyan: 'e8d9a8' } },
  { id: 'p2', no: 2, name: 'Ροζ Penthouse', desc: 'Ροζ νέον & λεβάντα, σαν τις φωτογραφίες σου.', base: { gold: 'ff8cc6', dark: '1c0f19', pink: 'ff4fa3', purple: 'b98cff', cyan: 'ffc2e2' } },
  { id: 'p3', no: 3, name: 'Μπορντό Βελούδο', desc: 'Ζεστό, αισθησιακό, 18+.', base: { gold: 'e8b04a', dark: '1e0d11', pink: 'b3123e', purple: '8e1f45', cyan: 'f0c987' } },
  { id: 'p4', no: 4, name: 'Μεσάνυχτα & Σαμπάνια', desc: 'Ήρεμο & κομψό: μπλε νύχτας, σαμπάνια, σμαραγδί.', base: { gold: 'c9a76a', dark: '111a29', pink: '2e7d6b', purple: '3c5a80', cyan: '9fc7b8' } },
  { id: 'p5', no: 5, name: 'Σμαράγδι Νύχτας', desc: 'Πράσινο-χρυσό, σαν ιδιωτική λέσχη.', base: { gold: 'e2c27a', dark: '0d1c18', pink: '1fa37a', purple: '2f6e5b', cyan: '7fe0c0' } },
  { id: 'p6', no: 6, name: 'Κόκκινο Νέον (Heist)', desc: 'Έντονο, σαν ληστεία με συναγερμό.', base: { gold: 'ff2e4d', dark: '121219', pink: '00d1ff', purple: 'ff2e4d', cyan: '00d1ff' } },
];
const toHsl = (hex) => {
  const n = parseInt(hex, 16); const r = (n >> 16) / 255; const g = ((n >> 8) & 255) / 255; const b = (n & 255) / 255;
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const l = (mx + mn) / 2; const d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
};
const toHex = ([h, s, l]) => {
  const c = (1 - Math.abs(2 * l - 1)) * s; const x = c * (1 - Math.abs(((h / 60) % 2) - 1)); const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v + m)) * 255).toString(16).padStart(2, '0')).join('')}`;
};
const clamp = (v) => Math.min(1, Math.max(0, v));
// Η απόχρωση c (της οικογένειας με βασικό b0) στη νέα παλέτα με βασικό b1.
export function shiftColor(c, b0, b1) {
  const [hc, sc, lc] = toHsl(c); const [h0, s0, l0] = toHsl(b0); const [h1, s1, l1] = toHsl(b1);
  return toHex([(h1 + (hc - h0) + 720) % 360, clamp(s0 ? s1 * (sc / s0) : s1), clamp(l1 + (lc - l0))]);
}
export function paletteVars(id) {
  const p = PALETTES.find((x) => x.id === id);
  if (!p || !p.base) return {};
  const out = {};
  for (const [fam, list] of Object.entries(PALETTE_FAMILIES)) for (const hex of list) out[`--pg-${hex}`] = shiftColor(hex, BASE0[fam], p.base[fam]);
  return out;
}
const ALL_VARS = Object.values(PALETTE_FAMILIES).flat().map((h) => `--pg-${h}`);
let current = 'p0';
export const currentPalette = () => current;
export function applyPalette(id = 'p0') {
  current = PALETTES.some((p) => p.id === id) ? id : 'p0';
  if (typeof document === 'undefined') return;
  const st = document.documentElement.style;
  ALL_VARS.forEach((v) => st.removeProperty(v));
  Object.entries(paletteVars(current)).forEach(([k, v]) => st.setProperty(k, v));
}
// Δείγμα για το Admin: τα 5 βασικά χρώματα της παλέτας.
export const paletteSwatches = (id) => {
  const p = PALETTES.find((x) => x.id === id);
  const b = p?.base || BASE0;
  return ['dark', 'gold', 'pink', 'purple', 'cyan'].map((k) => `#${b[k]}`);
};
