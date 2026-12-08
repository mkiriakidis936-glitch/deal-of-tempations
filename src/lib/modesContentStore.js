import { useEffect, useState } from 'react';
import { appApi } from '@/api/apiClient';
import * as EXT from '@/data/modes/extendedContent';
import * as LD from '@/data/modes/lockdownContent';
import * as LG from '@/data/modes/loungeContent';
import * as VL from '@/data/modes/villaContent';
import * as MV from '@/data/modes/campaignContent';
import * as MG from '@/data/modes/movieGames';
import * as MB from '@/data/modes/movieBoard';
import * as BA from '@/data/bachelorette'; // 24.1.0 · κείμενα Bachelorette
import { fixBrand } from '@/lib/brandName';
import * as GD from '@/data/modes/guide23';
import * as VC21 from '@/data/modes/v21Cards'; // 23.0.0 · Κάρτες Δράσης / Ληστείας / Γεγονότα
import * as VO from '@/data/modes/voiceLines'; // 23.1.0 · κείμενα εκφώνησης
import { TEN_GAMES } from '@/data/modes/tenGames'; // 23.1.0 · Ρουλέτα Μέρας

// Λίστες περιεχομένου των νέων modes που επεξεργάζονται από Admin → 🎮 Νέα Modes.
// Οι αλλαγές αποθηκεύονται στο AppSetting (key modes_content) και εφαρμόζονται "επί τόπου" στις λίστες.
export const MODES_KEY = 'modes_content';

const T = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const A = (key, label, extra = {}) => ({ key, label, type: 'area', ...extra });
const N = (key, label, extra = {}) => ({ key, label, type: 'number', ...extra });
const C = (key, label) => ({ key, label, type: 'check' });
const I = (key = 'image', label = 'Εικόνα κάρτας') => ({ key, label, type: 'image' });

export const COLLECTIONS = [
  { id: 'glam_cards', group: '💅 Πιτζάμες & Πεντικιούρ (Πράξη 1)', label: 'Κάρτες Διαδρομής Γκλαμ', arr: EXT.GLAM_CARDS, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'chaos_cards', group: '💅 Πιτζάμες & Πεντικιούρ (Πράξη 1)', label: 'Κάρτες Διαδρομής Χάους', arr: EXT.CHAOS_CARDS, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), C('restraint', 'Έχει δέσιμο (δείχνει υπενθύμιση ασφάλειας)'), C('trap', 'Παγίδα γαργαλητού (πληρώνεις 2 tokens)'), I()] },
  { id: 'secret_missions', group: '💅 Πιτζάμες & Πεντικιούρ (Πράξη 1)', label: 'Μυστικές αποστολές (κινητό)', arr: EXT.SECRET_MISSIONS, blank: { id: '', title: '', text: '', reward: 2, mins: 5 }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο που βλέπει στο κινητό'), N('reward', 'Μάρκες Γκλαμ επιτυχίας'), N('mins', 'Λεπτά διορίας'), I()] },
  { id: 'chaos_powers', group: '💅 Πιτζάμες & Πεντικιούρ (Πράξη 1)', label: 'Δυνάμεις Χάους', arr: EXT.CHAOS_POWERS, fixedItems: true, blank: {}, fields: [T('name', 'Όνομα'), T('icon', 'Εικονίδιο'), A('text', 'Περιγραφή')] },
  { id: 'shop_items', group: '💅 Πιτζάμες & Πεντικιούρ (Πράξη 1)', label: 'Κατάστημα Μαρκών Γκλαμ', arr: EXT.SHOP, fixedItems: true, blank: {}, fields: [T('name', 'Όνομα'), T('icon', 'Εικονίδιο'), N('cost', 'Κόστος tokens'), A('desc', 'Περιγραφή'), C('needsTarget', 'Απαιτεί επιλογή συμπαίκτριας')] },
  { id: 'blind_textures', group: '🌙 Μεταμεσονύχτιο Θησαυροφυλάκιο (Πράξη 2)', label: 'Blind ASMR υφές', arr: EXT.BLIND_TEXTURES, blank: { id: '', name: '', text: '' }, fields: [T('name', 'Όνομα'), A('text', 'Περιγραφή')] },
  { id: 'whisper_questions', group: '🌙 Μεταμεσονύχτιο Θησαυροφυλάκιο (Πράξη 2)', label: 'Ερωτήσεις «Μεταμεσονύχτιοι Ψίθυροι»', arr: EXT.WHISPER_QUESTIONS, strings: true },
  { id: 'asmr_clips', group: '🌙 Μεταμεσονύχτιο Θησαυροφυλάκιο (Πράξη 2)', label: 'Κλιπ ASMR', arr: EXT.ASMR_CLIPS, blank: { id: '', say: '', keyword: '', hint: '' }, fields: [T('say', 'Φράση ψιθύρου'), T('keyword', 'Λέξη-κλειδί'), T('hint', 'Τύπος ήχου')] },
  { id: 'morning_clues', group: '☀️ Πρωινή Απόδραση (Πράξη 4)', label: 'Ψήγματα πρωινού', arr: EXT.MORNING_CLUES, blank: { id: '', app: '', where: '' }, fields: [T('app', 'Στοιχείο στην εφαρμογή'), A('where', 'Πού κρύβεται το ψηφίο')] },
  { id: 'vip_vault', group: '☀️ Πρωινή Απόδραση (Πράξη 4)', label: 'VIP Θησαυροφυλάκιο κάρτες', arr: EXT.VIP_VAULT, strings: true },
  { id: 'lockdown_settings', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Βασικές ρυθμίσεις Κλειδώματος', arr: [LD.getLockdownSettings()], fixedItems: true, blank: {}, validate: (items) => /^\d{4}$/.test(items[0]?.exitCode || '') ? null : 'Ο κωδικός εξόδου πρέπει να αποτελείται από ακριβώς 4 ψηφία.', fields: [T('exitCode', 'Κωδικός εξόδου (4 ψηφία)'), A('message', 'Μήνυμα έναρξης')], toRuntime: (items) => { LD.applyLockdownSettings(items[0] || {}); return [LD.getLockdownSettings()]; } },
  { id: 'binding_options', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Επιλογές δεσίματος', arr: LD.BINDING_OPTIONS, strings: true },
  { id: 'movie_cards', group: '🎬 DEAL OF TEMPATIONS', label: 'Κάρτες διαλόγου, ρίσκου & ψηφοφοριών', arr: MV.MOVIE_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο στην TV')] },
  { id: 'movie_trials', group: '🎬 DEAL OF TEMPATIONS', label: 'Σωματικές δοκιμασίες (κείμενα)', arr: MV.TRIALS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο στην TV'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'movie_missions', group: '🎬 DEAL OF TEMPATIONS', label: 'Μυστικές αποστολές (κινητό)', arr: MV.MOVIE_MISSIONS, blank: { id: '', title: '', text: '', reward: 2, mins: 60 }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο που βλέπει στο κινητό'), N('reward', 'Πόντοι επιτυχίας'), N('mins', 'Λεπτά διορίας')] },
  // 23.1.0 · Updates: κουμπιά αποτελεσμάτων καρτών (Ενότητα 15), Ρουλέτα Μέρας 1–12, κείμενα εκφώνησης TV
  { id: 'movie_card_buttons', group: '🎬 DEAL OF TEMPATIONS', label: 'Κουμπιά αποτελεσμάτων καρτών (Tablet)', arr: MV.movieCardOptItems(), targetArr: [], fixedItems: true, blank: {}, fields: [T('card', 'Κάρτα', { readOnly: true }), T('label', 'Κείμενο κουμπιού'), N('points', 'Πόντοι'), N('loot', 'Λεία'), N('tokens', 'Tokens'), N('wanted', 'Wanted'), N('zones', 'Ζώνες'), N('bonus', 'Μπόνους φινάλε')], toRuntime: (items) => MV.applyMovieCardOpts(items) },
  { id: 'v23_twist_cards', group: '🎬 DEAL OF TEMPATIONS', label: 'Κάρτες Ανατροπής 01–07', arr: VC21.v21CardTextItems((c) => c.kind === 'twist' && /^t\d+$/.test(c.id)), targetArr: [], fixedItems: true, blank: {}, fields: [T('no', 'Αριθμός', { readOnly: true }), T('name', 'Τίτλος'), A('text', 'Κείμενο')], toRuntime: (items) => VC21.applyV21CardTexts(items) },
  { id: 'day_roulette', group: '🎬 DEAL OF TEMPATIONS', label: 'Ρουλέτα Μέρας / Πρωινού 1–12 (48h & 72h)', arr: TEN_GAMES.find((g) => g.dayAlt).dayAlt.list, strings: true },
  { id: 'voice_lines', group: '🎬 DEAL OF TEMPATIONS', label: 'Κείμενα εκφώνησης (TV & παρουσιάστρια)', arr: VO.voiceItems(), targetArr: [], fixedItems: true, blank: {}, fields: [T('label', 'Στιγμή', { readOnly: true }), A('text', 'Ατάκα')], toRuntime: (items) => VO.applyVoiceItems(items) },
  // 23.0.0 · Question Bank του Οδηγού (Παιχνίδι 2 & 4)
  { id: 'v23_action_cards', group: '🎬 DEAL OF TEMPATIONS', label: '12 Κάρτες Δράσης (Οδηγός)', arr: VC21.v21CardTextItems((c) => c.kind === 'action'), targetArr: [], fixedItems: true, blank: {}, fields: [T('no', 'Αριθμός', { readOnly: true }), T('name', 'Τίτλος'), A('text', 'Κείμενο')], toRuntime: (items) => VC21.applyV21CardTexts(items) },
  { id: 'v23_heist_cards', group: '🎬 DEAL OF TEMPATIONS', label: '12 Κάρτες Ληστείας (Οδηγός)', arr: VC21.v21CardTextItems((c) => /^gh\d+$/.test(c.id)), targetArr: [], fixedItems: true, blank: {}, fields: [T('no', 'Αριθμός', { readOnly: true }), T('name', 'Τίτλος'), A('text', 'Κείμενο')], toRuntime: (items) => VC21.applyV21CardTexts(items) },
  { id: 'v23_event_cards', group: '🎬 DEAL OF TEMPATIONS', label: 'Ειδικά Γεγονότα (Διπλά Εντάλματα, Ανατροπή Κορυφής, Συμφωνίες 60″)', arr: VC21.v21CardTextItems((c) => /^ev\d+$/.test(c.id)), targetArr: [], fixedItems: true, blank: {}, fields: [T('no', 'Αριθμός', { readOnly: true }), T('name', 'Τίτλος'), A('text', 'Κείμενο')], toRuntime: (items) => VC21.applyV21CardTexts(items) },
  { id: 'guide_bank_exnext', group: '🎬 DEAL OF TEMPATIONS', label: 'Τράπεζα Ερωτήσεων · Ex vs Next & Let\'s Get Deep (Παιχνίδι 2)', arr: GD.BANK_EXNEXT, strings: true },
  { id: 'guide_bank_camera', group: '🎬 DEAL OF TEMPATIONS', label: 'Τράπεζα Ερωτήσεων · Camera Roll & Κινητό 18+ (Παιχνίδια 2 & 4)', arr: GD.BANK_CAMERA, strings: true },
  { id: 'guide_bank_mostlikely', group: '🎬 DEAL OF TEMPATIONS', label: 'Τράπεζα Ερωτήσεων · Πιο Πιθανό Να… 18+ (Παιχνίδι 2)', arr: GD.BANK_MOSTLIKELY, strings: true },
  { id: 'movie_wheel1', group: '🎬 DEAL OF TEMPATIONS', label: '1ος Τροχός — Οι Ποινές στην Αρχή', arr: MG.WHEELS[0].items, fixedItems: true, blank: {}, fields: [T('title', 'Ποινή'), A('tv', 'Κείμενο TV'), A('mobile', 'Κείμενο κινητού'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'movie_wheel2', group: '🎬 DEAL OF TEMPATIONS', label: '2ος Τροχός — Οι Ποινές στη Συνέχεια', arr: MG.WHEELS[1].items, fixedItems: true, blank: {}, fields: [T('title', 'Ποινή'), A('tv', 'Κείμενο TV'), A('mobile', 'Κείμενο κινητού'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'movie_wheel3', group: '🎬 DEAL OF TEMPATIONS', label: '3ος Τροχός — Οι Ποινές (Πράξεις)', arr: MG.WHEELS[2].items, fixedItems: true, blank: {}, fields: [T('title', 'Ποινή'), A('tv', 'Κείμενο TV'), A('mobile', 'Κείμενο κινητού'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'movie_board', group: '🎬 DEAL OF TEMPATIONS', label: 'Ταμπλό & Ζάρι — 18 τετράγωνα ηπείρου', arr: MB.BOARD_SQUARES, fixedItems: true, blank: {}, fields: [T('kind', 'Μηχανισμός (σταθερός)', { readOnly: true }), T('title', 'Τίτλος τετραγώνου'), A('tv', 'Κείμενο TV'), A('mobile', 'Κείμενο κινητού'), T('value', 'Τιμή (πόντοι / λεία / αριθμός Τροχού 1–3)')] },
  { id: 'movie_games', group: '🎬 DEAL OF TEMPATIONS', label: 'Τα 4 παιχνίδια', arr: MG.GAMES, fixedItems: true, blank: {}, fields: [T('icon', 'Εικονίδιο'), T('name', 'Όνομα'), A('text', 'Περιγραφή')] },
  { id: 'movie_dond_boxes', group: '🎬 DEAL OF TEMPATIONS', label: 'Deal or No Deal — 16 κουτιά', arr: MG.DOND_BOXES, fixedItems: true, blank: {}, fields: [T('label', 'Περιεχόμενο κουτιού'), N('value', 'Αξία (κατάταξη στον πίνακα)'), N('wheel', 'Τροχός ποινής (1–3, κενό = κανένας)')] },
  { id: 'movie_dond_offers', group: '🎬 DEAL OF TEMPATIONS', label: 'Deal or No Deal — έτοιμες προσφορές τραπεζίτη', arr: MG.DOND_OFFERS, strings: true },
  { id: 'movie_guess_items', group: '🎬 DEAL OF TEMPATIONS', label: 'Μάντεψε τι είναι — αντικείμενα', arr: MG.GUESS_ITEMS, strings: true },
  { id: 'movie_texts', group: '🎬 DEAL OF TEMPATIONS', label: 'Όλα τα κείμενα-διαταγές (TV & κινητό)', arr: MG.movieTextItems(), targetArr: [], fixedItems: true, blank: {}, fields: [T('where', 'Πού εμφανίζεται', { readOnly: true }), A('text', 'Κείμενο')], toRuntime: (items) => MG.applyMovieTexts(items) },
  { id: 'bach_missions', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Μυστικές αποστολές', arr: BA.BACH_MISSIONS, blank: { id: '', title: '', text: '', reward: 2, mins: 60 }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('reward', 'Πόντοι επιτυχίας'), N('mins', 'Λεπτά διορίας')] },
  { id: 'bach_votes', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Ψηφοφορίες παρέας', arr: BA.PARTY_VOTES, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_games', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Τα 5 παιχνίδια', arr: BA.GAMES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), A('score', 'Βαθμολογία')] },
  { id: 'bach_cards', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Κάρτες Νύφης', arr: BA.BRIDE_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_dilemmas', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Διλήμματα 18+', arr: BA.DILEMMAS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_scenes', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Βραδινές Σκηνές', arr: BA.NIGHT_SCENES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'bach_karaoke', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Karaoke', arr: BA.KARAOKE, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'bach_oaths', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Όρκοι', arr: BA.OATHS, fixedItems: true, blank: {}, fields: [A('text', 'Όρκος')] },
  { id: 'bach_stage1', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Ξεκίνημα · Στάδιο 1', arr: BA.STAGE1.questions, fixedItems: true, blank: {}, fields: [A('q', 'Ερώτηση'), T('note', 'Σημείωση')] },
  { id: 'bach_stage2', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Ξεκίνημα · Στάδιο 2', arr: BA.STAGE2.questions, strings: true },
  { id: 'bach_groom', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Ο Γαμπρός ή ο Πρώην;', arr: BA.GROOM_OR_EX, strings: true },
  { id: 'bach_trials', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Δοκιμασίες', arr: BA.ALL_TRIALS.map((t) => ({ ...t })), targetArr: BA.ALL_TRIALS, toRuntime: BA.applyBachTrials, fixedItems: true, blank: {}, fields: [T('title', 'Δοκιμασία'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'bach_texts', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Θησαυρός & Κλέφτες', arr: BA.bachTextItems(), targetArr: [], toRuntime: BA.applyBachTexts, fixedItems: true, blank: {}, fields: [T('where', 'Πού εμφανίζεται', { readOnly: true }), A('text', 'Κείμενο')] },
  { id: 'villa2_questions', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '20 σκληρές ερωτήσεις 18+ (Ανάκριση · Truth · Πειράγματα)', arr: VL.VILLA_QUESTIONS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_dares', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '20 τολμηρά Dares 18+ & πειράγματα', arr: VL.VILLA_DARES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_nails', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '15 κάρτες σαγιονάρες, χρώμα νυχιών, δεσίματα & μύτες', arr: VL.VILLA_NAIL_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_flirt', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '20 ερωτήσεις 18+ φλερτ, σαγιονάρες, νύχια & ίντριγκα', arr: VL.VILLA_FLIRT_QUESTIONS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_commands', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '15 κάρτες Απόλυτων Διαταγών & Σκληρών Τιμωριών', arr: VL.VILLA_COMMAND_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_hunt', group: '🏝️ Κατάληψη της Βίλας 48/72', label: '10 κάρτες Κυνήγι Ψηφίου & Τυφλή Ταυτοποίηση', arr: VL.VILLA_HUNT_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_night', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Νυχτερινές δοκιμασίες', arr: VL.VILLA_NIGHT_CHALLENGES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_special', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Ειδικές κάρτες μηχανισμών', arr: VL.VILLA_SPECIAL_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'villa2_royal', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Απόλυτες Διαταγές (Βασιλικές Εντολές)', arr: VL.VILLA_ROYAL_COMMANDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Εντολή')] },
  { id: 'villa2_twists', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Ανατροπές', arr: VL.VILLA_TWISTS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Τι γίνεται'), A('tv', 'Μήνυμα TV')] },
  { id: 'villa2_wheel', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Τροχός Τιμωρίας', arr: VL.VILLA_PUNISH_WHEEL, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Τιμωρία'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'villa2_missions', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Μυστικές αποστολές (κινητό)', arr: VL.VILLA_MISSIONS, blank: { id: '', title: '', text: '', mins: 60 }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο που βλέπει στο κινητό'), N('mins', 'Λεπτά διορίας'), I()] },
  { id: 'villa2_roles', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Μυστικοί ρόλοι', arr: VL.VILLA_ROLES, fixedItems: true, blank: {}, fields: [T('icon', 'Εικονίδιο'), T('name', 'Όνομα'), A('text', 'Τι μπορεί να κάνει')] },
  { id: 'villa2_alerts', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Έτοιμες ειδοποιήσεις κινητών', arr: VL.VILLA_ALERTS, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Μήνυμα')] },
  { id: 'villa2_awards', group: '🏝️ Κατάληψη της Βίλας 48/72', label: 'Τελικά βραβεία', arr: VL.VILLA_AWARDS, strings: true },
  { id: 'whisper_clues', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Ηχητικά στοιχεία-ψίθυροι', arr: LD.WHISPER_CLUES, blank: { say: '', keyword: '' }, fields: [T('say', 'Φράση ψιθύρου'), T('keyword', 'Λέξη-κλειδί')] },
  { id: 'mini_games', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Μίνι παιχνίδια (κείμενα & ποινές)', arr: LD.MINI_GAMES, fixedItems: true, blank: {}, fields: [T('icon', 'Εικονίδιο'), T('name', 'Όνομα'), A('desc', 'Περιγραφή'), A('fail', 'Κείμενο αποτυχίας'), N('failSecs', 'Ποινή (δευτ.)'), C('wheel', 'Άνοιγμα: Ο Πικάντικος Τροχός της Αλήθειας')] },
  { id: 'true_false', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Ερωτήσεις Σωστό / Λάθος', arr: LD.TRUE_FALSE.map(([question, answer], i) => ({ id: `tf${i + 1}`, question, answer })), targetArr: LD.TRUE_FALSE, toRuntime: (items) => items.map((item) => [item.question, !!item.answer]), blank: { question: '', answer: true }, fields: [A('question', 'Ερώτηση'), C('answer', 'Σωστή απάντηση: TRUE')] },
  { id: 'hostage_questions', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Επίπεδο 1 · ερωτήσεις ομήρου', arr: LD.HOSTAGE_QUESTIONS, strings: true },
  { id: 'confession_lock', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Κλείδωμα Μυστικής Εξομολόγησης', arr: LD.CONFESSION_LOCK, strings: true },
  { id: 'spicy_wheel', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Ο Πικάντικος Τροχός της Αλήθειας', arr: LD.SPICY_WHEEL, strings: true },
  { id: 'foot_id', group: '🚨 Κλείδωμα με Πιτζάμες 18+', label: 'Τυφλή Αναγνώριση Ποδιού (υφή → ψηφίο)', arr: LD.FOOT_ID, blank: { digit: '0', name: '', text: '' }, fields: [T('digit', 'Ψηφίο'), T('name', 'Όνομα'), A('text', 'Περιγραφή')] },
  { id: 'lounge_cards', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Τράπουλα 36 καρτών', arr: LG.LOUNGE_CARDS, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)'), I()] },
  { id: 'lounge_questions', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Ερωτήσεις ανάκρισης 18+', arr: LG.INTERROGATION_QUESTIONS, strings: true },
  { id: 'lounge_mechanics', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Μηχανισμοί (σαγιονάρες, χειροπέδες)', arr: LG.LOUNGE_MECHANICS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'lounge_restraints', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Κλιμάκωση δεσιμάτων (αστέρια)', arr: LG.RESTRAINT_LEVELS, fixedItems: true, blank: {}, fields: [T('name', 'Όνομα'), A('text', 'Περιγραφή')] },
  { id: 'lounge_phases', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Φάσεις βραδιάς', arr: LG.LOUNGE_PHASES, fixedItems: true, blank: {}, fields: [T('name', 'Όνομα'), N('minutes', 'Λεπτά'), A('text', 'Περιγραφή')] },
  { id: 'lounge_hell_wheel', group: '🚔 Ληστεία με Πιτζάμες & Σύλληψη', label: 'Τροχός της Κόλασης', arr: LG.HELL_WHEEL, strings: true },
];

// Σε ποιο mode ανήκει κάθε λίστα (για την καρτέλα «Κάρτες & περιεχόμενο» ανά mode).
const GROUP_MODE = [
  [/DEAL OF TEMPATIONS/, 'deal_movie'], [/Κλείδωμα με Πιτζάμες/, 'lockdown'], [/Ληστεία με Πιτζάμες/, 'marathon_4h'], [/Κατάληψη της Βίλας/, 'villa_takeover'],
];
// 24.2.0 · Στο Admin φαίνονται μόνο τα κείμενα που χρησιμοποιεί πραγματικά το DEAL OF TEMPATIONS: από τη Βίλα οι 4 λίστες
// των παιχνιδιών ηπείρου· Κλείδωμα και Ληστεία με Πιτζάμες (παλιά αυτόνομα modes) δεν χρησιμοποιούνται πια.
const LIVE_CONTINENT_COLLECTIONS = new Set(['villa2_questions', 'villa2_dares', 'villa2_nails', 'villa2_flirt']);
export const modeOfCollection = (collection) => {
  const mode = GROUP_MODE.find(([re]) => re.test(collection.group))?.[1] || 'retired';
  if (mode === 'deal_movie') return mode;
  return LIVE_CONTINENT_COLLECTIONS.has(collection.id) ? mode : 'retired';
};

const DEFAULTS = Object.fromEntries(COLLECTIONS.map((c) => [c.id, JSON.parse(JSON.stringify(c.arr))]));
export const defaultsOf = (id) => JSON.parse(JSON.stringify(DEFAULTS[id]));

// Λίστες με λόγια παρουσίασης: εκεί το «η ταινία» ήταν πάντα το παιχνίδι. Στις υπόλοιπες αλλάζει μόνο το όνομα.
const SHOW_TEXTS = new Set(['voice_lines', 'movie_texts', 'movie_games']);
const fixSaved = (value) => Object.fromEntries(Object.entries(value || {}).map(([id, list]) => [id, fixBrand(list, { phrases: SHOW_TEXTS.has(id) })]));

function clean(c, list) {
  if (!Array.isArray(list)) return null;
  const out = c.strings
    ? list.map((x) => String(x ?? '').trim()).filter(Boolean)
    : list.filter((x) => x && typeof x === 'object').map((x, i) => ({ ...x, id: x.id || `${c.id}_${Date.now().toString(36)}_${i}` }));
  return out.length ? out : null;
}

// Αντικαθιστά το περιεχόμενο των λιστών στη μνήμη (ή επαναφέρει τα αρχικά αν λείπει).
export function applyModesContent(saved = {}) {
  const overrides = fixSaved(saved);
  COLLECTIONS.forEach((c) => {
    const saved = clean(c, overrides[c.id]);
    // Σταθερές λίστες: ό,τι προστέθηκε στον κώδικα μετά την αποθήκευση (π.χ. υλικό PDF) δεν χάνεται.
    const next = saved && c.fixedItems && !c.strings ? [...saved, ...DEFAULTS[c.id].filter((d) => d.id && !saved.some((x) => x.id === d.id))] : saved || DEFAULTS[c.id];
    const runtimeNext = c.toRuntime ? c.toRuntime(next) : next;
    const target = c.targetArr || c.arr;
    target.splice(0, target.length, ...JSON.parse(JSON.stringify(runtimeNext)));
    if (c.toRuntime) c.arr.splice(0, c.arr.length, ...JSON.parse(JSON.stringify(next)));
  });
}

export async function fetchModesRecord() {
  const { items } = await appApi.entities.AppSetting.filter({ key: MODES_KEY }, { limit: 1 });
  const rec = items?.[0] || null;
  return rec ? { ...rec, value: fixSaved(rec.value) } : null;
}

let loading = null;
export function loadModesContent(force = false) {
  if (!loading || force) {
    loading = fetchModesRecord()
      .then((rec) => { applyModesContent(rec?.value || {}); return true; })
      .catch((e) => { console.warn('[modes] χρήση αρχικού περιεχομένου:', e.message); return false; });
  }
  return loading;
}

export function subscribeModesContent(onChange) {
  return appApi.entities.AppSetting.subscribe((event) => {
    if (event?.type === 'resync') { loadModesContent(true).then(() => onChange()); return; }
    if (event?.data?.key !== MODES_KEY) return;
    applyModesContent(event.type === 'delete' ? {} : (event.data.value || {}));
    loading = Promise.resolve(true);
    onChange();
  });
}

export async function saveModesContent(next) {
  const rec = await fetchModesRecord();
  if (rec?.id) await appApi.entities.AppSetting.update(rec.id, { value: next });
  else await appApi.entities.AppSetting.create({ key: MODES_KEY, value: next });
  applyModesContent(next);
  loading = null;
}

// Applies a scenario's selected existing content collections only for the active game session.
export function applyScenarioCollections(modeId, selectedIds = []) {
  const selected = new Set(selectedIds);
  const relevant = COLLECTIONS.filter((collection) => {
    if (modeId === 'pedi_extended') return /Πράξη [124]/.test(collection.group);
    if (modeId === 'lockdown') return /Κλείδωμα με Πιτζάμες/.test(collection.group);
    if (modeId === 'marathon_4h') return /Ληστεία με Πιτζάμες/.test(collection.group);
    if (modeId === 'villa_takeover') return /Κατάληψη της Βίλας/.test(collection.group);
    if (modeId === 'deal_movie') return /DEAL OF TEMPATIONS/i.test(collection.group);
    return false;
  });
  const snapshots = [];
  const seen = new Set();
  relevant.forEach((collection) => {
    const target = collection.targetArr || collection.arr;
    if (seen.has(target)) return;
    seen.add(target);
    snapshots.push({ target, values: JSON.parse(JSON.stringify(collection.targetArr ? collection.arr : target)), collection });
    if (!selected.has(collection.id)) {
      const defaults = defaultsOf(collection.id);
      const runtimeDefaults = collection.toRuntime ? collection.toRuntime(defaults) : defaults;
      target.splice(0, target.length, ...JSON.parse(JSON.stringify(runtimeDefaults)));
    }
  });
  return () => snapshots.forEach(({ target, values, collection }) => {
    const restored = collection.targetArr && collection.toRuntime ? collection.toRuntime(values) : values;
    target.splice(0, target.length, ...restored);
    if (!collection.targetArr && collection.toRuntime) collection.toRuntime(values);
  });
}

// TV & κινητά: φορτώνουν το περιεχόμενο του Admin και ξανασχεδιάζονται όταν αλλάζει.
export function useModesContentRev() {
  const [rev, setRev] = useState(0);
  useEffect(() => {
    let alive = true;
    loadModesContent().then(() => { if (alive) setRev((n) => n + 1); });
    const off = subscribeModesContent(() => { if (alive) setRev((n) => n + 1); });
    return () => { alive = false; off?.(); };
  }, []);
  return rev;
}
