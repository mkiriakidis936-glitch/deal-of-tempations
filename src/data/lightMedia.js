// 15.4.0 · Ελαφρύ game-app (PDF «Version 15», σελ. 4, 7–9, 12): βίντεο ΜΟΝΟ εκεί που δίνει παλμό.
// Επιτρέπονται: Είσοδος/Previously On (άλματα χάρτη, άνοιγμα), νυχτερινή μετάβαση, και τα 3 κλιπ του Deal or No Deal.
// Όλα τα άλλα βίντεο ΔΕΝ φορτώνονται ούτε παίζουν στο app (TV, Tablet, κινητά, Site).
// 15.8.0 · ΑΚΟΜΑ λιγότερα βίντεο (ζήτημα του χρήστη): μόνο 3 σύντομα κλιπ σε όλο το παιχνίδι.
// Τα άλματα χάρτη, το Previously On και τα υπόλοιπα κλιπ του Deal or No Deal τα κάνει πλέον η 3D σκηνή.
// Κανένα βίντεο πουθενά (ζήτημα του χρήστη): παιχνίδι και Site. Οι ζωντανές κάμερες δεν είναι βίντεο-αρχεία.
export const VIDEOS_OFF = true;
// 4.0.0 · 🎬 Βίντεο 4.0: ΜΟΝΟ αυτά τα 10 κλιπ παίζουν (TV, μία φορά τη στιγμή που γίνεται)· όλα τα άλλα βίντεο μένουν κλειστά.
export const R4_VIDEOS = ['vid4_opening', 'vid4_cont_classic', 'vid4_cont_arrest_heist', 'vid4_cont_lockdown', 'vid4_cont_marathon_4h', 'vid4_cont_villa_takeover', 'vid4_cont_max_prison', 'vid4_arena', 'vid4_coronation', 'vid4_standby'];
export const MOVIE_VIDEO_ALLOWED = new Set(VIDEOS_OFF ? R4_VIDEOS : ['vid_opening', 'vid_night', 'vid_dond_final', ...R4_VIDEOS]);
export const LIGHT_NOTE = 'Δεν φορτώνεται στο παιχνίδι από την 15.4.0 (ελαφρύτερο app, PDF Version 15).';
