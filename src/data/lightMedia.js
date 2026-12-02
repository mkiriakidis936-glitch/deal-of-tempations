// 15.4.0 · Ελαφρύ game-app (PDF «Version 15», σελ. 4, 7–9, 12): βίντεο ΜΟΝΟ εκεί που δίνει παλμό.
// Επιτρέπονται: Είσοδος/Previously On (άλματα χάρτη, άνοιγμα), νυχτερινή μετάβαση, και τα 3 κλιπ του Deal or No Deal.
// Όλα τα άλλα βίντεο ΔΕΝ φορτώνονται ούτε παίζουν στο app (TV, Tablet, κινητά, Site). Η ταινία & το PRE-MOVIE
// παίζουν ΜΟΝΟ στη σελίδα /movie (τα διαβάζει ο server απευθείας από τις ρυθμίσεις, όχι από εδώ).
export const MOVIE_VIDEO_ALLOWED = new Set([
  'vid_previously', 'vid_opening', 'vid_night',
  'vid_jump_classic', 'vid_jump_arrest_heist', 'vid_jump_lockdown', 'vid_jump_marathon_4h', 'vid_jump_villa_takeover',
  'vid_dond_intro', 'vid_dond_final', 'vid_dond_award',
]);
// Βίντεο που μένουν ΜΟΝΟ για το link /movie (στο Media δείχνονται με αυτή την ένδειξη).
export const MOVIE_LINK_ONLY = new Set(['gameMovieVideo', 'preMovieVideo']);
export const LIGHT_NOTE = 'Δεν φορτώνεται στο παιχνίδι από την 15.4.0 (ελαφρύτερο app, PDF Version 15).';
