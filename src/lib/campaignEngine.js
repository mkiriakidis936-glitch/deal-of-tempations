import { sessionNow } from './sessionClock.js';
// DEAL OF TEMPATIONS: καθαρές συναρτήσεις κατάστασης (state.mg.cg). Χωρίς browser — Tablet, TV, κινητό, tests.
import { seriesOfCard, SERIES_BONUS } from '../data/modes/collection.js'; // 32.4.0
import {
  FORMATS, CONTINENTS, START_TOKENS, MAX_TOKENS, MIN_TOKENS, TOKEN_OVERFLOW_POINTS, LOOT_TO_POINTS, ZONE_POINTS, TOKEN_USES, BUYOUT_TOKENS,
  WANTED_MAX, WANTED3_PENALTY, FINAL_BOXES, REFUSE_PENALTY, DEFAULT_STATE, trialOf, continentOf,
} from '../data/modes/campaignContent.js';
import { snapDayEnd } from './marathonDays.js';
import { VIP_REFUSE_PENALTY, VIP_BADGE } from '../data/vipContent.js'; // 29.0.0 · 💎 VIP βραδιά
import { V21_CARDS } from '../data/modes/v21Cards.js'; // 23.0.0 · Τελευταίο Ρίσκο με Κάρτα Δράσης // 22.1.0 · στιγμιότυπο τέλους ημέρας (48h/72h)

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const UNDO_MAX = 12;
const CHECKPOINT_MAX = 20;

export const formatOf = (cg = {}) => FORMATS[cg.format] || FORMATS.h48;
// 31.1.0 · 📅 Πρόγραμμα βραδιάς: cg.plan.acts = [{ continent, minutes }] αντικαθιστά τη σειρά ηπείρων του σετ.
export const actKey = (format, index) => format + "-" + (index + 1);
export const actsOf = (cg = {}) => {
  // 4.0.0 · η Ήπειρος 6 (Φυλακή Υψίστης Ασφαλείας) παίζει μόνο στην κανονική βραδιά, όχι στο Bachelorette
  const base = cg.bach ? formatOf(cg).acts.filter((a) => a.continent !== 'max_prison') : formatOf(cg).acts;
  const plan = cg.plan?.acts;
  if (!Array.isArray(plan) || !plan.length) return base;
  // Η θέση στο πρόγραμμα ορίζει την ημέρα και το φινάλε. Η ίδια ήπειρος μπορεί να επαναλαμβάνεται.
  const format = formatOf(cg).id;
  return plan.map((p, i) => {
    const slot = base[i] || {};
    const source = p.actKey && base.find((_, k) => actKey(format, k) === p.actKey);
    const original = source || slot;
    const valid = CONTINENTS.find((c) => c.id === p.continent);
    const continent = valid?.id || slot.continent || base[0].continent;
    const item = original.continent === continent ? original
      : base.find((a) => a.continent === continent) || continentOf(continent);
    const title = item.title || item.name;
    return { ...slot, title, text: item.text, continent, actKey: actKey(format, i),
      finale: i === plan.length - 1, night: item.night ?? slot.night };
  });
};
export const currentAct = (cg = {}) => {
  const act = actsOf(cg)[cg.act || 0] || actsOf(cg)[0];
  const continent = cg.jump || act.continent;
  return { ...act, continent, index: cg.act || 0, total: actsOf(cg).length, info: continentOf(continent) };
};
// 23.2.0 · Ρυθμός ανά πράξη: στόχος από το «~60′» της πράξης (Γρήγορο σετ: λεπτά/πράξεις, αλλιώς 60′).
export function actTargetMin(cg = {}) {
  const planned = Number(cg.plan?.acts?.[cg.act || 0]?.minutes);
  if (planned > 0) return planned; // 31.1.0 · λεπτά από το Πρόγραμμα βραδιάς
  const nums = String(currentAct(cg).when || '').match(/~\s*(\d+)(?:\s*[–-]\s*(\d+))?/);
  if (nums) return Number(nums[2] || nums[1]);
  const f = formatOf(cg);
  return f.id === 'quick' ? Math.round(f.minutes / f.acts.length) : 60;
}
export function actPace(cg = {}, now = Date.now()) {
  const target = actTargetMin(cg);
  const mins = cg.actStartedAt && cg.status === 'active' ? Math.floor((now - cg.actStartedAt) / 60000) : 0;
  return { mins, target, level: mins >= target + 15 ? 'over' : mins >= target ? 'warn' : 'ok' };
}
export const isNight = (cg = {}) => !!(cg.night ?? currentAct(cg).night);

export function freshPlayer() {
  return { points: 0, loot: 0, tokens: START_TOKENS, wanted: 0, zones: 0, nail: '', nailLocked: false, state: { ...DEFAULT_STATE }, flags: {}, actStart: 0, bonus: 0 };
}
export const statsOf = (cg = {}, pid) => ({ ...freshPlayer(), ...((cg.players || {})[pid] || {}) });

export function initCampaign(players = [], { format = 'h48', now = Date.now() } = {}) {
  const map = {};
  players.forEach((p) => { map[p.id] = freshPlayer(); });
  return {
    format: FORMATS[format] ? format : 'h48', act: 0, status: 'transition', startedAt: now, actStartedAt: null,
    players: map, desk: null, conquered: {}, undo: [], checkpoints: [], log: [], votes: null, risk: {}, finalVotes: {}, nailsOpen: false,
    previously: { at: now, from: null, to: 'classic' },
  };
}

// ---------- Σκορ & κατάταξη ----------
export function finalScore(cg, pid) {
  // 23.0.0 · Πλήρης Οδηγός: Πόντοι + Λεία×1 + Ζώνες×3 + φινάλε (Ψήφος Παρέας, Deal or No Deal, Τελευταίο Ρίσκο).
  // 7.0.0 · + Ήπειροι×5 (κάθε ήπειρος μετράει μία φορά, όσες πράξεις κι αν κέρδισε σε αυτήν).
  if (cg.finalLock?.scores && cg.finalLock.scores[pid] != null) return cg.finalLock.scores[pid]; // κλειδωμένο φινάλε: δεν ξαναμετράει
  const s = statsOf(cg, pid);
  return s.points + s.loot * LOOT_TO_POINTS + s.zones * ZONE_POINTS + continentsOf(cg, pid) * CONTINENT_POINTS + (s.bonus || 0);
}
export const CONTINENT_POINTS = 5;
export const continentsOf = (cg = {}, pid) => new Set(Object.values(cg.conquered || {}).filter((c) => c && c.winner === pid).map((c) => c.continent || '')).size;
export const liveScore = (cg, pid) => statsOf(cg, pid).points + statsOf(cg, pid).loot * LOOT_TO_POINTS + statsOf(cg, pid).zones * ZONE_POINTS;
// 7.0.0 · Ισοβαθμία: σκορ → περισσότερες Ζώνες → περισσότερη Λεία. Αν ΚΑΙ ΑΥΤΑ είναι ίσα,
// η νικήτρια βγαίνει από Μονομαχία (topTie / finalWinner). Το όνομα μένει μόνο για σταθερή σειρά στη λίστα.
const tieCmp = (a, b) => b.score - a.score || (b.stats.zones || 0) - (a.stats.zones || 0) || b.stats.loot - a.stats.loot;
export function ranking(cg, players = [], { final = false } = {}) {
  const conquests = (pid) => Object.values(cg.conquered || {}).filter((c) => c.winner === pid).length;
  const lock = final && cg.finalLock?.order ? cg.finalLock.order : null;
  const duel = final && cg.duel?.tie && !cg.duel.remaining?.length ? cg.duel.winner : null; // 7.0.0 · κλειδωμένη σειρά: ίδια σε κάθε προβολή
  return [...players].map((p) => ({ ...p, score: final ? finalScore(cg, p.id) : liveScore(cg, p.id), conquests: conquests(p.id), stats: statsOf(cg, p.id) }))
    .sort((a, b) => (lock ? (lock.indexOf(a.id) + 1 || 999) - (lock.indexOf(b.id) + 1 || 999) : 0) || tieCmp(a, b) || Number(b.id === duel) - Number(a.id === duel) || String(a.name).localeCompare(String(b.name), 'el'));
}
// Όσες μοιράζονται την 1η θέση σε ΟΛΑ τα κριτήρια (≥2 = πραγματική ισοπαλία).
export function topTie(cg, players = [], opts = {}) {
  const r = ranking(cg, players, opts);
  const tied = r.length < 2 ? [] : r.filter((p) => tieCmp(r[0], p) === 0).map((p) => p.id);
  return tied.length >= 2 ? tied : [];
}
// Η νικήτρια της βραδιάς: η 1η της κατάταξης· σε πραγματική ισοπαλία, όποια κέρδισε τη Μονομαχία ανάμεσά τους.
export function finalWinner(cg, players = []) {
  if (cg.finalLock?.winner) return players.find((p) => p.id === cg.finalLock.winner) || null;
  const tie = topTie(cg, players, { final: true });
  if (tie.length >= 2) {
    const w = cg.duel?.tie && !cg.duel.remaining?.length ? cg.duel.winner : null;
    return w && tie.includes(w) ? players.find((p) => p.id === w) || null : null; // null = θέλει Μονομαχία
  }
  return ranking(cg, players, { final: true })[0] || null;
}
// Μετρητής ΠΑΣΟ (για την ισοβαθμία).
export const addPass = (cg, pid) => (pid && cg?.players?.[pid] ? { ...cg, players: { ...cg.players, [pid]: { ...cg.players[pid], passes: (cg.players[pid].passes || 0) + 1 } } } : cg);
export const wantedOne = (cg, players = []) => {
  const top = [...players].map((p) => ({ p, w: statsOf(cg, p.id).wanted })).sort((a, b) => b.w - a.w)[0];
  return top && top.w > 0 ? top.p.id : null;
};

// ---------- Αλλαγές με Αναίρεση ----------
// 23.3.0 · Upgrade 2.0 / 1α: το κλείσιμο πράξης κρατά και την κατάσταση της βραδιάς (νικήτρια, MVP, ζώνες, μέρα, status),
// ώστε η Αναίρεση να το ακυρώνει ολόκληρο. Μόνο όσο είμαστε ακόμα στην ίδια πράξη (πριν από «Επόμενη ήπειρος»).
const FULL_UNDO_KEYS = ['conquered', 'mvp', 'mvps', 'mandatory', 'days', 'status', 'lastClosed', 'finaleAt', 'board', 'checkpoints', 'trial', 'card', 'votes', 'actGain', 'lvSnap', 'levelUp', 'jail', 'boxDecks', 'boxTurn', 'boxReveal', 'boxDone', 'lastTrial', 'finalTally', 'voteBonuses', 'finalVotes', 'finalApplied', 'riskDone', 'riskCard', 'riskReveal', 'risk', 'riskAsked'];
const snapshot = (cg, full = false) => ({
  players: JSON.parse(JSON.stringify(cg.players || {})), at: Date.now(),
  ...(full ? { full: true, act: cg.act || 0, keep: JSON.parse(JSON.stringify(Object.fromEntries(FULL_UNDO_KEYS.map((k) => [k, cg[k] ?? null])))) } : {}),
});
export function withUndo(cg, full = false) { return { ...cg, undo: [snapshot(cg, full), ...(cg.undo || [])].slice(0, UNDO_MAX) }; }
export function undo(cg) {
  const [last, ...rest] = cg.undo || [];
  if (!last || cg.finalLock || (last.full && (cg.act || 0) !== last.act)) return cg;
  if (last.full && (cg.act || 0) === last.act) return ledgerDiff(cg, { ...cg, ...last.keep, players: last.players, undo: rest }, '↶ Αναίρεση');
  const same = last.cardResult && cg.card?.id === last.cardResult.id && cg.card.at === last.cardResult.at && cg.card.pid === last.cardResult.pid;
  return ledgerDiff(cg, { ...cg, ...(same ? { card: last.cardResult } : {}), players: last.players, undo: rest }, '↶ Αναίρεση');
}

// ---------- 7.0.0 · Βιβλίο πόντων (ledger) ----------
// Κάθε αλλαγή σε Πόντους/Λεία/Tokens/Wanted/Ζώνες/μπόνους γράφεται ΜΙΑ φορά με δικό της κωδικό (E1, E2…).
// eid: ίδιο γεγονός δεύτερη φορά (π.χ. διπλή αποστολή από κινητό) → καμία αλλαγή. Διόρθωση = αντιλογισμός με αιτιολογία.
export const LEDGER_MAX = 150;
const LK = [['p', 'points'], ['l', 'loot'], ['k', 'tokens'], ['w', 'wanted'], ['z', 'zones'], ['b', 'bonus']];
function ledgerPush(cg, entries) {
  if (!entries.length) return cg;
  let n = cg.ledgerN || 0;
  // 7.0.1 · «no» και ΟΧΙ «id»: ο server ενώνει λίστες αντικειμένων με id, άρα το βιβλίο δεν θα κοβόταν ποτέ.
  const rows = entries.map((e) => ({ no: `E${n += 1}`, t: Date.now(), act: cg.act || 0, ...e }));
  return { ...cg, ledgerN: n, ledger: [...rows.reverse(), ...(cg.ledger || [])].slice(0, LEDGER_MAX) };
}
const diffOf = (a = {}, b = {}) => Object.fromEntries(LK.map(([k, f]) => [k, (b[f] || 0) - (a[f] || 0)]).filter(([, v]) => v));
function ledgerDiff(before, after, why) {
  const ids = new Set([...Object.keys(before.players || {}), ...Object.keys(after.players || {})]);
  const rows = [...ids].map((pid) => ({ pid, d: diffOf(before.players?.[pid], after.players?.[pid]), why })).filter((r) => Object.keys(r.d).length);
  return ledgerPush(after, rows);
}
export const ledgerOf = (cg = {}, pid = null) => (cg.ledger || []).filter((e) => !pid || e.pid === pid);
export const isReversed = (cg = {}, no) => (cg.ledger || []).some((e) => e.rev === no);
// Αντιλογισμός: ακριβώς η αντίστροφη αλλαγή της εγγραφής id (χωρίς διπλασιασμούς/ασπίδες), μία φορά, με αιτιολογία.
export function reverseEvent(cg, no, why = '') {
  const e = (cg.ledger || []).find((x) => x.no === no);
  if (!e || e.rev || isReversed(cg, no) || cg.finalLock || !cg.players?.[e.pid]) return cg;
  const out = withUndo(cg);
  const s = statsOf(out, e.pid);
  const next = { ...s };
  LK.forEach(([k, f]) => { if (e.d?.[k]) next[f] = (s[f] || 0) - e.d[k]; });
  next.tokens = clamp(next.tokens, MIN_TOKENS, MAX_TOKENS); next.wanted = clamp(next.wanted, 0, WANTED_MAX); next.loot = Math.max(0, next.loot); next.zones = Math.max(0, next.zones);
  const after = { ...out, players: { ...out.players, [e.pid]: next } };
  return ledgerPush(after, [{ pid: e.pid, d: diffOf(s, next), rev: no, why: String(why || 'Διόρθωση').slice(0, 80) }]);
}
// Κλείδωμα φινάλε: σκορ & σειρά παγώνουν· δεύτερο κλείσιμο επιστρέφει ακριβώς τα ίδια. Χρειάζεται νικήτρια (ή Μονομαχία πρώτα).
export function lockFinal(cg, players = [], now = Date.now()) {
  if (cg.finalLock || cg.boxTurn || cg.votes?.open || pendingRisk(cg)) return cg;
  const w = finalWinner(cg, players);
  if (!w) return cg;
  const r = ranking(cg, players, { final: true });
  const order = [w.id, ...r.map((p) => p.id).filter((id) => id !== w.id)];
  return { ...cg, finalLock: { at: now, order, scores: Object.fromEntries(r.map((p) => [p.id, p.score])), winner: w.id } };
}
export const unlockFinal = (cg) => (cg.finalLock ? { ...cg, finalLock: null } : cg);
// Υπογραφή αλλαγής σκορ (για το διπλό πάτημα στο Tablet): ίδια υπογραφή μέσα σε λίγο = ίδιο πάτημα.
export function scoreSig(before = {}, after = {}) {
  if (!after || before === after) return '';
  const ids = Object.keys(after.players || {});
  return ids.map((pid) => { const d = diffOf(before.players?.[pid], after.players?.[pid]); return Object.keys(d).length ? `${pid}:${JSON.stringify(d)}` : ''; }).filter(Boolean).join('|');
}

// Εφαρμόζει { points, loot, tokens, wanted, zones } σε μία παίκτρια. opts.penalty: για ασπίδα/διπλασιασμό/Wanted 2.
export function applyDelta(cg, pid, delta = {}, { penalty = false, undoable = true, eid = '', why = '', exact = false } = {}) {
  if (!pid || !(cg.players || {})[pid]) return cg;
  if (cg.finalLock) return cg; // 7.0.0 · κλειδωμένο φινάλε
  if (eid && (cg.ledger || []).some((e) => e.eid === eid)) return cg; // 7.0.0 · ίδιο γεγονός δεύτερη φορά → τίποτα
  let out = undoable ? withUndo(cg) : cg;
  const s = statsOf(out, pid);
  const flags = { ...(s.flags || {}) };
  let mult = 1;
  if (!exact && flags.double && (delta.points || delta.loot)) { mult = 2; flags.double = false; }
  // 23.1.0 · Wild event «Διπλοί πόντοι»: όσο διαρκεί, ό,τι κερδίζεται διπλασιάζεται (όχι οι ποινές)
  if (!exact && mult === 1 && !penalty && cg.wild?.effect === 'double' && Date.now() < (cg.wild.until || 0) && ((delta.points || 0) > 0 || (delta.loot || 0) > 0)) mult = 2;
  let points = (delta.points || 0) * mult;
  // 23.1.0 · Updates: όποια κερδίσει Token ενώ έχει ήδη 5, το παίρνει ως +2 πόντους (δεν χάνεται η επιβράβευση).
  const overflow = Math.max(0, s.tokens + (delta.tokens || 0) - MAX_TOKENS);
  if ((delta.tokens || 0) > 0 && overflow > 0) points += Math.min(overflow, delta.tokens) * TOKEN_OVERFLOW_POINTS;
  let loot = (delta.loot || 0) * mult;
  if (!exact && penalty && flags.shield) { points = Math.ceil(points / 2); loot = Math.ceil(loot / 2); flags.shield = false; } // παλιές βραδιές
  // Bachelorette (PDF): στο 3 της Καταζητούμενης κάθε ποινή σε πόντους μετράει διπλή. 24.2.0 · Tokens 1–5 για όλες.
  const bachRules = !!cg.bach?.v;
  if (!exact && bachRules && points < 0 && s.wanted >= WANTED_MAX) points *= 2;
  // 34.2.0 · 🎡 Τροχός κανόνα πράξης (διπλοί πόντοι / διπλές ποινές) και 🧊 Πάγωμα (καθόλου πόντοι στην πράξη).
  const rule = cg.actRule && cg.actRule.act === (cg.act || 0) ? cg.actRule.id : null;
  if (!exact && rule === 'double' && points > 0) points *= 2;
  if (!exact && rule === 'harsh' && points < 0) points *= 2;
  if (!exact && flags.frozenAct != null && flags.frozenAct === (cg.act || 0)) points = 0;
  const tokensNext = clamp(s.tokens + (delta.tokens || 0), MIN_TOKENS, MAX_TOKENS);
  const next = {
    ...s,
    points: s.points + points,
    loot: Math.max(0, s.loot + loot),
    tokens: tokensNext,
    wanted: clamp(s.wanted + (delta.wanted || 0), 0, WANTED_MAX),
    zones: Math.max(0, s.zones + (delta.zones || 0)),
    bonus: (s.bonus || 0) + (delta.bonus || 0),
    flags,
    pens: (s.pens || 0) + (points < 0 ? 1 : 0), // 34.2.0 · 🔥 Χάρτης ποινών
  };
  // 23.3.0 · Upgrade 2.0 / 5α: προσωπικό ιστορικό (τι άλλαξε και πότε), οι 15 τελευταίες αλλαγές της παίκτριας.
  const ch = { p: next.points - s.points, l: next.loot - s.loot, k: next.tokens - s.tokens, w: next.wanted - s.wanted, z: next.zones - s.zones };
  if (Object.values(ch).some(Boolean)) next.hist = [{ t: Date.now(), act: out.act || 0, ...Object.fromEntries(Object.entries(ch).filter(([, v]) => v)) }, ...(s.hist || [])].slice(0, 15);
  out = { ...out, players: { ...out.players, [pid]: next } };
  out = ledgerPush(out, Object.keys(diffOf(s, next)).length ? [{ pid, d: diffOf(s, next), ...(eid ? { eid: String(eid).slice(0, 80) } : {}), ...(why ? { why: String(why).slice(0, 80) } : {}) }] : []); // 7.0.0
  // 27.0.0 · Αφίσα «ΚΑΤΑΖΗΤΕΙΤΑΙ» στην TV κάθε φορά που ανεβαίνει η Καταζητούμενη μιας παίκτριας.
  if (next.wanted > s.wanted) out = { ...out, wantedPoster: { pid, at: Date.now(), level: next.wanted } };
  return out;
}

export function logLine(cg, text, now = Date.now()) {
  return { ...cg, log: [{ t: now, text: String(text).slice(0, 200) }, ...(cg.log || [])].slice(0, 120) };
}

// ---------- Μητρώο κατάστασης ----------
export const isBareFoot = (state = {}) => state.sockL !== 'on' || state.sockR !== 'on';
export function canRemove(state = {}, piece) {
  if (piece === 'shoeL') return state.shoeL === 'on';
  if (piece === 'shoeR') return state.shoeR === 'on';
  // 23.1.0 · Updates (Ήπειρος 1): πρώτα ΚΑΙ ΤΑ ΔΥΟ παπούτσια, μετά οι κάλτσες μία-μία· ό,τι δεν φοριέται παραλείπεται.
  const shoesOff = state.shoeL !== 'on' && state.shoeR !== 'on';
  if (piece === 'sockL') return shoesOff && state.sockL === 'on';
  if (piece === 'sockR') return shoesOff && state.sockR === 'on';
  return false;
}
// Ένα κομμάτι ανά γύρο: παπούτσι πριν από την κάλτσα του ίδιου ποδιού.
export function removePiece(cg, pid, piece, { sleep = false } = {}) {
  const s = statsOf(cg, pid);
  if (!canRemove(s.state, piece)) return { cg, ok: false };
  const value = piece.startsWith('sock') && sleep ? 'sleep' : 'off';
  return { cg: setState(cg, pid, { [piece]: value }), ok: true };
}
export function setState(cg, pid, patch = {}) {
  const s = statsOf(cg, pid);
  const locked = s.state.hands === 'hogtie';
  const clean = { ...patch };
  if (locked && !clean.release) { delete clean.hands; delete clean.feet; }
  delete clean.release;
  return { ...cg, players: { ...cg.players, [pid]: { ...s, state: { ...s.state, ...clean } } } };
}
export const releaseAll = (cg, pid) => setState(cg, pid, { release: true, hands: 'free', feet: 'free', mask: false, flipflops: statsOf(cg, pid).state.flipflops === 'tied' ? 'on' : statsOf(cg, pid).state.flipflops });

// Επόμενο κομμάτι που μπορεί να βγει (αριστερά πρώτα).
export function nextPiece(state = {}) {
  return ['shoeL', 'shoeR', 'sockL', 'sockR'].find((p) => canRemove(state, p)) || null;
}

// ---------- Δοκιμασίες ----------
export function startTrial(cg, trialId, pid, { executors = [], secs, now = Date.now() } = {}) {
  const t = trialOf(trialId);
  if (!t || !pid) return cg;
  const dur = secs ?? t.secs ?? 0;
  // Όλα τα πεδία ρητά: ο server συγχωνεύει αντικείμενα, οπότε ό,τι λείπει θα κρατούσε την τιμή της προηγούμενης δοκιμασίας.
  let out = markPlayed({ ...cg, trial: { id: trialId, pid, executors, at: now, until: dur ? now + dur * 1000 : null, secs: dur, done: false, outcome: null, side: null } }, pid, now); // 32.1.0 · ξεκούραση
  if (t.state) out = setState(out, pid, t.state);
  return out;
}
// Αποτέλεσμα δοκιμασίας με τον πίνακα του PDF. outcome: win | lose | pass (PASS = 0, ποτέ ποινή).
export function resolveTrial(cg, outcome) {
  const tr = cg.trial;
  const t = tr && trialOf(tr.id);
  if (!t || tr.done || cg.finalLock) return cg;
  let out = cg;
  // 31.2.0 · 🔥 STREAK: 3 νίκες δοκιμασίας στη σειρά → διπλοί πόντοι στην επόμενη δοκιμασία της
  const st0 = statsOf(out, tr.pid);
  const dbl = !!st0.double;
  const win = dbl && t.win?.points ? { ...t.win, points: t.win.points * 2 } : t.win;
  if (outcome === 'win') out = { ...applyDelta(out, tr.pid, win), winFx: { pid: tr.pid, at: Date.now() } }; // 10.0.0 · 🤖 νίκη → κομφετί, ήχος, χρυσό φως
  if (outcome === 'lose') out = applyDelta(out, tr.pid, t.lose, { penalty: true });
  if (outcome === 'pass') out = addPass(out, tr.pid);
  {
    const streak = outcome === 'win' ? (st0.streak || 0) + 1 : 0;
    const hot = streak > 0 && streak % 3 === 0;
    out = { ...out, players: { ...out.players, [tr.pid]: { ...statsOf(out, tr.pid), streak, double: hot } } };
    if (dbl && outcome === 'win') out = logLine(out, `🔥 Διπλοί πόντοι από το STREAK (+${win.points})`);
    if (hot) out = logLine(out, `🔥 STREAK x${streak}! Διπλοί πόντοι στην επόμενη δοκιμασία`);
  }
  if (outcome === 'win') out = unlockCard(out, tr.pid, t.id); // 32.4.0 · 🃏
  if (t.id === 'x_prison' && outcome === 'win' && isJailed(out, tr.pid)) out = jailRelease(out, tr.pid, 'escape'); // 32.2.0 · 🔓 απόδραση
  if (t.id === 'nightsock' && outcome === 'win') {
    // εκτελέστρια κερδίζει, στόχος χάνει κάλτσα
    for (const ex of tr.executors || []) out = applyDelta(out, ex, t.win, { undoable: false });
    out = applyDelta(out, tr.pid, t.lose, { penalty: true, undoable: false });
    const piece = canRemove(statsOf(out, tr.pid).state, 'sockL') ? 'sockL' : canRemove(statsOf(out, tr.pid).state, 'sockR') ? 'sockR' : null;
    if (piece) out = setState(out, tr.pid, { [piece]: 'sleep' });
  }
  return { ...out, trial: { ...tr, outcome, done: true }, lastTrial: { id: t.id, pid: tr.pid, outcome, at: Date.now() } };
}
export const trialSecondsLeft = (cg, now = Date.now()) => (cg.trial?.until && !cg.trial.done ? Math.max(0, Math.ceil((cg.trial.until - now) / 1000)) : 0);

// ---------- Κλήρωση ----------
export function drawPlayer(cg, players = [], { rng = Math.random, eligible = null } = {}) {
  const all = (eligible || players).filter(Boolean);
  if (!all.length) return { cg, pid: null };
  const free = all.filter((p) => !isJailed(cg, p.id)); // 32.2.0 · ⛓️ όποια είναι φυλακή δεν κληρώνεται
  const rested = (free.length ? free : all).filter((p) => !isResting(cg, p.id)); // 32.1.0 · 😮‍💨 όσες ξεκουράζονται μπαίνουν μόνο αν δεν μένει άλλη
  const pool = rested.length ? rested : (free.length ? free : all);
  const recent = cg.recentDraws || [];
  const fresh = pool.filter((p) => !recent.includes(p.id));
  const from = fresh.length ? fresh : pool;
  const pick = from[Math.floor(rng() * from.length)];
  return { cg: { ...cg, drawn: { pid: pick.id, at: Date.now() }, recentDraws: [pick.id, ...recent].slice(0, Math.max(1, players.length - 1)) }, pid: pick.id };
}

// ---------- Tokens (από το κινητό) ----------
// 23.0.0 · Πλήρης Οδηγός: «Ακύρωση ποινής» (σφηνάκι/δέσιμο) ή «+2 πόντοι». Μέγιστο 1 χρήση ανά γύρο.
export const roundKey = (cg = {}) => String(cg.cgame?.at || cg.card?.at || cg.trial?.at || cg.actStartedAt || cg.act || 0);
export const tokenUsedThisRound = (cg, pid) => statsOf(cg, pid).flags?.tokenRound === roundKey(cg);
// 24.2.0 · Tokens 1–5: πληρώνει μόνο όποια της μένει τουλάχιστον 1 Token μετά την πληρωμή.
// 34.2.0 · 🎡 «Χωρίς Tokens»: σε αυτή την πράξη καμία δεν ξοδεύει Tokens.
export const availableTokens = (cg, pid) => (!cg?.players?.[pid] || cg.finalLock ||
  (cg.actRule?.id === 'notokens' && cg.actRule.act === (cg.act || 0)))
  ? 0 : Math.max(0, statsOf(cg, pid).tokens - MIN_TOKENS);
export const canPayTokens = (cg, pid, cost = 1) => Number.isInteger(cost) && cost > 0 && availableTokens(cg, pid) >= cost;
export function spendToken(cg, pid, use) {
  const def = TOKEN_USES.find((u) => u.id === use);
  const s = statsOf(cg, pid);
  if (!def || !canPayTokens(cg, pid, def.cost)) return { cg, ok: false, reason: `Χρειάζεσαι ${def ? def.cost + MIN_TOKENS : 2} Tokens (το 1 μένει πάντα).` };
  if (tokenUsedThisRound(cg, pid)) return { cg, ok: false, reason: 'Μέγιστο 1 Token ανά γύρο.' };
  let out = applyDelta(cg, pid, { tokens: -def.cost, points: use === 'cash' ? 2 : 0 });
  const flags = { ...statsOf(out, pid).flags, tokenRound: roundKey(cg) };
  if (use === 'cancel') flags.cancel = Date.now();
  out = { ...out, players: { ...out.players, [pid]: { ...statsOf(out, pid), flags } } };
  return { cg: out, ok: true };
}
export function buyout(cg, pid) {
  const s = statsOf(cg, pid);
  if (s.wanted < 5 || !canPayTokens(cg, pid, BUYOUT_TOKENS)) return { cg, ok: false };
  return { cg: applyDelta(cg, pid, { tokens: -BUYOUT_TOKENS, wanted: -1 }), ok: true };
}

// Διάλειμμα ημέρας (48h/72h): +1 Token στην τελευταία της κατάταξης. 29.3.0 · ΔΕΝ λύνονται τα δεσίματα, ΔΕΝ πέφτει το Wanted.
export function dayBreak(cg, players = []) {
  let out = cg;
  const last = ranking(out, players).at(-1);
  if (last) out = applyDelta(out, last.id, { tokens: 1 }, { undoable: false });
  return out;
}

// ---------- Ροή πράξεων ----------
export function checkpoint(cg, players = [], label = '', now = Date.now()) {
  const cp = { id: `cp${now.toString(36)}`, at: now, act: cg.act || 0, label, players: JSON.parse(JSON.stringify(cg.players || {})), conquered: { ...(cg.conquered || {}) },
    top: ranking(cg, players).slice(0, 3).map((p) => ({ id: p.id, name: p.name, score: p.score })) };
  return { ...cg, checkpoints: [cp, ...(cg.checkpoints || [])].slice(0, CHECKPOINT_MAX) };
}
export function restoreCheckpoint(cg, id) {
  const cp = (cg.checkpoints || []).find((c) => c.id === id);
  if (!cp || cg.finalLock) return cg;
  return ledgerDiff(cg, { ...cg, players: JSON.parse(JSON.stringify(cp.players)), conquered: { ...cp.conquered }, act: cp.act, status: 'transition', trial: null, card: null, votes: null }, `⏪ Επαναφορά: ${cp.label || ''}`.trim());
}

export function startAct(cg, players = [], now = Date.now()) {
  if (cg.finalLock || cg.mandatory?.pending || cg.status === 'finale' || cg.status === 'active' || cg.conquered?.[cg.act || 0]) return cg;
  let out = checkpoint(cg, players, 'Έναρξη πράξης', now);
  const ps = {};
  Object.entries(out.players || {}).forEach(([pid, s]) => { ps[pid] = { ...s, actStart: liveScore(out, pid), actStartZones: s.zones, actStartLoot: s.loot }; });
  out = { ...out, players: ps, status: 'active', actStartedAt: now, lastClosed: null, night: null, previously: null, trial: null, card: null, votes: null };
  return logLine(out, `▶ Πράξη ${(out.act || 0) + 1}: ${currentAct(out).title} · ${currentAct(out).info.name}`, now);
}

// Κλείσιμο πράξης: νικήτρια = όποια κέρδισε τους περισσότερους πόντους μέσα στην πράξη. Wanted 4 → −2 Λεία στις δύο πρώτες.
// 31.4.0 · 🆙 LEVEL UP: XP = το σκορ της (ποτέ κάτω από 0). Level 1–5. Στο κλείσιμο κάθε πράξης η TV δείχνει τις μπάρες XP.
export const LEVEL_XP = [0, 10, 25, 45, 70];
export const xpOf = (cg, pid) => Math.max(0, liveScore(cg, pid));
export const levelOf = (xp) => LEVEL_XP.reduce((lv, need, i) => (xp >= need ? i + 1 : lv), 1);
export function xpBar(cg, pid) {
  const xp = xpOf(cg, pid); const lv = levelOf(xp);
  const lo = LEVEL_XP[lv - 1]; const hi = LEVEL_XP[lv] ?? null;
  return { xp, lv, lo, hi, pct: hi == null ? 100 : Math.round(((xp - lo) / (hi - lo)) * 100) };
}
export function levelUps(cg, players = [], now = Date.now()) {
  const snap = cg.lvSnap || {};
  const rows = players.map((p) => { const b = xpBar(cg, p.id); return { pid: p.id, from: snap[p.id] || 1, to: b.lv, xp: b.xp, pct: b.pct }; });
  const ups = rows.filter((r) => r.to > r.from);
  let out = { ...cg, lvSnap: Object.fromEntries(rows.map((r) => [r.pid, r.to])), levelUp: { at: now, act: cg.act || 0, rows } };
  for (const u of ups) out = logLine(out, `🆙 LEVEL UP · ${players.find((p) => p.id === u.pid)?.name || ''} → Level ${u.to}`, now);
  return out;
}

export function closeAct(cg, players = [], now = Date.now(), rnd = Math.random) {
  if (cg.finalLock || cg.conquered?.[cg.act || 0] || cg.status !== 'active') return cg;
  let out = withUndo(cg, true);
  for (const { id } of players) {
    if (statsOf(out, id).wanted === WANTED_MAX) {
      out = applyDelta(out, id, { points: -WANTED3_PENALTY },
        { exact: true, undoable: false, why: 'Wanted 3 · Κλείσιμο πράξης' });
    }
  }
  const gains = players.map(({ id }) => {
    const s = statsOf(out, id);
    return { id, gain: liveScore(out, id) - (s.actStart || 0),
      zones: s.zones - (s.actStartZones || 0), loot: s.loot - (s.actStartLoot || 0) };
  });
  const compare = (a, b) => b.gain - a.gain || b.zones - a.zones || b.loot - a.loot;
  gains.sort(compare);
  const tied = gains.filter((g) => g.gain > 0 && compare(g, gains[0]) === 0)
    .map((g) => g.id).sort();
  const winner = tied.length > 1 ? tied[Math.floor(rnd() * tied.length)] : tied[0] || null;
  if (tied.length > 1) out = logLine(out, 'Ισοβαθμία πράξης · Κλήρωση μεταξύ ' +
    tied.map((id) => players.find((p) => p.id === id).name).join(', '), now);
  const act = currentAct(out);
  // Δ. Υποχρεωτικό γεγονός μετά από κάθε ήπειρο: κλήρωση παίκτριας + Τροχός Ποινής πριν ανοίξει η επόμενη.
  const last = (out.act || 0) >= act.total - 1;
  // Το ταμπλό της πράξης κλείνει μαζί της (κανείς δεν ρίχνει ζάρι στη μετάβαση/φινάλε).
  if (out.board?.on) out = { ...out, board: { ...out.board, on: false, pending: null } };
  // 23.1.0 · MVP Πράξης: η νικήτρια της πράξης διαλέγει ένα προνόμιο για την επόμενη (setMvpPerk).
  for (const p of players) { const st = statsOf(out, p.id); if (st.flags?.mvpPerk) out = { ...out, players: { ...out.players, [p.id]: { ...st, flags: { ...st.flags, mvpPerk: '' } } } }; }
  out = { ...out, mvp: winner ? { pid: winner, act: out.act || 0, perk: '' } : null, mvps: winner ? { ...(out.mvps || {}), [out.act || 0]: winner } : out.mvps }; // 23.2.0 · ιστορικό MVP για τη σύνοψη
  out = { ...out, conquered: { ...(out.conquered || {}), [out.act || 0]: { continent: act.continent, title: act.title, winner, draw: tied.length > 1 ? tied : [], at: now } }, trial: null, card: null, votes: null,
    mandatory: { pending: !last, pid: null, wheelId: null, itemId: null, at: now, drawnAt: null } };
  const daysBefore = out.days;
  out = snapDayEnd(out, players, out.act || 0, now);
  if (out.days !== daysBefore && !last) out = dayBreak(out, players);
  out = checkpoint(out, players, 'Κλείσιμο πράξης', now);
  out = { ...out, actGain: Object.fromEntries(gains.map((g) => [g.id, g.gain])) };
  if (last) out = prepareFinalBoxes(out, rnd);
  out = levelUps(out, players, now); // 31.4.0
  if (formatOf(out).id !== 'quick') { out = jailExpire({ ...out, act: (out.act || 0) + 1 }, now); out = { ...out, act: cg.act }; if (!last) out = jailAtClose(out, players, now); } // 32.2.0 · ⛓️ φυλακή
  out = { ...out, status: last ? 'finale' : (act.standbyAfter ? 'standby' : 'transition'), lastClosed: now, ...(last && !out.finaleAt ? { finaleAt: now } : {}) }; // 20.0.2 · finaleAt και όταν το φινάλε έρχεται από το κλείσιμο της τελευταίας πράξης (αφίσα, τίτλοι τέλους)
  return logLine(out, `■ Κλείσιμο πράξης ${(out.act || 0) + 1}${winner ? ` · κυριάρχησε: ${players.find((p) => p.id === winner)?.name || ''}` : ''}`, now);
}

// 23.1.0 · Κουμπί αποτελέσματος κάρτας Ταινίας (Ενότητα 15): both → και στις δύο, other → στη δεύτερη παίκτρια.
export function cardBlock(cg, o) {
  const { pid, pid2 } = cg.card || {};
  if (!cg.players?.[pid]) return 'Διάλεξε παίκτρια';
  if (!o.transfer) return '';
  if (!cg.players[pid2] || pid === pid2) return 'Χρειάζεται δεύτερη παίκτρια';
  const n = -o.d[o.transfer];
  if (!Number.isInteger(n) || n <= 0) return 'Έλεγξε το ποσό μεταφοράς';
  if (o.transfer === 'tokens') {
    if (statsOf(cg,pid).tokens - n < MIN_TOKENS) return 'Ανεπαρκή Tokens';
    if (statsOf(cg,pid2).tokens + n > MAX_TOKENS) return 'Η παραλήπτρια έχει γεμάτο πορτοφόλι';
  }
  return '';
}
export function applyCardOpt(cg, o) {
  if (cg.finalLock || cg.card?.done || !cg.card?.pid || !o) return cg;
  const neg = Object.values(o.d || {}).some((v) => typeof v === 'number' && v < 0);
  if (cardBlock(cg,o)) return cg;
  let out = withUndo(cg);
  out.undo[0].cardResult = { ...cg.card, done: null };
  const opts = { penalty: neg, undoable: false, exact: !!o.transfer, why: cg.card.id + ' · ' + o.label };
  out = applyDelta(out, cg.card.pid, o.d, opts);
  if (cg.card.pid2 && o.both) out = applyDelta(out, cg.card.pid2, o.d, opts);
  const other = o.transfer ? { [o.transfer]: -o.d[o.transfer] } : o.other;
  if (cg.card.pid2 && other) out = applyDelta(out, cg.card.pid2, other, { ...opts, penalty: false });
  return { ...out, card: { ...out.card, done: o.label } };
}

// 23.1.0 · Βέτο & Προσφορά Λείας: η στοχευμένη δίνει 1–2 Λεία στην αντίπαλη/εκτελέστρια για να ακυρωθεί η δοκιμασία.
export function lootOffer(cg, from, to, n = 1) {
  const have = statsOf(cg, from).loot;
  const k = Math.min(Math.max(1, n), 2, have);
  if (!from || !to || from === to || k <= 0) return cg;
  let out = applyDelta(cg, from, { loot: -k });
  out = applyDelta(out, to, { loot: k }, { undoable: false });
  return out;
}

// 23.1.0 · MVP Πράξης: Πρώτη Επιλογή · Ασπίδα Κλοπής · +1 Ψήφος Βάρους (ισχύει στην επόμενη πράξη).
export const MVP_PERKS = [
  { id: 'first', label: '🥇 Πρώτη Επιλογή', text: 'Διαλέγει πρώτη στόχο ή σειρά στο επόμενο παιχνίδι.' },
  { id: 'shield', label: '🛡 Ασπίδα Κλοπής', text: 'Μπλοκάρει την πρώτη κλοπή λείας ή πόντων εναντίον της στην επόμενη πράξη.' },
  { id: 'vote', label: '⚖️ +1 Ψήφος Βάρους', text: 'Η ψήφος της μετράει διπλή σε ισοψηφία/κρίση της επόμενης πράξης.' },
];
export function setMvpPerk(cg, perk, players = []) {
  if (!cg.mvp?.pid || cg.mvp.perk) return cg;
  const p = MVP_PERKS.find((x) => x.id === perk);
  if (!p) return cg;
  const s = statsOf(cg, cg.mvp.pid);
  const out = { ...cg, mvp: { ...cg.mvp, perk }, players: { ...cg.players, [cg.mvp.pid]: { ...s, flags: { ...(s.flags || {}), mvpPerk: perk } } } };
  return logLine(out, `🏅 MVP Πράξης: ${players.find((x) => x.id === cg.mvp.pid)?.name || ''} · ${p.label}`);
}

// Μετάβαση: γραμμικά στην επόμενη πράξη ή «Έκτακτο Άλμα» σε άλλη ήπειρο για την ίδια πράξη.
export function goNext(cg, now = Date.now()) {
  if (cg.mandatory?.pending || cg.finalLock || !cg.conquered?.[cg.act || 0] ||
      cg.act >= actsOf(cg).length - 1 || cg.status === 'finale') return cg; // πρώτα η υποχρεωτική κλήρωση + Τροχός
  const total = actsOf(cg).length;
  const next = Math.min((cg.act || 0) + 1, total - 1);
  const from = currentAct(cg).continent;
  const out = { ...cg, act: next, jump: null, lastClosed: null, actStartedAt: null, undo: [], status: 'transition', previously: { at: now, from, to: actsOf(cg)[next].continent, jump: false } };
  return logLine(out, `➡️ Μετάβαση στην Πράξη ${next + 1}`, now);
}
export function jumpTo(cg, continentId, now = Date.now()) {
  if (cg.mandatory?.pending) return cg;
  if (!CONTINENTS.some((c) => c.id === continentId)) return cg;
  const from = currentAct(cg).continent;
  return logLine({ ...cg, jump: continentId, status: 'transition', previously: { at: now, from, to: continentId, jump: true } }, `⚡ Έκτακτο άλμα στην ήπειρο ${continentOf(continentId).name}`, now);
}
export function setStandby(cg, on, now = Date.now()) {
  // 32.1.0 · Παύση φαγητού/μπάνιου: στην επιστροφή ο χρόνος της παύσης δεν «τρώει» τον ρυθμό (ούτε της πράξης ούτε της έντασης).
  let out = cg;
  if (!on && cg.pause) {
    const dur = Math.max(0, now - (cg.pause.at || now));
    out = { ...out, pause: null, pausedMs: (out.pausedMs || 0) + dur, ...(out.actStartedAt ? { actStartedAt: out.actStartedAt + dur } : {}) };
  }
  return logLine({ ...out, status: on ? 'standby' : (out.actStartedAt && !out.lastClosed ? 'active' : 'transition'), standbyAt: on ? now : null }, on ? '⏸ Διάλειμμα' : `▶ Επιστροφή από ${cg.pause ? cg.pause.label : 'Διάλειμμα'}`, now);
}
// ---------- 32.2.0 · ⛓️ Φυλακή (48h/72h) ----------
export const BAIL_TOKENS = 2;
export const isJailed = (cg, pid) => !!(cg.jail?.[pid] && !cg.jail[pid].out);
// Στο κλείσιμο πράξης: όποια έχασε τους περισσότερους πόντους μέσα στην πράξη (αν έχασε) μπαίνει φυλακή για την επόμενη.
export function jailAtClose(cg, players = [], now = Date.now()) {
  const loss = players.map((p) => ({ id: p.id, gain: liveScore(cg, p.id) - (statsOf(cg, p.id).actStart || 0) })).sort((a, b) => a.gain - b.gain)[0];
  if (!loss || loss.gain >= 0) return cg;
  return logLine({ ...cg, jail: { ...(cg.jail || {}), [loss.id]: { at: now, act: (cg.act || 0) + 1, out: null, carried: false } } }, `⛓️ ΦΥΛΑΚΗ: ${players.find((p) => p.id === loss.id)?.name || ''} για την επόμενη πράξη`, now);
}
export function jailRelease(cg, pid, how, now = Date.now()) {
  if (!isJailed(cg, pid)) return cg;
  const b = cg.board;
  const board = b?.on && !b.order.includes(pid) ? { ...b, order: [...b.order, pid], pos: { ...b.pos, [pid]: 0 }, done: { ...b.done, [pid]: false }, skip: { ...b.skip, [pid]: false } } : b;
  return logLine({ ...cg, board, jail: { ...cg.jail, [pid]: { ...cg.jail[pid], out: how, outAt: now } } }, how === 'bail' ? `🪙 Εγγύηση ${BAIL_TOKENS} tokens · ελεύθερη` : how === 'escape' ? '🔓 ΑΠΟΔΡΑΣΗ!' : '🔓 Τέλος ποινής φυλακής', now);
}
// 34.0.0 · Εικόνα 10 του PDF «ΑΠΟΔΡΑΣΗ ΑΠΟ ΤΗ ΦΥΛΑΚΗ»: όσες είναι στο κελί ρίχνουν ζάρι μαζί στην TV.
// 5 ή 6 = απόδραση (+4 πόντοι · Token +1 · Wanted −1)· οι υπόλοιπες μένουν στο κελί.
export const ESCAPE_MIN = 5;
export const ESCAPE_REWARD = { points: 4, tokens: 1, wanted: -1 };
export const ESCAPE_TV_MS = 16000;
export function escapeRoll(cg, rng = Math.random, now = Date.now()) {
  const ids = Object.keys(cg.jail || {}).filter((pid) => isJailed(cg, pid));
  if (!ids.length) return cg;
  let out = cg;
  const rolls = ids.map((pid) => { const value = 1 + Math.floor(rng() * 6); return { pid, value, ok: value >= ESCAPE_MIN }; });
  for (const r of rolls) if (r.ok) { out = applyDelta(out, r.pid, ESCAPE_REWARD); out = jailRelease(out, r.pid, 'escape', now); }
  return logLine({ ...out, escape: { at: now, rolls } }, `🎲 Απόδραση: ${rolls.filter((r) => r.ok).length}/${rolls.length} δραπέτευσαν`, now);
}
export const escapeVisible = (cg, now = Date.now()) => !!(cg.escape && now - cg.escape.at < ESCAPE_TV_MS);

export function jailExpire(cg, now = Date.now()) {
  let out = cg;
  for (const [pid, j] of Object.entries(cg.jail || {})) if (!j.out && (cg.act || 0) > j.act) out = jailRelease(out, pid, 'time', now);
  return out;
}

// ---------- 32.4.0 · 🃏 Κάρτες-συλλογή ----------
export function unlockCard(cg, pid, cardId, now = Date.now()) {
  const ser = seriesOfCard(cardId);
  if (!ser || !cg?.players?.[pid]) return cg;
  const st = statsOf(cg, pid);
  const have = st.cards || [];
  if (have.includes(cardId)) return cg;
  const cards = [...have, cardId];
  let out = logLine({ ...cg, players: { ...cg.players, [pid]: { ...st, cards } } }, `🃏 Νέα κάρτα: ${ser.icon} ${ser.title} (${ser.cards.filter((c) => cards.includes(c)).length}/${ser.cards.length})`, now);
  if (ser.cards.every((c) => cards.includes(c))) {
    out = applyDelta(out, pid, SERIES_BONUS, { undoable: false });
    out = { ...out, players: { ...out.players, [pid]: { ...statsOf(out, pid), series: [...(statsOf(out, pid).series || []), ser.id] } } };
    out = logLine({ ...out, seriesDone: { pid, series: ser.id, at: now } }, `🃏 ΣΕΙΡΑ ΟΛΟΚΛΗΡΩΘΗΚΕ: ${ser.icon} ${ser.title} · +${SERIES_BONUS.points} πόντοι`, now);
  }
  return out;
}

// 32.1.0 · ⏸ Παύση με αυτόματη επιστροφή (29): 🍽️ φαγητό · 🚿 μπάνιο · ☕ καφές.
export const PAUSES = [
  { id: 'food', icon: '🍽️', label: 'Διάλειμμα φαγητού', min: 30 },
  { id: 'bath', icon: '🚿', label: 'Διάλειμμα μπάνιου', min: 15 },
  { id: 'coffee', icon: '☕', label: 'Διάλειμμα καφέ', min: 10 },
];
export function startPause(cg, kind, now = Date.now(), minutes = null) {
  const p = PAUSES.find((x) => x.id === kind);
  if (!p || cg.status === 'finale') return cg;
  const min = minutes || p.min;
  const out = { ...cg, pause: { kind, icon: p.icon, label: p.label, at: now, until: now + min * 60000, prev: cg.status } };
  return logLine({ ...out, status: 'standby', standbyAt: now }, `${p.icon} ${p.label} · ${min}′ · αυτόματη επιστροφή`, now);
}
export const pauseDue = (cg, now = Date.now()) => !!(cg?.pause && cg.status === 'standby' && now >= cg.pause.until);

// 32.1.0 · 🔥 Ένταση που ανεβαίνει (41): 1 Αρχή → 2 Συνέχεια → 3 Πράξεις, ανάλογα με το πόσο έχει προχωρήσει η βραδιά.
export function nightMinutes(cg = {}) {
  const planned = (cg.plan?.acts || []).reduce((t, a) => t + (Number(a.minutes) || 0), 0);
  return planned || formatOf(cg).minutes || 240;
}
export function intensityOf(cg = {}, now = Date.now()) {
  if (!cg.startedAt) return 1;
  const pausedNow = cg.pause ? Math.max(0, now - cg.pause.at) : 0;
  const played = Math.max(0, now - cg.startedAt - (cg.pausedMs || 0) - pausedNow) / 60000;
  const f = played / nightMinutes(cg);
  return f < 1 / 3 ? 1 : f < 2 / 3 ? 2 : 3;
}
export const INTENSITY_LABEL = { 1: 'Αρχή', 2: 'Συνέχεια', 3: 'Πράξεις' };

// 32.1.0 · 😮‍💨 Ξεκούραση (42): όποια έπαιξε 3+ φορές στα τελευταία 20′ ξεκουράζεται — η κληρωτίδα προτιμά τις υπόλοιπες.
export const REST_WINDOW_MS = 20 * 60000;
export const REST_AFTER = 3;
export function markPlayed(cg, pid, now = Date.now()) {
  if (!pid || !cg?.players?.[pid]) return cg;
  const list = [now, ...((cg.played || {})[pid] || [])].filter((t) => now - t < REST_WINDOW_MS).slice(0, 10);
  return { ...cg, played: { ...(cg.played || {}), [pid]: list } };
}
export const isResting = (cg, pid, now = Date.now()) => ((cg?.played || {})[pid] || []).filter((t) => now - t < REST_WINDOW_MS).length >= REST_AFTER;

// 32.1.0 · 🏁 Mini φινάλε (25): μόνο ο Τελικός 1v1 των 2 πρώτων· χωρίς Ψήφο Παρέας, Ρίσκο και 4 κουτιά.
export function miniFinale(cg, players = [], now = Date.now()) {
  if (cg.miniFinaleAt) return cg;
  return logLine({ ...cg, miniFinaleAt: now, finalApplied: true, riskAsked: true, boxDone: Object.fromEntries(players.map((p) => [p.id, true])) }, '🏁 Mini φινάλε: κρίνεται στον Τελικό 1v1', now);
}
export function toFinale(cg, now = Date.now(), rnd = Math.random) {
  if (cg.finalLock || cg.status === 'finale') return cg;
  return prepareFinalBoxes(logLine({ ...cg, status: 'finale', finaleAt: now }, '👑 Μεγάλο Φινάλε', now), rnd);
}

// Τελική ψήφος παρέας (+5 / +3) και Τελευταίο Ρίσκο (±6) — εφαρμόζονται μία φορά από το Tablet.
export function applyFinalVotes(cg) {
  if (cg.finalApplied || cg.finalLock) return cg;
  const tally = new Map();
  for (const [voter, target] of Object.entries(cg.finalVotes || {})) {
    if (voter !== target && cg.players[voter] && cg.players[target]) {
      tally.set(target, (tally.get(target) || 0) + 1);
    }
  }
  const order = [...tally].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const voteBonuses = {};
  let out = withUndo(cg, true);
  // Οι ισόψηφες μοιράζονται τους πόντους των θέσεων που καλύπτουν, σε ακέραιες μονάδες.
  for (let i = 0; i < order.length;) {
    let end = i + 1;
    while (end < order.length && order[end][1] === order[i][1]) end++;
    const pool = [5, 3].slice(i, end).reduce((sum, n) => sum + n, 0);
    const bonus = Math.floor(pool / (end - i));
    for (const [id] of order.slice(i, end)) {
      voteBonuses[id] = bonus;
      if (bonus) out = applyDelta(out, id, { bonus }, { undoable: false, why: 'Ψήφος της Παρέας' });
    }
    i = end;
  }
  return { ...closeVote(out), finalApplied: true, finalTally: order, voteBonuses };
}
// 23.0.0 · Τελευταίο Ρίσκο: όποια ρισκάρει τραβά τυχαία Κάρτα Δράσης (δοκιμασία, όχι Ασυλία/Wanted) και έχει 60″.
// Πετυχαίνει → +6 · αποτυγχάνει → −6 (resolveRisk από το Tablet).
export const RISK_SECS = 60;
export const riskCardPool = () => V21_CARDS.filter((c) => c.kind === 'action' && !c.shield && !['a11', 'a12'].includes(c.id));
export const pendingRisk = (cg) => Object.keys(cg.risk || {}).some(id => cg.players?.[id] && cg.risk[id] === 'risk' && !cg.riskDone?.[id]);
export const activeRisk = (cg) => Object.keys(cg.riskCard || {}).find(id => cg.players?.[id] && cg.riskCard[id] && !cg.riskDone?.[id]);
export function riskProjection(cg, players, pid, delta = 0) {
  const s = statsOf(cg, pid);
  const next = { ...cg, players: { ...cg.players, [pid]: { ...s, bonus: (s.bonus || 0) + delta } } };
  const rows = ranking(next, players, { final: true });
  const row = rows.find(p => p.id === pid);
  return row ? { score: row.score, place: 1 + rows.findIndex(p => tieCmp(p, row) === 0) } : null;
}
export function drawRiskCard(cg, pid, rnd = Math.random, now = sessionNow()) {
  if (cg.finalLock || !cg.players?.[pid] || cg.boxTurn || cg.votes?.open || activeRisk(cg) || cg.risk?.[pid] !== 'risk' || cg.riskDone?.[pid]) return cg;
  const pool = riskCardPool();
  if (!pool.length) return cg;
  const c = pool[Math.floor(rnd() * pool.length) % pool.length];
  return logLine({ ...cg, riskReveal: null, riskCard: { ...(cg.riskCard || {}), [pid]: { id: c.id, at: now, until: now + RISK_SECS * 1000 } } }, `🎲 Τελευταίο Ρίσκο · ${c.name} (60″)`, now);
}
export function resolveRisk(cg, pid, won, now = sessionNow()) {
  if (typeof won !== 'boolean' || activeRisk(cg) !== pid) return cg;
  if (cg.finalLock || (cg.risk || {})[pid] !== 'risk' || (cg.riskDone || {})[pid]) return cg;
  return { ...applyDelta(withUndo(cg, true), pid, { bonus: won ? 6 : -6 }, { undoable: false, why: 'Τελευταίο ρίσκο' }), riskReveal: { pid, at: now, delta: won ? 6 : -6 }, riskDone: { ...(cg.riskDone || {}), [pid]: won ? 'win' : 'lose' } };
}

// Η στρατηγική επιλογή ΠΑΣΟ από Tablet και κινητό περνά από το ίδιο σημείο.
// Η εσωτερική ολοκλήρωση χωρίς χρέωση (π.χ. ήδη πληρωμένη προσφορά) μένει ξεχωριστή.
export const passCost = (cg, pid) => statsOf(cg, pid).flags?.freePass ? 0 : refusePenaltyOf(cg);
export function passTrial(cg, pid, now = Date.now()) {
  if (!cg.trial || cg.trial.done || cg.trial.pid !== pid || cg.finalLock) return cg;
  const out = skipPenalty(cg, pid, now);
  return { ...out, lastTrial: { id: cg.trial.id, pid, outcome: 'pass', at: now } };
}
// 23.0.0 · Skip / Εναλλακτική Ποινή: η παίκτρια αρνείται δοκιμασία 18+ ή σφηνάκι → −2 πόντοι αντί γι' αυτό.
// Κλείνει ό,τι ατομικό τρέχει γι' αυτήν (δοκιμασία, τροχός, Θάρρος/Αλήθεια) ώστε να μην κολλάει η ροή· τα ομαδικά παιχνίδια συνεχίζουν.
// Αναιρείται με το «↶ Αναίρεση».
export function skipPenalty(cg, pid, now = Date.now()) {
  if (cg.finalLock || !pid || !cg?.players?.[pid]) return cg;
  const free = !!statsOf(cg, pid).flags?.freePass; // 5.0 · 👣 δώρο Scanner: «ΠΑΣΟ Χωρίς Κόστος» (1 χρήση)
  const cost = free ? 0 : refusePenaltyOf(cg); // 29.0.0 · σε VIP βραδιά η Εναλλακτική κοστίζει περισσότερο
  cg = withUndo(cg, true);
  let out = free ? { ...cg, players: { ...cg.players, [pid]: { ...statsOf(cg, pid), flags: { ...(statsOf(cg, pid).flags || {}), freePass: false } } } } : applyDelta(cg, pid, { points: -cost }, { exact: true, undoable: false, why: 'ΠΑΣΟ' });
  out = addPass(out, pid);
  if (out.trial && !out.trial.done && out.trial.pid === pid) out = { ...out, trial: { ...out.trial, outcome: 'pass', done: true } };
  if (out.wheel && !out.wheel.done && out.wheel.pid === pid) out = { ...out, wheel: { ...out.wheel, done: true, doneAt: now } };
  if (out.game === 'tod' && out.tod?.pid === pid) out = { ...out, game: null };
  return logLine(out, `⏭ Skip · Εναλλακτική ποινή −${cost}${cg.vip ? ` (${VIP_BADGE})` : ''}`, now);
}
// 29.0.0 · 💎 VIP βραδιά (για παρέες χωρίς όρια): ενεργοποιείται από το Tablet· το ΣΤΟΠ μένει πάντα δωρεάν.
export const isVip = (cg) => !!cg?.vip;
export const refusePenaltyOf = (cg) => (cg?.vip ? VIP_REFUSE_PENALTY : REFUSE_PENALTY);
export const setVip = (cg, on, now = Date.now()) => logLine({ ...cg, vip: !!on }, on ? `${VIP_BADGE} βραδιά: ΟΝ — Εναλλακτική −${VIP_REFUSE_PENALTY}, προτεραιότητα στις πιο έντονες ποινές` : `${VIP_BADGE} βραδιά: OFF`, now);

// Μία ανεξάρτητη τετράδα ανά παίκτρια. Η διάταξη κλειδώνει πριν εμφανιστεί η επιλογή.
export function prepareFinalBoxes(cg, rnd = Math.random) {
  if (cg.finalLock || cg.miniFinaleAt) return cg;
  const boxDecks = { ...cg.boxDecks };
  for (const pid of Object.keys(cg.players || {})) {
    if (boxDecks[pid] || cg.boxDone?.[pid]) continue;
    const values = [...FINAL_BOXES];
    for (let i = 0; i < values.length - 1; i++) {
      const j = i + Math.floor(rnd() * (values.length - i));
      [values[i], values[j]] = [values[j], values[i]];
    }
    boxDecks[pid] = values;
  }
  return { ...cg, boxDecks };
}
export function inviteBox(cg, pid, now = Date.now()) {
  if (cg.status !== 'finale' || cg.finalLock || cg.boxDone?.[pid] || !cg.players?.[pid] ||
      cg.boxTurn || cg.votes?.open || pendingRisk(cg) || cg.miniFinaleAt) return cg;
  return { ...prepareFinalBoxes(cg), boxTurn: { pid, at: now }, boxReveal: null };
}
export function openFinalBox(cg, pid, box, rnd = Math.random, now = Date.now()) {
  if (pendingRisk(cg) || cg.votes?.open || !cg.players?.[pid] || cg.finalLock || cg.boxDone?.[pid] || cg.miniFinaleAt ||
      (cg.boxTurn && cg.boxTurn.pid !== pid) || !Number.isInteger(box) || box < 1 || box > 4) return cg;
  const base = cg.boxDecks?.[pid] ? cg : prepareFinalBoxes(cg, rnd);
  const values = base.boxDecks[pid];
  const val = values[box - 1];
  const out = applyDelta(withUndo(base, true), pid, { bonus: val }, { undoable: false, why: 'Τελικό κουτί ' + box });
  return logLine({ ...out, boxTurn: null, boxReveal: { at: now, pid, box, values },
    boxDone: { ...cg.boxDone, [pid]: { box, val } } }, `📦 Κουτί ${box} · ${val > 0 ? '+' : ''}${val}`, now);
}

// ---------- Ψηφοφορίες ----------
// Οι παλιές ψήφοι μηδενίζονται ρητά (null) για κάθε παίκτρια — ο server συγχωνεύει αντικείμενα.
// 34.1.2 · Πτώση Κάρμα: όποια έχει χάσει την ψήφο της (flags.noVote) δεν ψηφίζει σε αυτή την ψηφοφορία· μετά την ξαναπαίρνει.
export function openVote(cg, { kind, q, cardId = null, pid = null, roster = [] }, now = Date.now()) {
  if (cg.finalLock || cg.boxTurn || activeRisk(cg) || (kind === 'risk' && (cg.riskAsked || cg.votes?.open || pendingRisk(cg)))) return cg;
  const skip = Object.keys(cg.players || {}).filter((id) => cg.players[id]?.flags?.noVote);
  const players = skip.length ? Object.fromEntries(Object.entries(cg.players).map(([id, s]) => [id, skip.includes(id) ? { ...s, flags: { ...s.flags, noVote: false } } : s])) : cg.players;
  const finalists = kind === 'risk' && roster.length ? ranking(cg, roster, { final: cg.status === 'finale' }).slice(0, 3).map(p => p.id).filter(id => !skip.includes(id)) : null;
  return { ...cg, players, votes: { kind, finalists, q, cardId, pid, open: true, at: now, skip, ballots: Object.fromEntries(Object.keys(cg.players || {}).map((id) => [id, null])) } };
}
export const closeVote = (cg) => (cg.votes ? { ...cg, ...(cg.votes.kind === 'risk' ? { riskAsked: true } : {}), votes: { ...cg.votes, open: false } } : cg);
// 12.2.1 · Ποιες ψηφίζουν: «choice» μόνο η ίδια, «risk» μόνο το Top 3, όλες οι άλλες ψηφοφορίες όλες.
export function voteVoters(cg, players = []) {
  const v = cg?.votes;
  if (!v) return [];
  const ids = (players.length ? players.map((p) => p.id) : Object.keys(v.ballots || {})).filter((id) => !(v.skip || []).includes(id));
  if (v.kind === 'choice') return v.pid && !(v.skip || []).includes(v.pid) ? [v.pid] : [];
  if (v.kind === 'risk' && Array.isArray(v.finalists)) return v.finalists.filter(id => cg.players?.[id] && !v.skip?.includes(id));
  if (v.kind === 'risk') return ranking(cg, players.length ? players : ids.map((id) => ({ id, name: id })), { final: cg.status === 'finale' }).slice(0, 3).map((p) => p.id).filter(id => !v.skip?.includes(id));
  return ids;
}
export const votedCount = (cg, players = []) => voteVoters(cg, players).filter((id) => cg.votes?.ballots?.[id] != null).length;
export function tallyVotes(cg) {
  const tally = {};
  Object.values(cg.votes?.ballots || {}).forEach((v) => { if (v && v !== true) tally[v] = (tally[v] || 0) + 1; });
  return Object.entries(tally).sort((a, b) => b[1] - a[1]);
}

// Εξαγωγή αρχείου ταινίας (JSON & CSV).
// 23.2.0 · Σύνοψη βραδιάς: βραβεία & στιγμές από όσα ήδη κρατά η παρτίδα (κατάταξη, στατιστικά, MVP, ημερολόγιο).
export function movieRecap(cg = {}, players = []) {
  const real = players.filter((p) => !p.bot);
  const rank = ranking(cg, real.length ? real : players, { final: true });
  const awards = [];
  const top = rank[0];
  if (top) awards.push({ icon: '🥇', title: 'Νικήτρια', who: top.name, note: `${top.score} πόντοι` });
  const best = (key, icon, title, unit) => {
    const p = [...rank].sort((a, b) => (b.stats[key] || 0) - (a.stats[key] || 0))[0];
    if (p && (p.stats[key] || 0) > 0 && p.id !== top?.id) awards.push({ icon, title, who: p.name, note: `${p.stats[key]} ${unit}` });
  };
  best('loot', '💰', 'Βασίλισσα της Λείας', 'λεία');
  best('tokens', '🪙', 'Βασίλισσα των Tokens', 'tokens');
  best('wanted', '🚨', 'Η Πιο Καταζητούμενη', '★');
  // 31.0.0 · Τρόπαια από το ημερολόγιο της βραδιάς: πόσες φορές αναφέρεται κάθε παίκτρια σε δέσιμο / γαργάλημα / ζαριά
  const logCount = (re) => {
    const n = {};
    (cg.log || []).forEach((l) => { if (!re.test(l.text || '')) return; rank.forEach((p) => { if (p.name && (l.text || '').includes(p.name)) n[p.id] = (n[p.id] || 0) + 1; }); });
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  };
  [[/δεμ|δέσ|hogtie|⛓️|σχοιν/iu, '⛓️', 'Η Πιο Δεμένη'], [/γαργαλ/iu, '🪶', 'Η Πιο Γαργαλημένη'], [/🎲|ζάρι|ζαριά/iu, '🎲', 'Βασίλισσα του Ζαριού']].forEach(([re, icon, title]) => {
    const [id, n] = logCount(re) || [];
    if (id && n > 0) awards.push({ icon, title, who: players.find((p) => p.id === id)?.name || '—', note: `${n}×` });
  });
  const mvpCount = {};
  Object.values(cg.mvps || {}).forEach((pid) => { mvpCount[pid] = (mvpCount[pid] || 0) + 1; });
  const [mvpId, n] = Object.entries(mvpCount).sort((a, b) => b[1] - a[1])[0] || [];
  if (mvpId) awards.push({ icon: '🏅', title: 'Η Πιο Πολύτιμη', who: players.find((p) => p.id === mvpId)?.name || '—', note: `${n}× MVP` });
  const acts = actsOf(cg).map((a, i) => ({ n: i + 1, title: a.title, winner: players.find((p) => p.id === (cg.conquered || {})[i]?.winner)?.name || '', mvp: players.find((p) => p.id === (cg.mvps || {})[i])?.name || '' }));
  const highlights = (cg.log || []).filter((l) => /👑|🏅|🤝|💼|⚔️|🗳️|🚨/u.test(l.text)).slice(0, 8).reverse().map((l) => l.text);
  return { rank, awards, acts, highlights };
}

export function exportCampaign(cg, players = []) {
  const rows = ranking(cg, players, { final: true }).map((p, i) => ({ θέση: i + 1, όνομα: p.name, τελικό: p.score, πόντοι: p.stats.points, λεία: p.stats.loot, tokens: p.stats.tokens, ζώνες: p.stats.zones, ήπειροι: continentsOf(cg, p.id), πόντοι_ηπείρων: continentsOf(cg, p.id) * CONTINENT_POINTS, μπόνους: p.stats.bonus || 0, wanted: p.stats.wanted, νύχια: p.stats.nail || '', κατακτήσεις: p.conquests }));
  const acts = actsOf(cg).map((a, i) => ({ πράξη: i + 1, ήπειρος: continentOf((cg.conquered || {})[i]?.continent || a.continent).name, τίτλος: a.title, νικήτρια: players.find((p) => p.id === (cg.conquered || {})[i]?.winner)?.name || '' }));
  const csv = [Object.keys(rows[0] || { θέση: '' }).join(','), ...rows.map((r) => Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
  return { json: JSON.stringify({ format: formatOf(cg).label, ranking: rows, acts, log: cg.log || [] }, null, 2), csv };
}

