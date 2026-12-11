// DEAL OF TEMPATIONS — BACHELORETTE EDITION (24.0.0) · καθαρές συναρτήσεις πάνω στο βασικό παιχνίδι (state.mg.cg.bach).
// ΠΡΟΣΘΗΚΗ: όλα ζουν στο cg.bach· οι πόντοι/Λεία/Tokens περνούν από το ίδιο applyDelta του βασικού παιχνιδιού.
// Χωρίς cg.bach το βασικό παιχνίδι παίζει ακριβώς όπως πριν. Χωρίς browser — Tablet, TV, κινητό, tests.
// Κανόνας του server: τα αντικείμενα συγχωνεύονται, άρα ό,τι «σβήνει» γράφεται ρητά ως null και κάθε νέα σκηνή έχει νέο `at`.
import * as E from './campaignEngine.js';
import { startTieDuel } from './showExtras.js'; // 27.0.0 · ισοβαθμία
import * as R4 from './release4.js'; // 4.0.0 · 👰 Η νύφη κάνει κουμάντο
import {
  DEFAULT_MISSIONS_TARGET, PASS_POINTS, STAGE1, STAGE2, STAGE3, GAMES, BRIDE_CARDS, DILEMMAS, DILEMMA_SCORE, NIGHT_SCENES, NIGHT_SCORE,
  ALL_TRIALS, TRIAL_SCORE, PENALTY_WHEEL, BACH_DECK, BOOK_CHAPTERS, KARAOKE, KARAOKE_SCORE, PARTY_VOTES, OATHS, GROOM_OR_EX, GROOM_OR_EX_BIND, HUNT, COPS, BOUQUET_PRIZES, KUMPARA_TITLE, colorHex, livePhoto,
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
  // Το Bachelorette έχει δικό του Ξεκίνημα: το κανονικό θεωρείται ήδη κλεισμένο, ώστε να μην παίζουν δύο.
  let out = { ...cg, bach, kick: { at: bach.startedAt, stage: 'done', order: [], idx: -1, used1: [], used2: [], q: null, ready2: false, s3: null, history: [] } };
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
// 29.3.0 · ΧΩΡΙΣ όρια φόρμας πουθενά στο παιχνίδι (τα όρια τα βάζει μόνο ο διοργανωτής).
export function allowedFor() { return true; }
export const blockedBy = () => []; // 29.3.0 · χωρίς μήτρα ορίων
export const eligible = (cg, players = [], needs = []) => players.filter((p) => allowedFor(cg, p.id, needs));

// ---------- Βιβλίο της Νύφης & μετρητής ----------
export function bookAdd(cg, icon, text, t = now0(), chapter = null) {
  if (!isBach(cg)) return cg;
  return up(cg, { book: [...(cg.bach.book || []), { t, icon, text: String(text).slice(0, 300), ...(chapter ? { ch: chapter } : {}) }].slice(-150) });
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
    secs, until: secs && !live.hidden ? now + secs * 1000 : null, frozenLeft: null,
    ok: live.ok || null, no: live.no || { points: -PASS_POINTS }, mission: !!live.mission,
    okExec: live.okExec || null, noExec: live.noExec || null, okLabel: live.okLabel || null, noLabel: live.noLabel || null,
    chapter: live.chapter || null, book: live.book || null, hidden: !!live.hidden,
    vote: live.vote || null, data: live.data || null, photo: live.photo || null, outcome: null, doneAt: null,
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
  if (outcome === 'ok' && l.data?.pair && l.exec && l.ok) out = E.applyDelta(out, l.exec, l.ok);
  // PDF · μονομαχίες: η αντίπαλη (exec) παίρνει τα δικά της έπαθλα σε επιτυχία/αποτυχία της πρώτης.
  if (outcome === 'ok' && l.exec && l.okExec) out = E.applyDelta(out, l.exec, l.okExec);
  if (outcome === 'no' && l.exec && l.noExec) out = E.applyDelta(out, l.exec, l.noExec);
  // 🛡️ Ασυλία Νύφης: γλιτώνει μία ποινή και τελειώνει.
  if (outcome === 'no' && isBride(out, who) && immunityActive(out)) out = E.logLine(up(out, { immunity: null }), '🛡️ Η Ασυλία προστάτεψε τη νύφη');
  else if (outcome === 'no' && who && l.no) out = E.applyDelta(out, who, l.no, { penalty: true });
  if (outcome === 'pass' && who) out = E.addPass(E.applyDelta(out, who, { points: -PASS_POINTS }, { penalty: true }), who);
  if (outcome === 'ok' && l.mission && isBride(out, who)) out = addMission(out, 1);
  const txt = { ok: '✅', no: '❌', pass: `⏭ ΠΑΣΟ −${PASS_POINTS}`, stop: '🛑 ΣΤΟΠ', veto: '🔄 Βέτο Νύφης', cancel: '✖ Ακύρωση' }[outcome] || outcome;
  out = up(out, { live: { ...out.bach.live, outcome, doneAt: now, frozenLeft: null } });
  out = E.logLine(out, `👰 ${l.icon} ${label}${who ? ` · ${nameIn(players, who)}` : ''}: ${txt}`);
  if (l.ref === 'n8') return outcome === 'ok' ? crownQueen(out, { now }) : out;
  if (outcome === 'ok' || outcome === 'no') {
    const res = outcome === 'ok' ? (l.okLabel || 'τα κατάφερε') : (l.noLabel || 'δεν τα κατάφερε');
    const vs = l.exec && (l.okExec || l.noExec || l.data?.pair) ? ` & ${nameIn(players, l.exec)}` : '';
    out = bookAdd(out, l.icon, `${label}${who ? ` — ${nameIn(players, who)}${vs}` : ''}: ${res}${l.book ? ` (${l.book})` : ''}`, now, l.chapter);
  }
  return out;
}
export const clearLive = (cg) => (isBach(cg) ? up(cg, { live: null }) : cg);
// Χρόνος σκηνής από το Tablet: 'half' (μισός), 'plus' (+15″), 'end' (λήξη τώρα).
export function adjustLiveTime(cg, how, now = now0()) {
  const l = cg?.bach?.live;
  if (!l || l.outcome || !l.secs) return cg;
  const left = liveSecondsLeft(cg, now);
  const next = how === 'half' ? Math.max(1, Math.ceil(left / 2)) : how === 'plus' ? left + 15 : 0;
  if (l.frozenLeft != null) return up(cg, { live: { ...l, frozenLeft: next } });
  return up(cg, { live: { ...l, until: now + next * 1000 } });
}
// Η ερώτηση μένει στο Tablet μέχρι «Αποκάλυψη στην TV».
export function revealLive(cg, now = now0()) {
  const l = cg?.bach?.live;
  if (!l || l.outcome || !l.hidden) return cg;
  return up(cg, { live: { ...l, hidden: false, at: now, until: l.secs ? now + l.secs * 1000 : null, frozenLeft: null } });
}
// Twist/Defense: η σκηνή περνά σε άλλη παίκτρια (σέβεται τα όρια της νέας).
export function swapLivePlayer(cg, from, to) {
  const l = cg?.bach?.live;
  if (!l || l.outcome || !from || !to || l.pid !== from) return cg;
  const t = ALL_TRIALS.find((x) => x.id === l.ref) || DILEMMAS.find((x) => x.id === l.ref) || PENALTY_WHEEL.find((x) => x.id === l.ref);
  if (t && !allowedFor(cg, to, t.needs || [])) return cg;
  return up(cg, { live: { ...l, pid: to, exec: l.exec === to ? from : l.exec } });
}

// ---------- Ασφάλεια: ΠΑΣΟ (−2), Βέτο νύφης, ΣΤΟΠ ----------
export function passPlayer(cg, pid, { players = [], now = now0() } = {}) {
  if (!isBach(cg) || !pid) return cg;
  const l = cg.bach.live;
  if (l && !l.outcome && l.pid === pid) return resolveLive(cg, 'pass', { players, now });
  let out = E.applyDelta(cg, pid, { points: -PASS_POINTS }, { penalty: true });
  out = E.logLine(out, `⏭ ΠΑΣΟ · ${nameIn(players, pid)} (−${PASS_POINTS})`);
  return out;
}
export function applyVeto(cg, { players = [], now = now0() } = {}) {
  if (!isBach(cg) || cg.bach.vetoUsed) return { cg, ok: false };
  const l = cg.bach.live;
  // Χωρίς ενεργή σκηνή (ή αν μόλις έκλεισε) το Βέτο δεν ξοδεύεται.
  if (!l || l.outcome) return { cg, ok: false };
  let out = up(cg, { vetoUsed: true, vetoAt: now });
  out = resolveLive(out, 'veto', { players, now });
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

export function startBrideMoment(cg, { players = [], rng = Math.random, now = now0() } = {}) {
  const pick = brideMomentPick(cg, rng);
  if (!pick) return cg;
  const pid = cg.bach.brideId;
  const out = pick.type === 'card' ? playBrideCard(cg, pick.id, { players, now }) : pick.type === 'dilemma' ? startDilemma(cg, pick.id, pid, now) : startTrialB(cg, pick.id, pid, { now });
  return out.bach.live && out.bach.live !== cg.bach.live ? up(out, { live: { ...out.bach.live, photo: 'bach_bride_moment' } }) : out;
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
  // Ανακρίσεις του PDF: έχουν δικούς τους πόντους/χρόνο/φωτογραφία και μένουν κρυφές μέχρι «Αποκάλυψη στην TV».
  const pdf = !!d.group;
  return startLive(markUsed(cg, 'dilemma', id), { id: `dil_${id}`, kind: 'dilemma', ref: id, pid, title: d.title, text: d.text, icon: pdf ? '🎙️' : '🔥',
    secs: d.secs || 0, ok: d.ok || DILEMMA_SCORE.ok, no: d.no || DILEMMA_SCORE.no, mission: true, photo: d.photo || null, chapter: d.chapter || null, hidden: pdf }, now);
}
export function startScene(cg, id, pid, now = now0()) {
  const s = NIGHT_SCENES.find((x) => x.id === id);
  if (!s) return cg;
  if (s.queen) return startLive(markUsed(cg, 'scene', id), { id: `scn_${id}`, kind: 'scene', ref: id, title: s.title, text: s.text, icon: s.icon, vote: { at: now, kind: 'honest', open: true, exclude: [cg.bach.brideId].filter(Boolean) } }, now);
  return startLive(markUsed(cg, 'scene', id), { id: `scn_${id}`, kind: 'scene', ref: id, pid, title: s.title, text: s.text, icon: s.icon, secs: s.secs, ok: NIGHT_SCORE.ok, no: NIGHT_SCORE.no, mission: true }, now);
}
export function startTrialB(cg, id, pid, { exec = null, now = now0() } = {}) {
  const t = ALL_TRIALS.find((x) => x.id === id);
  if (!t || !pid) return cg;
  let out = cg;
  if (t.piece) {
    // Βγάλσιμο παπουτσιού/κάλτσας: ίδιο μητρώο κατάστασης με το βασικό παιχνίδι (παπούτσια πριν από κάλτσες).
    const piece = E.nextPiece(E.statsOf(out, pid).state);
    if (piece) out = E.removePiece(out, pid, piece).cg;
  }
  if ((t.vs || t.pair) && !exec) return cg; // μονομαχία/ζευγάρι: χρειάζεται και η αντίπαλη
  return startLive(out, { id: `tr_${id}`, kind: 'trial', ref: id, pid, exec, title: t.title, text: t.text ? `${t.text} ${TRIAL_SAFE}` : TRIAL_TEXT(t), icon: t.icon, secs: t.secs,
    ok: t.ok || TRIAL_SCORE.ok, no: t.no || TRIAL_SCORE.no, okExec: t.okExec, noExec: t.noExec, okLabel: t.okLabel, noLabel: t.noLabel,
    data: t.pair ? { pair: true } : null, mission: true, photo: t.photo || null, chapter: t.chapter || null, book: t.book || null }, now);
}
const TRIAL_SAFE = `Πάντα εντός ορίων — ΣΤΟΠ = άμεση λύση/διακοπή, ΠΑΣΟ = −${PASS_POINTS}.`;

// ---------- PDF · Τροχός Ποινών ----------
// Γυρίζει μόνο σε θέσεις που επιτρέπουν τα όρια της παίκτριας (και της αντίπαλης, όπου χρειάζεται).
export const wheelSlotsFor = (cg, pid, exec = null) => PENALTY_WHEEL.filter((w) => allowedFor(cg, pid, w.needs) && (!(w.vs || w.pair) || (exec && exec !== pid && allowedFor(cg, exec, w.needs))));
export function spinPenaltyWheel(cg, pid, { exec = null, players = [], rng = Math.random, now = now0() } = {}) {
  if (!isBach(cg) || !pid) return cg;
  const l = cg.bach.live;
  if (l && !l.outcome) return cg;
  const pool = wheelSlotsFor(cg, pid, exec);
  if (!pool.length) return cg;
  const w = pool[Math.floor(rng() * pool.length)];
  let out = w.start ? E.applyDelta(cg, pid, w.start, { penalty: true }) : cg;
  out = up(out, { pwheel: { at: now, pid, slot: w.id, until: now + 6000 } });
  out = E.logLine(out, `🎡 Τροχός Ποινών · ${nameIn(players, pid)}: ${w.title}`);
  return startLive(out, { id: `pw_${w.id}`, kind: 'wheel', ref: w.id, pid, exec: (w.vs || w.pair) ? exec : null, title: w.title, text: `${w.text} ${TRIAL_SAFE}`, icon: w.icon, secs: w.secs,
    ok: w.ok, no: w.no, okExec: w.okExec, noExec: w.noExec, okLabel: w.okLabel, noLabel: w.noLabel, data: w.pair ? { pair: true } : null,
    mission: !!w.brideMission, photo: w.photo, chapter: w.chapter, book: 'Τροχός Ποινών' }, now + 6000);
}

// ---------- PDF · Τράπουλα Bachelorette (τράβηγμα χωρίς επανάληψη) ----------
export const deckLeft = (cg, kind = null) => BACH_DECK.filter((c) => (!kind || c.kind === kind) && !(cg?.bach?.deckUsed || []).includes(c.id) && !(c.once && (cg?.bach?.deckOnce || []).includes(c.id)));
export function drawBachCard(cg, kind = null, rng = Math.random) {
  if (!isBach(cg)) return { cg, id: null };
  let pool = deckLeft(cg, kind);
  let out = cg;
  if (!pool.length) { // ξαναμοιράζεται η τράπουλα (εκτός από κάρτες μίας χρήσης που παίχτηκαν)
    out = up(cg, { deckUsed: (cg.bach.deckUsed || []).filter((id) => kind && BACH_DECK.find((c) => c.id === id)?.kind !== kind) });
    pool = deckLeft(out, kind);
  }
  const c = pool[Math.floor(rng() * pool.length)];
  return { cg: out, id: c ? c.id : null };
}
export function deckMark(cg, id) {
  if (!isBach(cg)) return cg;
  const c = BACH_DECK.find((x) => x.id === id);
  return up(cg, { deckUsed: [...new Set([...(cg.bach.deckUsed || []), id])], ...(c?.once ? { deckOnce: [...new Set([...(cg.bach.deckOnce || []), id])] } : {}) });
}

// ---------- Γρήγορες κινήσεις Tablet (PDF · ενιαίος υπολογιστής σκορ) ----------
export function quickScore(cg, pid, delta, { players = [], label = '' } = {}) {
  if (!isBach(cg) || !pid) return cg;
  const out = E.applyDelta(cg, pid, delta, { penalty: (delta.points || 0) < 0 || (delta.wanted || 0) > 0 });
  return E.logLine(out, `🧮 ${nameIn(players, pid)} · ${label || Object.entries(delta).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(' ')}`);
}
const TRIAL_TEXT = (t) => `${t.title}. Πάντα εντός ορίων — ΣΤΟΠ = άμεση λύση/διακοπή, ΠΑΣΟ = −${PASS_POINTS}.`;
export function startKaraoke(cg, id, pid, now = now0(), partner = null) {
  const k = KARAOKE.find((x) => x.id === id);
  if (!k || !pid) return cg;
  // Ντουέτο: η φίλη που διάλεξε το Tablet, αλλιώς η νύφη ή όποια το επιτρέπουν τα όριά της.
  const exec = k.pair ? [partner, cg.bach.brideId, ...Object.keys(cg.players || {})].find((x) => x && x !== pid && allowedFor(cg, x, k.needs)) : null;
  if (k.pair && !exec) return cg;
  return startLive(markUsed(cg, 'karaoke', id), { id: `kar_${id}`, kind: 'karaoke', ref: id, pid, exec, data: k.pair ? { pair: true } : null, title: k.title, text: k.text, icon: k.icon, secs: k.secs, ok: k.ok || KARAOKE_SCORE.ok, no: KARAOKE_SCORE.no, mission: true }, now);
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
    // Στάδιο 1 = παπούτσι · Στάδιο 2 = κάλτσα (ό,τι φοριέται ακόμη, με τη σειρά του βασικού παιχνιδιού)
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
  // Αν το μυστικό το έγραψε κάποια που δεν παίζει (π.χ. καλεσμένη), καμία δεν μπορεί να το βρει: καμία ποινή.
  const byPlays = !!by && players.some((p) => p.id === by);
  let out = cg;
  let right = 0; let wrong = 0;
  for (const [pid, choice] of Object.entries(votes || {})) {
    if (!players.some((p) => p.id === pid) || pid === by) continue;
    if (byPlays && choice === by) { out = E.applyDelta(out, pid, { points: 2 }); right += 1; } else if (byPlays) { out = E.applyDelta(out, pid, { points: -1 }, { penalty: true }); wrong += 1; }
  }
  if (byPlays && right > 0) { const piece = E.nextPiece(E.statsOf(out, by).state); if (piece) out = E.removePiece(out, by, piece).cg; }
  if (byPlays && wrong > right) out = E.applyDelta(out, by, { points: 1 });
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
  if (it.trial && !allowedFor(out, pid, it.trial.needs)) {
    return E.logLine(up(out, { hunt: { ...out.bach.hunt, phase: 'found' } }), `⛔ «${it.trial.title}»: εκτός ορίων για ${nameIn(players, pid)} · προχωράμε`);
  }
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
  if (r.swap && roundIndex !== c.round) {
    out = copsSwapRoles(out);
    // Στον 2ο γύρο η νύφη είναι ο «εγκέφαλος» των Κλεφτών: μένει Κλέφτης και αλλάζει μία άλλη.
    const bride = out.bach.brideId; const roles = { ...out.bach.cops.roles };
    if (roles[bride] === 'cop') {
      const t = Object.keys(roles).find((id) => roles[id] === 'thief');
      roles[bride] = 'thief'; if (t) roles[t] = 'cop';
      out = up(out, { cops: { ...out.bach.cops, roles } });
    }
  }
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
// 32.9.2 · 🍢 Η Κλέφτρα που πιάνεται μεταφέρεται σε σούβλα στη Ζώνη Ανάκρισης (μόνο αν επιτρέπει «Δέσιμο με σχοινί»).
export const SOUVLA_NEEDS = ['rope'];
export const COPS_SOUVLA_TEXT = 'Οι καρποί της Κλέφτρας δένονται σφιχτά με σχοινί στη μία άκρη ενός χοντρού κονταριού και οι αστράγαλοι στην άλλη. Κρέμεται ανάσκελα κάτω από το κοντάρι και δύο Αστυνόμοι τη μεταφέρουν με το κοντάρι στους ώμους στη Ζώνη Ανάκρισης.';
export const copsNeedsCarry = (cg) => { const a = copsCurrentArrest(cg?.bach?.cops); return !!a && !a.carried && cg.bach.cops.phase === 'interrogation' && allowedFor(cg, a.thief, SOUVLA_NEEDS); };
export function copsCarry(cg, now = now0()) {
  const c = cg?.bach?.cops; const a = copsCurrentArrest(c);
  if (!a || a.carried) return cg;
  return E.logLine(up(cg, { cops: { ...c, arrests: c.arrests.map((x) => (x === a ? { ...x, carried: true, carriedAt: now } : x)) } }), '🍢 Μεταφέρθηκε σε σούβλα στη Ζώνη Ανάκρισης');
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
  const arrests = c.arrests.map((x) => (x === a ? { ...x, step: trialIndex, tried: [...(x.tried || []), trialIndex] } : x));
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
  // 27.0.0 · Πραγματική ισοπαλία στην κορυφή → πρώτα Μονομαχία, μετά στέψη.
  if (cg.duel?.tie && cg.duel.phase !== 'reveal') return cg;
  const top = E.finalWinner(cg, players);
  if (!top) return startTieDuel(cg, players, { now });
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
    // PDF · κεφάλαια του Βιβλίου (σαγιονάρες · hogtie/κελί · καρέκλα/18+ · Καταζητούμενη/κάρτες)
    chapters: BOOK_CHAPTERS.map((c) => ({ id: c.id, title: c.title, moments: (b.book || []).filter((m) => (m.ch || 'other') === c.id).map((m) => ({ ...m })) })).filter((c) => c.moments.length),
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
    const lv = out.bach.live;
    const sameScene = !!lv && !lv.outcome && Number(e.at) === Number(lv.at);
    if (e.kind === 'pass') { if (sameScene && lv.pid === e.pid) { out = resolveLive(out, 'pass', { players, now }); lines.push(`⏭ ΠΑΣΟ από το κινητό · ${name}`); } }
    else if (e.kind === 'veto' && isBride(out, e.pid) && sameScene) { const r = applyVeto(out, { players, now }); if (r.ok) { out = r.cg; lines.push('🔄 Βέτο Νύφης από το κινητό'); } }
    else if (typeof e.kind === 'string' && R4.CMD_CHOICE.test(e.kind) && isBride(out, e.pid)) { const m = R4.CMD_CHOICE.exec(e.kind); const n = R4.brideCommand(out, e.pid, m[1], m[2] || null, { now, players }); if (n !== out) { out = n; lines.push(`👰 Κουμάντο νύφης από το κινητό`); } } // 4.0.0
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

// Ψηφοφορία παρέας από τα κινητά: η πρώτη σε ψήφους (ή όσες ισοψηφούν) παίρνει +2.
export function startPartyVote(cg, id, now = now0()) {
  const v = PARTY_VOTES.find((x) => x.id === id);
  if (!v || !isBach(cg)) return cg;
  return startLive(markUsed(cg, 'party', id), { id: `pv_${id}`, kind: 'vote', ref: 'party_vote', title: v.title, text: v.text, icon: '🗳️', vote: { at: now, kind: 'who', open: true, exclude: [] } }, now);
}
export function resolvePartyVote(cg, votes = {}, { players = [], now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'party_vote' || l.outcome) return cg;
  const t = tally(votes);
  const max = Math.max(0, ...Object.values(t));
  const top = max ? Object.keys(t).filter((x) => t[x] === max) : [];
  let out = cg;
  // PDF · ισοψηφία: κερδίζει όποια έχει τους περισσότερους πόντους· αν ισοβαθμούν κι εκεί, μοιράζονται το +2.
  if (top.length > 1) { const best = Math.max(...top.map((pid) => E.statsOf(cg, pid).points)); const byPts = top.filter((pid) => E.statsOf(cg, pid).points === best); top.splice(0, top.length, ...byPts); }
  top.forEach((pid) => { out = E.applyDelta(out, pid, { points: 2 }); });
  out = up(out, { live: { ...out.bach.live, vote: { ...l.vote, open: false }, data: { top, max }, outcome: top.length ? 'ok' : 'cancel', doneAt: now } });
  const names = top.map((pid) => nameIn(players, pid)).join(', ');
  out = E.logLine(out, `🗳️ ${l.text} ${names || 'καμία ψήφος'}`);
  return top.length ? bookAdd(out, '🗳️', `${l.text} Η παρέα ψήφισε: ${names}.`) : out;
}

// Η Ανθοδέσμη γυρίζει μία φορά σε κάθε κλείσιμο πράξης.
export const bouquetDue = (cg) => isBach(cg) && !!(cg.conquered || {})[cg.act || 0] && cg.bach.bouquet?.act !== (cg.act || 0);

// ΣΤΟΠ: παγώνουν όλα τα χρονόμετρα του Bachelorette και συνεχίζουν από το ίδιο δευτερόλεπτο.
export function holdAll(cg, on, now = now0()) {
  if (!isBach(cg)) return cg;
  const b = cg.bach; const held = b.stopHold;
  if (on) {
    if (held) return cg;
    const hold = { live: !!(b.live && !b.live.outcome && b.live.until), hunt: !!b.hunt?.until, cops: !!b.cops?.until };
    if (!hold.live && !hold.hunt && !hold.cops) return cg;
    let out = hold.live ? freezeLive(cg, true, now) : cg;
    if (hold.hunt) out = up(out, { hunt: { ...b.hunt, frozenLeft: huntLeft(b.hunt, now), until: null } });
    if (hold.cops) out = up(out, { cops: { ...b.cops, frozenLeft: copsLeft(b.cops, now), until: null } });
    return up(out, { stopHold: hold });
  }
  if (!held) return cg;
  let out = held.live ? freezeLive(cg, false, now) : cg;
  if (held.hunt && b.hunt?.frozenLeft != null && b.hunt.phase === 'search') out = up(out, { hunt: { ...b.hunt, until: now + b.hunt.frozenLeft * 1000, frozenLeft: null } });
  if (held.cops && b.cops?.frozenLeft != null && ['prep', 'chase'].includes(b.cops.phase)) out = up(out, { cops: { ...b.cops, until: now + b.cops.frozenLeft * 1000, frozenLeft: null } });
  return up(out, { stopHold: null });
}

// ---------- Τι φαίνεται στην TV και στα κινητά ----------
export const finaleScene = (b, now = now0()) => [['queen', 'queenAt', 25000], ['sparklers', 'sparklersAt', 20000], ['crown', 'crownAt', 25000], ['book', 'savedAt', 20000]]
  .filter(([, k, ms]) => b?.finale?.[k] && now - b.finale[k] < ms).sort((x, y) => b.finale[y[1]] - b.finale[x[1]])[0]?.[0] || null;
export const kumparaMoment = (b, now = now0()) => !!b?.kumparaNight && b.kick?.stage === 'done' && now - (b.kick.doneAt || 0) < 15000;
export const introOn = (cg) => !!cg?.bach && !cg.bach.kick?.stage && (cg.act || 0) === 0 && (cg.status || 'transition') === 'transition';
export const boxesOn = (cg) => !!cg?.bach && cg.status === 'finale' && (!!cg.riskAsked || Object.keys(cg.boxDone || {}).length > 0) && Object.keys(cg.players || {}).some((id) => !(cg.boxDone || {})[id]);
// Ποια φωτογραφία ταιριάζει ΤΩΡΑ (ίδια λογική σε TV και κινητό).
export function bachSlot(cg, now = now0()) {
  const b = cg?.bach;
  if (!b) return '';
  const fin = finaleScene(b, now);
  if (b.bouquet && now - b.bouquet.at < 15000) return 'bach_g5_bouquet';
  if (b.pwheel && now < b.pwheel.until) return 'bach_penalty_wheel';
  if (b.live && (!b.live.outcome || now - (b.live.doneAt || 0) < (fin ? 0 : 12000))) return livePhoto(b.live) || 'bach_tv_background';
  if (fin) return { queen: 'bach_fin_queen_of_night', sparklers: 'bach_fin_sparklers_gift', crown: 'bach_fin_crowning', book: 'bach_fin_bride_book' }[fin];
  if (kumparaMoment(b, now)) return 'bach_kick_maid_of_night';
  if (b.kick?.stage === 1) return 'bach_kick_stage1_shoes';
  if (b.kick?.stage === 2) return 'bach_kick_stage2_socks';
  if (b.kick?.stage === 3) return 'bach_kick_stage3_chair';
  if (b.hunt && b.hunt.phase !== 'over') return ['trial', 'found'].includes(b.hunt.phase) ? 'bach_th_riddle_trial' : 'bach_th_start';
  if (b.cops && b.cops.phase !== 'over') return b.cops.phase === 'interrogation' ? 'bach_cr_interrogation' : 'bach_cr_start';
  if (b.glamBoard) return 'bach_glam_board'; // 29.0.0
  if (b.panties) return 'bach_glam_panties';
  if (b.pong) return 'bach_glam_pong';
  if (boxesOn(cg)) return 'bach_fin_four_boxes';
  return 'bach_tv_background';
}

export function bachTvVisible(cg, now = now0()) {
  const b = cg?.bach;
  if (!b) return false;
  if (b.live && (!b.live.outcome || now - (b.live.doneAt || 0) < 12000)) return true;
  if (b.bouquet && now - b.bouquet.at < 15000) return true;
  if (b.pwheel && now < b.pwheel.until) return true;
  if (b.hunt && b.hunt.phase !== 'over') return true;
  if (b.cops && b.cops.phase !== 'over') return true;
  if (b.kick && [1, 2, 3].includes(b.kick.stage)) return true;
  if (b.glamBoard || b.panties || b.pong) return true; // 29.0.0 · Glam Party 18+
  if (finaleScene(b, now) || kumparaMoment(b, now) || introOn(cg) || boxesOn(cg)) return true;
  return false;
}
