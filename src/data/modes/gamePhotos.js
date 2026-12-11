// 32.6.0 · Release 3.0 Beta 6 · 🖼️ Φωτογραφίες για ΟΛΑ τα νέα του Release 2.0 & 3.0.
// [slot, αρχείο χωρίς κατάληξη, τίτλος, πού φαίνεται] · κάθε θέμα: κινητό/Tablet 4:5 (slot) + TV 16:9 (slot_tv).
// Admin → Χάρτης media → «🎮 Release 2.0 & 3.0». Μετρούν στα «Λείπουν». Prompts: 32.6.0_PROMPTS_ΦΩΤΟΓΡΑΦΙΕΣ_R2_R3.txt
export const GX_GROUP = '🎮 Release 2.0 & 3.0';
export const GX_PHOTOS = [
  // Release 2.0
  ['gx_mini_duel', 'gx_mini_duel', '⚔️ Μονομαχία mini-game', 'TV: φόντο της μονομαχίας 1P vs 2P · κινητά των δύο'],
  ['gx_sudden', 'gx_sudden_death', '⚡ Ξαφνικός θάνατος', 'TV: φόντο του ξαφνικού θανάτου · κινητά'],
  ['gx_streak', 'gx_streak_fire', '🔥 STREAK', 'TV: στο συννεφάκι του σχολιαστή όταν πιάνει STREAK'],
  ['gx_levelup', 'gx_level_up', '🆙 LEVEL UP', 'TV: φόντο των μπαρών XP στο κλείσιμο της πράξης'],
  ['gx_powerup', 'gx_board_powerups', '⚡ Power-ups ταμπλό', 'Κινητό: πάνω από τα power-ups · TV: στο συννεφάκι όταν μαζεύεται power-up'],
  ['gx_class', 'gx_character_select', '🎭 Επιλογή χαρακτήρα', 'Κινητό: πάνω από την επιλογή χαρακτήρα'],
  // Release 3.0 · Beta 1
  ['gx_speed', 'gx_speed_round', '⚡ Speed round', 'TV: φόντο του Speed round · κινητά'],
  ['gx_pause_food', 'gx_pause_food', '🍽️ Διάλειμμα φαγητού', 'TV & κινητά όσο κρατά η παύση'],
  ['gx_pause_bath', 'gx_pause_bath', '🚿 Διάλειμμα μπάνιου', 'TV & κινητά όσο κρατά η παύση'],
  ['gx_pause_coffee', 'gx_pause_coffee', '☕ Διάλειμμα καφέ', 'TV & κινητά όσο κρατά η παύση'],
  // Beta 2 · 48h / 72h
  ['gx_ch_capture', 'gx_chapter_capture', '📖 Κεφάλαιο «Η Σύλληψη»', 'TV: κάρτα κεφαλαίου (αρχή/τέλος μέρας)'],
  ['gx_ch_escape', 'gx_chapter_escape', '📖 Κεφάλαιο «Η Απόδραση»', 'TV: κάρτα κεφαλαίου (αρχή/τέλος μέρας)'],
  ['gx_ch_takeover', 'gx_chapter_takeover', '📖 Κεφάλαιο «Η Κατάληψη»', 'TV: κάρτα κεφαλαίου (αρχή/τέλος μέρας)'],
  ['gx_court', 'gx_night_court', '⚖️ Βραδινή δίκη', 'TV: «ΕΝΟΧΗ» · TV: στο συννεφάκι'],
  ['gx_guard', 'gx_night_guard', '🛡️ Φρουρός της νύχτας', 'Κινητό του φρουρού'],
  ['gx_daygift', 'gx_day_gift', '🎁 Δώρο μέρας', 'TV: στο συννεφάκι όταν δίνεται το δώρο'],
  ['gx_jail', 'gx_jail', '⛓️ Φυλακή', 'Κινητό: «ΕΙΣΑΙ ΦΥΛΑΚΗ» · TV: στο συννεφάκι'],
  ['gx_jail_souvla', 'gx_jail_souvla', '🍢 Φυλακή · μεταφορά σε σούβλα', 'TV & κινητό της φυλακισμένης μέχρι να μεταφερθεί'], // 32.9.2
  ['gx_transfer', 'gx_penalty_transfer', '🔁 Μεταφορά ποινής', 'Κινητό: μεταφορά · TV: στο συννεφάκι'],
  ['gx_endurance', 'gx_endurance_hogtie', '⏱ Δοκιμασία αντοχής', 'TV: φόντο της αντοχής · κινητά'],
  ['gx_cup', 'gx_final_cup', '🏆 Τελικό τουρνουά', 'TV: φόντο του πίνακα του τουρνουά'],
  // Beta 3 · Επιτραπέζια & ίντριγκες
  ['gx_mono', 'gx_monopoly', '🏠 Μονόπολη', 'TV: φόντο του ταμπλό · κινητά'],
  ['gx_mono_chance', 'gx_monopoly_chance', '❓ Μονόπολη · Τύχη', 'TV: όταν τραβιέται κάρτα Τύχης'],
  ['gx_mono_chest', 'gx_monopoly_chest', '💰 Μονόπολη · Κοινωνικό Ταμείο', 'TV: όταν τραβιέται κάρτα Ταμείου'],
  ['gx_snake', 'gx_snakes_ladders', '🐍 Φιδάκι', 'TV: φόντο του ταμπλό · κινητά'],
  ['gx_snake_ladder', 'gx_snakes_ladder_up', '🪜 Φιδάκι · σκάλα', 'TV: όταν μια παίκτρια ανεβαίνει σκάλα'],
  ['gx_snake_bite', 'gx_snakes_bite', '🐍 Φιδάκι · φίδι', 'TV: όταν μια παίκτρια πέφτει σε φίδι'],
  ['gx_ambush', 'gx_ambush', '🪤 Ενέδρα', 'TV: «ΕΝΕΔΡΑ!» · κινητό αυτής που την κρύβει'],
  ['gx_ambush_souvla', 'gx_ambush_souvla', '🍢 Ενέδρα · σούβλα στο επόμενο τετράγωνο', 'TV & κινητό αυτής που έπεσε στην ενέδρα μέχρι να μεταφερθεί'], // 32.9.2
  ['gx_ally_loyal', 'gx_alliance_loyal', '🤝 Συμμαχία · πίστη', 'TV: αποκάλυψη «ΠΙΣΤΕΣ» · κινητά'],
  ['gx_ally_betray', 'gx_alliance_betray', '🗡️ Συμμαχία · προδοσία', 'TV: αποκάλυψη «ΠΡΟΔΟΣΙΑ»'],
  // Beta 4 · Mini-games & συλλογή
  ['gx_mini_beat', 'gx_mini_beat', '🥁 Mini-game Ρυθμός', 'TV & κινητά όσο παίζεται'],
  ['gx_mini_tilt', 'gx_mini_tilt', '⚖️ Mini-game Ζυγαριά', 'TV & κινητά όσο παίζεται'],
  ['gx_mini_memory', 'gx_mini_memory', '🧠 Mini-game Μνήμη χρωμάτων', 'TV & κινητά όσο παίζεται'],
  ['gx_mini_react', 'gx_mini_react', '⚡ Mini-game Αντίδραση', 'TV & κινητά όσο παίζεται'],
  ['gx_party', 'gx_party_all_together', '🎉 Όλες μαζί', 'TV: φόντο της ζωντανής κατάταξης · κινητά'],
  ['gx_series', 'gx_card_series', '🃏 Σειρά καρτών ολοκληρώθηκε', 'TV: «ΣΕΙΡΑ ΟΛΟΚΛΗΡΩΘΗΚΕ» · κινητό: η συλλογή μου'],
];
// Για το συννεφάκι του σχολιαστή: ποια γραμμή ημερολογίου δείχνει ποια φωτογραφία.
export const COMMENT_PHOTO = [
  [/STREAK/, 'gx_streak'], [/LEVEL UP/, 'gx_levelup'], [/Power-up|Ασπίδα|Διπλό ζάρι|Κλοπή 2/, 'gx_powerup'],
  [/ΒΡΑΔΙΝΗ ΔΙΚΗ|Βραδινή δίκη|ΕΝΟΧΗ/, 'gx_court'], [/Δώρο μέρας/, 'gx_daygift'], [/ΦΥΛΑΚΗ|Εγγύηση|ΑΠΟΔΡΑΣΗ/, 'gx_jail'],
  [/Μεταφορά ποινής|ΑΝΤΙ-ΜΕΤΑΦΟΡΑ/, 'gx_transfer'], [/ΕΝΕΔΡΑ/, 'gx_ambush'], [/φρουρός/i, 'gx_guard'],
];
export const commentPhoto = (text = '') => COMMENT_PHOTO.find(([re]) => re.test(text))?.[1] || null;
