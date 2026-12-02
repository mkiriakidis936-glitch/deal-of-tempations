// Τα σημεία της εφαρμογής όπου αντιστοιχίζονται φωτογραφίες και βίντεο.
export const SURFACES = [
  { id: 'site', label: 'SITE', description: 'Ιστοσελίδα και δημόσια προωθητική προβολή' },
  { id: 'forms', label: 'FORMS', description: 'Προσκλήσεις και φόρμες συμμετοχής' },
  { id: 'tablet', label: 'TABLET', description: 'Κεντρική οθόνη και επιλογή Mode' },
  { id: 'tv', label: 'TV', description: 'Οθόνη τηλεόρασης και βίντεο έναρξης' },
  { id: 'mobile', label: 'MOBILE', description: 'Εμπειρία παικτών στο /play' },
  { id: 'promo', label: 'PROMO', description: 'Σελίδα /promo' },
];

export const IMAGE_SLOTS = [
  { id: 'emblem', label: 'Έμβλημα', where: 'Λογότυπο: πάνω μπάρα Site, κεφαλίδα φορμών, σελίδα αναμνήσεων', surfaces: ['site', 'forms', 'memories'] },
  { id: 'poster', label: 'Poster', where: 'Εφεδρική εικόνα όταν ένα mode δεν έχει δική του (Site, φόρμες, Promo)', surfaces: ['site', 'forms', 'promo'] },
  { id: 'heistNight', label: 'Heist Night — εικόνα', where: 'Εφεδρική εικόνα του Heist Night στο Site', surfaces: ['site'] },
  { id: 'group', label: 'Παρέα', where: 'Φόντο της τελευταίας ενότητας του Site', surfaces: ['site'] },
  { id: 'scene', label: 'Σκηνή', where: 'δεν χρησιμοποιείται πια', surfaces: ['site'], retired: true },
  { id: 'party1', label: 'Pajama — κεντρική', where: 'δεν χρησιμοποιείται πια', surfaces: ['site'], retired: true },
  { id: 'slipper', label: 'Παντόφλα', where: 'δεν χρησιμοποιείται πια', surfaces: ['site'], retired: true },
  { id: 'party2', label: 'Pajama — νύχτα', where: 'δεν χρησιμοποιείται πια', surfaces: ['site'], retired: true },
  { id: 'vault', label: 'Vault', where: 'δεν χρησιμοποιείται πια', surfaces: ['site'], retired: true },
  { id: 'banner', label: 'Banner Admin', where: 'Banner στο Admin → Στατιστικά', surfaces: ['admin'] },
  { id: 'logo', label: 'Λογότυπο φόρμας', where: '10_logo.jpg — δεν χρησιμοποιείται πια', surfaces: ['forms'], retired: true },
  { id: 'invitationBg', label: 'Φόντο φορμών', where: 'Διακριτικό φόντο πίσω από όλες τις φόρμες και τη VIP πρόσκληση', surfaces: ['forms'] },
  { id: 'photoHeistNight', label: 'Heist gallery — προεπιλεγμένη εικόνα', where: 'Πρώτη εικόνα της γκαλερί Heist στο Site', surfaces: ['site'] },
  { id: 'photoGame', label: 'Pajama gallery — προεπιλεγμένη εικόνα παιχνιδιού', where: 'Εικόνα της γκαλερί Pajama στο Site', surfaces: ['site'] },
  { id: 'photoSlippers', label: 'Pajama gallery — προεπιλεγμένη εικόνα παντόφλας', where: 'Εικόνα της γκαλερί Pajama στο Site', surfaces: ['site'] },
  { id: 'extraHeistRoom', label: 'Κεφαλίδα φόρμας Arrest & Heist', where: 'Πάνω μέρος της φόρμας Arrest & Heist (αλλιώς η κεντρική εικόνα του mode)', surfaces: ['forms'] },
  { id: 'extraPediGlam', label: 'Κεφαλίδα φόρμας Pajama Pedi-Glam', where: 'αποσύρθηκε', surfaces: ['forms'], retired: true },
  { id: 'wallpaperPhone', label: 'Wallpaper κινητού 9:16', where: 'wallpaper_phone_9x16.jpg — φόντο κινητού', surfaces: ['mobile'] },
  { id: 'wallpaperTablet', label: 'Wallpaper tablet 4:3', where: 'wallpaper_tablet_4x3.jpg — φόντο tablet', surfaces: ['tablet'] },
  { id: 'wallpaperTv', label: 'Wallpaper TV 16:9', where: 'wallpaper_tv_16x9.jpg — φόντο TV', surfaces: ['tv'] },
  { id: 'patternSeamless', label: 'Seamless pattern', where: 'pattern_seamless.jpg — επαναλαμβανόμενο μοτίβο', surfaces: ['site'], retired: true },
];

export const PHOTO_SPOTS = [
  { id: 'siteHero', label: 'Site — κεντρικό φόντο', where: '12_siteHero.jpg — φόντο αρχικής σελίδας', surfaces: ['site'] },
  { id: 'siteTrailer', label: 'Site — τρέιλερ', where: 'Αρχική σελίδα, ενότητα τρέιλερ', surfaces: ['site'] },
  { id: 'tv', label: 'TV — οθόνη αναμονής', where: '13_tv.jpg — εικόνα οθόνης αναμονής TV', surfaces: ['tv'] },
  { id: 'promo', label: 'Promo — κεντρική', where: 'Μεγάλη εικόνα (ή βίντεο) στην κορυφή του /promo', surfaces: ['promo'] },
  { id: 'invitation', label: 'Εικόνα VIP πρόσκλησης', where: 'Κεφαλίδα της VIP πρόσκλησης και του teaser', surfaces: ['forms'] },
  { id: 'pajama', label: 'Pajama invitation — φόντο', where: '16_pajama.jpg — φόντο Pajama πρόσκλησης', surfaces: ['forms'], retired: true },
];
export const PHOTO_SPOT_IDS = PHOTO_SPOTS.map((v) => v.id);

export const GALLERIES = [
  { id: 'heistPhotos', label: 'Heist — γκαλερί', where: 'Site: γκαλερί της Αρχικής και του Heist Night (όταν το Arrest Heist δεν έχει δική του)', requiredCount: 0, surfaces: ['site', 'forms'] },
  { id: 'pajamaPhotos', label: 'Pajama — γκαλερί', where: 'Site: γκαλερί της Αρχικής και των Pajama Lockdown, Pajama Heist & Arrest, Villa Takeover (όταν δεν έχουν δική τους)', requiredCount: 0, surfaces: ['site'] },
  { id: 'siteVideos', kind: 'video', label: 'Επιπλέον βίντεο', where: 'Όσα θες. Σε κάθε βίντεο διαλέγεις πού εμφανίζεται: Αρχική Site ή σελίδα συγκεκριμένου mode (Site + Tablet Setup).', surfaces: ['site', 'tablet'] },
];

export const MODE_COVER_SLOTS = [
  { id: 'modeCover_classic', modeId: 'classic', label: 'Κλασικό', filename: 'modeCover_classic.jpg', surfaces: ['tablet', 'forms'] },
  { id: 'modeCover_marathon', modeId: 'marathon', label: 'Mega Marathon', filename: 'modeCover_marathon.jpg', surfaces: ['tablet', 'forms'], retired: true },
  { id: 'modeCover_arrest_heist', modeId: 'arrest_heist', label: 'Arrest & Heist', filename: 'modeCover_arrest_heist.jpg', surfaces: ['tablet', 'forms'] },
  { id: 'modeCover_pajama', modeId: 'pajama', label: 'Pajama Mode', filename: 'modeCover_pajama.jpg', surfaces: ['tablet', 'forms'], retired: true },
  { id: 'modeCover_pedi_extended', modeId: 'pedi_extended', label: 'Pedi-Glam Extended', filename: '', surfaces: ['tablet', 'forms'], retired: true },
  { id: 'modeCover_lockdown', modeId: 'lockdown', label: 'PAJAMA LOCKDOWN 18+', filename: 'cover.jpg', surfaces: ['tablet', 'forms'] },
  { id: 'modeCover_pedi_glam', modeId: 'pedi_glam', label: 'Pajama Pedi-Glam 90′', filename: '', surfaces: ['tablet', 'forms'], retired: true },
  { id: 'modeCover_marathon_4h', modeId: 'marathon_4h', label: 'Pajama Heist & Arrest', filename: '', surfaces: ['tablet', 'forms'] },
  { id: 'modeCover_villa_takeover', modeId: 'villa_takeover', label: 'Villa Takeover 48/72', filename: '', surfaces: ['tablet', 'forms'] },
  { id: 'modeCover_deal_movie', modeId: 'deal_movie', label: 'Deal of Temptation — Η Ταινία', filename: '', surfaces: ['tablet', 'forms'] },
];

// Τα βίντεο έναρξης της τηλεόρασης.
export const VIDEO_SLOTS = [
  // 13.3.0 · Η ολοκληρωμένη ταινία του παιχνιδιού (~3′): μεγάλο player στην Αρχική του Site και ▶ από το Tablet στην TV.
  { id: 'gameMovieVideo', file: 'deal_of_temptation_movie.mp4', label: '🎬 Η ΤΑΙΝΙΑ ΤΟΥ ΠΑΙΧΝΙΔΙΟΥ', where: 'Site: μεγάλο player «Η ταινία του παιχνιδιού» στην Αρχική. TV: παίζει ολόκληρη με ήχο όταν πατήσεις ▶ στο Tablet (🎬 Βίντεο → Άνοιγμα) — π.χ. πριν ξεκινήσει η βραδιά.', surfaces: ['site', 'tv', 'tablet'], group: 'film' },
  // 13.4.0 · Pre-show: η μεγάλη ταινία «PRE-MOVIE» και 4 σύντομα κλιπ πριν ξεκινήσει η βραδιά. Παίζουν μόνο με ▶ από το Tablet (🎬 Βίντεο → Άνοιγμα).
  { id: 'preMovieVideo', file: 'deal_of_temptation_pre_movie.mp4', label: '🎬 PRE-MOVIE (πριν τη βραδιά)', where: 'TV: παίζει ολόκληρη με ήχο όταν πατήσεις ▶ στο Tablet (🎬 Βίντεο → Άνοιγμα), πριν την Ταινία του παιχνιδιού.', surfaces: ['tv', 'tablet'], group: 'preshow' },
  ...[
    ['preIntroTitle', 'pre_intro_title.mp4', 'PRE-SHOW 1 · Τίτλος'],
    ['preHandcuffs', 'pre_handcuffs_behind_back.mp4', 'PRE-SHOW 2 · Χειροπέδες πίσω από την πλάτη'],
    ['preHeelsOff', 'pre_heels_off_flipflops_on.mp4', 'PRE-SHOW 3 · Τακούνια έξω, σαγιονάρες μέσα'],
    ['preTiedChairs', 'pre_four_tied_to_chairs_hands_behind.mp4', 'PRE-SHOW 4 · Τέσσερις στις καρέκλες'],
  ].map(([id, file, label]) => ({ id, file, label, where: 'TV: σύντομο κλιπ πριν τη βραδιά· ▶ από το Tablet (🎬 Βίντεο → Άνοιγμα).', surfaces: ['tv'], group: 'preshow' })),
  { id: 'gameIntroVideo', label: 'INTRO ΠΑΙΧΝΙΔΙΟΥ (όλα τα modes)', where: 'TV — στην αρχή κάθε νέας παρτίδας, πριν από τους κανόνες, όταν το mode δεν έχει δικό του intro (MODE MEDIA CENTER)', surfaces: ['tv'] },
  { id: 'welcomeVideo', label: 'WELCOME VIDEO', where: 'TV — όταν συνδέεται σε ενεργή συνεδρία', surfaces: ['tv'] },
  { id: 'countdownVideo', label: 'COUNTDOWN VIDEO', where: 'TV — αμέσως μετά την εντολή Έναρξη Παιχνιδιού', surfaces: ['tv'] },
  // Εκπομπή: άνοιγμα, διάλειμμα, φινάλε και τα 10 stingers (ονόματα όπως στον φάκελο 12_TV_ΒΙΝΤΕΟ_ΠΑΡΑΓΩΓΗΣ).
  { id: 'showOpenVideo', file: '02_show_open.mp4', label: 'SHOW OPEN', where: 'TV — μετά το Welcome, στο άνοιγμα της βραδιάς', surfaces: ['tv'], group: 'show' },
  { id: 'meetCastVideo', file: '03_meet_the_cast.mp4', label: 'MEET THE CAST', where: 'TV — μετά το Show Open, πριν την αντίστροφη μέτρηση', surfaces: ['tv'], group: 'show' },
  { id: 'breakOutVideo', file: 'break_1_out.mp4', label: 'ΔΙΑΛΕΙΜΜΑ — ΕΞΟΔΟΣ', where: 'TV — όταν το παιχνίδι μπαίνει σε διάλειμμα / Standby', surfaces: ['tv'], group: 'show' },
  { id: 'breakBackVideo', file: 'break_2_back.mp4', label: 'ΔΙΑΛΕΙΜΜΑ — ΕΠΙΣΤΡΟΦΗ', where: 'TV — όταν το παιχνίδι επιστρέφει από διάλειμμα / Standby', surfaces: ['tv'], group: 'show' },
  { id: 'breakLoopVideo', file: 'tv_break_standby_loop.mp4', label: 'ΔΙΑΛΕΙΜΜΑ — LOOP', where: 'TV — φόντο όσο διαρκεί το διάλειμμα / Standby', surfaces: ['tv'], group: 'show' },
  { id: 'recapVideo', file: 'recap_highlights.mp4', label: 'ΦΙΝΑΛΕ — RECAP', where: 'TV — στην αρχή του φινάλε', surfaces: ['tv'], group: 'show' },
  { id: 'winnerRevealVideo', file: 'winner_reveal.mp4', label: 'ΦΙΝΑΛΕ — WINNER REVEAL', where: 'TV — αμέσως πριν φανεί η νικήτρια', surfaces: ['tv'], group: 'show' },
  ...[
    ['arrest', '01_arrest', 'ΣΥΛΛΗΨΗ'], ['wanted', '02_wanted', 'WANTED / ΕΝΤΑΛΜΑ'], ['loot', '03_loot', 'ΛΕΙΑ'], ['raid', '04_police_raid', 'ΕΦΟΔΟΣ ΑΣΤΥΝΟΜΙΑΣ'],
    ['decibel', '05_decibel_alert', 'DECIBEL ALERT'], ['verdict', '06_verdict', 'ΕΤΥΜΗΓΟΡΙΑ'], ['immunity', '07_immunity', 'ΑΣΥΛΙΑ / ΕΛΕΥΘΕΡΙΑ'], ['wheel', '08_wheel', 'ΤΡΟΧΟΣ'],
    ['freeze', '09_freeze', 'FREEZE'], ['lockdownDone', '10_lockdown_complete', 'LOCKDOWN COMPLETE'],
  ].map(([k, f, l]) => ({ id: `stinger_${k}`, file: `stinger_${f}.mp4`, label: `STINGER · ${l}`, where: 'TV — σύντομο βίντεο 2–5″ τη στιγμή του γεγονότος (μετά παίζει κανονικά το παιχνίδι)', surfaces: ['tv'], group: 'stinger' })),
];
// 14.0.0 · «▶ Όλο το pre-show»: η σειρά με την οποία παίζουν στην TV (όσα έχουν αρχείο).
export const PRESHOW_SEQUENCE = ['preIntroTitle', 'preHandcuffs', 'preHeelsOff', 'preTiedChairs', 'preMovieVideo', 'gameMovieVideo'];
// Εναλλακτικά ονόματα που δέχεται η «Αυτόματη σύνδεση» για τα βίντεο TV.
export const VIDEO_ALIASES = { preMovieVideo: ['DEAL OF TEMPATIONS PRE-MOVIE 2.mp4', 'DEAL OF TEMPATIONS PRE-MOVIE.mp4', 'DEAL OF TEMPTATIONS PRE-MOVIE.mp4', 'pre_movie.mp4'], gameMovieVideo: ['DEAL OF TEMPATIONS MOVIE.mp4', 'DEAL OF TEMPTATIONS MOVIE.mp4', 'deal_of_tempations_movie.mp4', 'game_movie.mp4'], welcomeVideo: ['01_welcome_video.mp4'], countdownVideo: ['04_countdown_video.mp4'] };
