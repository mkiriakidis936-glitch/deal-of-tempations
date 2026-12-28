// 6.3.0 · Μηχανή των 3 νέων 18+ παιχνιδιών: 🍾 Spin & Temptation · 🎭 Ο Υποκόπτης της Βίλας · 🔗 Η Αλυσίδα της Έκθεσης.
// Καθαρές συναρτήσεις πάνω στο cg (ίδιο μοτίβο με το Lockdown): Tablet = διοργανώτρια, κινητά μέσω 'cg_ng', TV διαβάζει.
// Κανόνες που ισχύουν ΠΑΝΤΑ: ΠΑΣΟ & ΣΤΟΠ · κάρτες με ρούχα μόνο σε όσες έχουν δεχτεί (cg.consent).
import * as E from './campaignEngine.js';
import { TRIALS } from '../data/modes/campaignContent.js';
import { SPIN_CARDS, SPIN_MODES, MOLE_TRAPS, CHAIN_RINGS } from '../data/modes/newGames.js';

export const NG_PASS = 2;
export const NG_SWAP_BONUS = 2;
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % Math.max(1, arr.length)];
const ids = (players) => players.map((p) => p.id).filter(Boolean);
const log = (cg, line) => E.logLine(cg, line);
const nm = (players, id) => players.find((p) => p.id === id)?.name || '—';
const st = (cg, pid) => E.statsOf(cg, pid);
const delta = (cg, pid, d) => (pid && d && Object.keys(d).length ? E.applyDelta(cg, pid, d, { undoable: true }) : cg);

export const ngOn = (cg) => !!cg?.ng?.id;
export const consentOf = (cg, pid) => Array.isArray(cg?.consent) && cg.consent.includes(pid);
export function setConsent(cg, pid, yes) {
  if (!pid || !cg?.players?.[pid]) return cg;
  const list = (Array.isArray(cg.consent) ? cg.consent : []).filter((x) => x !== pid);
  return { ...cg, consent: yes ? [...list, pid] : list };
}
export function addSecret(cg, pid, text) {
  const t = String(text || '').trim().slice(0, 200);
  if (!pid || !t || !cg?.players?.[pid]) return cg;
  const list = (Array.isArray(cg.secrets) ? cg.secrets : []).filter((x) => x.pid !== pid);
  return { ...cg, secrets: [...list, { pid, text: t }] };
}
export const ngClose = (cg) => ({ ...cg, ng: null });
export function ngOpen(cg, id, now = Date.now()) {
  if (!['spin', 'mole', 'chain'].includes(id)) return cg;
  return { ...cg, ng: { id, at: now, phase: 'idle', round: 0, used: [], swapUsed: [], lastTarget: null } };
}

// ───────────── 🍾 SPIN & TEMPTATION ─────────────
export const spinCard = (ng) => SPIN_CARDS.find((c) => c.id === ng?.cardId) || null;
export function spinGo(cg, players, mode = 'classic', rnd = Math.random, now = Date.now()) {
  const ng = cg.ng; const list = ids(players);
  if (ng?.id !== 'spin' || list.length < 2 || !SPIN_MODES.some((m) => m.id === mode)) return cg;
  const target = pick(list, rnd);
  const tail = pick(list.filter((x) => x !== target), rnd);
  let deck = SPIN_CARDS.filter((c) => c.modes.includes(mode) && !ng.used.includes(c.id));
  if (!deck.length) deck = SPIN_CARDS.filter((c) => c.modes.includes(mode));
  const card = pick(deck, rnd);
  const alt = card.undress && !consentOf(cg, target);
  const next = { ...ng, phase: 'card', round: ng.round + 1, mode, target, tail, sub: null, cardId: card.id, alt, double: ng.lastTarget === target, choice: null, result: null, until: 0, used: [...ng.used, card.id], lastTarget: target, spunAt: now };
  return log({ ...cg, ng: next }, `🍾 Μπουκάλα: κορυφή ${nm(players, target)} · ουρά ${nm(players, tail)} · ${card.t}`);
}
const performer = (ng) => ng.sub || ng.target;
export function spinChoice(cg, pid, choice, players = [], now = Date.now()) {
  const ng = cg.ng; if (ng?.id !== 'spin' || ng.phase !== 'card' || pid !== performer(ng)) return cg;
  const card = spinCard(ng); const s = st(cg, pid);
  if (choice === 'do') return { ...cg, ng: { ...ng, choice, phase: 'run', until: card?.secs ? now + card.secs * 1000 : 0 } };
  if (choice === 'token') {
    if (!E.canPayTokens(cg, pid, 1)) return cg; // το 1 Token μένει πάντα
    return log({ ...delta(cg, pid, { tokens: -1 }), ng: { ...ng, choice, phase: 'done', result: 'token' } }, `🪙 ${nm(players, pid)}: Token — ακυρώνει την κάρτα`);
  }
  if (choice === 'loot') {
    if (!card?.payLoot || (s.loot || 0) < 1) return cg;
    return log({ ...delta(cg, pid, { loot: -1 }), ng: { ...ng, choice, phase: 'done', result: 'loot' } }, `💰 ${nm(players, pid)}: πληρώνει 1 Λεία`);
  }
  if (choice === 'pass') {
    // ΠΑΣΟ −2 · 🚨 Συναγερμός Ουράς: η ουρά +1 Λεία, η κορυφή +1 Wanted
    let c = delta(cg, pid, { points: -NG_PASS, wanted: 1 });
    c = delta(c, ng.tail, { loot: 1 });
    return log({ ...c, ng: { ...ng, choice, phase: 'done', result: 'pass' } }, `⏭️ ${nm(players, pid)}: ΠΑΣΟ · 🚨 ${nm(players, ng.tail)} +1 Λεία`);
  }
  return cg;
}
// 🔄 ΑΝΤΑΛΛΑΓΗ (1 φορά ανά παίκτρια): η δεμένη δίνει τη θέση της σε άλλη· αν αντέξει, +2
export function spinSwap(cg, sub, players = []) {
  const ng = cg.ng; if (ng?.id !== 'spin' || !['card', 'run'].includes(ng.phase) || !sub || sub === ng.target || ng.swapUsed.includes(ng.target)) return cg;
  return log({ ...cg, ng: { ...ng, sub, swapUsed: [...ng.swapUsed, ng.target] } }, `🔄 ΑΝΤΑΛΛΑΓΗ: ${nm(players, ng.target)} → ${nm(players, sub)}`);
}
export function spinResult(cg, ok, players = []) {
  const ng = cg.ng; if (ng?.id !== 'spin' || !['card', 'run'].includes(ng.phase)) return cg;
  const card = spinCard(ng); const who = performer(ng);
  let c = cg;
  if (ok) {
    c = delta(c, who, card?.win || {});
    if (ng.sub) c = delta(c, ng.sub, { points: NG_SWAP_BONUS });
    if (ng.double && !ng.sub) c = delta(c, ng.target, { tokens: 1 }); // 🔥 Διπλό Γύρισμα: μόνη της → +1 Token
  } else c = delta(c, who, card?.lose || {});
  return log({ ...c, ng: { ...ng, phase: 'done', result: ok ? 'ok' : 'fail' } }, `🍾 ${nm(players, who)}: ${ok ? '✅ Πέτυχε' : '❌ Απέτυχε'} · ${card?.t || ''}`);
}

// ───────────── 🎭 Ο ΥΠΟΚΟΠΤΗΣ ΤΗΣ ΒΙΛΑΣ ─────────────
export const moleTrap = (id) => MOLE_TRAPS.find((t) => t.id === id) || null;
export const moleTrial = (ng) => TRIALS.find((t) => t.id === ng?.trialId) || null;
export function moleStart(cg, players, rnd = Math.random, now = Date.now()) {
  const ng = cg.ng; const list = ids(players);
  if (ng?.id !== 'mole' || list.length < 3) return cg;
  const mole = pick(list, rnd);
  const scene = pick(list.filter((x) => x !== mole), rnd);
  const trial = pick(TRIALS, rnd);
  const hasSecret = (cg.secrets || []).some((x) => x.pid !== scene);
  const pool = MOLE_TRAPS.filter((t) => (!t.undress || consentOf(cg, scene)) && (t.fx !== 'secret' || hasSecret));
  const a = pick(pool, rnd); const b = pick(pool.filter((t) => t.id !== a.id), rnd);
  const next = { ...ng, phase: 'scene', round: ng.round + 1, mole, scene, trialId: trial.id, offer: [a.id, b?.id].filter(Boolean), trap: null, trapAt: 0, secret: null, outcome: null, votes: [], result: null, startedAt: now };
  return log({ ...cg, ng: next }, `🎭 Υποκόπτης · γύρος ${next.round}: σκηνή για ${nm(players, scene)} · ${trial.title}`);
}
export function moleArm(cg, pid, trapId, rnd = Math.random, now = Date.now()) {
  const ng = cg.ng; if (ng?.id !== 'mole' || ng.phase !== 'scene' || pid !== ng.mole || ng.trap || !ng.offer.includes(trapId)) return cg;
  let secret = null;
  if (moleTrap(trapId)?.fx === 'secret') { const s = pick((cg.secrets || []).filter((x) => x.pid !== ng.scene), rnd); secret = s ? s.text : null; }
  return { ...cg, ng: { ...ng, trap: trapId, trapAt: now, secret } };
}
export function moleScene(cg, outcome, players = []) {
  const ng = cg.ng; if (ng?.id !== 'mole' || ng.phase !== 'scene' || !['ok', 'fail', 'pass'].includes(outcome)) return cg;
  const trial = moleTrial(ng); const fx = moleTrap(ng.trap)?.fx;
  let c = cg;
  if (outcome === 'ok') c = delta(c, ng.scene, trial?.win || {});
  if (outcome === 'fail') c = delta(c, ng.scene, trial?.lose || {});
  if (outcome === 'pass') c = delta(c, ng.scene, { points: fx === 'pass4' ? -NG_PASS * 2 : -NG_PASS });
  if (fx === 'loot1' && outcome === 'fail' && (st(c, ng.scene).loot || 0) > 0) c = delta(c, ng.scene, { loot: -1 });
  if (fx === 'steal' && outcome !== 'ok' && (st(c, ng.scene).loot || 0) > 0) { c = delta(c, ng.scene, { loot: -1 }); c = delta(c, ng.mole, { loot: 1 }); }
  return log({ ...c, ng: { ...ng, phase: 'vote', outcome } }, `🎭 Σκηνή: ${nm(players, ng.scene)} · ${outcome === 'ok' ? '✅' : outcome === 'fail' ? '❌' : '⏭️ ΠΑΣΟ'} · Ψηφοφορία: ποια είναι ο Υποκόπτης;`);
}
export function moleVote(cg, pid, who) {
  const ng = cg.ng; if (ng?.id !== 'mole' || ng.phase !== 'vote' || !cg.players?.[pid] || !cg.players?.[who]) return cg;
  return { ...cg, ng: { ...ng, votes: [...ng.votes.filter((v) => v.pid !== pid), { pid, who }] } };
}
export function moleTally(ng) {
  const n = {}; (ng?.votes || []).forEach((v) => { n[v.who] = (n[v.who] || 0) + 1; });
  const top = Math.max(0, ...Object.values(n));
  const leaders = Object.keys(n).filter((k) => n[k] === top);
  return { n, top, leaders };
}
export function moleReveal(cg, players = []) {
  const ng = cg.ng; if (ng?.id !== 'mole' || ng.phase !== 'vote') return cg;
  const { leaders, top } = moleTally(ng);
  let c = cg; let result;
  if (top > 0 && leaders.length > 1) { result = 'tie'; c = delta(c, ng.mole, { points: 1 }); }
  else if (top > 0 && leaders[0] === ng.mole) {
    result = 'found'; c = delta(c, ng.mole, { points: -2 });
    ng.votes.filter((v) => v.who === ng.mole && v.pid !== ng.mole).forEach((v) => { c = delta(c, v.pid, { points: 2 }); });
  } else { result = 'hidden'; c = delta(c, ng.mole, { points: 3, loot: 1, ...(ng.outcome !== 'ok' ? { tokens: 1 } : {}) }); }
  const txt = { tie: 'Ισοπαλία ψήφων — γλιτώνει (+1)', found: 'ΑΝΑΚΑΛΥΦΘΗΚΕ (−2) · όσες βρήκαν +2', hidden: 'ΔΕΝ ανακαλύφθηκε (+3, +1 Λεία)' }[result];
  return log({ ...c, ng: { ...ng, phase: 'reveal', result } }, `🎭 Υποκόπτης ήταν η ${nm(players, ng.mole)}: ${txt}`);
}

// ───────────── 🔗 Η ΑΛΥΣΙΔΑ ΤΗΣ ΕΚΘΕΣΗΣ ─────────────
export const chainRing = (ng) => CHAIN_RINGS[ng?.idx ?? -1] || null;
export function chainStart(cg, players, first = null, rnd = Math.random, now = Date.now()) {
  const ng = cg.ng; const list = ids(players);
  if (ng?.id !== 'chain' || list.length < 2) return cg;
  const holder = list.includes(first) ? first : pick(list, rnd);
  return log({ ...cg, ng: { ...ng, phase: 'ring', idx: 0, holder, partner: null, locked: false, doubleNext: false, until: 0, result: null, crown: null, startedAt: now } }, `🔗 Η Αλυσίδα ξεκινά: Κρίκος 1 · ${nm(players, holder)}`);
}
export const chainAlt = (cg, ng) => !!chainRing(ng)?.undress && !consentOf(cg, ng.holder);
export function chainChoice(cg, pid, choice, to = null, players = [], now = Date.now()) {
  const ng = cg.ng; if (ng?.id !== 'chain' || ng.phase !== 'ring' || pid !== ng.holder) return cg;
  const r = chainRing(ng);
  if (choice === 'do') return { ...cg, ng: { ...ng, phase: 'run', until: r?.secs ? now + r.secs * 1000 * (ng.doubleNext ? 2 : 1) : 0 } };
  if (choice === 'token') {
    if (!E.canPayTokens(cg, pid, 1) || !to || to === pid || !cg.players?.[to]) return cg;
    return log({ ...delta(cg, pid, { tokens: -1 }), ng: { ...ng, holder: to } }, `🪙 ${nm(players, pid)} στέλνει τον Κρίκο ${ng.idx + 1} στην ${nm(players, to)}`);
  }
  if (choice === 'pass') {
    const c = delta(cg, pid, { points: -NG_PASS, wanted: 1 });
    return log(advanceLocked({ ...c, ng: { ...ng, doubleNext: ng.idx === 4 } }), `⏭️ ${nm(players, pid)}: ΠΑΣΟ στον Κρίκο ${ng.idx + 1} (−2, +1 Wanted)`);
  }
  return cg;
}
function advanceLocked(cg) { // αποτυχία/ΠΑΣΟ: μένει «κλειδωμένη», ο επόμενος κρίκος πάει πάνω της
  const ng = cg.ng;
  if (ng.idx >= CHAIN_RINGS.length - 1) return { ...cg, ng: { ...ng, phase: 'end', result: 'none', until: 0 } };
  return { ...cg, ng: { ...ng, idx: ng.idx + 1, phase: 'ring', locked: true, until: 0 } };
}
export function chainResult(cg, ok, players = []) {
  const ng = cg.ng; if (ng?.id !== 'chain' || !['ring', 'run'].includes(ng.phase)) return cg;
  const r = chainRing(ng);
  if (r?.duo) return cg; // ο τελικός κρίκος κλείνει με chainFinal
  if (!ok) return log(advanceLocked({ ...cg, ng: { ...ng, doubleNext: false } }), `🔗 Κρίκος ${ng.idx + 1}: ❌ ${nm(players, ng.holder)} μένει κλειδωμένη`);
  const c = delta(cg, ng.holder, r?.win || {});
  // Κρίκος 9: διαλέγει ποια μπαίνει μαζί της (γαργάλημα στον 10)· Κρίκος 10: προχωρά στον τελικό με την ίδια συμπαίκτρια
  if (ng.idx === 9) return log({ ...c, ng: { ...ng, idx: 10, phase: 'ring', locked: false, doubleNext: false, until: 0 } }, `🔗 Κρίκος 10 ✅ · Ο Τελικός Κρίκος: ${nm(players, ng.holder)} & ${nm(players, ng.partner)}`);
  return log({ ...c, ng: { ...ng, phase: 'pick', doubleNext: false, until: 0 } }, `🔗 Κρίκος ${ng.idx + 1}: ✅ ${nm(players, ng.holder)}`);
}
export function chainPick(cg, pid, to, players = []) {
  const ng = cg.ng; if (ng?.id !== 'chain' || ng.phase !== 'pick' || (pid && pid !== ng.holder) || !to || !cg.players?.[to]) return cg;
  if (ng.idx === 8) { // μετά τον 9: η επιλεγμένη μπαίνει μαζί της· η ίδια μένει στη στάση για τον 10
    if (to === ng.holder) return cg;
    return log({ ...cg, ng: { ...ng, idx: 9, partner: to, phase: 'ring', locked: false } }, `🔗 Κρίκος 10 · ${nm(players, to)} γαργαλάει την ${nm(players, ng.holder)}`);
  }
  return log({ ...cg, ng: { ...ng, idx: ng.idx + 1, holder: to, phase: 'ring', locked: false } }, `🔗 Κρίκος ${ng.idx + 2} → ${nm(players, to)}`);
}
export function chainFinal(cg, winner, players = []) {
  const ng = cg.ng; if (ng?.id !== 'chain' || !chainRing(ng)?.duo || !['ring', 'run'].includes(ng.phase)) return cg;
  const ok = [ng.holder, ng.partner].includes(winner);
  const c = ok ? delta(cg, winner, CHAIN_RINGS[10].win) : cg;
  return log({ ...c, ng: { ...ng, phase: 'end', crown: ok ? winner : null, result: ok ? 'crown' : 'none', until: 0 } }, ok ? `👑 Στέμμα της Αλυσίδας: ${nm(players, winner)} (+6)` : '🔗 Η Αλυσίδα έκλεισε χωρίς Στέμμα');
}

// Κινητά → Tablet (μέσω mg.playerAction 'cg_ng')
export function applyNgAction(cg, pid, a = {}, players = [], now = Date.now()) {
  switch (a.op) {
    case 'consent': return setConsent(cg, pid, !!a.yes);
    case 'secret': return addSecret(cg, pid, a.text);
    case 'spin_choice': return spinChoice(cg, pid, a.choice, players, now);
    case 'mole_trap': return moleArm(cg, pid, a.trap, Math.random, now);
    case 'mole_vote': return moleVote(cg, pid, a.who);
    case 'chain_choice': return chainChoice(cg, pid, a.choice, a.to || null, players, now);
    case 'chain_pick': return chainPick(cg, pid, a.to, players);
    default: return cg;
  }
}
export const NG_OPS = ['consent', 'secret', 'spin_choice', 'mole_trap', 'mole_vote', 'chain_choice', 'chain_pick'];
