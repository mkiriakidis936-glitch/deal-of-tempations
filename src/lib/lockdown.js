// 33.2.0 · 🔒 LOCKDOWN & HEELS: GIRLS' NIGHT EDITION — η μηχανή (μεταφορά του server.js του lockdown-heels).
// Όλη η κατάσταση ζει στο cg.lock. Οι κανόνες, οι κάρτες και τα κείμενα είναι ΑΚΡΙΒΩΣ του αρχικού παιχνιδιού.
// Το Tablet τρέχει τη μηχανή (χρόνος, φάσεις)· τα κινητά στέλνουν κινήσεις (polls.lockx) που εφαρμόζει το Tablet.
// Ο server κάνει deep-merge: κάθε αντικείμενο που αλλάζει γράφεται ολόκληρο (με «at»), οι χάρτες ψήφων είναι πίνακες.
import * as E from './campaignEngine.js';
import {
  LK_DECK, LK_LEVELS, LK_POSES, LK_FW_WEAR, LK_CUFF_MODES, LK_DUR, LK_INPUT, LK_RESULT_S, LK_RESULTS, LK_COLORS,
  LK_ABILITIES, LK_PICKS, LK_SAB_MOVES, LOCK_CHOICE,
} from '../data/modes/lockdown.js';

export const INCOME = 20;
export const MAX_POINTS = 200;
export const REACT_MODES = ['colors', 'tap'];
const rand = (a, rnd) => a[Math.floor(rnd() * a.length) % a.length];
const shuffle = (a, rnd) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
export const cardOf = (id) => LK_DECK.find((c) => c.id === id) || null;

// ---------- Βοηθητικά ----------
export const isOn = (cg) => !!cg?.lock?.on;
const L = (cg) => cg.lock;
const put = (cg, patch) => ({ ...cg, lock: { ...cg.lock, ...patch } });
const psOf = (cg) => cg.lock.ps || {};
export const order = (cg) => (cg?.lock?.order || []).filter((pid) => cg.lock.ps?.[pid]);
export const active = (cg) => order(cg).filter((pid) => cg.lock.ps[pid].inMatch);
export const pOf = (cg, pid) => cg?.lock?.ps?.[pid] || null;
const setP = (cg, pid, patch) => put(cg, { ps: { ...psOf(cg), [pid]: { ...psOf(cg)[pid], ...patch } } });
const nm = (cg, pid) => pOf(cg, pid)?.name || '—';
const maxLevel = (cg) => (L(cg).settings.hogtie ? 3 : 2);
export const statusLabel = (p) => (p?.pose && LK_POSES[p.pose]) || (LK_LEVELS[p?.level || 0] + ((p?.level || 0) === 1 ? ` (${p.cuffMode})` : ''));
export const movesFor = (p) => LK_SAB_MOVES[p?.role === 'bad' && p.revealed ? 'revealed' : p?.role] || ['wait'];
const pairGet = (list, pid) => (list || []).find((x) => x[0] === pid)?.[1] || 0;
const log = (cg, t, now) => E.logLine(cg, `🔒 Γ${L(cg).round || 0} · ${t}`, now);
const notify = (cg, pid, text, now) => setP(cg, pid, { msg: { text, at: now } });
const flash = (cg, text, now) => put(cg, { flash: { text, at: now } });

export function freshStats() {
  return {
    points: 100, level: 0, cuffMode: 'Μπροστά', footwear: 0, blind: false, keys: 0, abilityUsed: false, jammed: false,
    penalties: 0, hogStep: 0, pose: '', poseStep: 0, prevLevel: 0, note: '', offer: 0, locked: false, lockedAt: 0, vote: null, action: null,
    reaction: null, spy: null, offeredTotal: 0, keysEarned: 0, role: null, ability: null, msg: null, revealed: false, mates: [], wins: 0,
  };
}
export const DEFAULT_SETTINGS = () => ({ hogtie: true, bad: 'auto', rounds: 5, startPoints: 100, income: 20, dur: { ...LK_DUR }, react: 'random', auto: true });

// ---------- Κείμενο ποινής (φτιάχνεται από τα δεδομένα της κάρτας) ----------
export function failText(c) {
  if (!c) return '';
  const [who, n] = LK_PICKS[c.pick] || LK_PICKS.lowest1; const pl = n > 1; const e = c.eff || {};
  const v = (one, many) => (pl ? many : one);
  let what;
  if (c.pick === 'none') return '';
  if (e.swap) what = `${v('ανταλλάσσει', 'ανταλλάσσουν')} υποδήματα και η πρώτη περνάει χειροπέδες μπροστά`;
  else {
    const Lv = e.level || 1;
    if (Lv === 1) what = `${v('περνάει', 'περνούν')} χειροπέδες ${e.cuffMode === 'Πίσω' ? 'πίσω από την πλάτη' : e.cuffMode === 'Με Συμπαίκτρια' ? 'δεμένη με μια συμπαίκτρια' : 'μπροστά'}`;
    else if (Lv === 2) what = `${v('δένει', 'δένουν')} τους αστραγάλους με σχοινί`;
    else what = `${v('μπαίνει', 'μπαίνουν')} σε Hogtie για 1 γύρο`;
    if (e.fw != null) what += ` και ${v('φοράει', 'φορούν')} ${LK_FW_WEAR[e.fw]}`;
    if (e.blind) what += ` και ${v('φοράει', 'φορούν')} μάσκα ύπνου`;
    if (e.note) what += ` (${e.note})`;
  }
  let t = `${who} ${what}.`;
  if (c.pick === 'cuffed') t += ' Αν καμία δεν έχει χειροπέδες, την ποινή παίρνει η μικρότερη προσφορά.';
  if (c.pick === 'same') t += ' Αν καμία δεν έδωσε ίδιο ποσό, οι 2 μικρότερες προσφορές.';
  if (c.pick === 'zero') t += ' Αν καμία δεν έχει 0, όποια έχει τις περισσότερες ποινές.';
  if (c.rescue && (e.level || 1) === 3) t += ' 🛟 Αν οι μισές βρουν τον κωδικό στην Αντίδραση, λύνεται!';
  return t;
}
export const cardFail = (c) => (c ? c.fail || failText(c) : '');

// ---------- Δωμάτιο ----------
// Ανοίγει το παιχνίδι με τις παίκτριες της βραδιάς (lobby). Ο Host πατάει «Έναρξη Παρτίδας».
export function open(cg, players = [], now = Date.now()) {
  const ps = {};
  const ids = players.map((p) => p.id).filter(Boolean).slice(0, 12);
  for (const p of players.slice(0, 12)) ps[p.id] = { ...freshStats(), name: p.name || 'Παίκτρια', inMatch: false };
  const lock = {
    on: true, at: now, phase: 'lobby', round: 0, step: 0, endsAt: 0, paused: false, pausedLeft: null, flash: null, showRules: false,
    order: ids, ps, card: null, nextCard: null, used: [], target: 0, reveal: null, events: [], seq: null, goDelay: 0, reactMode: 'colors',
    settings: DEFAULT_SETTINGS(), winner: null, rescue: null, lastVotes: [], totalVotes: [], series: { squad: 0, bad: 0, games: 0 },
    lastFailed: false, snaps: [], nextReact: null, evSeen: 0, matchAt: 0,
  };
  return E.logLine({ ...cg, lock }, `🔒 LOCKDOWN & HEELS · ${ids.length} παίκτριες στο δίκτυο`, now);
}
export const close = (cg) => ({ ...cg, lock: null });
// Παίκτριες που μπήκαν στη βραδιά μετά το άνοιγμα: προστίθενται για την επόμενη παρτίδα.
export function syncPlayers(cg, players = []) {
  if (!isOn(cg)) return cg;
  const add = players.filter((p) => p.id && !psOf(cg)[p.id]).slice(0, Math.max(0, 12 - order(cg).length));
  if (!add.length) return cg;
  const ps = { ...psOf(cg) };
  add.forEach((p) => { ps[p.id] = { ...freshStats(), name: p.name || 'Παίκτρια', inMatch: false }; });
  return put(cg, { ps, order: [...L(cg).order, ...add.map((p) => p.id)] });
}

function setLevel(cg, pid, lvl, extra = {}) {
  const p = pOf(cg, pid); if (!p) return cg;
  lvl = Math.max(0, Math.min(maxLevel(cg), lvl));
  const q = { ...p };
  if (lvl > q.level) { q.penalties += 1; if (extra.note) q.note = extra.note; }
  if (lvl === 3 && q.level !== 3) { q.prevLevel = q.level; q.hogStep = L(cg).step; }
  q.level = lvl;
  if (lvl < 2) q.pose = '';
  if (extra.pose && lvl >= 2) { q.pose = extra.pose; q.poseStep = L(cg).step; }
  if (lvl === 0) { q.note = ''; q.cuffMode = 'Μπροστά'; }
  if (extra.cuffMode) q.cuffMode = extra.cuffMode;
  if (extra.fw != null) q.footwear = extra.fw;
  return setP(cg, pid, q);
}
const raise = (cg, pid, min, extra) => setLevel(cg, pid, Math.max(pOf(cg, pid).level, min), extra);

export function pause(cg, now = Date.now()) { const l = L(cg); if (l.paused) return cg; return put(cg, { paused: true, pausedLeft: Math.max(0, (l.endsAt || 0) - now) }); }
export function resume(cg, now = Date.now()) {
  const l = L(cg); if (!l.paused) return cg;
  const run = LK_INPUT.includes(l.phase) || (LK_RESULTS.includes(l.phase) && l.pausedLeft);
  return put(cg, { paused: false, pausedLeft: null, endsAt: run ? now + Math.max(1000, l.pausedLeft || 0) : l.endsAt });
}

function expireHogties(cg, now) {
  let out = cg;
  for (const pid of active(cg)) {
    const p = pOf(out, pid);
    if (p.pose && p.level < 3 && L(out).step - p.poseStep >= 4) { out = notify(out, pid, `Η ${LK_POSES[p.pose]} έληξε (1 γύρος).`, now); out = log(out, `Λήξη ${LK_POSES[p.pose]}: ${p.name}`, now); out = setP(out, pid, { pose: '' }); }
    const q = pOf(out, pid);
    if (q.level === 3 && L(out).step - q.hogStep >= 4) { out = setLevel(out, pid, 2); out = notify(out, pid, 'Το Hogtie έληξε (1 γύρος). Περνάς σε δέσιμο αστραγάλων.', now); out = log(out, `Λήξη Hogtie: ${q.name}`, now); }
  }
  return out;
}
function begin(cg, phase, now) {
  let out = put(cg, { step: L(cg).step + 1, phase });
  out = expireHogties(out, now);
  const d = (L(out).settings.dur && L(out).settings.dur[phase]) || LK_DUR[phase];
  return put(out, { paused: false, pausedLeft: null, endsAt: now + d * 1000, phaseAt: now }); // 33.3.0 · phaseAt: 📸 φωτογραφία της φάσης στην TV
}

// ---------- Ροή παιχνιδιού ----------
export function startMatch(cg, now = Date.now(), rnd = Math.random) {
  const ids = order(cg);
  if (ids.length < 3) return flash(cg, 'Χρειάζονται τουλάχιστον 3 παίκτριες.', now);
  const s = L(cg).settings;
  const nBad = s.bad === 'auto' ? (ids.length >= 7 ? 2 : 1) : Number(s.bad);
  const badIds = shuffle(ids, rnd).slice(0, Math.min(nBad, ids.length - 2));
  const ps = { ...psOf(cg) };
  ids.forEach((pid) => {
    ps[pid] = { ...freshStats(), name: ps[pid].name, wins: ps[pid].wins || 0, points: s.startPoints || 100, inMatch: true, role: badIds.includes(pid) ? 'bad' : 'squad', ability: rand(Object.keys(LK_ABILITIES), rnd) };
  });
  ids.forEach((pid) => { if (ps[pid].role === 'bad') ps[pid].mates = badIds.filter((x) => x !== pid); });
  let out = put(cg, { ps, round: 1, step: 0, used: [], winner: null, lastVotes: [], totalVotes: [], rescue: null, matchAt: now, reveal: null });
  ids.forEach((pid) => {
    const mates = ps[pid].mates.map((x) => ps[x].name);
    out = notify(out, pid, ps[pid].role === 'bad'
      ? '😈 Είσαι BAD GIRL! Κλείδωσε την παρέα χωρίς να σε καταλάβουν.' + (mates.length ? ` Συνεργάτιδα: ${mates.join(', ')}` : '')
      : '💖 Είσαι στο SQUAD! Μείνετε ελεύθερες και βρείτε τις Bad Girls.', now);
  });
  out = log(out, `Νέα παρτίδα: ${ids.length} παίκτριες, ${badIds.length} Bad Girl(s)`, now);
  return startOffer(out, false, now, rnd);
}

function drawCard(cg, rnd) {
  const l = L(cg);
  let c = l.nextCard && cardOf(l.nextCard);
  if (!c) {
    const all = LK_DECK;
    let pool = all.filter((x) => !l.used.includes(x.id));
    const last = l.round >= l.settings.rounds;
    pool = last ? (pool.some((x) => x.final) ? pool.filter((x) => x.final) : pool) : pool.filter((x) => !x.final);
    if (l.round < l.settings.rounds - 1) pool = pool.filter((x) => !x.late);
    if (!pool.length) pool = all.filter((x) => !x.final).length ? all.filter((x) => !x.final) : all;
    c = rand(pool, rnd);
  }
  return put(cg, { nextCard: null, used: [...l.used, c.id], card: c.id });
}
export const scaledTarget = (cg) => Math.max(20, Math.round((cardOf(L(cg).card)?.target || 100) * active(cg).length / 7 / 5) * 5);

export function startOffer(cg, keep = false, now = Date.now(), rnd = Math.random) {
  let out = !keep || !L(cg).card ? drawCard(cg, rnd) : cg;
  out = put(out, { target: scaledTarget(out) });
  const c = cardOf(L(out).card);
  const ps = { ...psOf(out) };
  active(out).forEach((pid) => {
    ps[pid] = { ...ps[pid], offer: 0, locked: false, lockedAt: 0, action: null, vote: null, reaction: null, spy: null };
    if (c.allFw != null && ps[pid].footwear !== 4) ps[pid].footwear = c.allFw;
  });
  out = put(out, { ps, reveal: null, events: [], seq: null, rescue: null });
  out = begin(out, 'offer', now);
  return log(out, `Κάρτα «${c.t}», στόχος ${L(out).target}`, now);
}

const topBy = (pids, f) => { const s = [...pids].sort((a, b) => f(b) - f(a)); return s.length && f(s[0]) > 0 ? s[0] : null; };
function pickTargets(cg, rule, rnd) {
  const l = L(cg);
  const ids = shuffle(active(cg), rnd);
  const P = (pid) => l.ps[pid];
  const byOffer = [...ids].sort((a, b) => P(a).offer - P(b).offer);
  const byPen = [...ids].sort((a, b) => (P(b).penalties - P(a).penalties) || (P(b).level - P(a).level));
  if (rule === 'none') return [];
  let out = [];
  switch (rule) {
    case 'lowest2': out = byOffer.slice(0, 2); break;
    case 'mostPen': out = byPen.slice(0, 1); break;
    case 'cuffed': out = ids.filter((p) => P(p).level === 1); break;
    case 'lastLocked': out = [...ids].sort((a, b) => P(b).lockedAt - P(a).lockedAt).slice(0, 1); break;
    case 'prevVoted': { const t = topBy(ids, (p) => pairGet(l.lastVotes, p)); out = t ? [t] : []; break; }
    case 'suspect': { const t = topBy(ids, (p) => pairGet(l.totalVotes, p)); out = t ? [t] : byPen.slice(0, 1); break; }
    case 'same': { const m = {}; ids.forEach((p) => { (m[P(p).offer] = m[P(p).offer] || []).push(p); }); const g = Object.values(m).find((x) => x.length >= 2); out = g ? g.slice(0, 2) : byOffer.slice(0, 2); break; }
    case 'zero': { const z = ids.filter((p) => P(p).points <= 0); out = z.length ? [z[0]] : byPen.slice(0, 1); break; }
    case 'mostPoints': out = [...ids].sort((a, b) => P(b).points - P(a).points).slice(0, 1); break;
    case 'random': out = ids.slice(0, 1); break;
    default: out = byOffer.slice(0, 1);
  }
  return out.length ? out : byOffer.slice(0, 1);
}
function applyEffect(cg, vs, e) {
  let out = cg;
  if (e.swap && vs.length >= 2) { const [a, b] = vs; const fa = pOf(out, a).footwear; out = setP(setP(out, a, { footwear: pOf(out, b).footwear }), b, { footwear: fa }); }
  (e.swap && e.onlyFirst ? vs.slice(0, 1) : vs).forEach((pid) => {
    out = raise(out, pid, e.level || 1, { fw: e.swap ? null : e.fw, cuffMode: e.cuffMode, note: e.note, pose: e.pose });
    if (e.pose && pOf(out, pid).level >= 2) out = setP(out, pid, { pose: e.pose, poseStep: L(out).step });
    if (e.blind) out = setP(out, pid, { blind: true });
  });
  return out;
}
const snap = (p) => ({ level: p.level, cuffMode: p.cuffMode, footwear: p.footwear, blind: p.blind, pose: p.pose, poseStep: p.poseStep, hogStep: p.hogStep, prevLevel: p.prevLevel, penalties: p.penalties, note: p.note });

// «Τυχαία Επιλογή Λόγω Χρόνου»: ο Host κλειδώνει τυχαία επιλογή για μια παίκτρια
export function randomPick(cg, pid, now = Date.now(), rnd = Math.random) {
  const l = L(cg); const p = pOf(cg, pid);
  if (!p || !p.inMatch) return cg;
  const c = cardOf(l.card);
  let patch = null;
  if (l.phase === 'offer' && !p.locked) patch = { offer: Math.floor(rnd() * (Math.min(c.max, p.points) + 1)), locked: true, lockedAt: now };
  else if (l.phase === 'sabotage' && !p.action) patch = { action: { type: 'wait', target: null, target2: null, mode: '', at: now } };
  else if (l.phase === 'reaction' && !p.reaction) patch = { reaction: { ok: false, ms: 99999, early: false, at: now } };
  else if (l.phase === 'vote' && !p.vote) { const o = active(cg).filter((x) => x !== pid && !pOf(cg, x).revealed); if (o.length) patch = { vote: rand(o, rnd) }; }
  if (!patch) return cg;
  return log(notify(setP(cg, pid, patch), pid, '⏱️ Τυχαία Επιλογή Λόγω Χρόνου', now), `Host: Τυχαία Επιλογή Λόγω Χρόνου → ${p.name}`, now);
}

function endOffer(cg, now, rnd) {
  const l = L(cg); const c = cardOf(l.card);
  let out = cg; let sum = 0;
  for (const pid of active(cg)) {
    const p = pOf(out, pid);
    const offer = clamp(p.offer, 0, Math.min(c.max, p.points));
    sum += offer;
    out = setP(out, pid, { offer, points: p.points - offer, offeredTotal: p.offeredTotal + offer, locked: true, lockedAt: p.locked ? p.lockedAt : now });
  }
  const success = sum >= l.target;
  let victims = [];
  let snaps = [];
  if (!success) {
    victims = pickTargets(out, c.pick, rnd);
    snaps = victims.map((v) => [v, snap(pOf(out, v))]);
    out = applyEffect(out, victims, c.eff || {});
  }
  for (const pid of active(out)) {
    const p = pOf(out, pid);
    out = notify(out, pid, `Έδωσες ${p.offer} · Υπόλοιπο ${p.points}` + (victims.includes(pid) ? ` · ⚠️ ΠΟΙΝΗ: ${statusLabel(p)}` : ''), now);
  }
  const rescue = c.rescue && victims.length && pOf(out, victims[0]).level === 3 ? victims[0] : null;
  out = put(out, { lastFailed: !success, snaps, rescue, reveal: { type: 'offer', at: now, sum, target: l.target, success, victims, text: cardFail(c), kind: c.kind || 'Αν Αποτύχει', events: [], winners: [], extra: [], victim: null, role: null, keyed: [], allFound: false, tally: [], mode: null } });
  out = log(out, success ? `Επιτυχία ${sum}/${l.target}` : `Παραβίαση ${sum}/${l.target} → ${victims.map((v) => nm(out, v)).join(', ')}`, now);
  return put(out, { phase: 'offer_r' });
}

export function startSabotage(cg, now = Date.now()) {
  const ps = { ...psOf(cg) };
  active(cg).forEach((pid) => { ps[pid] = { ...ps[pid], action: null, spy: null }; });
  return begin(put(cg, { ps, events: [] }), 'sabotage', now);
}
function endSabotage(cg, now, rnd) {
  const ev = []; const ids = active(cg);
  let out = cg;
  const P = (pid) => pOf(out, pid);
  // 1) Προστασίες (Squad) ισχύουν πριν από τις χειροπέδες
  const shield = new Set(ids.filter((pid) => P(pid).action?.type === 'protect' && P(P(pid).action.target)).map((pid) => P(pid).action.target));
  for (const pid of shuffle(ids, rnd)) {
    const a = P(pid).action; if (!a) continue;
    const t = a.target && P(a.target) ? a.target : null; const u = a.target2 && P(a.target2) ? a.target2 : null;
    if (a.type === 'cuff' && t && P(t).inMatch) {
      if (shield.has(t)) { ev.push(`🛡️ Μια χειροπέδα μπλοκαρίστηκε! Κάποια προστάτεψε τη ${nm(out, t)}.`); out = notify(out, t, '🛡️ Κάποια σε προστάτεψε από χειροπέδες!', now); continue; }
      out = raise(out, t, 1, { cuffMode: a.mode === 'Πίσω' ? 'Πίσω' : 'Μπροστά' });
      ev.push(`🔗 Ενεργοποιήθηκε Χειροπέδα (${P(t).cuffMode}) → ${nm(out, t)}`); out = notify(out, t, '🔗 Κάποια σου πέρασε χειροπέδες!', now);
    }
    if (a.type === 'swap' && t && u && t !== u) {
      if (a.mode === 'laces') { out = setP(setP(out, t, { note: 'ανάποδα υποδήματα / δεμένα κορδόνια' }), u, { note: 'ανάποδα υποδήματα / δεμένα κορδόνια' }); ev.push(`👟 Ανάποδα υποδήματα / δεμένα κορδόνια → ${nm(out, t)} & ${nm(out, u)}`); }
      else { const ft = P(t).footwear; out = setP(setP(out, t, { footwear: P(u).footwear }), u, { footwear: ft }); ev.push(`👡 Ανταλλαγή Υποδημάτων → ${nm(out, t)} ⇄ ${nm(out, u)}`); }
    }
  }
  // 2) Σκανάρισμα: υπολογίζεται στο τέλος, αφού έχουν κινηθεί όλες
  const avg = ids.reduce((s, x) => s + P(x).offer, 0) / (ids.length || 1);
  for (const pid of ids) {
    const a = P(pid).action; if (!a || a.type !== 'spy') continue;
    const t = a.target && P(a.target) ? a.target : null; if (!t) continue;
    const moved = P(t).action && ['cuff', 'protect', 'swap'].includes(P(t).action.type);
    const spy = `🔍 ${nm(out, t)}: ${P(t).offer < avg ? 'έδωσε ΧΑΜΗΛΗ προσφορά' : 'έδωσε κανονική/υψηλή προσφορά'} · ${moved ? '🎯 έκανε κίνηση σε άλλη παίκτρια' : '😶 δεν άγγιξε καμία'}`;
    out = notify(setP(out, pid, { spy }), pid, spy, now);
  }
  if (!ev.length) ev.push('Ήσυχος γύρος… καμία δημόσια ενέργεια.');
  out = log(put(out, { events: ev }), `Σαμποτάζ: ${ev.join(' | ')}`, now);
  return put(out, { phase: 'sabotage_r' });
}

function pickReactMode(cg, rnd) {
  const l = L(cg);
  const want = l.nextReact || l.settings.react || 'random';
  return REACT_MODES.includes(want) ? want : rand(REACT_MODES, rnd);
}
export function startReaction(cg, now = Date.now(), rnd = Math.random) {
  const mode = pickReactMode(cg, rnd);
  const ps = { ...psOf(cg) };
  active(cg).forEach((pid) => { ps[pid] = { ...ps[pid], reaction: null }; });
  let out = put(cg, { ps, reactMode: mode, nextReact: null, seq: Array.from({ length: 4 }, () => rand(LK_COLORS, rnd)) });
  out = begin(out, 'reaction', now);
  const left = L(out).endsAt - now;
  // «Περίμενε το πράσινο»: το κινητό ανάβει μετά από goDelay ms (μετριέται στο ίδιο το κινητό)
  return put(out, { reactStart: now, goDelay: mode === 'tap' ? 2500 + Math.floor(rnd() * Math.min(5000, Math.max(1000, left - 6000))) : 0 });
}
function endReaction(cg, now, rnd) {
  const l = L(cg); const c = cardOf(l.card); const ids = active(cg);
  let out = cg;
  const P = (pid) => pOf(out, pid);
  const ok = ids.filter((pid) => P(pid).reaction?.ok).sort((a, b) => P(a).reaction.ms - P(b).reaction.ms);
  const winners = ok.slice(0, 2);
  winners.forEach((pid) => { out = notify(setP(out, pid, { keys: P(pid).keys + 1, keysEarned: P(pid).keysEarned + 1 }), pid, '🗝️ Κέρδισες Κλειδί Απελευθέρωσης!', now); });
  if (c.bonusKey && winners[0]) out = setP(out, winners[0], { keys: P(winners[0]).keys + 1, keysEarned: P(winners[0]).keysEarned + 1 });
  const extra = [];
  if (c.wrongCuffs) ids.filter((pid) => P(pid).reaction && !P(pid).reaction.ok).forEach((pid) => { out = raise(out, pid, 1); extra.push(`${nm(out, pid)}: ${l.reactMode === 'tap' ? 'πάτησε νωρίς' : 'λάθος απάντηση'} → χειροπέδες`); });
  if (l.rescue) {
    const v = l.rescue; const others = ids.filter((p) => p !== v);
    if (P(v) && P(v).level === 3 && others.length && ok.filter((p) => p !== v).length >= (c.rescueAll ? others.length : Math.ceil(others.length / 2))) {
      out = setLevel(setP(out, v, { pose: '' }), v, P(v).prevLevel || 0);
      extra.push(`🛟 Η παρέα έσωσε τη ${nm(out, v)}! Λύθηκε από το Hogtie.`); out = notify(out, v, '🛟 Σε έσωσαν!', now);
    }
    out = put(out, { rescue: null });
  }
  out = put(out, { reveal: { type: 'reaction', at: now, mode: l.reactMode, winners: winners.map((pid) => ({ pid, name: nm(out, pid), ms: P(pid).reaction.ms })), extra, sum: 0, target: 0, success: false, victims: [], text: '', kind: '', victim: null, role: null, keyed: [], allFound: false, tally: [], events: [] } });
  out = log(out, `Αντίδραση → Κλειδιά: ${winners.map((w) => nm(out, w)).join(', ') || 'καμία'}`, now);
  return put(out, { phase: 'reaction_r' });
}

export function startVote(cg, now = Date.now()) {
  const ps = { ...psOf(cg) };
  active(cg).forEach((pid) => { ps[pid] = { ...ps[pid], vote: null }; });
  return begin(put(cg, { ps }), 'vote', now);
}
function endVote(cg, now, rnd) {
  const ids = active(cg); const l = L(cg);
  let out = cg;
  const P = (pid) => pOf(out, pid);
  const tally = {};
  ids.forEach((pid) => { const v = P(pid).vote; if (v && P(v)) tally[v] = (tally[v] || 0) + 1; });
  const total = new Map(l.totalVotes || []);
  Object.entries(tally).forEach(([k, v]) => total.set(k, (total.get(k) || 0) + v));
  out = put(out, { lastVotes: Object.entries(tally), totalVotes: [...total.entries()] });
  const max = Math.max(0, ...Object.values(tally));
  let victim = null; let keyed = [];
  if (max > 0) {
    victim = rand(Object.keys(tally).filter((k) => tally[k] === max), rnd);
    out = raise(out, victim, Math.min(maxLevel(out), P(victim).level + 1));
    const tail = P(victim).level === 3 ? ' για 1 γύρο. Χρειάζεται Κλειδί ή λύση!' : '';
    if (P(victim).role === 'bad') {
      out = setP(out, victim, { revealed: true });
      keyed = ids.filter((pid) => P(pid).vote === victim && P(pid).role === 'squad');
      keyed.forEach((pid) => { out = notify(setP(out, pid, { keys: P(pid).keys + 1, keysEarned: P(pid).keysEarned + 1 }), pid, '🗝️ Σωστή ψήφος! Κέρδισες Κλειδί Απελευθέρωσης.', now); });
      out = notify(out, victim, `😈 ΣΕ ΑΝΑΚΑΛΥΨΑΝ! ${statusLabel(P(victim))}${tail} Από τώρα έχεις μόνο Σκανάρισμα.`, now);
    } else out = notify(out, victim, `🚨 ΣΥΝΑΓΕΡΜΟΣ: ${statusLabel(P(victim))}${tail}`, now);
  }
  const bads = ids.filter((pid) => P(pid).role === 'bad');
  const allFound = bads.length > 0 && bads.every((pid) => P(pid).revealed);
  out = put(out, { reveal: { type: 'vote', at: now, victim, role: victim ? P(victim).role : null, keyed: keyed.map((pid) => nm(out, pid)), allFound,
    tally: ids.map((pid) => ({ pid, name: nm(out, pid), votes: tally[pid] || 0 })).sort((a, b) => b.votes - a.votes), sum: 0, target: 0, success: false, victims: [], text: '', kind: '', winners: [], extra: [], mode: null, events: [] } });
  out = log(out, victim ? `Ψηφοφορία → ${nm(out, victim)} (${P(victim).role === 'bad' ? 'BAD GIRL αποκαλύφθηκε' : 'Squad'}): ${statusLabel(P(victim))}` : 'Ψηφοφορία: καμία ψήφος', now);
  return put(out, { phase: 'vote_r' });
}

export function awards(cg) {
  const ids = active(cg); if (!ids.length) return [];
  const P = (pid) => pOf(cg, pid);
  const top = (f) => { const p = [...ids].sort((a, b) => f(b) - f(a))[0]; return f(p) > 0 ? p : null; };
  return [['⛓️ Πιο Δεμένη της Βραδιάς', top((p) => P(p).penalties)], ['🗝️ Βασίλισσα των Κλειδιών', top((p) => P(p).keysEarned)],
    ['💸 Πιο Γενναιόδωρη', top((p) => P(p).offeredTotal)], ['🕵️ Η Πιο Ύποπτη', top((p) => pairGet(L(cg).totalVotes, p))]]
    .filter(([, p]) => p).map(([title, pid]) => ({ title, name: nm(cg, pid), pid }));
}
export function endGame(cg, team, reason, now = Date.now()) {
  const ids = active(cg);
  let out = cg;
  const P = (pid) => pOf(out, pid);
  if (!team) {
    // Μετράνε ΜΟΝΟ οι παίκτριες του Squad
    const sq = ids.filter((pid) => P(pid).role === 'squad');
    const tied = sq.filter((pid) => P(pid).level >= 1).length;
    team = tied >= sq.length / 2 ? 'bad' : 'squad';
    reason = team === 'bad' ? `Οι Bad Girls κλείδωσαν ${tied}/${sq.length} του Squad!` : `Το Squad κράτησε ελεύθερες ${sq.length - tied}/${sq.length}!`;
  }
  const won = (pid) => (P(pid).role === 'bad') === (team === 'bad');
  ids.forEach((pid) => { if (won(pid)) out = setP(out, pid, { wins: (P(pid).wins || 0) + 1 }); });
  const table = [...ids].sort((a, b) => won(b) - won(a) || P(b).points - P(a).points || P(b).keysEarned - P(a).keysEarned || P(a).penalties - P(b).penalties)
    .map((pid) => ({ pid, name: P(pid).name, role: P(pid).role, won: won(pid), points: P(pid).points, keys: P(pid).keysEarned, penalties: P(pid).penalties, offered: P(pid).offeredTotal, level: P(pid).level, wins: P(pid).wins || 0 }));
  const series = { ...(L(out).series || { squad: 0, bad: 0, games: 0 }) };
  series[team] += 1; series.games += 1;
  out = put(out, { series, winner: { at: now, team, reason, awards: awards(out), table, roles: ids.map((pid) => ({ pid, name: P(pid).name, role: P(pid).role, penalties: P(pid).penalties })) }, phase: 'end', endsAt: 0 });
  return log(out, `ΤΕΛΟΣ: ${reason}`, now);
}
function checkLockdown(cg, now) {
  const sq = active(cg).filter((pid) => pOf(cg, pid).role === 'squad');
  if (sq.length && sq.every((pid) => pOf(cg, pid).level >= 2)) return endGame(cg, 'bad', 'Απόλυτο Lockdown! Όλο το Squad είναι δεμένο.', now);
  return cg;
}
export function endPhase(cg, now = Date.now(), rnd = Math.random) {
  const f = { offer: endOffer, sabotage: endSabotage, reaction: endReaction, vote: endVote }[L(cg).phase];
  if (!f) return cg;
  let out = f(put(cg, { paused: false, pausedLeft: null, endsAt: 0 }), now, rnd);
  if (out.lock.phase !== 'end') out = checkLockdown(out, now);
  const l = L(out);
  if (l.settings.auto !== false && LK_RESULTS.includes(l.phase)) out = put(out, { endsAt: now + LK_RESULT_S[l.phase] * 1000 });
  return put(out, { phaseAt: now });
}
function payIncome(cg, now) {
  const inc = L(cg).settings.income ?? INCOME; if (!inc) return cg;
  const ps = { ...psOf(cg) };
  active(cg).forEach((pid) => { ps[pid] = { ...ps[pid], points: Math.min(MAX_POINTS, ps[pid].points + inc) }; });
  return log(flash(put(cg, { ps }), `💰 Νέος γύρος: όλες πήρατε +${inc} πόντους!`, now), `💰 +${inc} πόντοι σε όλες`, now);
}
export function advance(cg, now = Date.now(), rnd = Math.random) {
  const l = L(cg);
  if (l.phase === 'offer_r') return startSabotage(cg, now);
  if (l.phase === 'sabotage_r') return startReaction(cg, now, rnd);
  if (l.phase === 'reaction_r') return startVote(cg, now);
  if (l.phase === 'vote_r') {
    if (l.reveal?.allFound) return endGame(cg, 'squad', 'Το Squad βρήκε όλες τις Bad Girls! 🕵️', now);
    if (l.round >= l.settings.rounds) return endGame(cg, null, null, now);
    return startOffer(payIncome(put(cg, { round: l.round + 1 }), now), false, now, rnd);
  }
  return cg;
}
const DONE = { offer: (p) => p.locked, sabotage: (p) => !!p.action, reaction: (p) => !!p.reaction, vote: (p) => !!p.vote };
export const doneCount = (cg) => { const f = DONE[cg?.lock?.phase]; return f ? active(cg).filter((pid) => f(pOf(cg, pid))).length : 0; };
export const waitingFor = (cg) => { const f = DONE[cg?.lock?.phase]; return f ? active(cg).filter((pid) => !f(pOf(cg, pid))).map((pid) => nm(cg, pid)) : []; };
function maybeAutoEnd(cg, now) {
  const l = L(cg); const f = DONE[l.phase]; const ids = active(cg);
  if (f && ids.length && !l.paused && ids.every((pid) => f(pOf(cg, pid)))) return put(cg, { endsAt: Math.min(l.endsAt, now + 1500) });
  return cg;
}
// Κάθε 250ms από το Tablet: λήξη χρόνου φάσης / αυτόματη συνέχεια αποτελεσμάτων
export function tick(cg, now = Date.now(), rnd = Math.random) {
  if (!isOn(cg)) return cg;
  const l = L(cg);
  if (LK_INPUT.includes(l.phase) && !l.paused && l.endsAt && now >= l.endsAt) return endPhase(cg, now, rnd);
  if (LK_RESULTS.includes(l.phase) && l.settings.auto !== false && !l.paused && l.endsAt && now >= l.endsAt) return advance(put(cg, { endsAt: 0 }), now, rnd);
  return cg;
}
export const secsLeft = (lock, now = Date.now()) => (!lock || !lock.endsAt ? 0 : lock.paused ? Math.ceil((lock.pausedLeft || 0) / 1000) : Math.max(0, Math.ceil((lock.endsAt - now) / 1000)));
export function reactionRule(cg) {
  const l = L(cg); const c = cardOf(l.card);
  if (c && c.rule) return c.rule;
  if (c && c.fail && ((c.kind && c.kind !== 'Αν Αποτύχει') || (c.ruleOnFail && l.lastFailed))) return c.fail;
  const ps = active(cg).map((pid) => pOf(cg, pid)); const parts = [];
  if (ps.some((p) => [1, 2, 3].includes(p.footwear))) parts.push('Όσες φορούν γόβες ή σαγιονάρες παίζουν ΟΡΘΙΕΣ.');
  if (ps.some((p) => p.level >= 1)) parts.push('Όσες έχουν χειροπέδες: κινητό στα δεμένα χέρια, χωρίς τραπέζι.');
  if (ps.some((p) => p.blind)) parts.push('Όσες φορούν μάσκα παίζουν με τις οδηγίες της διπλανής τους.');
  return parts.join(' ') || 'Όλες όρθιες! Οι 2 πιο γρήγορες κερδίζουν Κλειδί.';
}

// ---------- Host (Tablet / Κονσόλα κινητού) ----------
export function hostNext(cg, now = Date.now(), rnd = Math.random) {
  const ph = L(cg).phase;
  if (ph === 'lobby' || ph === 'end') return startMatch(cg, now, rnd);
  if (LK_INPUT.includes(ph)) return endPhase(cg, now, rnd);
  return advance(put(cg, { endsAt: 0 }), now, rnd);
}
export const togglePause = (cg, now = Date.now()) => (L(cg).paused ? resume(cg, now) : pause(cg, now));
export function addTime(cg, s, now = Date.now()) {
  const l = L(cg); if (!LK_INPUT.includes(l.phase)) return cg;
  const d = clamp(s, -30, 60) * 1000;
  return l.paused ? put(cg, { pausedLeft: Math.max(1000, l.pausedLeft + d) }) : put(cg, { endsAt: Math.max(now + 1000, l.endsAt + d) });
}
export function repeatPhase(cg, now = Date.now(), rnd = Math.random) {
  const f = { offer: (c) => startOffer(c, true, now, rnd), sabotage: (c) => startSabotage(c, now), reaction: (c) => startReaction(c, now, rnd), vote: (c) => startVote(c, now) }[L(cg).phase];
  return f ? f(put(cg, { step: L(cg).step - 1 })) : cg;
}
export const chooseNextCard = (cg, id) => put(cg, { nextCard: cardOf(id) ? id : null });
export const setNextReact = (cg, mode) => put(cg, { nextReact: REACT_MODES.includes(mode) ? mode : null });
export const toggleRules = (cg) => put(cg, { showRules: !L(cg).showRules });
export function releaseAll(cg, now = Date.now()) {
  let out = cg;
  order(cg).forEach((pid) => { out = setLevel(out, pid, 0); });
  return log(flash(out, '🔓 ΛΥΣΗ ΟΛΩΝ: λύστε όλα τα δεσίματα!', now), 'Λύση Όλων', now);
}
// Ρυθμίσεις του Host (ίδιες επιλογές με το αρχικό)
export function setting(cg, m = {}, now = Date.now()) {
  const l = L(cg); const s = { ...l.settings, dur: { ...l.settings.dur } };
  let out = cg;
  if (m.hogtie !== undefined) { s.hogtie = !!m.hogtie; if (!s.hogtie) order(cg).forEach((pid) => { if (pOf(out, pid).level === 3) out = setLevel(put(out, { settings: s }), pid, 2); }); }
  if (['auto', '1', '2'].includes(m.bad)) s.bad = m.bad;
  if ([3, 5, 7].includes(Number(m.rounds))) s.rounds = Math.max(Number(m.rounds), LK_INPUT.includes(l.phase) || l.phase.endsWith('_r') ? l.round : 0);
  if ([50, 100, 150, 200].includes(Number(m.startPoints))) s.startPoints = Number(m.startPoints);
  if ([0, 10, 20, 30].includes(Number(m.income))) s.income = Number(m.income);
  if (['random', ...REACT_MODES].includes(m.react)) s.react = m.react;
  let endsAt = L(out).endsAt;
  if (m.auto !== undefined) { s.auto = !!m.auto; if (LK_RESULTS.includes(l.phase)) endsAt = s.auto ? now + LK_RESULT_S[l.phase] * 1000 : 0; }
  if (m.dur && LK_INPUT.includes(m.dur.phase) && [10, 15, 20, 30, 45, 60, 90].includes(Number(m.dur.s))) s.dur[m.dur.phase] = Number(m.dur.s);
  return put(out, { settings: s, endsAt });
}
// Ο Host αλλάζει μια παίκτρια (επίπεδο, χειροπέδες, υπόδημα, μάσκα, στάση, κλειδιά, πόντοι, αφαίρεση)
export function hostPlayer(cg, pid, m = {}, now = Date.now(), rnd = Math.random) {
  const p = pOf(cg, pid); if (!p) return cg;
  let out = cg;
  if (m.kick) { const ps = { ...psOf(cg) }; delete ps[pid]; return log(put(cg, { ps: { ...ps, [pid]: undefined }, order: L(cg).order.filter((x) => x !== pid) }), `${p.name} αφαιρέθηκε`, now); }
  if (m.level !== undefined) { out = setLevel(out, pid, clamp(m.level, 0, 3)); out = log(out, `Host: ${p.name} → ${statusLabel(pOf(out, pid))}`, now); }
  if (LK_CUFF_MODES.includes(m.cuffMode)) out = setP(out, pid, { cuffMode: m.cuffMode });
  if (m.fw !== undefined) out = setP(out, pid, { footwear: clamp(m.fw, 0, 4) });
  if (m.blind !== undefined) out = setP(out, pid, { blind: !!m.blind });
  if (m.pose !== undefined) {
    if (LK_POSES[m.pose]) { out = setLevel(out, pid, Math.max(pOf(out, pid).level, 2)); out = setP(out, pid, { pose: m.pose, poseStep: L(out).step }); } else out = setP(out, pid, { pose: '' });
    out = log(out, `Host: ${p.name} → ${statusLabel(pOf(out, pid))}`, now);
  }
  if (m.randomPick) out = randomPick(out, pid, now, rnd);
  if (m.keys) out = setP(out, pid, { keys: Math.max(0, pOf(out, pid).keys + clamp(m.keys, -1, 1)) });
  if (m.points) out = setP(out, pid, { points: clamp(pOf(out, pid).points + Number(m.points), 0, 200) });
  return out;
}
// «Αλλαγή Στόχου»: η ποινή φεύγει από τη μία και πάει στην άλλη
export function retarget(cg, from, to, now = Date.now()) {
  const l = L(cg); const r = l.reveal;
  if (l.phase !== 'offer_r' || !r || r.success) return cg;
  if (!pOf(cg, from) || !pOf(cg, to) || from === to || !r.victims.includes(from) || r.victims.includes(to)) return cg;
  const c = cardOf(l.card);
  const old = (l.snaps || []).find((x) => x[0] === from)?.[1] || {};
  let out = setP(cg, from, old);
  const snaps = [...(l.snaps || []).filter((x) => x[0] !== from), [to, snap(pOf(out, to))]];
  out = applyEffect(put(out, { snaps }), [to], { ...(c.eff || {}), swap: false });
  const rescue = l.rescue === from ? (pOf(out, to).level === 3 ? to : null) : l.rescue;
  out = put(out, { rescue, reveal: { ...r, victims: r.victims.map((x) => (x === from ? to : x)) } });
  out = notify(out, from, '✅ Η ποινή σου μεταφέρθηκε σε άλλη παίκτρια.', now);
  out = notify(out, to, `⚠️ ΠΟΙΝΗ: ${statusLabel(pOf(out, to))}`, now);
  out = log(flash(out, `🔁 Αλλαγή Στόχου: η ποινή πάει στη ${nm(out, to)}`, now), `Host: Αλλαγή Στόχου ${nm(out, from)} → ${nm(out, to)}`, now);
  if (l.settings.auto !== false) out = put(out, { endsAt: now + LK_RESULT_S.offer_r * 1000 });
  return out;
}
export const confirmTarget = (cg, now = Date.now(), rnd = Math.random) => (L(cg).phase === 'offer_r' ? advance(put(cg, { endsAt: 0 }), now, rnd) : cg);

// ---------- Κινήσεις κινητών (polls.lockx: { at, list:[{ pid, kind, at, t }] }) ----------
// kind: offer:<n> · unlock · act:<type>:<στόχος>:<στόχος2>:<front|back|swap|laces> · col:<rbgy×4>:<ms> · tap:<ms|early> · vote:<pid> · key:<pid> · abil:<pid> · again
export { LOCK_CHOICE };
const COL = { r: 'red', b: 'blue', g: 'green', y: 'yellow' };
export const colCode = (seq) => seq.map((c) => c[0]).join('');
export function applyEvent(cg, pid, kind, now = Date.now()) {
  if (!isOn(cg) || typeof kind !== 'string' || !LOCK_CHOICE.test(kind)) return cg;
  const l = L(cg); const p = pOf(cg, pid); if (!p) return cg;
  const live = p.inMatch && !['lobby', 'end'].includes(l.phase);
  const [op, a1, a2, a3, a4] = kind.split(':');
  const c = cardOf(l.card);
  let out = cg;
  if (op === 'offer') {
    if (l.phase !== 'offer' || !p.inMatch || p.locked) return cg;
    out = setP(out, pid, { offer: clamp(Math.round(Number(a1)), 0, Math.min(c.max, p.points)), locked: true, lockedAt: now });
  } else if (op === 'unlock') {
    if (l.phase !== 'offer' || !p.inMatch) return cg;
    out = setP(out, pid, { locked: false });
  } else if (op === 'act') {
    if (l.phase !== 'sabotage' || !p.inMatch || p.action) return cg;
    const type = a1; const t = a2 || null; const u = a3 || null;
    if (!movesFor(p).includes(type)) return notify(cg, pid, 'Αυτή η κίνηση δεν είναι διαθέσιμη για σένα.', now);
    const T = t && pOf(cg, t); const U = u && pOf(cg, u);
    if (['cuff', 'spy', 'protect'].includes(type) && !(T && T.inMatch && t !== pid)) return notify(cg, pid, 'Διάλεξε στόχο (όχι τον εαυτό σου).', now);
    if (type === 'swap' && !(T && U && t !== u && T.inMatch && U.inMatch)) return notify(cg, pid, 'Διάλεξε 2 διαφορετικές παίκτριες.', now);
    out = setP(out, pid, { action: { type, target: t, target2: u, mode: a4 === 'back' ? 'Πίσω' : a4 === 'front' ? 'Μπροστά' : a4 || '', at: now } });
  } else if (op === 'col' || op === 'tap') {
    if (l.phase !== 'reaction' || !p.inMatch || p.reaction) return cg;
    let r;
    if (op === 'tap') r = a1 === 'early' || l.reactMode !== 'tap' ? { ok: false, early: true, ms: 0, at: now } : { ok: true, early: false, ms: Number(a1), at: now };
    else r = { ok: l.reactMode === 'colors' && a1.split('').map((x) => COL[x]).every((x, i) => x === l.seq[i]), early: false, ms: Number(a2), at: now };
    out = setP(out, pid, { reaction: r });
  } else if (op === 'vote') {
    const T = pOf(cg, a1);
    if (l.phase !== 'vote' || !p.inMatch || !T || !T.inMatch || a1 === pid || T.revealed) return cg;
    out = setP(out, pid, { vote: a1 });
  } else if (op === 'key') {
    const T = pOf(cg, a1);
    if (!live || p.keys < 1 || !T || !T.inMatch || T.level === 0) return cg;
    out = setP(out, pid, { keys: p.keys - 1 });
    if (p.jammed) { out = setP(out, pid, { jammed: false }); out = notify(out, pid, '🔒 KEY JAM! Μια Bad Girl μπλόκαρε το Κλειδί σου.', now); return log(flash(out, '🔒 Ένα Κλειδί Απελευθέρωσης μπλοκαρίστηκε!', now), `Key Jam: ${p.name}`, now); }
    out = T.pose ? setP(out, a1, { pose: '' }) : setLevel(out, a1, T.level - 1);
    out = log(flash(out, `🗝️ Κλειδί: η ${T.name} τώρα: ${statusLabel(pOf(out, a1))}`, now), `Κλειδί: ${p.name} → ${T.name}`, now);
    if (a1 !== pid) out = notify(out, a1, `🗝️ Η ${p.name} σε έλυσε! Τώρα: ${statusLabel(pOf(out, a1))}`, now);
  } else if (op === 'abil') {
    const t = a1; const T = pOf(cg, t);
    if (!live || p.abilityUsed || !p.ability || !T || !T.inMatch) return cg;
    if (p.ability === 'masterKey') { if (T.level === 0) return cg; out = setLevel(setP(out, t, { pose: '' }), t, 0); out = flash(out, `✨ Μυστικό Κλειδί! Η ${T.name} απελευθερώθηκε.`, now); }
    if (p.ability === 'shoeSwitch') {
      if (t === pid) return cg;
      if (p.level > 0) { out = setLevel(out, pid, p.level - 1); out = raise(out, t, Math.min(maxLevel(out), pOf(out, t).level + 1)); }
      const fp = pOf(out, pid).footwear; out = setP(setP(out, pid, { footwear: pOf(out, t).footwear }), t, { footwear: fp });
      out = flash(out, `🔄 Αλλαγή Στόχου! Μια ποινή μεταφέρθηκε στη ${T.name}.`, now);
    }
    if (p.ability === 'ambush') {
      if (t === pid || T.level < 1) return notify(cg, pid, 'Ο στόχος πρέπει να έχει ήδη χειροπέδες.', now);
      if (T.level >= maxLevel(cg)) return notify(cg, pid, 'Η παίκτρια είναι ήδη στο ανώτατο επίπεδο. Διάλεξε άλλη.', now);
      out = raise(out, t, maxLevel(out)); out = notify(out, t, `🪢 ΑΙΦΝΙΔΙΟ ΔΕΣΙΜΟ: ${statusLabel(pOf(out, t))}!`, now); out = flash(out, `🪢 ΑΙΦΝΙΔΙΟ ΔΕΣΙΜΟ στη ${T.name}!`, now);
    }
    if (p.ability === 'keyJam') { if (t === pid) return cg; out = setP(out, t, { jammed: true }); out = notify(out, pid, `🔒 Το επόμενο Κλειδί της ${T.name} θα μπλοκαριστεί.`, now); }
    out = setP(out, pid, { abilityUsed: true });
    out = log(out, `Ικανότητα ${LK_ABILITIES[p.ability].name}: ${p.name} → ${T.name}`, now);
  } else if (op === 'again') {
    out = flash(out, `🔁 Η ${p.name} θέλει νέα παρτίδα!`, now);
  }
  if (LK_INPUT.includes(L(out).phase)) out = maybeAutoEnd(out, now);
  return out;
}
// Το Tablet καλεί αυτή τη συνάρτηση σε κάθε αλλαγή· εφαρμόζει μόνο ό,τι είναι νεότερο από το lock.evSeen.
export function applyPhoneEvents(cg, polls = {}, now = Date.now()) {
  if (!isOn(cg)) return cg;
  const list = Array.isArray(polls?.lockx?.list) ? polls.lockx.list : [];
  const fresh = list.filter((e) => Number(e?.t) > (cg.lock.evSeen || 0) && Number(e.at) === Number(cg.lock.at)).sort((a, b) => a.t - b.t);
  if (!fresh.length) return cg;
  let out = cg;
  for (const e of fresh) out = applyEvent(out, e.pid, e.kind, now);
  return put(out, { evSeen: Math.max(...fresh.map((e) => Number(e.t) || 0), cg.lock.evSeen || 0) });
}

// ---------- Πρόβα: οι εικονικές παίζουν με τις ΙΔΙΕΣ κινήσεις των κινητών ----------
export function botMoves(cg, bots = [], now = Date.now(), rnd = Math.random) {
  if (!isOn(cg)) return cg;
  const l = L(cg); let out = cg;
  for (const pid of bots) {
    const p = pOf(out, pid); if (!p || !p.inMatch) continue;
    const others = active(out).filter((x) => x !== pid);
    if (l.phase === 'offer' && !p.locked) out = applyEvent(out, pid, `offer:${Math.floor(rnd() * (Math.min(cardOf(l.card).max, p.points) + 1))}`, now);
    else if (l.phase === 'sabotage' && !p.action) {
      const mv = movesFor(p); const type = rand(mv, rnd);
      const [t, u] = shuffle(others, rnd);
      out = applyEvent(out, pid, type === 'swap' ? `act:swap:${t}:${u || pid}:${rnd() < 0.5 ? 'swap' : 'laces'}` : type === 'wait' ? 'act:wait:::' : `act:${type}:${t}::${rnd() < 0.5 ? 'front' : 'back'}`, now);
    } else if (l.phase === 'reaction' && !p.reaction) {
      const good = rnd() < 0.7;
      out = applyEvent(out, pid, l.reactMode === 'tap' ? (good ? `tap:${200 + Math.floor(rnd() * 900)}` : 'tap:early') : `col:${good ? colCode(l.seq) : 'rrrr'}:${1500 + Math.floor(rnd() * 4000)}`, now);
    } else if (l.phase === 'vote' && !p.vote) {
      const o = others.filter((x) => !pOf(out, x).revealed); if (o.length) out = applyEvent(out, pid, `vote:${rand(o, rnd)}`, now);
    } else if (l.phase === 'reaction_r' && p.keys > 0) {
      const tied = active(out).filter((x) => pOf(out, x).level > 0); if (tied.length) out = applyEvent(out, pid, `key:${rand(tied, rnd)}`, now);
    } else if (l.phase === 'sabotage_r' && !p.abilityUsed && l.round >= 2 && rnd() < 0.5) {
      const ok = p.ability === 'masterKey' ? active(out).filter((x) => pOf(out, x).level > 0) : p.ability === 'ambush' ? others.filter((x) => pOf(out, x).level >= 1 && pOf(out, x).level < maxLevel(out)) : others;
      if (ok.length) out = applyEvent(out, pid, `abil:${rand(ok, rnd)}`, now);
    }
  }
  return out;
}

// ---------- Φωτογραφίες ----------
export const stKey = (p) => (p?.pose ? `pose-${p.pose}` : `level-${p?.level || 0}`);
export const PHASE_PHOTO = { lobby: 'phase-1', offer: 'phase-2', offer_r: 'phase-2', sabotage: 'phase-3', sabotage_r: 'phase-3', reaction: 'phase-4', reaction_r: 'phase-4', vote: 'phase-5', vote_r: 'phase-5', end: 'end' };
