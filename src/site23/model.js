import { movieArt } from '@/lib/movieArt';
// 23.0.1 · θέσεις φωτογραφιών: 16:9 σε φαρδιές οθόνες, 9:16 στο κινητό (η δική σου επιλογή στο Admin έχει πάντα προτεραιότητα)
export const art23 = (slot) => { const wide = typeof window !== 'undefined' && window.innerWidth > 900; return (wide ? movieArt(slot + '_tv') : movieArt(slot)) || movieArt(wide ? slot : slot + '_tv') || ''; };
// 23.0.0 · THE FIRST IMPRESSION · μοντέλο περιεχομένου του Experience Website (πρόχειρο: site23_draft · δημόσιο: site23_live).
export const MENU = [
  ['home', 'ΑΡΧΙΚΗ'], ['game', 'ΤΟ ΠΑΙΧΝΙΔΙ'], ['experiences', 'ΟΙ ΕΜΠΕΙΡΙΕΣ'], ['summer', 'SUMMER EDITION'], ['world', 'Ο ΚΟΣΜΟΣ'], ['villa', 'Η ΒΙΛΑ'], ['escape', 'ESCAPE EXPERIENCE'],
  ['photos', 'ΦΩΤΟΓΡΑΦΙΕΣ'], ['availability', 'ΔΙΑΘΕΣΙΜΟΤΗΤΑ'], ['apply', 'ΣΥΜΜΕΤΟΧΗ'], ['contact', 'ΕΠΙΚΟΙΝΩΝΙΑ'], ['invite', 'Η ΠΡΟΣΚΛΗΣΗ ΜΟΥ'],
];
// Τύποι ενοτήτων (23.1.1 + 23.7)
export const SECTION_TYPES = [
  ['logo', 'Κινούμενο λογότυπο'], ['hero', 'Μεγάλη κεντρική παρουσίαση'], ['photos', 'Επιλεγμένες φωτογραφίες'], ['trailer', 'Trailer (Memory Studio)'],
  ['text', 'Κείμενο'], ['continents', 'Διαδραστικές ήπειροι'], ['experiences', 'Διαθέσιμες εμπειρίες'], ['explorer', 'Experience Explorer'],
  ['compare', 'Σύγκριση εμπειριών'], ['how', 'Τρόπος συμμετοχής'], ['calendar', 'Διαθεσιμότητα ημερομηνιών'], ['apply', 'Αίτηση συμμετοχής'],
  ['faq', 'Συχνές ερωτήσεις'], ['contact', 'Επικοινωνία'], ['buttons', 'Κουμπιά / συνδέσεις'], ['world', 'Ο κόσμος (3D)'], ['villa', 'Η βίλα (κάτοψη)'], ['escape', 'Escape Rooms'], ['invite', 'Άνοιγμα πρόσκλησης με κωδικό'],
  ['summer', '☀️ Summer Edition (κάρτα στην αρχική)'], ['summerpage', '☀️ Summer Edition (ολόκληρη σελίδα)'], ['mystery', 'Η εμπειρία (3 κάρτες)'], ['story', 'Τα δυνατά σημεία'], ['info', 'Πληροφορίες βραδιάς'], ['bachelorette', 'Bachelorette Edition'], // 25.0.0 · από το παλιό Site
];
const sec = (type, extra = {}) => ({ id: type + Math.random().toString(36).slice(2, 7), type, visible: true, title: '', text: '', photos: [], buttons: [], ...extra });
export const EXPERIENCE_KINDS = [
  ['classic', 'Κλασικό Deal'], ['themed', 'Ειδικές θεματικές εμπειρίες'], ['vip', 'VIP'], ['bachelorette', 'Bachelorette'], ['h48', '48ωρο'], ['h72', '72ωρο'], ['tower', 'Black Tower'], ['hotel', 'Black Hotel'], ['escape', 'Escape Experience'],
];
const FORM_OF = { classic: '/forms?mode=deal_movie', themed: '/forms', vip: '/forms?mode=deal_movie', bachelorette: '/bachelorette', h48: '/forms?mode=deal_movie', h72: '/forms?mode=deal_movie', tower: '/forms?mode=deal_movie&experience=tower', hotel: '/forms?mode=deal_movie', escape: '/forms?mode=deal_movie' };
const INVITE_OF = { classic: 'classic', themed: 'classic', vip: 'vip', bachelorette: 'bachelorette', h48: 'h48', h72: 'h72', tower: 'tower', hotel: 'classic', escape: 'escape' };
export const newExperience = (kind = 'classic', name = '') => ({
  id: kind + '-' + Math.random().toString(36).slice(2, 6), kind, name: name || (EXPERIENCE_KINDS.find((k) => k[0] === kind) || ['', 'Εμπειρία'])[1], visible: true,
  cover: '', photos: [], desc: '', duration: '', days: kind === 'h72' ? 3 : kind === 'h48' ? 2 : 1, hours: kind === 'h72' ? 72 : kind === 'h48' ? 48 : 0, players: '', minPlayers: 0, maxPlayers: 0, services: '', games: '', stay: '', themes: [],
  price: '', showPrice: false, form: FORM_OF[kind] || '/forms', invite: INVITE_OF[kind] || 'classic', program: '',
});
export const TEMPLATE_KINDS = [['classic', 'Κλασική πρόσκληση'], ['vip', 'VIP πρόσκληση'], ['bachelorette', 'Bachelorette πρόσκληση'], ['h48', 'Πρόσκληση 48ωρου'], ['h72', 'Πρόσκληση 72ωρου'], ['tower', 'Πρόσκληση Black Tower'], ['escape', 'Πρόσκληση Escape Experience'], ['custom', 'Δικό σου πρότυπο']];
export const OPEN_ANIMS = [['envelope', 'Άνοιγμα φακέλου'], ['seal', 'Σπάσιμο σφραγίδας'], ['curtain', 'Αυλαία'], ['fade', 'Ομαλή εμφάνιση']];
export const FONTS = [['Georgia, serif', 'Georgia'], ["'Playfair Display', Georgia, serif", 'Playfair'], ['Arial, sans-serif', 'Arial'], ["'Cinzel', Georgia, serif", 'Cinzel']];
export const FIELDS = [['name', 'Όνομα'], ['date', 'Ημερομηνία'], ['arrival', 'Ώρα άφιξης'], ['experience', 'Επιλεγμένη εμπειρία'], ['duration', 'Διάρκεια'], ['code', 'Προσωπικός κωδικός'], ['qr', 'QR εισόδου'], ['location', 'Στοιχεία τοποθεσίας'], ['instructions', 'Προσωπικές οδηγίες']];
export const newTemplate = (kind) => ({
  id: kind, kind, name: (TEMPLATE_KINDS.find((k) => k[0] === kind) || ['', 'Πρότυπο'])[1], bg: '#0b0814', bgImage: '', photo: '', gold: '#E8C26B', ink: '#F7E3A8', logo: true, logoText: 'DEAL OF TEMPATIONS',
  font: 'Georgia, serif', title: '{name}', text: 'Η πρόσκλησή σου είναι έτοιμη.', music: '', anim: 'envelope', button: 'ΑΝΟΙΓΜΑ ΠΡΟΣΚΛΗΣΗΣ', buttons: [], fields: FIELDS.map((f) => f[0]),
});
// Οι εμπειρίες που ήδη προσφέρει το σημερινό Site (ίδιες φόρμες, ίδια κείμενα) — προεπιλογή όταν δεν έχεις ορίσει δικές σου.
export const DEFAULT_EXPERIENCES = () => [
  { ...newExperience('classic', 'DEAL OF TEMPATIONS · Μία βραδιά'), id: 'classic', duration: 'Μία βραδιά', players: '3–10', minPlayers: 3, maxPlayers: 10 },
  { ...newExperience('h48', 'Μαραθώνιος 48 ωρών'), id: 'h48', duration: '48 ώρες', players: '3–10', minPlayers: 3, maxPlayers: 10 },
  { ...newExperience('h72', 'Μαραθώνιος 72 ωρών'), id: 'h72', duration: '72 ώρες', players: '3–10', minPlayers: 3, maxPlayers: 10 },
  { ...newExperience('bachelorette', 'Bachelorette Edition'), id: 'bachelorette' },
  { ...newExperience('tower', 'The Black Tower'), id: 'tower' },
];
export function defaultContent() {
  return {
    enabled: false,
    v25: true, // έχει ήδη όλες τις ενότητες: όποια σβηστεί δεν ξαναμπαίνει μόνη της
    menu: MENU.map(([id, label], i) => ({ id, label, visible: true, order: i })),
    pages: {
      home: [sec('logo'), sec('hero'), sec('mystery'), sec('summer'), sec('photos'), sec('trailer', { video: '' }), sec('text', { title: 'ΤΟ ΠΑΙΧΝΙΔΙ' }), sec('story'), sec('info'), sec('continents'), sec('experiences'), sec('bachelorette'), sec('how'), sec('calendar'), sec('faq', { title: 'ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ' }), sec('apply'), sec('contact')],
      summer: [sec('summerpage')], // 25.0.0
      game: [sec('text', { title: 'ΤΟ ΠΑΙΧΝΙΔΙ' }), sec('continents'), sec('photos')],
      experiences: [sec('explorer'), sec('experiences'), sec('compare')],
      world: [sec('world')], villa: [sec('villa'), sec('photos')], escape: [sec('escape')],
      photos: [sec('photos')], availability: [sec('calendar')], apply: [sec('apply')], contact: [sec('contact'), sec('faq')], invite: [sec('invite')],
    },
    custom: [],
    experiences: DEFAULT_EXPERIENCES(),
    faq: [], contact: { phone: '', email: '', instagram: '', text: '' },
    templates: TEMPLATE_KINDS.map(([k]) => newTemplate(k)),
    brand: { logo: '', hero: '', overline: '', title: 'DEAL OF TEMPATIONS', tagline: '' },
  };
}
// 25.0.0 · Ένα μόνο site: σε αποθηκευμένο περιεχόμενο μπαίνουν ΜΙΑ φορά (σημάδι v25) το μενού «SUMMER EDITION» και οι ενότητες του παλιού Site που έλειπαν.
function upgrade25(c) {
  if (!c || c.v25) return c;
  const menu = [...(c.menu || [])];
  if (menu.length && !menu.some((m) => m.id === 'summer')) { const at = Math.max(0, menu.findIndex((m) => m.id === 'experiences') + 1); menu.splice(at || menu.length, 0, { id: 'summer', label: 'SUMMER EDITION', visible: true }); menu.forEach((m, i) => { m.order = i; }); }
  let home = c.pages?.home ? [...c.pages.home] : null;
  if (home) {
    const add = (type, after, extra = {}) => { if (home.some((s) => s.type === type)) return; const i = home.findIndex((s) => s.type === after); home.splice(i < 0 ? home.length : i + 1, 0, sec(type, extra)); };
    add('mystery', 'hero'); add('summer', 'mystery'); add('story', 'text'); add('info', 'story'); add('bachelorette', 'experiences'); add('faq', 'calendar', { title: 'ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ' });
  }
  return { ...c, v25: true, menu: menu.length ? menu : c.menu, pages: { ...(c.pages || {}), ...(home ? { home } : {}) } };
}
export const merge = (c0) => { const c = upgrade25(c0); const d = defaultContent(); return { ...d, ...(c || {}), experiences: c?.experiences?.length ? c.experiences : d.experiences, pages: { ...d.pages, ...(c?.pages || {}) }, contact: { ...d.contact, ...(c?.contact || {}) }, brand: { ...d.brand, ...(c?.brand || {}) }, templates: c?.templates?.length ? c.templates : d.templates }; };
export const fill = (text, v) => String(text || '').replace(/\{(\w+)\}/g, (_, k) => v?.[k] ?? '');
// Σύγκριση πρόχειρου με δημόσιο: λίστα αλλαγών για τον έλεγχο πριν από τη δημοσίευση.
export function diff(a = {}, b = {}, path = '', out = []) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? path + '.' + k : k, out); return out; }
  out.push(path || '(όλο)'); return out;
}
