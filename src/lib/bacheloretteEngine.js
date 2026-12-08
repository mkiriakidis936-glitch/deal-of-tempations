// DEAL OF TEMPTATION — BACHELORETTE EDITION (24.0.0) · καθαρές συναρτήσεις πάνω στην Ταινία (state.mg.cg.bach).
// ΠΡΟΣΘΗΚΗ: όλα ζουν στο cg.bach· οι πόντοι/Λεία/Tokens περνούν από το ίδιο applyDelta της Ταινίας.
// Χωρίς cg.bach η Ταινία παίζει ακριβώς όπως πριν. Χωρίς browser — Tablet, TV, κινητό, tests.
// Κανόνας του server: τα αντικείμενα συγχωνεύονται, άρα ό,τι «σβήνει» γράφεται ρητά ως null και κάθε νέα σκηνή έχει νέο `at`.
import * as E from './campaignEngine.js';
import {
  DEFAULT_MISSIONS_TARGET, PASS_POINTS, STAGE1, STAGE2, STAGE3, GAMES, BRIDE_CARDS, DILEMMAS, DILEMMA_SCORE, NIGHT_SCENES, NIGHT_SCORE,
  ALL_TRIALS, TRIAL_SCORE, KARAOKE, KARAOKE_SCORE, OATHS, GROOM_OR_EX, GROOM_OR_EX_BIND, HUNT, COPS, BOUQUET_PRIZES, KUMPARA_TITLE, colorHex,
} from '../data/bachelorette.js';

export const isBach = (cg) => !!cg?.bach?.v;
export const bachOf = (cg) => cg?.bach || null;
export const isBride = (cg, pid) => !!pid && cg?.bach?.brideId === pid;
export const isKumparaNight = (cg, pid) => !!pid && cg?.bach?.kumparaNight === pid;
const now0 = () => Date.now();
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || 'Παίκτρια';
const up = (cg, patch) => ({ ...cg, bach: { ...cg.bach, ...patch } });

// ---------- Δημιουργία ----------
// cfg: { brideId, kumparaId?, brideName?, groomName?, weddingDate?, color?, missionsTarget?, groupId?, limits?, secrets? }
export function initBach(cg, players = [], cfg = {}) {
  const bride = players.find((p) => p.id === cfg.brideId);
  const bach = {
    v: 1,
    brideId: bride ? bride.id : null,
    kumparaId: cfg.kumparaId || null, // η κουμπάρα που έκλεισε τη βραδιά (Δρόμος Β)
    kumparaNight: null, // ο τίτλος «Κουμπάρα της βραδιάς» (Στάδιο 3)
    brideName: String(cfg.brideName || bride?.name || '').slice(0, 60),
    groomName: String(cfg.groomName || '').slice(0, 60),
    weddingDate: typeof cfg.weddingDate === 'string' ? cfg.weddingDate.slice(0, 10) : '',
    color: colorHex(cfg.color),
    groupId: cfg.groupId || null,
    missions: { done: 0, target: clampInt(cfg.missionsTarget, 1, 30, DEFAULT_MISSIONS_TARGET) },
    vetoUsed: false,
    immunity: null, // { round } όταν παίζει η «Ασυλία Νύφης»
    limits: sanitizeLimits(cfg.limits, players),
    secrets: sanitizeSecrets(cfg.secrets, players),
    live: null,
    kick: { stage: 0, q: null, used1: [], used2: [], duel: null, at: 0 },
    hunt: null,
    cops: null,
    bouquet: null,
    finale: { queenAt: null, sparklersAt: null, crownAt: null, savedAt: null },
    used: { groom: [], oath: [], dilemma: [], scene: [], karaoke: [], card: [] },
    book: [],
    evSeen: 0,
    startedAt: now0(),
  };
  let out = { ...cg, bach };
  out = E.logLine(out, `👰 Bachelorette ενεργό${bach.brideName ? ` · Νύφη: ${bach.brideName}` : ''}`);
  return bookAdd(out, '👰', `Ξεκίνησε το Bachelorette${bach.brideName ? ` της ${bach.brideName}` : ''}.`);
}
function clampInt(v, lo, hi, d) { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; }
function sanitizeLimits(limits = {}, players = []) {
  const out = {};
  for (const p of players) {
    const l = limits?.[p.id];
    if (!l || typeof l !== 'object') continue;
    out[p.id] = {
      no: Array.isArray(l.no) ? l.no.filter((x) => typeof x === 'string').slice(0, 30) : [],
      text: String(l.text || '').slice(0, 500),
      tickle: clampInt(l.tickle, 0, 4, 2),
      foot: clampInt(l.foot, 1, 5, 3),
      noAlcohol: !!l.noAlcohol,
      relation: String(l.relation || '').slice(0, 40),
      nail: String(l.nail || '').slice(0, 30),
      look: String(l.look || '').slice(0, 200),
    };
  }
  return out;
}
function sanitizeSecrets(list = [], players = []) {
  return (Array.isArray(list) ? list : []).filter((s) => s && typeof s.text === 'string' && s.text.trim()).slice(0, 60).map((s, i) => ({
    id: String(s.id || `s${i + 1}`),
    text: s.text.trim().slice(0, 400),
    by: players.some((p) => p.id === s.by) ? s.by : null,
    byName: String(s.byName || '').slice(0, 60),
    used: false,
  }));
}

// ---------- Όρια ----------
export const limitsOf = (cg, pid) => cg?.bach?.limits?.[pid] || { no: [], text: '', tickle: 2, foot: 3, noAlcohol: false };
// Μπορεί η παίκτρια να μπει σε κάτι που «χρειάζεται» needs; (π.χ. ['hogtie','q18'])
export function allowedFor(cg, pid, needs = []) {
  const l = limitsOf(cg, pid);
  if (needs.some((n) => l.no.includes(n))) return false;
  if (l.tickle === 0 && needs.some((n) => n.startsWith('tickle'))) return false;
  return true;
}
export const blockedBy = (cg, pid, needs = []) => needs.filter((n) => limitsOf(cg, pid).no.includes(n) || (n.startsWith('tickle') && limitsOf(cg, pid).tickle === 0));
export const eligible = (cg, players = [], needs = []) => players.filter((p) => allowedFor(cg, p.id, needs));

// ---------- Βιβλίο της Νύφης & μετρητής ----------
export function bookAdd(cg, icon, text, t = now0()) {
  if (!isBach(cg)) return cg;
  return up(cg, { book: [...(cg.bach.book || []), { t, icon, text: String(text).slice(0, 300) }].slice(-150) });
}
export function addMission(cg, n = 1) {
  if (!isBach(cg)) return cg;
  const m = cg.bach.missions || { done: 0, target: DEFAULT_MISSIONS_TARGET };
  const done = Math.max(0, Math.min(99, m.done + n));
  let out = up(cg, { missions: { ...m, done } });
  if (n > 0) out = E.logLine(out, `👑 Αποστολές Νύφης: ${done}/${m.target}`);
  return out;
}
export const setMissionTarget = (cg, target) => up(cg, { missions: { ...cg.bach.missions, target: clampInt(target, 1, 30, DEFAULT_MISSIONS_TARGET) } });
export const missionsText = (cg) => `${cg?.bach?.missions?.done || 0}/${cg?.bach?.missions?.target || DEFAULT_MISSIONS_TARGET}`;

// Αντίστροφη μέτρηση γάμου (σε ημέρες, ώρα Ελλάδας ≈ τοπική)
export function daysToWedding(cg, now = now0()) {
  const d = cg?.bach?.weddingDate;
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const [y, m, day] = d.split('-').map(Number);
  const target = new Date(y, m - 1, day).getTime();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  return Math.round((target - today.getTime()) / 86400000);
}

// ---------- Ζωντανή σκηνή (μία τη φορά) ----------
// live: { id, at, kind, ref, pid, exec, title, text, icon, secs, until, frozenLeft, ok, no, vote, data, outcome }
export function startLive(cg, live, now = now0()) {
  if (!isBach(cg)) return cg;
  const secs = Number(live.secs) || 0;
  const l = {
    id: live.id || live.kind, at: now, kind: live.kind, ref: live.ref || null, pid: live.pid || null, exec: live.exec || null,
    title: String(live.title || ''), text: String(live.text || ''), icon: live.icon || '👰',
    secs, until: secs ? now + secs * 1000 : null, frozenLeft: null,
    ok: live.ok || null, no: live.no || { points: -PASS_POINTS }, mission: !!live.mission,
    vote: live.vote || null, data: live.data || null, outcome: null, doneAt: null,
  };
  return up(cg, { live: l });
}
export const liveSecondsLeft = (cg, now = now0()) => {
  const l = cg?.bach?.live;
  if (!l || l.outcome) return 0;
  if (l.frozenLeft != null) return l.frozenLeft;
  return l.until ? Math.max(0, Math.ceil((l.until - now) / 1000)) : 0;
};
export function freezeLive(cg, on, now = now0()) {
  const l = cg?.bach?.live;
  if (!l || l.outcome || !l.secs) return cg;
  if (on && l.frozenLeft == null) return up(cg, { live: { ...l, frozenLeft: liveSecondsLeft(cg, now), until: null } });
  if (!on && l.frozenLeft != null) return up(cg, { live: { ...l, until: now + l.frozenLeft * 1000, frozenLeft: null } });
  return cg;
}
// outcome: ok | no | pass | stop | veto | cancel
export function resolveLive(cg, outcome, { players = [], now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.outcome) return cg;
  let out = cg;
  const who = l.pid;
  const label = l.title || 'Σκηνή';
  if (outcome === 'ok' && who && l.ok) out = E.applyDelta(out, who, l.ok);
  if (outcome === 'no' && who && l.no) out = E.applyDelta(out, who, l.no, { penalty: true });
  if (outcome === 'pass' && who) out = E.applyDelta(out, who, { points: -PASS_POINTS }, { penalty: true });
  if (outcome === 'ok' && l.mission && isBride(out, who)) out = addMission(out, 1);
  const txt = { ok: '✅', no: '❌', pass: `⏭ ΠΑΣΟ −${PASS_POINTS}`, stop: '🛑 ΣΤΟΠ', veto: '🔄 Βέτο Νύφης', cancel: '✖ Ακύρωση' }[outcome] || outcome;
  out = up(out, { live: { ...out.bach.live, outcome, doneAt: now, frozenLeft: null } });
  out = E.logLine(out, `👰 ${l.icon} ${label}${who ? ` · ${nameIn(players, who)}` : ''}: ${txt}`);
  if (outcome === 'ok' || outcome === 'no') out = bookAdd(out, l.icon, `${label}${who ? ` — ${nameIn(players, who)}` : ''}: ${outcome === 'ok' ? 'τα κατάφερε' : 'δεν τα κατάφερε'}`);
  return out;
}
export const clearLive = (cg) => (isBach(cg) ? up(cg, { live: null }) : cg);

// ---------- Ασφάλεια: ΠΑΣΟ (−2), Βέτο νύφης, ΣΤΟΠ ----------
export function passPlayer(cg, pid, { players = [], now = now0() } = {}) {
  if (!isBach(cg) || !pid) return cg;
  const l = cg.bach.live;
  if (l && !l.outcome && l.pid === pid) return resolveLive(cg, 'pass', { players, now });
  let out = E.applyDelta(cg, pid, { points: -PASS_POINTS }, { penalty: true });
  out = E.logLine(out, `⏭ ΠΑΣΟ · ${nameIn(players, pid)} (−${PASS_POINTS})`);
  return out;
}
export function useVeto(cg, { players = [], now = now0() } = {}) {
  if (!isBach(cg) || cg.bach.vetoUsed) return { cg, ok: false };
  const l = cg.bach.live;
  let out = up(cg, { vetoUsed: true, vetoAt: now });
  if (l && !l.outcome) out = resolveLive(out, 'veto', { players, now });
  out = E.logLine(out, '🔄 Η Νύφη χρησιμοποίησε το Βέτο (1/1)');
  out = bookAdd(out, '🔄', `Η νύφη χρησιμοποίησε το Βέτο${l?.title ? ` στο «${l.title}»` : ''}.`);
  return { cg: out, ok: true };
}
export const stopLive = (cg, opts) => resolveLive(cg, 'stop', opts);

// ---------- Στιγμή της Νύφης ----------
// Διαλέγει κάτι για ΤΗ ΝΥΦΗ που σέβεται τα όριά της: κάρτα νύφης, δίλημμα ή σκηνή.
export function brideMomentPick(cg, rng = Math.random) {
  if (!isBach(cg) || !cg.bach.brideId) return null;
  const pid = cg.bach.brideId;
  const pool = [
    ...BRIDE_CARDS.filter((c) => c.target === 'bride' && !c.cancels && !c.immunity && allowedFor(cg, pid, c.needs || [])).map((c) => ({ type: 'card', id: c.id })),
    ...DILEMMAS.filter((d) => allowedFor(cg, pid, d.needs) && !(cg.bach.used?.dilemma || []).includes(d.id)).slice(0, 6).map((d) => ({ type: 'dilemma', id: d.id })),
    ...ALL_TRIALS.filter((t) => t.needs.length && allowedFor(cg, pid, t.needs)).slice(0, 6).map((t) => ({ type: 'trial', id: t.id })),
  ];
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}

// ---------- Κάρτες Νύφης ----------
export function playBrideCard(cg, cardId, { target = null, players = [], now = now0() } = {}) {
  const c = BRIDE_CARDS.find((x) => x.id === cardId);
  if (!isBach(cg) || !c) return cg;
  let out = up(cg, { used: { ...cg.bach.used, card: [...(cg.bach.used?.card || []), cardId] } });
  if (c.cancels) {
    const l = out.bach.live;
    if (l && !l.outcome) out = resolveLive(out, 'veto', { players, now });
    return E.logLine(out, '🔄 Κάρτα Νύφης: Βέτο / Αλλαγή Κάρτας');
  }
  if (c.immunity) {
    out = up(out, { immunity: { at: now, act: out.act || 0 } });
    out = E.logLine(out, '🛡️ Ασυλία Νύφης για τον τρέχοντα γύρο');
    return bookAdd(out, '🛡️', 'Η νύφη πήρε Ασυλία για έναν γύρο.');
  }
  const pid = c.target === 'bride' ? out.bach.brideId : target;
  return startLive(out, { id: `card_${c.id}`, kind: 'card', ref: c.id, pid, exec: out.bach.brideId, title: c.title, text: c.text, icon: c.icon, secs: c.secs || 0, ok: c.ok, no: c.no, mission: !!c.mission }, now);
}
export const immunityActive = (cg) => !!cg?.bach?.immunity && cg.bach.immunity.act === (cg.act || 0);

// ---------- Διλήμματα, Σκηνές, Δοκιμασίες, Karaoke ----------
const markUsed = (cg, key, id) => up(cg, { used: { ...cg.bach.used, [key]: [...new Set([...(cg.bach.used?.[key] || []), id])] } });
export function startDilemma(cg, id, pid, now = now0()) {
  const d = DILEMMAS.find((x) => x.id === id);
  if (!d || !pid) return cg;
  return startLive(markUsed(cg, 'dilemma', id), { id: `dil_${id}`, kind: 'dilemma', ref: id, pid, title: d.title, text: d.text, icon: '🔥', ok: DILEMMA_SCORE.ok, no: DILEMMA_SCORE.no, mission: true }, now);
}
export function startScene(cg, id, pid, now = now0()) {
  const s = NIGHT_SCENES.find((x) => x.id === id);
  if (!s) return cg;
  if (s.queen) return crownQueen(cg, { now });
  return startLive(markUsed(cg, 'scene', id), { id: `scn_${id}`, kind: 'scene', ref: id, pid, title: s.title, text: s.text, icon: s.icon, secs: s.secs, ok: NIGHT_SCORE.ok, no: NIGHT_SCORE.no, mission: true }, now);
}
export function startTrialB(cg, id, pid, { exec = null, now = now0() } = {}) {
  const t = ALL_TRIALS.find((x) => x.id === id);
  if (!t || !pid) return cg;
  let out = cg;
  if (t.piece) {
    // Βγάλσιμο παπουτσιού/κάλτσας: ίδιο μητρώο κατάστασης με την Ταινία (παπούτσια πριν από κάλτσες).
    const piece = E.nextPiece(E.statsOf(out, pid).state);
    if (piece) out = E.removePiece(out, pid, piece).cg;
  }
  return startLive(out, { id: `tr_${id}`, kind: 'trial', ref: id, pid, exec, title: t.title, text: TRIAL_TEXT(t), icon: t.icon, secs: t.secs, ok: TRIAL_SCORE.ok, no: TRIAL_SCORE.no, mission: true }, now);
}
const TRIAL_TEXT = (t) => `${t.title}. Πάντα εντός ορίων — ΣΤΟΠ = άμεση λύση/διακοπή, ΠΑΣΟ = −${PASS_POINTS}.`;
export function startKaraoke(cg, id, pid, now = now0()) {
  const k = KARAOKE.find((x) => x.id === id);
  if (!k || !pid) return cg;
  return startLive(markUsed(cg, 'karaoke', id), { id: `kar_${id}`, kind: 'karaoke', ref: id, pid, title: k.title, text: k.text, icon: k.icon, secs: k.secs, ok: KARAOKE_SCORE.ok, no: KARAOKE_SCORE.no, mission: true }, now);
}

// ---------- ΤΟ ΞΕΚΙΝΗΜΑ (3 στάδια) ----------
export function kickStart(cg, stage, now = now0()) {
  if (!isBach(cg)) return cg;
  const k = cg.bach.kick || {};
  let out = up(cg, { kick: { ...k, stage, q: null, duel: stage === 3 ? { a: null, b: null, rounds: [], winner: null, at: now } : k.duel || null, at: now } });
  const st = stage === 1 ? STAGE1 : stage === 2 ? STAGE2 : stage === 3 ? STAGE3 : null;
  if (st) out = E.logLine(out, `🚪 ${st.title}`);
  return out;
}
// Στάδιο 1: ερώτηση Σ/Λ σε μία παίκτρια. Στάδιο 2: ερώτηση στη νύφη.
export function kickAsk(cg, { pid = null, index = null, rng = Math.random, now = now0() } = {}) {
  if (!isBach(cg)) return cg;
  const k = cg.bach.kick;
  if (k.stage !== 1 && k.stage !== 2) return cg;
  const list = k.stage === 1 ? STAGE1.questions : STAGE2.questions;
  const used = k.stage === 1 ? k.used1 || [] : k.used2 || [];
  const free = list.map((_, i) => i).filter((i) => !used.includes(i));
  const i = index != null ? index : free.length ? free[Math.floor(rng() * free.length)] : Math.floor(rng() * list.length);
  const who = k.stage === 2 ? cg.bach.brideId : pid;
  if (!who) return cg;
  const q = k.stage === 1 ? { text: list[i].q, ans: list[i].ans, note: list[i].note || '' } : { text: list[i], ans: null, note: 'Κρίνει η παρέα' };
  return up(cg, { kick: { ...k, q: { at: now, i, pid: who, ...q, done: false, correct: null }, [k.stage === 1 ? 'used1' : 'used2']: [...used, i] } });
}
// correct: true/false · pass: ΠΑΣΟ (−2 και βγαίνει το κομμάτι)
export function kickAnswer(cg, correct, { pass = false, players = [] } = {}) {
  if (!isBach(cg)) return cg;
  const k = cg.bach.kick;
  const q = k.q;
  if (!q || q.done) return cg;
  let out = cg;
  const pid = q.pid;
  if (correct && !pass) {
    out = E.applyDelta(out, pid, k.stage === 1 ? STAGE1.win : STAGE2.win);
    if (k.stage === 2) out = addMission(out, 1);
  } else {
    if (pass) out = E.applyDelta(out, pid, { points: -PASS_POINTS }, { penalty: true });
    // Στάδιο 1 = παπούτσι · Στάδιο 2 = κάλτσα (ό,τι φοριέται ακόμη, με τη σειρά της Ταινίας)
    const st = E.statsOf(out, pid).state;
    const piece = k.stage === 1 ? ['shoeL', 'shoeR'].find((p) => st[p] === 'on') : ['sockL', 'sockR'].find((p) => st[p] === 'on');
    if (piece) out = E.setState(out, pid, { [piece]: 'off' });
  }
  out = up(out, { kick: { ...out.bach.kick, q: { ...q, done: true, correct: !!correct && !pass } } });
  out = E.logLine(out, `🚪 Στάδιο ${k.stage} · ${nameIn(players, pid)}: ${correct && !pass ? '✅ σωστά (+2)' : pass ? `⏭ ΠΑΣΟ (−${PASS_POINTS}) & ${k.stage === 1 ? 'παπούτσι' : 'κάλτσα'}` : `❌ ${k.stage === 1 ? 'βγάζει παπούτσι' : 'βγάζει κάλτσα'}`}`);
  return out;
}
export function kickDuel(cg, a, b, now = now0()) {
  if (!isBach(cg) || !a || !b || a === b) return cg;
  return up(cg, { kick: { ...cg.bach.kick, stage: 3, duel: { a, b, rounds: [], winner: null, at: now } } });
}
export function kickDuelRound(cg, roundId, winnerPid) {
  const d = cg?.bach?.kick?.duel;
  if (!d || d.winner || ![d.a, d.b].includes(winnerPid)) return cg;
  return up(cg, { kick: { ...cg.bach.kick, duel: { ...d, rounds: [...(d.rounds || []), { id: roundId, w: winnerPid }] } } });
}
export const duelScore = (d) => ({ a: (d?.rounds || []).filter((r) => r.w === d.a).length, b: (d?.rounds || []).filter((r) => r.w === d.b).length });
// Η νικήτρια λύνει τη νύφη και γίνεται «Κουμπάρα της βραδιάς» (+2).
export function kickCrownKumpara(cg, pid, { players = [], now = now0() } = {}) {
  if (!isBach(cg) || !pid) return cg;
  let out = E.applyDelta(cg, pid, STAGE3.win);
  if (out.bach.brideId) out = E.releaseAll(out, out.bach.brideId);
  out = up(out, { kumparaNight: pid, kick: { ...out.bach.kick, stage: 'done', q: null, duel: { ...(out.bach.kick.duel || {}), winner: pid }, doneAt: now } });
  out = E.logLine(out, `💐 ${nameIn(players, pid)} έλυσε τη νύφη · ${KUMPARA_TITLE} (+2)`);
  return bookAdd(out, '💐', `${nameIn(players, pid)} έγινε «${KUMPARA_TITLE}».`);
}
export const kickFinish = (cg, now = now0()) => (isBach(cg) ? up(cg, { kick: { ...cg.bach.kick, stage: 'done', q: null, doneAt: now } }) : cg);

// ---------- Τα 5 παιχνίδια ----------
// 1 · Ποια το είπε;  — ψηφοφορία από τα κινητά (polls.bach) με αυτόματη βαθμολογία.
export function startWhoSaid(cg, secretId, now = now0()) {
  if (!isBach(cg)) return cg;
  const s = (cg.bach.secrets || []).find((x) => x.id === secretId) || (cg.bach.secrets || []).find((x) => !x.used);
  if (!s) return cg;
  const secrets = cg.bach.secrets.map((x) => (x.id === s.id ? { ...x, used: true } : x));
  const g = GAMES[0];
  const out = up(cg, { secrets });
  return startLive(out, { id: `who_${s.id}`, kind: 'game', ref: 'who_said', title: g.title, text: s.text, icon: g.icon,
    vote: { at: now, kind: 'who', open: true, exclude: s.by ? [s.by] : [] }, data: { secretId: s.id, by: s.by || null, byName: s.byName || '', revealed: false } }, now);
}
// votes: { pid: choicePid } · Σωστή = +2, λάθος = −1· αν η πλειοψηφία πέσει έξω, +1 στη συγγραφέα.
export function resolveWhoSaid(cg, votes = {}, { players = [], now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'who_said' || l.outcome) return cg;
  const by = l.data?.by;
  let out = cg;
  let right = 0; let wrong = 0;
  for (const [pid, choice] of Object.entries(votes || {})) {
    if (!players.some((p) => p.id === pid) || pid === by) continue;
    if (by && choice === by) { out = E.applyDelta(out, pid, { points: 2 }); right += 1; } else { out = E.applyDelta(out, pid, { points: -1 }, { penalty: true }); wrong += 1; }
  }
  if (by && wrong > right) out = E.applyDelta(out, by, { points: 1 });
  out = up(out, { live: { ...out.bach.live, vote: { ...l.vote, open: false }, data: { ...l.data, revealed: true, right, wrong }, outcome: 'ok', doneAt: now } });
  // Μέσα στον Κρυμμένο Θησαυρό (Σκηνή 1.3) η νύφη σχολιάζει την ιστορία → +1 Αποστολές Νύφης
  if (out.bach.hunt?.phase === 'trial') out = addMission(out, 1);
  out = E.logLine(out, `🗣️ Ποια το είπε; ${by ? nameIn(players, by) : l.data?.byName || '—'} · σωστές ${right} · λάθος ${wrong}`);
  return bookAdd(out, '🗣️', `Μυστικό: «${l.text}» — το έγραψε ${by ? nameIn(players, by) : l.data?.byName || 'μια φίλη'}.`);
}

// 2 · Ο Γαμπρός ή ο Πρώην; — η νύφη απαντά, η παρέα ψηφίζει «ειλικρινής;»
export function startGroomEx(cg, index = null, rng = Math.random, now = now0()) {
  if (!isBach(cg) || !cg.bach.brideId) return cg;
  const used = cg.bach.used?.groom || [];
  const free = GROOM_OR_EX.map((_, i) => i).filter((i) => !used.includes(i));
  const i = index != null ? index : free.length ? free[Math.floor(rng() * free.length)] : 0;
  const g = GAMES[1];
  const bind = cg.bach.live?.ref === 'groom_or_ex' ? cg.bach.live.data?.bind || 0 : (cg.bach.groomBind || 0);
  return startLive(markUsed(cg, 'groom', i), { id: `gx_${i}`, kind: 'game', ref: 'groom_or_ex', pid: cg.bach.brideId, title: g.title, text: GROOM_OR_EX[i], icon: g.icon,
    ok: { points: 3 }, no: { points: -PASS_POINTS }, mission: true, vote: { at: now, kind: 'honest', open: true, exclude: [cg.bach.brideId] }, data: { bind } }, now);
}
// outcome: ok (ειλικρινής) | wrong (λάθος → επόμενο επίπεδο δεσίματος εντός ορίων) | pass
export function resolveGroomEx(cg, outcome, { players = [], now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'groom_or_ex' || l.outcome) return cg;
  if (outcome === 'wrong') {
    const bride = cg.bach.brideId;
    let level = (cg.bach.groomBind || 0) + 1;
    while (level <= GROOM_OR_EX_BIND.length && !allowedFor(cg, bride, GROOM_OR_EX_BIND[level - 1].needs)) level += 1;
    const step = GROOM_OR_EX_BIND[level - 1];
    let out = up(cg, { groomBind: Math.min(level, GROOM_OR_EX_BIND.length), live: { ...l, vote: { ...(l.vote || {}), open: false }, outcome: 'no', doneAt: now, data: { ...l.data, bindStep: step ? step.label : 'Όλα τα επίπεδα έχουν κοπεί από τα όρια — ελαφριά ποινή γύρου' } } });
    out = E.logLine(out, `🤵 Ο Γαμπρός ή ο Πρώην; λάθος → ${step ? step.label : 'ποινή γύρου'}`);
    return out;
  }
  const res = resolveLive(cg, outcome === 'ok' ? 'ok' : 'pass', { players, now });
  return up(res, { live: { ...res.bach.live, vote: { ...(l.vote || {}), open: false } } });
}

// 3 · Το Πέπλο — 4 γύροι × 30″· η «αγγίζουσα» φαίνεται μόνο στη δική της οθόνη (scrub στον server).
export function startVeil(cg, rounds = 4, now = now0()) {
  if (!isBach(cg) || !cg.bach.brideId) return cg;
  const g = GAMES[2];
  return startLive(cg, { id: 'veil', kind: 'game', ref: 'veil', pid: cg.bach.brideId, title: g.title, text: g.text, icon: g.icon,
    data: { round: 0, rounds: clampInt(rounds, 1, 8, 4), toucher: null, guess: null, log: [], roundAt: null } }, now);
}
export function veilRound(cg, toucherPid, now = now0()) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'veil' || l.outcome || !toucherPid) return cg;
  const d = l.data;
  if (d.round >= d.rounds) return cg;
  return up(cg, { live: { ...l, secs: 30, until: now + 30000, frozenLeft: null, data: { ...d, round: d.round + 1, toucher: toucherPid, guess: null, roundAt: now } } });
}
export function veilGuess(cg, guessPid, { players = [] } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'veil' || l.outcome || !l.data.toucher || l.data.guess) return cg;
  const bride = cg.bach.brideId;
  const right = guessPid === l.data.toucher;
  let out = right ? E.applyDelta(cg, bride, { points: 2 }) : E.applyDelta(E.applyDelta(cg, bride, { points: -2 }, { penalty: true }), l.data.toucher, { loot: 2 });
  const entry = { r: l.data.round, t: l.data.toucher, g: guessPid, ok: right };
  out = up(out, { live: { ...out.bach.live, until: null, data: { ...l.data, guess: guessPid, log: [...(l.data.log || []), entry] } } });
  return E.logLine(out, `👰 Το Πέπλο · γύρος ${l.data.round}: ${right ? '✅ σωστά (+2)' : `❌ ήταν η ${nameIn(players, l.data.toucher)} (+2 Λεία)`}`);
}
export function veilEnd(cg, { players = [], now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'veil' || l.outcome) return cg;
  const hits = (l.data.log || []).filter((x) => x.ok).length;
  let out = up(cg, { live: { ...l, outcome: 'ok', doneAt: now, data: { ...l.data, toucher: null } } });
  if (hits >= Math.ceil((l.data.rounds || 4) / 2)) out = addMission(out, 1);
  out = bookAdd(out, '👰', `Το Πέπλο: η νύφη βρήκε ${hits}/${(l.data.log || []).length}.`);
  return E.logLine(out, `👰 Το Πέπλο τελείωσε · ${hits} σωστές`);
}

// 4 · Ο Όρκος — 30″ χωρίς γέλιο
export function startOath(cg, pid, oathId = null, rng = Math.random, now = now0()) {
  if (!isBach(cg) || !pid) return cg;
  const pool = OATHS.filter((o) => allowedFor(cg, pid, o.needs || []) && !(cg.bach.used?.oath || []).includes(o.id));
  const o = OATHS.find((x) => x.id === oathId) || (pool.length ? pool[Math.floor(rng() * pool.length)] : OATHS[0]);
  const g = GAMES[3];
  return startLive(markUsed(cg, 'oath', o.id), { id: `oath_${o.id}`, kind: 'game', ref: 'oath', pid, title: g.title, text: `«${o.text}»`, icon: g.icon, secs: 30,
    ok: { points: 4, tokens: 1 }, no: { points: -2 }, mission: true, data: { oathId: o.id, heat: o.heat } }, now);
}

// 5 · Η Ανθοδέσμη — τροχός στο κλείσιμο της πράξης
export function spinBouquet(cg, players = [], { rng = Math.random, now = now0() } = {}) {
  if (!isBach(cg) || !players.length) return cg;
  const pool = players.filter((p) => !p.bot || players.every((x) => x.bot));
  const pid = (pool[Math.floor(rng() * pool.length)] || players[0]).id;
  const prize = BOUQUET_PRIZES[Math.floor(rng() * BOUQUET_PRIZES.length)];
  return up(cg, { bouquet: { at: now, pid, prize: prize.id, label: prize.label, icon: prize.icon, act: cg.act || 0, applied: false, until: now + 9000 } });
}
export function applyBouquet(cg, { players = [] } = {}) {
  const b = cg?.bach?.bouquet;
  if (!b || b.applied) return cg;
  const prize = BOUQUET_PRIZES.find((x) => x.id === b.prize) || BOUQUET_PRIZES[0];
  let out = E.applyDelta(cg, b.pid, prize.delta);
  if (prize.brideMission) out = addMission(out, 1);
  out = up(out, { bouquet: { ...out.bach.bouquet, applied: true } });
  out = E.logLine(out, `💐 Η Ανθοδέσμη: ${nameIn(players, b.pid)} · ${prize.label}`);
  return bookAdd(out, '💐', `Την ανθοδέσμη της Πράξης ${(b.act || 0) + 1} έπιασε η ${nameIn(players, b.pid)} — «η επόμενη που παντρεύεται»!`);
}

// ---------- ΚΡΥΜΜΕΝΟΣ ΘΗΣΑΥΡΟΣ ----------
export function huntOpen(cg, now = now0()) {
  if (!isBach(cg)) return cg;
  const out = up(cg, { hunt: { at: now, round: 0, item: 0, phase: 'ready', until: null, frozenLeft: null, finds: {}, roundFinds: {}, done: false } });
  return E.logLine(out, `${HUNT.icon} ${HUNT.title}: προετοιμασία`);
}
export const huntItem = (h) => HUNT.rounds[h?.round || 0]?.items[h?.item || 0] || null;
export const huntLeft = (h, now = now0()) => (!h ? 0 : h.frozenLeft != null ? h.frozenLeft : h.until ? Math.max(0, Math.ceil((h.until - now) / 1000)) : 0);
export function huntStartRound(cg, roundIndex, now = now0()) {
  const h = cg?.bach?.hunt;
  if (!h) return cg;
  const r = HUNT.rounds[roundIndex];
  if (!r) return cg;
  const out = up(cg, { hunt: { ...h, round: roundIndex, item: 0, phase: 'search', until: now + r.secs * 1000, frozenLeft: null, roundAt: now } });
  return E.logLine(out, `${HUNT.icon} Γύρος ${r.no} — ${r.title} (${Math.round(r.secs / 60)}′)`);
}
// Η παίκτρια πάτησε «Βρέθηκε» (ή η διοργανώτρια το καταχώρισε): +2, πάγωμα χρόνου, ανοίγει η δοκιμασία του στοιχείου.
export function huntFound(cg, pid, { players = [], now = now0() } = {}) {
  const h = cg?.bach?.hunt;
  if (!h || h.phase !== 'search' || !pid) return cg;
  const it = huntItem(h);
  if (!it) return cg;
  const key = `${h.round}:${h.item}`;
  let out = E.applyDelta(cg, pid, { points: HUNT.findPoints });
  const frozenLeft = huntLeft(h, now);
  const hunt = { ...h, phase: it.trial || it.secretVote ? 'trial' : 'found', frozenLeft, until: null, finds: { ...h.finds, [key]: pid }, roundFinds: { ...(h.roundFinds || {}), [pid]: [...new Set([...(h.roundFinds?.[pid] || []), h.round])] } };
  out = up(out, { hunt });
  out = E.logLine(out, `${HUNT.icon} ${nameIn(players, pid)} βρήκε το ${Object.keys(hunt.finds).length}ο στοιχείο (+${HUNT.findPoints})`);
  if (it.grand) out = bookAdd(out, '🗝️', `Τον Μεγάλο Θησαυρό της Νύφης βρήκε η ${nameIn(players, pid)}.`);
  if (it.secretVote) return startWhoSaid(out, null, now);
  if (it.trial) {
    return startLive(out, { id: `hunt_${it.trial.id}_${now}`, kind: 'hunt', ref: it.trial.id, pid, title: it.trial.title, text: it.trial.text, icon: HUNT.icon, secs: it.trial.secs,
      ok: it.trial.win, no: { points: 0 }, mission: !!it.trial.mission, data: { loseLootToExecutor: it.trial.loseLootToExecutor || 0 } }, now);
  }
  return out;
}
// Συνέχεια μετά τη δοκιμασία: ξεπαγώνει ο χρόνος, επόμενο στοιχείο (ή τέλος γύρου όταν βρεθούν όλα).
export function huntNext(cg, now = now0()) {
  const h = cg?.bach?.hunt;
  if (!h) return cg;
  const r = HUNT.rounds[h.round];
  const nextItem = h.item + 1;
  if (nextItem >= r.items.length) return up(cg, { hunt: { ...h, phase: 'roundEnd', until: null, frozenLeft: null } });
  return up(cg, { hunt: { ...h, item: nextItem, phase: 'search', until: now + (h.frozenLeft ?? 0) * 1000, frozenLeft: null } });
}
// Τέλος γύρου (ή έληξε ο χρόνος): όσες δεν βρήκαν τίποτα στον γύρο −1.
export function huntEndRound(cg, players = [], now = now0()) {
  const h = cg?.bach?.hunt;
  if (!h) return cg;
  let out = cg;
  const missed = players.filter((p) => !(h.roundFinds?.[p.id] || []).includes(h.round));
  for (const p of missed) out = E.applyDelta(out, p.id, { points: HUNT.missedRoundPenalty }, { penalty: true });
  const last = h.round >= HUNT.rounds.length - 1;
  out = up(out, { hunt: { ...out.bach.hunt, phase: last ? 'over' : 'between', until: null, frozenLeft: null, done: last, endedAt: now } });
  return E.logLine(out, `${HUNT.icon} Τέλος Γύρου ${h.round + 1}${missed.length ? ` · −1 σε ${missed.length}` : ''}`);
}
export const huntClose = (cg) => (isBach(cg) ? E.logLine(up(cg, { hunt: null }), `${HUNT.icon} Ο Κρυμμένος Θησαυρός έκλεισε`) : cg);

// ---------- ΚΛΕΦΤΕΣ & ΑΣΤΥΝΟΜΟΙ ----------
// roles: { pid: 'thief' | 'cop' } · η νύφη και η «Κουμπάρα της βραδιάς» έχουν ειδικό ρόλο/πλεονέκτημα
export function copsOpen(cg, players = [], { rng = Math.random, now = now0() } = {}) {
  if (!isBach(cg)) return cg;
  const ids = players.map((p) => p.id).sort(() => rng() - 0.5);
  const half = Math.ceil(ids.length / 2);
  const roles = Object.fromEntries(ids.map((id, i) => [id, i < half ? 'thief' : 'cop']));
  if (cg.bach.brideId && roles[cg.bach.brideId] !== 'thief') {
    const t = ids.find((id) => roles[id] === 'thief' && id !== cg.bach.kumparaNight);
    if (t) { roles[t] = 'cop'; roles[cg.bach.brideId] = 'thief'; }
  }
  const out = up(cg, { cops: { at: now, round: 0, phase: 'ready', roles, until: null, frozenLeft: null, arrests: [], alibiRound: null, escaped: [], done: false } });
  return E.logLine(out, `${COPS.icon} ${COPS.title}: ρόλοι μοιράστηκαν`);
}
export const copsLeft = (c, now = now0()) => (!c ? 0 : c.frozenLeft != null ? c.frozenLeft : c.until ? Math.max(0, Math.ceil((c.until - now) / 1000)) : 0);
export function copsSetRole(cg, pid, role) {
  const c = cg?.bach?.cops;
  if (!c || !['thief', 'cop'].includes(role)) return cg;
  return up(cg, { cops: { ...c, roles: { ...c.roles, [pid]: role } } });
}
export function copsSwapRoles(cg) {
  const c = cg?.bach?.cops;
  if (!c) return cg;
  return up(cg, { cops: { ...c, roles: Object.fromEntries(Object.entries(c.roles).map(([k, v]) => [k, v === 'thief' ? 'cop' : 'thief'])) } });
}
export function copsStartRound(cg, roundIndex, now = now0()) {
  const c = cg?.bach?.cops;
  const r = COPS.rounds[roundIndex];
  if (!c || !r) return cg;
  let out = cg;
  if (r.swap && roundIndex !== c.round) out = copsSwapRoles(out);
  out = up(out, { cops: { ...out.bach.cops, round: roundIndex, phase: 'prep', until: now + COPS.prepSecs * 1000, frozenLeft: null, arrests: [], escaped: [], alibiRound: null, roundAt: now } });
  return E.logLine(out, `${COPS.icon} Γύρος ${r.no} — ${r.title}: 00:15 προετοιμασία`);
}
export function copsChase(cg, now = now0()) {
  const c = cg?.bach?.cops;
  if (!c || c.phase !== 'prep') return cg;
  return up(cg, { cops: { ...c, phase: 'chase', until: now + COPS.chaseSecs * 1000, frozenLeft: null } });
}
// Σύλληψη: +2 στην Αστυνόμο (+1 αν ο Κλέφτης είχε Λεία), πάγωμα χρόνου, ανοίγει η ανάκριση του γύρου.
export function copsArrest(cg, copPid, thiefPid, { withLoot = false, players = [], now = now0() } = {}) {
  const c = cg?.bach?.cops;
  if (!c || c.phase !== 'chase' || c.roles[copPid] !== 'cop' || c.roles[thiefPid] !== 'thief') return cg;
  if ((c.arrests || []).some((a) => a.thief === thiefPid && !a.cancelled)) return cg;
  let out = E.applyDelta(cg, copPid, { points: COPS.arrestPoints + (withLoot ? COPS.lootBonus : 0) });
  out = up(out, { cops: { ...out.bach.cops, phase: 'interrogation', frozenLeft: copsLeft(c, now), until: null, arrests: [...(c.arrests || []), { cop: copPid, thief: thiefPid, loot: !!withLoot, at: now, step: 0, cancelled: false }] } });
  out = E.logLine(out, `${COPS.icon} Σύλληψη: ${nameIn(players, copPid)} → ${nameIn(players, thiefPid)} (+${COPS.arrestPoints + (withLoot ? COPS.lootBonus : 0)})`);
  return out;
}
export const copsCurrentArrest = (c) => [...(c?.arrests || [])].reverse().find((a) => !a.cancelled && !a.closed) || null;
// Άλλοθι της «Κουμπάρας της βραδιάς»: ακυρώνει μία σύλληψη ανά γύρο.
export function copsAlibi(cg, { players = [], now = now0() } = {}) {
  const c = cg?.bach?.cops;
  const a = copsCurrentArrest(c);
  if (!c || !a || c.alibiRound === c.round) return cg;
  const arrests = c.arrests.map((x) => (x === a ? { ...x, cancelled: true } : x));
  let out = E.applyDelta(cg, a.cop, { points: -(COPS.arrestPoints + (a.loot ? COPS.lootBonus : 0)) });
  out = up(out, { cops: { ...out.bach.cops, arrests, alibiRound: c.round, phase: 'chase', until: now + copsLeft(c, now) * 1000, frozenLeft: null }, live: out.bach.live && !out.bach.live.outcome && out.bach.live.kind === 'cops' ? { ...out.bach.live, outcome: 'cancel', doneAt: now } : out.bach.live });
  return E.logLine(out, `💐 Άλλοθι της Κουμπάρας: ακυρώθηκε η σύλληψη της ${nameIn(players, a.thief)}`);
}
// Ανάκριση: οι δοκιμασίες του γύρου μία-μία
export function copsTrial(cg, trialIndex, now = now0()) {
  const c = cg?.bach?.cops;
  const a = copsCurrentArrest(c);
  const r = COPS.rounds[c?.round || 0];
  const t = r?.trials?.[trialIndex];
  if (!c || !a || !t) return cg;
  const arrests = c.arrests.map((x) => (x === a ? { ...x, step: trialIndex } : x));
  const out = up(cg, { cops: { ...c, arrests } });
  return startLive(out, { id: `cops_${t.id}_${now}`, kind: 'cops', ref: t.id, pid: a.thief, exec: a.cop, title: t.title, text: t.text, icon: COPS.icon, secs: t.secs,
    ok: t.win && (t.win.points || t.win.loot) ? t.win : null, no: { points: 0 }, data: { loseLootToExecutor: t.loseLootToExecutor || 0 } }, now);
}
// Λύτρα / λύση νωρίτερα: ο Κλέφτης παραδίδει 1 Λεία στην Αστυνόμο.
export function copsRansom(cg, { players = [] } = {}) {
  const a = copsCurrentArrest(cg?.bach?.cops);
  if (!a || E.statsOf(cg, a.thief).loot < 1) return cg;
  const out = E.lootOffer(cg, a.thief, a.cop, 1);
  return E.logLine(out, `💰 ${nameIn(players, a.thief)} έδωσε 1 Λεία ως λύτρα`);
}
export function copsResume(cg, now = now0()) {
  const c = cg?.bach?.cops;
  if (!c) return cg;
  const a = copsCurrentArrest(c);
  const arrests = c.arrests.map((x) => (x === a ? { ...x, closed: true } : x));
  return up(cg, { cops: { ...c, arrests, phase: 'chase', until: now + copsLeft(c, now) * 1000, frozenLeft: null } });
}
// Λήξη γύρου: όσοι Κλέφτες δεν πιάστηκαν και κράτησαν τη Λεία → +3 & +1 Λεία.
export function copsEndRound(cg, escapedPids = [], { players = [], now = now0() } = {}) {
  const c = cg?.bach?.cops;
  if (!c) return cg;
  let out = cg;
  const caught = new Set((c.arrests || []).filter((a) => !a.cancelled).map((a) => a.thief));
  const ok = escapedPids.filter((pid) => c.roles[pid] === 'thief' && !caught.has(pid));
  for (const pid of ok) {
    out = E.applyDelta(out, pid, COPS.escape);
    if (isBride(out, pid) && c.round === 1) out = addMission(out, 1);
  }
  const last = c.round >= COPS.rounds.length - 1;
  out = up(out, { cops: { ...out.bach.cops, phase: last ? 'over' : 'between', until: null, frozenLeft: null, escaped: ok, done: last, endedAt: now } });
  out = E.logLine(out, `${COPS.icon} Τέλος Γύρου ${c.round + 1} · διέφυγαν ${ok.length}`);
  if (last) out = bookAdd(out, '🚓', `Κλέφτες & Αστυνόμοι: ${(c.arrests || []).filter((a) => !a.cancelled).length} συλλήψεις στον τελευταίο γύρο.`);
  return out;
}
export const copsClose = (cg) => (isBach(cg) ? E.logLine(up(cg, { cops: null }), `${COPS.icon} Κλέφτες & Αστυνόμοι έκλεισε`) : cg);

// Δοκιμασία με «loseLootToExecutor»: αν λυγίσει, η εκτελέστρια (ή όποια γαργαλάει) παίρνει Λεία.
export function liveLootToExec(cg, execPid, { players = [] } = {}) {
  const l = cg?.bach?.live;
  const n = l?.data?.loseLootToExecutor || 0;
  if (!l || !n || !execPid) return cg;
  return E.logLine(E.applyDelta(cg, execPid, { loot: n }), `💰 +${n} Λεία στην ${nameIn(players, execPid)}`);
}

// ---------- Φινάλε ----------
export function crownQueen(cg, { now = now0() } = {}) {
  if (!isBach(cg)) return cg;
  let out = up(cg, { finale: { ...cg.bach.finale, queenAt: now } });
  out = E.logLine(out, '👑 Βασίλισσα της Νύχτας: η νύφη');
  return bookAdd(out, '👑', `Η ${cg.bach.brideName || 'νύφη'} στέφθηκε «Βασίλισσα της Νύχτας» με ${missionsText(cg)} Αποστολές Νύφης.`);
}
export function sparklers(cg, now = now0()) {
  if (!isBach(cg)) return cg;
  return bookAdd(E.logLine(up(cg, { finale: { ...cg.bach.finale, sparklersAt: now } }), '🎇 Βεγγαλικά κορύφωσης'), '🎇', 'Άναψαν τα βεγγαλικά της κορύφωσης.');
}
export function crownWinner(cg, players = [], now = now0()) {
  if (!isBach(cg)) return cg;
  const top = E.ranking(cg, players, { final: true })[0];
  let out = up(cg, { finale: { ...cg.bach.finale, crownAt: now, winner: top?.id || null } });
  if (top) out = bookAdd(out, '🏆', `Νικήτρια της Βραδιάς: ${top.name} με ${top.score} τελικούς πόντους — και το Μεγάλο Δώρο.`);
  return E.logLine(out, `🏆 Στέψη Νικήτριας${top ? ` · ${top.name}` : ''}`);
}

// «Το Βιβλίο της Νύφης»: όλη η βραδιά σε ένα αντικείμενο (για αποθήκευση/εκτύπωση). Μόνο αποκαλυμμένα μυστικά.
export function buildBook(cg, players = [], { sessionCode = '', now = now0() } = {}) {
  if (!isBach(cg)) return null;
  const b = cg.bach;
  const rank = E.ranking(cg, players, { final: true });
  const revealed = (b.secrets || []).filter((s) => s.used).map((s) => ({ text: s.text, by: s.by ? nameIn(players, s.by) : s.byName || '' }));
  return {
    v: 1, sessionCode, savedAt: new Date(now).toISOString(),
    brideName: b.brideName || nameIn(players, b.brideId), groomName: b.groomName || '', weddingDate: b.weddingDate || '', color: b.color,
    format: E.formatOf(cg).label,
    queen: b.brideName || nameIn(players, b.brideId),
    winner: rank[0] ? { name: rank[0].name, score: rank[0].score } : null,
    kumpara: b.kumparaNight ? nameIn(players, b.kumparaNight) : '',
    missions: { ...b.missions },
    ranking: rank.map((p) => ({ name: p.name, score: p.score })),
    secrets: revealed,
    moments: (b.book || []).map((m) => ({ ...m })),
  };
}

// ---------- Ενέργειες κινητών (polls.bachx: { at, list:[{ pid, kind, t, v }] }) ----------
// Το Tablet καλεί αυτή τη συνάρτηση σε κάθε αλλαγή· εφαρμόζει μόνο ό,τι είναι νεότερο από το bach.evSeen.
export function applyPhoneEvents(cg, polls = {}, { players = [], now = now0() } = {}) {
  if (!isBach(cg)) return { cg, lines: [] };
  const list = Array.isArray(polls?.bachx?.list) ? polls.bachx.list : [];
  const fresh = list.filter((e) => Number(e?.t) > (cg.bach.evSeen || 0)).sort((a, b) => a.t - b.t);
  if (!fresh.length) return { cg, lines: [] };
  let out = cg;
  const lines = [];
  for (const e of fresh) {
    const name = nameIn(players, e.pid);
    if (e.kind === 'pass') { out = passPlayer(out, e.pid, { players, now }); lines.push(`⏭ ΠΑΣΟ από το κινητό · ${name}`); }
    else if (e.kind === 'veto' && isBride(out, e.pid)) { const r = useVeto(out, { players, now }); if (r.ok) { out = r.cg; lines.push('🔄 Βέτο Νύφης από το κινητό'); } }
    else if (e.kind === 'found' && out.bach.hunt?.phase === 'search') { out = huntFound(out, e.pid, { players, now }); lines.push(`🗝️ «Βρέθηκε» · ${name}`); }
    else if (e.kind === 'alibi' && isKumparaNight(out, e.pid)) { out = copsAlibi(out, { players, now }); lines.push(`💐 Άλλοθι · ${name}`); }
    else if (e.kind === 'done' && out.bach.live && !out.bach.live.outcome && out.bach.live.pid === e.pid) { out = up(out, { live: { ...out.bach.live, selfDone: now } }); lines.push(`✅ «Ολοκληρώθηκε» · ${name} (επιβεβαίωσε στο Tablet)`); }
  }
  out = up(out, { evSeen: Math.max(...fresh.map((e) => Number(e.t) || 0), out.bach.evSeen || 0) });
  return { cg: out, lines };
}
// Οι ψήφοι της τρέχουσας σκηνής (polls.bach) — μόνο όσες αφορούν το ίδιο vote.at
export function liveVotes(cg, polls = {}) {
  const v = cg?.bach?.live?.vote;
  const p = polls?.bach;
  if (!v || !p || Number(p.at) !== Number(v.at)) return {};
  return p.votes || {};
}
export function tally(votes = {}) {
  const t = {};
  for (const c of Object.values(votes)) { const k = typeof c === 'object' ? c?.c : c; if (k) t[k] = (t[k] || 0) + 1; }
  return t;
}

// ---------- Τι φαίνεται στην TV ----------
export function bachTvVisible(cg, now = now0()) {
  const b = cg?.bach;
  if (!b) return false;
  if (b.live && (!b.live.outcome || now - (b.live.doneAt || 0) < 12000)) return true;
  if (b.bouquet && now - b.bouquet.at < 15000) return true;
  if (b.hunt && b.hunt.phase !== 'over') return true;
  if (b.cops && b.cops.phase !== 'over') return true;
  if (b.kick && [1, 2, 3].includes(b.kick.stage)) return true;
  if (b.finale?.queenAt && now - b.finale.queenAt < 25000) return true;
  if (b.finale?.sparklersAt && now - b.finale.sparklersAt < 20000) return true;
  return false;
}
