import {media25} from '../../v25/media.js';
import { CASE_CONTENTS } from '../../deal28/deal28.js'; // 28.0.0
import { slots as places365 } from '../../experience365/slots.js';
// Η ΤΑΙΝΙΑ · θέσεις media του MEGA UPDATE, με τα ΑΚΡΙΒΗ ονόματα αρχείων του φακέλου
// «DEAL OF TEMPATIONS ALL / 11_MEGA_UPDATE» και των prompts. Ίδιο όνομα = μπαίνει μόνο του με «Αυτόματη σύνδεση».
// Κάθε θέση είναι μια «φάση» (section) του mode deal_movie, άρα φαίνεται στο Admin → Χάρτης media.

import { CARD_PHOTO_SLOTS } from './cardPhotos.js'; // 11.7.0 · 🃏 φωτογραφίες καρτών
import { V21_PHOTOS } from './v21Media.js';
import { S23_PHOTOS } from './s23Media.js'; // 23.0.1
import { S232_PHOTOS, OLA5_PHOTOS } from './s232Media.js'; // 23.2.0 · κάθε οθόνη με εικόνα
import { GOLDEN_QS, TWISTS, RULE_CARDS } from './showExtras11.js'; // 11.1.0
import { BACH_PHOTOS } from '../bachelorette.js'; // 24.0.0 · Bachelorette Edition
import { VIP_PHOTOS } from '../vipContent.js'; // 29.0.0 · 💎 VIP
import { EXTRA_TRIAL_MECH, EXTRA_TRIAL_LABEL } from './extraTrials.js'; // 24.2.0
import { TEAM_PHOTOS } from './teamTrials.js'; // 31.3.0 · Ομαδικές & Μυστικό Κουτί
import { SA_PHOTOS, SA_GROUP } from './slotArena.js'; // 32.8.0 · 🎰 Slot Arena
import { LK_PHOTOS, LK_GROUP, LK_SLOT, LK_DECK } from './lockdown.js'; // 33.2.0 · 🔒 Lockdown & Heels
import { GX_PHOTOS, GX_GROUP } from './gamePhotos.js'; // 32.6.0 · όλα τα νέα του Release 2.0 & 3.0
import { X_GAME_PHOTOS } from './xGames.js'; // 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα
const S = (id, filename, label, group, extra = {}) => ({ id, filename, label: `${group} · ${label}`, group, ...extra });
const V = (id, filename, label, where) => S(id, filename, label, '🎞️ Βίντεο παιχνιδιού', { kind: 'video', surfaces: ['tv'], where, need: 'recommended' });

export const CONT_SLUG = { classic: 'cont1_classic', arrest_heist: 'cont2_arrest_heist', lockdown: 'cont3_pajama_lockdown', marathon_4h: 'cont4_pajama_heist_arrest', villa_takeover: 'cont5_villa_takeover' };
const CONT_NAME = { classic: 'Κλασική', arrest_heist: 'Σύλληψη & Ληστεία', lockdown: 'Κλείδωμα με Πιτζάμες', marathon_4h: 'Ληστεία με Πιτζάμες & Σύλληψη', villa_takeover: 'Κατάληψη της Βίλας' };
const CONT_NO = { classic: 1, arrest_heist: 2, lockdown: 3, marathon_4h: 4, villa_takeover: 5 };

// Πράξεις (act01–09): εικόνα ανά πράξη, 16:9 TV και 9:16 κινητό. Αντιστοίχιση από τον τίτλο της πράξης.
export const ACT_ART = [
  ['act01_classic', 'Η Εκκίνηση στον Χάρτη', /ΕΚΚΙΝΗΣΗ/],
  ['act02_arrest_heist', 'Καταδίωξη & Λεία', /ΚΑΤΑΔΙΩΞΗ|ΛΕΗΛΑΣΙΕΣ|ΕΚΤΑΚΤΟ/],
  ['act03_pajama_lockdown', 'Κλειστές Πόρτες & Μυστικά', /ΚΛΕΙΣΤΕΣ ΠΟΡΤΕΣ/],
  ['act04_villa_domination', 'Κυριαρχία στη Βίλα', /ΚΥΡΙΑΡΧΙΑ/],
  ['act05_night_clash', 'Νυχτερινή Σύγκρουση', /ΝΥΧΤΕΡΙΝΗ ΣΥΓΚΡΟΥΣΗ/],
  ['act06_final_blow', 'Το Τελικό Χτύπημα', /ΤΕΛΙΚΟ ΧΤΥΠΗΜΑ/],
  ['act07_villa_zones', 'Μάχη Ζωνών', /ΜΑΧΗ ΖΩΝΩΝ/],
  ['act08_last_interrogation', 'Η Τελευταία Ανάκριση', /ΤΕΛΕΥΤΑΙΑ ΑΝΑΚΡΙΣΗ|ΤΕΛΙΚΗ ΔΟΚΙΜΑΣΙΑ/], // 22.4.0 · 72h: «Η Τελική Δοκιμασία Ζωνών»
  ['act09_grand_finale', 'Μεγάλο Φινάλε', /GRAND FINALE|ΜΕΓΑΛΟ ΦΙΝΑΛΕ/], // 22.4.0 · 72h: «Μεγάλο Φινάλε»
];
export const actArtId = (title = '') => ACT_ART.find(([, , re]) => re.test(String(title).toUpperCase()))?.[0] || '';

// Δοκιμασίες → εικόνα μηχανισμού (κινητό) και _16x9 (TV).
export const TRIAL_MECH = {
  shoe: 'mech_shoe_off_one', sock: 'mech_sock_off_one', onefoot: 'mech_dance_one_leg', tickle: 'mech_tickle_feet', mask: 'mech_sleep_mask',
  cuffs: 'mech_hands_tied_cuffs', feettie: 'mech_feet_together_tied', toetie: 'mech_big_toes_tied', flipflops: 'mech_flipflops_feet_tied',
  bounddance: 'mech_dance_hands_behind', tiptoe: 'mech_tiptoe_hands_up', hogtie: 'mech_capture_scene', nightsock: 'mech_sleep_sock_heist_stealth',
  ...EXTRA_TRIAL_MECH,
};
// 16.1.0 · Δοκιμασίες όπου η φωτογραφία TV (_16x9) δεν δείχνει σωστά το αντικείμενο (κορδέλες αντί για σχοινί,
// αθλητικό αντί για σαγιονάρα, χωρίς μάσκα κ.λπ.) → η TV δείχνει τη σωστή φωτογραφία του κινητού, ολόκληρη με θολό φόντο.
// 18.0.0 · ανέβηκαν οι σωστές φωτογραφίες TV για όλες → κάθε TV δείχνει τη δική της 16:9
export const TRIAL_TV_FROM_MOBILE = new Set([]);
// 16.1.1 · Δοκιμασίες όπου ΚΑΜΙΑ από τις ανεβασμένες φωτογραφίες δεν δείχνει σωστά την ποινή (π.χ. χειροπέδες στο χέρι
// αντί για καρπούς πίσω από την πλάτη). Δεν δείχνεται φωτογραφία μέχρι να ανέβουν οι σωστές· τότε αφαιρούνται από εδώ.
// 18.0.0 · ανέβηκαν οι σωστές φωτογραφίες (χειροπέδες πίσω, χορός με δεμένα χέρια, hogtie, μύτες) → καμία σε αναμονή
export const TRIAL_PHOTO_WRONG = new Set([]);
// 16.4.0 · Μία φωτογραφία (16:9) για κάθε ποινή του τροχού που δεν έχει δική της δοκιμασία. Δείχνεται σε TV & κινητό, ολόκληρη.
// 25.0.1 · νέες στάσεις του 4ου Τροχού (ζεύγος φωτογραφιών)
export const NEW_W4 = new Set(['w4_xcross', 'w4_armsup_spreader', 'w4_frogtie', 'w4_mermaid', 'w4_barre_tiptoe', 'w4_foot_stocks', 'w4_crosslegged', 'w4_ladder', 'w4_backtoback_floor', 'w4_suspension']); // 26.1.2 · + δοκός
export const WHEEL_PHOTO = {
  w1_barefoot: ['wheel_barefoot', 'Ξυπόλητη για τον γύρο'], w1_shot: ['wheel_shot_no_hands', 'Σφηνάκι χωρίς χέρια'], w1_ice: ['wheel_ice_cube', 'Παγάκι στο στόμα'],
  w2_chair: ['wheel_chair_tied', 'Δέσιμο στην καρέκλα'], w2_sofa: ['wheel_sofa_tied', 'Δέσιμο στον καναπέ'], w2_bed: ['wheel_bed_tied', 'Δέσιμο στο κρεβάτι'],
  w3_tickle_arms: ['wheel_tickle_arms', 'Γαργάλημα μασχάλες & κοιλιά'], w3_tickle_both: ['wheel_tickle_both', 'Γαργάλημα μασχάλες & πατούσες'],
  w3_tickle_tiptoe: ['wheel_tickle_tiptoe', 'Γαργάλημα δεμένη στις μύτες'], w3_tickle_hogtie: ['wheel_tickle_hogtie', 'Γαργάλημα σε hogtie'],
  w3_serve: ['wheel_serve_tied', 'Σερβίρισμα με δεμένα χέρια & ξυπόλητη'],
  // 20.0.0 · 4ος Τροχός — Η Σουίτα (16:9)
  w4_hogtie_rug: ['wheel_hogtie_rug', 'Hogtie στο χαλί με παντόφλες'], w4_backtoback: ['wheel_backtoback', 'Πλάτη με πλάτη δεμένες'],
  w4_ankles_heels: ['wheel_ankles_heels', 'Δεμένοι αστράγαλοι με τακούνια'], w4_wrists_ribbon: ['wheel_wrists_ribbon', 'Καρποί δεμένοι μπροστά με σχοινί'],
  w4_hogtie_sofa: ['wheel_hogtie_sofa', 'Hogtie στον καναπέ'], w4_chair_heels: ['wheel_chair_heels', 'Καρέκλα με mules'],
  w4_tickle_feather: ['wheel_tickle_feather', 'Φτερό στις πατούσες'], w4_tickle_brush: ['wheel_tickle_brush', 'Πινέλο στις πατούσες'],
  w4_tickle_group: ['wheel_tickle_group', 'Ομαδικό γαργάλημα'], w4_tickle_chair: ['wheel_tickle_chair', 'Γαργάλημα στην καρέκλα'],
  w4_tickle_hogtie: ['wheel_tickle_hogtie_feather', 'Φτερό σε hogtie'],
  w4_cuffs_pair: ['wheel_cuffs_pair', 'Χειροπέδες για δύο'], w4_cuffs_flipflops: ['wheel_cuffs_flipflops', 'Χειροπέδες & σαγιονάρες'],
  w4_cuffs_arrest: ['wheel_cuffs_arrest', 'Σύλληψη με τακούνια'], w4_cuffs_sofa: ['wheel_cuffs_sofa', 'Χειροπέδα στον καναπέ'],
  w4_cuffs_ankle: ['wheel_cuffs_ankle', 'Χειροπέδες στους αστραγάλους'], w4_swap: ['shoe_swap', 'Η Ντουλάπα — ανταλλαγή παπουτσιών'],
  w4_souvla: ['wheel_souvla', 'Σούβλα — μεταφορά από το Α στο Β'], // 32.9.2
  w4_xcross: ['wheel_xcross', 'Σταύρωση σε Χ'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_armsup_spreader: ['wheel_armsup_spreader', 'Χέρια ψηλά & spreader bar'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_frogtie: ['wheel_frogtie', 'Frogtie'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_mermaid: ['wheel_mermaid', 'Mermaid'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_barre_tiptoe: ['wheel_barre_tiptoe', 'Μπάρα μπαλέτου στις μύτες'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_foot_stocks: ['wheel_foot_stocks', 'Ξύλο σε καρπούς & αστραγάλους'], // 26.1.2
  w4_suspension: ['wheel_suspension', 'Δεμένη από τη δοκό'], // 26.1.2 · νέα στάση (κινητό 9:16 + TV 16:9)
  // // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_crosslegged: ['wheel_crosslegged', 'Σταυροπόδι με δεμένους αστράγαλους'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_ladder: ['wheel_ladder', 'Δεμένη σε σκάλα'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
  w4_backtoback_floor: ['wheel_backtoback_floor', 'Πλάτη με πλάτη στο πάτωμα — δεμένες στη μέση'], // 25.0.1 · νέα στάση (κινητό 9:16 + TV 16:9)
};
// 20.0.0 · Στυλ παπουτσιών (ερωτηματολόγιο δώρου, Γυάλινο γοβάκι, Ντουλάπα).
export const SHOE_STYLES = [
  { id: 'fluffy', slot: 'shoe_fluffy', label: 'Γούνινες παντόφλες με πλατφόρμα', icon: '🩴' },
  { id: 'platform', slot: 'shoe_platform', label: 'Mules με χοντρή πλατφόρμα', icon: '👡' },
  { id: 'thong', slot: 'shoe_thong_heels', label: 'Σαγιονάρα με τακούνι', icon: '👡' },
  { id: 'chain', slot: 'shoe_chain_mules', label: 'Mules με αλυσίδα', icon: '✨' },
  { id: 'patent', slot: 'shoe_patent_mules', label: 'Λουστρίνι mules', icon: '🖤' },
  { id: 'braided', slot: 'shoe_braided_mules', label: 'Πλεκτά mules', icon: '💙' },
];
const MECH_EXTRA = { pajamas: ['mech_pajamas_switch', 'Αλλαγή σε πιτζάμες'], counter: ['mech_shoe_sock_counter', 'Μετρητής παπουτσιών/καλτσών'], trophy: ['mech_sock_trophy', 'Τρόπαιο κάλτσας'] };
const MECH_LABEL = {
  shoe: 'Ένα παπούτσι', sock: 'Μία κάλτσα', onefoot: 'Χορός στο ένα πόδι', tickle: 'Γαργάλημα πελμάτων', mask: 'Μάσκα ύπνου', cuffs: 'Χειροπέδες / δεμένα χέρια',
  feettie: 'Δεμένα πόδια', toetie: 'Δεμένοι μεγάλοι αντίχειρες', flipflops: 'Σαγιονάρες & δεμένα πόδια', bounddance: 'Χορός με χέρια πίσω', tiptoe: 'Μύτες & χέρια ψηλά',
  hogtie: 'Σκηνή σύλληψης', nightsock: 'Νυχτερινή Ληστεία Καλτσών',
  ...EXTRA_TRIAL_LABEL,
};

// Κάρτες της Ταινίας → εικόνα 4:5 (κινητό/Tablet) και _16x9 (TV).
export const CARD_ART = {
  who: 'card_who_said_it', deal10: 'card_agreement_10s', rule: 'card_round_rule', bluff: 'card_truth_or_bluff', dilemma: 'card_points_dilemma',
  blackmarket: 'card_black_market', wantedcheck: 'card_most_wanted_check', chain: 'card_chain_of_thought', hotseat: 'card_hot_chair', council: 'card_council_verdict',
  swap: 'card_position_swap', warrant: 'card_alarm_warrant', finaltruth: 'card_final_truth_double', lastrisk: 'card_last_risk', partyvote: 'card_crew_vote',
};

// Χρώμα νυχιών (όπως δηλώνεται στο κινητό) → φωτογραφία.
export const NAIL_ART = { Κόκκινο: 'nails_red', Μαύρο: 'nails_black', Ροζ: 'nails_pink', Σκούρο: 'nails_burgundy', Nude: 'nails_nude', Φούξια: 'nails_fuchsia' };


// 13.3.0 · Βίντεο δοκιμασιών & σκηνές ταινίας (φάκελοι VIDEOS, ALL, ALL_ΣΩΣΤΗ_ΣΕΙΡΑ).
// Με τα ΑΚΡΙΒΗ ονόματα των αρχείων· δέχεται και την αρίθμηση «01_…» του φακέλου ALL_ΣΩΣΤΗ_ΣΕΙΡΑ.
// 13.4.0 · Αν έχουν ανέβει πολλά βίντεο για την ίδια δοκιμασία/κάρτα, η TV τα εναλλάσσει (ίδια επιλογή σε όλες τις οθόνες).
// Χωρίς βίντεο, η φωτογραφία όπως πριν.
const MV = (id, file, label, where, no) => ({ ...V(id, file, label, where), need: 'optional', group: '🎬 Βίντεο δοκιμασιών & σκηνές', label: `🎬 Βίντεο δοκιμασιών & σκηνές · ${label}`, ...(no ? { aliases: [`${no}_${file}`] } : {}) });
export const TRIAL_VIDEO = {
  cuffs: [['tv_cuffs', 'movie_handcuffs_on_16x9.mp4', 'Χειροπέδες'], ['tv_cuffs_custom', 'custom_handcuffs_on_video.mp4', 'Χειροπέδες (δικό σου)'], ['tv_key_hunt', 'movie_key_hunt.mp4', 'Κυνήγι κλειδιού', '05'], ['tv_cuffs_swap', 'movie_handcuff_swap.mp4', 'Ανταλλαγή χειροπεδών'], ['tv_cuffed_pair', 'movie_cuffed_pair_flipflops.mp4', 'Δεμένο ζευγάρι με σαγιονάρες (E1)']],
  tickle: [['tv_tickle', 'movie_tickle_feet_tied.mp4', 'Γαργάλημα (δεμένα πόδια)'], ['tv_tickle_rug', 'movie_tickle_free_feet_rug.mp4', 'Γαργάλημα στο χαλί', '12'], ['tv_tickle_custom', 'custom_tickle_feet_free_video.mp4', 'Γαργάλημα (δικό σου)'], ['tv_feet_tickle', 'movie_feet_tickle.mp4', 'Γαργάλημα πελμάτων (νέο)']],
  feettie: [['tv_ankle_tie', 'movie_ankle_tie_ceremony.mp4', 'Τελετή δεσίματος αστραγάλων', '07'], ['tv_feettie_custom', 'custom_all_feet_tied_video.mp4', 'Δεμένα πόδια (δικό σου)'], ['tv_rope_knot', 'movie_rope_knot_race.mp4', 'Κούρσα κόμπων σχοινιού'], ['tv_ankle_hop', 'movie_ankles_tied_hop_race.mp4', 'Κούρσα με δεμένους αστραγάλους (E2)']],
  flipflops: [['tv_flipflops', 'movie_flipflops_feet_only_hands_tied.mp4', 'Σαγιονάρες & δεμένα χέρια'], ['tv_flipflops_swap', 'movie_flipflops_swap_16x9.mp4', 'Ανταλλαγή σαγιονάρων'], ['tv_flipflops_custom', 'custom_flipflops_swap_video.mp4', 'Ανταλλαγή σαγιονάρων (δικό σου)'], ['tv_flipflop_relay', 'movie_flipflop_foot_relay.mp4', 'Σκυταλοδρομία σαγιονάρας (E4)']],
  toetie: [['tv_toe_key', 'movie_toe_key_challenge.mp4', 'Αντίχειρες & κλειδί', '08']],
  shoe: [['tv_shoes_off', 'movie_shoes_off_round.mp4', 'Γύρος παπουτσιών', '11']],
  sock: [['tv_sock_off', 'movie_sock_off_reveal.mp4', 'Αποκάλυψη κάλτσας', '13'], ['tv_sock_match', 'movie_sock_matching.mp4', 'Ταίριασμα κάλτσας']],
  onefoot: [['tv_one_foot', 'movie_one_foot_dance.mp4', 'Χορός στο ένα πόδι']],
  mask: [['tv_sleep_mask', 'movie_sleep_mask.mp4', 'Μάσκα ύπνου']],
  bounddance: [['tv_bound_dance', 'movie_bound_dance.mp4', 'Χορός με χέρια πίσω']],
  tiptoe: [['tv_tiptoe', 'movie_tiptoe_hands_up.mp4', 'Μύτες & χέρια ψηλά']],
  hogtie: [['tv_hogtie', 'movie_hogtie_capture.mp4', 'Σκηνή σύλληψης']],
  nightsock: [['tv_night_sock', 'movie_night_sock_heist.mp4', 'Νυχτερινή Ληστεία Καλτσών']],
};
export const CARD_VIDEO = {
  blackmarket: [['tv_black_market', 'movie_black_market.mp4', 'Μαύρη Αγορά', '02']],
  hotseat: [['tv_hot_chair', 'movie_hot_chair.mp4', 'Καυτή Καρέκλα', '04']],
  council: [['tv_council', 'movie_council_verdict.mp4', 'Ετυμηγορία Συμβουλίου', '09']],
  who: [['tv_card_who', 'movie_who_said_it.mp4', 'Ποια το είπε']],
  deal10: [['tv_card_deal10', 'movie_agreement_10s.mp4', 'Συμφωνία 10″']],
  rule: [['tv_card_rule', 'movie_round_rule.mp4', 'Κανόνας γύρου']],
  bluff: [['tv_card_bluff', 'movie_truth_or_bluff.mp4', 'Αλήθεια ή Μπλόφα']],
  dilemma: [['tv_card_dilemma', 'movie_points_dilemma.mp4', 'Δίλημμα πόντων']],
  wantedcheck: [['tv_card_wantedcheck', 'movie_most_wanted_check.mp4', 'Έλεγχος καταζητούμενης']],
  chain: [['tv_card_chain', 'movie_chain_of_thought.mp4', 'Αλυσίδα σκέψης']],
  swap: [['tv_card_swap', 'movie_position_swap.mp4', 'Ανταλλαγή θέσης']],
  warrant: [['tv_card_warrant', 'movie_alarm_warrant.mp4', 'Συναγερμός Ένταλμα']],
  finaltruth: [['tv_card_finaltruth', 'movie_final_truth.mp4', 'Τελική Αλήθεια']],
  lastrisk: [['tv_card_lastrisk', 'movie_last_risk.mp4', 'Τελευταίο Ρίσκο']],
  partyvote: [['tv_card_partyvote', 'movie_crew_vote.mp4', 'Ψήφος παρέας']],
  swapcards: [['tv_card_swapcards', 'movie_swap_cards.mp4', 'Ανταλλαγή χαρτιών']],
  doublerisk: [['tv_card_doublerisk', 'movie_double_risk.mp4', 'Διπλό ρίσκο']],
  alliance: [['tv_card_alliance', 'movie_unexpected_alliance.mp4', 'Απρόσμενη συμμαχία']],
  lootgrab: [['tv_card_lootgrab', 'movie_loot_grab.mp4', 'Λεία ή σύλληψη']],
  chase: [['tv_card_chase', 'movie_chase_finale.mp4', 'Φινάλε καταδίωξης']],
  zone: [['tv_card_zone', 'movie_zone_conquest.mp4', 'Κατάκτηση ζώνης']],
  secretpact: [['tv_card_secretpact', 'movie_secret_pact.mp4', 'Μυστική συμφωνία']],
  '*': [['tv_cards_dealt', 'movie_cards_dealt.mp4', 'Μοίρασμα κάρτας (για κάθε κάρτα χωρίς δικό της βίντεο)', '03']],
};
export const MOVIE_SCENE_VIDEO = [
  ['vid_opening', 'movie_safehouse_entrance.mp4', 'Είσοδος στο Καταφύγιο (άνοιγμα 1ης πράξης)', 'TV: πίσω από την κάρτα τίτλου της πρώτης πράξης.', '01'],
  ['vid_final_deal', 'movie_final_deal.mp4', 'Η Τελική Συμφωνία (φινάλε)', 'TV: φόντο του φινάλε αν δεν υπάρχει «Μεγάλο Δώρο».', '16'],
  ['vid_finale_trailer', 'movie_trailer_finale_flipflops.mp4', 'Τρέιλερ φινάλε', 'TV: φόντο του φινάλε μετά τα παραπάνω.', '14'],
  ['vid_trophy', 'movie_flipflop_off_trophy.mp4', 'Τρόπαιο σαγιονάρας (φινάλε)', 'TV: φόντο του φινάλε μετά τα παραπάνω.'],
  // 13.4.0 · νέες σκηνές (NEW FOR MOVIE): θέση στο Admin, αυτόματη σύνδεση με το ακριβές όνομα αρχείου.
  ['vid_vault_puzzle', 'movie_vault_puzzle.mp4', 'Γρίφος θησαυροφυλακίου', 'TV: σκηνή γρίφου θησαυροφυλακίου.'],
  ['vid_pajama_runway', 'movie_pajama_runway.mp4', 'Πασαρέλα πιτζάμας', 'TV: σκηνή πασαρέλας πιτζάμας.'],
  ['vid_feather_duel', 'movie_feather_duel.mp4', 'Μονομαχία φτερού', 'TV: σκηνή μονομαχίας φτερού.'],
];

export const MOVIE_MEGA_SECTIONS = [
  ...CARD_PHOTO_SLOTS,
  // Βίντεο χάρτη & καταστάσεων
  ...Object.keys(CONT_SLUG).map((c) => V(`vid_jump_${c}`, `map_jump_to_cont${CONT_NO[c]}.mp4`, `Άλμα χάρτη → Ήπειρος ${CONT_NO[c]} ${CONT_NAME[c]}`, 'TV: παίζει στη μετάβαση προς αυτή την ήπειρο (Στα Προηγούμενα).')),
  // 5.0 · τα «Βίντεο 4.0» αφαιρέθηκαν από παντού (απόφαση του χρήστη): κανένα βίντεο στο app
  V('vid_previously', 'map_previously_on.mp4', 'Στα Προηγούμενα (χάρτης)', 'TV: φόντο της μετάβασης όταν δεν υπάρχει βίντεο άλματος.'),
  V('vid_standby', 'standby_loop.mp4', 'Διάλειμμα (σε επανάληψη)', 'TV: φόντο όσο το παιχνίδι είναι σε Διάλειμμα.'),
  V('vid_night', 'night_mode_transition.mp4', 'Μετάβαση σε νύχτα', 'TV: φόντο της Νυχτερινής λειτουργίας.'),
  V('vid_act_title', 'act_title_reveal.mp4', 'Αποκάλυψη τίτλου πράξης', 'TV: πίσω από την κάρτα τίτλου στην αρχή κάθε πράξης.'),
  V('vid_finale_map', 'map_finale_all_light.mp4', 'Φινάλε: όλος ο χάρτης φωτίζεται', 'TV: τα πρώτα δευτερόλεπτα του Μεγάλου Φινάλε.'),
  V('vid_big_gift', 'final_big_gift.mp4', 'Το Μεγάλο Δώρο', 'TV: φόντο του Μεγάλου Δώρου στο φινάλε.'),
  // 15.1.0 · Deal or No Deal: ΜΟΝΟ τρία σύντομα κλιπ (PDF Version 15)
  V('vid_dond_intro', 'dond_intro.mp4', 'Deal or No Deal · είσοδος', 'TV: σύντομο κλιπ όταν ξεκινά το Deal or No Deal (επιλογή κουτιού).'),
  { ...V('vid_dond_final', 'dond_final_boxes.mp4', 'Deal or No Deal · άνοιγμα τελικών κουτιών', 'TV: όταν μένουν τα τελευταία κουτιά και ανοίγει το κουτί της.'), need: 'optional' }, // 18.0.0 · χωρίς άλλα βίντεο
  V('vid_dond_award', 'dond_freedom_award.mp4', 'Deal or No Deal · ελευθερία + δώρο', 'TV: στην απονομή της ελευθερίας κοπέλας + δώρου.'),
  // Σκηνικά ηπείρων
  ...Object.entries(CONT_SLUG).flatMap(([c, slug]) => [
    S(`hero_${c}`, `${slug}_hero_16x9.jpg`, `${CONT_NAME[c]} — φόντο TV 16:9`, '🌍 Σκηνικά ηπείρων', { surfaces: ['tv'], where: 'TV: φόντο της ενεργής πράξης σε αυτή την ήπειρο.' }),
    S(`card_${c}`, `${slug}_card_4x5.jpg`, `${CONT_NAME[c]} — κάρτα 4:5`, '🌍 Σκηνικά ηπείρων', { surfaces: ['tablet'], where: 'Tablet: κάρτα της ηπείρου στην Οθόνη 1.' }),
    S(`phone_${c}`, `${slug}_phone_9x16.jpg`, `${CONT_NAME[c]} — φόντο κινητού 9:16`, '🌍 Σκηνικά ηπείρων', { surfaces: ['mobile'], where: 'Κινητό: φόντο όσο παίζεται αυτή η ήπειρος.' }),
    S(`icon_${c}`, `icon_${slug}.png`, `${CONT_NAME[c]} — εικονίδιο χάρτη`, '🗺️ Χάρτης & εικονίδια', { surfaces: ['tv', 'tablet', 'mobile'], where: 'Πάνω στον χάρτη, στο κέντρο της ηπείρου.' }),
  ]),
  // 11.1.0 · ⭐ 108 νέες θέσεις (Χρυσή ερώτηση, Γεγονότα, Κανόνες, Ανακοινώσεις πράξεων, Φυλακή, κατάταξη, κινητό, TV 3, RSVP, συσκευές)
  ...GOLDEN_QS.map((q, i) => S(`gq_${q.id}`, `gq_${q.id}_16x9.jpg`, `Χρυσή ερώτηση ${i + 1}`, '⭐ Χρυσή ερώτηση', { surfaces: ['tv'], where: `TV: πίσω από τη Χρυσή ερώτηση «${q.q}»` })),
  S('gq_win_bg', 'gq_win_bg_16x9.jpg', 'Χρυσή ερώτηση — βρέθηκε νικήτρια', '⭐ Χρυσή ερώτηση', { surfaces: ['tv'], where: 'TV: όταν μια παίκτρια βρει πρώτη τη σωστή απάντηση.' }),
  S('gq_none_bg', 'gq_none_bg_16x9.jpg', 'Χρυσή ερώτηση — καμία σωστή', '⭐ Χρυσή ερώτηση', { surfaces: ['tv'], where: 'TV: όταν κλείσει χωρίς νικήτρια.' }),
  S('phone_golden_bg', 'phone_golden_bg_9x16.jpg', 'Χρυσή ερώτηση — κινητό 9:16', '⭐ Χρυσή ερώτηση', { surfaces: ['mobile'], where: 'Κινητό: πίσω από τις 4 απαντήσεις.' }),
  ...Object.values(TWISTS).flat().map((t) => S(`tw_${t.id}`, `tw_${t.id}_16x9.jpg`, `Γεγονός «${t.title}»`, '🎲 Γεγονότα ηπείρων', { surfaces: ['tv'], where: `TV: όταν βγει το γεγονός «${t.title}» (${t.text})` })),
  S('phone_twist_bg', 'phone_twist_bg_9x16.jpg', 'Γεγονός ηπείρου — κινητό 9:16', '🎲 Γεγονότα ηπείρων', { surfaces: ['mobile'], where: 'Κινητό: η κάρτα του γεγονότος.' }),
  ...Object.entries(RULE_CARDS).flatMap(([g, r]) => r.cards.map((c, i) => S(`rule_${g}_${i + 1}`, `rule_${g}_${i + 1}_16x9.jpg`, `${r.name} — κανόνας ${i + 1}`, '📜 Κάρτες κανόνων', { surfaces: ['tv'], where: `TV: «${c}»` }))),
  S('bg_rules', 'bg_rules_16x9.jpg', 'Κάρτες κανόνων — φόντο', '📜 Κάρτες κανόνων', { surfaces: ['tv'], where: 'TV: πίσω από τις κάρτες «Πώς παίζεται».' }),
  ...['classic', 'arrest_heist', 'lockdown', 'marathon_4h', 'villa_takeover', 'max_prison'].flatMap((c, i) => [
    S(`intro_${c}`, `intro_cont${i + 1}_${c}_16x9.jpg`, `Ανακοίνωση πράξης — ήπειρος ${i + 1}`, '🎬 Ανακοινώσεις πράξεων', { surfaces: ['tv'], where: 'TV: 10″ ανακοίνωση & αντίστροφη μέτρηση στην αλλαγή πράξης.' }),
    S(`intro_phone_${c}`, `intro_cont${i + 1}_${c}_9x16.jpg`, `Ανακοίνωση πράξης — ήπειρος ${i + 1} (κινητό)`, '🎬 Ανακοινώσεις πράξεων', { surfaces: ['mobile'], where: 'Κινητό: 10″ ανακοίνωση στην αλλαγή πράξης.' }),
    S(`frame_${c}`, `frame_cont${i + 1}_${c}.png`, `Πλαίσιο νικήτριας — ήπειρος ${i + 1}`, '🏆 Κατάταξη', { surfaces: ['tv'], where: 'TV: γύρω από τη φωτογραφία της 1ης στην κατάταξη (διάφανο PNG).' }),
  ]),
  S('hero_max_prison', 'cont6_max_prison_hero_16x9.jpg', 'Φυλακή Υψίστης Ασφαλείας — φόντο TV 16:9', '🌍 Σκηνικά ηπείρων', { surfaces: ['tv'], where: 'TV: φόντο της πράξης Φυλακής.' }),
  S('card_max_prison', 'cont6_max_prison_card_4x5.jpg', 'Φυλακή Υψίστης Ασφαλείας — κάρτα 4:5', '🌍 Σκηνικά ηπείρων', { surfaces: ['tablet'], where: 'Tablet: κάρτα της ηπείρου.' }),
  S('phone_max_prison', 'cont6_max_prison_phone_9x16.jpg', 'Φυλακή Υψίστης Ασφαλείας — κινητό 9:16', '🌍 Σκηνικά ηπείρων', { surfaces: ['mobile'], where: 'Κινητό: φόντο όσο παίζεται η Φυλακή.' }),
  ...[1, 2, 3].map((n) => S(`medal_${n}`, `medal_${n}.png`, `Μετάλλιο ${n}ης θέσης`, '🏆 Κατάταξη', { surfaces: ['tv'], where: `TV: κατάταξη, δίπλα στην ${n}η θέση (διάφανο PNG).` })),
  S('bg_entry', 'bg_entry_16x9.jpg', '«ΚΑΛΩΣ ΗΡΘΕΣ» — φόντο', '🤖 Αυτόματος σκηνοθέτης', { surfaces: ['tv'], where: 'TV: είσοδος παίκτριας (check-in / ✨).' }),
  S('bg_win', 'bg_win_16x9.jpg', 'Νίκη δοκιμασίας — φόντο', '🤖 Αυτόματος σκηνοθέτης', { surfaces: ['tv'], where: 'TV: 3″ με κομφετί όταν κερδίζει μια δοκιμασία.' }),
  S('bg_breaking', 'bg_breaking_16x9.jpg', 'Breaking news — εικόνα', '🤖 Αυτόματος σκηνοθέτης', { surfaces: ['tv'], where: 'TV: μικρή εικόνα αριστερά στην μπάρα «ΕΚΤΑΚΤΟ».' }),
  S('trailer_frame', 'trailer_frame.png', 'Trailer — πλαίσιο φωτογραφίας', '🤖 Αυτόματος σκηνοθέτης', { surfaces: ['tv'], where: 'TV: γύρω από τη φωτογραφία κάθε παίκτριας στο trailer (διάφανο PNG).' }),
  S('bg_tv3', 'bg_tv3_16x9.jpg', 'TV 3 — φόντο', '📺 TV 3', { surfaces: ['tv'], where: 'TV 3: πίσω από τις κάμερες και τις στιγμές.' }),
  S('tv3_frame', 'tv3_frame.png', 'TV 3 — πλαίσιο «⭐ Στιγμή»', '📺 TV 3', { surfaces: ['tv'], where: 'TV 3: γύρω από τη φωτογραφία της στιγμής (διάφανο PNG).' }),
  ...[['rsvp_yes', '«✓ Έρχεσαι»'], ['rsvp_no', '«Δεν έρχεσαι»'], ['rsvp_checkin', '«✓ Check-in»']].map(([f, l]) => S(f, `${f}_4x5.jpg`, `Επιβεβαίωση — ${l}`, '✉️ Επιβεβαίωση συμμετοχής', { surfaces: ['mobile'], where: `Κινητό: σελίδα επιβεβαίωσης, ${l}.` })),
  ...[['tv', 'TV'], ['tv2', 'TV 2'], ['tv3', 'TV 3'], ['tablet', 'Tablet'], ['host', 'Host'], ['control', 'Control'], ['play', 'Κινητά']].map(([k, l]) => S(`dev_${k}`, `dev_${k}_4x3.jpg`, `Σύνδεση συσκευών — ${l}`, '🔌 Σύνδεση συσκευών', { surfaces: ['tablet'], where: `Admin → Σύνδεση συσκευών: κάρτα «${l}».` })),
  S('icon_max_prison', 'icon_cont6_max_prison.png', 'Φυλακή Υψίστης Ασφαλείας — εικονίδιο χάρτη', '🗺️ Χάρτης & εικονίδια', { surfaces: ['tv', 'tablet', 'mobile'], where: 'Πάνω στον χάρτη, στο κέντρο της 6ης ηπείρου (αντί για τον αριθμό 6).' }), // 10.0.2
  ...[['crown', 'Στέμμα'], ['gift', 'Δώρο'], ['loot', 'Λεία'], ['token', 'Μάρκα'], ['wanted_star', 'Αστέρι Καταζητούμενης'], ['warrant', 'Ένταλμα']].map(([k, l]) => S(`icon_${k}`, `icon_${k}.png`, l, '🗺️ Χάρτης & εικονίδια', { surfaces: ['tv', 'mobile'], where: 'Εικονίδιο στη βαθμολογία της TV και στο κινητό.' })),
  S('map_frame', 'map_10_frame_only.png', 'Πλαίσιο χάρτη', '🗺️ Χάρτης & εικονίδια', { surfaces: ['tv', 'tablet', 'mobile'], where: 'Πλαίσιο γύρω από τον χάρτη (αντί για τις χρωματιστές γραμμές).' }),
  // Φόντα οθονών
  ...[
    ['bg_tv_act_title', 'TV — τίτλος πράξης', ['tv']], ['bg_tv_previously_on', 'TV — Στα Προηγούμενα', ['tv']], ['bg_tv_standby', 'TV — Διάλειμμα', ['tv']],
    ['bg_tv_night_mode', 'TV — νύχτα', ['tv']], ['bg_tv_big_gift', 'TV — Μεγάλο Δώρο', ['tv']], ['bg_tv_final_recap', 'TV — τελική ανασκόπηση', ['tv']],
    ['wanted_poster_bg', 'Αφίσα Καταζητούμενης', ['tv', 'mobile']], ['bg_tablet_console', 'Tablet — κονσόλα', ['tablet']], ['bg_phone_waiting', 'Κινητό — αναμονή', ['mobile']], ['bg_phone_night', 'Κινητό — νύχτα', ['mobile']],
    ['bg_tv_studio', 'TV — στούντιο (φόντο όλων των παιχνιδιών στην TV)', ['tv']], ['bg_admin', 'Admin — φόντο όλων των σελίδων · κινητό 9:16', ['admin']], // 7.1.0 · 25.1.1
  ].map(([f, l, surfaces]) => S(f, `${f}.jpg`, l, '🖼️ Φόντα οθονών', { surfaces, where: 'Φόντο της αντίστοιχης οθόνης.' })),
  S('bg_admin_tv', 'bg_admin_16x9.jpg', 'Admin — φόντο όλων των σελίδων · υπολογιστής 16:9', '🖼️ Φόντα οθονών', { surfaces: ['admin'], where: 'Admin: πίσω από όλες τις σελίδες (στον υπολογιστή).' }), // 25.1.1
  // 28.2.0 · 🗺️ Η ΟΔΟΣ: 15 στάσεις (0–14) · η 14 = ✝️ Σταύρωση «Τ»
  ...['Σύλληψη με τα τακούνια', 'Χειροπέδες, χέρια πίσω από την πλάτη', 'Χειροπέδες στους αστραγάλους με τις πλατφόρμες', 'Χειροπέδες πίσω και μόνο σαγιονάρες', 'Δέσιμο ποδιών και μεγάλων δαχτύλων', 'Hogtie στο χαλί με τις γούνινες παντόφλες', 'Hogtie στον καναπέ, τα παπούτσια κρέμονται', 'Γαργάλημα δεμένη στις μύτες', 'Χέρια ψηλά και spreader bar', 'Στο κρεβάτι, χέρια και πόδια ανοιχτά', 'Χέρια δεμένα ψηλά, πόδια δεμένα ενωμένα, στις μύτες', 'Σταύρωση σε Χ', 'Ξύλο σε καρπούς και αστραγάλους', 'Σούβλα, μεταφορά από το Α στο Β', 'Η Σταύρωση «Τ»']
    .map((n, i) => S(`odos_${i}`, `odos_${i}_16x9.jpg`, `Στάση ${i} · ${n}`, '🗺️ Η Οδός', { surfaces: ['tv', 'tablet', 'mobile'], where: 'TV: ο χάρτης της Οδού και μεγάλη όταν η κοπέλα φτάνει στη στάση · Tablet · κινητό της κοπέλας.' })),
  // 28.1.0 · 🔐 Site: η πόρτα του θησαυροφυλακίου στην είσοδο (μόνο η πόρτα, χωρίς κοπέλες)
  S('site_vault', 'site_vault_16x9.jpg', '🔐 Πόρτα θησαυροφυλακίου · είσοδος Site', '🌐 Site', { surfaces: ['site'], where: 'Site: η πρώτη οθόνη, γυρίζεις το τιμόνι για να μπεις.' }),
  // 28.0.0 · 💼 Βαλίτσες DEAL: μία φωτογραφία για κάθε περιεχόμενο (ακολουθεί το περιεχόμενο όταν ανακατεύονται)
  ...CASE_CONTENTS.map(([k, label], i) => S(`deal_case_${k}`, `deal_case_${k}_16x9.jpg`, `${i + 1} · ${label} · TV 16:9`, '💼 Βαλίτσες DEAL', { surfaces: ['tv'], where: 'TV: όταν ανοίγει η βαλίτσα με αυτό το περιεχόμενο.' })),
  // 27.4.0 · 🔨 Δημοπρασία στάσεων (3 σκηνές) · ⚫ Μαύρη λίστα · ⏱ Ρεκόρ αντοχής (μία ανά στάση + πίνακας ρεκόρ)
  ...['Έναρξη', 'Πλειοδοσία', 'Η νικήτρια διαλέγει'].flatMap((n, i) => [
    S(`auc_${i + 1}`, `auc_${i + 1}_16x9.jpg`, `${i + 1} · ${n} · TV 16:9`, '🔨 Δημοπρασία στάσεων', { surfaces: ['tv', 'tablet'], where: 'TV: η δημοπρασία σε αυτή τη φάση.' }),
    S(`auc_${i + 1}_m`, `auc_${i + 1}.jpg`, `${i + 1} · ${n} · κινητό 9:16`, '🔨 Δημοπρασία στάσεων', { surfaces: ['mobile'], where: 'Κινητό: η δημοπρασία σε αυτή τη φάση.' }),
  ]),
  S('black_1', 'black_1_16x9.jpg', 'Μαύρη λίστα · TV 16:9', '🔨 Δημοπρασία στάσεων', { surfaces: ['tv', 'tablet'], where: 'TV: καμία προσφορά → Μαύρη λίστα.' }),
  S('black_1_m', 'black_1.jpg', 'Μαύρη λίστα · κινητό 9:16', '🔨 Δημοπρασία στάσεων', { surfaces: ['mobile'], where: 'Κινητό: καμία προσφορά → Μαύρη λίστα.' }),
  ...['w4_souvla', 'w4_xcross', 'w4_suspension', 'w4_foot_stocks', 'w4_mermaid', 'w4_frogtie', 'w4_barre_tiptoe', 'w4_ladder', 'w4_armsup_spreader', 'w2_tiptoe', 'w4_hogtie_rug', 'w2_hogtie', 'w4_hogtie_sofa', 'w2_bed', 'w2_chair', 'w4_chair_heels', 'w2_sofa', 'w4_crosslegged', 'w2_feettoes', 'w4_cuffs_arrest', 'w2_cuffs', 'w2_feet', 'w4_cuffs_ankle', 'w4_cuffs_sofa', 'w4_cuffs_flipflops', 'w3_tickle_tiptoe', 'w3_tickle_hogtie', 'w4_tickle_hogtie', 'w4_tickle_feather', 'w4_tickle_brush', 'w4_tickle_group', 'w4_tickle_chair', 'w3_serve', 'w3_bounddance', 'w4_backtoback', 'w4_backtoback_floor', 'w4_cuffs_pair']
    .map((p, i) => S(`hold_${p}`, `hold_${p}_16x9.jpg`, `Στάση ${i + 1} · TV 16:9`, '⏱ Ρεκόρ αντοχής', { surfaces: ['tv'], where: 'TV: όσο τρέχει το χρονόμετρο αυτής της στάσης.' })),
  S('hold_board', 'hold_board_16x9.jpg', 'Πίνακας ρεκόρ · TV 16:9', '⏱ Ρεκόρ αντοχής', { surfaces: ['tv'], where: 'TV: φόντο του πίνακα ρεκόρ.' }),
  // 27.3.0 · 🔐 Κρυφή Στάση: 20 κάρτες (στο κέντρο η στάση της παίκτριας) · TV 16:9 + κινητό 9:16
  ...Array.from({ length: 20 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return [
    S(`pick_${n}`, `pick_${n}_16x9.jpg`, `Κάρτα ${i + 1} · TV 16:9`, '🔐 Κρυφή Στάση', { surfaces: ['tv', 'tablet'], where: 'TV: η αποκάλυψη της κάρτας · Tablet: ποια πήρε ποια.' }),
    S(`pick_${n}_m`, `pick_${n}.jpg`, `Κάρτα ${i + 1} · κινητό 9:16`, '🔐 Κρυφή Στάση', { surfaces: ['mobile'], where: 'Κινητό (link Κρυφής Στάσης): η κάρτα όταν ανοίγει.' }),
  ]; }).flat(),
  // 27.2.0 · 🔐 Δεμένες στο Escape: Α (κάθε δέσιμο · TV & κινητό) · Β (η στιγμή που λύνεται · TV) · Γ (8 σκηνές · TV & κινητό)
  ...[['w2_chair', 'Καρέκλα'], ['w2_sofa', 'Καναπές'], ['w2_bed', 'Κρεβάτι ανοιχτά'], ['w4_chair_heels', 'Καρέκλα με mules'], ['w4_cuffs_sofa', 'Χειροπέδα στον καναπέ'], ['w2_feet', 'Δέσιμο ποδιών'], ['w2_feettoes', 'Πόδια & δάχτυλα'], ['w4_cuffs_ankle', 'Χειροπέδες στους αστραγάλους'], ['w4_crosslegged', 'Σταυροπόδι'], ['w2_cuffs', 'Χειροπέδες πίσω'], ['w4_cuffs_flipflops', 'Χειροπέδες πίσω & σαγιονάρες'], ['w4_cuffs_arrest', 'Σύλληψη']].flatMap(([p, n]) => [
    S(`esc_bp_${p}`, `esc_bp_${p}_16x9.jpg`, `Α · ${n} · δεμένη · TV 16:9`, '🔐 Δεμένες στο Escape', { surfaces: ['tv', 'tablet'], where: 'TV & Tablet: το δέσιμο στη λίστα «Δεμένες» και στο «Λύσε τώρα».' }),
    S(`esc_bp_${p}_m`, `esc_bp_${p}.jpg`, `Α · ${n} · δεμένη · κινητό 9:16`, '🔐 Δεμένες στο Escape', { surfaces: ['mobile'], where: 'Κινητό: «τα δεσίματά μου».' }),
    S(`esc_bu_${p}`, `esc_bu_${p}_16x9.jpg`, `Β · ${n} · λύνεται · TV 16:9`, '🔐 Δεμένες στο Escape', { surfaces: ['tv'], where: 'TV: πίσω από το «🔓 ΛΥΘΗΚΕ» όταν λύνεται αυτό το δέσιμο.' }),
  ]),
  ...['Έναρξη · όλες δεμένες', 'Πρώτος γρίφος · λύνεται το πρώτο', 'Μισή διαδρομή', 'Η πρώτη ελεύθερη', 'Τελευταίο λεπτό', 'Λήξη χρόνου', 'Όλες ελεύθερες', 'Η χαμένη στον Τροχό'].flatMap((n, i) => [
    S(`esc_bs_${i + 1}`, `esc_bs_${i + 1}_16x9.jpg`, `Γ${i + 1} · ${n} · TV 16:9`, '🔐 Δεμένες στο Escape', { surfaces: ['tv', 'tablet'], where: i === 7 ? 'Tablet: «🎡 Ποινή από το Escape».' : 'TV: φόντο του πίνακα «Δεμένες» σε αυτή τη φάση.' }),
    S(`esc_bs_${i + 1}_m`, `esc_bs_${i + 1}.jpg`, `Γ${i + 1} · ${n} · κινητό 9:16`, '🔐 Δεμένες στο Escape', { surfaces: ['mobile'], where: i === 7 ? 'Κινητό της χαμένης: «🎡 Σε περιμένει ο Τροχός».' : 'Κινητό: πάνω από «τα δεσίματά μου» σε αυτή τη φάση.' }),
  ]),
  // 27.1.0 · 20 φωτογραφίες ανοίγματος της εφαρμογής (μία διαφορετική σε κάθε άνοιγμα)
  ...Array.from({ length: 20 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return S(`open_${n}`, `open_${n}_16x9.jpg`, `Άνοιγμα εφαρμογής ${i + 1} · 16:9`, '🖼️ Φόντα οθονών', { surfaces: ['tablet', 'tv', 'mobile'], where: 'Οθόνη ανοίγματος της εφαρμογής (Admin, Tablet, TV, κινητά), φόντο των ενοτήτων του Admin, προφύλαξη οθόνης του Tablet, λίστα παρτίδων, πρώτη οθόνη κινητού και TV όταν βγαίνει η στάση στον Τροχό.' }); }),
  // Πράξεις
  ...ACT_ART.flatMap(([id, l]) => [
    S(`${id}_16x9`, `${id}_16x9.jpg`, `${l} — TV 16:9`, '🎬 Πράξεις', { surfaces: ['tv'], where: 'TV: φόντο αυτής της πράξης (πριν από το σκηνικό της ηπείρου).', need: 'optional' }),
    S(`${id}_9x16`, `${id}_9x16.jpg`, `${l} — κινητό 9:16`, '🎬 Πράξεις', { surfaces: ['mobile'], where: 'Κινητό: φόντο αυτής της πράξης.', need: 'optional' }),
  ]),
  // Νύχια
  ...['red', 'black', 'pink', 'burgundy', 'nude', 'fuchsia', 'palette'].map((c) => S(`nails_${c}`, `nails_${c}.jpg`, c === 'palette' ? 'Παλέτα χρωμάτων' : c, '💅 Χρώμα νυχιών', { surfaces: ['mobile', 'tv'], where: 'Δήλωση νυχιών στο κινητό και κλήρωση στην TV.' })),
  // Δοκιμασίες
  ...Object.entries(TRIAL_MECH).flatMap(([t, f]) => {
    const opt = EXTRA_TRIAL_MECH[t] ? { need: 'optional' } : {}; // 24.2.0 · Έξτρα δοκιμασίες: προαιρετικές φωτογραφίες
    return [
      S(`mech_${t}`, `${f}.jpg`, `${MECH_LABEL[t]} — κινητό`, '⛓️ Γύροι & δοκιμασίες', { surfaces: ['mobile'], where: 'Κινητό της παίκτριας τη στιγμή της δοκιμασίας.', ...opt }),
      S(`mech_${t}_tv`, `${f}_16x9.jpg`, `${MECH_LABEL[t]} — TV 16:9`, '⛓️ Γύροι & δοκιμασίες', { surfaces: ['tv'], where: 'TV τη στιγμή της δοκιμασίας.', ...opt }),
    ];
  }),
  // 18.0.0 · Κοπέλες του στούντιο (hostesses) που κρατούν τα κουτιά — PNG διάφανο ή καθαρό πράσινο φόντο (#00FF00)
  ...[1, 2, 3, 4, 5, 6].map((n) => S(`host_${n}`, `host_${n}.png`, `Κοπέλα στούντιο ${n} (με κουτί)`, '🎬 Στούντιο', { surfaces: ['tv'], where: 'TV: σκαλιά του Deal or No Deal, κρατά αριθμημένο κουτί.' })),
  // 19.0.0 · Νέες σκηνές (προαιρετικές: χωρίς φωτογραφία φαίνεται μόνο το στούντιο)
  ...[
    ['banker_call', 'jpg', 'Τηλεφώνημα του Τραπεζίτη', ['tv'], 'TV: όταν χτυπά το τηλέφωνο του Τραπεζίτη στο Deal or No Deal.'],
    ['gold_case', 'jpg', 'Χρυσή Βαλίτσα', ['tv', 'mobile'], 'TV & κινητά: όταν εμφανίζεται η Χρυσή Βαλίτσα.'],
    ['final_duel', 'jpg', 'Τελικός 2 φιναλίστ', ['tv'], 'TV: ο Τελικός με τις 2 φιναλίστ.'],
    ['invite_poster_bg', 'jpg', 'Φόντο πρόσκλησης', ['mobile', 'forms'], 'Φόντο της σελίδας VIP πρόσκλησης (φάκελος & φόρμα).'], // 32.9.5
    ['live_waiting', 'jpg', 'ΖΩΝΤΑΝΑ λινκ — αναμονή', ['mobile', 'tv'], 'Η δημόσια σελίδα ΖΩΝΤΑΝΑ πριν ξεκινήσει το παιχνίδι.'],
    ['bg_tv_trailer', 'jpg', 'TV — trailer πριν την έναρξη 16:9', ['tv'], 'TV: φόντο του trailer αναμονής (παίκτριες, ήπειροι, αντίστροφη μέτρηση).'], // 11.0.1
    ['bg_golden', 'jpg', 'TV — Χρυσή ερώτηση 16:9', ['tv'], 'TV: φόντο της Χρυσής ερώτησης.'], // 11.0.1
    ['bg_twist', 'jpg', 'TV — Γεγονός ηπείρου 16:9', ['tv'], 'TV: φόντο του Γεγονότος ηπείρου.'], // 11.0.1
    ['rsvp_bg', 'jpg', 'Επιβεβαίωση συμμετοχής — φόντο 9:16', ['mobile'], 'Κινητό: η σελίδα «Έρχομαι / Δεν έρχομαι» και το QR της πόρτας.'], // 11.0.1
    ['play_entry_bg', 'jpg', 'Είσοδος κινητού — φόντο 9:16', ['mobile'], 'Κινητό: η πρώτη σελίδα (ΕΙΣΟΔΟΣ ΠΑΙΚΤΡΙΑΣ / ΚΟΙΝΟ).'], // 8.1.0
    ['live_vote_bg', 'jpg', 'LIVE ψηφοφορία κοινού — φόντο 9:16', ['mobile'], 'Κινητό του κοινού: πίσω από την ψηφοφορία.'], // 8.1.0
    ['presenter', 'jpg', 'Παρουσιάστρια', ['mobile', 'tv'], 'Κινητό της Παρουσιάστριας & TV όταν παίρνει τον λόγο.'],
  ].map(([f, ext, l, surfaces, where]) => S(f, `${f}.${ext}`, l, '🎬 Στούντιο', { surfaces, where, need: 'optional' })),
  // 25.0.1 · οι 9 νέες στάσεις του 4ου Τροχού: ζεύγος κινητό 9:16 + TV 16:9
  ...Object.entries(WHEEL_PHOTO).filter(([id]) => NEW_W4.has(id)).flatMap(([, [f, l]]) => [
    S(f, `${f}.jpg`, `${l} — κινητό 9:16`, '🎡 Ποινές τροχού', { surfaces: ['mobile'], where: 'Κινητό της παίκτριας τη στιγμή που ο τροχός σταματά σε αυτή την ποινή.' }),
    S(`${f}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, '🎡 Ποινές τροχού', { surfaces: ['tv'], where: 'TV τη στιγμή που ο τροχός σταματά σε αυτή την ποινή.' }),
  ]),
  ...Object.entries(WHEEL_PHOTO).filter(([id]) => !NEW_W4.has(id)).map(([, v]) => v).filter(([f]) => !f.startsWith('shoe_')).map(([f, l]) => S(f, `${f}.jpg`, `${l} — τροχός 16:9`, '🎡 Ποινές τροχού', { surfaces: ['tv', 'mobile'], where: 'TV και κινητό τη στιγμή που ο τροχός σταματά σε αυτή την ποινή.' })),
  // 20.0.0 · Παπούτσια της βραδιάς (στυλ για δώρα & Γυάλινο γοβάκι, Ντουλάπα)
  ...SHOE_STYLES.map((st) => S(st.slot, `${st.slot}.jpg`, `${st.label} — 4:5`, '👠 Παπούτσια', { surfaces: ['mobile', 'tv'], where: 'Ερωτηματολόγιο δώρου στο κινητό, «Γυάλινο γοβάκι» στην TV.', need: 'optional' })),
  S('shoe_wardrobe', 'shoe_wardrobe.jpg', 'Η Ντουλάπα — 16:9', '👠 Παπούτσια', { surfaces: ['tv'], where: 'TV: η Ντουλάπα Δώρων / αποκάλυψη δώρου.', need: 'optional' }),
  S('shoe_swap', 'shoe_swap.jpg', 'Η Ντουλάπα — ανταλλαγή παπουτσιών 16:9', '👠 Παπούτσια', { surfaces: ['tv', 'mobile'], where: 'TV & κινητό: ποινή «Η Ντουλάπα» του 4ου Τροχού.', need: 'optional' }),
  ...Object.entries(MECH_EXTRA).flatMap(([k, [f, l]]) => [
    S(`mech_${k}`, `${f}.jpg`, `${l} — κινητό`, '⛓️ Γύροι & δοκιμασίες', { surfaces: ['mobile'], where: 'Κινητό.' }),
    S(`mech_${k}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, '⛓️ Γύροι & δοκιμασίες', { surfaces: ['tv'], where: 'TV.' }),
  ]),
  // 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα (Πόκερ Ψεμάτων, Ρουλέτα, Δίκη, Μαντείο, Κουλοχέρης, Θησαυροφυλάκιο, Έφοδος)
  ...X_GAME_PHOTOS.flatMap(([f, l]) => [
    S(f, `${f}.jpg`, `${l} — κινητό & Tablet`, '🎲 Παιχνίδια & Γεγονότα', { surfaces: ['mobile', 'tablet'], where: 'Κινητό & Tablet όσο παίζεται.', need: 'optional' }),
    S(`${f}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, '🎲 Παιχνίδια & Γεγονότα', { surfaces: ['tv'], where: 'TV όσο παίζεται.', need: 'optional' }),
  ]),
  // Κάρτες
  ...Object.entries(CARD_ART).flatMap(([id, f]) => [
    S(`cardart_${id}`, `${f}.jpg`, `${f.replace('card_', '').replace(/_/g, ' ')} — 4:5`, '🎴 Κάρτες παιχνιδιού', { surfaces: ['mobile', 'tablet'], where: 'Κινητό & Tablet όταν βγαίνει η κάρτα.', need: 'optional' }),
    S(`cardart_${id}_tv`, `${f}_16x9.jpg`, `${f.replace('card_', '').replace(/_/g, ' ')} — TV 16:9`, '🎴 Κάρτες παιχνιδιού', { surfaces: ['tv'], where: 'TV όταν βγαίνει η κάρτα.', need: 'optional' }),
  ]),
  // 21.0.0 · Φωτογραφίες έκδοσης 21 (ξεκίνημα, σενάρια, παιχνίδια ηπείρων, κάρτες, φινάλε)
  ...V21_PHOTOS.flatMap(([g, slot, title, where]) => [
    S(slot, `${slot}.jpg`, `${title} — κινητό & Tablet`, `🆕 v21 · ${g}`, { surfaces: ['mobile', 'tablet'], where, need: 'optional' }),
    S(`${slot}_tv`, `${slot}_16x9.jpg`, `${title} — TV 16:9`, `🆕 v21 · ${g}`, { surfaces: ['tv'], where, need: 'optional' }),
  ]),
  // 23.0.1 · Experience Website: Site, εμπειρίες, προσκλήσεις, σελίδες συμμετοχής, check-in
  ...S23_PHOTOS.flatMap(([g, slot, title, where]) => [
    S(slot, `${slot}.jpg`, `${title} — κινητό 9:16`, `🌐 23 · ${g}`, { surfaces: ['site'], where, need: 'optional' }),
    S(`${slot}_tv`, `${slot}_16x9.jpg`, `${title} — υπολογιστής / TV 16:9`, `🌐 23 · ${g}`, { surfaces: ['site'], where, need: 'optional' }),
  ]),
  ...media25.map(([id,file,group,label,aspect])=>S(id,file,label+' · '+aspect,'25 · '+group,{surfaces:[aspect==='9:16'?'mobile':'tv'],where:group+' · '+label,need:'optional'})),
  ...places365.flatMap(([id, section, label]) => [false,true].map(wide =>
    S(id+(wide?'_tv':''),id+(wide?'_16x9':'')+'.jpg',label+(wide?' · TV 16:9':' · Κινητό 9:16'),'365 · '+section,{surfaces:[wide?'tv':'mobile'],where:'365 Experience · '+section,need:'optional'}))),
  ...S232_PHOTOS.flatMap(([g, slot, title, where, surf]) => [ // 23.2.0
    S(slot, `${slot}.jpg`, `${title} — κινητό 9:16`, `📸 23.2 · ${g}`, { surfaces: [surf], where, need: 'optional' }),
    S(`${slot}_tv`, `${slot}_16x9.jpg`, `${title} — υπολογιστής / TV 16:9`, `📸 23.2 · ${g}`, { surfaces: [surf], where, need: 'optional' }),
  ]),
  // 25.0.0 · Φωτογραφία της αρχικής του Admin («Απόψε» → Άμεσο παιχνίδι): οι 5 κοπέλες δεμένες
  S('admin_hero', 'admin_hero.jpg', 'Admin · Αρχική — κινητό 9:16', '📸 Admin', { surfaces: ['mobile'], where: 'Admin → Απόψε, πάνω-πάνω (στο κινητό)', need: 'optional' }),
  S('admin_hero_tv', 'admin_hero_16x9.jpg', 'Admin · Αρχική — υπολογιστής 16:9', '📸 Admin', { surfaces: ['tv'], where: 'Admin → Απόψε, πάνω-πάνω (στον υπολογιστή)', need: 'optional' }),
  ...OLA5_PHOTOS.flatMap(([slot, title, where]) => [ // 23.3.5
    S(slot, `${slot}.jpg`, `${title} — κινητό 9:16`, '📸 Όλες δεμένες', { surfaces: ['mobile'], where, need: 'optional' }),
    S(`${slot}_tv`, `${slot}_16x9.jpg`, `${title} — TV 16:9`, '📸 Όλες δεμένες', { surfaces: ['tv'], where, need: 'optional' }),
  ]),
  // 13.3.0 · Βίντεο δοκιμασιών, καρτών και σκηνών ταινίας
  ...Object.values(TRIAL_VIDEO).flat().map(([id, f, l, no]) => MV(id, f, l, 'TV: παίζει τη στιγμή που ξεκινά η δοκιμασία (μεγάλη κάρτα γεγονότος).', no)),
  ...Object.values(CARD_VIDEO).flat().map(([id, f, l, no]) => MV(id, f, l, 'TV: παίζει τη στιγμή που βγαίνει η κάρτα.', no)),
  ...MOVIE_SCENE_VIDEO.map(([id, f, l, where, no]) => MV(id, f, l, where, no)),
  // 24.1.0 · Bachelorette: 73 θέσεις, ίδιες με τα αρχεία (μία χωρίς 16:9 → η TV δείχνει τη 9:16)
  ...BACH_PHOTOS.flatMap(([g, slot, title, where, noTv]) => [
    S(slot, `${slot}.jpg`, `${title} — κινητό & Tablet`, `👰 Bachelorette — ${g}`, { surfaces: ['mobile', 'tablet'], where, need: 'optional' }),
    ...(noTv ? [] : [S(`${slot}_tv`, `${slot}_16x9.jpg`, `${title} — TV 16:9`, `👰 Bachelorette — ${g}`, { surfaces: ['tv'], where, need: 'optional' })]),
  ]),
  // 29.0.0 · 💎 VIP πρόσκληση & VIP βραδιά
  // 31.3.0 · 👥 Ομαδικές Δοκιμασίες & 🎁 Μυστικό Κουτί (κινητό/Tablet 4:5 + TV 16:9)
  ...TEAM_PHOTOS.flatMap(([slot, f, l]) => [
    S(slot, `${f}.jpg`, `${l} — κινητό`, '👥 Ομαδικές & Μυστικό Κουτί', { surfaces: ['mobile'], where: 'Κινητό & Tablet τη στιγμή της ομαδικής δοκιμασίας / του κουτιού.', need: 'recommended' }),
    S(`${slot}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, '👥 Ομαδικές & Μυστικό Κουτί', { surfaces: ['tv'], where: 'TV τη στιγμή της ομαδικής δοκιμασίας / του κουτιού.', need: 'recommended' }),
  ]),
  // 32.6.0 · 🎮 Release 2.0 & 3.0 (κινητό/Tablet 4:5 + TV 16:9)
  ...GX_PHOTOS.flatMap(([slot, f, l, w]) => [
    S(slot, `${f}.jpg`, `${l} — κινητό`, GX_GROUP, { surfaces: ['mobile'], where: w, need: 'recommended' }),
    S(`${slot}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, GX_GROUP, { surfaces: ['tv'], where: w, need: 'recommended' }),
  ]),
  ...SA_PHOTOS.flatMap(([slot, f, l, w]) => [
    S(slot, `${f}.jpg`, `${l} — κινητό`, SA_GROUP, { surfaces: ['mobile'], where: w, need: 'recommended' }),
    S(`${slot}_tv`, `${f}_16x9.jpg`, `${l} — TV 16:9`, SA_GROUP, { surfaces: ['tv'], where: w, need: 'recommended' }),
  ]),
  // 33.2.0 · 🔒 Lockdown & Heels: οι φωτογραφίες του παιχνιδιού (ίδια εικόνα σε TV & κινητά)
  ...LK_PHOTOS.map(([k, l, g]) => S(LK_SLOT(k), `${LK_SLOT(k)}.jpg`, `${g} · ${l}`, LK_GROUP, { surfaces: ['tv', 'mobile'], where: 'Lockdown & Heels: TV, κινητά & Tablet τη στιγμή που ταιριάζει.', need: 'recommended' })),
  // 33.2.1 · μία φωτογραφία ανά κάρτα (33): φαίνεται πάνω στην κάρτα σε TV, κινητά & Tablet
  ...LK_DECK.map((c) => S(LK_SLOT(`card-${c.id}`), `${LK_SLOT(`card-${c.id}`)}.jpg`, `Κάρτες · ${c.t}`, LK_GROUP, { surfaces: ['tv', 'mobile'], where: 'Lockdown & Heels: πάνω στην κάρτα όσο παίζεται (TV, κινητά, Tablet).', need: 'recommended' })),
  ...VIP_PHOTOS.map(([slot, title]) => S(slot, `${slot}.jpg`, title, '💎 VIP', { surfaces: ['mobile'], where: slot.startsWith('vip_invite') ? 'VIP πρόσκληση (/vip/…): φάκελος και κάρτα στην κορυφή της φόρμας.' : 'VIP βραδιά.', need: 'optional' })),
  // 5.0 · εικόνα 5: φόντο-σκηνή για Mystery Box και Τουρνουά στην TV
  S('mbox_stage', 'mbox_stage_16x9.jpg', 'Σκηνή αποκάλυψης 16:9', '📦 Mystery Box & Τουρνουά', { surfaces: ['tv'], where: 'TV: φόντο της αποκάλυψης του Mystery Box.', need: 'recommended' }),
  S('tour_stage', 'tour_stage_16x9.jpg', 'Σκηνή τουρνουά 16:9', '📦 Mystery Box & Τουρνουά', { surfaces: ['tv'], where: 'TV: φόντο του πίνακα του Τουρνουά.', need: 'recommended' }),
  S('scan_vip_heels', 'scan_vip_heels.jpg', 'VIP Heels', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «VIP Heels» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  S('scan_lounge_mules', 'scan_lounge_mules.jpg', 'Lounge Mules', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «Lounge Mules» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  S('scan_lux_slippers', 'scan_lux_slippers.jpg', 'Luxury Slippers', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «Luxury Slippers» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  S('scan_fluffy_slides', 'scan_fluffy_slides.jpg', 'Fluffy Slides', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «Fluffy Slides» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  S('scan_glam_flats', 'scan_glam_flats.jpg', 'Glam Flats', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «Glam Flats» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  S('scan_barefoot', 'scan_barefoot.jpg', 'No-Slip Socks / Barefoot', '👣 Scanner', { surfaces: ['mobile', 'tv'], where: 'Κινητό & TV: κάρτα «No-Slip Socks / Barefoot» στο Scanner και στο Style Reveal.', need: 'recommended' }),
  // 6.2.0 · νέες θέσεις φωτογραφιών (επιλογή του Μάριου: 1, 5, 6, 7, 8, 10, 11, 13, 14)
  S('ng_card_sp1', 'ng_card_sp1.jpg', '🍾 Μπουκάλα · κάρτα 1', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp2', 'ng_card_sp2.jpg', '🍾 Μπουκάλα · κάρτα 2', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp3', 'ng_card_sp3.jpg', '🍾 Μπουκάλα · κάρτα 3', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp4', 'ng_card_sp4.jpg', '🍾 Μπουκάλα · κάρτα 4', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp5', 'ng_card_sp5.jpg', '🍾 Μπουκάλα · κάρτα 5', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp6', 'ng_card_sp6.jpg', '🍾 Μπουκάλα · κάρτα 6', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp7', 'ng_card_sp7.jpg', '🍾 Μπουκάλα · κάρτα 7', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp8', 'ng_card_sp8.jpg', '🍾 Μπουκάλα · κάρτα 8', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp9', 'ng_card_sp9.jpg', '🍾 Μπουκάλα · κάρτα 9', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp10', 'ng_card_sp10.jpg', '🍾 Μπουκάλα · κάρτα 10', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp11', 'ng_card_sp11.jpg', '🍾 Μπουκάλα · κάρτα 11', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp12', 'ng_card_sp12.jpg', '🍾 Μπουκάλα · κάρτα 12', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp13', 'ng_card_sp13.jpg', '🍾 Μπουκάλα · κάρτα 13', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp14', 'ng_card_sp14.jpg', '🍾 Μπουκάλα · κάρτα 14', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp15', 'ng_card_sp15.jpg', '🍾 Μπουκάλα · κάρτα 15', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp16', 'ng_card_sp16.jpg', '🍾 Μπουκάλα · κάρτα 16', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp17', 'ng_card_sp17.jpg', '🍾 Μπουκάλα · κάρτα 17', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp18', 'ng_card_sp18.jpg', '🍾 Μπουκάλα · κάρτα 18', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp19', 'ng_card_sp19.jpg', '🍾 Μπουκάλα · κάρτα 19', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp20', 'ng_card_sp20.jpg', '🍾 Μπουκάλα · κάρτα 20', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp21', 'ng_card_sp21.jpg', '🍾 Μπουκάλα · κάρτα 21', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp22', 'ng_card_sp22.jpg', '🍾 Μπουκάλα · κάρτα 22', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp23', 'ng_card_sp23.jpg', '🍾 Μπουκάλα · κάρτα 23', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp24', 'ng_card_sp24.jpg', '🍾 Μπουκάλα · κάρτα 24', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp25', 'ng_card_sp25.jpg', '🍾 Μπουκάλα · κάρτα 25', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp26', 'ng_card_sp26.jpg', '🍾 Μπουκάλα · κάρτα 26', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp27', 'ng_card_sp27.jpg', '🍾 Μπουκάλα · κάρτα 27', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp28', 'ng_card_sp28.jpg', '🍾 Μπουκάλα · κάρτα 28', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp29', 'ng_card_sp29.jpg', '🍾 Μπουκάλα · κάρτα 29', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_sp30', 'ng_card_sp30.jpg', '🍾 Μπουκάλα · κάρτα 30', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr1', 'ng_card_tr1.jpg', '🎭 Παγίδα 1', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr2', 'ng_card_tr2.jpg', '🎭 Παγίδα 2', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr3', 'ng_card_tr3.jpg', '🎭 Παγίδα 3', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr4', 'ng_card_tr4.jpg', '🎭 Παγίδα 4', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr5', 'ng_card_tr5.jpg', '🎭 Παγίδα 5', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr6', 'ng_card_tr6.jpg', '🎭 Παγίδα 6', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr7', 'ng_card_tr7.jpg', '🎭 Παγίδα 7', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr8', 'ng_card_tr8.jpg', '🎭 Παγίδα 8', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr9', 'ng_card_tr9.jpg', '🎭 Παγίδα 9', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr10', 'ng_card_tr10.jpg', '🎭 Παγίδα 10', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr11', 'ng_card_tr11.jpg', '🎭 Παγίδα 11', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr12', 'ng_card_tr12.jpg', '🎭 Παγίδα 12', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr13', 'ng_card_tr13.jpg', '🎭 Παγίδα 13', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr14', 'ng_card_tr14.jpg', '🎭 Παγίδα 14', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr15', 'ng_card_tr15.jpg', '🎭 Παγίδα 15', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_tr16', 'ng_card_tr16.jpg', '🎭 Παγίδα 16', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k1', 'ng_card_k1.jpg', '🔗 Κρίκος 1', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k2', 'ng_card_k2.jpg', '🔗 Κρίκος 2', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k3', 'ng_card_k3.jpg', '🔗 Κρίκος 3', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k4', 'ng_card_k4.jpg', '🔗 Κρίκος 4', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k5', 'ng_card_k5.jpg', '🔗 Κρίκος 5', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k6', 'ng_card_k6.jpg', '🔗 Κρίκος 6', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k7', 'ng_card_k7.jpg', '🔗 Κρίκος 7', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k8', 'ng_card_k8.jpg', '🔗 Κρίκος 8', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k9', 'ng_card_k9.jpg', '🔗 Κρίκος 9', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k10', 'ng_card_k10.jpg', '🔗 Κρίκος 10', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_card_k11', 'ng_card_k11.jpg', '🔗 Κρίκος 11', '🎲 Κάρτες 18+ παιχνιδιών 6.3', { surfaces: ['tv', 'mobile'], where: 'TV δίπλα στο κείμενο της κάρτας & κινητό πάνω από την κάρτα.', need: 'recommended' }),
  S('ng_spin_bg', 'ng_spin_bg.jpg', '🍾 Spin & Temptation · φόντο TV', '🎲 Νέα 18+ παιχνίδια 6.3', { surfaces: ['tv'], where: 'TV: φόντο του παιχνιδιού 6 (μπουκάλα).', need: 'recommended' }),
  S('ng_mole_bg', 'ng_mole_bg.jpg', '🎭 Υποκόπτης · φόντο TV', '🎲 Νέα 18+ παιχνίδια 6.3', { surfaces: ['tv'], where: 'TV: φόντο του παιχνιδιού 7.', need: 'recommended' }),
  S('ng_mole_alarm', 'ng_mole_alarm.jpg', '🎭 Συναγερμός Υποκόπτη', '🎲 Νέα 18+ παιχνίδια 6.3', { surfaces: ['tv'], where: 'TV: εικόνα δίπλα στον «Συναγερμό Υποκόπτη» όταν οπλίζεται παγίδα.', need: 'recommended' }),
  S('ng_mole_vote', 'ng_mole_vote.jpg', '🎭 Ψηφοφορία Υποκόπτη', '🎲 Νέα 18+ παιχνίδια 6.3', { surfaces: ['tv'], where: 'TV: εικόνα στη σκηνή/ψηφοφορία πριν την αποκάλυψη.', need: 'recommended' }),
  S('ng_chain_bg', 'ng_chain_bg.jpg', '🔗 Η Αλυσίδα · φόντο TV', '🎲 Νέα 18+ παιχνίδια 6.3', { surfaces: ['tv'], where: 'TV: φόντο του παιχνιδιού 8 (11 κρίκοι).', need: 'recommended' }),
  S('lobby_1', 'lobby_1.jpg', 'Lobby κινητού · 1', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Κινητό: φόντο του Lobby πριν ξεκινήσει (εναλλάσσονται 1→2→3).', need: 'recommended' }),
  S('lobby_2', 'lobby_2.jpg', 'Lobby κινητού · 2', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Κινητό: φόντο του Lobby πριν ξεκινήσει.', need: 'recommended' }),
  S('lobby_3', 'lobby_3.jpg', 'Lobby κινητού · 3', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Κινητό: φόντο του Lobby πριν ξεκινήσει.', need: 'recommended' }),
  S('bg_tv_waiting', 'bg_tv_waiting.jpg', 'TV — αναμονή με QR', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: φόντο όσο μπαίνουν οι παίκτριες (πριν ξεκινήσει).', need: 'recommended' }),
  S('bg_tv_stop', 'bg_tv_stop.jpg', 'TV — ΣΤΟΠ / παύση', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: σε όλη την οθόνη όταν πατάς ΣΤΟΠ.', need: 'recommended' }),
  S('bg_tv_vote', 'bg_tv_vote.jpg', 'TV — ψηφοφορία', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: φόντο όσο ψηφίζουν.', need: 'recommended' }),
  S('bg_tv_style', 'bg_tv_style.jpg', 'TV — Style Reveal', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: φόντο του «Με τι ήρθε η καθεμία».', need: 'recommended' }),
  S('lounge_0', 'lounge_0.jpg', 'Κάρτα Lounge 1', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #1 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_1', 'lounge_1.jpg', 'Κάρτα Lounge 2', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #2 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_2', 'lounge_2.jpg', 'Κάρτα Lounge 3', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #3 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_3', 'lounge_3.jpg', 'Κάρτα Lounge 4', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #4 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_4', 'lounge_4.jpg', 'Κάρτα Lounge 5', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #5 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_5', 'lounge_5.jpg', 'Κάρτα Lounge 6', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #6 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_6', 'lounge_6.jpg', 'Κάρτα Lounge 7', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #7 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_7', 'lounge_7.jpg', 'Κάρτα Lounge 8', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #8 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_8', 'lounge_8.jpg', 'Κάρτα Lounge 9', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #9 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_9', 'lounge_9.jpg', 'Κάρτα Lounge 10', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #10 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_10', 'lounge_10.jpg', 'Κάρτα Lounge 11', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #11 στο Διάλειμμα.', need: 'recommended' }),
  S('lounge_11', 'lounge_11.jpg', 'Κάρτα Lounge 12', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv', 'mobile'], where: 'TV & κινητά: φωτογραφία της κάρτας Lounge #12 στο Διάλειμμα.', need: 'recommended' }),
  S('tour_r1', 'tour_r1.jpg', 'Τουρνουά · προκριματικά', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: πάνω από τη στήλη των προκριματικών στον πίνακα.', need: 'recommended' }),
  S('tour_r2', 'tour_r2.jpg', 'Τουρνουά · ημιτελικός', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: πάνω από τη στήλη του ημιτελικού.', need: 'recommended' }),
  S('tour_r3', 'tour_r3.jpg', 'Τουρνουά · τελικός', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['tv'], where: 'TV: πάνω από τη στήλη του τελικού.', need: 'recommended' }),
  S('form_me', 'form_me.jpg', 'Φόρμα · Στοιχεία', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Φόρμα: πάνω από τη σελίδα «Στοιχεία».', need: 'recommended' }),
  S('form_look', 'form_look.jpg', 'Φόρμα · Εμφάνιση', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Φόρμα: πάνω από τη σελίδα «Εμφάνιση».', need: 'recommended' }),
  S('form_game', 'form_game.jpg', 'Φόρμα · Παιχνίδι', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Φόρμα: πάνω από τη σελίδα «Παιχνίδι».', need: 'recommended' }),
  S('form_prefs', 'form_prefs.jpg', 'Φόρμα · Προτιμήσεις', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Φόρμα: πάνω από τη σελίδα «Προτιμήσεις».', need: 'recommended' }),
  S('form_consent', 'form_consent.jpg', 'Φόρμα · Δηλώσεις', '📸 Νέες φωτογραφίες 6.2', { surfaces: ['mobile'], where: 'Φόρμα: πάνω από τη σελίδα «Δηλώσεις».', need: 'recommended' }),
];
