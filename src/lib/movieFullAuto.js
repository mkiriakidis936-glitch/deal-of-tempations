// 12.1.0 · Πλήρης αυτόματη πρόβα της Ταινίας: όλη η βραδιά τρέχει μόνη της ώστε να τη βλέπεις στην TV.
// ΑΣΦΑΛΕΙΑ: δουλεύει ΜΟΝΟ όταν ΟΛΕΣ οι παίκτριες είναι εικονικές (player.bot). Αν μπει αληθινή, σταματά (isFullAutoAllowed).
// Χρησιμοποιεί τις ίδιες συναρτήσεις του μηχανισμού με τα κουμπιά της διοργανώτριας.
// Οι εικονικές παίκτριες (rehearsalBots) κάνουν τις δικές τους κινήσεις· εδώ γίνονται μόνο όσα θα έκανε η διοργανώτρια.
// Καθαρή συνάρτηση: επιστρέφει { key, wait, label, run(cg) } ή null.

import * as E from './campaignEngine.js';
import * as BD from './movieBoardEngine.js';
import * as G from './movieGamesEngine.js';
import * as GG from './girlsGamesEngine.js'; // 15.6.0
import { GIRLS_GAMES, ggOf } from '../data/modes/girlsGames.js';
import { TRIALS, MOVIE_CARDS } from '../data/modes/campaignContent.js';
import { WHEELS, wheelOf } from '../data/modes/movieGames.js';
import { squareOf } from '../data/modes/movieBoard.js';
import { VILLA_QUESTIONS, VILLA_DARES } from '../data/modes/villaContent.js';
import * as X from './showExtras.js'; // 19.0.0 · Χρυσή Βαλίτσα & Τελικός και στην πρόβα
import { makeWhoQuestion, scoreWho } from './gifts.js'; // 20.0.0

export const isFullAutoAllowed = (players = []) => players.length >= 2 && players.every((p) => p.bot);

const SPEED = { normal: 1, fast: 0.2 };
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];

export function fullAutoStep({ cg, players = [], now = Date.now(), speed = 'normal', rnd = Math.random, stopped = false, giftPrefs = null } = {}) {
  if (!cg || stopped || !isFullAutoAllowed(players)) return null;
  const k = SPEED[speed] || 1;
  const wait = (ms) => Math.round(ms * k);
  const status = cg.status || 'transition';
  const step = (key, ms, label, run) => ({ key, wait: wait(ms), label, run });

  if (status === 'finale') return null; // τέλος ταινίας
  if (status === 'standby') return step('standby', 8000, '▶ Επιστροφή από το διάλειμμα', (c) => E.setStandby(c, false, now));

  // 1) Ό,τι «παίζει» τώρα στην TV ολοκληρώνεται πρώτο.
  if (cg.trial && !cg.trial.done) {
    return step(`trial:${cg.trial.at}`, 12000, '⛓️ Αποτέλεσμα δοκιμασίας', (c) => {
      if (!c.trial || c.trial.done) return c;
      const t = TRIALS.find((x) => x.id === c.trial.id);
      const r = rnd(); const outcome = r < 0.6 ? 'win' : r < 0.9 ? 'lose' : 'pass';
      return E.logLine(E.resolveTrial(c, outcome), `${outcome === 'win' ? '✅' : outcome === 'lose' ? '❌' : '⏭'} ${t?.title || 'Δοκιμασία'} · πρόβα`, now);
    });
  }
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
  if (cg.duel && cg.duel.phase !== 'reveal' && status !== 'finale') {
    const until = cg.duel.phase === 'bet' ? cg.duel.betUntil : cg.duel.pickUntil;
    return { key: `duel:${cg.duel.at}:${cg.duel.phase}`, wait: Math.max(500, until - now), label: '⚔️ Τελικός', run: (c) => X.advanceDuel(c, {}, players, { now: Math.max(now, until), rng: rnd }) };
  }
  if (cg.duel?.phase === 'reveal' && now - cg.duel.revealAt < wait(20000)) return null;

  // 3) Μεταβάσεις πράξεων.
  if (status === 'transition') {
    const closed = (cg.conquered || {})[cg.act || 0];
    if (closed) {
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
  // 19.0.0 · Μία Χρυσή Βαλίτσα στην 1η και στην 3η πράξη της πρόβας (όταν δεν τρέχει άλλη σκηνή).
  if (status === 'active' && [0, 2].includes(cg.act || 0) && (cg.board?.rolls || 0) >= 2 && (cg.gold?.at || 0) < (cg.actStartedAt || 0) && !(cg.wheel && !cg.wheel.done) && !cg.game) {
    return step(`gold:${cg.act}`, 5000, '💼 Χρυσή Βαλίτσα', (c) => X.startGold(c, { now, rng: rnd }));
  }

  // 4) Ενεργή πράξη: ταμπλό.
  const b = cg.board;
  if (!b?.on) return step(`board-start:${cg.act}`, 3000, '🎲 Έναρξη ταμπλό', (c) => BD.boardStart(c, players, { rng: rnd, now }));
  // 16.0.0 · Τελευταία ήπειρος: πριν κλείσει η πράξη (που οδηγεί κατευθείαν στο φινάλε), ένα Deal or No Deal
  // (4ο παιχνίδι, PDF v15) για την πρώτη στην κατάταξη. Έτσι η Πρόβα δοκιμάζει και το Deal or No Deal και τις
  // κινήσεις των κινητών σε αυτό (κουτί, DEAL / NO DEAL). Πριν δεν άνοιγε ποτέ αυτόματα.
  // 19.0.1 · Πρόβα: κάθε ήπειρος κλείνει αφού ρίξει η καθεμία 2 φορές (όχι όταν τερματίσουν ΟΛΕΣ → ~100 ζαριές, >1 ώρα).
  const actDone = b.allDone || (!b.pending && (b.rolls || 0) >= Math.max(4, players.length * 2));
  if (actDone && (cg.act || 0) >= E.actsOf(cg).length - 1 && !cg.dondPlayedAt && players.length) {
    const leader = [...players].sort((x, y) => (E.statsOf(cg, y.id).points || 0) - (E.statsOf(cg, x.id).points || 0))[0].id;
    return step('dond-start', 5000, '💼 Deal or No Deal', (c) => E.logLine({ ...G.dondStart(c, leader, leader, { rng: rnd, now }), dondPlayedAt: now }, '💼 Deal or No Deal · πρόβα'));
  }
  if (actDone) {
    // 19.0.0 · Πριν κλείσει η ΤΕΛΕΥΤΑΙΑ πράξη (που οδηγεί στο φινάλε): ο Τελικός 2 φιναλίστ.
    const lastAct = (cg.act || 0) >= E.actsOf(cg).length - 1;
    if (lastAct && !cg.duel && players.length >= 2) return step('duel', 6000, '⚔️ Τελικός 2 φιναλίστ', (c) => X.startDuel(c, players, { now, rng: rnd }));
    return step(`close:${cg.act}`, 6000, '■ Κλείσιμο πράξης', (c) => E.closeAct(c, players, now));
  }
  const p = b.pending;
  if (!p) return null; // σειρά εικονικής να ρίξει
  if (!p.autoAt) {
    const sq = squareOf(p.index);
    const mark = (c) => ({ ...c, board: { ...c.board, pending: { ...c.board.pending, autoAt: now } } });
    const pid = p.pid;
    if (sq.kind === 'trial') {
      const list = TRIALS.filter((t) => t.id !== 'nightsock' && !t.needsBare);
      return step(`sq:${p.index}:${b.rolls}`, 3500, '⛓️ Δοκιμασία τετραγώνου', (c) => mark(E.logLine(E.startTrial({ ...c, card: null }, pick(list, rnd).id, pid, { now }), '⛓️ Δοκιμασία · πρόβα')));
    }
    if (sq.kind === 'card') {
      const list = MOVIE_CARDS.filter((x) => !['final', 'risk'].includes(x.vote));
      return step(`sq:${p.index}:${b.rolls}`, 3500, '🎴 Κάρτα τετραγώνου', (c) => {
        const card = pick(list, rnd);
        let out = { ...c, trial: null, card: { id: card.id, pid, pid2: '', prompt: '', at: now } };
        if (card.vote) out = E.openVote(out, { kind: card.vote, q: card.title, cardId: card.id, pid }, now);
        return mark(E.logLine(out, `🎴 ${card.title} · πρόβα`));
      });
    }
    if (sq.kind === 'wheel') return step(`sq:${p.index}:${b.rolls}`, 3500, '🎡 Τροχός τετραγώνου', (c) => mark(G.spinWheel(c, wheelOf(Number(sq.value) || 1).id, pid, { reason: 'board', rng: rnd, now }).cg));
    // 15.6.0 · κάθε δεύτερο τετράγωνο «Παιχνίδι» στην πρόβα: ένα από τα 4 Girls' Games (μεμονωμένος γύρος, 4 κάρτες), εναλλάξ
    if (sq.kind === 'game' && b.rolls % 2 === 1) {
      const gid = GIRLS_GAMES[Math.floor(b.rolls / 2) % GIRLS_GAMES.length].id;
      return step(`sq:${p.index}:${b.rolls}`, 3500, `💃 ${ggOf(gid).name}`, (c) => mark(GG.ggStart(c, gid, { players, mode: 'round', round: Math.floor(b.rolls / 8) % 3, now })));
    }
    if (sq.kind === 'game') return step(`sq:${p.index}:${b.rolls}`, 3500, '🎭 Θάρρος ή Αλήθεια', (c) => mark(G.todStart(c, pid, now)));
    if (sq.kind === 'chair') return step(`sq:${p.index}:${b.rolls}`, 3500, '🪑 Καρέκλα', (c) => mark(G.todStart(G.chairIn(c, pid, now), pid, now)));
    return step(`sq:${p.index}:${b.rolls}`, 4000, '➡️ Επόμενη σειρά', (c) => BD.boardResolve(c));
  }
  return step(`resolve:${p.index}:${b.rolls}`, 4000, '➡️ Επόμενη σειρά', (c) => BD.boardResolve({ ...c, card: c.card?.autoDone ? null : c.card, votes: c.votes?.open ? c.votes : null }));
}
