// Η ΤΑΙΝΙΑ — Τροχοί Ποινών, Καρέκλα Ανάκρισης και τα 4 παιχνίδια (καθαρές συναρτήσεις πάνω στο mg.cg).
// Ο server συγχωνεύει αντικείμενα: κάθε «νέο» αντικείμενο γράφεται με ΟΛΑ τα πεδία του.
import { WHEELS, wheelOf, DOND_BOXES, DOND_ROUNDS } from '../data/modes/movieGames.js';
import * as DP from './dealPlus.js'; // 20.1.0 · DEAL Signature Edition
import { VIP_INTENSE_WHEEL, VIP_WHEEL_WEIGHT } from '../data/vipContent.js'; // 29.0.0
import { setState, releaseAll, statsOf, applyDelta, logLine, canPayTokens, intensityOf, markPlayed } from './campaignEngine.js';
import { countPenalty } from './release4.js'; // 4.0.0 · 😈 Εκδίκηση
import { rec as dossierRec } from '../movie28/dossier.js'; // 28.0.0 · 13 · φάκελος καταζητούμενης

const shuffle = (rng, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const isFree = (cg, pid) => !!statsOf(cg, pid).flags?.free;

// ---------- Τροχοί Ποινών ----------
// allowedIds: ποια ποινή κληρώθηκε (το Tablet κληρώνει μία· 22.2.0 · χωρίς όρια, από όλες).
export function spinWheel(cg, wheelId, pid, { allowedIds = null, rng = Math.random, reason = '', now = Date.now() } = {}) {
  // 32.1.0 · 🔥 Ένταση που ανεβαίνει: με cg.ramp, ο Τροχός δεν πέφτει κάτω από την ένταση της βραδιάς (1→2→3)
  const lv = cg?.ramp && [1, 2, 3].includes(Number(wheelId)) && !allowedIds ? intensityOf(cg, now) : 0;
  const w = wheelOf(lv > Number(wheelId) ? lv : wheelId);
  if (!pid || isFree(cg, pid)) return { cg, item: null };
  // 32.2.0 · 🛡️ Ασυλία (δώρο μέρας): ο επόμενος Τροχός δεν την πιάνει
  if (statsOf(cg, pid).flags?.immune) {
    const st = statsOf(cg, pid);
    return { cg: logLine({ ...cg, players: { ...cg.players, [pid]: { ...st, flags: { ...st.flags, immune: false } } } }, '🛡️ Ασυλία: ο Τροχός δεν την πιάνει', now), item: null };
  }
  const base = w.items.filter((i) => !allowedIds || allowedIds.includes(i.id));
  // 29.0.0 · 💎 VIP: οι πιο έντονες ποινές έχουν περισσότερες πιθανότητες (προτεραιότητα, όχι αποκλειστικότητα)
  const pool = cg?.vip ? base.flatMap((i) => (VIP_INTENSE_WHEEL.includes(i.id) ? Array(VIP_WHEEL_WEIGHT).fill(i) : [i])) : base;
  const item = pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  const index = item ? w.items.findIndex((i) => i.id === item.id) : -1;
  // prev: πώς ήταν η παίκτρια πριν την ποινή (για τη 🔁 Μεταφορά ποινής)
  const prev = item?.effect ? Object.fromEntries(Object.keys(item.effect).filter((k) => k !== 'release').map((k) => [k, statsOf(cg, pid).state?.[k] ?? null])) : null;
  let out = { ...markPlayed(cg, pid, now), wheel: { id: w.id, pid, itemId: item?.id || null, index, at: now, until: item?.secs ? now + 4500 + item.secs * 1000 : null, reason, confirmed: false, done: false, doneAt: null, prev } };
  if (item?.effect) out = setState(out, pid, item.effect);
  if (reason === 'mandatory' && out.mandatory?.pending) out = { ...out, mandatory: { ...out.mandatory, pending: false, pid, wheelId: w.id, itemId: item?.id || null } };
  return { cg: logLine(out, `🎡 ${w.name}: ${item ? item.title : 'καμία επιτρεπτή ποινή — ΠΑΣΟ'}`, now), item };
}
export const confirmWheel = (cg) => (cg.wheel ? { ...cg, wheel: { ...cg.wheel, confirmed: true } } : cg);
// 4.0.0 · κάθε ποινή Τροχού που ολοκληρώνεται μετράει για την 😈 Εκδίκηση (κάθε 3η)
export const endWheel = (cg, now = Date.now()) => {
  if (!cg.wheel) return cg;
  const out = { ...cg, wheel: { ...cg.wheel, done: true, doneAt: now } };
  return !cg.wheel.done && cg.wheel.itemId && cg.wheel.pid ? countPenalty(out, cg.wheel.pid, { now }) : out;
};
export const allWheelItems = () => WHEELS.flatMap((w) => w.items.map((i) => ({ ...i, wheel: w.id })));

// ---------- Υποχρεωτικό γεγονός μετά από κάθε ήπειρο ----------
export const openMandatory = (cg, now = Date.now()) => ({ ...cg, mandatory: { pending: true, pid: null, wheelId: null, itemId: null, at: now, drawnAt: null } });
export const mandatoryPending = (cg) => !!cg.mandatory?.pending;

// ---------- Καρέκλα Ανάκρισης ----------
export function chairIn(cg, pid, now = Date.now()) {
  if (!pid) return cg;
  return { ...setState(cg, pid, { hands: 'chair', feet: 'chair' }), chair: { pid, at: now, active: true, outAt: null } };
}
export function chairOut(cg, now = Date.now()) {
  if (!cg.chair?.pid) return cg;
  return { ...releaseAll(cg, cg.chair.pid), chair: { ...cg.chair, active: false, outAt: now } };
}

// ---------- 1ο Παιχνίδι: Θάρρος ή Αλήθεια ----------
export const todStart = (cg, pid, now = Date.now()) => ({ ...cg, game: 'tod', tod: { pid, choice: null, cardTitle: '', cardText: '', at: now, result: null, resultAt: null } });
export const todChoose = (cg, choice) => (cg.tod && !cg.tod.choice && ['truth', 'dare'].includes(choice) ? { ...cg, tod: { ...cg.tod, choice } } : cg);
export const todCard = (cg, card, now = Date.now()) => (cg.tod ? { ...cg, tod: { ...cg.tod, cardTitle: card?.title || '', cardText: card?.text || '', cardId: card?.id || '', // 11.7.0 · για τη φωτογραφία της κάρτας
 cardAt: now, result: null, resultAt: null } } : cg);
// 34.0.0 · Εικόνα 7 του PDF (Καρέκλα Ανάκρισης): 60″ για την απάντηση· ΕΠΙΤΥΧΙΑ +3 πόντοι & +1 λεία · ΑΡΝΗΣΗ/ΛΑΘΟΣ → 2ος Τροχός Ποινής.
export const CHAIR_SECS = 60;
export const CHAIR_WIN = { points: 3, loot: 1 };
export const CHAIR_WHEEL = 2;
// ok | wrong (λάθος στην Αλήθεια) | refuse (άρνηση/δισταγμός στο Θάρρος) → τα δύο τελευταία γυρίζουν Τροχό.
export const todResult = (cg, result, now = Date.now()) => (cg.tod ? { ...cg, tod: { ...cg.tod, result, resultAt: now } } : cg);
export const todNeedsWheel = (result) => result === 'wrong' || result === 'refuse';

// ---------- 2ο Παιχνίδι: Beerpong ----------
export const bpStart = (cg, a = [], b = [], cups = 10, now = Date.now()) => ({ ...cg, game: 'beerpong', bp: { a, b, cupsA: cups, cupsB: cups, at: now, winner: null, lastLost: null, lastAt: null } });
// Η ομάδα team πέτυχε ποτήρι: χάνει ποτήρι η αντίπαλη.
export function bpHit(cg, team, now = Date.now()) {
  const bp = cg.bp;
  if (!bp || bp.winner) return cg;
  const loser = team === 'a' ? 'b' : 'a';
  const key = loser === 'a' ? 'cupsA' : 'cupsB';
  const left = Math.max(0, bp[key] - 1);
  return { ...cg, bp: { ...bp, [key]: left, lastLost: loser, lastAt: now, winner: left === 0 ? team : null } };
}

// ---------- 3ο Παιχνίδι: Μάντεψε τι είναι ----------
export function guessStart(cg, pid, item, now = Date.now()) {
  if (!pid) return cg;
  return { ...setState(cg, pid, { mask: true }), game: 'guess', guess: { pid, item: String(item || '').slice(0, 60), at: now, until: now + 30000, result: null, resultAt: null } };
}
export const guessResult = (cg, ok, now = Date.now()) => (cg.guess ? { ...setState(cg, cg.guess.pid, { mask: false }), guess: { ...cg.guess, result: ok ? 'ok' : 'fail', resultAt: now } } : cg);

// ---------- 4ο Παιχνίδι: Deal or No Deal ----------
// 15.1.0 · Ιστορικό επιλογών (για TV/Tablet) και αντίστροφη μέτρηση προσφοράς: ΜΟΝΟ καταγραφή/ένδειξη —
// οι κανόνες (κουτιά, γύροι, προσφορές, απόφαση, απονομή) δεν άλλαξαν και τίποτα δεν αποφασίζεται αυτόματα.
export const DOND_OFFER_SECS = 30;
const DOND_HISTORY_MAX = 40;
const withHist = (d, entry) => ({ ...d, history: [...(Array.isArray(d.history) ? d.history : []), entry].slice(-DOND_HISTORY_MAX) });
export function dondStart(cg, pid, prizePid, { rng = Math.random, now = Date.now() } = {}) {
  const boxes = shuffle(rng, DOND_BOXES).map((b, i) => ({ no: i + 1, kind: b.kind, label: b.label, value: b.value, wheel: b.wheel || null, delta: b.delta || null, open: false }));
  const dond = { pid, prizePid: prizePid || pid, boxes, myBox: null, round: 0, openedInRound: 0, status: 'pick', offer: null, offerAt: null, offerUntil: null, result: null, lastOpened: null, at: now, awardedAt: null, decision: null, decidedAt: null, history: [{ t: 'start', at: now }] };
  return { ...cg, game: 'dond', dond: DP.prepare(dond, DP.dealPlus(), rng) };
}
const closedOthers = (d) => d.boxes.filter((b) => !b.open && b.no !== d.myBox);
export function dondPick(cg, no) {
  const d = cg.dond;
  if (!d || d.status !== 'pick' || !d.boxes.some((b) => b.no === no)) return cg;
  return { ...cg, dond: withHist({ ...d, myBox: no, status: 'open' }, { t: 'pick', no, at: Date.now() }) };
}
// Ανοίγει ένα κουτί. Επιστρέφει { cg, box } — αν box.wheel, το Tablet γυρίζει τον αντίστοιχο Τροχό.
export function dondOpen(cg, no, now = Date.now()) {
  const d = cg.dond;
  const box = d?.boxes.find((b) => b.no === no);
  if (!d || d.status !== 'open' || !box || box.open || no === d.myBox) return { cg, box: null };
  if (d.dp) { const g = DP.beforeOpen(d, no); if (!g.ok) return { cg: { ...cg, dond: g.d }, box: null, locked: true }; if (g.d !== d) return dondOpen({ ...cg, dond: g.d }, no, now); }
  const boxes = d.boxes.map((b) => (b.no === no ? { ...b, open: true } : b));
  const opened = d.openedInRound + 1;
  const R = d.rounds || DOND_ROUNDS;
  const need = R[Math.min(d.round, R.length - 1)];
  const left = boxes.filter((b) => !b.open && b.no !== d.myBox).length;
  const status = left === 0 ? 'final' : opened >= need ? 'offer_wait' : 'open';
  let out = { ...cg, dond: withHist({ ...d, boxes, openedInRound: opened, status, lastOpened: { no, at: now } }, { t: 'open', no, label: box.label, kind: box.kind, round: d.round, at: now }) };
  if (box.delta) out = applyDelta(out, d.pid, box.delta, { undoable: false });
  if (d.dp) out = DP.afterOpen(out, no);
  return { cg: out, box };
}
export const dondOffer = (cg, text, now = Date.now()) => {
  if (!cg.dond) return cg;
  const offer = String(text || '').slice(0, 120);
  return { ...cg, dond: withHist({ ...cg.dond, status: 'offer', offer, offerAt: now, offerUntil: now + DOND_OFFER_SECS * 1000 }, { t: 'offer', text: offer, round: cg.dond.round, at: now }) };
};
// Δευτερόλεπτα που απομένουν στην προσφορά (ένδειξη στην TV/κινητό· στο 0 η παίκτρια απλώς αποφασίζει).
export const dondOfferLeft = (d, now = Date.now()) => (d?.status === 'offer' && d.offerUntil ? Math.max(0, Math.ceil((d.offerUntil - now) / 1000)) : null);
export function dondDecide(cg, value, now = Date.now()) {
  let d = cg.dond;
  if (!d || d.status !== 'offer') return cg;
  if (d.dp) { const r = DP.decide(d, value); if (r.value == null) return { ...cg, dond: r.d }; d = r.d; value = r.value; }
  if (value === 'deal') return { ...cg, dond: withHist({ ...d, status: 'deal', decision: 'deal', decidedAt: now, result: { kind: 'deal', text: d.offer, win: true } }, { t: 'deal', text: d.offer, round: d.round, at: now }) };
  const final = closedOthers(d).length === 0;
  return { ...cg, dond: withHist({ ...d, status: final ? 'final' : 'open', round: d.round + 1, openedInRound: 0, offer: null, offerUntil: null, decision: 'nodeal', decidedAt: now }, { t: 'nodeal', text: d.offer, round: d.round, at: now }) };
}
export function dondReveal(cg, now = Date.now()) {
  const d = cg.dond;
  if (!d || d.myBox == null) return cg;
  const mine = d.boxes.find((b) => b.no === d.myBox);
  if (d.dp) cg = DP.onReveal(cg);
  return { ...cg, dond: withHist({ ...d, boxes: d.boxes.map((b) => ({ ...b, open: true })), status: 'revealed', revealedAt: now, result: { kind: 'box', text: mine.label, win: mine.kind === 'big' } }, { t: 'reveal', no: d.myBox, label: mine.label, kind: mine.kind, at: now }) };
}
// 20.1.0 · DEAL Signature: απάντηση γρίφου (Locked Case / Escape Deal), ανταλλαγή βαλίτσας, ψήφος ομάδας.
const asType = (cg, t) => ({ ...cg, dond: { ...cg.dond, dp: { ...cg.dond.dp, type: t } } });
export function dpAnswer(cg, value, now = Date.now()) {
  const p = cg.dond?.dp?.pending;
  if (!p) return { cg, ok: null };
  if (p.kind === 'unlock') { const r = DP.answerUnlock(cg.dond, value); let out = { ...cg, dond: r.d }; if (r.open) out = dondOpen(out, r.open, now).cg; return { cg: out, ok: !!r.open, no: p.no }; }
  if (p.kind === 'escape') { const r = DP.answerEscape(cg.dond, value); const t = cg.dond.dp.type; return { cg: asType(dondDecide(asType({ ...cg, dond: r.d }, 'classic'), r.value, now), t), ok: r.value === 'deal' }; }
  return { cg, ok: null };
}
export function dpSwap(cg, to, now = Date.now()) {
  const p = cg.dond?.dp?.pending;
  if (!p || !['swap', 'exchange'].includes(p.kind)) return cg;
  const out = { ...cg, dond: DP.swap(cg.dond, to) };
  return p.kind === 'exchange' ? dondDecide(out, 'nodeal', now) : out;
}
export function dpVote(cg, pid, value, total, now = Date.now()) {
  if (cg.dond?.dp?.type !== 'team') return { cg, done: null };
  const out = { ...cg, dond: DP.vote(cg.dond, pid, value) };
  const t = DP.tally(out.dond);
  return t.total >= total && out.dond.status === 'offer' ? { cg: dondDecide(out, DP.teamResult(out.dond), now), done: DP.teamResult(out.dond), t } : { cg: out, done: null, t };
}
export const dpTeamClose = (cg, now = Date.now()) => (cg.dond?.dp?.type === 'team' && cg.dond.status === 'offer' ? dondDecide(cg, DP.teamResult(cg.dond), now) : cg);
// Απονομή: η κοπέλα του επάθλου κερδίζει ελευθερία (λύνονται όλα, ασυλία από Τροχούς) + δώρο.
export function dondAward(cg, win, now = Date.now()) {
  const d = cg.dond;
  if (!d) return cg;
  let out = cg;
  if (win) {
    out = releaseAll(out, d.prizePid);
    const s = statsOf(out, d.prizePid);
    out = { ...out, players: { ...out.players, [d.prizePid]: { ...s, flags: { ...(s.flags || {}), free: true } } } };
    out = applyDelta(out, d.prizePid, { bonus: 10 }, { undoable: false });
  }
  return logLine({ ...out, dond: withHist({ ...d, status: win ? 'won' : 'lost', awardedAt: now }, { t: 'award', win: !!win, at: now }) }, win ? '💼 Deal or No Deal: ΕΛΕΥΘΕΡΙΑ + ΔΩΡΟ' : '💼 Deal or No Deal: χωρίς ελευθερία', now);
}

// ---------- Εντάλματα, Wanted Level & Καταζητούμενη ----------
// announce: η τελευταία ανακοίνωση-διαταγή για TV & κινητά (warrant | wanted | mostwanted | arrestwheel).
export const announce = (cg, kind, pid, extra = {}, now = Date.now()) => ({ ...cg, announce: { kind, pid, at: now, level: null, wheel: null, ...extra } });
export function issueWarrant(cg, pid, now = Date.now(), reason = 'Από το Tablet') {
  if (!pid) return cg;
  const s = statsOf(cg, pid);
  let out = dossierRec({ ...cg, players: { ...cg.players, [pid]: { ...s, flags: { ...(s.flags || {}), warrant: true } } } }, pid, 'warrant', { reason }, now);
  out = applyDelta(out, pid, { wanted: 1 }, { undoable: false });
  return announce(out, 'warrant', pid, { level: statsOf(out, pid).wanted }, now);
}
export function clearWarrant(cg, pid, now = Date.now()) {
  const s = statsOf(cg, pid);
  const out = s.flags?.warrant ? dossierRec(cg, pid, 'warrant_off', {}, now) : cg;
  return { ...out, players: { ...out.players, [pid]: { ...s, flags: { ...(s.flags || {}), warrant: false } } } };
}
export function raiseWanted(cg, pid, now = Date.now()) {
  if (!pid) return cg;
  const out = applyDelta(cg, pid, { wanted: 1 });
  return announce(out, 'wanted', pid, { level: statsOf(out, pid).wanted }, now);
}
// 34.1.2 · ⚖️ Πτώση Κάρμα: −1 πόντος (−2 αν έχει ήδη Πτώση Κάρμα στην ίδια πράξη) και +1 Καταζητούμενη.
// mode 'wanted': +1 Καταζητούμενη · mode 'vote': χάνει την ψήφο/επιλογή στον αμέσως επόμενο γύρο (εξαγοράζεται με 1 Token).
export function karmaDrop(cg, pid, now = Date.now(), mode = 'wanted') {
  if (!pid) return cg;
  const s = statsOf(cg, pid);
  const again = s.flags?.karmaAct === (cg.act || 0);
  let out = applyDelta(cg, pid, { points: again ? -2 : -1, wanted: mode === 'vote' ? 0 : 1 }, { penalty: true });
  const s2 = statsOf(out, pid);
  out = { ...out, players: { ...out.players, [pid]: { ...s2, flags: { ...(s2.flags || {}), karmaAct: cg.act || 0, ...(mode === 'vote' ? { noVote: true } : {}) } } } };
  return logLine(out, `⚖️ Πτώση Κάρμα: ${again ? '−2' : '−1'} πόντοι · ${mode === 'vote' ? 'χάνει την ψήφο/επιλογή στον επόμενο γύρο' : '+1 Καταζητούμενη'}`, now);
}
// 34.1.2 · ⚖️ Δικαστήριο (cg.kcourt — χωριστά από τη Βραδινή δίκη cg.court του 48h/72h): πριν από Πτώση Κάρμα ή Πρόστιμο οι υπόλοιπες ψηφίζουν «Ένοχη/Αθώα» από το κινητό σε 20″.
export const COURT_SECS = 20;
export const openCourt = (cg, pid, now = Date.now()) => (pid ? logLine({ ...cg, kcourt: { pid, at: now, until: now + COURT_SECS * 1000, ballots: {} } }, '⚖️ Δικαστήριο: ψηφίζουν οι υπόλοιπες (20″)', now) : cg);
export const closeCourt = (cg, now = Date.now()) => {
  const c = cg?.kcourt;
  const out = c && Object.keys(c.ballots || {}).length ? dossierRec(cg, c.pid, 'court', courtResult(cg), now) : cg; // 28.0.0 · 13
  return { ...out, kcourt: null };
};
export const courtLeft = (cg, now = Date.now()) => (cg?.kcourt ? Math.max(0, Math.ceil((cg.kcourt.until - now) / 1000)) : 0);
export function courtVote(cg, voter, value, now = Date.now()) {
  const c = cg?.kcourt;
  if (!c || now > c.until || voter === c.pid || !['guilty', 'innocent'].includes(value)) return cg;
  return { ...cg, kcourt: { ...c, ballots: { ...c.ballots, [voter]: value } } };
}
export function courtResult(cg) {
  const b = Object.values(cg?.kcourt?.ballots || {});
  const guilty = b.filter((v) => v === 'guilty').length;
  const innocent = b.filter((v) => v === 'innocent').length;
  return { guilty, innocent, verdict: guilty > innocent ? 'guilty' : innocent > guilty ? 'innocent' : 'tie' };
}
// Εξαγορά της χαμένης ψήφου με 1 Token.
export function buyBackVote(cg, pid, now = Date.now()) {
  const s = statsOf(cg, pid);
  if (!pid || !s.flags?.noVote || !canPayTokens(cg, pid, 1)) return cg; // το 1 Token μένει πάντα
  const out = applyDelta(cg, pid, { tokens: -1 });
  const s2 = statsOf(out, pid);
  return logLine({ ...out, players: { ...out.players, [pid]: { ...s2, flags: { ...(s2.flags || {}), noVote: false } } } }, '🪙 Εξαγόρασε την ψήφο της με 1 Token', now);
}
// 34.1.2 · 💸 Πρόστιμο: −2 πόντοι ή +1 Καταζητούμενη ή μικρή ποινή γαργαλήματος 15″–20″ ή δοκιμασία/σφηνάκι χωρίς αλκοόλ.
export const FINE_OPTIONS = [
  { id: 'points', label: '−2 ΠΟΝΤΟΙ', log: '−2 πόντοι', delta: { points: -2 } },
  { id: 'wanted', label: '+1 ΚΑΤΑΖΗΤΟΥΜΕΝΗ', log: '+1 Καταζητούμενη', delta: { wanted: 1 } },
  { id: 'tickle', label: 'ΓΑΡΓΑΛΗΜΑ 15″–20″', log: 'μικρή ποινή 15″–20″ γαργαλήματος' },
  { id: 'shot', label: 'ΔΟΚΙΜΑΣΙΑ / ΣΦΗΝΑΚΙ ΧΩΡΙΣ ΑΛΚΟΟΛ', log: 'δοκιμασία/σφηνάκι χωρίς αλκοόλ' },
];
export function fine(cg, pid, now = Date.now(), kind = 'points') {
  const o = FINE_OPTIONS.find((x) => x.id === kind) || FINE_OPTIONS[0];
  if (!pid) return cg;
  const out = dossierRec(o.delta ? applyDelta(cg, pid, o.delta, { penalty: true }) : cg, pid, 'fine', { what: o.log }, now);
  return logLine(out, `💸 Πρόστιμο: ${o.log}`, now);
}
// Ορίζει την Καταζητούμενη (χειροκίνητα από το Tablet ή αυτόματα όταν αλλάζει η πρώτη σε Wanted).
export const setMostWanted = (cg, pid, now = Date.now()) => announce({ ...cg, mostWanted: pid || null }, 'mostwanted', pid, {}, now);

// Υποχρεωτική κλήρωση: κληρώνει (ή ορίζει) την κοπέλα ανάμεσα σε όσες δεν έχουν κερδίσει ελευθερία.
export function mandatoryDraw(cg, players = [], { pid = null, rng = Math.random, now = Date.now() } = {}) {
  if (!cg.mandatory?.pending) return { cg, pid: null };
  const pool = players.filter((p) => !isFree(cg, p.id)).map((p) => p.id);
  const chosen = pid && pool.includes(pid) ? pid : pool[Math.floor(rng() * pool.length)] || null;
  return { cg: { ...cg, mandatory: { ...cg.mandatory, pid: chosen, drawnAt: now } }, pid: chosen };
}
// Παράλειψη (π.χ. καμία διαθέσιμη παίκτρια) — μόνο με ρητή απόφαση από το Tablet.
export const mandatorySkip = (cg) => (cg.mandatory ? { ...cg, mandatory: { ...cg.mandatory, pending: false } } : cg);
export const gameEnd = (cg) => ({ ...cg, game: null });
