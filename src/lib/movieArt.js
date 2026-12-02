import { MODE_MEDIA } from '@/data/brandArt';
import { CONT_SLUG, TRIAL_MECH, CARD_ART, NAIL_ART, TRIAL_VIDEO, CARD_VIDEO, actArtId } from '@/data/modes/movieMedia';

// Η ΤΑΙΝΙΑ: διαβάζει τις θέσεις media του mode deal_movie (Admin → Χάρτης media). Κενό = δεν έχει ανέβει.
export const movieArt = (id) => (id ? MODE_MEDIA.deal_movie?.sections?.find((s) => s.id === id)?.image || '' : '');
export const firstArt = (...ids) => ids.map(movieArt).find(Boolean) || '';
export const actTvArt = (act) => movieArt(actArtId(act?.title) && `${actArtId(act.title)}_16x9`);
export const actPhoneArt = (act) => movieArt(actArtId(act?.title) && `${actArtId(act.title)}_9x16`);
export const contArt = (kind, continent) => (CONT_SLUG[continent] ? movieArt(`${kind}_${continent}`) : '');
export const trialArt = (trialId, tv = false) => (TRIAL_MECH[trialId] ? movieArt(`mech_${trialId}${tv ? '_tv' : ''}`) : '');
export const cardArt = (cardId, tv = false) => (CARD_ART[cardId] ? movieArt(`cardart_${cardId}${tv ? '_tv' : ''}`) : '');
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
