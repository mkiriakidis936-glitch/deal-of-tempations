import { MODE_MEDIA, TRIAL_PHOTO_OK } from '@/data/brandArt';
import { WHEEL_PHOTO, CONT_SLUG, TRIAL_MECH, TRIAL_TV_FROM_MOBILE, TRIAL_PHOTO_WRONG, CARD_ART, NAIL_ART, TRIAL_VIDEO, CARD_VIDEO, actArtId, MOVIE_MEGA_SECTIONS } from '@/data/modes/movieMedia';
import { MOVIE_VIDEO_ALLOWED } from '@/data/lightMedia';
import { noteHint } from '@/lib/photoFit';
import { photoAlias } from '@/data/modes/v21Media';
import { cardPhotoSlot } from '@/data/modes/cardPhotos';

// Η ΤΑΙΝΙΑ: διαβάζει τις θέσεις media του mode deal_movie (Admin → Χάρτης media). Κενό = δεν έχει ανέβει.
// 15.4.0 · βίντεο που δεν είναι στη λίστα του PDF δεν φορτώνονται ποτέ (ελαφρύ app).
const VIDEO_SLOT_IDS = new Set(MOVIE_MEGA_SECTIONS.filter((s) => s.kind === 'video').map((s) => s.id));
export const movieArt = (id) => {
  if (!id || (VIDEO_SLOT_IDS.has(id) && !MOVIE_VIDEO_ALLOWED.has(id))) return '';
  // 15.15.0 · θυμάται «ποια θέση» είναι το URL → σωστό κάδρο (πόδια/χέρια/φόντο) ακόμη κι αν το αρχείο έχει τυχαίο όνομα
  const own = MODE_MEDIA.deal_movie?.sections?.find((s) => s.id === id)?.image || '';
  if (!own && photoAlias(id)) return movieArt(photoAlias(id)); // δείχνει ήδη ανεβασμένη φωτογραφία
  return noteHint(sizedUrl(own), id);
};
// 32.9.4 · Ελαφριές εκδόσεις: τα κινητά (/play) παίρνουν τη φωτογραφία στα 1080px, TV/Tablet στα 1920px.
// Ο server τη φτιάχνει μία φορά· το Admin βλέπει πάντα το αρχικό αρχείο.
// 33.1.3 · ΚΛΕΙΣΤΟ: οι φωτογραφίες σερβίρονται πάντα από το αρχικό αρχείο (όπως πριν την 32.9.4), για σιγουριά.
// 26.1.0 · ΑΝΟΙΧΤΟ ξανά, με ασφάλεια: κινητά 1080px, TV/Tablet 1920px. Το Admin βλέπει ΠΑΝΤΑ το αρχικό.
// Αν η ελαφριά έκδοση δεν φτιαχτεί, ο server στέλνει μόνος του το αρχικό αρχείο (server/media.js · imageVariant).
const SIZED_W = (() => {
  if (typeof window === 'undefined' || !window.location) return 0;
  const p = window.location.pathname || '';
  if (/^\/admin/.test(p)) return 0;
  if (/^\/(play|pick)/.test(p)) return 1080;
  if (/^\/(tv\d?|host|control)?\/?$/.test(p)) return 1920;
  return 0;
})();
export const sizedUrl = (url) => (SIZED_W && typeof url === 'string' && /^\/media\/[^?#]+\.(jpe?g|png|webp)$/i.test(url) ? `${url}?w=${SIZED_W}` : url);
export const firstArt = (...ids) => ids.map(movieArt).find(Boolean) || '';
// 22.4.0 · Κινητό & Tablet: πρώτα η δική τους φωτογραφία (9:16), αλλιώς της TV. TV: πρώτα η 16:9.
export const phoneArt = (slot) => (slot ? movieArt(slot) || movieArt(`${slot}_tv`) : '');
export const tvArtOf = (slot) => (slot ? movieArt(`${slot}_tv`) || movieArt(slot) : '');
// 22.4.0 · Στάδιο 3 του Ξεκινήματος: ποια φωτογραφία ταιριάζει τώρα (λύσιμο > 1v1 > ίδια νύχια > καρέκλα & hogtie).
export const kickStage3Slot = (s3 = {}) => (s3.freed ? 'v21_start_stage3_untie' : (s3.round || 0) > 0 ? 'v21_start_stage3_1v1' : s3.nails === 'same' ? 'v21_start_stage3_same_nails' : 'v21_start_stage3_chair_hogtie');
export const DG_PHOTO = { roulette: 'v21_d1_command_roulette', hpanel: 'v21_d2_heist_panel', radar: 'v21_d3_night_radar' };
// 22.4.0 · Όταν μία οθόνη έχει πολλές φωτογραφίες (πράξη, ήπειρος, νύχτα) τις δείχνει εναλλάξ — φαίνονται όλες.
export const rotateArt = (list = [], ms = 8000, now = Date.now()) => { const l = [...new Set(list.filter(Boolean))]; return l.length ? l[Math.floor(now / ms) % l.length] : ''; };
export const actTvArt = (act) => movieArt(actArtId(act?.title) && `${actArtId(act.title)}_16x9`);
export const actPhoneArt = (act) => movieArt(actArtId(act?.title) && `${actArtId(act.title)}_9x16`);
// 4.0.0 · Ήπειρος 6 (Φυλακή): χωρίς δικές της θέσεις — δείχνει τη φωτογραφία της Φυλακής που υπάρχει ήδη
// 11.1.0 · η Φυλακή έχει δικό της σετ (hero/card/phone)· αλλιώς το gx_jail
export const contArt = (kind, continent) => (continent === 'max_prison' ? (kind === 'icon' ? movieArt('icon_max_prison') : movieArt(`${kind}_max_prison`) || (kind === 'hero' ? tvArtOf('gx_jail') : phoneArt('gx_jail'))) : CONT_SLUG[continent] ? movieArt(`${kind}_${continent}`) : '');
// 11.7.0 · 🃏 φωτογραφία κάρτας του καταλόγου (Admin → Φωτογραφίες → «🃏 Κάρτες»)· οι «δικές μου» από το Στούντιο: cph_cu_<id>
export const deckPhoto = (deck, id) => {
  if (!id) return '';
  if (String(id).startsWith('cu_') || String(id).startsWith('ck_')) return movieArt(`cph_${id}`);
  if (deck === 'TRIALS' && String(id).startsWith('nc_')) return movieArt(cardPhotoSlot('NEW', String(id).slice(3)));
  return movieArt(cardPhotoSlot(deck, id));
};
const trialArt0 = (trialId, tv = false) => {
  if (!TRIAL_MECH[trialId] || (TRIAL_PHOTO_WRONG.has(trialId) && !TRIAL_PHOTO_OK.has(trialId))) return '';
  if (tv && TRIAL_TV_FROM_MOBILE.has(trialId) && !TRIAL_PHOTO_OK.has(trialId)) return movieArt(`mech_${trialId}`) || movieArt(`mech_${trialId}_tv`);
  return movieArt(`mech_${trialId}${tv ? '_tv' : ''}`) || (tv ? movieArt(`mech_${trialId}`) : '');
};
export const trialArt = (trialId, tv = false) => trialArt0(trialId, tv) || deckPhoto('TRIALS', trialId);
// 16.1.0 · Ποινή τροχού → η ΠΡΑΓΜΑΤΙΚΗ φωτογραφία της (κοπέλες με χειροπέδες/σχοινί/σαγιονάρες), όχι 3D αντικείμενο.
// Μόνο όπου η φωτογραφία δείχνει ΑΚΡΙΒΩΣ αυτό που λέει η ποινή. Αλλιώς καμία φωτογραφία (καλύτερα κενό από λάθος).
const WHEEL_TRIAL = {
  w1_shoeL: 'shoe', w1_shoeR: 'shoe', w1_sockL: 'sock', w1_sockR: 'sock', w1_mask: 'mask', w1_sleepsocks: 'nightsock',
  w2_feet: 'feettie', w2_feettoes: 'toetie', w3_tickle_feet: 'tickle', w3_onefoot: 'onefoot',
  // εμφανίζονται μόνο αφού ο Admin επιβεβαιώσει τη νέα σωστή φωτογραφία (TRIAL_PHOTO_OK)
  w2_cuffs: 'cuffs', w2_hogtie: 'hogtie', w3_bounddance: 'bounddance', w2_tiptoe: 'tiptoe',
};
export const wheelPhoto = (itemId, tv = false) => (WHEEL_PHOTO[itemId] && (tv ? tvArtOf(WHEEL_PHOTO[itemId][0]) : phoneArt(WHEEL_PHOTO[itemId][0]))) /* 25.0.1 · ζεύγος κινητό/TV */ || (WHEEL_TRIAL[itemId] ? trialArt(WHEEL_TRIAL[itemId], tv) : '') || deckPhoto('WHEELS', itemId);
export const cardArt = (cardId, tv = false) => (CARD_ART[cardId] ? movieArt(`cardart_${cardId}${tv ? '_tv' : ''}`) : '') || deckPhoto('MOVIE_CARDS', cardId) || deckPhoto('SPIN_CARDS', cardId);
export const nailArt = (color) => movieArt(NAIL_ART[color] ? NAIL_ART[color] : '');
// 13.4.0 · βίντεο TV για δοκιμασία/κάρτα. Με πολλά ανεβασμένα βίντεο τα εναλλάσσει: η επιλογή βγαίνει από το
// «seed» (η ώρα έναρξης της δοκιμασίας/κάρτας, κοινή σε Tablet/TV/κινητά), άρα όλες οι οθόνες δείχνουν το ίδιο.
// Χωρίς seed: το πρώτο που έχει ανέβει (όπως πριν). Κάρτα χωρίς δικό της βίντεο → «Μοίρασμα κάρτας».
const seedIndex = (seed, n) => {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % n;
};
export const pickVideo = (ids, seed) => {
  const urls = ids.map(movieArt).filter(Boolean);
  if (!urls.length) return '';
  return seed == null || seed === '' ? urls[0] : urls[seedIndex(seed, urls.length)];
};
export const trialVideo = (trialId, seed) => pickVideo((TRIAL_VIDEO[trialId] || []).map(([id]) => id), seed);
export const cardVideo = (cardId, seed) => pickVideo((CARD_VIDEO[cardId] || []).map(([id]) => id), seed) || pickVideo(CARD_VIDEO['*'].map(([id]) => id), seed);
