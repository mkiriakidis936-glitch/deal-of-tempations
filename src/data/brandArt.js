import { setExtraPhotos } from '@/lib/extraPhotos';
import { setPronounce } from '@/lib/pronounce'; // 25.1.0
import { setTextFixes } from '@/lib/textFixes'; // 25.1.0
import { setPhotoShow } from '@/lib/photoShow';
import { setCinema } from '@/cinema/config';
import { setEscapeRooms, setEscapeLinks } from '@/escape/store'; // 22.0.0 · 22.1.0
import { setComments } from '@/lib/commentator'; // 24.0.0
import { isVideoUrl } from '@/lib/mediaKind';
import { PHOTO_SPOT_IDS, MODE_COVER_IDS } from '@/data/mediaSlotIds'; // 32.9.3 · όχι οι ετικέτες του Admin στο Site
import { MEDIA_MODE_IDS } from '@/data/mediaModeIds'; // 32.9.0 · όχι όλο το modeRegistry (θα κατέβαινε το περιεχόμενο του παιχνιδιού σε κάθε σελίδα)
import { setGameSounds } from '@/lib/gameSounds';
import { withSeason, setSummerArt, setSeasonNow, seasonOf } from '@/lib/season'; // 23.3.0 · Summer Edition · 24.0.1
import { publishSettings } from '@/lib/settingsBus'; // 25.0.0 · DEAL, Επιλογή κάρτας, World, Βραδιά, 24.0.0 χωρίς να φορτώνονται σε κάθε σελίδα

const BASE = '/assets/';

export const MEDIA_FOCAL_POINTS = {};
// Βιβλιοθήκη σκηνών: { [sceneId]: url } (βλ. data/sceneLibrary.js)
export const SCENE_MEDIA = {};
// 16.3.0 · Δοκιμασίες που ο Admin επιβεβαίωσε ότι η (νέα) φωτογραφία τους δείχνει σωστά την ποινή (Admin → Φωτογραφίες & βίντεο)
export const TRIAL_PHOTO_OK = new Set();

export const ART = {
  emblem: '/icons/icon-512.png',
  poster: `${BASE}a6f4b0278_l5k9kkl5k9kkl5k9.jpeg`,
  group: `${BASE}6699d79d8_i94p4ai94p4ai94j.jpeg`,
  scene: `${BASE}f73b71f5b_os4kmvos4kmvos4k.jpeg`,
  vault: `${BASE}8da1bee92_o8278mo8278mo827.jpeg`,
  slipper: `${BASE}f01a06ccc_k79v6qk79v6qk79v.jpeg`,
  party1: `${BASE}277f6be9f_udycmzudycmzudyc.jpeg`,
  party2: `${BASE}6a2c4ef78_28nlwv28nlwv28nl.jpeg`,
  photoGame: `${BASE}0d6206d2a_82fecb6c2_Gemini_Generated_Image_mcx255mcx255mcx2.jpeg`,
  photoSlippers: `${BASE}d93c887c9_e6cfd0151_Gemini_Generated_Image_4r1hj54r1hj54r1h.jpeg`,
  photoPediGlam: `${BASE}1ef972214_4a4d9d959_Gemini_Generated_Image_ryxfyxryxfyxryxf.jpeg`,
  photoHeistRoom: `${BASE}b69ab6678_19b98c43c_Gemini_Generated_Image_hrqtvohrqtvohrqt.jpeg`,
  photoHeistNight: `${BASE}ce9621f6f_2fbd3f250_Gemini_Generated_Image_dhdjofdhdjofdhdj.jpeg`,
  heistNight: `${BASE}ce9621f6f_2fbd3f250_Gemini_Generated_Image_dhdjofdhdjofdhdj.jpeg`,
  heist1: `${BASE}06eace33a_heist-h1.jpeg`,
  heist2: `${BASE}64110af4d_heist-h2.jpeg`,
  heist3: `${BASE}b55b10975_heist-h3.jpeg`,
  heist4: `${BASE}99b007a47_heist-h4.jpeg`,
  heist5: `${BASE}36d89c813_heist-h5.jpeg`,
  heist6: `${BASE}51f4df360_heist-h6.jpeg`,
  heist7: `${BASE}ccd85b58d_heist-h7.jpeg`,
  heist8: `${BASE}e012b807a_heist-h8.jpeg`,
  heist9: `${BASE}64ab52272_heist-h9.jpeg`,
  heist10: `${BASE}c0901d88c_heist-h10.jpeg`,
  banner: '/assets/059bca0c5_Gemini_Generated_Image_hmy5gghmy5gghmy5.jpeg',
  logo: '/brand/logo-full.jpg',
  invitationBg: '/assets/38a7c85ef_DealofTemptation2.jpeg',
  invitation: '',
  extraHeistRoom: '',
  extraPediGlam: '',
  wallpaperPhone: '',
  wallpaperTablet: '',
  wallpaperTv: `${BASE}8da1bee92_o8278mo8278mo827.jpeg`,
  patternSeamless: '',
};

export const MODE_COVERS = {
  modeCover_classic: ART.poster,
  modeCover_marathon: ART.heistNight,
  modeCover_arrest_heist: ART.photoHeistRoom,
  modeCover_pajama: ART.party1,
  modeCover_pedi_extended: ART.photoPediGlam,
  modeCover_lockdown: ART.vault,
  modeCover_pedi_glam: ART.extraPediGlam || ART.photoPediGlam,
  modeCover_marathon_4h: ART.heist3,
  modeCover_villa_takeover: ART.group,
  modeCover_deal_movie: ART.poster,
};

// Ανεξάρτητη φωτογραφική ταυτότητα για καθένα από τα τέσσερα νέα Modes.
const MODE_MEDIA_DEFAULTS = {
  marathon_4h: {
    hero: ART.heist5,
    gallery: [ART.heist1, ART.heist3, ART.heist5, ART.heist7, ART.heist8, ART.heist10],
  },
};

export const MODE_MEDIA = Object.fromEntries(MEDIA_MODE_IDS.map((id) => [id, {
  hero: MODE_MEDIA_DEFAULTS[id]?.hero || '', cover: MODE_COVERS[`modeCover_${id}`] || '', sections: [], gallery: [...(MODE_MEDIA_DEFAULTS[id]?.gallery || [])], cards: [], trailer: '', intro: '',
}]));

export const PHOTO = {
  siteHero: '',
  siteHero2: '', // 32.9.5
  siteTrailer: ART.poster,
  tv: '',
  promo: ART.poster,
  invitation: ART.invitation,
  pajama: '',
};

// Τα βίντεο είναι προαιρετικά. Δεν υπάρχει πλέον υποχρεωτικό/προεπιλεγμένο βίντεο.
export const FILM = { agent: '', welcomeVideo: '', countdownVideo: '', gameIntroVideo: '' };
const SHOW_VIDEO_IDS = ['preMovieVideo', 'preIntroTitle', 'preHandcuffs', 'preHeelsOff', 'preTiedChairs', 'gameMovieVideo', 'showOpenVideo', 'meetCastVideo', 'breakOutVideo', 'breakBackVideo', 'breakLoopVideo', 'recapVideo', 'winnerRevealVideo',
  'stinger_arrest', 'stinger_wanted', 'stinger_loot', 'stinger_raid', 'stinger_decibel', 'stinger_verdict', 'stinger_immunity', 'stinger_wheel', 'stinger_freeze', 'stinger_lockdownDone'];
for (const id of SHOW_VIDEO_IDS) FILM[id] = '';
for (const id of PHOTO_SPOT_IDS) FILM[id] = '';

export const SITE_VIDEOS = [];
// Πού εμφανίζεται κάθε επιπλέον βίντεο: 'site' (αρχική) ή id ενός mode. Χωρίς τιμή = αρχική Site.
export const VIDEO_PLACEMENTS = {};
export const videosFor = (placement) => SITE_VIDEOS.filter((url) => (VIDEO_PLACEMENTS[url] || 'site') === placement); // επιπλέον βίντεο για το /site (Admin → Φωτογραφίες & Βίντεο)
// Οι προεπιλεγμένες gallery εικόνες είναι ξεχωριστές από τις 12 αριθμημένες εικόνες κάθε gallery.
export const PAJAMA_PHOTOS = [ART.photoSlippers, ART.photoGame];
export const HEIST_PHOTOS = [ART.photoHeistNight];

// Αντίγραφο των αρχικών τιμών (πριν εφαρμοστούν οι αλλαγές από το Admin)
export const DEFAULTS = { ...ART, ...PHOTO, ...FILM, ...MODE_COVERS, heistPhotos: [], pajamaPhotos: [], siteVideos: [] };

// Καλείται μία φορά στην εκκίνηση (src/lib/media.js), ΠΡΙΝ φορτωθεί η εφαρμογή.
// Αλλάζει τα αντικείμενα επιτόπου, ώστε να τα δουν όλα τα components.
export function applyMediaOverrides(o = {}) {
  setSummerArt(o?.summer); // 24.0.1 · για το site
  setSeasonNow(seasonOf(o || {})); // 26.0.0 · ☀️ Admin
  setPronounce(o?.pronounce); // 25.1.0 · προφορά ονομάτων (φωνή TV)
  setTextFixes(o?.textFixes); // 25.1.0 · εγκεκριμένες διορθώσεις ορθογραφίας
  setExtraPhotos(o?.extraPhotos); // 25.0.3 · κάθε ανεβασμένη φωτογραφία φαίνεται (Αναμονή)
  o = withSeason(o || {}); // 23.3.0 · το καλοκαίρι οι καλοκαιρινές φωτογραφίες (όπου υπάρχουν) πάνω από τις κανονικές
  setPhotoShow({towerText:o.towerText}); // 28.0.0 · τα εφέ του Photo Studio αφαιρέθηκαν
  setCinema(o.cinema); // 20.0.0 · Cinematic Settings
  setEscapeRooms(o.escapeRooms); // 22.0.0 · The Escape Experience
  setEscapeLinks(o.escapeLinks); // 22.1.0 · Σύνδεση Escape με το DEAL
  setComments(o.comments); // 24.0.0 · ατάκες Σχολιαστή
  publishSettings(o); // 25.0.0 · dealPlus, cardPick, world, night, v24
  for (const key of Object.keys(MEDIA_FOCAL_POINTS)) delete MEDIA_FOCAL_POINTS[key];
  Object.assign(MEDIA_FOCAL_POINTS, o.libraryFocalPoints && typeof o.libraryFocalPoints === 'object' ? o.libraryFocalPoints : {});
  TRIAL_PHOTO_OK.clear();
  if (Array.isArray(o.trialPhotoOk)) o.trialPhotoOk.forEach((id) => typeof id === 'string' && TRIAL_PHOTO_OK.add(id));
  for (const key of Object.keys(SCENE_MEDIA)) delete SCENE_MEDIA[key];
  if (o.sceneLibrary && typeof o.sceneLibrary === 'object' && !(o.clearAllPhotos || o.clearAllMedia)) {
    for (const [id, url] of Object.entries(o.sceneLibrary)) if (typeof url === 'string' && url) SCENE_MEDIA[id] = url;
  }
  const str = (v) => (typeof v === 'string' && v ? v : null);
  const isVideo = isVideoUrl;
  const clearPhotos = !!(o.clearAllPhotos || o.clearAllMedia);
  const emptySlots = Array.isArray(o.emptySlots) ? o.emptySlots : [];

  for (const k of Object.keys(ART)) ART[k] = str(o[k]) || (clearPhotos ? '' : DEFAULTS[k]);

  const emptyModeCovers = Array.isArray(o.emptyModeCovers) ? o.emptyModeCovers : [];
  for (const id of MODE_COVER_IDS) MODE_COVERS[id] = emptyModeCovers.includes(id) ? '' : (str(o[id]) || (clearPhotos ? '' : DEFAULTS[id]));

  const modeMediaOverrides = o.modeMedia && typeof o.modeMedia === 'object' ? o.modeMedia : {};
  for (const id of MEDIA_MODE_IDS) {
    const saved = modeMediaOverrides[id] && typeof modeMediaOverrides[id] === 'object' ? modeMediaOverrides[id] : {};
    const coverId = `modeCover_${id}`;
    const cover = saved.coverCleared === true ? '' : (str(saved.cover) || str(o[coverId]) || (clearPhotos ? '' : DEFAULTS[coverId]));
    MODE_MEDIA[id] = {
      hero: str(saved.hero) || (clearPhotos ? '' : MODE_MEDIA_DEFAULTS[id]?.hero || ''),
      cover,
      sections: Array.isArray(saved.sections) ? saved.sections : [],
      gallery: Array.isArray(saved.gallery) ? Array.from({ length: 6 }, (_, index) => str(saved.gallery[index]) || '') : Array.from({ length: 6 }, (_, index) => (clearPhotos ? '' : MODE_MEDIA_DEFAULTS[id]?.gallery?.[index] || '')),
      cards: Array.isArray(saved.cards) ? saved.cards : [],
      trailer: str(saved.trailer) || '',
      intro: str(saved.intro) || '',
    };
    MODE_COVERS[coverId] = cover;
  }

  // Κάθε ένα από τα έξι σημεία δέχεται είτε φωτογραφία είτε βίντεο, ή παραμένει κενό.
  // Το «διαγραφή όλων των βίντεο» αδειάζει τα σημεία, αλλά ένα βίντεο που ανεβαίνει ΜΕΤΑ τη διαγραφή
  // πρέπει να εμφανίζεται κανονικά (πριν, η σημαία clearAllVideos το απέκρυπτε για πάντα).
  FILM.agent = str(o.agent) || '';
  FILM.welcomeVideo = str(o.welcomeVideo) || '';
  FILM.countdownVideo = str(o.countdownVideo) || '';
  FILM.gameIntroVideo = str(o.gameIntroVideo) || '';
  for (const id of SHOW_VIDEO_IDS) FILM[id] = str(o[id]) || '';
  for (const id of PHOTO_SPOT_IDS) {
    const value = str(o[id]);
    if (emptySlots.includes(id)) {
      PHOTO[id] = '';
      FILM[id] = '';
    } else if (value && isVideo(value)) {
      PHOTO[id] = '';
      FILM[id] = value;
    } else if (value) {
      PHOTO[id] = value;
      FILM[id] = '';
    } else {
      PHOTO[id] = clearPhotos ? '' : DEFAULTS[id];
      FILM[id] = '';
    }
  }

  const setList = (arr, v, def) => arr.splice(0, arr.length, ...(Array.isArray(v) ? v.filter(str) : def));
  const heistGallery = Array.isArray(o.heistPhotos) ? o.heistPhotos.filter(str) : [];
  const pajamaGallery = Array.isArray(o.pajamaPhotos) ? o.pajamaPhotos.filter(str) : [];
  HEIST_PHOTOS.splice(0, HEIST_PHOTOS.length, ...[ART.photoHeistNight, ...heistGallery].filter(str));
  PAJAMA_PHOTOS.splice(0, PAJAMA_PHOTOS.length, ...[ART.photoSlippers, ART.photoGame, ...pajamaGallery].filter(str));
  setList(SITE_VIDEOS, o.siteVideos, []);
  setGameSounds(o.gameSounds);
  for (const key of Object.keys(VIDEO_PLACEMENTS)) delete VIDEO_PLACEMENTS[key];
  if (o.videoPlacements && typeof o.videoPlacements === 'object') Object.assign(VIDEO_PLACEMENTS, o.videoPlacements);
  // 15.4.0 · Ελαφρύ app (PDF Version 15): κανένα βίντεο σόου/TV/pre-show/ταινίας και κανένα trailer/intro mode
  // δεν φορτώνεται στο παιχνίδι ή στο Site.
  for (const id of ['welcomeVideo', 'countdownVideo', 'gameIntroVideo', ...SHOW_VIDEO_IDS]) FILM[id] = '';
  for (const m of Object.values(MODE_MEDIA)) { m.trailer = ''; m.intro = ''; }
  SITE_VIDEOS.splice(0, SITE_VIDEOS.length);
}
