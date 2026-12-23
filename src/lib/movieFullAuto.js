// 12.1.0 · Πλήρης αυτόματη πρόβα της Ταινίας: όλη η βραδιά τρέχει μόνη της ώστε να τη βλέπεις στην TV.
// ΑΣΦΑΛΕΙΑ: δουλεύει ΜΟΝΟ όταν ΟΛΕΣ οι παίκτριες είναι εικονικές (player.bot). Αν μπει αληθινή, σταματά (isFullAutoAllowed).
// Χρησιμοποιεί τις ίδιες συναρτήσεις του μηχανισμού με τα κουμπιά της διοργανώτριας.
// Οι εικονικές παίκτριες (rehearsalBots) κάνουν τις δικές τους κινήσεις· εδώ γίνονται μόνο όσα θα έκανε η διοργανώτρια.
// Καθαρή συνάρτηση: επιστρέφει { key, wait, label, run(cg) } ή null.

import * as E from './campaignEngine.js';
import * as BD from './movieBoardEngine.js';
import * as G from './movieGamesEngine.js';
import * as DP from './dealPlus.js'; // 20.1.0
import { cardPickOn, offerCards } from './cardPick.js'; // 20.1.0
import * as GG from './girlsGamesEngine.js'; // 15.6.0
import { GIRLS_GAMES, ggOf } from '../data/modes/girlsGames.js';
import { TRIALS, MOVIE_CARDS, MOVIE_MISSIONS } from '../data/modes/campaignContent.js';
import { bankOf } from '../data/modes/guide23.js'; // 23.0.0 · Question Bank
import { WHEELS, wheelOf, DOND_OFFERS } from '../data/modes/movieGames.js';
import { squareOf } from '../data/modes/movieBoard.js';
import { VILLA_QUESTIONS, VILLA_DARES } from '../data/modes/villaContent.js';
import * as X from './showExtras.js'; // 19.0.0 · Χρυσή Βαλίτσα & Τελικός και στην πρόβα
import { makeWhoQuestion, scoreWho } from './gifts.js'; // 20.0.0
import * as K from './kickoff.js'; // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
import * as R4 from './release4.js'; // 4.0.0 · Εκδίκηση & Κοινό ψηφίζει στην πρόβα
import { KICK_REVEAL_MS } from '../data/modes/kickoffContent.js';
import * as CG from './continentGames.js'; // 21.0.0 · παιχνίδια ηπείρων
import { contGameOf, gamesForAct, ALL_GAMES } from '../data/modes/continentGames.js';
const TEN_GAMES_DAY_ALT = () => ALL_GAMES.find((g) => g.dayAlt)?.dayAlt || null; // 23.1.0
import * as VC from './v21Cards.js'; // 21.0.0 · κάρτες v21
import * as DG from './digitalGames.js'; // 21.0.0 · ψηφιακά
import { V21_CARDS, v21CardOf } from '../data/modes/v21Cards.js';

import { BACH_MISSIONS } from '../data/bachelorette.js';
import { bachRunning, bachNext, bachFinale } from './bachAuto.js'; // 24.1.0 · πρόβα Bachelorette
import { xDrive, coverNext, markTrialSeen, pxDrive, pxNext } from './rehearsalCoverage.js'; // 26.0.0 · πλήρης πρόβα
import * as PX from './partyExtras.js'; // 27.0.0
import { extrasStart, extrasLive, extrasFree, extrasFinale, markVipTrial, markVipWheel } from './rehearsalExtras.js'; // 29.1.0 · νέα 28/29 στην πρόβα
import { VIP_INTENSE_TRIALS } from '../data/vipContent.js';
import { r9NewGames, r8Film, r2Live, r2Free, r3Live, r3Free, r4Live, r4Free, r5Finale, r6Live, r6Free, r6Standby, r7Lockdown } from './rehearsalR2.js';
import { r11Start, r11Live, r11Free } from './rehearsal11.js'; // 11.2.0
import * as IN from './intrigue.js'; // 32.3.0 // 31.6.0 · όλα τα νέα του Release 2.0 στην πρόβα

export const isFullAutoAllowed = (players = []) => players.length >= 2 && players.every((p) => p.bot);

const SPEED = { normal: 1, x2: 0.5, x4: 0.25, fast: 0.08 }; // 31.1.0 · + x2 · x4
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];

export function fullAutoStep({ cg, players = [], now = Date.now(), speed = 'normal', rnd = Math.random, stopped = false, giftPrefs = null, polls = {}, director = false } = {}) {
  // 27.0.0 · director: ο Αυτόματος Σκηνοθέτης της αληθινής βραδιάς ρωτά «τι ακολουθεί» με αληθινές παίκτριες.
  if (!cg || stopped || (!director && !isFullAutoAllowed(players))) return null;
  const k = SPEED[speed] || 1;
  const wait = (ms) => Math.round(ms * k);
  const status = cg.status || 'transition';
  const step = (key, ms, label, run) => ({ key, wait: wait(ms), label, run });
  const reh = !director; // 29.1.0 · τα βήματα δοκιμής των νέων (τεστ, DJ, κινητό, VIP, μοντάζ) μόνο στην πρόβα
  if (reh) { const xs = extrasStart({ cg, players, step }); if (xs) return xs; }
  if (reh) { const s11 = r11Start({ cg, players, step }); if (s11) return s11; } // 11.2.0 · ✨ είσοδος κάθε παίκτριας στην TV

  if (cg.bach) { const s = bachRunning({ cg, players, now, step, rnd, polls }); if (s !== undefined) return s; }
  // 23.0.0 · Φινάλε του Πλήρους Οδηγού: Ψήφος Παρέας → Τελευταίο Ρίσκο → 4 κουτιά, μετά τέλος.
  if (status === 'finale') {
    // 32.1.0 · 🏁 Mini φινάλε (απόγευμα): κρίνεται στον Τελικό 1v1 — χωρίς Ψήφο Παρέας, Ρίσκο, 4 κουτιά
    if (cg.miniFinale && !cg.miniFinaleAt) return step('mini-finale', 4000, '🏁 Mini φινάλε', (c) => E.miniFinale(c, players, now));
    // 27.0.0 · πρώτα η αποκάλυψη των Μυστικών Στόχων στην TV
    if (cg.missions && !cg.missionReveal) return step('px-reveal', 5000, '🕵️ Αποκάλυψη Μυστικών Στόχων', (c) => PX.revealMissions(c, players, now));
    if (cg.missionReveal && PX.revealVisible(cg, now)) return null;
    const v = cg.votes;
    const allIn = () => E.votedCount(cg, players) >= E.voteVoters(cg, players).length;
    if (!cg.finalApplied) {
      if (!(v?.kind === 'final')) return step('fin-vote', 5000, '🗳️ Ψήφος της Παρέας', (c) => E.openVote({ ...c, card: { id: 'partyvote', at: now } }, { kind: 'final', q: 'Η Ψήφος της Παρέας', cardId: 'partyvote' }, now));
      if (v.open && !allIn() && now - (v.at || 0) < wait(30000)) return null; // ψηφίζουν οι εικονικές
      return step('fin-apply', 4000, '✓ Εφαρμογή ψήφου παρέας', (c) => E.logLine(E.closeVote(E.applyFinalVotes(c)), '🗳️ Εφαρμόστηκε η Ψήφος της Παρέας', now));
    }
    if (!cg.riskAsked) {
      if (!(v?.kind === 'risk')) return step('fin-risk', 5000, '🎲 Τελευταίο Ρίσκο', (c) => E.openVote({ ...c, card: { id: 'lastrisk', at: now } }, { kind: 'risk', roster: players, q: 'Τελευταίο Ρίσκο', cardId: 'lastrisk' }, now));
      if (v.open && !allIn() && now - (v.at || 0) < wait(30000)) return null;
      return step('fin-risk-close', 2000, '■ Κλείσιμο ρίσκου', (c) => ({ ...E.closeVote(c), riskAsked: true }));
    }
    const rk = Object.entries(cg.risk || {}).find(([pid, x]) => x === 'risk' && !(cg.riskDone || {})[pid]);
    if (rk && !(cg.riskCard || {})[rk[0]]) return step(`fin-rcard:${rk[0]}`, 3000, '🎴 Κάρτα Δράσης 60″', (c) => E.drawRiskCard(c, rk[0], rnd, now));
    if (rk) return step(`fin-risk:${rk[0]}`, 4000 + 60000, '🎲 Αποτέλεσμα ρίσκου', (c) => E.resolveRisk(c, rk[0], rnd() < 0.5, now));
    const nb = players.find((p) => !(cg.boxDone || {})[p.id]);
    if (nb) return step(`fin-box:${nb.id}`, 4000, `📦 Deal or No Deal · ${nb.name || ''}`, (c) => E.openFinalBox(c, nb.id, 1 + Math.floor(rnd() * 4), rnd));
    const bf = cg.bach ? bachFinale({ cg, players, now }) : null;
    if (bf) return bf;
    if (reh) { const r5 = r5Finale({ cg, players, now, step, rnd }); if (r5 !== undefined) return r5; } // 32.8.0 · 🎰 Slot Arena στο φινάλε
    if (reh) { const r7 = r7Lockdown({ cg, players, now, step }); if (r7 !== undefined) return r7; } // 33.2.0 · 🔒 Lockdown & Heels
    if (reh) { const r8 = r8Film({ cg, players, now, step }); if (r8 !== undefined) return r8; } // 33.3.0 · 🎞️ Ταινία της βραδιάς
    if (reh) { const r9 = r9NewGames({ cg, players, now, step }); if (r9 !== undefined) return r9; } // 6.3.0 · 🎲 Νέα 18+ παιχνίδια
    return reh ? extrasFinale({ cg, now, fast: speed === 'fast' }) : null; // 29.1.0 · μοντάζ στην TV · μετά τέλος βραδιάς
  }
  if (status === 'standby' && reh) { const s6 = r6Standby({ cg, step, rnd, now }); if (s6 !== undefined) return s6; } // 34.0.0 · Lounge
  if (status === 'standby') return step('standby', 8000, '▶ Επιστροφή από το διάλειμμα', (c) => E.setStandby(c, false, now));
  if (cg.xgame) { const xs = xDrive({ cg, players, now, step, rnd }); if (xs !== undefined) return xs; } // 26.0.0
  if (cg.battle || cg.boss) { const ps = pxDrive({ cg, players, now, step }); if (ps !== undefined) return ps; } // 27.0.0

  // 1) Ό,τι «παίζει» τώρα στην TV ολοκληρώνεται πρώτο.
  if (reh) { const l11 = r11Live({ cg, now, step }); if (l11) return l11; } // 11.2.0 · ⭐ κλείσιμο Χρυσής ερώτησης
  if (reh) { const xl = extrasLive({ cg, players, step }); if (xl) return xl; } // 29.1.0 · Εναλλακτική −2/−4 & αποτέλεσμα από το κινητό
  if (reh) { const r4 = r4Live({ cg, players, now, step, rnd }); if (r4 !== undefined) return r4; } // 32.3.0 · επιτραπέζια
  if (reh) { const r3 = r3Live({ cg, players, now, step, rnd }); if (r3 !== undefined) return r3; } // 32.2.0 · 48h/72h
  if (reh) { const r2 = r2Live({ cg, players, now, step, rnd }); if (r2 !== undefined) return r2; } // 31.6.0
  if (reh) { const r6 = r6Live({ cg, players, now, step, rnd }); if (r6 !== undefined) return r6; } // 34.0.0 · νέα του PDF
  if (cg.trial && !cg.trial.done && !cg.rehOffer && E.statsOf(cg, cg.trial.pid).loot >= 1 && players.length > 1) {
    // 23.1.0 · Βέτο & Προσφορά Λείας: μία φορά στη βραδιά η στοχευμένη αγοράζει την ακύρωση με 1 Λεία
    const to = pick(players.filter((p) => p.id !== cg.trial.pid), rnd);
    return step(`offer:${cg.trial.at}`, 5000, '🤝 Προσφορά Λείας', (c) => {
      if (!c.trial || c.trial.done) return c;
      const out = E.lootOffer(c, c.trial.pid, to.id, 1);
      return E.logLine({ ...E.resolveTrial(out, 'pass'), rehOffer: now }, `🤝 ΑΠΟΔΕΚΤΗ ΠΡΟΣΦΟΡΑ · ${players.find((p) => p.id === c.trial.pid)?.name || ''} → ${to.name} · 1 Λεία`, now);
    });
  }
  if (cg.trial && !cg.trial.done) {
    return step(`trial:${cg.trial.at}`, 12000, '⛓️ Αποτέλεσμα δοκιμασίας', (c) => {
      if (!c.trial || c.trial.done) return c;
      const t = TRIALS.find((x) => x.id === c.trial.id);
      const r = rnd(); const outcome = r < 0.6 ? 'win' : r < 0.9 ? 'lose' : 'pass';
      return markTrialSeen(E.logLine(E.resolveTrial(c, outcome), `${outcome === 'win' ? '✅' : outcome === 'lose' ? '❌' : '⏭'} ${t?.title || 'Δοκιμασία'} · πρόβα`, now), c.trial.id);
    });
  }
  // 4.0.0 · 😈 Εκδίκηση: η εικονική διαλέγει στόχο & ποινή, μετά «Εκτελέστηκε»
  const rv = R4.revengeOf(cg);
  if (rv?.phase === 'pick') {
    const tgt = players.find((p) => p.id !== rv.pid)?.id;
    if (tgt) return step(`r4-rev-pick:${rv.at}`, 4000, '😈 Εκδίκηση · επιλογή', (c) => R4.revengePick(c, rv.pid, tgt, rv.opts[Math.floor(rnd() * rv.opts.length)], now));
  }
  if (rv?.phase === 'exec') return step(`r4-rev-done:${rv.at}`, 6000, '😈 Εκδίκηση · εκτελέστηκε', (c) => R4.revengeDone(c, now));
  // 4.0.0 · 🗳️ Κοινό ψηφίζει: κλείσιμο με τις ψήφους (στην πρόβα: εικονικές)
  if (cg.audPoll?.open) return step(`r4-aud-close:${cg.audPoll.id}`, 8000, '🗳️ Κοινό ψηφίζει · αποτέλεσμα', (c) => R4.closeAudPoll(c, {}, { now, players }));
  const w = cg.wheel;
  if (w && !w.done) {
    if (!w.confirmed && now - w.at < 4500 + wait(6000)) return null; // περιμένει την επιβεβαίωση της εικονικής
    return step(`wheel:${w.at}`, 4500 + 8000, '🎡 Ολοκλήρωση Τροχού', (c) => G.endWheel(c, now));
  }
  if (cg.game === 'tod' && cg.tod) {
    const t = cg.tod;
    if (!t.choice) return null; // διαλέγει η εικονική
    if (!t.cardTitle) return step(`tod-card:${t.at}`, 2500, '🎭 Κάρτα Θάρρους/Αλήθειας', (c) => G.todCard(c, pick(t.choice === 'dare' ? VILLA_DARES : VILLA_QUESTIONS, rnd)));
    if (!t.result) return step(`tod-res:${t.at}`, 9000, '🎭 Αποτέλεσμα', (c) => G.todResult(c, rnd() < 0.75 ? 'ok' : 'refuse', now));
    return step(`tod-end:${t.at}`, 4000, '■ Τέλος παιχνιδιού', (c) => G.gameEnd(c.chair?.active ? G.chairOut(c, now) : c));
  }
  if (cg.game === 'dond' && cg.dond) {
    const d = cg.dond;
    if (d.status === 'offer_wait' && d.dp) { const B = DP.dealPlus().banker; const list = B.offers?.length ? B.offers : DOND_OFFERS; return step(`dond-offer:${d.round}`, 3000, '☎️ Προσφορά τραπεζίτη', (c) => { let o = G.dondOffer(c, pick(list, rnd)); if (d.dp.type === 'double') o = { ...o, dond: DP.offerPair(o.dond, pick(list, rnd)) }; return o; }); }
    if (d.status === 'final' && d.dp?.type === 'final' && d.dp.finalOptions?.length && !d.finalWaitAt) return step(`dond-finalwait:${d.at}`, 8000, '🏁 The Final Deal', (c) => ({ ...c, dond: { ...c.dond, finalWaitAt: now } }));
    if (d.status === 'offer_wait') return step(`dond-offer:${d.round}`, 3000, '☎️ Προσφορά τραπεζίτη', (c) => G.dondOffer(c, pick(['+5 πόντοι', '+1 token', '+2 λεία', 'Ασυλία από τον επόμενο Τροχό'], rnd), now));
    if (d.status === 'final') return step(`dond-final:${d.at}`, 5000, '🎁 Άνοιγμα κουτιού', (c) => G.dondReveal(c, now));
    if (['revealed', 'deal'].includes(d.status) && !d.awardedAt) return step(`dond-award:${d.status}:${d.at}`, 6000, '🏆 Απονομή Deal', (c) => G.dondAward(c, rnd() < 0.5, now));
    if (['revealed', 'deal', 'won', 'lost'].includes(d.status)) return step(`dond-end:${d.status}:${d.at}`, 6000, '■ Τέλος Deal', (c) => G.gameEnd(c));
    return null; // ανοίγει κουτιά η εικονική
  }
  // 15.6.0 · Girls' Games στην πρόβα: ψηφοφορία → αποκάλυψη → επόμενη κάρτα → τέλος (ψηφίζουν οι εικονικές)
  if (cg.game === 'gg' && cg.gg) {
    const gg = cg.gg; const tag = `${gg.id}:${gg.round}:${gg.card}`;
    if (gg.phase === 'card') return step(`gg-card:${tag}`, 4000, "🗳️ Παιχνίδια για Κορίτσια · ψηφοφορία", (c) => GG.ggOpenVote(c));
    if (gg.phase === 'vote') {
      const g = ggOf(gg.id);
      const voters = gg.order.filter((id) => !(g.vote === 'rate' && id === gg.performer));
      const all = voters.every((id) => gg.ballots?.[id] != null);
      return step(`gg-vote:${tag}:${all ? 'all' : 'wait'}`, all ? 2500 : 15000, "👀 Παιχνίδια για Κορίτσια · αποκάλυψη", (c) => GG.ggReveal(c, now));
    }
    if (gg.phase === 'reveal' && GG.ggStealTarget(gg)) return step(`gg-steal:${tag}`, 3000, '✨ Κλέψε έναν πόντο', (c) => GG.ggSteal(c, GG.ggStealTarget(c.gg)));
    if (gg.phase === 'reveal') return step(`gg-next:${tag}`, 5000, "➡ Παιχνίδια για Κορίτσια · επόμενη κάρτα", (c) => GG.ggNext(c));
    return step(`gg-end:${gg.id}:${gg.at}`, 6000, "🏆 Παιχνίδια για Κορίτσια · τέλος", (c) => G.gameEnd(c));
  }
  // 32.9.3 · Πρόβα: Μπιρ πονγκ (2ο) και Μάντεψε τι είναι (3ο) ως το τέλος
  if (cg.game === 'beerpong' && cg.bp) {
    const bp = cg.bp;
    if (!bp.winner) return step(`bp-hit:${bp.at}:${bp.cupsA}:${bp.cupsB}`, 2500, '🍺 Μπιρ πονγκ · ποτήρι', (c) => G.bpHit(c, rnd() < 0.5 ? 'a' : 'b', now));
    return step(`bp-end:${bp.at}`, 5000, '■ Τέλος Μπιρ πονγκ', (c) => G.gameEnd(c));
  }
  if (cg.game === 'guess' && cg.guess) {
    const gs = cg.guess;
    if (gs.result == null) return step(`guess-res:${gs.at}`, 8000, '🙈 Μάντεψε τι είναι · αποτέλεσμα', (c) => G.guessResult(c, rnd() < 0.6, now));
    return step(`guess-end:${gs.at}`, 5000, '■ Τέλος Μάντεψε τι είναι', (c) => G.gameEnd(c));
  }
  if (cg.game) return step(`game:${cg.game}`, 8000, '■ Τέλος παιχνιδιού', (c) => G.gameEnd(c));
  const v = cg.votes;
  if (v?.open) {
    const voters = E.voteVoters(cg, players);
    const all = voters.length > 0 && voters.every((id) => (v.ballots || {})[id] != null);
    return step(`vote:${v.at}:${all}`, all ? 3000 : 20000, '🗳️ Κλείσιμο ψηφοφορίας', (c) => E.closeVote(c));
  }
  if (cg.card && !cg.card.autoDone) {
    const card = MOVIE_CARDS.find((x) => x.id === cg.card.id);
    return step(`card:${cg.card.at}`, 7000, '🎴 Αποτέλεσμα κάρτας', (c) => {
      if (!c.card) return c;
      let out = { ...c, card: { ...c.card, autoDone: true } };
      if (card?.opts && c.card.pid) {
        // 23.1.0 · πατάει ένα από τα κουμπιά της κάρτας (όπως στο Tablet)
        const options=card.opts.filter(o=>!E.cardBlock(c,o));
        if (!options.length) return out;
        const o = options[Math.floor(rnd() * options.length)];
        return E.logLine(E.applyCardOpt(out, o), `🎴 ${card.title} · ${o.label} · πρόβα`);
      }
      if (card && c.card.pid && (card.win || card.lose)) {
        const ok = rnd() < 0.6;
        out = E.logLine(E.applyDelta(out, c.card.pid, ok ? card.win : card.lose, { penalty: !ok }), `${ok ? '✅' : '❌'} ${card.title} · πρόβα`);
      }
      return out;
    });
  }

  // 2) Υποχρεωτική κλήρωση + Τροχός.
  if (cg.mandatory?.pending) {
    if (!cg.mandatory.pid) return step(`mand-draw:${cg.mandatory.at}`, 5000, '🎲 Υποχρεωτική κλήρωση', (c) => G.mandatoryDraw(c, players, { rng: rnd, now }).cg);
    return step(`mand-spin:${cg.mandatory.drawnAt}`, 4000, '🎡 Υποχρεωτικός Τροχός', (c) => ({ ...G.spinWheel(c, c.suiteSpun ? pick(WHEELS, rnd).id : 4, c.mandatory.pid, { reason: 'mandatory', rng: rnd, now }).cg, suiteSpun: true })); // 20.0.2 · η πρόβα δείχνει σίγουρα και τον 4ο Τροχό
  }

  // 19.0.0 · Χρυσή Βαλίτσα / Τελικός: όσο παίζουν στην TV, περιμένουμε (οι εικονικές πατούν/ψηφίζουν από το Tablet).
  if (cg.gold && !cg.gold.result) {
    return now > cg.gold.until + 3000 ? step(`gold-end:${cg.gold.at}`, 500, '💼 Τέλος Χρυσής Βαλίτσας', (c) => X.resolveGold(c, {}, players, now)) : null;
  }
  // 20.0.0 · «Γυάλινο γοβάκι» / «Ποια από εμάς;» σε εξέλιξη: περιμένουμε τον χρόνο και αποκαλύπτουμε.
  if (cg.whoq && !cg.whoq.revealed) {
    return { key: `whoq:${cg.whoq.at}`, wait: Math.max(500, cg.whoq.until + 800 - now), label: '👠 Αποκάλυψη', run: (c) => (c.whoq && !c.whoq.revealed ? { ...c, whoq: { ...c.whoq, revealed: true, revealedAt: Math.max(now, c.whoq.until), winners: scoreWho(c.whoq, {}) } } : c) };
  }
  if (cg.duel && cg.duel.phase !== 'reveal' && (status !== 'finale' || cg.duel.tie)) {
    const until = cg.duel.phase === 'bet' ? cg.duel.betUntil : cg.duel.pickUntil;
    return { key: `duel:${cg.duel.at}:${cg.duel.phase}`, wait: Math.max(500, until - now), label: '⚔️ Τελικός', run: (c) => X.advanceDuel(c, {}, players, { now: Math.max(now, until), rng: rnd }) };
  }
  if (cg.duel?.phase === 'reveal' && now - cg.duel.revealAt < wait(20000)) return null;

  // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ πριν από την 1η πράξη (οι απαντήσεις των εικονικών πάνε από το /poll· εδώ ό,τι κάνει η διοργανώτρια).
  if (status === 'transition' && (cg.act || 0) === 0 && !(cg.conquered || {})[0] && !cg.kick) return step('kick-start', 4000, '🚪 Το Ξεκίνημα', (c) => K.startKick(c, players, { now, rng: rnd }));
  if (K.kickActive(cg)) {
    const kk = cg.kick;
    if (kk.stage === 1 && kk.ready2) return step('kick-s2', 5000, '🧦 Στάδιο 2', (c) => K.startStage2(c, { now, rng: rnd }));
    const q = kk.q;
    // Αν δεν έφτασε η απάντηση της εικονικής από το κινητό της (/poll), την καταχωρεί η «διοργανώτρια».
    if (q && !q.done) return step(`kick-a:${q.at}`, 6000, '🚪 Απάντηση Σωστό/Λάθος', (c) => (c.kick?.q?.at === q.at ? K.answerKick(c, rnd() < 0.3 ? q.ans : (q.ans === 'T' ? 'F' : 'T'), players, now) : c));
    if (kk.stage === 1 || kk.stage === 2) return step(`kick-n:${q?.at || kk.stage}`, KICK_REVEAL_MS, '➡️ Επόμενη ερώτηση', (c) => K.stepKick(c, {}, players, { now: Math.max(now, (c.kick?.q?.resolvedAt || 0) + KICK_REVEAL_MS), rng: rnd }));
    const s3 = kk.s3 || {};
    if (s3.pick && !s3.pick.target) return step(`kick-pk:${s3.pick.at}`, 6000, '🎯 Στόχος γαργαλήματος', (c) => K.pickTarget(c, rnd() < 0.5 ? 'chair' : 'hog', players, now));
    if (s3.free && !s3.freed) return step(`kick-fr:${s3.free.at}`, 6000, '🔓 Λύσιμο', (c) => K.freeOne(c, rnd() < 0.5 ? 'chair' : 'hog', players, now));
    if (!s3.chair) {
      const ids = kk.order || [];
      return ids.length < 4 ? step('kick-close', 3000, '■ Τέλος ξεκινήματος', (c) => K.closeKick(c, now))
        : step('kick-s3', 5000, '⛓️ Σύλληψη', (c) => K.setupStage3(c, { chair: ids[0], hog: ids[1], a: ids[2], b: ids[3] }, players, now));
    }
    if (s3.nails === 'check') return step('kick-nails', 3000, '💅 Έλεγχος νυχιών', (c) => K.setNails(c, rnd() < 0.5 ? 'same' : 'diff'));
    if (s3.nails === 'same' && !s3.mode) return step('kick-mode', 3000, '⛓️ Ίδιο δέσιμο', (c) => K.setSameMode(c, rnd() < 0.5 ? 'chair' : 'hogtie'));
    if (K.tickleLeft(s3, now) > 0 && !(k < 1 && s3.tickle?.at && now - s3.tickle.at >= ((s3.tickle.until || 0) - s3.tickle.at) * k)) return null; // 34.1.1 · Γρήγορη πρόβα: συντομότερο γαργάλημα
    if (!s3.finalWinner) return step(`kick-r:${s3.round || 0}`, 5000, '⚔️ Γύρος 1v1', (c) => K.recordRound(c, rnd() < 0.5 ? c.kick.s3.a : c.kick.s3.b, rnd() < 0.5 ? 'chair' : 'hog', players, now));
    return step('kick-close', 5000, '■ Κλείσιμο Φάσης Εκκίνησης', (c) => K.closeKick(c, now));
  }

  // 3) Μεταβάσεις πράξεων.
  if (status === 'transition') {
    const closed = (cg.conquered || {})[cg.act || 0];
    if (closed) {
      if (cg.mvp?.pid && !cg.mvp.perk) return step(`mvp:${cg.act}`, 4000, '🏅 MVP Πράξης', (c) => E.setMvpPerk(c, E.MVP_PERKS[Math.floor(rnd() * E.MVP_PERKS.length)].id, players));
      const last = (cg.act || 0) >= E.actsOf(cg).length - 1;
      if (last && !cg.duel && players.length >= 2) return step('duel', 6000, '⚔️ Τελικός 2 φιναλίστ', (c) => X.startDuel(c, players, { now, rng: rnd }));
      return last ? step('to-finale', 6000, '👑 Φινάλε', (c) => E.toFinale(c, now)) : step(`next:${cg.act}`, 9000, '➡️ Επόμενη ήπειρος', (c) => E.goNext(c, now));
    }
    return step(`start:${cg.act}`, 9000, '▶ Έναρξη πράξης', (c) => { const o = E.startAct(c, players, now); return BD.boardStart(o, players, { rng: rnd, now }); });
  }
  // 20.0.0 · Στη 2η πράξη της πρόβας: «Γυάλινο γοβάκι» (αν υπάρχουν απαντήσεις δώρου).
  // 20.0.2 · 2η πράξη: «Γυάλινο γοβάκι» · 3η πράξη: «Ποια από εμάς;»
  if (status === 'active' && [1, 2].includes(cg.act || 0) && giftPrefs && (cg.board?.rolls || 0) >= 1 && (cg.whoq?.at || 0) < (cg.actStartedAt || 0) && !(cg.wheel && !cg.wheel.done) && !cg.game) {
    const q = makeWhoQuestion((cg.act || 0) === 1 ? 'shoe' : 'q', players, giftPrefs, { rng: rnd, now, secs: 20 });
    if (q) return step(`whoq:${cg.act}`, 5000, '👠 Γυάλινο γοβάκι', (c) => ({ ...c, whoq: q }));
  }
  // 23.0.0 · Μυστική Αποστολή: μία επιτυχία ανά πράξη (ό,τι θα πατούσε η διοργανώτρια στο «✓ Επιτυχία»).
  if (status === 'active' && MOVIE_MISSIONS.length && (cg.board?.rolls || 0) >= 3 && (cg.mmRehearsedAt || 0) < (cg.actStartedAt || 0) && !(cg.wheel && !cg.wheel.done) && !cg.game && !cg.cgame) {
    // 23.1.0 · όλες οι αποστολές μοιράζονται στις πράξεις (π.χ. 11 σε 4 πράξεις → 3 ανά πράξη)
    const nActs = E.actsOf(cg).length || 1;
    const ms = (cg.bach ? BACH_MISSIONS : MOVIE_MISSIONS).filter((_, i) => i % nActs === (cg.act || 0) % nActs);
    return step(`mission:${cg.act}`, 4000, `📲 Αποστολές · ${ms.map((m) => m.title).join(', ')}`, (c) => {
      let out = { ...c, mmRehearsedAt: now };
      for (const m of ms) { const who = pick(players, rnd); out = E.logLine(E.applyDelta(out, who.id, { points: m.reward || 2 }), `📲 ${who.name}: «${m.title}» +${m.reward || 2}`, now); }
      return out;
    });
  }
  // 23.1.0 · Ρουλέτα Μέρας / Πρωινού (48h & 72h): μία κλήρωση 1–12 στη βραδιά
  const dayAlt = TEN_GAMES_DAY_ALT();
  if (status === 'active' && dayAlt && dayAlt.formats.includes(cg.format) && !cg.rehDayRoulette && (cg.board?.rolls || 0) >= 2 && !cg.cgame && !(cg.wheel && !cg.wheel.done) && !cg.game) {
    const n = 1 + Math.floor(rnd() * dayAlt.list.length);
    return step('day-roulette', 3000, '☀️ Ρουλέτα Μέρας', (c) => E.logLine({ ...c, rehDayRoulette: now }, `☀️ Ρουλέτα Μέρας ${n}: ${dayAlt.list[n - 1].split(' — ')[0]}`, now));
  }
  // 19.0.0 · Μία Χρυσή Βαλίτσα στην 1η και στην 3η πράξη της πρόβας (όταν δεν τρέχει άλλη σκηνή).
  if (status === 'active' && [0, 2].includes(cg.act || 0) && (cg.board?.rolls || 0) >= 2 && (cg.gold?.at || 0) < (cg.actStartedAt || 0) && !(cg.wheel && !cg.wheel.done) && !cg.game) {
    return step(`gold:${cg.act}`, 5000, '💼 Χρυσή Βαλίτσα', (c) => X.startGold(c, { now, rng: rnd }));
  }

  // 21.0.0 · Παιχνίδι ηπείρου (2–5): ένα ανά πράξη στην πρόβα, με χρόνο ×¼ · ό,τι θα πατούσε η διοργανώτρια.
  const cgm = cg.cgame;
  if (cgm) {
    const d = contGameOf(cgm.id);
    if (!d || cgm.outcome) return step(`cg-clear:${cgm.at}`, 5000, '✓ Κλείσιμο παιχνιδιού', (c) => CG.clearContGame(c));
    const left0 = CG.secsLeft(cgm, now);
    // 34.1.1 · Γρήγορη πρόβα: το παιχνίδι ηπείρου κρατά μόνο το ανάλογο κομμάτι του χρόνου του (Κανονική: όλο)
    const left = k < 1 && CG.elapsedSecs(cgm, now) >= (d.secs || 0) * k ? 0 : left0;
    // 23.1.0 · ⏸️ Παύση Ασφαλείας: μία φορά στη βραδιά παγώνει και συνεχίζει από το ίδιο δευτερόλεπτο
    if (cgm.pausedAt) return step(`cg-resume:${cgm.at}`, 3000, '▶ Συνέχεια σκηνής', (c) => CG.resumeGame(c, now));
    if (!cg.rehPause && left0 > 5) return step(`cg-pause:${cgm.at}`, 2000, '⏸️ Παύση', (c) => ({ ...CG.pauseGame(c, now), rehPause: now }));
    if (d.rounds) {
      const el = CG.elapsedSecs(cgm, now);
      for (let i = 0; i < d.rounds.n; i += 1) {
        const r = (cgm.rounds || [])[i] || {};
        if (r.ok != null) continue;
        if (!r.tickler && (i === CG.roundOf(cgm, d, now) || left === 0)) {
          const pool = players.filter((p) => p.id !== cgm.roles.b);
          if (pool.length) return step(`cg-tk:${cgm.at}:${i}`, 1500, '🤫 Κρυφή γαργαλήτρια', (c) => CG.setTickler(c, i, pick(pool, rnd).id));
        }
        if (r.tickler && (el >= (i + 1) * d.rounds.secs || left === 0)) return step(`cg-rr:${cgm.at}:${i}`, 1500, '🙈 Αναγνώριση', (c) => CG.roundResult(c, i, rnd() < 0.5, players, now));
        break;
      }
    }
    if (d.decisions && left > 0) {
      const miss = d.decisions.find(([k]) => !(cgm.decisions || {})[k]);
      if (miss) return step(`cg-dec:${cgm.at}:${miss[0]}`, 6000, '🗳️ Απόφαση', (c) => CG.setDecision(c, miss[0], pick(players, rnd).id));
    }
    if (d.counter && left > 0 && (!d.counter.max || cgm.count < d.counter.max)) return step(`cg-hit:${cgm.at}:${cgm.count}`, 8000, `+1 ${d.counter.label}`, (c) => CG.hit(c, players, now, d.counter.duo ? pick(d.counter.duo, rnd) : ''));
    if (left > 0) return null;
    const sug = CG.suggestedOutcome(cgm, d);
    const ok = d.outcomes.filter((o) => !o.zoneTo || cgm.roles[o.zoneTo]);
    const oc = sug || pick(ok, rnd).id;
    const others = players.filter((p) => !Object.values(cgm.roles).includes(p.id));
    const cutter = others.length ? pick(others, rnd).id : '';
    const needCutter = d.outcomes.find((o) => o.id === oc)?.needs === 'cutter';
    const final = needCutter && !cutter ? (ok.find((o) => !o.needs)?.id || oc) : oc;
    return step(`cg-end:${cgm.at}`, 2000, '🏁 Αποτέλεσμα παιχνιδιού', (c) => CG.endContGame(c, final, { cutter }, players, now));
  }
  // 21.0.0 · Ψηφιακά (Ρουλέτα / Πάνελ Ληστείας / Radar): ένα ανά πράξη στην πρόβα, μετά την κάρτα.
  const dgm = cg.dgame;
  if (dgm) {
    if (dgm.done) return step(`dg-clear:${dgm.at}`, 4000, '✓ Κλείσιμο', (c) => DG.clearDgame(c));
    // (οι εικονικές απαντούν πρώτα από το κινητό τους· αυτό είναι μόνο εφεδρικό, μετά από 10″)
    if (dgm.kind === 'roulette' && now >= dgm.at + DG.SPIN_MS) return { key: `dg-r:${dgm.at}`, wait: 10_000, label: '🎡 Απόφαση στόχου', run: (c) => DG.decideRoulette(c, rnd() < 0.4 ? 'immune' : 'go', players, { now, scale: 0.25 }) };
    if (dgm.kind === 'hpanel') return { key: `dg-h:${dgm.at}`, wait: 10_000, label: '🦹 Απόφαση αμυνόμενης', run: (c) => DG.decideHeist(c, rnd() < 0.5 ? 'duel' : 'give', players, { now, scale: 0.25 }) };
    if (dgm.kind === 'radar' && now > dgm.until) return step(`dg-c:${dgm.at}`, 1000, '📡 Κλείσιμο Radar', (c) => DG.closeRadar(c, polls, players, now));
    if (dgm.kind !== 'radar') return null;
  }
  // 21.0.0 · Κάρτα v21: μία ανά πράξη στην πρόβα (με τη σειρά), αποτέλεσμα όπως θα το πατούσε η διοργανώτρια.
  const vc = cg.vcard;
  if (vc) {
    const card = v21CardOf(vc.id);
    if (!card || vc.outcome) return step(`vc-clear:${vc.at}`, 4000, '✓ Κλείσιμο κάρτας', (c) => VC.clearCard(c));
    if (vc.until && now < vc.until) return null;
    const free = players.filter((p) => !Object.values(vc.roles).includes(p.id));
    const missing = Object.keys(card.roles).find((k) => !vc.roles[k] && card.outcomes.some((o) => (o.needs || []).includes(k)));
    if (missing && free.length) return step(`vc-role:${vc.at}:${missing}`, 2000, '🃏 Ρόλος κάρτας', (c) => VC.setCardRole(c, missing, pick(free, rnd).id));
    const ready = card.outcomes.filter((o) => VC.outcomeReady(card, vc, cg, o));
    const oc = ready.length ? pick(ready, rnd) : null;
    if (!oc) return step(`vc-abort:${vc.at}`, 3000, '✕ Κάρτα χωρίς αποτέλεσμα', (c) => VC.abortCard(c));
    if (card.poll && now - vc.at < 8000) return null; // οι εικονικές ψηφίζουν από το κινητό τους
    if (card.poll === 'risk2') {
      const yes = Object.entries(polls?.risk2 && Number(polls.risk2.at) === Number(vc.at) ? polls.risk2.votes || {} : {}).filter(([, v]) => v === 'yes').map(([pid]) => pid).filter((pid) => !vc.risk?.[pid]);
      if (yes.length) return step(`vc-risk:${vc.at}:${yes[0]}`, 2500, '🎲 Διπλό Ρίσκο · αποτέλεσμα', (c) => VC.riskResult(c, yes[0], rnd() < 0.5, players, now));
    }
    return step(`vc-end:${vc.at}`, 6000, `🃏 ${card.name}`, (c) => {
      let out = VC.endCard(c, oc.id, players, polls, now);
      if (oc.game && out !== c) {
        const r = Object.fromEntries(Object.entries(oc.game.map).map(([gk, ck]) => [gk, c.vcard.roles[ck]]).filter(([, pid]) => pid));
        out = CG.startContGame(VC.clearCard(out), oc.game.id, r, players, { now, skipOnStart: true, scale: 0.25 });
      }
      return out;
    });
  }
  // 21.0.0 · Η πρόβα δείχνει ΟΛΑ τα νέα: όλα τα παιχνίδια (ηπείρων, γύρων, 5Δ, σενάρια Σ1–Σ5), όλες τις κάρτες
  // και τα 3 ψηφιακά, μοιρασμένα στις πράξεις (μερίδιο = ό,τι μένει ÷ πράξεις που μένουν). Χρόνοι ×¼.
  const freeNow = status === 'active' && cg.board?.on && (cg.board.rolls || 0) >= 1 && !cg.board.pending && !(cg.wheel && !cg.wheel.done) && !cg.game && !(cg.trial && !cg.trial.done) && !cg.cgame && !cg.vcard && !DG.dgameBlocking(cg) && !(cg.dgame && cg.dgame.kind !== 'radar') && !(cg.votes?.open) && !cg.xgame && !cg.battle && !cg.boss;
  if (freeNow && reh) { const f11 = r11Free({ cg, players, now, step, rnd }); if (f11) return f11; } // 11.2.0 · 📰 ⭐ 🎲
  if (freeNow && reh) { const xf = extrasFree({ cg, players, step, acts: E.actsOf(cg).length || 1 }); if (xf) return xf; } // 29.1.0
  if (freeNow && reh) { const r4 = r4Free({ cg, players, now, step, rnd }); if (r4) return r4; } // 32.3.0
  if (freeNow && reh) { const r3 = r3Free({ cg, players, now, step, rnd }); if (r3) return r3; } // 32.2.0
  if (freeNow && reh) { const r6 = r6Free({ cg, players, now, step, rnd }); if (r6) return r6; } // 34.0.0
  if (freeNow && reh) { const r2 = r2Free({ cg, players, now, step, rnd }); if (r2) return r2; } // 31.6.0
  if (freeNow && cg.bach) { const s = bachNext({ cg, players, acts: E.actsOf(cg).length || 1, now, step, rnd }); if (s) return s; }
  if (freeNow) {
    const act = cg.act || 0;
    const actsLeft = Math.max(1, E.actsOf(cg).length - act);
    const quota = (playedList, total) => {
      const thisAct = playedList.filter((x) => x.act === act).length;
      const pendingN = total.length;
      return pendingN > 0 && thisAct < Math.ceil((pendingN + thisAct) / actsLeft);
    };
    const shuffled = () => [...players].sort(() => rnd() - 0.5).map((p) => p.id);
    // παιχνίδια
    const gPlayed = cg.cgamesPlayed || [];
    const gSkip = cg.rehearsalSkip?.games || [];
    // 22.7.0 · με σταθερή κατανομή (τα 10 παιχνίδια) ο Πιλότος παίζει ΜΟΝΟ τα παιχνίδια της πράξης, το καθένα μία φορά σε αυτή την πράξη.
    const fixed = gamesForAct(E.currentAct(cg).continent, cg.format, act);
    const fixedOn = fixed.some((g) => g.group === 'ten') || E.currentAct(cg).continent === 'max_prison'; // 4.0.0 · Ήπειρος 6: μόνο τα 4 δικά της
    const gPending = fixedOn
      ? fixed.filter((g) => !gPlayed.some((x) => x.id === g.id && x.act === act) && !gSkip.includes(g.id))
      : ALL_GAMES.filter((g) => !gPlayed.some((x) => x.id === g.id) && !gSkip.includes(g.id));
    if (fixedOn ? gPending.length > 0 : quota(gPlayed, gPending)) {
      const own = gamesForAct(E.currentAct(cg).continent, cg.format, cg.act || 0).map((g) => g.id);
      const order = fixedOn ? gPending : [...gPending.filter((g) => own.includes(g.id)), ...gPending.filter((g) => g.group === 'scenario'), ...gPending];
      for (const d of order) {
        const ids = shuffled();
        const roles = {};
        Object.entries(d.roles).filter(([, r]) => !r.optional).forEach(([k], i) => { roles[k] = ids[i]; });
        if (Object.values(roles).every(Boolean)) return step(`cg-start:${act}:${gPlayed.length}`, 4000, `🎮 ${d.no} ${d.title}`, (c) => (d.bank || []).reduce((o, id) => { const b = bankOf(id); return b?.list?.length ? E.logLine(o, `❓ ${b.label}: ${pick(b.list, rnd)}`, now) : o; }, CG.startContGame(c, d.id, roles, players, { now, scale: 0.25 })));
      }
      return step(`cg-skip:${act}`, 500, '⏭ Παιχνίδια που θέλουν περισσότερες παίκτριες', (c) => ({ ...c, rehearsalSkip: { ...(c.rehearsalSkip || {}), games: [...gSkip, ...gPending.map((g) => g.id)] } }));
    }
    // κάρτες
    const cPlayed = cg.vcardsPlayed || [];
    const cSkip = cg.rehearsalSkip?.cards || [];
    // Upgrade 2.0 §4 · τα Δυναμικά Γεγονότα / Συνδυαστικές τα διαλέγει ο οργανωτής ανά ήπειρο — όχι στη σταθερή σειρά
    const cPending = V21_CARDS.filter((c) => !c.conts && !cPlayed.some((x) => x.id === c.id) && !cSkip.includes(c.id));
    if (quota(cPlayed, cPending)) {
      for (const card of cPending) {
        const roles = VC.autoRoles(card, cg, players);
        const pool = shuffled().filter((id) => !Object.values(roles).includes(id));
        Object.entries(card.roles).filter(([k, r]) => !r.optional && !roles[k]).forEach(([k]) => { roles[k] = pool.shift() || ''; });
        if (Object.entries(card.roles).every(([k, r]) => r.optional || roles[k])) return step(`vc-start:${act}:${cPlayed.length}`, 4000, `🃏 ${card.name}`, (c) => VC.startCard(c, card.id, roles, players, now, 0.25));
      }
      return step(`vc-skip:${act}`, 500, '⏭ Κάρτες που θέλουν περισσότερες παίκτριες', (c) => ({ ...c, rehearsalSkip: { ...(c.rehearsalSkip || {}), cards: [...cSkip, ...cPending.map((x) => x.id)] } }));
    }
    // ψηφιακά
    const dPlayed = cg.dgamesPlayed || [];
    const dPending = ['roulette', 'hpanel', 'radar'].filter((k) => !dPlayed.some((x) => x.kind === k) && !(k === 'radar' && cg.dgame));
    if (players.length >= 2 && quota(dPlayed, dPending)) {
      const kind = dPending[0];
      const [a1, a2] = shuffled();
      if (kind === 'roulette') return step(`dg-start:${act}:${kind}`, 4000, '🎡 Ρουλέτα Εντολών', (c) => DG.startRoulette(c, players, { now, rng: rnd }));
      if (kind === 'hpanel') return step(`dg-start:${act}:${kind}`, 4000, '🦹 Πάνελ Ληστείας', (c) => DG.startHeistPanel(c, a1, a2, rnd() < 0.5 ? 'loot' : 'points', now));
      return step(`dg-start:${act}:${kind}`, 4000, '📡 Νυχτερινό Radar', (c) => DG.startRadar(c, players, { now, mins: 1, rng: rnd }));
    }
    // 26.0.0 · Παιχνίδια & Ειδικά Γεγονότα + έξτρα δοκιμασίες
    const cov = coverNext({ cg, players, now, step, rnd, actsLeft });
    if (cov) return cov;
    const px = pxNext({ cg, players, now, step, actsLeft, lastAct: act >= E.actsOf(cg).length - 1 }); // 27.0.0
    if (px) return px;
  }

  // 4) Ενεργή πράξη: ταμπλό.
  const b = cg.board;
  if (!b?.on) return step(`board-start:${cg.act}`, 3000, '🎲 Έναρξη ταμπλό', (c) => BD.boardStart(c, players, { rng: rnd, now }));
  // 32.9.3 · Πρόβα: κουμπιά Tablet που δεν δοκιμάζονταν (Ένταλμα, +1 Καταζητούμενη, Καταζητούμενη, Μπιρ πονγκ, Μάντεψε τι είναι)
  if (status === 'active' && !b.pending && players.length >= 2 && !(cg.wheel && !cg.wheel.done)) {
    const tgt = players[(b.rolls || 0) % players.length].id;
    if ((cg.act || 0) === 1 && (b.rolls || 0) >= 1 && !cg.rehWarrantAt) return step('reh-warrant', 3000, '🚨 Ένταλμα', (c) => ({ ...G.issueWarrant(c, tgt, now), rehWarrantAt: now }));
    if ((cg.act || 0) === 1 && cg.rehWarrantAt && !cg.rehWantedAt) return step('reh-wanted', 3000, '⭐ +1 Καταζητούμενη', (c) => ({ ...G.raiseWanted(c, tgt, now), rehWantedAt: now }));
    if ((cg.act || 0) === 1 && cg.rehWantedAt && !cg.rehMostAt) return step('reh-most', 3000, '🎯 Καταζητούμενη', (c) => ({ ...G.setMostWanted(c, tgt, now), rehMostAt: now }));
    if ((cg.act || 0) === 0 && (b.rolls || 0) >= 2 && !cg.rehBpAt) {
      const half = Math.ceil(players.length / 2);
      return step('reh-bp', 4000, '🍺 Μπιρ πονγκ', (c) => ({ ...G.bpStart(c, players.slice(0, half).map((p) => p.id), players.slice(half).map((p) => p.id), 3, now), rehBpAt: now }));
    }
    // 4.0.0 · 🏰 Χάρτης βίλας: στην Κατάληψη της Βίλας οι εικονικές καταλαμβάνουν ζώνες (φαίνεται ο χάρτης στην TV)
    const zonesTaken = Object.keys(cg.villaZones || {}).length;
    if (E.currentAct(cg).continent === 'villa_takeover' && (b.rolls || 0) >= 1 + zonesTaken && (cg.rehZones || 0) < 4) return step(`reh-zone:${cg.rehZones || 0}`, 3000, '🏰 Κατάληψη ζώνης', (c) => ({ ...CG.setZoneOwner(c, CG.freeZone(c), tgt, now), rehZones: (c.rehZones || 0) + 1 }));
    // 4.0.0 · 🗳️ Κοινό ψηφίζει: μία ποινή (Πράξη 2) και μία νικήτρια (Πράξη 3), με εικονικές ψήφους
    const rehVotes = (o) => ({ ...o, audPoll: o.audPoll ? { ...o.audPoll, rehVotes: Object.fromEntries(o.audPoll.options.map((x) => [x.id, 1 + Math.floor(rnd() * 6)])) } : o.audPoll });
    if ((cg.act || 0) === 1 && (b.rolls || 0) >= 3 && !cg.rehAudPenAt) return step('reh-aud-pen', 3000, '🗳️ Κοινό ψηφίζει · ποινή', (c) => ({ ...rehVotes(R4.openAudPoll(c, { kind: 'penalty', pid: tgt, rng: rnd, now, players })), rehAudPenAt: now }));
    if ((cg.act || 0) === 2 && (b.rolls || 0) >= 2 && !cg.rehAudWinAt) return step('reh-aud-win', 3000, '🗳️ Κοινό ψηφίζει · νικήτρια', (c) => ({ ...rehVotes(R4.openAudPoll(c, { kind: 'winner', rng: rnd, now, players })), rehAudWinAt: now }));
    if ((cg.act || 0) === 0 && (b.rolls || 0) >= 3 && cg.rehBpAt && !cg.rehGuessAt) return step('reh-guess', 4000, '🙈 Μάντεψε τι είναι', (c) => ({ ...G.guessStart(c, tgt, 'Σαγιονάρα', now), rehGuessAt: now }));
  }
  // 16.0.0 · Τελευταία ήπειρος: πριν κλείσει η πράξη (που οδηγεί κατευθείαν στο φινάλε), ένα Deal or No Deal
  // (4ο παιχνίδι, PDF v15) για την πρώτη στην κατάταξη. Έτσι η Πρόβα δοκιμάζει και το Deal or No Deal και τις
  // κινήσεις των κινητών σε αυτό (κουτί, DEAL / NO DEAL). Πριν δεν άνοιγε ποτέ αυτόματα.
  // 19.0.1 · Πρόβα: κάθε ήπειρος κλείνει αφού ρίξει η καθεμία 2 φορές (όχι όταν τερματίσουν ΟΛΕΣ → ~100 ζαριές, >1 ώρα).
  const actDone = b.allDone || (!b.pending && (b.rolls || 0) >= Math.max(4, players.length * 2));
  if (actDone && (cg.act || 0) >= E.actsOf(cg).length - 1 && !cg.dondPlayedAt && players.length) {
    const leader = [...players].sort((x, y) => (E.statsOf(cg, y.id).points || 0) - (E.statsOf(cg, x.id).points || 0))[0].id;
    return step('dond-start', 5000, '💼 Deal or No Deal', (c) => E.logLine({ ...G.dondStart(c, leader, leader, { rng: rnd, now }), dondPlayedAt: now }, '💼 Deal or No Deal · πρόβα'));
  }
  // 32.3.0 · Αν κανένα πιόνι δεν έπεσε σε «Παιχνίδι» ως το κλείσιμο της 1ης πράξης, η Πρόβα παίζει μόνη της ένα Girls' Game.
  if (actDone && !cg.ggRehearsedAt && !cg.game && players.length >= 2) {
    const gid = GIRLS_GAMES[0].id;
    return step(`gg-auto:${cg.act}`, 3500, `💃 ${ggOf(gid).name}`, (c) => ({ ...GG.ggStart(c, gid, { players, mode: 'round', round: 0, now }), ggRehearsedAt: now }));
  }
  if (actDone) {
    // 19.0.0 · Πριν κλείσει η ΤΕΛΕΥΤΑΙΑ πράξη (που οδηγεί στο φινάλε): ο Τελικός 2 φιναλίστ.
    const lastAct = (cg.act || 0) >= E.actsOf(cg).length - 1;
    if (lastAct && !cg.duel && players.length >= 2) return step('duel', 6000, '⚔️ Τελικός 2 φιναλίστ', (c) => X.startDuel(c, players, { now, rng: rnd }));
    return step(`close:${cg.act}`, 6000, '■ Κλείσιμο πράξης', (c) => E.closeAct(IN.revealAlliances(c, players, now), players, now));
  }
  const p = b.pending;
  if (!p) return null; // σειρά εικονικής να ρίξει
  if (!p.autoAt) {
    const sq = squareOf(p.index);
    const mark = (c) => ({ ...c, board: { ...c.board, pending: { ...c.board.pending, autoAt: now } } });
    const pid = p.pid;
    if (sq.kind === 'trial') {
      const list = TRIALS.filter((t) => t.id !== 'nightsock' && !t.needsBare && !t.pair); // 24.2.0 · χωρίς 2η παίκτρια στην αυτόματη πρόβα
      const hot = cg.vip ? list.filter((t) => VIP_INTENSE_TRIALS.includes(t.id)) : []; // 29.1.0 · 💎 VIP: πρώτα οι έντονες
      return step(`sq:${p.index}:${b.rolls}`, 3500, '⛓️ Δοκιμασία τετραγώνου', (c) => { const id = pick(hot.length ? hot : list, rnd).id; return mark(markVipTrial(E.logLine(E.startTrial({ ...c, card: null }, id, pid, { now }), `⛓️ Δοκιμασία · πρόβα${hot.length ? ' · 💎 VIP' : ''}`), id)); });
    }
    if (sq.kind === 'card') {
      const list = MOVIE_CARDS.filter((x) => !['final', 'risk'].includes(x.vote));
      return step(`sq:${p.index}:${b.rolls}`, 3500, '🎴 Κάρτα τετραγώνου', (c) => {
        const card = pick(list, rnd);
        if (cardPickOn()) return mark(E.logLine(offerCards(c, pid, list, { rng: rnd, now }), '🎴 Επιλογή κάρτας από το κινητό · πρόβα'));
        let out = { ...c, trial: null, card: { id: card.id, pid, pid2: '', prompt: '', at: now } };
        if (card.vote) out = E.openVote(out, { kind: card.vote, q: card.title, cardId: card.id, pid }, now);
        return mark(E.logLine(out, `🎴 ${card.title} · πρόβα`));
      });
    }
    if (sq.kind === 'wheel') return step(`sq:${p.index}:${b.rolls}`, 3500, '🎡 Τροχός τετραγώνου', (c) => mark(markVipWheel(G.spinWheel(c, wheelOf(Number(sq.value) || 1).id, pid, { reason: 'board', rng: rnd, now }).cg)));
    // 15.6.0 · κάθε δεύτερο τετράγωνο «Παιχνίδι» στην πρόβα: ένα από τα 4 Girls' Games (μεμονωμένος γύρος, 4 κάρτες), εναλλάξ
    // 23.0.0 · το ΠΡΩΤΟ τετράγωνο «Παιχνίδι» της βραδιάς είναι πάντα Girls' Game (όχι μόνο σε μονή ζαριά).
    if (sq.kind === 'game' && (b.rolls % 2 === 1 || !cg.ggRehearsedAt)) {
      const gid = GIRLS_GAMES[Math.floor(b.rolls / 2) % GIRLS_GAMES.length].id;
      return step(`sq:${p.index}:${b.rolls}`, 3500, `💃 ${ggOf(gid).name}`, (c) => mark({ ...GG.ggStart(c, gid, { players, mode: 'round', round: Math.floor(b.rolls / 8) % 3, now }), ggRehearsedAt: now }));
    }
    if (sq.kind === 'game') return step(`sq:${p.index}:${b.rolls}`, 3500, '🎭 Θάρρος ή Αλήθεια', (c) => mark(G.todStart(c, pid, now)));
    if (sq.kind === 'chair') return step(`sq:${p.index}:${b.rolls}`, 3500, '🪑 Καρέκλα', (c) => mark(G.todStart(G.chairIn(c, pid, now), pid, now)));
    return step(`sq:${p.index}:${b.rolls}`, 4000, '➡️ Επόμενη σειρά', (c) => BD.boardResolve(c));
  }
  return step(`resolve:${p.index}:${b.rolls}`, 4000, '➡️ Επόμενη σειρά', (c) => BD.boardResolve({ ...c, card: c.card?.autoDone ? null : c.card, votes: c.votes?.open ? c.votes : null }));
}
