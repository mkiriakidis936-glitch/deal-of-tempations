// 12.0.0 · Εκφωνητής της TV: μία φράση για κάθε μεγάλη στιγμή (όχι για κάθε ζάρι).
// Καθαρή συνάρτηση: συγκρίνει προηγούμενη/τωρινή κατάσταση και επιστρέφει τη φράση ή null.

import { currentAct } from './campaignEngine.js';
import { VOICE } from '../data/modes/voiceLines.js';
import { V21_CARDS } from '../data/modes/v21Cards.js';

export const announceKey = (cg = {}) => ({
  status: cg.status, act: cg.act, actStartedAt: cg.actStartedAt || 0, wheelAt: cg.wheel?.at || 0, offerAt: cg.dond?.offerAt || 0,
  awardAt: cg.dond?.awardedAt || 0, announceAt: cg.announce?.at || 0, drawnAt: cg.drawn?.at || 0, mandatoryAt: cg.mandatory?.at || 0, finaleAt: cg.finaleAt || 0,
  // 23.1.0 · και παιχνίδια, κάρτες v21, ψηφιακά, «Στα Προηγούμενα», ψήφοι φινάλε, στέψη
  gameAt: cg.cgame?.at || 0, gameOut: cg.cgame?.outcome || '', vcardAt: cg.vcard?.at || 0, dgameAt: cg.dgame?.at || 0,
  prevAt: cg.previously?.at || 0, voteAt: cg.votes?.at || 0, voteOpen: !!cg.votes?.open, });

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
  if (k.wheelAt && k.wheelAt !== prev.wheelAt) return `Ο Τροχός γυρίζει για ${art(nameOf(cg.wheel?.pid))}!`;
  if (k.offerAt && k.offerAt !== prev.offerAt) return 'Ο Τραπεζίτης τηλεφωνεί. Η προσφορά είναι στο τραπέζι. Συμφωνία… ή Όχι Συμφωνία;';
  if (k.awardAt && k.awardAt !== prev.awardAt) return cg.dond?.status === 'won' ? 'Τεράστια νίκη!' : 'Ωχ… αυτό πόνεσε!';
  if (k.announceAt && k.announceAt !== prev.announceAt) {
    const n = nameOf(cg.announce?.pid);
    if (cg.announce?.kind === 'mostwanted') return `Η πιο καταζητούμενη της βραδιάς: ${n}!`;
    if (cg.announce?.kind === 'wanted') return `Ένταλμα σύλληψης για ${art(n)}!`;
  }
  if (k.drawnAt && k.drawnAt !== prev.drawnAt) return `Η κλήρωση έβγαλε… ${nameOf(cg.drawn?.pid)}!`;
  return null;
}
const art = (name = '') => `την ${name}`;
