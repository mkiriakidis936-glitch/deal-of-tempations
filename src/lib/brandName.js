// Το όνομα του παιχνιδιού, ένα παντού. Το παλιό «Deal of Temptation — Η Ταινία» δεν εμφανίζεται πια πουθενά.
// Τα κείμενα που είχαν αποθηκευτεί παλιά από το Admin (Site, κείμενα, σελίδα βίντεο) διορθώνονται όταν διαβάζονται.
// Καθαρό module: το χρησιμοποιούν και ο server και το app.
export const BRAND = 'DEAL OF TEMPATIONS';

const OLD_TITLE = /Deal of Temptations?\s*[—–·:-]\s*Η\s+Ταιν[ίιΊ]α/giu;
const OLD_NAME = /Deal of Temptations?/gi;
const ONLY_TITLE = /^(🎬\s*)?(?:Η\s+)?Ταιν[ίιΊ]α(?=\s*$|\s*·)/iu;
// Μόνο με άρθρο ακριβώς πριν: «μονωτική ταινία», «LED ταινία», «ερωτική ταινία» δεν αγγίζονται.
const PHRASES = [
  [/(?<!\p{L})Στην ταιν[ίι]α(?!\p{L})/gu, 'Στο παιχνίδι'], [/(?<!\p{L})στην [Ττ]αιν[ίι]α(?!\p{L})/gu, 'στο παιχνίδι'],
  [/(?<!\p{L})της [Ττ]αιν[ίι]ας(?!\p{L})/gu, 'του παιχνιδιού'], [/(?<!\p{L})την [Ττ]αιν[ίι]α(?!\p{L})/gu, 'το παιχνίδι'],
  [/(?<!\p{L})Η [Ττ]αιν[ίι]α του παιχνιδιού(?!\p{L})/gu, 'Το βίντεο του παιχνιδιού'],
  [/(?<!\p{L})Η [Ττ]αιν[ίι]α(?!\p{L})/gu, 'Το παιχνίδι'], [/(?<!\p{L})η [Ττ]αιν[ίι]α(?!\p{L})/gu, 'το παιχνίδι'],
  [/(?<!\p{L})Η ΤΑΙΝ[ΙΊ]Α(?!\p{L})/gu, 'ΤΟ ΠΑΙΧΝΙΔΙ'], [/ΠΑΙΧΝΙΔΙ · ΣΟΟΥ · ΤΑΙΝ[ΙΊ]Α/gu, 'ΠΑΙΧΝΙΔΙ · ΣΟΟΥ'],
];

// phrases: false → αλλάζει μόνο το όνομα (για κάρτες/ερωτήσεις, όπου «ταινία» μπορεί να σημαίνει άλλο πράγμα).
export function fixBrandText(text, { phrases = true } = {}) {
  let out = text.replace(OLD_TITLE, BRAND).replace(OLD_NAME, BRAND);
  if (!phrases) return out;
  out = out.replace(ONLY_TITLE, `$1${BRAND}`).replace(`${BRAND} · ${BRAND}`, BRAND);
  return PHRASES.reduce((s, [from, to]) => s.replace(from, to), out);
}

export function fixBrand(value, opts) {
  if (typeof value === 'string') return fixBrandText(value, opts);
  if (Array.isArray(value)) {
    if (value.length === 2 && value[0] === 'Η' && /^ΤΑΙΝ[ΙΊ]Α$/iu.test(value[1])) return ['DEAL OF', 'TEMPATIONS'];
    if (value.length === 2 && /^DEAL OF$/i.test(value[0]) && /^TEMPTATIONS?$/i.test(value[1])) return ['DEAL OF', 'TEMPATIONS'];
    return value.map((v) => fixBrand(v, opts));
  }
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fixBrand(v, opts)]));
  return value;
}
