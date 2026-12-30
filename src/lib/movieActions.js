// 16.0.0 · Εφαρμογή κινήσεων κινητού στην Ταινία — ΕΝΑ σημείο για Tablet (ActCampaign) και τεστ (e2e-movie, tests).
// Καθαρή συνάρτηση: παίρνει την ταινία (cg) και μία κίνηση, επιστρέφει τη νέα ταινία και τις γραμμές ημερολογίου.
// Ό,τι δεν ταιριάζει στη στιγμή (π.χ. ψήφος χωρίς ανοιχτή ψηφοφορία) αγνοείται χωρίς σφάλμα, όπως πριν.
import * as PK from '../pick/pick.js'; // 27.3.0
import * as AU from '../auction/auction.js';
import * as V281 from '../v281/engine.js'; // 28.1.0 // 27.4.0
import * as TG from './teamGames.js'; // 31.3.0
import { classOf } from '../data/modes/classes.js'; // 31.5.0
import { applySpeed } from './speedRound.js'; // 32.1.0
import * as MP from './marathonPlus.js'; // 32.2.0
import * as DX from './dealExtras.js'; // 34.2.0
import * as BG from './boardGames.js'; // 32.3.0
import * as IN from './intrigue.js'; // 32.3.0
import * as R4 from './release4.js'; // 4.0.0
import * as E from './campaignEngine.js';
import * as G from './movieGamesEngine.js';
import * as DP from './dealPlus.js'; // 20.1.0
import { pickCard } from './cardPick.js'; // 20.1.0
import { escAct } from '../escape/engine.js'; // 22.0.0
import * as V24 from '../v24/engine.js'; // 24.0.0
import * as BD from './movieBoardEngine.js';
import * as GGE from './girlsGamesEngine.js';
import { squareOf } from '../data/modes/movieBoard.js';
import { NAIL_COLORS, TOKEN_USES } from '../data/modes/campaignContent.js';
import * as PX from './partyExtras.js'; // 27.0.0
import { answerGolden } from './showExtras11.js'; // 11.0.0
import { mboxChoose } from './mysteryBox.js'; // 34.0.0 · 📦 Μυστικό Κουτί
import { applyNgAction, NG_OPS } from './newGames.js'; // 6.3.0 · 🍾🎭🔗
import { applyMini, applySudden, applyParty } from './miniGames.js'; // 31.0.0 · 31.2.0 · 32.4.0

// cg: η ταινία · a: η κίνηση ({ playerId, type, … }) · mg: όλο το mg · players · rnd · now
// Επιστρέφει { cg, lines: [κείμενα για το ημερολόγιο], rolled: true αν έπεσε ζάρι }.
export function applyMovieAction(cg, a, { mg = {}, players = [], rnd = Math.random, now = Date.now() } = {}) {
  const pid = a?.playerId;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || 'Παίκτρια';
  const lines = [];
  let rolled = false;
  let c = cg;
  // 24.0.0 · ⏸ Παύση μόνο για μένα: ασφάλεια — περνά πάντα, και με κλειδωμένο φινάλε.
  if (c && a?.type === 'cg_pause' && c.players?.[pid]) return { cg: V24.pauseMe(c, pid, a.value === 'on', now), lines, rolled };
  if (!c || !a || c.finalLock) return { cg, lines, rolled };
  // 7.0.0 · ακριβώς ίδια ενέργεια κινητού δεύτερη φορά (ίδια παίκτρια, ίδιο κουμπί, ίδια στιγμή) → καμία αλλαγή.
  const actKey = JSON.stringify(a).slice(0, 160);
  if (a.at && (c.seenActs || []).includes(actKey)) return { cg, lines, rolled };
  if (a.type === 'cg_nail' && c.nailsOpen && !E.statsOf(c, pid).nailLocked && NAIL_COLORS.includes(a.nail)) {
    const s = E.statsOf(c, pid);
    c = { ...c, players: { ...c.players, [pid]: { ...s, nail: a.nail, nailLocked: true } } };
    c = E.applyDelta(c, pid, { points: 2, tokens: 1 }, { undoable: false });
    lines.push(`💅 ${nameOf(pid)} δήλωσε ${a.nail} (+2, +1 token)`);
  } else if (a.type === 'cg_vote' && c.votes?.open && !['final', 'risk'].includes(c.votes.kind) && typeof a.value === 'string' && E.voteVoters(c, players).includes(pid)) {
    c = { ...c, votes: { ...c.votes, ballots: { ...(c.votes.ballots || {}), [pid]: a.value.slice(0, 40) } } };
  } else if (a.type === 'cg_final' && !c.finalApplied && E.voteVoters(c, players).includes(pid) && c.votes?.open && c.votes.kind === 'final' && typeof a.target === 'string' && a.target !== pid && players.some((p) => p.id === a.target)) {
    // 12.2.1 · Η ψήφος μετράει και στο «ψήφισαν Χ/Ν» της TV/Tablet και στις μπάρες αποτελέσματος.
    c = { ...c, finalVotes: { ...(c.finalVotes || {}), [pid]: a.target }, votes: { ...c.votes, ballots: { ...(c.votes.ballots || {}), [pid]: a.target } } };
  } else if (a.type === 'cg_risk' && !c.riskAsked && !c.riskDone?.[pid] && (a.turnAt == null || a.turnAt === c.votes?.at) && c.votes?.open && c.votes.kind === 'risk' && ['lock', 'risk'].includes(a.value) && E.voteVoters(c, players).includes(pid)) {
    c = { ...c, risk: { ...(c.risk || {}), [pid]: a.value }, votes: { ...c.votes, ballots: { ...(c.votes.ballots || {}), [pid]: a.value === 'risk' ? '🎲 Ρισκάρει ±6' : '🔒 Κλειδώνει' } } };
    lines.push(`🎲 ${nameOf(pid)} έκανε επιλογή`);
  } else if (a.type === 'cg_court' && c.kcourt && players.some((p) => p.id === pid)) { // 34.1.2 · ⚖️ Δικαστήριο
    c = G.courtVote(c, pid, a.value, now);
  } else if (a.type === 'cg_bet' && c.bet && players.some((p) => p.id === pid)) { // 34.2.0 · 🎲 Στοίχημα
    const n = DX.placeBet(c, pid, a.value, now);
    if (n !== c) { c = n; lines.push(`🎲 ${nameOf(pid)} πόνταρε: ${a.value === 'yes' ? 'θα τα καταφέρει' : 'δεν θα τα καταφέρει'}`); }
  } else if (a.type === 'cg_hp' && c.hpDuel && players.some((p) => p.id === pid)) { // 34.2.0 · ⚔️ Μάχη ζωής
    c = DX.hpHit(c, pid, a.target, now);
  } else if (a.type === 'cg_sell' && players.some((p) => p.id === a.target)) { // 34.2.0 · 🤝 Πούλημα ποινής
    const n = DX.offerSale(c, pid, a.target, now);
    if (n !== c) { c = n; lines.push(`🤝 ${nameOf(pid)} → ${nameOf(a.target)}: προσφορά πώλησης ποινής`); }
  } else if (a.type === 'cg_sell_ok') {
    const n = DX.answerSale(c, pid, a.value === 'yes', now);
    if (n !== c) { lines.push(`🤝 ${nameOf(pid)}: ${a.value === 'yes' ? 'δέχτηκε την ποινή' : 'απέρριψε την προσφορά'}`); c = n; }
  } else if (a.type === 'cg_token') {
    const res = E.spendToken(c, pid, a.use, { target: a.target, players });
    if (res.ok) { c = res.cg; lines.push(`🪙 ${nameOf(pid)}: ${TOKEN_USES.find((t) => t.id === a.use)?.label}${res.victim ? ` από ${nameOf(res.victim)}` : ''}`); }
  } else if (a.type === 'cg_tod' && c.game === 'tod' && c.tod?.pid === pid) {
    c = G.todChoose(c, a.value);
    lines.push(`🎭 ${nameOf(pid)} διάλεξε ${a.value === 'dare' ? 'ΘΑΡΡΟΣ' : 'ΑΛΗΘΕΙΑ'}`);
  } else if (a.type === 'cg_dond_box' && c.game === 'dond' && c.dond?.pid === pid) {
    const no = Number(a.value);
    if (c.dond.status === 'pick') { c = G.dondPick(c, no); lines.push(`💼 ${nameOf(pid)} κράτησε το κουτί ${no}`); }
    else if (c.dond.status === 'open') {
      const box = c.dond.boxes.find((b) => b.no === no);
      const r = G.dondOpen(c, no, now);
      if (r.box) {
        c = r.cg;
        lines.push(`💼 Κουτί ${no}: ${box.label}`);
        if (box.wheel && !G.isFree(c, pid)) {
          const w = G.allWheelItems().filter((i) => i.wheel === box.wheel); // 22.2.0 · χωρίς όρια
          const chosen = w.length ? w[Math.floor(rnd() * w.length)].id : null;
          c = G.spinWheel(c, box.wheel, pid, { allowedIds: chosen ? [chosen] : [], reason: 'dond', rng: rnd, now }).cg;
        }
      }
    }
  } else if (a.type === 'cg_dp_answer' && c.game === 'dond' && c.dond?.pid === pid && c.dond.dp?.pending) { // 20.1.0 · γρίφος Locked Case / Escape Deal
    const kind = c.dond.dp.pending.kind;
    const r = G.dpAnswer(c, a.value, now);
    c = r.cg;
    lines.push(kind === 'unlock' ? (r.ok ? `🔐 ${nameOf(pid)} άνοιξε την κλειδωμένη βαλίτσα ${r.no}` : `🔐 ${nameOf(pid)}: λάθος απάντηση`) : (r.ok ? `🤝 ${nameOf(pid)} έλυσε τον γρίφο · ΣΥΜΦΩΝΙΑ` : `✋ ${nameOf(pid)}: λάθος γρίφος · ΟΧΙ ΣΥΜΦΩΝΙΑ`));
  } else if (a.type === 'cg_dp_swap' && c.game === 'dond' && c.dond?.pid === pid && ['swap', 'exchange'].includes(c.dond.dp?.pending?.kind)) {
    c = G.dpSwap(c, a.value, now);
    lines.push(`🔄 ${nameOf(pid)}: βαλίτσα ${c.dond.myBox}`);
  } else if (a.type === 'cg_dp_vote' && c.game === 'dond' && c.dond?.dp?.type === 'team' && players.some((p) => p.id === pid)) {
    const r = G.dpVote(c, pid, a.value, players.length, now);
    c = r.cg;
    if (r.done) lines.push(`👥 Η ομάδα αποφάσισε: ${r.done === 'deal' ? 'ΣΥΜΦΩΝΙΑ' : 'ΟΧΙ ΣΥΜΦΩΝΙΑ'} (${r.t.deal}–${r.t.nodeal})`);
  } else if (a.type === 'cg_dp_final' && c.game === 'dond' && c.dond?.pid === pid) {
    const n = DP.finalChoice(c.dond, Number(a.value));
    if (n !== c.dond) { c = { ...c, dond: n }; lines.push(`🏁 ${nameOf(pid)}: ${n.offer}`); }
  } else if (a.type === 'cg_auc_bid' && c.auc) { // 27.4.0 · 🔨 Δημοπρασία στάσεων
    const n = AU.bid(c, pid, now);
    if (n !== c) { c = n; lines.push(`🔨 ${nameOf(pid)}: ${n.auc.top.amt} tokens`); }
  } else if (a.type === 'cg_auc_pick' && c.auc) {
    const n = AU.pickTarget(c, pid, a.target, now);
    if (n !== c) { c = n; lines.push(`🔨 ${nameOf(pid)} διάλεξε: ${nameOf(a.target)} → ${AU.poseName(n.auc.pose)}`); }
  } else if (a.type === 'cg_tr_vote' && c.tr) { c = V281.trVote(c, pid, a.target); // 28.1.0
  } else if (a.type === 'cg_cas_bet' && c.cas) { c = V281.casBet(c, pid, a.bet, a.value, a.amt);
  } else if (a.type === 'cg_cas_clear' && c.cas) { c = V281.casClear(c, pid);
  } else if (a.type === 'cg_cas_pick' && c.cas) { const n = V281.casPick(c, pid, a.target); if (n !== c) { c = n; lines.push(`🎰 ${nameOf(pid)} → ${nameOf(a.target)}: 1ος Τροχός`); }
  } else if (a.type === 'cg_lad_stop' && c.lad) { c = V281.ladStop(c, pid, now);
  } else if (a.type === 'cg_gc_vote' && c.gc) { c = V281.gcVote(c, pid, a.value);
  } else if (a.type === 'cg_hold_quit' && c.hold) { // 27.4.0 · ⏱ «Παραδόθηκα»
    const n = AU.quitHold(c, pid, now);
    if (n !== c) { c = n; lines.push(`🏳️ ${nameOf(pid)}: ${AU.fmtSecs(n.hold.secs)} · ${AU.poseName(n.hold.pose)}`); }
  } else if (a.type === 'cg_pick' && c.pick?.on) { // 27.3.0 · 🔐 Κρυφή Στάση
    const r = PK.choose(c, pid, a.value, now);
    c = r.cg;
    if (r.ok) lines.push(`🔐 ${nameOf(pid)} άνοιξε την κάρτα ${a.value}: ${PK.pickTitle(Number(a.value))}`);
  } else if (a.type === 'cg_esc' && c.escRoom && a.value && typeof a.value === 'object') { // 22.0.0 · Escape Experience
    const r = escAct(c, pid, a.value, now);
    c = r.cg;
    if (a.value.op === 'answer' && r.ok) lines.push(`🔓 ${nameOf(pid)} έλυσε γρίφο`);
  } else if (a.type === 'cg_judge' && c.judge24?.ask && c.judge24.pid === pid) { // 24.0.0 · ⚖️ ετυμηγορία Δικαστή
    c = V24.judgeRule(c, pid, a.value, now);
  } else if (a.type === 'cg_judge_obj' && c.judge24?.ask?.target === pid) { // 24.0.0 · ⚖️ ένσταση
    c = V24.judgeObject(c, pid, now);
  } else if (a.type === 'cg_vol' && c.vol24 && !c.vol24.pid) { // 24.0.0 · 🙋 «Θέλω εγώ!»
    c = V24.volClaim(c, pid, now);
  } else if (a.type === 'cg_card_pick' && c.cardPick && c.cardPick.pid === pid) { // 20.1.0 · επιλογή κάρτας από το κινητό
    const n = pickCard(c, Number(a.value), now);
    if (n !== c) { c = n; lines.push(`🎴 ${nameOf(pid)} διάλεξε κάρτα`); }
  } else if (a.type === 'cg_gg' && c.game === 'gg') {
    c = GGE.ggVote(c, pid, a.value); // 15.5.0 · Girls' Games
  } else if (a.type === 'cg_dond' && c.game === 'dond' && c.dond?.pid === pid && c.dond.status === 'offer' && c.dond.dp?.type !== 'team') {
    c = G.dondDecide(c, a.value, now);
    lines.push(a.value === 'deal' ? `🤝 ${nameOf(pid)}: ΣΥΜΦΩΝΙΑ` : `✋ ${nameOf(pid)}: ΟΧΙ ΣΥΜΦΩΝΙΑ`);
  } else if (a.type === 'cg_roll' && BD.turnPid(c) === pid && !c.board?.pending && !(c.cgame && !c.cgame.outcome) && !(c.kick && c.kick.stage !== 'done')) { // 21.0.0 · όχι ζαριά όσο παίζεται παιχνίδι ηπείρου / Ξεκίνημα
    const v = BD.hasDice2(c, pid) ? BD.rollDie(rnd) + BD.rollDie(rnd) : BD.rollDie(rnd); // 31.4.0 · 🎲 Διπλό ζάρι
    const res = BD.boardRoll(c, pid, v, now);
    if (res.ok) { c = IN.checkAmbush(res.cg, now, rnd); rolled = true; lines.push(`🎲 ${nameOf(pid)} έφερε ${v} → ${squareOf(res.cg.board.roll.to).title}`); } // 32.3.0 · 🪤 ενέδρα
  } else if (a.type === 'cg_wheel_ok' && c.wheel?.pid === pid && !c.wheel.done) {
    c = G.confirmWheel(c);
  } else if (a.type === 'cg_battle' && PX.battleActive(c)) { // 27.0.0 · Μάχη Κινητών: ένα αποτέλεσμα ανά κινητό
    c = PX.battleResult(c, pid, Number(a.value));
  } else if (a.type === 'cg_boss' && PX.bossActive(c)) { // 27.0.0 · Τελικός Εχθρός: δέσμη χτυπημάτων
    c = PX.bossHit(c, pid, Number(a.value), players, now);
  } else if (a.type === 'cg_final_box' && c.status === 'finale' && c.boxTurn?.pid === pid && c.boxTurn.at === a.turnAt) {
    c = E.openFinalBox(c, pid, a.value, rnd, now);
  } else if (a.type === 'cg_golden' && (a.questionAt == null || a.questionAt === c.golden?.at)) { // 11.0.0 · ⭐ Χρυσή ερώτηση: η πρώτη σωστή κερδίζει
    c = answerGolden(c, pid, Number(a.value), players, now);
  } else if (a.type === 'cg_mbox') { // 34.0.0 · 📦 ΔΟΚΙΜΑΖΩ / ΠΑΣΟ / ΧΡΗΣΗ TOKEN στο Μυστικό Κουτί
    const res = mboxChoose(c, pid, a.value, now);
    if (res.ok) { c = res.cg; lines.push(`📦 ${nameOf(pid)}: ${a.value === 'try' ? 'ΔΟΚΙΜΑΖΩ' : a.value === 'pass' ? 'ΠΑΣΟ' : 'ΧΡΗΣΗ TOKEN'}`); }
  } else if (a.type === 'cg_trial_choice' && c.trial && !c.trial.done && c.trial.pid === pid && !c.trial.choice) { // 34.0.0 · PDF #11
    if (a.value === 'pass') { c = E.passTrial(c, pid, now); lines.push(`⏭ ${nameOf(pid)}: ΠΑΣΟ`); }
    else if (a.value === 'token') { const res = E.spendToken(c, pid, 'cancel'); if (res.ok) { c = { ...res.cg, trial: { ...res.cg.trial, choice: 'token' } }; lines.push(`🛡️ ${nameOf(pid)}: ΧΡΗΣΗ TOKEN · ακύρωση ποινής`); } }
    else if (a.value === 'try') { c = { ...c, trial: { ...c.trial, choice: 'try' } }; lines.push(`👉 ${nameOf(pid)}: ΔΟΚΙΜΑΖΩ`); }
  } else if (a.type === 'cg_ng' && NG_OPS.includes(a.op)) { // 6.3.0 · τα 3 νέα 18+ παιχνίδια
    c = applyNgAction(c, pid, a, players, now);
  } else if (a.type === 'cg_mono') { // 32.3.0 · 🏠 Μονόπολη
    const res = a.value === 'roll' ? BG.monoRoll(c, pid, now, rnd) : a.value === 'jailpay' ? BG.monoJailPay(c, pid, now) : BG.monoBuy(c, pid, a.value === 'buy', now);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}`);
  } else if (a.type === 'cg_snake') { // 32.3.0 · 🐍 Φιδάκι
    const res = BG.snakeRoll(c, pid, now, rnd);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}`);
  } else if (a.type === 'cg_ambush') { // 32.3.0 · 🪤 κρυφή ενέδρα
    c = IN.setAmbush(c, pid, Number(a.sq));
  } else if (a.type === 'cg_ally') { // 32.3.0 · 🤝/🗡️ κρυφή επιλογή
    c = IN.allyChoose(c, pid, a.value);
  } else if (a.type === 'cg_revenge') { // 4.0.0 · 😈 Εκδίκηση: στόχος + ποινή από το κινητό
    const n = R4.revengePick(c, pid, a.target, a.value, now);
    if (n !== c) { c = n; lines.push(`😈 ${nameOf(pid)} → ${nameOf(a.target)}: Εκδίκηση`); }
  } else if (a.type === 'cg_transfer') { // 32.2.0 · 🔁 μεταφορά ποινής (1 token)
    const n = MP.transferPenalty(c, pid, a.target, now);
    if (n !== c) { c = n; lines.push(`🔁 ${nameOf(pid)} → ${nameOf(a.target)}: μεταφορά ποινής`); }
  } else if (a.type === 'cg_giveup') { // 32.2.0 · ⏱ αντοχή: «παραδόθηκα»
    c = MP.giveUp(c, pid, now);
  } else if (a.type === 'cg_jail') { // 32.2.0 · ⛓️ εγγύηση / αίτημα απόδρασης
    const n = a.value === 'bail' ? MP.payBail(c, pid, now) : MP.requestEscape(c, pid);
    if (n !== c) { c = n; lines.push(a.value === 'bail' ? `🪙 ${nameOf(pid)}: εγγύηση` : `🔓 ${nameOf(pid)}: ζητά απόδραση`); }
  } else if (a.type === 'cg_speed') { // 32.1.0 · Speed round
    c = applySpeed(c, pid, a.i, now).cg;
  } else if (a.type === 'cg_class' && c.players?.[pid] && classOf(a.value)) { // 31.5.0 · 🎭 class (μόνο εμφάνιση)
    c = { ...c, players: { ...c.players, [pid]: { ...E.statsOf(c, pid), cls: a.value } } };
    lines.push(`🎭 ${nameOf(pid)}: ${classOf(a.value).icon} ${classOf(a.value).label}`);
  } else if (a.type === 'cg_pu') { // 31.4.0 · ⚡ Power-ups ταμπλό
    const res = BD.usePowerUp(c, pid, a.use, a.target || null, now);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}${res.target ? ` → ${nameOf(res.target)}` : ''}`);
  } else if (a.type === 'cg_tt') { // 31.3.0 · Ομαδικές δοκιμασίες
    const res = TG.applyTT(c, pid, a.value, now);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}`);
  } else if (a.type === 'cg_tbox' && c.tbox) { // 31.3.0 · Μυστικό Κουτί
    if (a.value === 'me') { const n = TG.pickSacrifice(c, pid, now); if (n !== c) { c = n; lines.push(`🙋 ${nameOf(pid)}: θυσιάζεται για την ομάδα`); } }
    else if (c.tbox.stage === 'run' && c.tbox.sac === pid) { c = TG.resolveBox(c, a.value === 'done' ? 'done' : 'fail', now); }
  } else if (a.type === 'cg_tdeal') { // 31.3.0 · Banker DEAL / NO DEAL
    c = TG.bankDecide(c, a.value, pid, now);
  } else if (a.type === 'cg_sudden') { // 31.2.0 · Ξαφνικός θάνατος
    const res = applySudden(c, pid, a.value, now);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}`);
  } else if (a.type === 'cg_party') { // 32.4.0 · Mini-game για όλες μαζί
    c = applyParty(c, pid, a, now).cg;
  } else if (a.type === 'cg_mini') { // 31.0.0 · Mini-games
    const res = applyMini(c, pid, a, now);
    c = res.cg; if (res.line) lines.push(`${res.line} · ${nameOf(pid)}`);
  }
  if (a.at && c !== cg) c = { ...c, seenActs: [actKey, ...(c.seenActs || [])].slice(0, 60) };
  return { cg: c, lines, rolled };
}
