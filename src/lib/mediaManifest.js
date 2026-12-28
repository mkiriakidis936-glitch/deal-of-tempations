import {catalog} from '../experience/catalog.js';
import {slots as towerSlots} from '../tower/core.js';
// ΕΝΑΣ κατάλογος για ΟΛΑ τα media της εφαρμογής (φωτογραφίες, βίντεο, ήχοι).
// Από εδώ βγαίνουν: ο «Χάρτης media» του Admin, ο έλεγχος ελλείψεων, το αρχείο TXT με τα ονόματα,
// το νούμερο «Ελλείψεις media» στην Επισκόπηση και τα ονόματα της Αυτόματης σύνδεσης.
// Κάθε «surfaces» έχει ελεγχθεί στον κώδικα: δείχνει πού εμφανίζεται ΠΡΑΓΜΑΤΙΚΑ το αρχείο.
import { IMAGE_SLOTS, PHOTO_SPOTS, VIDEO_SLOTS, VIDEO_ALIASES, MODE_COVER_SLOTS } from '@/data/mediaSlots';
import { MEDIA_MODES, MODE_MEDIA_SECTIONS } from '@/data/modes/modeRegistry';
import { SCENES, SCENE_GROUPS, SCENE_BY_PENALTY_STEP, SCENE_BY_SQUARE } from '@/data/sceneLibrary';
import { GAME_SOUND_SLOTS } from '@/data/gameSoundSlots'; // 32.9.3
import { DEFAULTS } from '@/data/brandArt';
import { MOVIE_VIDEO_ALLOWED, LIGHT_NOTE } from '@/data/lightMedia';

export const SURFACE_LABELS = {
  site: '🌐 Site',
  forms: '📝 Φόρμες',
  tablet: '📟 Tablet',
  tv: '📺 TV',
  mobile: '📱 Κινητό',
  memories: '💌 Αναμνήσεις',
  admin: '🔧 Admin',
};
export const SURFACE_ORDER = Object.keys(SURFACE_LABELS);

export const NEED_LABELS = {
  // 25.0.3 · δύο καταστάσεις μόνο: «Χρειάζεται» ή «Δεν χρειάζεται» (δεν φαίνεται πουθενά)
  required: 'Χρειάζεται',
  recommended: 'Χρειάζεται',
  optional: 'Χρειάζεται',
  inactive: 'Δεν χρειάζεται',
};

export const STATUS_LABELS = {
  ok: '✓ Ανέβηκε',
  default: '⚠️ Παλιά ενσωματωμένη · ανέβασε δική σου',
  missing: '✕ Λείπει',
  broken: '⚠ Σβήστηκε από τον server',
  inactive: '— Δεν χρειάζεται',
};

// Ακριβή σημεία εμφάνισης των σταθερών θέσεων (ελεγμένα στον κώδικα).
const FIXED = {
  emblem: { file: 'brand_emblem.png', need: 'required', surfaces: ['site', 'forms', 'memories', 'mobile', 'tv', 'admin'], where: 'Λογότυπο: Site, φόρμες, αναμνήσεις, κινητό (είσοδος & αναμονή), TV, Admin, σύνδεση. Τετράγωνο PNG.' },
  poster: { file: 'brand_poster.jpg', need: 'recommended', surfaces: ['site', 'forms'], where: 'Εφεδρική εικόνα: όταν ένα mode δεν έχει δική του εικόνα (Site, φόρμες).' },
  group: { file: 'brand_group.jpg', need: 'recommended', surfaces: ['site'], where: 'Φόντο της τελευταίας ενότητας του Site («Η επόμενη βραδιά σε περιμένει»).' },
  heistNight: { file: 'brand_heist_night.jpg', need: 'optional', surfaces: ['site'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
  invitationBg: { file: 'forms_background.jpg', need: 'recommended', surfaces: ['forms'], where: 'Διακριτικό φόντο πίσω από όλες τις φόρμες.' },
  extraHeistRoom: { file: 'forms_header_arrest_heist.jpg', need: 'optional', surfaces: ['forms'], where: 'Κεφαλίδα της φόρμας Σύλληψη & Ληστεία (αλλιώς η κεντρική εικόνα του παιχνιδιού).' },
  photoHeistNight: { file: 'site_gallery_heist_default.jpg', need: 'optional', surfaces: ['site'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
  photoGame: { file: 'site_gallery_pajama_default_1.jpg', need: 'optional', surfaces: ['site'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
  photoSlippers: { file: 'site_gallery_pajama_default_2.jpg', need: 'optional', surfaces: ['site'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
  wallpaperPhone: { file: 'wallpaper_phone_9x16.jpg', need: 'optional', surfaces: ['mobile'], where: 'Φόντο της οθόνης του κινητού (/play).' },
  wallpaperTablet: { file: 'wallpaper_tablet_4x3.jpg', need: 'optional', surfaces: ['tablet'], where: 'Φόντο της οθόνης του Tablet.' },
  wallpaperTv: { file: 'wallpaper_tv_16x9.jpg', need: 'optional', surfaces: ['tv'], where: 'Φόντο της TV.' },
  banner: { file: 'admin_banner.jpg', need: 'optional', surfaces: ['admin'], where: 'Banner στο Admin → Στατιστικά.' },
  siteHero: { file: 'site_hero.jpg', need: 'required', surfaces: ['site'], where: 'Μεγάλη εικόνα (ή βίντεο) στην κορυφή της αρχικής του Site.', video: true },
  siteHero2: { file: 'site_hero_b.jpg', need: 'optional', surfaces: ['site'], where: 'Κεντρικό φόντο 2 του Site: εναλλάσσεται με το κεντρικό φόντο κάθε 8″.' }, // 32.9.5
  siteTrailer: { file: 'site_trailer.mp4', need: 'recommended', surfaces: ['site'], where: 'Τρέιλερ στην αρχική του Site (βίντεο ή εικόνα).', video: true },
  tv: { file: 'tv_waiting.jpg', need: 'recommended', surfaces: ['tv'], where: 'Οθόνη αναμονής της TV (πριν ξεκινήσει παρτίδα). Εικόνα ή βίντεο.', video: true },
  promo: { file: 'promo_hero.jpg', need: 'optional', retired: true, surfaces: [], where: 'Μεγάλη εικόνα (ή βίντεο) στην κορυφή του /promo.', video: true },
  invitation: { file: 'vip_invitation.jpg', need: 'recommended', surfaces: ['forms'], where: 'Κεφαλίδα της προσωπικής VIP πρόσκλησης (/vip/…). Εικόνα ή βίντεο.', video: true },
  gameIntroVideo: { file: 'tv_game_intro.mp4', need: 'optional', surfaces: ['tv'], where: 'TV: παίζει στην αρχή κάθε νέας παρτίδας, όταν το mode δεν έχει δικό του intro.' },
  welcomeVideo: { file: 'tv_welcome.mp4', need: 'optional', surfaces: ['tv'], where: 'TV: όταν συνδέεται σε ενεργή συνεδρία.' },
  countdownVideo: { file: 'tv_countdown.mp4', need: 'optional', surfaces: ['tv'], where: 'TV: αμέσως μετά την «Έναρξη παιχνιδιού».' },
};

// Εναλλακτικά ονόματα αρχείων (όπως βγήκαν από το MEGA prompt) που δέχεται επίσης η «Αυτόματη σύνδεση».
// 13.3.0 · βίντεο ανά mode από τον φάκελο VIDEOS («CLASSIC.mp4», «THE MOVIE.mp4»…) και το πλήρες «DEAL OF TEMPATIONS MOVIE.mp4».
const MODE_VIDEO_NAMES = { classic: 'CLASSIC.mp4', arrest_heist: 'ARREST HEIST.mp4', lockdown: 'PAJAMA LOCKDOWN.mp4', villa_takeover: 'VILLA TAKEOVER.mp4', deal_movie: 'THE MOVIE.mp4', marathon_4h: 'PAJAMA HEIST.mp4' };
const FILE_ALIASES = {
  ...Object.fromEntries(Object.entries(MODE_VIDEO_NAMES).flatMap(([m, f]) => [[`${m}_intro`, [f]], [`${m}_trailer`, m === 'deal_movie' ? ['DEAL OF TEMPATIONS MOVIE.mp4', 'DEAL OF TEMPTATIONS MOVIE.mp4'] : [f]]])),
  villa_takeover_trailer: ['villa_trailer.mp4', 'VILLA TAKEOVER.mp4'], villa_takeover_intro: ['mode_intro_villa.mp4', 'VILLA TAKEOVER.mp4'], villa_takeover_hero: ['villa_hero.jpg'], villa_takeover_cover: ['villa_cover.jpg'],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`villa_takeover_gallery_0${n}`, [`villa_gallery_0${n}.jpg`]])),
};

// Τα κανονικά ονόματα αρχείων ανά mode — ίδια με αυτά που ψάχνει η «Αυτόματη σύνδεση».
export const modeFileName = (modeId, field, sectionFilename = '') => {
  if (field === 'hero') return `${modeId}_hero.jpg`;
  if (field === 'cover') return `${modeId}_cover.jpg`;
  if (field === 'trailer') return `${modeId}_trailer.mp4`;
  if (field === 'intro') return `${modeId}_intro.mp4`;
  if (field.startsWith('gallery:')) return `${modeId}_gallery_${String(Number(field.slice(8)) + 1).padStart(2, '0')}.jpg`;
  if (field.startsWith('section:')) return sectionFilename || `${modeId}_${field.slice(8)}.jpg`;
  return '';
};

// Σκηνές που εμφανίζονται πραγματικά στο παιχνίδι (βλ. components/modes/ModeArt.jsx → artSceneFor).
const LIVE_SCENE_PREFIXES = [...Object.values(SCENE_BY_PENALTY_STEP), ...Object.values(SCENE_BY_SQUARE)];
export const isLiveScene = (scene) => LIVE_SCENE_PREFIXES.some((prefix) => scene.id === prefix || scene.id.startsWith(prefix));

// 13.4.1 · Αριθμημένες θέσεις των γκαλερί του Site (ίδια ονόματα με τον φάκελο DT_ΓΚΑΛΕΡΙ_SITE).
export const SITE_GALLERY_SLOTS = [
  { galleryId: 'heistPhotos', prefix: 'heist', label: 'Heist γκαλερί', count: 12, surfaces: ['site', 'forms'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
  { galleryId: 'pajamaPhotos', prefix: 'pajama', label: 'Pajama γκαλερί', count: 12, surfaces: ['site'], where: 'Site: γκαλερί της αρχικής (DEAL OF TEMPATIONS).' },
];

const isBuiltIn = (url) => typeof url === 'string' && (url.startsWith('/assets/') || url.startsWith('/icons/') || url.startsWith('/brand/'));

// ov: οι ρυθμίσεις media (AppSetting media_overrides), library: [{name,url,kind}] από listMedia().
export function buildMediaManifest(ov = {}, library = null) {
  // 34.0.0 · άδεια λίστα = δεν έχει φορτώσει ακόμα από τον server: όχι «Σβήστηκε» σε όλες τις θέσεις τα πρώτα δευτερόλεπτα
  const known = library && library.length ? new Set(library.map((file) => file.url)) : null;
  const clearedImages = !!(ov.clearAllPhotos || ov.clearAllMedia);
  const statusOf = (url, { hasDefault = false, need = 'required', builtinSound = false } = {}) => {
    if (need === 'inactive') return url ? 'ok' : 'inactive';
    if (!url && builtinSound) return 'default'; // 7.1.0 · ήχος χωρίς δικό σου αρχείο = παίζει ο ενσωματωμένος, δεν «λείπει»
    if (!url) return 'missing';
    if (isBuiltIn(url)) return hasDefault ? 'default' : 'ok';
    if (known && url.startsWith('/media/') && !known.has(url)) return 'broken';
    return 'ok';
  };
  const out = [];
  const push = (entry) => out.push({ kind: 'image', ...entry, status: statusOf(entry.url, entry) });

  // 1 · Ταυτότητα, Site, Promo, φόρμες, wallpapers
  for (const slot of IMAGE_SLOTS.filter((item) => !item.retired)) {
    const fixed = FIXED[slot.id];
    if (!fixed) continue;
    const url = ov[slot.id] || (clearedImages ? '' : DEFAULTS[slot.id] || '');
    push({ id: slot.id, group: 'brand', groupLabel: 'Ταυτότητα, Site & φόρμες', label: slot.label, filename: fixed.file, need: fixed.need, surfaces: fixed.surfaces, where: fixed.where, url, hasDefault: !!DEFAULTS[slot.id] && !ov[slot.id], fix: 'site' });
  }
  for (const slot of PHOTO_SPOTS.filter((item) => !item.retired)) {
    const fixed = FIXED[slot.id];
    if (!fixed) continue;
    const empty = (ov.emptySlots || []).includes(slot.id);
    const url = empty ? '' : (ov[slot.id] || (clearedImages ? '' : DEFAULTS[slot.id] || ''));
    push({ id: slot.id, group: 'brand', groupLabel: 'Ταυτότητα, Site & φόρμες', label: slot.label, filename: fixed.file, need: fixed.need, surfaces: fixed.surfaces, where: fixed.where, url, kind: fixed.video ? 'image/video' : 'image', hasDefault: !!DEFAULTS[slot.id] && !ov[slot.id], fix: 'site' });
  }

  // 2 · Βίντεο TV
  for (const slot of VIDEO_SLOTS) {
    const fixed = FIXED[slot.id];
    push({ id: slot.id, group: slot.group ? `tv_${slot.group}` : 'tv', groupLabel: slot.group === 'film' ? '🎬 Το βίντεο του παιχνιδιού' : slot.group === 'preshow' ? '🎬 Πριν την εκπομπή (πριν τη βραδιά)' : slot.group === 'stinger' ? 'Βίντεο TV · Σήματα' : slot.group === 'show' ? 'Βίντεο TV · Εκπομπή' : 'Βίντεο TV', label: slot.label, filename: fixed?.file || slot.file || `${slot.id}.mp4`, need: fixed?.need || (slot.group === 'film' ? 'recommended' : 'optional'), surfaces: slot.surfaces || ['tv'], where: fixed?.where || slot.where, url: ov[slot.id] || '', kind: 'video', fix: 'site', aliases: VIDEO_ALIASES[slot.id] || [] });
  }

  // 3 · Ανά mode
  for (const mode of MEDIA_MODES) {
    const saved = ov.modeMedia?.[mode.id] || {};
    const group = `mode:${mode.id}`;
    // 15.3.0 · ίδια ονόματα με το Admin → Περιεχόμενο: οι πρώην modes είναι ήπειροι της Ταινίας
    const CONT_NO = { classic: 1, arrest_heist: 2, lockdown: 3, marathon_4h: 4, villa_takeover: 5 };
    const groupLabel = mode.id === 'deal_movie' ? '🎬 DEAL OF TEMPATIONS' : CONT_NO[mode.id] ? `🗺️ Ήπειρος ${CONT_NO[mode.id]} · ${mode.name}` : `${mode.icon || '🎮'} ${mode.name}`;
    const coverSlot = MODE_COVER_SLOTS.find((slot) => slot.modeId === mode.id);
    const defaultCover = DEFAULTS[`modeCover_${mode.id}`] || '';
    const cover = saved.coverCleared ? '' : (saved.cover || ov[`modeCover_${mode.id}`] || (clearedImages ? '' : defaultCover));
    push({ id: `${mode.id}:cover`, group, groupLabel, modeId: mode.id, field: 'cover', label: 'Εξώφυλλο', filename: modeFileName(mode.id, 'cover'), need: 'required', surfaces: ['tablet', 'site', 'forms'], where: 'Κάρτα επιλογής mode στο Tablet· εφεδρική εικόνα σε Site και φόρμα.', url: cover, hasDefault: !!coverSlot && !saved.cover && !ov[`modeCover_${mode.id}`], fix: 'modes', aliases: FILE_ALIASES[`${mode.id}_cover`] || [] });
    push({ id: `${mode.id}:hero`, group, groupLabel, modeId: mode.id, field: 'hero', label: 'Κεντρική εικόνα', filename: modeFileName(mode.id, 'hero'), need: 'required', surfaces: ['site', 'forms', 'tablet', 'tv', 'mobile'], where: 'Κορυφή της σελίδας του mode στο Site, κεφαλίδα φόρμας, Tablet (Νέα βραδιά) και φόντο TV/κινητού όταν η φάση δεν έχει δική της εικόνα.', url: saved.hero || '', fix: 'modes', aliases: FILE_ALIASES[`${mode.id}_hero`] || [] });
    for (const section of MODE_MEDIA_SECTIONS[mode.id] || []) {
      const url = (Array.isArray(saved.sections) ? saved.sections : []).find((item) => item?.id === section.id)?.image || '';
      push({ id: `${mode.id}:section:${section.id}`, group, groupLabel, modeId: mode.id, field: `section:${section.id}`, label: section.group ? section.label : `Φάση · ${section.label}`, filename: modeFileName(mode.id, `section:${section.id}`, section.filename), need: section.need || (section.alt ? 'optional' : 'recommended'), surfaces: section.surfaces || (section.where || section.alt ? ['tv', 'mobile', 'tablet'] : ['tv', 'mobile']), ...(section.kind ? { kind: section.kind } : {}), ...(section.aliases ? { aliases: section.aliases } : {}), where: section.where ? section.where : section.alt ? `Εναλλάσσεται ζωντανά με την εικόνα της φάσης «${(MODE_MEDIA_SECTIONS[mode.id] || []).find((s) => s.id === section.alt)?.label || section.alt}» (TV, κινητό).` : 'TV και κινητά όταν το παιχνίδι φτάνει σε αυτή τη φάση.', url, fix: 'modes' });
    }
    for (let i = 0; i < 6; i += 1) {
      push({ id: `${mode.id}:gallery:${i}`, group, groupLabel, modeId: mode.id, field: `gallery:${i}`, label: `Γκαλερί ${i + 1}/6`, filename: modeFileName(mode.id, `gallery:${i}`), need: 'recommended', surfaces: ['site'], where: 'Γκαλερί στη σελίδα του mode στο Site.', url: saved.gallery?.[i] || '', fix: 'modes', aliases: FILE_ALIASES[`${mode.id}_gallery_${String(i + 1).padStart(2, '0')}`] || [] });
    }
    push({ id: `${mode.id}:trailer`, group, groupLabel, modeId: mode.id, field: 'trailer', label: 'Βίντεο trailer', filename: modeFileName(mode.id, 'trailer'), need: 'optional', surfaces: ['site', 'tablet'], where: 'Σελίδα του mode στο Site και Tablet (Νέα βραδιά).', url: saved.trailer || '', kind: 'video', fix: 'modes', aliases: FILE_ALIASES[`${mode.id}_trailer`] || [] });
    push({ id: `${mode.id}:intro`, group, groupLabel, modeId: mode.id, field: 'intro', label: 'Εισαγωγή βίντεο TV', filename: modeFileName(mode.id, 'intro'), need: 'optional', surfaces: ['tv'], where: 'Παίζει στην TV στην αρχή κάθε παρτίδας αυτού του mode (αλλιώς το γενικό intro).', url: saved.intro || '', kind: 'video', fix: 'modes', aliases: FILE_ALIASES[`${mode.id}_intro`] || [] });
  }

  // 3β · 13.4.1 · Γκαλερί Site με αριθμημένες θέσεις (heist_01–12, pajama_01–12): μπαίνουν μόνες τους με
  // Αυτόματη σύνδεση και 📦 Εισαγωγή πακέτου. Η θέση N = η N-οστή φωτογραφία της γκαλερί.
  for (const g of SITE_GALLERY_SLOTS) {
    const list = Array.isArray(ov[g.galleryId]) ? ov[g.galleryId] : [];
    for (let i = 0; i < g.count; i += 1) {
      const n = String(i + 1).padStart(2, '0');
      push({ id: `${g.galleryId}:${i}`, group: 'site_gallery', groupLabel: '🖼️ Γκαλερί Site', galleryId: g.galleryId, galleryIndex: i, label: `${g.label} ${i + 1}/${g.count}`, filename: `${g.prefix}_${n}.jpg`, need: 'optional', surfaces: g.surfaces, where: g.where, url: typeof list[i] === 'string' ? list[i] : '', fix: 'galleries' });
    }
  }

  // 4 · Βιβλιοθήκη σκηνών
  for (const scene of SCENES) {
    const live = isLiveScene(scene);
    push({ id: `scene:${scene.id}`, group: 'scenes', groupLabel: 'Βιβλιοθήκη σκηνών', sceneGroup: SCENE_GROUPS[scene.group] || scene.group, label: scene.label, filename: scene.filename, need: live ? 'optional' : 'inactive', surfaces: live ? ['tv', 'mobile'] : [], where: live ? (scene.id.startsWith('ah_') ? 'Σύλληψη & Ληστεία: TV και κινητά τη στιγμή της ποινής αυτού του σταδίου.' : 'Κλασική: TV και κινητά όταν η παίκτρια πέφτει σε αυτό το τετράγωνο.') : 'Δεν εμφανίζεται ακόμα πουθενά στο παιχνίδι — δεν χρειάζεται να ανέβει.', url: ov.sceneLibrary?.[scene.id] || '', fix: 'scenes' });
  }

  // 5 · Ήχοι
  for (const slot of GAME_SOUND_SLOTS) {
    push({ id: `sound:${slot.id}`, builtinSound: true, group: 'sounds', groupLabel: 'Ήχοι παιχνιδιού', label: slot.label, filename: `sound_${slot.id.replace('.', '_')}.mp3`, need: 'optional', surfaces: /^(tv|studio|dj|music)\./.test(slot.id) ? ['tv'] : ['tablet', 'mobile'], where: `${slot.where}. Χωρίς αρχείο παίζει ο ενσωματωμένος ήχος.`, url: ov.gameSounds?.[slot.id] || '', kind: 'audio', fix: 'site' });
  }
  // 15.4.0 · ελαφρύ app: μόνο τα βίντεο του PDF χρειάζονται
  // 15.8.0 · ΜΟΝΟ ό,τι εμφανίζεται πραγματικά: ένα παιχνίδι (η Ταινία). Οι θέσεις που δεν φαίνονται πουθενά δεν
  // εμφανίζονται καν στη λίστα· και «χρειάζεται» λέμε μόνο όσα δεν έχουν 3D/ενσωματωμένη εναλλακτική.
  for(const slot of towerSlots)for(const tv of [false,true]){
    const key=slot.id+(tv?'_tv':'');
    const url=(ov.modeMedia?.deal_movie?.sections||[]).find(x=>x.id===key)?.image||'';
    push({id:'deal_movie:section:'+key,group:'tower',groupLabel:'Black Tower',modeId:'deal_movie',field:'section:'+key,label:slot.title+' · '+(tv?'TV':'Κινητό & Tablet'),filename:key+'.jpg',need:'optional',surfaces:tv?['tv']:['tablet','mobile'],where:'Black Tower · '+slot.id,url,fix:'modes'});
  }
  for(const slot of catalog(ov))for(const tv of [false,true]){
    const key=slot.id+(tv?'_tv':'');
    const url=(ov.modeMedia?.deal_movie?.sections||[]).find(x=>x.id===key)?.image||'';
    push({id:'deal_movie:section:'+key,group:'xp_'+slot.group,groupLabel:slot.label,modeId:'deal_movie',field:'section:'+key,label:slot.title+' · '+(tv?'TV':'Κινητό & Tablet'),filename:key+'.jpg',need:'optional',surfaces:tv?['tv']:['tablet','mobile'],where:slot.label+' · '+slot.id,url,fix:'modes'});
  }
  return out.map((e) => {
    const isVideo = e.kind === 'video' || /\.(mp4|mov|m4v|webm)$/i.test(e.filename || '');
    if (!isVideo) return realNeed(e);
    const sectionId = e.field?.startsWith('section:') ? e.field.slice(8) : null;
    if (sectionId && MOVIE_VIDEO_ALLOWED.has(sectionId)) return e;
    return { ...e, need: 'inactive', status: e.url ? 'ok' : 'inactive', where: LIGHT_NOTE };
  }).filter((e) => e.need !== 'inactive');
}

// Τι χρειάζεται ΠΡΑΓΜΑΤΙΚΑ (15.8.0). Οι πρώην modes ζουν μόνο ως ήπειροι της Ταινίας: οι φάσεις/σκηνές τους
// δεν εμφανίζονται πουθενά, ενώ εξώφυλλο/κεντρική/γκαλερί είναι μόνο εφεδρικές εικόνες (μοντάζ, Site).
// 31.6.0 · tt_ = οι 32 φωτογραφίες Ομαδικών & Μυστικού Κουτιού μετρούν στα «Λείπουν».
// 32.6.0 · gx_ = οι 70 φωτογραφίες των νέων του Release 2.0 & 3.0 μετρούν στα «Λείπουν».
const MOVIE_ESSENTIAL = /^(hero|card|phone|tt|gx|sa)_|^(transition|standby|night|finale|chair|tod|beerpong|guess|dond|wheel|mandatory|warrant)$/;
// 32.7.0 · θέσεις που δεν τις δείχνει καμία οθόνη του παιχνιδιού (δεν ζητούν φωτογραφία)
const MOVIE_NOT_SHOWN = new Set(['bg_tv_previously_on']); // 26.0.0 · καμία οθόνη δεν το δείχνει (η μετάβαση δείχνει τον 3D χάρτη) → ό,τι ανέβει πάει στην Αναμονή // 32.9.5 · το invite_poster_bg είναι πια το φόντο της VIP πρόσκλησης
const LEGACY_FIXED = new Set(['heistNight', 'extraHeistRoom', 'photoHeistNight', 'photoGame', 'photoSlippers', 'banner']);
// 25.0.3 · Κανόνας Α: ΧΡΕΙΑΖΕΤΑΙ κάθε θέση που φαίνεται σε κάποια οθόνη (μετρά στα «Λείπουν»)·
// ό,τι δεν φαίνεται πουθενά = «Δεν χρειάζεται» και βγαίνει από το Admin. Καμία φωτογραφία δεν σβήνεται.
function shownNeed(e) {
  if (e.group === 'scenes') return 'inactive';
  if (LEGACY_FIXED.has(e.id) && e.id !== 'banner') return 'inactive'; // παλιό Site / παλιές φόρμες: δεν φαίνονται πια
  if (e.modeId && e.modeId !== 'deal_movie') {
    if (e.modeId === 'pedi_glam' && !e.url) return 'inactive';
    if (e.field?.startsWith('section:')) return 'inactive';
    return 'required'; // εξώφυλλο / κεντρική / γκαλερί: μοντάζ & Site
  }
  if (e.modeId === 'deal_movie' && e.field?.startsWith('section:') && MOVIE_NOT_SHOWN.has(e.field.slice(8))) return 'inactive';
  return e.need === 'inactive' ? 'inactive' : 'required';
}
function realNeed(e) {
  return { ...e, need: shownNeed(e) };
}

// Ό,τι λείπει και ΧΡΕΙΑΖΕΤΑΙ (υποχρεωτικό ή προτεινόμενο), ή αρχείο που σβήστηκε.
// 27.0.1 · οι ήχοι ΔΕΝ μετράνε ποτέ στα «Λείπουν» (μένουν στον Χάρτη για ανέβασμα)
export const isSoundEntry = (e) => e?.group === 'sounds' || e?.kind === 'audio' || !!e?.builtinSound;
export const needsAttention = (entry) => !isSoundEntry(entry) && (entry.status === 'broken' || (entry.status === 'missing' && (entry.need === 'required' || entry.need === 'recommended')));

export function manifestSummary(entries) {
  const live = entries.filter((e) => e.need !== 'inactive' && !isSoundEntry(e)); // 27.0.1 · χωρίς ήχους
  return {
    total: live.length,
    ok: live.filter((e) => e.status === 'ok').length,
    defaults: live.filter((e) => e.status === 'default').length,
    missingRequired: live.filter((e) => e.status === 'missing' && e.need === 'required').length,
    missingRecommended: live.filter((e) => e.status === 'missing' && e.need === 'recommended').length,
    missingOptional: live.filter((e) => e.status === 'missing' && e.need === 'optional').length,
    broken: live.filter((e) => e.status === 'broken').length,
    attention: live.filter(needsAttention).length,
  };
}

// Το αρχείο TXT: όλα τα ονόματα αρχείων, ομαδοποιημένα, με το πού εμφανίζεται και την κατάσταση.
export function manifestText(entries, { cardStats = [], date = new Date() } = {}) {
  const sum = manifestSummary(entries);
  const lines = [];
  const rule = '='.repeat(72);
  lines.push('DEAL OF TEMPATIONS — ΟΛΑ ΤΑ ΑΡΧΕΙΑ MEDIA (ΦΩΤΟΓΡΑΦΙΕΣ, ΒΙΝΤΕΟ, ΗΧΟΙ)');
  lines.push(`Ημερομηνία: ${date.toLocaleString('el-GR')}`);
  lines.push(rule);
  lines.push('ΠΩΣ ΤΟ ΧΡΗΣΙΜΟΠΟΙΕΙΣ');
  lines.push('1. Δώσε σε κάθε αρχείο ΑΚΡΙΒΩΣ το όνομα της λίστας (μικρά/κεφαλαία δεν πειράζουν).');
  lines.push('   Εικόνες: .jpg / .png / .webp — Βίντεο: .mp4 (ή .mov / .webm) — Ήχοι: .mp3.');
  lines.push('   Η κατάληξη μπορεί να διαφέρει (π.χ. classic_hero.png αντί για .jpg).');
  lines.push('2. Admin → Περιεχόμενο → «🧭 Φωτογραφίες · όλες οι θέσεις» → ανέβασε όλα τα αρχεία μαζί στα 🗂️ Αρχεία.');
  lines.push('3. Στην ίδια σελίδα πάτα «🔗 Αυτόματη σύνδεση»: όλα μπαίνουν μόνα τους στη θέση τους.');
  lines.push('   Ή: πάτα «Ανέβασμα» δίπλα σε μια θέση για να μπει ένα αρχείο κατευθείαν εκεί.');
  lines.push('');
  lines.push(`ΣΥΝΟΛΟ (χωρίς τους ήχους): ${sum.total} θέσεις = ✓ ${sum.ok} ανεβασμένες + ◐ ${sum.defaults} με ενσωματωμένη εικόνα + ✕ ${sum.missingRequired + sum.missingRecommended + sum.missingOptional} λείπουν + ⚠ ${sum.broken} σβησμένες`);
  lines.push(`ΛΕΙΠΟΥΝ: ${sum.missingRequired} υποχρεωτικές · ${sum.missingRecommended} προτεινόμενες · ${sum.missingOptional} προαιρετικές · ⚠ ${sum.broken} σβησμένες`);
  lines.push(rule);
  const groups = [];
  for (const e of entries) if (!groups.some((g) => g.id === e.group)) groups.push({ id: e.group, label: e.groupLabel });
  for (const g of groups) {
    const items = entries.filter((e) => e.group === g.id);
    lines.push('');
    lines.push(`■ ${g.label.toUpperCase()}`);
    lines.push('-'.repeat(72));
    if (g.id === 'scenes') {
      const live = items.filter((e) => e.need !== 'inactive');
      const inactive = items.filter((e) => e.need === 'inactive');
      lines.push(`  Εμφανίζονται στο παιχνίδι (${live.length}):`);
      for (const e of live) lines.push(`  [${e.status === 'ok' ? 'x' : ' '}] ${e.filename.padEnd(44)} ${e.where}`);
      lines.push('');
      lines.push(`  ΔΕΝ εμφανίζονται ακόμα πουθενά — ΔΕΝ χρειάζεται να ανέβουν (${inactive.length}):`);
      for (const e of inactive) lines.push(`      ${e.filename}`);
      continue;
    }
    for (const e of items) {
      const mark = e.status === 'ok' ? 'x' : e.status === 'default' ? '~' : e.status === 'broken' ? '!' : ' ';
      lines.push(`  [${mark}] ${e.filename.padEnd(44)} ${NEED_LABELS[e.need]}`);
      lines.push(`      ${e.label} → ${e.surfaces.map((s) => SURFACE_LABELS[s].replace(/^\S+\s/, '')).join(', ')}`);
      lines.push(`      ${e.where}`);
    }
  }
  if (cardStats.length) {
    lines.push('');
    lines.push('■ ΕΙΚΟΝΕΣ ΚΑΡΤΩΝ (ΠΡΟΑΙΡΕΤΙΚΕΣ)');
    lines.push('-'.repeat(72));
    lines.push('  Ανεβαίνουν ΑΠΕΥΘΕΙΑΣ σε κάθε κάρτα: Admin → Κάρτες & περιεχόμενο. Δεν χρειάζονται συγκεκριμένο όνομα.');
    lines.push('  Χωρίς εικόνα, η κάρτα δείχνει το εικονίδιό της.');
    for (const c of cardStats) lines.push(`  ${`${c.withImage}/${c.total}`.padStart(7)}  ${c.label}  → ${c.surfaces}`);
  }
  lines.push('');
  lines.push(rule);
  lines.push('[x] ανέβηκε   [~] δείχνει ενσωματωμένη εικόνα (λειτουργεί, μπορείς να την αλλάξεις)   [!] το αρχείο σβήστηκε   [ ] λείπει');
  return lines.join('\n');
}
