// 15.4.0 · Ελαφρύ game-app (PDF «Version 15», σελ. 4, 7–9, 12): βίντεο ΜΟΝΟ εκεί που δίνει παλμό.
// Επιτρέπονται: Είσοδος/Previously On (άλματα χάρτη, άνοιγμα), νυχτερινή μετάβαση, και τα 3 κλιπ του Deal or No Deal.
// Όλα τα άλλα βίντεο ΔΕΝ φορτώνονται ούτε παίζουν στο app (TV, Tablet, κινητά, Site). Η ταινία & το PRE-MOVIE
// παίζουν ΜΟΝΟ στη σελίδα /movie (τα διαβάζει ο server απευθείας από τις ρυθμίσεις, όχι από εδώ).
// 15.8.0 · ΑΚΟΜΑ λιγότερα βίντεο (ζήτημα του χρήστη): μόνο 3 σύντομα κλιπ σε όλο το παιχνίδι.
// Τα άλματα χάρτη, το Previously On και τα υπόλοιπα κλιπ του Deal or No Deal τα κάνει πλέον η 3D σκηνή.
// Κανένα βίντεο πουθενά (ζήτημα του χρήστη): παιχνίδι, Site, /movie. Οι ζωντανές κάμερες δεν είναι βίντεο-αρχεία.
export const VIDEOS_OFF = true;
export const MOVIE_VIDEO_ALLOWED = new Set(VIDEOS_OFF ? [] : ['vid_opening', 'vid_night', 'vid_dond_final']);
// Βίντεο που μένουν ΜΟΝΟ για το link /movie (στο Media δείχνονται με αυτή την ένδειξη).
export const MOVIE_LINK_ONLY = new Set(['gameMovieVideo', 'preMovieVideo']);
export const LIGHT_NOTE = 'Δεν φορτώνεται στο παιχνίδι από την 15.4.0 (ελαφρύτερο app, PDF Version 15).';
