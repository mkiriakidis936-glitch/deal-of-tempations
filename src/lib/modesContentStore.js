import { useEffect, useState } from 'react';
import { appApi } from '@/api/apiClient';
import * as VL from '@/data/modes/villaContent';
import * as MV from '@/data/modes/campaignContent';
import * as MG from '@/data/modes/movieGames';
import * as MB from '@/data/modes/movieBoard';
import * as BA from '@/data/bachelorette'; // 24.1.0 · κείμενα Bachelorette
import * as BG from '@/data/bachGlam'; // 29.0.0 · Glam Party 18+ (18.html)
import { fixBrand } from '@/lib/brandName';
import * as GD from '@/data/modes/guide23';
import * as VC21 from '@/data/modes/v21Cards'; // 23.0.0 · Κάρτες Δράσης / Ληστείας / Γεγονότα
import * as VO from '@/data/modes/voiceLines'; // 23.1.0 · κείμενα εκφώνησης
import { TEN_GAMES } from '@/data/modes/tenGames'; // 23.1.0 · Ρουλέτα Μέρας
import * as MBX from '@/lib/mysteryBox'; // 34.0.0 · Mystery Box
import * as LNG from '@/lib/lounge'; // 34.0.0 · Lounge
import * as STY from '@/lib/storyEngine'; // 34.0.0 · Σκηνές Σκηνοθέτη
import { CONT_GAMES, TEN_GAMES as TEN_ALL, ROUND_GAMES, DYN_GAMES, SCENARIOS, ALL_GAMES } from '@/data/modes/continentGames'; // 34.0.0 · παιχνίδια ηπείρων

// 34.0.0 · Τα πραγματικά παιχνίδια κάθε ηπείρου σε επίπεδη μορφή για το Admin· οι αλλαγές γράφονται πίσω στα ίδια παιχνίδια.
const flatGame = (g) => ({ id: g.id, no: g.no, title: g.title, secs: g.secs, setup: g.setup || '', start: g.start || '', middle: g.middle || '', end: g.end || '', cardTitle: g.card?.title || '', cardText: g.card?.text || '' });
const applyGames = (list) => {
  (list || []).forEach((it) => {
    const g = ALL_GAMES.find((x) => x.id === it.id);
    if (!g) return;
    ['title', 'setup', 'start', 'middle', 'end'].forEach((k) => { if (typeof it[k] === 'string') g[k] = it[k]; });
    if (Number(it.secs) > 0) g.secs = Number(it.secs);
    if (g.card || it.cardTitle || it.cardText) g.card = { ...(g.card || {}), title: it.cardTitle ?? g.card?.title, text: it.cardText ?? g.card?.text };
  });
  return list;
};
const GAME_FIELDS = [T('no', 'Αριθμός', { readOnly: true }), T('title', 'Τίτλος'), N('secs', 'Χρονόμετρο (δευτ.)'), A('setup', 'Τι χρειάζεται'), A('start', 'Αρχή'), A('middle', 'Μέση'), A('end', 'Τέλος & πόντοι'), T('cardTitle', 'Τίτλος κάρτας (TV)'), A('cardText', 'Κείμενο κάρτας (TV & κινητό)')];
const gamesCol = (id, mode, label, games) => ({ id, mode, group: '🎬 DEAL OF TEMPATIONS', label, arr: games.map(flatGame), targetArr: [], toRuntime: applyGames, fixedItems: true, blank: {}, fields: GAME_FIELDS });
const contGames = (cont) => [...TEN_ALL.filter((g) => g.cont === cont), ...CONT_GAMES.filter((g) => g.cont === cont)];
import * as CU from '@/data/modes/customContent'; // 32.5.0 · δικές μου δοκιμασίες & ομαδικές κάρτες

// Λίστες περιεχομένου των νέων modes που επεξεργάζονται από Admin → 🎮 Νέα Modes.
// Οι αλλαγές αποθηκεύονται στο AppSetting (key modes_content) και εφαρμόζονται "επί τόπου" στις λίστες.
export const MODES_KEY = 'modes_content';

const T = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const A = (key, label, extra = {}) => ({ key, label, type: 'area', ...extra });
const N = (key, label, extra = {}) => ({ key, label, type: 'number', ...extra });
const C = (key, label) => ({ key, label, type: 'check' });
const I = (key = 'image', label = 'Εικόνα κάρτας') => ({ key, label, type: 'image' });

export const COLLECTIONS = [
  { id: 'movie_cards', group: '🎬 DEAL OF TEMPATIONS', label: 'Κάρτες διαλόγου, ρίσκου & ψηφοφοριών', arr: MV.MOVIE_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο στην TV')] },
  { id: 'movie_trials', group: '🎬 DEAL OF TEMPATIONS', label: 'Σωματικές δοκιμασίες (κείμενα)', arr: MV.TRIALS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο στην TV'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  // 32.5.0 · ✍️ Δικές μου δοκιμασίες & ομαδικές κάρτες (προσθήκη χωρίς κώδικα)
  { id: 'custom_trials', group: '🎬 DEAL OF TEMPATIONS', label: '✍️ Δικές μου δοκιμασίες', arr: CU.CUSTOM_TRIALS, targetArr: [], blank: { id: '', icon: '⭐', title: '', text: '', secs: 30, winPoints: 3, losePoints: 2, executors: false, extra: false }, fields: [T('icon', 'Εικονίδιο'), T('title', 'Τίτλος'), A('text', 'Κείμενο στην TV'), N('secs', 'Χρονόμετρο (δευτ., 0 = χωρίς)'), N('winPoints', 'Πόντοι επιτυχίας'), N('winLoot', 'Λεία επιτυχίας'), N('losePoints', 'Πόντοι ποινής (αφαιρούνται)'), C('loseWanted', '+1 Καταζητούμενη στην ποινή'), C('executors', 'Με εκτελέστριες'), C('extra', 'Στις «🎪 Έξτρα»')], toRuntime: (items) => CU.applyCustomTrials(items) },
  { id: 'custom_team', group: '🎬 DEAL OF TEMPATIONS', label: '✍️ Δικές μου ομαδικές κάρτες', arr: CU.CUSTOM_TEAM, targetArr: [], blank: { id: '', icon: '⭐', title: '', cat: '', secs: 60, tv: '', play: '', score: '', bonus: 1, vote: false, wheels: '2', byTeam: false }, fields: [T('icon', 'Εικονίδιο'), T('title', 'Τίτλος'), T('cat', 'Κατηγορία'), N('secs', 'Χρονόμετρο (δευτ.)'), A('tv', 'Κείμενο TV'), A('play', 'Κείμενο κινητού'), A('score', 'Βαθμολογία (κείμενο)'), N('bonus', 'Μέγιστο bonus πάνω από τους +3'), C('vote', 'Με ψηφοφορία bonus'), T('wheels', 'Τροχός σε αποτυχία (1, 2, 3 ή κενό)'), C('byTeam', 'Ανά ομάδα (όλες οι ομάδες)')], toRuntime: (items) => CU.applyCustomTeam(items) },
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
  // 34.0.0 · Νέο PDF: Mystery Box & Lounge επεξεργάσιμα από το Admin
  { id: 'mbox_kinds', group: '🎬 DEAL OF TEMPATIONS', label: '📦 Mystery Box — κουτιά', arr: MBX.MBOX_KINDS, fixedItems: true, blank: {}, fields: [T('icon', 'Εικονίδιο'), T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'mbox_missions', group: '🎬 DEAL OF TEMPATIONS', label: '📦 Mystery Box — μυστικές αποστολές', arr: MBX.MBOX_MISSIONS, strings: true },
  { id: 'mbox_badges', group: '🎬 DEAL OF TEMPATIONS', label: '📦 Mystery Box — συλλεκτικά badges', arr: MBX.MBOX_BADGES, fixedItems: true, blank: {}, fields: [T('icon', 'Εικονίδιο'), T('title', 'Τίτλος')] },
  { id: 'lounge_cards', group: '🎬 DEAL OF TEMPATIONS', label: '🥂 Lounge — κάρτες διαλείμματος', arr: LNG.LOUNGE_CARDS, blank: { icon: '🥂', kind: 'Κάρτα συζήτησης', text: '' }, fields: [T('icon', 'Εικονίδιο'), T('kind', 'Είδος'), A('text', 'Κείμενο')] },
  { id: 'story_scenes', group: '🎬 DEAL OF TEMPATIONS', label: '🎬 Σκηνές Σκηνοθέτη (Πρόταση επόμενης σκηνής)', arr: STY.STORY_SCENES, fixedItems: true, blank: {}, fields: [T('scene', 'Όνομα σκηνής'), A('text', 'Πρόταση στο Tablet · {who} η παίκτρια, {rival} η αντίπαλος, {leader} η πρώτη'), A('tv', 'Κείμενο στην TV (κενό στην Αποκάλυψη = αυτόματο)')] },
  gamesCol('cont_games_classic', 'classic', 'Τα παιχνίδια της Ηπείρου 1', contGames('classic')),
  gamesCol('cont_games_arrest_heist', 'arrest_heist', 'Τα παιχνίδια της Ηπείρου 2', contGames('arrest_heist')),
  gamesCol('cont_games_lockdown', 'lockdown', 'Τα παιχνίδια της Ηπείρου 3', contGames('lockdown')),
  gamesCol('cont_games_marathon_4h', 'marathon_4h', 'Τα παιχνίδια της Ηπείρου 4', contGames('marathon_4h')),
  gamesCol('cont_games_villa_takeover', 'villa_takeover', 'Τα παιχνίδια της Ηπείρου 5', contGames('villa_takeover')),
  gamesCol('prison_games', 'max_prison', 'Τα 4 παιχνίδια της Ηπείρου 6 (48h & 72h)', contGames('max_prison')),
  gamesCol('round_games', 'deal_movie', '🔁 Παιχνίδια γύρων (σε πολλές ηπείρους)', ROUND_GAMES),
  gamesCol('dyn_games', 'deal_movie', '🔥 Δυναμικά παιχνίδια 18+ (3 επίπεδα)', DYN_GAMES),
  gamesCol('scenario_games', 'deal_movie', '⛓️ Σενάρια 18+ (σε κάθε ήπειρο)', SCENARIOS),
  { id: 'bach_missions', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Μυστικές αποστολές', arr: BA.BACH_MISSIONS, blank: { id: '', title: '', text: '', reward: 2, mins: 60 }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('reward', 'Πόντοι επιτυχίας'), N('mins', 'Λεπτά διορίας')] },
  { id: 'bach_votes', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Ψηφοφορίες παρέας', arr: BA.PARTY_VOTES, blank: { id: '', title: '', text: '' }, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_games', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Τα 5 παιχνίδια', arr: BA.GAMES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), A('score', 'Βαθμολογία')] },
  { id: 'bach_cards', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Κάρτες Νύφης', arr: BA.BRIDE_CARDS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_dilemmas', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Διλήμματα 18+', arr: BA.DILEMMAS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο')] },
  { id: 'bach_scenes', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Βραδινές Σκηνές', arr: BA.NIGHT_SCENES, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('text', 'Κείμενο'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  // 29.0.0 · 🥂 Glam Party 18+ (από το 18.html)
  { id: 'bach_glam_board', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Glam · Ταμπλό «Bach-Ville» (28 τετράγωνα)', arr: BG.GLAM_BOARD, fixedItems: true, blank: {}, fields: [T('label', 'Τίτλος'), A('desc', 'Κείμενο στην TV'), N('points', 'Πόντοι (1–5)'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'bach_glam_orders', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Glam · Drop Your Panties — εντολές δεσίματος', arr: BG.PANTIES_ORDERS, fixedItems: true, blank: {}, fields: [A('text', 'Εντολή'), N('points', 'Πόντοι'), N('secs', 'Χρονόμετρο (δευτ.)')] },
  { id: 'bach_glam_pong', group: '🎬 DEAL OF TEMPATIONS · 👰 Bachelorette', label: '👰 Glam · Bra Pong — 6 στόχοι', arr: BG.PONG_TARGETS, fixedItems: true, blank: {}, fields: [T('title', 'Τίτλος'), A('challenge', 'Πρόκληση'), N('points', 'Πόντοι'), N('secs', 'Χρονόμετρο (δευτ.)')] },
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
];

// Σε ποιο mode ανήκει κάθε λίστα (για την καρτέλα «Κάρτες & περιεχόμενο» ανά mode).
const GROUP_MODE = [
  [/DEAL OF TEMPATIONS/, 'deal_movie'], [/Κλείδωμα με Πιτζάμες/, 'lockdown'], [/Ληστεία με Πιτζάμες/, 'marathon_4h'], [/Κατάληψη της Βίλας/, 'villa_takeover'], 
];
// 24.2.0 · Στο Admin φαίνονται μόνο τα κείμενα που χρησιμοποιεί πραγματικά το DEAL OF TEMPATIONS: από τη Βίλα οι 4 λίστες
// των παιχνιδιών ηπείρου· Κλείδωμα και Ληστεία με Πιτζάμες (παλιά αυτόνομα modes) δεν χρησιμοποιούνται πια.
const LIVE_CONTINENT_COLLECTIONS = new Set(['villa2_questions', 'villa2_dares', 'villa2_nails', 'villa2_flirt']);
export const modeOfCollection = (collection) => {
  if (collection.mode) return collection.mode; // 34.0.0 · παιχνίδια ηπείρων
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
