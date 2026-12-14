// 34.2.0 · Νέα της βραδιάς: 🎡 Τροχός κανόνα πράξης · 🎲 Στοίχημα με Tokens · 🧊 Πάγωμα · ⚔️ Μάχη ζωής 1 εναντίον 1 ·
// 💣 Βόμβα σε δοκιμασία · 🤝 Πούλημα ποινής (μόνο αν δεχτεί η άλλη) · 📶 Σκάλα κατάταξης στην TV · 🔥 Χάρτης ποινών.
// Όλα επεκτείνουν τη μηχανή της βραδιάς (applyDelta / Tokens / μεταφορά ποινής) — κανένα δεύτερο σύστημα.
import { statsOf, applyDelta, logLine, canPayTokens } from './campaignEngine.js';
import { transferPenalty, TRANSFER_TOKENS } from './marathonPlus.js';

// ---------- 🎡 Τροχός κανόνα πράξης ----------
export const ACT_RULES = [
  { id: 'double', icon: '⭐', label: 'Διπλοί πόντοι', text: 'Όλοι οι θετικοί πόντοι μετράνε διπλοί σε αυτή την πράξη.' },
  { id: 'harsh', icon: '💥', label: 'Διπλές ποινές', text: 'Όλες οι αφαιρέσεις πόντων μετράνε διπλές σε αυτή την πράξη.' },
  { id: 'notokens', icon: '🚫', label: 'Χωρίς Tokens', text: 'Καμία δεν ξοδεύει Tokens σε αυτή την πράξη.' },
  { id: 'normal', icon: '🔄', label: 'Κανονική πράξη', text: 'Τίποτα δεν αλλάζει σε αυτή την πράξη.' },
];
export const actRuleOf = (id) => ACT_RULES.find((r) => r.id === id) || null;
export const activeActRule = (cg) => (cg?.actRule && cg.actRule.act === (cg.act || 0) ? cg.actRule.id : null);
export function spinActRule(cg, now = Date.now(), rnd = Math.random) {
  const r = ACT_RULES[Math.floor(rnd() * ACT_RULES.length)];
  return logLine({ ...cg, actRule: { id: r.id, act: cg.act || 0, at: now } }, `🎡 Τροχός κανόνα: ${r.icon} ${r.label}`, now);
}
export const clearActRule = (cg) => ({ ...cg, actRule: null });

// ---------- 🧊 Πάγωμα: για την τρέχουσα πράξη δεν κερδίζει ούτε χάνει πόντους ----------
export const isFrozen = (cg, pid) => statsOf(cg, pid).flags?.frozenAct === (cg?.act || 0);
function setFlag(cg, pid, patch) {
  const s = statsOf(cg, pid);
  return { ...cg, players: { ...cg.players, [pid]: { ...s, flags: { ...(s.flags || {}), ...patch } } } };
}
export const freeze = (cg, pid, now = Date.now()) => (pid && cg.players?.[pid] ? logLine(setFlag(cg, pid, { frozenAct: cg.act || 0 }), '🧊 Πάγωμα: δεν κερδίζει ούτε χάνει πόντους σε αυτή την πράξη', now) : cg);
export const unfreeze = (cg, pid, now = Date.now()) => (pid && cg.players?.[pid] ? logLine(setFlag(cg, pid, { frozenAct: null }), '🔥 Ξεπάγωμα', now) : cg);

// ---------- 🎲 Στοίχημα με Tokens ----------
// Πριν από τη δοκιμασία μιας παίκτριας, οι άλλες ποντάρουν 1 Token: «θα τα καταφέρει» ή «δεν θα τα καταφέρει».
// Όσες βρουν παίρνουν 2 Tokens πίσω (το δικό τους + 1).
export const BET_SECS = 30;
export const BET_WIN_TOKENS = 2;
export const betLeft = (cg, now = Date.now()) => (cg?.bet && !cg.bet.done ? Math.max(0, Math.ceil((cg.bet.until - now) / 1000)) : 0);
export const openBet = (cg, pid, now = Date.now()) => (pid ? logLine({ ...cg, bet: { pid, at: now, until: now + BET_SECS * 1000, picks: {}, done: false, result: null } }, '🎲 Στοίχημα: ποντάρετε 1 Token', now) : cg);
export function placeBet(cg, voter, pick, now = Date.now()) {
  const b = cg?.bet;
  if (!b || b.done || now > b.until || voter === b.pid || b.picks[voter] || !['yes', 'no'].includes(pick) || !canPayTokens(cg, voter, 1)) return cg;
  const out = applyDelta(cg, voter, { tokens: -1 }, { undoable: false });
  return { ...out, bet: { ...b, picks: { ...b.picks, [voter]: pick } } };
}
export function resolveBet(cg, success, now = Date.now()) {
  const b = cg?.bet;
  if (!b || b.done) return cg;
  const win = success ? 'yes' : 'no';
  let out = cg;
  const winners = Object.entries(b.picks).filter(([, p]) => p === win).map(([id]) => id);
  for (const id of winners) out = applyDelta(out, id, { tokens: BET_WIN_TOKENS }, { undoable: false });
  return logLine({ ...out, bet: { ...b, done: true, result: win, winners, doneAt: now } }, `🎲 Στοίχημα: ${success ? 'τα κατάφερε' : 'δεν τα κατάφερε'} · κέρδισαν ${winners.length}`, now);
}
export const closeBet = (cg) => ({ ...cg, bet: null });

// ---------- ⚔️ Μάχη ζωής 1 εναντίον 1 ----------
// Δύο παίκτριες με 100 ζωή η καθεμία· οι υπόλοιπες «χτυπούν» από το κινητό (10 χτυπήματα η καθεμία, −10 ζωή το χτύπημα).
// Όποια μείνει με περισσότερη ζωή κερδίζει +3 πόντους.
export const HP_MAX = 100;
export const HP_HIT = 10;
export const HP_HITS = 10;
export const HP_SECS = 60;
export const HP_PRIZE = 3;
export const hpLeft = (cg, now = Date.now()) => (cg?.hpDuel && !cg.hpDuel.done ? Math.max(0, Math.ceil((cg.hpDuel.until - now) / 1000)) : 0);
export function startHpDuel(cg, a, b, now = Date.now()) {
  if (!a || !b || a === b) return cg;
  return logLine({ ...cg, hpDuel: { a, b, hp: { [a]: HP_MAX, [b]: HP_MAX }, hits: {}, at: now, until: now + HP_SECS * 1000, done: false, winner: null } }, '⚔️ Μάχη ζωής 1 εναντίον 1', now);
}
export function finishHpDuel(cg, now = Date.now()) {
  const d = cg?.hpDuel;
  if (!d || d.done) return cg;
  const winner = d.hp[d.a] === d.hp[d.b] ? null : d.hp[d.a] > d.hp[d.b] ? d.a : d.b;
  const out = winner ? applyDelta(cg, winner, { points: HP_PRIZE }, { undoable: false }) : cg;
  return logLine({ ...out, hpDuel: { ...d, done: true, winner, doneAt: now } }, winner ? `⚔️ Μάχη ζωής: νίκη (+${HP_PRIZE})` : '⚔️ Μάχη ζωής: ισοπαλία', now);
}
export function hpHit(cg, voter, target, now = Date.now()) {
  const d = cg?.hpDuel;
  if (!d || d.done || now > d.until || voter === d.a || voter === d.b || ![d.a, d.b].includes(target) || (d.hits[voter] || 0) >= HP_HITS) return cg;
  const hp = { ...d.hp, [target]: Math.max(0, d.hp[target] - HP_HIT) };
  const out = { ...cg, hpDuel: { ...d, hp, hits: { ...d.hits, [voter]: (d.hits[voter] || 0) + 1 } } };
  return hp[target] === 0 ? finishHpDuel(out, now) : out;
}
export const closeHpDuel = (cg) => ({ ...cg, hpDuel: null });

// ---------- 💣 Βόμβα σε δοκιμασία ----------
// Η διοργανώτρια «οπλίζει» βόμβα στη δοκιμασία μιας παίκτριας· αν δεν απενεργοποιηθεί (επιτυχία) πριν τελειώσει ο χρόνος, σκάει: −2 πόντοι.
export const BOMB_SECS = [30, 60, 90];
export const BOMB_PENALTY = -2;
export const bombLeft = (cg, now = Date.now()) => (cg?.bomb?.state === 'run' ? Math.max(0, Math.ceil((cg.bomb.until - now) / 1000)) : 0);
export const armBomb = (cg, pid, secs = 60, now = Date.now()) => (pid ? logLine({ ...cg, bomb: { pid, secs, at: now, until: now + secs * 1000, state: 'run' } }, `💣 Βόμβα: ${secs}″`, now) : cg);
export const defuseBomb = (cg, now = Date.now()) => (cg?.bomb?.state === 'run' ? logLine({ ...cg, bomb: { ...cg.bomb, state: 'defused', doneAt: now } }, '✂️ Η βόμβα απενεργοποιήθηκε', now) : cg);
export function explodeBomb(cg, now = Date.now()) {
  if (cg?.bomb?.state !== 'run') return cg;
  const out = applyDelta(cg, cg.bomb.pid, { points: BOMB_PENALTY }, { penalty: true, undoable: false });
  return logLine({ ...out, bomb: { ...cg.bomb, state: 'boom', doneAt: now } }, `💥 Η βόμβα έσκασε: ${BOMB_PENALTY} πόντοι`, now);
}
export const clearBomb = (cg) => ({ ...cg, bomb: null });

// ---------- 🤝 Πούλημα ποινής: η παίκτρια του Τροχού προσφέρει την ποινή της σε άλλη· γίνεται μόνο αν εκείνη δεχτεί ----------
// Με αποδοχή: η ποινή περνά στην αγοράστρια (ίδια μεταφορά με την 🔁 Μεταφορά ποινής) και το Token της πωλήτριας πάει σε εκείνη.
export function offerSale(cg, from, to, now = Date.now()) {
  const w = cg?.wheel;
  if (!w || w.done || w.pid !== from || !to || to === from || !cg.players?.[to] || !canPayTokens(cg, from, TRANSFER_TOKENS)) return cg;
  return logLine({ ...cg, sale: { from, to, at: now } }, '🤝 Προσφορά πώλησης ποινής', now);
}
export function answerSale(cg, pid, yes, now = Date.now()) {
  const s = cg?.sale;
  if (!s || s.to !== pid) return cg;
  if (!yes) return logLine({ ...cg, sale: null }, '🙅 Η προσφορά απορρίφθηκε', now);
  const moved = transferPenalty(cg, s.from, s.to, now);
  if (moved === cg) return { ...cg, sale: null };
  return logLine({ ...applyDelta(moved, s.to, { tokens: TRANSFER_TOKENS }, { undoable: false }), sale: null }, '🤝 Πουλήθηκε η ποινή', now);
}
export const cancelSale = (cg) => ({ ...cg, sale: null });

// ---------- 📶 Σκάλα κατάταξης (TV, 15″) ----------
export const STAIRS_MS = 15000;
export const showStairs = (cg, now = Date.now()) => ({ ...cg, stairsAt: now });
export const stairsOn = (cg, now = Date.now()) => !!cg?.stairsAt && now - cg.stairsAt < STAIRS_MS;

// ---------- 🔥 Χάρτης ποινών ανά παίκτρια ----------
export function heatMap(cg, players = []) {
  return players.map((p) => { const s = statsOf(cg, p.id); return { id: p.id, name: p.name, pens: s.pens || 0, wanted: s.wanted || 0 }; })
    .sort((a, b) => b.pens - a.pens || b.wanted - a.wanted);
}
