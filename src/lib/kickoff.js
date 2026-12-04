// 21.0.0 · «ΤΟ ΞΕΚΙΝΗΜΑ» — καθαρές συναρτήσεις (state.mg.cg.kick). Tablet = ο μόνος που αλλάζει το παιχνίδι·
// τα κινητά απαντούν/διαλέγουν μέσω /poll (kinds: kick, kicktgt, kickfree).
import * as E from './campaignEngine.js';
import { STAGE1_QUESTIONS, STAGE2_QUESTIONS, DUEL_CARDS, FINAL_CARD, FREE_CARD, KICK_ANSWER_SECS, KICK_REVEAL_MS, NAIL_HIDDEN } from '../data/modes/kickoffContent.js';

export const PICK_MS = 20_000; // η νικήτρια της κάρτας #03 διαλέγει στόχο
const shuffle = (arr, rng) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SHOES = ['shoeL', 'shoeR'];
const SOCKS = ['sockL', 'sockR'];
const piecesOf = (stage) => (stage === 1 ? SHOES : SOCKS);

export const kickActive = (cg) => !!cg?.kick && cg.kick.stage !== 'done';
export const kickQuestions = (stage) => (stage === 1 ? STAGE1_QUESTIONS : STAGE2_QUESTIONS);
// Πόσα παπούτσια (στάδιο 1) ή κάλτσες (στάδιο 2) φοράει ακόμη.
export function piecesLeft(cg, pid, stage) {
  const s = E.statsOf(cg, pid).state || {};
  return piecesOf(stage).filter((p) => s[p] === 'on').length;
}
export const totalLeft = (cg, stage) => (cg?.kick?.order || []).reduce((n, pid) => n + piecesLeft(cg, pid, stage), 0);

// Χρώμα νυχιών: η δήλωση στο κινητό (κατά το παιχνίδι) ή η φόρμα (/forms). «Δεν θέλω να πω» / κενό = κρυφό.
export function nailOf(cg, players = [], pid) {
  const v = E.statsOf(cg, pid).nail || players.find((p) => p.id === pid)?.nailColor || '';
  return String(v).trim();
}
export const nailHidden = (v) => !v || v === NAIL_HIDDEN || /δεν θέλω/i.test(v) || /^hidden$/i.test(v);

function nextQuestion(cg, now, rng) {
  const k = cg.kick;
  const order = k.order || [];
  const n = order.length;
  if (!n) return { ...cg, kick: { ...k, q: null } };
  let idx = -1;
  for (let step = 1; step <= n; step += 1) {
    const i = ((k.idx ?? -1) + step) % n;
    if (piecesLeft(cg, order[i], k.stage) > 0) { idx = i; break; }
  }
  if (idx < 0) return { ...cg, kick: { ...k, q: null } };
  const list = kickQuestions(k.stage);
  const usedKey = k.stage === 1 ? 'used1' : 'used2';
  let used = k[usedKey] || [];
  if (used.length >= list.length) used = [];
  const free = list.map((_, i) => i).filter((i) => !used.includes(i));
  const qn = free[Math.floor(rng() * free.length) % free.length];
  const pid = order[idx];
  const opp = order[(idx + 1) % n] === pid ? null : order[(idx + 1) % n];
  return { ...cg, kick: { ...k, idx, [usedKey]: [...used, qn], q: { n: qn, text: list[qn][0], ans: list[qn][1], pid, opp, at: now, until: now + KICK_ANSWER_SECS * 1000, choice: null, ok: null, done: false, piece: null } } };
}

// Έναρξη: σειρά παικτριών τυχαία · 1η ερώτηση Σταδίου 1.
export function startKick(cg, players = [], { now = Date.now(), rng = Math.random } = {}) {
  if (!cg || kickActive(cg)) return cg;
  // 21.1.0 · όποια έκλεισε στη φόρμα το «βγάλσιμο παπουτσιών & καλτσών» δεν μπαίνει στα Στάδια 1–2
  const order = shuffle(players.filter((p) => (cg.players || {})[p.id] && p.movieProfile?.shoesOffOk !== false).map((p) => p.id), rng);
  const out = { ...cg, kick: { at: now, stage: 1, order, idx: -1, used1: [], used2: [], q: null, ready2: false, s3: null, history: [] } };
  return E.logLine(nextQuestion(out, now, rng), '🚪 ΤΟ ΞΕΚΙΝΗΜΑ · Στάδιο 1: Παπούτσια ένα-ένα', now);
}

// Απάντηση (από κινητό ή από το Tablet). choice: 'T' | 'F' | null (έληξε ο χρόνος = λάθος).
export function answerKick(cg, choice, players = [], now = Date.now()) {
  const k = cg?.kick;
  const q = k?.q;
  if (!q || q.done) return cg;
  const ok = choice === q.ans;
  let out = cg;
  let piece = null;
  if (!ok) {
    piece = piecesOf(k.stage).find((p) => E.canRemove(E.statsOf(out, q.pid).state, p)) || null;
    if (piece) out = E.removePiece(out, q.pid, piece).cg;
  }
  const name = players.find((p) => p.id === q.pid)?.name || '—';
  const item = k.stage === 1 ? 'παπούτσι' : 'κάλτσα';
  out = { ...out, kick: { ...out.kick, q: { ...q, choice, ok, done: true, piece, resolvedAt: now }, history: [...(k.history || []), { stage: k.stage, pid: q.pid, ok, piece, at: now }].slice(-80) } };
  return E.logLine(out, ok ? `✅ ${name}: σωστό — περνά` : `❌ ${name}: ${choice ? 'λάθος' : 'δεν απάντησε'} — βγαίνει ${k.stage === 1 ? 'ένα' : 'μία'} ${item}`, now);
}

// Βήμα «σκηνοθέτη» (1/δευτερόλεπτο): απαντήσεις κινητών, λήξη χρόνου, επόμενη ερώτηση, πέρασμα σταδίων.
export function stepKick(cg, polls = {}, players = [], { now = Date.now(), rng = Math.random } = {}) {
  const k = cg?.kick;
  if (!k || k.stage === 'done') return cg;
  if (k.stage === 1 || k.stage === 2) {
    const q = k.q;
    if (q && !q.done) {
      const p = polls?.kick && Number(polls.kick.at) === Number(q.at) ? polls.kick.choice : null;
      if (p) return answerKick(cg, p, players, now);
      if (now > q.until + 1500) return answerKick(cg, null, players, now);
      return cg;
    }
    if (q && q.done && now - (q.resolvedAt || 0) < KICK_REVEAL_MS) return cg;
    if (k.stage === 1 && totalLeft(cg, 1) === 0) {
      if (k.ready2) return cg;
      return E.logLine({ ...cg, kick: { ...k, q: null, ready2: true } }, '👟 Βγήκαν όλα τα παπούτσια · ξεκλειδώνει το Στάδιο 2', now);
    }
    if (k.stage === 2 && totalLeft(cg, 2) === 0) {
      // Μόλις ολοκληρωθούν οι κάλτσες ανοίγει αυτόματα το Στάδιο 3.
      return E.logLine({ ...cg, kick: { ...k, stage: 3, q: null, s3: { openAt: now, round: 0, rounds: [], score: {} } } }, '⛓️ Στάδιο 3: Σύλληψη & Ανάκριση', now);
    }
    if (k.stage === 1 && k.ready2) return cg;
    return nextQuestion(cg, now, rng);
  }
  const s3 = k.s3;
  if (k.stage === 3 && s3?.pick && !s3.pick.target) {
    const t = polls?.kicktgt && Number(polls.kicktgt.at) === Number(s3.pick.at) ? polls.kicktgt.choice : (now > s3.pick.at + PICK_MS ? (s3.lastTarget === 'chair' ? 'hog' : 'chair') : null);
    if (t) return pickTarget(cg, t, players, now);
  }
  if (k.stage === 3 && s3?.free && !s3.freed) {
    const f = polls?.kickfree && Number(polls.kickfree.at) === Number(s3.free.at) ? polls.kickfree.choice : null;
    if (f) return freeOne(cg, f, players, now);
  }
  return cg;
}

// Το Tablet ξεκλειδώνει το Στάδιο 2 μόνο όταν ο μετρητής παπουτσιών δείχνει 0 σε όλες.
export function startStage2(cg, { now = Date.now(), rng = Math.random } = {}) {
  const k = cg?.kick;
  if (!k || k.stage !== 1 || totalLeft(cg, 1) > 0) return cg;
  return E.logLine(nextQuestion({ ...cg, kick: { ...k, stage: 2, idx: -1, q: null, ready2: false } }, now, rng), '🧦 Στάδιο 2: Κάλτσες μία-μία', now);
}

// ---------------- Στάδιο 3 ----------------
const BOUND = { chair: { hands: 'chair', feet: 'tied' }, hogtie: { hands: 'hogtie', feet: 'tied' } };
function bind(cg, pid, how, mask) { return E.setState(cg, pid, { release: true, ...BOUND[how], mask: !!mask }); }
// Ποιο δέσιμο έχει τώρα η καθεμία (καρέκλα/hogtie) — με ίδια νύχια: και οι δύο με τον ίδιο τρόπο.
export function bindingOf(s3, which) {
  if (!s3) return null;
  if (s3.nails === 'same') return s3.mode || null;
  if (s3.nails === 'diff') return which === 'chair' ? 'chair' : 'hogtie';
  return null;
}
function applyBinding(cg) {
  const s3 = cg.kick.s3;
  let out = cg;
  for (const which of ['chair', 'hog']) {
    const how = bindingOf(s3, which);
    if (how && s3[which] && s3.freed !== which) out = bind(out, s3[which], how, s3.mask);
  }
  return out;
}
// Η διοργανώτρια ορίζει: Δεμένη Α (καρέκλα), Δεμένη Β (hogtie), Μονομάχοι Α & Β.
export function setupStage3(cg, { chair, hog, a, b } = {}, players = [], now = Date.now()) {
  const k = cg?.kick;
  if (!k || k.stage !== 3) return cg;
  const ids = [chair, hog, a, b];
  if (ids.some((x) => !x) || new Set(ids).size !== 4) return cg;
  const na = nailOf(cg, players, chair);
  const nb = nailOf(cg, players, hog);
  const nails = nailHidden(na) || nailHidden(nb) ? 'check' : (na.toLowerCase() === nb.toLowerCase() ? 'same' : 'diff');
  const out = { ...cg, kick: { ...k, s3: { ...k.s3, chair, hog, a, b, nails, mode: null, mask: false, setAt: now, round: 0, rounds: [], score: { [a]: 0, [b]: 0 } } } };
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  return E.logLine(applyBinding(out), `⛓️ Σύλληψη: ${nameOf(chair)} & ${nameOf(hog)} · 1v1: ${nameOf(a)} εναντίον ${nameOf(b)}`, now);
}
// Όταν κάποια έχει κρυφά νύχια: η διοργανώτρια ελέγχει και δηλώνει «ίδια» ή «διαφορετικά».
export function setNails(cg, nails) {
  const s3 = cg?.kick?.s3;
  if (!s3 || !['same', 'diff'].includes(nails)) return cg;
  return applyBinding({ ...cg, kick: { ...cg.kick, s3: { ...s3, nails, mode: nails === 'same' ? s3.mode : null } } });
}
// Ίδια νύχια: η διοργανώτρια επιλέγει αν και οι δύο θα είναι σε καρέκλα ή σε hogtie.
export function setSameMode(cg, mode) {
  const s3 = cg?.kick?.s3;
  if (!s3 || s3.nails !== 'same' || !['chair', 'hogtie'].includes(mode)) return cg;
  return applyBinding({ ...cg, kick: { ...cg.kick, s3: { ...s3, mode } } });
}
export function toggleMask(cg) {
  const s3 = cg?.kick?.s3;
  if (!s3) return cg;
  return applyBinding({ ...cg, kick: { ...cg.kick, s3: { ...s3, mask: !s3.mask } } });
}
export const stage3Ready = (s3) => !!(s3?.chair && s3?.hog && s3?.a && s3?.b && (s3.nails === 'diff' || (s3.nails === 'same' && s3.mode)));
export const currentCard = (s3) => (!s3 ? null : (s3.round || 0) < DUEL_CARDS.length ? DUEL_CARDS[s3.round || 0] : FINAL_CARD);

function startTickle(s3, loser, target, card, now) {
  return { ...s3, tickle: { pid: loser, target, at: now, until: now + card.tickle * 1000, card: card.id }, lastTarget: target };
}
// Η διοργανώτρια καταχωρεί τη νικήτρια του γύρου. target: 'chair' | 'hog' (ποια δεμένη δέχεται το γαργάλημα).
export function recordRound(cg, winner, target, players = [], now = Date.now()) {
  const k = cg?.kick;
  const s3 = k?.s3;
  if (!stage3Ready(s3) || ![s3.a, s3.b].includes(winner) || s3.finalWinner || s3.pick) return cg;
  const card = currentCard(s3);
  const loser = winner === s3.a ? s3.b : s3.a;
  let out = E.applyDelta(cg, winner, card.win || {});
  if (card.lose && Object.keys(card.lose).length) out = E.applyDelta(out, loser, card.lose);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  let ns = { ...s3, round: (s3.round || 0) + 1, rounds: [...(s3.rounds || []), { card: card.id, winner, loser, at: now }], score: { ...(s3.score || {}), [winner]: ((s3.score || {})[winner] || 0) + 1 } };
  if (card.id === 'final') {
    ns = { ...ns, finalWinner: winner, finalLoser: loser, free: { at: now, pid: winner }, tickle: null };
    out = { ...out, kick: { ...out.kick, s3: ns } };
    return E.logLine(out, `🏆 Τελική μάχη: νικήτρια η ${nameOf(winner)} (+5) · διαλέγει ποια θα λύσει`, now);
  }
  if (card.target === 'pick') ns = { ...ns, pick: { at: now, pid: winner, loser, card: card.id, target: null }, tickle: null };
  else ns = startTickle(ns, loser, target === 'hog' ? 'hog' : 'chair', card, now);
  out = { ...out, kick: { ...out.kick, s3: ns } };
  return E.logLine(out, `⚔️ ${card.name}: κέρδισε η ${nameOf(winner)} · η ${nameOf(loser)} γαργαλάει`, now);
}
// Κάρτα #03: η νικήτρια του γύρου διαλέγει ποια δεμένη θα δεχτεί το γαργάλημα.
export function pickTarget(cg, target, players = [], now = Date.now()) {
  const s3 = cg?.kick?.s3;
  if (!s3?.pick || s3.pick.target || !['chair', 'hog'].includes(target)) return cg;
  const card = DUEL_CARDS.find((c) => c.id === s3.pick.card) || DUEL_CARDS[2];
  const ns = startTickle({ ...s3, pick: { ...s3.pick, target } }, s3.pick.loser, target, card, now);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  return E.logLine({ ...cg, kick: { ...cg.kick, s3: { ...ns, pick: null } } }, `🎯 Στόχος γαργαλήματος: ${nameOf(s3[target])}`, now);
}
// Η νικήτρια της τελικής μάχης λύνει τη μία (+2 πόντοι συμμαχίας)· η ηττημένη κάνει τον τελευταίο γύρο γαργαλήματος στην άλλη.
export function freeOne(cg, which, players = [], now = Date.now()) {
  const s3 = cg?.kick?.s3;
  if (!s3?.free || s3.freed || !['chair', 'hog'].includes(which)) return cg;
  let out = E.releaseAll(cg, s3[which]);
  out = E.applyDelta(out, s3.finalWinner, { points: FREE_CARD.bonus });
  const other = which === 'chair' ? 'hog' : 'chair';
  const ns = startTickle({ ...s3, freed: which, freedAt: now }, s3.finalLoser, other, FINAL_CARD, now);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  out = { ...out, kick: { ...out.kick, s3: ns } };
  return E.logLine(out, `🔓 Η ${nameOf(s3.finalWinner)} έλυσε την ${nameOf(s3[which])} (+${FREE_CARD.bonus})`, now);
}
// «Λύσιμο με Συμφωνία» (προαιρετικό): η λυμένη δίνει 1 Token ή 2 Λεία στη νικήτρια → σύμμαχοι για την επόμενη πράξη.
export function lockDeal(cg, kind, players = [], now = Date.now()) {
  const s3 = cg?.kick?.s3;
  if (!s3?.freed || s3.deal || !['token', 'loot'].includes(kind)) return cg;
  const from = s3[s3.freed];
  const to = s3.finalWinner;
  const st = E.statsOf(cg, from);
  if (kind === 'token' && st.tokens < 1) return cg;
  if (kind === 'loot' && st.loot < 2) return cg;
  const delta = kind === 'token' ? { tokens: 1 } : { loot: 2 };
  let out = E.applyDelta(cg, from, kind === 'token' ? { tokens: -1 } : { loot: -2 });
  out = E.applyDelta(out, to, delta, { undoable: false });
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  out = { ...out, kick: { ...out.kick, s3: { ...s3, deal: kind, ally: { a: from, b: to, at: now } } }, allies: [...(cg.allies || []), { a: from, b: to, at: now, why: 'Λύσιμο με Συμφωνία' }] };
  return E.logLine(out, `🤝 Συμφωνία: η ${nameOf(from)} έδωσε ${kind === 'token' ? '1 Token' : '2 Λεία'} στην ${nameOf(to)} — σύμμαχοι`, now);
}
// «Κλείσιμο Φάσης Εκκίνησης»: λύνονται όλα τα δεσίματα και περνάμε στην Ήπειρο 2.
export function closeKick(cg, now = Date.now()) {
  const k = cg?.kick;
  if (!k) return cg;
  let out = cg;
  const s3 = k.s3;
  for (const which of ['chair', 'hog']) if (s3?.[which]) out = E.releaseAll(out, s3[which]);
  out = { ...out, kick: { ...out.kick, stage: 'done', q: null, doneAt: now, s3: s3 ? { ...s3, tickle: null, pick: null } : s3 } };
  return E.logLine(out, '🚪 Τέλος ξεκινήματος · όλα τα δεσίματα λύθηκαν', now);
}
export const tickleLeft = (s3, now = Date.now()) => (s3?.tickle ? Math.max(0, Math.ceil((s3.tickle.until - now) / 1000)) : 0);
