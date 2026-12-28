// 33.3.0 · 🎞️ «Ταινία της βραδιάς»: ΟΛΕΣ οι φωτογραφίες του παιχνιδιού μία-μία στην TV, με τη σειρά της βραδιάς.
// Η σειρά: Άνοιγμα → Πράξεις → Ήπειροι → Δοκιμασίες → Τροχοί → Κάρτες → Lockdown → Slot Arena → Φινάλε (και μετά VIP, Bachelorette).
// Από κάθε θέμα (κινητό + TV) παίζει η φωτογραφία TV (16:9)· αν δεν υπάρχει, του κινητού. Ό,τι δεν έχει ανέβει δεν παίζει.
// Κατάσταση στο cg.film = { at, startI, secs, paused, pausedI } (νέο «at» σε κάθε αλλαγή → γράφεται ολόκληρο).
import { MOVIE_MEGA_SECTIONS } from '../data/modes/movieMedia.js';

export const FILM_ORDER = [
  // Άνοιγμα
  '🎬 Στούντιο', '🖼️ Φόντα οθονών', '🆕 v21 · ΞΕΚΙΝΗΜΑ',
  // Πράξεις
  '🎬 Πράξεις',
  // Ήπειροι
  '🗺️ Χάρτης & εικονίδια', '🌍 Σκηνικά ηπείρων', '🆕 v21 · ΗΠΕΙΡΟΣ 2', '🆕 v21 · ΗΠΕΙΡΟΣ 3', '🆕 v21 · ΗΠΕΙΡΟΣ 4', '🆕 v21 · ΗΠΕΙΡΟΣ 5',
  // Δοκιμασίες
  '💅 Χρώμα νυχιών', '👠 Παπούτσια', '⛓️ Γύροι & δοκιμασίες', '🆕 v21 · 10 ΠΑΙΧΝΙΔΙΑ', '🆕 v21 · ΣΕΝΑΡΙΑ', '🆕 v21 · ΠΑΙΧΝΙΔΙΑ ΓΥΡΩΝ',
  '🎲 Παιχνίδια & Γεγονότα', '👥 Ομαδικές & Μυστικό Κουτί', '🎮 Release 2.0 & 3.0',
  // Τροχοί
  '🎡 Ποινές τροχού',
  // Κάρτες
  '🎴 Κάρτες παιχνιδιού', '🆕 v21 · ΚΑΡΤΕΣ', '🆕 v21 · ΨΗΦΙΑΚΑ',
  // Lockdown & φινάλε
  '🔒 Lockdown & Heels', '🎰 Slot Arena', '🆕 v21 · ΦΙΝΑΛΕ',
  // Τέλος
  '💎 VIP', '👰 Bachelorette',
];
export const filmRank = (group = '') => { const i = FILM_ORDER.findIndex((g) => group === g || group.startsWith(g)); return i < 0 ? FILM_ORDER.length : i; };
const base = (f = '') => String(f).replace(/\.[a-z0-9]+$/i, '').replace(/_16x9$/i, '');
const isTv = (f = '') => /_16x9\.[a-z0-9]+$/i.test(f) || /_tv$/i.test(base(f));

// Όλα τα θέματα φωτογραφιών με τη σειρά της ταινίας: [{ key, group, label, tv, phone }] (ids θέσεων)
let THEMES = null;
export function filmThemes() {
  if (THEMES) return THEMES;
  const map = new Map();
  // 25.1.1 · οι φωτογραφίες του Admin (φόντο, αρχική) δεν βγαίνουν ποτέ στην προβολή της βραδιάς
  MOVIE_MEGA_SECTIONS.filter((s) => s.group !== '📸 Admin' && !(s.surfaces || []).includes('admin') && s.kind !== 'video' && s.need !== 'inactive' && /\.(jpe?g|png|webp)$/i.test(s.filename || '')).forEach((s, i) => {
    const key = `${s.group}::${base(s.filename).replace(/_tv$/i, '')}`;
    const t = map.get(key) || { key, group: s.group, label: String(s.label || '').replace(/ — (κινητό|TV 16:9)$/, '').replace(/^.*? · /, ''), tv: null, phone: null, order: i };
    if (isTv(s.filename) || (s.surfaces || []).join() === 'tv') t.tv = t.tv || s.id; else t.phone = t.phone || s.id;
    map.set(key, t);
  });
  THEMES = [...map.values()].sort((a, b) => filmRank(a.group) - filmRank(b.group) || a.order - b.order);
  return THEMES;
}
// Μόνο όσα έχουν φωτογραφία: [{ key, group, label, slot, url }] · art = movieArt (TV/Tablet/Admin)
export function filmList(art) {
  const out = [];
  for (const t of filmThemes()) {
    const slot = (t.tv && art(t.tv)) ? t.tv : (t.phone && art(t.phone)) ? t.phone : null;
    if (slot) out.push({ key: t.key, group: t.group, label: t.label, slot, url: art(slot) });
  }
  return out;
}
// Για το Admin: και όσα λείπουν (για «❌ λείπει: αρχείο»)
export function filmCheck(art) {
  const files = new Map(MOVIE_MEGA_SECTIONS.map((s) => [s.id, s.filename]));
  return filmThemes().map((t) => {
    const slot = (t.tv && art(t.tv)) ? t.tv : (t.phone && art(t.phone)) ? t.phone : null;
    return { key: t.key, group: t.group, label: t.label, slot, url: slot ? art(slot) : '', missing: slot ? '' : files.get(t.tv || t.phone) || '' };
  });
}

export const FILM_SECS = 5;
export const filmStart = (cg, now = Date.now(), secs = FILM_SECS) => ({ ...cg, film: { at: now, startI: 0, secs, paused: false, pausedI: 0 } });
export const filmIndex = (film, now = Date.now()) => (!film ? -1 : film.paused ? film.pausedI : film.startI + Math.floor(Math.max(0, now - film.at) / ((film.secs || FILM_SECS) * 1000)));
// 25.1.0 · η παύση κρατά και πόσο είχε ήδη προβληθεί η φωτογραφία· η συνέχεια δίνει μόνο τον υπόλοιπο χρόνο
const slideMs = (film) => (film.secs || FILM_SECS) * 1000;
export const filmPause = (cg, now = Date.now()) => (cg.film && !cg.film.paused ? { ...cg, film: { ...cg.film, at: now, paused: true, pausedI: filmIndex(cg.film, now), pausedMs: Math.max(0, now - cg.film.at) % slideMs(cg.film) } } : cg);
export const filmResume = (cg, now = Date.now()) => (cg.film?.paused ? { ...cg, film: { ...cg.film, at: now - (cg.film.pausedMs || 0), startI: cg.film.pausedI, paused: false, pausedMs: 0 } } : cg);
export const filmGo = (cg, i, now = Date.now()) => (cg.film ? { ...cg, film: { ...cg.film, at: now, startI: Math.max(0, i), pausedI: Math.max(0, i), pausedMs: 0 } } : cg);
export const filmStop = (cg) => ({ ...cg, film: null });
export const filmDone = (film, total, now = Date.now()) => !!film && filmIndex(film, now) >= total;

// Admin: από τον χάρτη media (ov + βιβλιοθήκη) → art(id) για τις θέσεις της Ταινίας (μόνο όσα υπάρχουν πραγματικά)
export function manifestArt(entries = []) {
  const m = new Map(entries.filter((e) => e.modeId === 'deal_movie' && ['ok', 'default'].includes(e.status) && e.url && String(e.field || '').startsWith('section:')).map((e) => [e.field.slice(8), e.url]));
  return (id) => m.get(id) || '';
}
