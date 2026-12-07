// 14.0.0 · Σελίδα «Η Ταινία» (/movie): ρυθμίσεις, έλεγχος και ποια βίντεο εμφανίζονται.
// Καθαρό module: το χρησιμοποιούν ο server (server/movie.js), το Admin και τα tests.

import { BRAND, fixBrand } from './brandName.js';

export const MOVIE_PAGE_KEY = 'movie_page';

// Πηγές βίντεο: «slot:<id>» = θέση του Admin → Media (ακολουθεί κάθε αλλαγή αρχείου),
// «mode:<modeId>:trailer|intro» = τρέιλερ/intro ενός mode, ή κατευθείαν «/media/…» / «https://…».
export const SLOT_SOURCES = [
  { src: 'slot:preMovieVideo', title: 'Πριν τη βραδιά', desc: 'Η αρχή της ιστορίας — πριν ξεκινήσει η βραδιά.' },
  { src: 'slot:gameMovieVideo', title: 'Το βίντεο του παιχνιδιού', desc: 'Ολόκληρο το βίντεο.' },
  { src: 'slot:preIntroTitle', title: 'Πριν την εκπομπή · Τίτλος', desc: '' },
  { src: 'slot:preHandcuffs', title: 'Πριν την εκπομπή · Χειροπέδες', desc: '' },
  { src: 'slot:preHeelsOff', title: 'Πριν την εκπομπή · Σαγιονάρες', desc: '' },
  { src: 'slot:preTiedChairs', title: 'Πριν την εκπομπή · Οι τέσσερις', desc: '' },
  { src: 'slot:siteTrailer', title: 'Τρέιλερ', desc: '' },
];
export const MODE_SOURCES = [
  ['deal_movie', 'DEAL OF TEMPATIONS'], ['classic', 'Κλασική'], ['arrest_heist', 'Σύλληψη & Ληστεία'], ['lockdown', 'Κλείδωμα με Πιτζάμες'], ['marathon_4h', 'Ληστεία με Πιτζάμες & Σύλληψη'], ['villa_takeover', 'Κατάληψη της Βίλας'],
].map(([id, label]) => ({ src: `mode:${id}:trailer`, title: `Τρέιλερ · ${label}`, desc: '' }));
// Όταν η λίστα του Admin είναι άδεια: PRE-MOVIE → Ταινία → τρέιλερ των modes (όσα έχουν αρχείο).
export const DEFAULT_SOURCES = ['slot:preMovieVideo', 'slot:gameMovieVideo', ...MODE_SOURCES.map((m) => m.src)];

export const MOVIE_DEFAULTS = {
  enabled: true,
  title: 'DEAL OF TEMPATIONS',
  subtitle: '',
  tagline: 'Η ιδιωτική βραδιά-παιχνίδι',
  description: 'Πέντε ήπειροι, μία βραδιά, ένα μεγάλο δώρο. Δες το βίντεο από την αρχή.',
  poster: '', // εικόνα φόντου/αφίσα· κενό = εικόνα του Site
  ogImage: '', // εικόνα προεπισκόπησης σε WhatsApp/Viber· κενό = αφίσα
  accent: '#E8C26B',
  accent2: '#FF2FB3',
  videos: [], // [{ id, src, title, desc, poster }]
  autoplayNext: true,
  showChapters: true,
  show3d: true,
  ctaLabel: 'Κλείσε τη δική σου βραδιά',
  ctaUrl: '/site',
  credits: '18+ · Ιδιωτική εμπειρία',
  hasPassword: false,
};

const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const color = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : fallback);
// Μόνο αρχεία της εφαρμογής, θέσεις media ή https (όχι javascript:, data: κ.λπ.).
export const isSafeSource = (v) => /^(slot:[A-Za-z0-9_]{2,40}|mode:[a-z0-9_]{2,40}:(trailer|intro)|\/media\/[A-Za-z0-9._-]+|https:\/\/[^\s"'<>]{4,500})$/.test(String(v || ''));
export const isSafeImage = (v) => v === '' || /^(\/media\/[A-Za-z0-9._-]+|\/[A-Za-z0-9/_.-]+\.(jpe?g|png|webp)|https:\/\/[^\s"'<>]{4,500})$/i.test(String(v || ''));
export const isSafeLink = (v) => v === '' || /^(\/[A-Za-z0-9/_?=&.-]*|https:\/\/[^\s"'<>]{4,500})$/.test(String(v || ''));

export function sanitizeMovieConfig(raw = {}) {
  const r = fixBrand(raw && typeof raw === 'object' ? raw : {});
  const videos = (Array.isArray(r.videos) ? r.videos : []).slice(0, 40)
    .filter((v) => v && isSafeSource(v.src))
    .map((v, i) => ({ id: str(v.id, 40) || `v${i + 1}`, src: String(v.src), title: str(v.title, 120), desc: str(v.desc, 600), poster: isSafeImage(str(v.poster, 500)) ? str(v.poster, 500) : '' }));
  return {
    enabled: r.enabled !== false,
    title: str(r.title, 120) || MOVIE_DEFAULTS.title,
    subtitle: str(r.subtitle, 120) === BRAND ? '' : str(r.subtitle, 120), // ο παλιός υπότιτλος «Η Ταινία»
    tagline: str(r.tagline, 160),
    description: str(r.description, 2000),
    poster: isSafeImage(str(r.poster, 500)) ? str(r.poster, 500) : '',
    ogImage: isSafeImage(str(r.ogImage, 500)) ? str(r.ogImage, 500) : '',
    accent: color(r.accent, MOVIE_DEFAULTS.accent),
    accent2: color(r.accent2, MOVIE_DEFAULTS.accent2),
    videos,
    autoplayNext: r.autoplayNext !== false,
    showChapters: r.showChapters !== false,
    show3d: r.show3d !== false,
    ctaLabel: str(r.ctaLabel, 80),
    ctaUrl: isSafeLink(str(r.ctaUrl, 500)) ? str(r.ctaUrl, 500) : '',
    credits: str(r.credits, 300),
  };
}

// Από πηγή («slot:…», «mode:…», url) → πραγματικό url, με τις ρυθμίσεις media (media_overrides).
export function resolveSource(src, ov = {}) {
  const s = String(src || '');
  if (s.startsWith('slot:')) { const v = ov?.[s.slice(5)]; return typeof v === 'string' ? v : ''; }
  if (s.startsWith('mode:')) {
    const [, modeId, field] = s.split(':');
    const v = ov?.modeMedia?.[modeId]?.[field];
    return typeof v === 'string' ? v : '';
  }
  return s;
}

const labelFor = (src) => [...SLOT_SOURCES, ...MODE_SOURCES].find((x) => x.src === src);

// Τα βίντεο που βλέπει ο επισκέπτης: μόνο όσα έχουν πραγματικό αρχείο. Άδεια λίστα στο Admin → προεπιλογή.
export function publicVideos(cfg, ov = {}) {
  const list = cfg.videos?.length ? cfg.videos : DEFAULT_SOURCES.map((src, i) => ({ id: `d${i + 1}`, src, title: '', desc: '', poster: '' }));
  return list
    .map((v) => ({ ...v, url: resolveSource(v.src, ov), title: v.title || labelFor(v.src)?.title || 'Βίντεο', desc: v.desc || labelFor(v.src)?.desc || '' }))
    .filter((v) => /^(\/media\/|https:\/\/)/.test(v.url))
    .map(({ id, url, title, desc, poster }) => ({ id, url, title, desc, poster }));
}

// Ό,τι στέλνει ο server στη δημόσια σελίδα. Κλειδωμένη χωρίς σωστό κωδικό: χωρίς βίντεο.
export function publicMovieView(cfg, ov = {}, { unlocked = true, hasPassword = false, fallbackPoster = '' } = {}) {
  const base = { ...cfg, poster: cfg.poster || fallbackPoster, hasPassword, locked: hasPassword && !unlocked };
  delete base.videos;
  if (!cfg.enabled) return { enabled: false, title: cfg.title, subtitle: cfg.subtitle, poster: base.poster, accent: cfg.accent, accent2: cfg.accent2, videos: [] };
  return { ...base, videos: base.locked ? [] : publicVideos(cfg, ov) };
}
