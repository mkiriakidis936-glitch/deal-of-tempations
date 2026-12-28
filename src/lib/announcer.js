// 12.0.0 · Εκφωνητής της TV: μία φράση για κάθε μεγάλη στιγμή (όχι για κάθε ζάρι).
// Καθαρή συνάρτηση: συγκρίνει προηγούμενη/τωρινή κατάσταση και επιστρέφει τη φράση ή null.

import { currentAct } from './campaignEngine.js';
import { cardOf, trialOf } from '../data/modes/campaignContent.js'; // 28.0.0
import { BATTLES } from './partyExtras.js'; // 28.0.0
import { VOICE } from '../data/modes/voiceLines.js';
import { V21_CARDS } from '../data/modes/v21Cards.js';

export const announceKey = (cg = {}) => ({
  status: cg.status, act: cg.act, actStartedAt: cg.actStartedAt || 0, wheelAt: cg.wheel?.at || 0, offerAt: cg.dond?.offerAt || 0,
  awardAt: cg.dond?.awardedAt || 0, announceAt: cg.announce?.at || 0, drawnAt: cg.drawn?.at || 0, mandatoryAt: cg.mandatory?.at || 0, finaleAt: cg.finaleAt || 0,
  // 23.1.0 · και παιχνίδια, κάρτες v21, ψηφιακά, «Στα Προηγούμενα», ψήφοι φινάλε, στέψη
  gameAt: cg.cgame?.at || 0, gameOut: cg.cgame?.outcome || '', vcardAt: cg.vcard?.at || 0, dgameAt: cg.dgame?.at || 0,
  prevAt: cg.previously?.at || 0, voteAt: cg.votes?.at || 0, voteOpen: !!cg.votes?.open,
  // 28.0.0 · Φωνή παρουσιαστή: κάρτες, δοκιμασίες (αρχή & αποτέλεσμα), αφίσα Καταζητούμενης, Μάχη Κινητών, Τελικός Εχθρός
  cardAt: cg.card?.at || 0, trialAt: cg.trial?.at || 0, trialOut: cg.trial?.done ? (cg.trial.outcome || 'done') : '',
  posterAt: cg.wantedPoster?.at || 0, battleAt: cg.battle?.at || 0, battleDone: cg.battle?.doneAt || 0,
  bossAt: cg.boss?.at || 0, bossDone: cg.boss?.doneAt || 0, });

export function announcerLine(prev, cg, nameOf = (id) => id, leader = null) {
  if (!prev || !cg) return null;
  const k = announceKey(cg);
  if (k.status === 'finale' && prev.status !== 'finale') return leader ? VOICE.finale.crown(leader) : VOICE.finale.call;
  if (k.voteAt && k.voteAt !== prev.voteAt && cg.votes?.kind === 'final') return VOICE.finale.partyVote;
  if (k.voteAt && k.voteAt !== prev.voteAt && cg.votes?.kind === 'risk') return VOICE.finale.lastRisk;
  if (prev.voteOpen && !k.voteOpen && k.voteAt === prev.voteAt && cg.votes?.kind === 'final') return VOICE.finale.partyVoteDone;
  if (prev.voteOpen && !k.voteOpen && k.voteAt === prev.voteAt && cg.votes?.kind === 'risk') return VOICE.finale.lastRiskDone;
  if (k.gameAt && k.gameAt !== prev.gameAt) return VOICE.games[cg.cgame?.id]?.[0] || null;
  if (k.gameOut && !prev.gameOut && k.gameAt === prev.gameAt) return VOICE.games[cg.cgame?.id]?.[1] || null;
  if (k.vcardAt && k.vcardAt !== prev.vcardAt) { const kind = V21_CARDS.find((c) => c.id === cg.vcard?.id)?.kind; return VOICE.cards[kind]?.line || null; }
  if (k.dgameAt && k.dgameAt !== prev.dgameAt) return VOICE.digital[cg.dgame?.kind] || null;
  if (k.prevAt && k.prevAt !== prev.prevAt) return VOICE.previously;
  if (k.actStartedAt && k.actStartedAt !== prev.actStartedAt) {
    let a = null; try { a = currentAct(cg); } catch { /* χωρίς πράξη */ }
    return a ? `Πράξη ${a.index + 1}. ${a.title}! ${VOICE.actStart}` : 'Πάμε!';
  }
  if (k.status === 'standby' && prev.status !== 'standby') return 'Κάνουμε ένα μικρό διάλειμμα. Μείνετε συντονισμένες!';
  if (k.mandatoryAt && k.mandatoryAt !== prev.mandatoryAt) return VOICE.mandatory;
  if (k.wheelAt && k.wheelAt !== prev.wheelAt) { const n = nameOf(cg.wheel?.pid); return n ? `${n}, ήρθε η σειρά σου! Ο Τροχός γυρίζει!` : 'Ο Τροχός γυρίζει!'; } // 25.1.0
  if (k.offerAt && k.offerAt !== prev.offerAt) { const n = nameOf(cg.dond?.pid); return n ? `${n}, ο Τραπεζίτης έχει μια προσφορά για εσένα. Συμφωνία… ή Όχι Συμφωνία;` : 'Ο Τραπεζίτης τηλεφωνεί. Η προσφορά είναι στο τραπέζι. Συμφωνία… ή Όχι Συμφωνία;'; } // 25.1.0
  if (k.awardAt && k.awardAt !== prev.awardAt) return cg.dond?.status === 'won' ? 'Τεράστια νίκη!' : 'Ωχ… αυτό πόνεσε!';
  if (k.announceAt && k.announceAt !== prev.announceAt) {
    const n = nameOf(cg.announce?.pid);
    if (cg.announce?.kind === 'mostwanted') return `Η πιο καταζητούμενη της βραδιάς: ${n}!`;
    if (cg.announce?.kind === 'wanted') return `Ένταλμα σύλληψης για ${art(n)}!`;
  }
  if (k.drawnAt && k.drawnAt !== prev.drawnAt) { const n = nameOf(cg.drawn?.pid); return `Η κλήρωση έβγαλε… ${n}! ${n}, ήρθε η σειρά σου!`; } // 25.1.0
  return presenterLine(prev, k, cg, nameOf);
}

// 28.0.0 · Φωνή παρουσιαστή: οι στιγμές που δεν έλεγε ο Εκφωνητής.
export function presenterLine(prev, k, cg, nameOf = (id) => id) {
  if (!prev || !k || !cg) return null;
  if (k.bossAt && k.bossAt !== (prev.bossAt || 0)) return 'Προσοχή! Ο Τελικός Εχθρός εμφανίστηκε! Όλες μαζί, χτυπήστε τον από το κινητό!';
  if (k.bossDone && !prev.bossDone && k.bossAt === prev.bossAt) return cg.boss?.won ? 'Ο Τελικός Εχθρός έπεσε! Μπράβο σε όλες!' : 'Ο Τελικός Εχθρός άντεξε… αυτή τη φορά.';
  if (k.battleAt && k.battleAt !== (prev.battleAt || 0)) { const b = BATTLES[cg.battle?.kind]; return b ? `Μάχη Κινητών! ${b.title}. Ετοιμαστείτε!` : 'Μάχη Κινητών!'; }
  if (k.battleDone && !prev.battleDone && k.battleAt === prev.battleAt) return 'Τέλος η μάχη! Δείτε την κατάταξη.';
  if (k.posterAt && k.posterAt !== (prev.posterAt || 0)) return `Καταζητείται! ${nameOf(cg.wantedPoster?.pid)} μπαίνει στη λίστα με τις πιο επικίνδυνες!`;
  if (k.trialAt && k.trialAt !== (prev.trialAt || 0) && !cg.trial?.done) {
    const t = trialOf(cg.trial?.id);
    return t ? `${nameOf(cg.trial?.pid)}, σειρά σου! ${t.title}.` : null;
  }
  if (k.trialOut && !prev.trialOut && k.trialAt === prev.trialAt) {
    const n = nameOf(cg.trial?.pid);
    if (k.trialOut === 'win') return `Τα κατάφερε! Μπράβο ${n}!`;
    if (k.trialOut === 'lose') return `Ωχ! Η ${n} πληρώνει την ποινή.`;
    if (k.trialOut === 'pass') return `Η ${n} λέει πάσο.`;
    return null;
  }
  if (k.cardAt && k.cardAt !== (prev.cardAt || 0)) {
    const c = cardOf(cg.card?.id);
    return c ? `Κάρτα${cg.card?.pid ? ` για την ${nameOf(cg.card.pid)}` : ''}: ${c.title}!` : null;
  }
  return null;
}
// 28.0.0 · Ανατροπή στην κορυφή (ο παρουσιαστής το λέει όταν αλλάζει η πρώτη μέσα στην πράξη).
export const leadLine = (prevLeader, leader, nameOf = (id) => id) => (prevLeader && leader && prevLeader !== leader ? `Ανατροπή! ${nameOf(leader)}, μόλις πέρασες στην πρώτη θέση!` : null); // 25.1.0
const art = (name = '') => `την ${name}`;
