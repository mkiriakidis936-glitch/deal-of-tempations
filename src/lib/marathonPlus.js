// 32.2.0 · Release 3.0 Beta 2 · 48h / 72h: 📖 κεφάλαια ιστορίας · ⚖️ βραδινή δίκη · 🛡️ φρουρός της νύχτας ·
// 🎁 δώρο μέρας · ⛓️ φυλακή · 🔁 μεταφορά ποινής · ⏱ δοκιμασία αντοχής · 🏆 τελικό τουρνουά.
import * as E from './campaignEngine.js';
import * as G from './movieGamesEngine.js';
import { dayOfAct, isMultiDay, daySummary } from './marathonDays.js';
import { startMini, miniOf } from './miniGames.js';
import { trialOf } from '../data/modes/campaignContent.js';
import { wheelItem } from '../data/modes/movieGames.js';

// ---------- 📖 Ιστορία σε κεφάλαια (32) ----------
export const CHAPTERS = {
  h72: [
    { day: 1, title: 'Η ΣΥΛΛΗΨΗ', photo: 'gx_ch_capture', open: 'Κεφάλαιο 1 · Η Σύλληψη — όλες ξεκινούν ελεύθερες. Μέχρι το βράδυ, κάποιες θα είναι δεμένες.', close: 'Τέλος Κεφαλαίου 1 · Οι πρώτες συλλήψεις έγιναν. Αύριο αρχίζει η απόδραση.' },
    { day: 2, title: 'Η ΑΠΟΔΡΑΣΗ', photo: 'gx_ch_escape', open: 'Κεφάλαιο 2 · Η Απόδραση — όποια είναι πιασμένη ψάχνει διέξοδο. Όποια είναι ελεύθερη, κυνηγά.', close: 'Τέλος Κεφαλαίου 2 · Κάποιες ξέφυγαν, κάποιες όχι. Αύριο κρίνεται η βίλα.' },
    { day: 3, title: 'Η ΚΑΤΑΛΗΨΗ', photo: 'gx_ch_takeover', open: 'Κεφάλαιο 3 · Η Κατάληψη — η τελευταία μέρα. Όποια κρατήσει τη βίλα, παίρνει το στέμμα.', close: 'Τέλος Κεφαλαίου 3 · Η βίλα έχει νέα αφεντικίνα.' },
  ],
  h48: [
    { day: 1, title: 'Η ΣΥΛΛΗΨΗ', photo: 'gx_ch_capture', open: 'Κεφάλαιο 1 · Η Σύλληψη — όλες ξεκινούν ελεύθερες. Μέχρι το βράδυ, κάποιες θα είναι δεμένες.', close: 'Τέλος Κεφαλαίου 1 · Οι πρώτες συλλήψεις έγιναν. Αύριο κρίνεται η βίλα.' },
    { day: 2, title: 'Η ΚΑΤΑΛΗΨΗ', photo: 'gx_ch_takeover', open: 'Κεφάλαιο 2 · Η Κατάληψη — η τελευταία μέρα. Όποια κρατήσει τη βίλα, παίρνει το στέμμα.', close: 'Τέλος Κεφαλαίου 2 · Η βίλα έχει νέα αφεντικίνα.' },
  ],
};
export const chapterOf = (cg = {}, day = dayOfAct(cg, cg.act || 0)) => (CHAPTERS[cg.format] || []).find((c) => c.day === day) || null;
export const CHAPTER_MS = 14000;
// Ποια κάρτα κεφαλαίου δείχνει η TV τώρα: άνοιγμα στην αρχή της 1ης πράξης κάθε μέρας, κλείσιμο στο τέλος της μέρας.
export function chapterCard(cg = {}, now = Date.now()) {
  if (!isMultiDay(cg)) return null;
  const i = cg.act || 0;
  const day = dayOfAct(cg, i);
  const ch = chapterOf(cg, day);
  if (!ch) return null;
  const firstOfDay = i === 0 || dayOfAct(cg, i - 1) !== day;
  if (cg.status === 'active' && firstOfDay && cg.actStartedAt && now - cg.actStartedAt < CHAPTER_MS) return { kind: 'open', no: day, ...ch };
  const closedDay = cg.lastClosed && dayOfAct(cg, i) === day && cg.days?.[day]?.endedAt;
  if (closedDay && now - cg.days[day].endedAt < CHAPTER_MS) return { kind: 'close', no: day, ...ch };
  return null;
}

// ---------- ⚖️ Βραδινή δίκη (27) ----------
export const COURT_Q = '⚖️ Βραδινή δίκη: ποια παραβίασε τους κανόνες σήμερα;';
export const courtOpen = (cg, now = Date.now()) => E.logLine(E.openVote({ ...cg, court: { day: dayOfAct(cg, cg.act || 0), at: now, guilty: null, paid: false } }, { kind: 'player', q: COURT_Q }, now), '⚖️ Βραδινή δίκη: ψηφίζει η παρέα', now);
export function courtClose(cg, players = [], now = Date.now()) {
  if (!cg.court || cg.votes?.q !== COURT_Q) return cg;
  const top = E.tallyVotes(cg)[0];
  const guilty = top ? top[0] : null;
  const name = players.find((p) => p.id === guilty)?.name || '';
  return E.logLine({ ...E.closeVote(cg), votes: null, court: { ...cg.court, guilty, decidedAt: now } }, guilty ? `⚖️ ΕΝΟΧΗ: ${name} — ξεκινά την επόμενη μέρα με ποινή` : '⚖️ Η δίκη έκλεισε χωρίς ένοχη', now);
}
// Η ποινή της ένοχης στην αρχή της επόμενης μέρας: Τροχός Ποινής (με την ένταση της στιγμής).
export const courtDue = (cg) => !!(cg.court?.guilty && !cg.court.paid && dayOfAct(cg, cg.act || 0) > cg.court.day && cg.status === 'active');
export function courtPenalty(cg, now = Date.now(), rng = Math.random) {
  if (!courtDue(cg)) return cg;
  const out = G.spinWheel(cg, 1, cg.court.guilty, { reason: 'court', rng, now }).cg;
  return { ...out, court: { ...out.court, paid: true } };
}

// ---------- 🛡️ Φρουρός της νύχτας (28) ----------
export const setGuard = (cg, pid, now = Date.now()) => E.logLine({ ...cg, guard: { pid, act: cg.act || 0, at: now, caught: 0 } }, '🛡️ Ο φρουρός της νύχτας ορίστηκε', now);
export const guardOn = (cg) => !!(cg.guard?.pid && cg.guard.act === (cg.act || 0) && E.isNight(cg));
// Ο φρουρός πιάνει την επιδρομή καλτσών: η επιδρομή αποτυγχάνει και ο φρουρός παίρνει τους πόντους της.
export function guardCatch(cg, now = Date.now()) {
  if (!guardOn(cg) || cg.trial?.id !== 'nightsock' || cg.trial.done) return cg;
  const pts = trialOf('nightsock')?.win?.points || 0;
  let out = E.applyDelta(cg, cg.guard.pid, { points: pts });
  out = { ...out, trial: { ...out.trial, outcome: 'pass', done: true }, guard: { ...out.guard, caught: (out.guard.caught || 0) + 1 } };
  return E.logLine(out, `🛡️ Ο φρουρός έπιασε την επιδρομή! +${pts}`, now);
}

// ---------- 🎁 Δώρο μέρας (31) ----------
export const DAY_GIFTS = [
  { id: 'immune', icon: '🛡️', label: 'Ασυλία', text: 'Ο επόμενος Τροχός Ποινής δεν την πιάνει.' },
  { id: 'dice2', icon: '🎲', label: 'Διπλό ζάρι', text: 'Power-up στο αυριανό ταμπλό.' },
  { id: 'steal2', icon: '🦹', label: 'Κλοπή 2 πόντων', text: 'Power-up στο αυριανό ταμπλό.' },
];
export const dayQueen = (cg, players = [], day) => daySummary(cg, players, day).queen;
export function dayGift(cg, pid, gift, now = Date.now()) {
  const g = DAY_GIFTS.find((x) => x.id === gift);
  if (!g || !pid) return cg;
  const s = E.statsOf(cg, pid);
  let out = cg;
  if (gift === 'immune') out = { ...out, players: { ...out.players, [pid]: { ...s, flags: { ...(s.flags || {}), immune: true } } } };
  else out = { ...out, pendingPu: { ...(out.pendingPu || {}), [pid]: [...((out.pendingPu || {})[pid] || []), gift] } };
  return E.logLine({ ...out, dayGiftAt: { ...(out.dayGiftAt || {}), [String(dayOfAct(cg, cg.act || 0))]: now } }, `🎁 Δώρο μέρας: ${g.icon} ${g.label}`, now);
}

// ---------- ⛓️ Φυλακή (33) ----------
// Ο πυρήνας (isJailed, jailAtClose, jailRelease, jailExpire) ζει στο campaignEngine (κλείσιμο πράξης, κληρώσεις, ταμπλό).
export { isJailed, jailAtClose, jailRelease, jailExpire, BAIL_TOKENS } from './campaignEngine.js';
const { isJailed, jailRelease, BAIL_TOKENS } = E;
// 32.9.2 · 🍢 Όποια μπαίνει φυλακή μεταφέρεται εκεί σε σούβλα (TV & κινητό μέχρι να πατηθεί «Μεταφέρθηκε»).
export const JAIL_SOUVLA_TEXT = 'Οι καρποί δένονται σφιχτά με σχοινί στη μία άκρη ενός χοντρού κονταριού και οι αστράγαλοι στην άλλη. Κρέμεται ανάσκελα κάτω από το κοντάρι και δύο παίκτριες τη μεταφέρουν με το κοντάρι στους ώμους ως τη φυλακή.';
export const jailNeedsCarry = (cg, pid) => isJailed(cg, pid) && !cg.jail[pid].carried;
export function jailCarry(cg, pid, now = Date.now()) {
  if (!jailNeedsCarry(cg, pid)) return cg;
  return E.logLine({ ...cg, jail: { ...cg.jail, [pid]: { ...cg.jail[pid], carried: true, carriedAt: now } } }, '🍢 Μεταφέρθηκε στη φυλακή σε σούβλα', now);
}
export function payBail(cg, pid, now = Date.now()) {
  if (!isJailed(cg, pid) || !E.canPayTokens(cg, pid, BAIL_TOKENS)) return cg;
  return jailRelease(E.applyDelta(cg, pid, { tokens: -BAIL_TOKENS }), pid, 'bail', now);
}
export const requestEscape = (cg, pid) => (isJailed(cg, pid) ? { ...cg, jail: { ...cg.jail, [pid]: { ...cg.jail[pid], escapeAsk: true } } } : cg);
// Απόδραση = η υπάρχουσα δοκιμασία «Απόδραση από τη φυλακή» (3 ζαριές, 5 ή 6 = έξω).
export const startEscape = (cg, pid, now = Date.now()) => (isJailed(cg, pid) ? E.startTrial({ ...cg, card: null }, 'x_prison', pid, { now }) : cg);

// ---------- 🔁 Μεταφορά ποινής (36) ----------
export const TRANSFER_TOKENS = 1;
// Η παίκτρια του Τροχού πληρώνει 1 token και η ποινή περνά σε άλλη· εκείνη μπορεί να απαντήσει με αντι-μεταφορά.
export function transferPenalty(cg, from, to, now = Date.now()) {
  const w = cg.wheel;
  if (!w || w.done || w.pid !== from || !to || to === from || !cg.players?.[to] || !E.canPayTokens(cg, from, TRANSFER_TOKENS)) return cg;
  if ((w.transfers || []).length >= 2) return cg; // μία μεταφορά και μία αντι-μεταφορά
  if (G.isFree(cg, to) || E.statsOf(cg, to).flags?.immune) return cg; // όχι σε όποια έχει 🛡️ Ασυλία ή είναι ελεύθερη
  let out = E.applyDelta(cg, from, { tokens: -TRANSFER_TOKENS });
  // Η κατάσταση της ποινής (π.χ. δεμένα χέρια) φεύγει από την πρώτη και πάει στη νέα παίκτρια.
  const effect = wheelItem(w.id, w.itemId)?.effect || null;
  let prev = null;
  if (effect) {
    if (w.prev) out = E.setState(out, from, { ...w.prev, release: true });
    prev = Object.fromEntries(Object.keys(effect).filter((k) => k !== 'release').map((k) => [k, E.statsOf(out, to).state?.[k] ?? null]));
    out = E.setState(out, to, effect);
  }
  out = { ...out, wheel: { ...out.wheel, pid: to, confirmed: false, prev, transfers: [...(w.transfers || []), { from, to, at: now }] } };
  return E.logLine(out, (w.transfers || []).length ? '🔁 ΑΝΤΙ-ΜΕΤΑΦΟΡΑ ποινής!' : '🔁 Μεταφορά ποινής', now);
}

// ---------- ⏱ Δοκιμασία αντοχής τριημέρου (38) ----------
// Κάθε μέρα μία μεγάλη δοκιμασία hogtie για όλες, με χρόνο που ανεβαίνει: Μέρα 1 = 1′, Μέρα 2 = 2′, Μέρα 3 = 3′.
export const enduranceSecs = (day) => 60 * Math.max(1, day);
export function startEndurance(cg, pids = [], now = Date.now()) {
  const day = dayOfAct(cg, cg.act || 0);
  const secs = enduranceSecs(day);
  let out = { ...cg, endur: { day, at: now, secs, until: now + secs * 1000, pids, held: Object.fromEntries(pids.map((p) => [p, null])), done: false } };
  for (const p of pids) out = E.setState(out, p, { hands: 'hogtie', feet: 'hogtie' });
  return E.logLine(out, `⏱ Δοκιμασία αντοχής · Μέρα ${day} · hogtie ${secs / 60}′`, now);
}
// «Παραδόθηκα» από το κινητό ή το Tablet: κρατά τα δευτερόλεπτα που άντεξε.
export function giveUp(cg, pid, now = Date.now()) {
  const x = cg.endur;
  if (!x || x.done || !x.pids.includes(pid) || x.held[pid] != null) return cg;
  return { ...cg, endur: { ...x, held: { ...x.held, [pid]: Math.min(x.secs, Math.max(0, Math.round((now - x.at) / 1000))) } } };
}
export function finishEndurance(cg, players = [], now = Date.now()) {
  const x = cg.endur;
  if (!x || x.done) return cg;
  const held = Object.fromEntries(x.pids.map((p) => [p, x.held[p] ?? x.secs]));
  const rec = { ...(cg.endurRec || {}) };
  for (const p of x.pids) rec[p] = (rec[p] || 0) + held[p];
  let out = { ...cg, endur: { ...x, held, done: true, doneAt: now }, endurRec: rec };
  for (const p of x.pids) out = E.releaseAll(out, p);
  const best = Object.entries(rec).sort((a, b) => b[1] - a[1])[0];
  return E.logLine(out, `⏱ Αντοχή Μέρας ${x.day}: ρεκόρ ${players.find((p) => p.id === best?.[0])?.name || ''} ${best?.[1] || 0}″ συνολικά`, now);
}
export const closeEndurance = (cg) => ({ ...cg, endur: null });

// ---------- 🏆 Τελικό τουρνουά (7) ----------
// Οι 4 πρώτες: ημιτελικοί 1η–4η και 2η–3η, τελικός. Κάθε αγώνας = μονομαχία mini-game (εναλλάξ βελάκια, μπόουλινγκ, χορός).
export const CUP_GAMES = ['darts', 'bowling', 'dance'];
export function startCup(cg, players = [], now = Date.now()) {
  const top = E.ranking(cg, players).slice(0, 4).map((p) => p.id);
  if (top.length < 4) return cg;
  return E.logLine({ ...cg, cup: { at: now, top, matches: [{ a: top[0], b: top[3], w: null }, { a: top[1], b: top[2], w: null }, { a: null, b: null, w: null }], cur: -1, winner: null } }, '🏆 Τελικό τουρνουά: ημιτελικοί', now);
}
export function cupNext(cg, now = Date.now()) {
  const c = cg.cup;
  if (!c || c.winner) return cg;
  const i = c.matches.findIndex((m) => !m.w);
  if (i < 0 || (i === 2 && !(c.matches[2].a && c.matches[2].b))) return cg;
  const m = c.matches[i];
  return { ...startMini(cg, CUP_GAMES[i % CUP_GAMES.length], m.a, now, m.b), cup: { ...c, cur: i } };
}
// Τέλος αγώνα: νικήτρια από το mini-game (ισοπαλία → η ψηλότερη στην κατάταξη).
export function cupResult(cg, now = Date.now()) {
  const c = cg.cup; const m = cg.mini;
  if (!c || c.cur < 0 || !m?.done || !m.pid2) return cg;
  const match = c.matches[c.cur];
  const w = (m.winners || []).length === 1 ? m.winners[0] : (c.top.indexOf(match.a) < c.top.indexOf(match.b) ? match.a : match.b);
  const matches = c.matches.map((x, k) => (k === c.cur ? { ...x, w } : x));
  if (c.cur < 2) { const k = c.cur === 0 ? 'a' : 'b'; matches[2] = { ...matches[2], [k]: w }; }
  const winner = c.cur === 2 ? w : null;
  const out = { ...cg, mini: null, cup: { ...c, matches, cur: -1, winner, wonAt: winner ? now : c.wonAt } };
  return E.logLine(out, winner ? `🏆 ΝΙΚΗΤΡΙΑ ΤΟΥΡΝΟΥΑ: ${miniOf(m.id)?.icon || ''}` : `🏆 Τουρνουά: προκρίθηκε ${miniOf(m.id)?.icon || ''}`, now);
}
export const closeCup = (cg) => ({ ...cg, cup: null });
