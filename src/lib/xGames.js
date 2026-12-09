// 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα (από τις παλιές μηχανές) πάνω στην Ταινία: state.mg.cg.xgame.
// Καθαρές συναρτήσεις — Tablet, TV, κινητό, tests. Όλοι οι πόντοι περνούν από το applyDelta της Ταινίας.
// Κανόνας του server: τα αντικείμενα συγχωνεύονται → κάθε νέο xgame γράφεται ολόκληρο με νέο `at`.
import * as E from './campaignEngine.js';
import { xGameOf } from '../data/modes/xGames.js';
import { SLOT_SYMBOLS, evaluateSpin } from './slotLogic.js';

const now0 = () => Date.now();
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || 'Παίκτρια';
const LETTERS = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ'];
const shuffle = (list, rng) => [...list].map((x) => [rng(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const up = (cg, patch) => ({ ...cg, xgame: { ...cg.xgame, ...patch } });
const fmtD = (d = {}) => Object.entries(d).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${{ points: 'πόντοι', loot: 'Λεία', tokens: 'Token', wanted: 'Καταζητούμενη' }[k] || k}`).join(' · ');
export const deltaText = fmtD;

export const xActive = (cg) => !!cg?.xgame && !cg.xgame.doneAt;
export const xVisible = (cg, now = now0()) => !!cg?.xgame && (!cg.xgame.doneAt || now - cg.xgame.doneAt < 12_000);
export const xSecsLeft = (g, now = now0()) => (g?.until && !g.doneAt ? Math.max(0, Math.ceil((g.until - (g.pausedAt || now)) / 1000)) : 0);
// Ειδικά Γεγονότα μόνο στις ηπείρους τους· τα παιχνίδια παντού.
export const xAllowedHere = (cg, id) => { const def = xGameOf(id); return !!def && (!def.conts || def.conts.includes(E.currentAct(cg).continent)); };

function base(cg, id, patch, now) {
  const def = xGameOf(id);
  return E.logLine({ ...cg, xgame: { id, at: now, pid: null, pids: [], step: 'play', data: {}, until: null, pausedAt: null, secs: 0, outcome: null, result: null, doneAt: null, ...patch } }, `${def.icon} ${def.title}`, now);
}
function finish(cg, outcome, result, now) {
  return up(cg, { outcome, result, doneAt: now, until: null, pausedAt: null });
}
export const xClose = (cg) => ({ ...cg, xgame: null, ...(cg.xgame?.id === 'trial' ? { votes: null } : {}) });
export function xPause(cg, on, now = now0()) {
  const g = cg.xgame;
  if (!g || g.doneAt || !g.until) return cg;
  if (on && !g.pausedAt) return up(cg, { pausedAt: now });
  if (!on && g.pausedAt) return up(cg, { until: g.until + (now - g.pausedAt), pausedAt: null });
  return cg;
}
// Παύση/ΣΤΟΠ: ό,τι τρέχει με χρόνο παγώνει.
export const xFreeze = (cg, stopped, now = now0()) => xPause(cg, !!stopped, now);

// ---------- 🃏 Πόκερ Ψεμάτων ----------
export function pokerStart(cg, pids, { rng = Math.random, now = now0() } = {}) {
  if ((pids || []).length < 2) return cg;
  const hands = shuffle(pids, rng).map((pid) => ({ pid, suit: rng() < 0.5 ? 'truth' : 'dare' }));
  return base(cg, 'poker', { pids: hands.map((h) => h.pid), data: { hands, bid: null, turn: 0 } }, now);
}
export const POKER_SUITS = { truth: '💬 Αλήθειες', dare: '🔥 Τόλμες' };
export const pokerCanBid = (d, count, suit) => count >= 1 && count <= (d?.hands?.length || 0) && (!d.bid || count > d.bid.count || (count === d.bid.count && suit === 'dare' && d.bid.suit === 'truth'));
export function pokerBid(cg, count, suit, players = []) {
  const g = cg.xgame;
  if (!g || g.id !== 'poker' || g.doneAt || !pokerCanBid(g.data, count, suit)) return cg;
  const by = g.data.hands[g.data.turn].pid;
  const out = up(cg, { data: { ...g.data, bid: { count, suit, by, byIdx: g.data.turn }, turn: (g.data.turn + 1) % g.data.hands.length } });
  return E.logLine(out, `🃏 ${nameIn(players, by)}: τουλάχιστον ${count} ${POKER_SUITS[suit]}`);
}
export function pokerCall(cg, players = [], now = now0()) {
  const g = cg.xgame;
  if (!g || g.id !== 'poker' || g.doneAt || !g.data.bid) return cg;
  const def = xGameOf('poker');
  const { hands, bid } = g.data;
  const actual = hands.filter((h) => h.suit === bid.suit).length;
  const bidTrue = actual >= bid.count;
  const caller = hands[(bid.byIdx + 1) % hands.length].pid;
  const loser = bidTrue ? caller : bid.by;
  const winner = bidTrue ? bid.by : caller;
  let out = E.applyDelta(cg, loser, def.lose, { penalty: true });
  out = E.applyDelta(out, winner, def.win, { undoable: false });
  out = finish(out, 'done', { actual, bidTrue, caller, loser, winner }, now);
  return E.logLine(out, `🃏 «ΨΕΜΑ!» από την ${nameIn(players, caller)} · ήταν ${actual} → ${bidTrue ? 'ΑΛΗΘΕΙΑ' : 'ΨΕΜΑ'} · χάνει η ${nameIn(players, loser)} (κάνει την κάρτα της)`);
}

// ---------- 👟 Ρουλέτα Παπουτσιών ----------
export function rouletteSpin(cg, players = [], { rng = Math.random, now = now0() } = {}) {
  const pool = players.filter((p) => E.nextPiece(E.statsOf(cg, p.id).state));
  if (pool.length < 1 || players.length < 2) return base(cg, 'roulette', { step: 'empty' }, now);
  const a = pool[Math.floor(rng() * pool.length)].id;
  const others = players.filter((p) => p.id !== a);
  const b = others[Math.floor(rng() * others.length)].id;
  const piece = E.nextPiece(E.statsOf(cg, a).state);
  return base(cg, 'roulette', { pids: [a, b], step: 'spin', data: { a, b, piece }, until: now + 3500, secs: 3.5 }, now);
}
export const PIECE_LABEL = { shoeL: 'αριστερό παπούτσι', shoeR: 'δεξί παπούτσι', sockL: 'αριστερή κάλτσα', sockR: 'δεξιά κάλτσα' };
export function rouletteApply(cg, players = [], now = now0()) {
  const g = cg.xgame;
  if (!g || g.id !== 'roulette' || g.doneAt || g.step !== 'spin') return cg;
  const { a, b, piece } = g.data;
  let out = E.removePiece(E.applyDelta(cg, a, {}, {}), a, piece).cg; // στιγμιότυπο για Αναίρεση
  out = E.applyDelta(out, b, xGameOf('roulette').win, { undoable: false });
  out = finish(out, 'done', { a, b, piece }, now);
  return E.logLine(out, `👟 Ρουλέτα: η ${nameIn(players, a)} δίνει ${PIECE_LABEL[piece]} στην ${nameIn(players, b)} (+1 Λεία)`);
}

// ---------- ⚖️ Η Δίκη (ψήφος από τα κινητά, kind 'verdict') ----------
export function trialStart(cg, pid, charge, now = now0()) {
  if (!pid) return cg;
  const out = base(cg, 'trial', { pid, step: 'defense', data: { charge } }, now);
  return { ...out, card: null, votes: null };
}
export function trialOpenVote(cg, now = now0()) {
  const g = cg.xgame;
  if (!g || g.id !== 'trial' || g.doneAt) return cg;
  const out = E.openVote(cg, { kind: 'verdict', q: `⚖️ ${g.data.charge}`, pid: g.pid }, now);
  return { ...out, xgame: { ...g, step: 'vote', data: { ...g.data, voteAt: now } } };
}
export function trialVerdict(cg, players = [], now = now0()) {
  const g = cg.xgame;
  if (!g || g.id !== 'trial' || g.doneAt) return cg;
  const def = xGameOf('trial');
  const ballots = Object.entries(cg.votes?.ballots || {}).filter(([id, v]) => id !== g.pid && def.verdicts[v]);
  const tally = { 'Ένοχη': 0, 'Αθώα': 0, 'Ασυλία': 0 };
  ballots.forEach(([, v]) => { tally[v] += 1; });
  const top = Math.max(...Object.values(tally));
  // Ισοψηφία ή καμία ψήφος → «Αθώα» (το όφελος της αμφιβολίας).
  const leaders = Object.keys(tally).filter((k) => tally[k] === top);
  const verdict = top > 0 && leaders.length === 1 ? leaders[0] : 'Αθώα';
  let out = E.applyDelta({ ...cg, votes: cg.votes ? { ...cg.votes, open: false } : null }, g.pid, def.verdicts[verdict], { penalty: verdict === 'Ένοχη' });
  out = finish(out, 'done', { verdict, tally }, now);
  return E.logLine(out, `⚖️ Δίκη της ${nameIn(players, g.pid)}: ${verdict.toUpperCase()} (Ένοχη ${tally['Ένοχη']} · Αθώα ${tally['Αθώα']} · Ασυλία ${tally['Ασυλία']})`);
}

// ---------- 🔮 Το Τυφλό Μαντείο ----------
export function oracleStart(cg, oraclePid, players = [], { rng = Math.random, now = now0() } = {}) {
  const free = players.filter((p) => p.id !== oraclePid).map((p) => p.id);
  if (!oraclePid || free.length < 2) return cg;
  const letters = shuffle(free, rng).slice(0, LETTERS.length);
  return base(cg, 'oracle', { pid: oraclePid, pids: letters, step: 'choose', data: { letters, idx: 0, picks: [], settled: {} } }, now);
}
export const oracleLetters = (g) => (g?.data?.letters || []).map((pid, i) => ({ letter: LETTERS[i], pid }));
export function oraclePick(cg, letterIdx) {
  const g = cg.xgame;
  const def = xGameOf('oracle');
  if (!g || g.id !== 'oracle' || g.step !== 'choose') return cg;
  const target = g.data.letters[letterIdx];
  const dil = def.dilemmas[g.data.idx];
  if (!target || !dil) return cg;
  const picks = [...g.data.picks, { fate: dil.fate, pid: target, letter: LETTERS[letterIdx] }];
  const idx = g.data.idx + 1;
  return up(cg, { step: idx >= def.dilemmas.length ? 'reveal' : 'choose', data: { ...g.data, picks, idx } });
}
// Κάθε μοίρα: η παίκτρια την εκτελεί (+1) ή ΠΑΣΟ (−2). Όταν κλείσουν όλες, το Μαντείο παίρνει +2.
export function oracleSettle(cg, i, ok, players = [], now = now0()) {
  const g = cg.xgame;
  const def = xGameOf('oracle');
  if (!g || g.id !== 'oracle' || g.step !== 'reveal' || g.data.settled[i] != null) return cg;
  const pick = g.data.picks[i];
  if (!pick) return cg;
  let out = E.applyDelta(cg, pick.pid, ok ? def.done : def.pass, { penalty: !ok });
  if (!ok) out = E.addPass(out, pick.pid);
  const settled = { ...g.data.settled, [i]: ok };
  out = up(out, { data: { ...g.data, settled } });
  out = E.logLine(out, `🔮 ${def.fates[pick.fate]} · ${nameIn(players, pick.pid)}: ${ok ? '✅' : '⏭ ΠΑΣΟ'}`);
  if (Object.keys(settled).length >= g.data.picks.length) {
    out = E.applyDelta(out, g.pid, def.oracleBonus, { undoable: false });
    out = finish(out, 'done', { settled }, now);
  }
  return out;
}

// ---------- 🎰 Ο Κουλοχέρης ----------
export function slotsSpin(cg, pid, stakeId, { rng = Math.random, now = now0() } = {}) {
  const def = xGameOf('slots');
  const stake = def.stakes.find((s) => s.id === stakeId);
  if (!pid || !stake) return cg;
  if (stake.id === 'tokens' && !E.canPayTokens(cg, pid)) return cg; // Tokens 1–5
  if (stake.id === 'loot' && E.statsOf(cg, pid).loot < 1) return cg;
  const reels = [0, 1, 2].map(() => SLOT_SYMBOLS[Math.floor(rng() * SLOT_SYMBOLS.length)]);
  const ev = evaluateSpin(reels);
  let out = E.applyDelta(cg, pid, stake.pay, { penalty: true });
  const gain = { jackpot: stake.jackpot, oracle: stake.oracle, win: stake.win, curse: stake.curse }[ev.type] || null;
  if (gain) out = E.applyDelta(out, pid, gain, { penalty: ev.type === 'curse', undoable: false });
  out = base(out, 'slots', { pid, step: 'spin', data: { stake: stakeId, reels: reels.map((r) => r.icon), type: ev.type }, until: now + 2800, secs: 2.8 }, now);
  return finish(out, 'done', { type: ev.type, gain: gain || {} }, now + 2800);
}
export const SLOT_RESULT = { jackpot: '💰 ΤΖΑΚΠΟΤ', oracle: '👁️ ΜΑΝΤΕΙΑ', win: '✨ ΚΕΡΔΟΣ', curse: '💀 ΚΑΤΑΡΑ', bust: '❌ ΤΙΠΟΤΑ' };

// ---------- 🏦 Θησαυροφυλάκιο & 🚓 Έφοδος (Ειδικά Γεγονότα με χρόνο) ----------
export function vaultStart(cg, pid, { rng = Math.random, index = null, now = now0() } = {}) {
  const def = xGameOf('vault');
  if (!pid) return cg;
  const i = index ?? Math.floor(rng() * def.trials.length);
  const t = def.trials[i];
  return base(cg, 'vault', { pid, pids: [pid], data: { trial: i }, until: now + t.duration * 1000, secs: t.duration }, now);
}
export function raidStart(cg, pids, { rng = Math.random, index = null, now = now0() } = {}) {
  const def = xGameOf('raid');
  const list = (pids || []).slice(0, 3);
  if (list.length < 2) return cg;
  const i = index ?? Math.floor(rng() * def.penalties.length);
  const p = def.penalties[i];
  return base(cg, 'raid', { pids: list, data: { penalty: i }, until: now + p.duration * 1000, secs: p.duration }, now);
}
export function eventResolve(cg, ok, players = [], now = now0()) {
  const g = cg.xgame;
  if (!g || !['vault', 'raid'].includes(g.id) || g.doneAt) return cg;
  const def = xGameOf(g.id);
  let out = cg;
  g.pids.forEach((pid, i) => { out = E.applyDelta(out, pid, ok ? def.win : def.lose, { penalty: !ok, undoable: i === 0 }); });
  out = finish(out, ok ? 'win' : 'lose', { ok }, now);
  return E.logLine(out, `${def.icon} ${def.title}: ${g.pids.map((id) => nameIn(players, id)).join(', ')} · ${ok ? '✅ τα κατάφεραν' : '❌ απέτυχαν'} (${fmtD(ok ? def.win : def.lose)})`);
}
