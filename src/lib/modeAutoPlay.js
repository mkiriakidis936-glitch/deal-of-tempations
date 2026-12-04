// 13.3.0 · Πλήρης αυτόματη πρόβα για Classic, Arrest Heist, Pajama Lockdown, Pajama Heist & Arrest, Villa Takeover.
// Ο «σκηνοθέτης» (Admin → Πρόβα) παίζει ό,τι θα πατούσε η διοργανώτρια στο Tablet, με ΤΙΣ ΙΔΙΕΣ συναρτήσεις μηχανισμού
// (boardEngine, villaEngine, gameLogic) και τα ίδια πεδία που διαβάζουν TV και κινητά.
// Καθαρή συνάρτηση: autoPlayStep(state) → { key, wait, label, patch } ή null (τέλος). Το patch είναι statePatch για τον server.
// Τα αντικείμενα που αλλάζουν στέλνονται ΟΛΟΚΛΗΡΑ (ο server συγχωνεύει)· οι λίστες αντικαθίστανται.

import * as BE from './boardEngine.js';
import * as V from './villaEngine.js';
import { timerStart, timerAdd } from './modeTimer.js';
import { LOUNGE_RULES } from '../data/modes/loungeContent.js';
import { HOSTAGE_QUESTIONS, HOSTAGE_NEEDED, WRONG_ANSWER_PENALTY, LOCKDOWN_SECONDS } from '../data/modes/lockdownContent.js';
import { VILLA_POINTS } from '../data/modes/villaContent.js';
import { ARREST_HEIST_DARES, ARREST_HEIST_TRUTHS, ULTIMATE_TRUTHS } from '../data/gameContent.js';
import {
  rollDice, drawCard, getBoardSquare, applyPenaltyStep, isFullyRestrained, getCurrentPenalty,
  addHistory, assignChief, calculateMostWanted, applyGlitchEffect,
} from '@/lib/gameLogic';

export const AUTO_PLAY_MODES = ['classic', 'arrest_heist', 'lockdown', 'marathon_4h', 'villa_takeover'];
const SPEED = { normal: 1, fast: 0.35 };
// Μήκος της πρόβας: όσο χρειάζεται για να φανούν όλα τα στάδια, όχι μια ολόκληρη αληθινή βραδιά.
export const ROUNDS = { classic: 3, lounge: 5 };

const pickR = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const nameOf = (state, id) => (state.players || []).find((p) => p.id === id)?.name || '—';
// Γραμμή στο ημερολόγιο της βραδιάς (ίδιο σχήμα με το log() του Tablet).
export const withLog = (state, text, now = Date.now()) => [{ t: now, text: String(text).slice(0, 200) }, ...((state.mg || {}).log || [])].slice(0, 60);

export function autoPlayStep(state, { now = Date.now(), rnd = Math.random, speed = 'fast' } = {}) {
  if (!state || state.stopActive || state.mg?.stop || state.mg?.finishedAll || state.rehearsalDone) return null;
  const k = SPEED[speed] || SPEED.fast;
  const step = (key, ms, label, make) => ({ key, wait: Math.round(ms * k), label, patch: () => make() });
  const mg = state.mg || {};
  const mgWith = (extra, text) => ({ mg: { ...extra, log: withLog(state, text, now) } });
  switch (state.mode) {
    case 'marathon_4h': return loungeStep(state, mg, { now, rnd, step, mgWith });
    case 'lockdown': return lockdownStep(state, mg, { now, rnd, step, mgWith });
    case 'villa_takeover': return villaStep(state, mg, { now, rnd, step, mgWith });
    case 'classic': return withHistoryLog(state, classicStep(state, { now, rnd, step }), now);
    case 'arrest_heist': return withHistoryLog(state, arrestStep(state, { now, rnd, step }), now);
    default: return null;
  }
}

// Classic / Arrest Heist γράφουν «history»· για το ημερολόγιο της πρόβας βγάζουμε και μια ανθρώπινη γραμμή.
const TEAM = { A: 'Alpha', B: 'Beta' };
export function describeEvent(ev = {}) {
  const p = ev.player || '';
  switch (ev.type) {
    case 'move': return `🎲 ${p} έφερε ${ev.dice} → τετράγωνο ${ev.position}${ev.squareType ? ` (${ev.squareType})` : ''}`;
    case 'success': return `✅ ${p}: «${ev.card || 'κάρτα'}» — επιτυχία`;
    case 'fail': return `❌ ${p}: «${ev.card || 'κάρτα'}» — ποινή${ev.penalty ? `: ${ev.penalty}` : ''}`;
    case 'immunity_used': return `🛡️ ${p} χρησιμοποίησε ασυλία`;
    case 'glitch': return `⚡ Glitch: ${ev.card || ''}`;
    case 'interrogation': return `🚔 Ανάκριση ${p} · ${ev.detail || ''}`;
    case 'release': return `🔓 ${p} απελευθερώθηκε`;
    case 'finale_truth': return `👑 Τελική αλήθεια για την ${p}`;
    case 'finale_complete': return `🏁 Το φινάλε ολοκληρώθηκε — Πιο Καταζητούμενη: ${p}`;
    case 'choice': return `🎯 Team ${TEAM[ev.team] || ev.team}: ${p} διάλεξε ${ev.detail}`;
    case 'dare_success': return `🔥 ${p} πέτυχε το Θάρρος`;
    case 'dare_fail': return `❌ ${p} απέτυχε στο Θάρρος`;
    case 'truth_answered': return `💬 ${p} απάντησε — +1 πόντος στην Team ${TEAM[ev.team] || ev.team}`;
    case 'truth_refused': return `🤐 ${p} αρνήθηκε την αλήθεια`;
    case 'penalty': return `⛓️ ${p} → σκαλί ποινής ${ev.step}`;
    case 'vault_unlocked': return `🔓 Το θησαυροφυλάκιο άνοιξε — νικά η Team ${TEAM[ev.team] || ev.team}`;
    case 'rehearsal': return `🎬 ${ev.detail || ''}`;
    default: return ev.detail || ev.type || '';
  }
}
function withHistoryLog(state, st, now) {
  if (!st) return st;
  return {
    ...st,
    patch: () => {
      const out = st.patch();
      // Νέες εγγραφές = όσες δεν υπήρχαν πριν (το ιστορικό μπαίνει από πάνω και κόβεται στις 50).
      const seen = new Set((state.history || []).map((h) => JSON.stringify(h)));
      const fresh = (out.history || []).filter((h) => !seen.has(JSON.stringify(h))).reverse();
      const lines = (fresh.length ? fresh : [{ type: 'rehearsal', detail: st.label }]).map(describeEvent).filter(Boolean);
      let log = (state.mg || {}).log || [];
      for (const text of lines) log = [{ t: now, text: String(text).slice(0, 200) }, ...log];
      return { ...out, mg: { ...(out.mg || {}), log: log.slice(0, 60) } };
    },
  };
}

// ---------- Pajama Heist & Arrest (ταμπλό λείας) ----------
function loungeStep(state, mg, { now, rnd, step, mgWith }) {
  const players = state.players || [];
  const R = mg.lounge?.rules ? { ...LOUNGE_RULES, ...mg.lounge.rules } : LOUNGE_RULES;
  if (!mg.lounge) return step('lg-init', 20000, '🎲 Στήσιμο ταμπλό', () => mgWith({ lounge: BE.createBoard(players, R, { rng: rnd, now }) }, '🎲 Το ταμπλό στήθηκε — ξεκινά το Ληστεία με Πιτζάμες'));
  const lg = mg.lounge;
  if (lg.finale) {
    if (!lg.finale.winner) {
      const w = BE.rankByLoot(lg, players, R)[0];
      return step('lg-solve', 12000, '🔓 Κάποια λύνει τον γρίφο', () => mgWith({ lounge: { ...lg, finale: { ...lg.finale, winner: w.id, solvedAt: now } } }, `🔓 ${w.name} έλυσε πρώτη τον γρίφο (κωδικός ${lg.finale.code})`));
    }
    return step('lg-crown', 8000, '👑 Στέψη', () => mgWith({ lounge: { ...lg, queen: lg.finale.winner }, loungeQueen: lg.finale.winner, finishedAll: true }, `👑 ${nameOf(state, lg.finale.winner)} — Βασίλισσα της βραδιάς`));
  }
  if (lg.card) {
    const c = lg.card;
    if (c.finale) return step(`lg-fincard:${c.at}`, 5000, '👑 Ξυπόλητη Απόδραση', () => mgWith({ lounge: BE.startFinale(lg, players, R, { now }) }, '👑 Η ΞΥΠΟΛΗΤΗ ΑΠΟΔΡΑΣΗ ξεκίνησε!'));
    if (c.market) return step(`lg-market:${c.at}`, 7000, '🕶️ Μαύρη Αγορά', () => mgWith({ lounge: { ...lg, card: null } }, `🕶️ ${nameOf(state, c.pid)} πέρασε από τη Μαύρη Αγορά`));
    const ok = rnd() < 0.65;
    return step(`lg-card:${c.at}`, 9000, '🎴 Αποτέλεσμα κάρτας', () => mgWith({ lounge: BE.resolveCard(lg, R, ok) }, c.pass ? `⏭️ ${nameOf(state, c.pid)}: ΠΑΣΟ` : `${ok ? '✅' : '❌'} ${nameOf(state, c.pid)}: «${c.title}»`));
  }
  if (lg.interro) {
    const it = lg.interro;
    const ans = rnd() < 0.6 ? 'truth' : 'lie';
    return step(`lg-int:${it.id}:${it.idx}`, 6000, '🚔 Ανάκριση', () => {
      const { lounge, verdict } = BE.answerInterrogation(lg, R, ans, { now });
      return mgWith({ lounge }, verdict ? `⚖️ Ετυμηγορία ${nameOf(state, it.pid)}: ${verdict.title || verdict.key}` : `🚔 Ανάκριση ${nameOf(state, it.pid)} · ερώτηση ${it.idx + 1}: ${ans === 'truth' ? 'ΑΛΗΘΕΙΑ' : 'ΨΕΜΑ'}`);
    });
  }
  if (lg.tickle) {
    const t = lg.tickle; const held = rnd() < 0.5;
    return step(`lg-tickle:${t.at}`, Math.min(20000, (t.secs || 45) * 1000), '🪶 Γαργάλημα', () => {
      let out = { ...lg, tickle: null, tally: BE.bump(lg, t.pid, held ? { ticklesHeld: 1 } : { ticklesLost: 1 }).tally };
      if (!held) out = { ...out, stats: BE.updateStat(out, R, t.pid, (s) => ({ footwear: Math.max(0, s.footwear - 1), stars: Math.min(5, s.stars + 1) })).stats };
      return mgWith({ lounge: out }, `🪶 ${nameOf(state, t.pid)}: ${held ? 'άντεξε σιωπηλά!' : 'γέλασε — +1⭐ −1 κάλτσα'}`);
    });
  }
  if (lg.mission?.pid) {
    const m = lg.mission;
    return step(`lg-mission:${m.until}`, 8000, '🩴 Slipper Snatch', () => mgWith({ lounge: { ...BE.bump(lg, m.pid, { missions: 1 }), mission: null, stats: BE.updateStat(lg, R, m.pid, (s) => ({ loot: s.loot + 1000 })).stats } }, `🩴 ${nameOf(state, m.pid)} ολοκλήρωσε το Slipper Snatch · +1.000€`));
  }
  const rolls = Object.values(lg.tally || {}).reduce((n, t) => n + (t.rolls || 0), 0);
  const perRound = Math.max(1, players.length);
  const phases = R.phases?.length || 1;
  // Φάσεις: προχωρούν ισομερώς στη διάρκεια της πρόβας· η τελευταία είναι το φινάλε.
  const wantPhase = Math.min(phases - 2, Math.floor(rolls / Math.max(1, Math.ceil((ROUNDS.lounge * perRound) / Math.max(1, phases - 1)))));
  if (wantPhase > (lg.phase || 0)) return step(`lg-phase:${wantPhase}`, 3000, '🎬 Επόμενη φάση', () => mgWith({ lounge: { ...lg, phase: wantPhase, phaseAt: now } }, `🎬 Φάση ${wantPhase + 1}: ${R.phases[wantPhase]?.name || ''}`));
  if (rolls >= ROUNDS.lounge * perRound) return step('lg-finale', 6000, '👑 Ξυπόλητη Απόδραση', () => mgWith({ lounge: BE.startFinale(lg, players, R, { now }) }, '👑 Η ΞΥΠΟΛΗΤΗ ΑΠΟΔΡΑΣΗ ξεκίνησε!'));
  if (rolls > 0 && (lg.turn || 0) === 0 && (lg.round || 1) <= Math.floor(rolls / perRound)) {
    return step(`lg-round:${rolls}`, 3000, '👮 Νέος γύρος', () => mgWith({ lounge: BE.newRound(lg, players, { rng: rnd }) }, '👮 Νέος γύρος — νέος Αστυνόμος'));
  }
  const cur = BE.currentPlayer(lg, players);
  return step(`lg-roll:${rolls}`, 6000, `🎲 Ζαριά: ${cur?.name || ''}`, () => {
    const { lounge, event } = BE.applyRoll(lg, players, R, { rng: rnd, now });
    const sq = R.squares?.[event?.square];
    return mgWith({ lounge }, event ? `🎲 ${nameOf(state, event.pid)} έφερε ${event.d} → ${sq?.icon || ''} ${sq?.name || event.square}` : '🎲 —');
  });
}

// ---------- Pajama Lockdown (60′ απόδραση) ----------
function lockdownStep(state, mg, { now, rnd, step, mgWith }) {
  const players = state.players || [];
  const ld = mg.ld || { stage: 'init' };
  const hostage = players[(ld.hostageIdx ?? 0) % Math.max(1, players.length)];
  const revealed = ld.revealed || [false, false, false, false];
  if (!ld.stage || ld.stage === 'init') {
    return step('ld-start', 20000, '🚨 Έναρξη Κλειδώματος', () => mgWith({ timer: timerStart(LOCKDOWN_SECONDS, now), ld: { ...ld, stage: 'l1', hostageIdx: ld.hostageIdx ?? 0, revealed: [false, false, false, false], correct: 0, wrong: 0, qOrder: HOSTAGE_QUESTIONS.map((_, i) => i), qi: 0 } }, `🚨 ΤΟ ΚΛΕΙΔΩΜΑ ΜΕ ΠΙΤΖΑΜΕΣ ΞΕΚΙΝΗΣΕ — όμηρος: ${hostage?.name || ''}`));
  }
  if (ld.stage === 'l1') {
    const ok = rnd() < 0.7;
    const qi = ld.qi || 0;
    return step(`ld-q:${qi}`, 7000, '⛓️ Ερώτηση στην όμηρο', () => {
      const q = HOSTAGE_QUESTIONS[qi % HOSTAGE_QUESTIONS.length];
      const qText = typeof q === 'string' ? q : (q?.q || q?.text || '');
      if (ok) {
        const c = (ld.correct || 0) + 1;
        if (c >= HOSTAGE_NEEDED) return mgWith({ ld: { ...ld, correct: c, qi: qi + 1, stage: 'l2', revealed: [true, ...revealed.slice(1)] } }, '🔓 Το Επίπεδο 1 ολοκληρώθηκε — 1ο ψηφίο');
        return mgWith({ ld: { ...ld, correct: c, qi: qi + 1 } }, `✅ Σωστή απάντηση (${c}/${HOSTAGE_NEEDED})${qText ? ` — «${qText.slice(0, 60)}»` : ''}`);
      }
      return mgWith({ ld: { ...ld, wrong: (ld.wrong || 0) + 1, qi: qi + 1 }, timer: timerAdd(mg.timer, -WRONG_ANSWER_PENALTY) }, `❌ Λάθος απάντηση — −${WRONG_ANSWER_PENALTY / 60}′ στον χρόνο`);
    });
  }
  if (ld.stage === 'l2') {
    const i = revealed.findIndex((v, n) => n > 0 && !v);
    const names = { 1: '🙈 Τυφλή Αναγνώριση Ποδιού λύθηκε — 2ο ψηφίο', 2: '🤫 Κλείδωμα Εξομολόγησης — 3ο ψηφίο', 3: '🎧 Ηχητικό Στοιχείο-Ψίθυρος λύθηκε — 4ο ψηφίο' };
    if (i > 0) return step(`ld-l2:${i}`, 12000, names[i].split(' —')[0], () => mgWith({ ld: { ...ld, revealed: revealed.map((v, n) => (n === i ? true : v)) } }, names[i]));
    return step('ld-l3', 4000, '🧦 Επίπεδο 3', () => mgWith({ ld: { ...ld, stage: 'l3' } }, '🧦 Επίπεδο 3 — Μεταμεσονύχτια Ληστεία Καλτσών'));
  }
  if (ld.stage === 'l3') {
    const ok = rnd() < 0.75;
    return step(`ld-sock:${ld.sockTries || 0}`, 15000, '🧦 Μεταμεσονύχτια Ληστεία Καλτσών', () => (ok
      ? mgWith({ ld: { ...ld, stage: 'exit' } }, '🧦 Η Μεταμεσονύχτια Ληστεία Καλτσών πέτυχε')
      : mgWith({ ld: { ...ld, sockTries: (ld.sockTries || 0) + 1 }, timer: timerAdd(mg.timer, -60) }, '🧦 Η Ληστεία Καλτσών απέτυχε — −1′, ξανά')));
  }
  if (ld.stage === 'exit') return step('ld-exit', 10000, '🔢 Κωδικός εξόδου', () => mgWith({ ld: { ...ld, stage: 'won' } }, '🎆 Ο ΚΩΔΙΚΟΣ ΕΞΟΔΟΥ είναι σωστός — ΞΕΚΛΕΙΔΩΘΗΚΕ!'));
  if (ld.stage === 'won' || ld.stage === 'lost') return step(`ld-end:${ld.stage}`, 10000, '🏁 Τίτλοι τέλους', () => mgWith({ lockdownResult: ld.stage, finishedAll: true }, ld.stage === 'won' ? '🏆 Η ομάδα δραπέτευσε — τέλος' : '🏁 Τέλος Κλειδώματος'));
  return null;
}

// ---------- Villa Takeover 48/72 ----------
function villaStep(state, mg, { now, rnd, step, mgWith }) {
  const players = state.players || [];
  if (!mg.villa) return step('v-init', 20000, '🏝️ Έναρξη Βίλας', () => mgWith({ villa: V.initVilla(players, { rng: rnd, now }) }, '🏝️ Η Κατάληψη της Βίλας ξεκίνησε'));
  const v = mg.villa;
  const no = v.sq || 1;
  const sq = V.squareAt(no, v);
  const last = V.lastSquare(v);
  const scores = mg.scores || {};
  const top = () => [...players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))[0];
  if (v.queen || mg.villaQueen) return step('v-end', 8000, '🏁 Τέλος', () => mgWith({ finishedAll: true }, '🏁 Η βίλα έκλεισε — τέλος πρόβας'));
  // Τελικός κωδικός: μία παίκτρια βρίσκει τον κωδικό.
  if (sq?.finale === 'code' && !v.winner) {
    const p = pickR(players, rnd);
    return step(`v-code:${no}`, 9000, '🔢 Παράκαμψη Κλειδώματος', () => mgWith({ villa: V.tryCode(v, p.id, v.code, now).villa }, `🔓 Παράκαμψη Κλειδώματος από τη ${p.name}`));
  }
  // Round Strip τετραγώνου.
  if (sq?.action === 'strip' && (v.strip || 0) < (sq.step || 0)) return step(`v-strip:${no}`, 5000, '👟 Γύρος Αφαίρεσης', () => mgWith({ villa: V.setStrip(v, sq.step, now) }, `👟 Γύρος Αφαίρεσης ${sq.step}/4`));
  if (sq && !(v.done || {})[no]) {
    const p = pickR(players, rnd);
    const r = rnd(); const outcome = r < 0.6 ? 'win' : r < 0.9 ? 'lose' : 'pass';
    const pts = V.pointsFor(sq, outcome);
    return step(`v-res:${no}`, no === 1 && !Object.keys(v.done || {}).length ? 20000 : 7000, `#${no} ${sq.title || ''}`, () => {
      let out = { ...v, done: { ...(v.done || {}), [no]: { pid: p.id, outcome, at: now } }, card: null };
      if (outcome === 'win' && sq.type === 'penalty') out = V.addKarma(out, p.id, 1);
      return mgWith({ villa: out, ...(pts ? { scores: { ...scores, [p.id]: (scores[p.id] || 0) + pts } } : {}) },
        `${outcome === 'win' ? '✅' : outcome === 'lose' ? '❌' : '⏭'} ${p.name} · #${no} ${sq.title || ''} · ${outcome === 'pass' ? 'ΠΑΣΟ' : outcome === 'win' ? 'επιτυχία' : 'αποτυχία'}${pts ? ` (${pts > 0 ? '+' : ''}${pts})` : ''}`);
    });
  }
  if (no < last) {
    const next = V.squareAt(no + 1, v);
    return step(`v-next:${no}`, 3500, `➡️ Τετράγωνο #${no + 1}`, () => mgWith({ villa: V.advance(v, now) }, `➡️ Τετράγωνο #${no + 1}: ${next?.title || ''}`));
  }
  const q = top();
  return step('v-crown', 8000, '👑 Βασίλισσα της Βίλας', () => mgWith({ villa: V.pushAlert({ ...v, queen: q.id, revealed: true, awards: { ...(v.awards || {}) } }, { title: 'Η ΜΕΓΑΛΗ ΝΙΚΗΤΡΙΑ', text: `Βασίλισσα της Βίλας: ${q.name}` }, now), villaQueen: q.id }, `👑 Βασίλισσα της Βίλας: ${q.name}`));
}
// Για tests/έλεγχο: οι βαθμοί υπάρχουν για κάθε τύπο τετραγώνου.
export const villaPointTypes = () => Object.keys(VILLA_POINTS);

// ---------- Classic (περιπολία → ανάκριση → φινάλε) ----------
function classicStep(state, { now, rnd, step }) {
  const players = state.players || [];
  const hist = (s, ev) => addHistory(s, ev);
  const ac = state.auto || {}; // ο σκηνοθέτης κρατά τη «φάση» του γύρου εδώ (ορατό μόνο στην πρόβα)
  if (!state.stage || state.stage === 0) return step('c-start', 20000, '🚓 Έναρξη περιπολίας', () => ({ stage: 1, auto: { phase: 'roll' }, history: hist(state, { type: 'rehearsal', detail: 'Έναρξη περιπολίας' }) }));
  if (state.stage === 1) {
    const idx = state.currentPlayerIndex || 0;
    const cur = players[idx];
    if (!cur) return null;
    if ((state.round || 1) > ROUNDS.classic) {
      return step('c-tofinale', 5000, '👑 Φινάλε', () => ({ stage: 3, auto: { phase: 'final', fi: 0 }, activeCard: null, cardAction: null, history: hist(state, { type: 'rehearsal', detail: 'Τέλος περιπολίας — φινάλε για την Πιο Καταζητούμενη' }) }));
    }
    if (ac.phase === 'card' && state.activeCard) {
      const ok = rnd() < 0.6;
      return step(`c-res:${state.round}:${idx}`, 9000, '🎴 Αποτέλεσμα κάρτας', () => {
        let ps = players.map((p) => ({ ...p, bounty: p.bounty || 0 }));
        let me = { ...ps[idx] };
        let history;
        if (ok) {
          if (state.cardAction === 'street_dare') me.bounty += 500 * (state.doubleBountyNextRound ? 2 : 1);
          ps[idx] = me;
          history = hist({ ...state, players: ps }, { type: 'success', player: me.name, card: state.activeCard?.name });
        } else if (me.immunity) {
          ps[idx] = { ...me, immunity: false };
          history = hist({ ...state, players: ps }, { type: 'immunity_used', player: me.name });
        } else {
          me = applyPenaltyStep(me);
          ps[idx] = me;
          history = hist({ ...state, players: ps }, { type: 'fail', player: me.name, card: state.activeCard?.name, penalty: getCurrentPenalty(me)?.label });
          if (isFullyRestrained(me)) return { players: ps, history, stage: 2, auto: { phase: 'interro', qi: 0, pid: me.id }, activeCard: drawCard('hardcore'), cardAction: 'hardcore' };
        }
        return { players: ps, history, auto: { phase: 'next' } };
      });
    }
    if (ac.phase === 'rolled') {
      const choice = rnd() < 0.5 ? 'street_truth' : 'street_dare';
      return step(`c-card:${state.round}:${idx}`, 5000, '🎴 Κάρτα δρόμου', () => ({ activeCard: drawCard(choice), cardAction: choice, auto: { phase: 'card' } }));
    }
    if (ac.phase === 'glitch' && state.glitchCard) {
      return step(`c-glitch:${state.round}:${idx}`, 6000, '⚡ Glitch', () => {
        const { players: ps, extra } = applyGlitchEffect(state, state.glitchCard);
        return { players: ps, ...extra, activeCard: state.glitchCard, glitchCard: null, history: hist({ ...state, players: ps }, { type: 'glitch', card: state.glitchCard?.name, player: cur.name }), auto: { phase: 'next' } };
      });
    }
    if (ac.phase === 'next') {
      return step(`c-next:${state.round}:${idx}`, 5000, '➡️ Επόμενη παίκτρια', () => {
        const nextIdx = (idx + 1) % players.length;
        let ps = players.map((p) => ({ ...p, bounty: p.bounty || 0 }));
        if (nextIdx === 0) ps = assignChief(ps);
        return { players: ps, currentPlayerIndex: nextIdx, round: nextIdx === 0 ? (state.round || 1) + 1 : (state.round || 1), diceValue: null, activeCard: null, cardAction: null, glitchCard: null, doubleBountyNextRound: false, auto: { phase: 'roll' } };
      });
    }
    return step(`c-roll:${state.round}:${idx}`, 6000, `🎲 Ζαριά: ${cur.name}`, () => {
      const dice = rollDice();
      const pos = ((cur.position || 0) + dice) % 44;
      const ps = players.map((p, i) => (i === idx ? { ...p, position: pos } : p));
      const sq = getBoardSquare(pos);
      return {
        players: ps, diceValue: dice, diceRoll: { value: dice, at: now, name: cur.name },
        activeCard: null, cardAction: null, glitchCard: sq?.type === 'glitch' ? drawCard('glitch') : null,
        history: hist(state, { type: 'move', player: cur.name, dice, position: pos, squareType: sq?.type }),
        auto: { phase: sq?.type === 'glitch' ? 'glitch' : 'rolled' },
      };
    });
  }
  if (state.stage === 2) {
    const tied = players.find((p) => p.id === ac.pid) || players.find((p) => isFullyRestrained(p)) || players[state.currentPlayerIndex || 0];
    const qi = ac.qi || 0;
    if (qi < 3) {
      return step(`c-int:${qi}`, 8000, `🚔 Ανάκριση: ${tied?.name || ''}`, () => ({ activeCard: drawCard('hardcore'), cardAction: 'hardcore', auto: { ...ac, phase: 'interro', qi: qi + 1, pid: tied?.id }, history: hist(state, { type: 'interrogation', player: tied?.name, detail: `Ερώτηση ${qi + 1}/3` }) }));
    }
    const mostWanted = calculateMostWanted(players)?.id === tied?.id;
    return step('c-release', 6000, '🔓 Απελευθέρωση', () => {
      const ps = players.map((p) => (p.id === tied?.id ? { ...p, penaltyStep: Math.max(0, (p.penaltyStep || 0) - 2) } : p));
      return { players: ps, history: hist({ ...state, players: ps }, { type: 'release', player: tied?.name }), activeCard: null, cardAction: null, ...(mostWanted ? { stage: 3, auto: { phase: 'final', fi: 0 } } : { stage: 1, auto: { phase: 'next' } }) };
    });
  }
  if (state.stage === 3) {
    const fi = ac.fi || 0;
    const mw = calculateMostWanted(players);
    if (fi < Math.min(3, ULTIMATE_TRUTHS.length)) {
      return step(`c-final:${fi}`, 8000, '👑 Τελική αλήθεια', () => ({ activeCard: { name: `Τελική αλήθεια ${fi + 1}`, text: ULTIMATE_TRUTHS[fi]?.text || ULTIMATE_TRUTHS[fi]?.q || String(ULTIMATE_TRUTHS[fi] || '') }, cardAction: 'ultimate', auto: { phase: 'final', fi: fi + 1 }, history: hist(state, { type: 'finale_truth', player: mw?.name }) }));
    }
    return step('c-end', 8000, '🏁 Τέλος', () => ({ rehearsalDone: true, activeCard: null, cardAction: null, history: hist(state, { type: 'finale_complete', player: mw?.name }) }));
  }
  return null;
}

// ---------- Arrest Heist (Alpha vs Beta, 6 γύροι → Grand Heist) ----------
function arrestStep(state, { now, rnd, step }) {
  const players = state.players || [];
  const ac = state.auto || {};
  const hist = (s, ev) => addHistory(s, ev);
  if (!state.stage || state.stage === 0) return step('a-start', 20000, '🚨 Έναρξη', () => ({ stage: 1, round: 1, currentTeam: 'A', auto: { phase: 'choose' }, history: hist(state, { type: 'rehearsal', detail: 'Έναρξη: Σύλληψη & Ληστεία' }) }));
  const team = state.currentTeam || 'A';
  const opp = team === 'A' ? 'B' : 'A';
  const key = team === 'A' ? 'teamA' : 'teamB';
  const oppKey = team === 'A' ? 'teamB' : 'teamA';
  const leaderOf = (t) => players.find((p) => p.team === t && p.isLeader) || players.find((p) => p.team === t);
  const leader = leaderOf(team);
  const oppLeader = leaderOf(opp);
  const maxSteps = 6;
  const penalize = (target, ev) => {
    const n = Math.min((target?.penaltyStep || 0) + 1, maxSteps);
    const ps = players.map((p) => (p.id === target?.id ? { ...p, penaltyStep: n } : p));
    const h1 = hist(state, ev);
    return { players: ps, history: hist({ ...state, history: h1 }, { type: 'penalty', player: target?.name, step: n, team: target?.team }) };
  };
  if (state.stage === 1) {
    const r = state.round || 1;
    if (ac.phase === 'dare') {
      const ok = rnd() < 0.6;
      const d = ARREST_HEIST_DARES[leader?.penaltyStep || 0] || ARREST_HEIST_DARES[ARREST_HEIST_DARES.length - 1];
      return step(`a-dare:${r}`, 9000, `🔥 Θάρρος: ${leader?.name || ''}`, () => (ok
        ? { history: hist(state, { type: 'dare_success', player: leader?.name, team }), auto: { phase: 'dare_truth' }, activeCard: { name: 'Αλήθεια για την αντίπαλη αρχηγό', text: (ARREST_HEIST_TRUTHS[oppLeader?.penaltyStep || 0] || ARREST_HEIST_TRUTHS[0])?.text || '' } }
        : { ...penalize(leader, { type: 'dare_fail', player: leader?.name, team }), auto: { phase: 'next' }, activeCard: { name: d?.title || 'Θάρρος', text: d?.text || '' } }));
    }
    if (ac.phase === 'dare_truth') {
      const ok = rnd() < 0.65;
      return step(`a-dtruth:${r}`, 8000, `💬 Αλήθεια: ${oppLeader?.name || ''}`, () => (ok
        ? { history: hist(state, { type: 'truth_answered', player: oppLeader?.name, team: opp }), [oppKey]: { ...(state[oppKey] || {}), points: ((state[oppKey] || {}).points || 0) + 1 }, auto: { phase: 'next' } }
        : { ...penalize(oppLeader, { type: 'truth_refused', player: oppLeader?.name, team: opp }), auto: { phase: 'next' } }));
    }
    if (ac.phase === 'truth') {
      const ok = rnd() < 0.65;
      return step(`a-truth:${r}`, 8000, `💬 Αλήθεια: ${leader?.name || ''}`, () => (ok
        ? { history: hist(state, { type: 'truth_answered', player: leader?.name, team }), [key]: { ...(state[key] || {}), points: ((state[key] || {}).points || 0) + 1 }, auto: { phase: 'next' } }
        : { ...penalize(leader, { type: 'truth_refused', player: leader?.name, team }), auto: { phase: 'next' } }));
    }
    if (ac.phase === 'next') {
      const done = r + 1 > 6 || players.some((p) => p.isLeader && (p.penaltyStep || 0) >= maxSteps);
      return step(`a-next:${r}`, 5000, done ? '🏦 Η Μεγάλη Ληστεία' : '➡️ Επόμενος γύρος', () => (done
        ? { stage: 2, grandHeist: { code: String(Math.floor(1000 + rnd() * 9000)), phase: 'qr' }, activeCard: null, auto: { phase: 'heist' }, history: hist(state, { type: 'rehearsal', detail: 'Η Μεγάλη Απόδραση' }) }
        : { round: r + 1, currentTeam: opp, activeCard: null, auto: { phase: 'choose' } }));
    }
    const choice = rnd() < 0.5 ? 'dare' : 'truth';
    return step(`a-choose:${r}`, 6000, `🎯 Γύρος ${r}: Team ${team === 'A' ? 'Alpha' : 'Beta'}`, () => {
      const card = choice === 'dare'
        ? (ARREST_HEIST_DARES[leader?.penaltyStep || 0] || ARREST_HEIST_DARES[ARREST_HEIST_DARES.length - 1])
        : (ARREST_HEIST_TRUTHS[leader?.penaltyStep || 0] || ARREST_HEIST_TRUTHS[ARREST_HEIST_TRUTHS.length - 1]);
      return { auto: { phase: choice }, activeCard: { name: choice === 'dare' ? `Θάρρος · ${leader?.name || ''}` : `Αλήθεια · ${leader?.name || ''}`, text: card?.text || card?.title || '' }, history: hist(state, { type: 'choice', player: leader?.name, detail: choice === 'dare' ? 'ΘΑΡΡΟΣ' : 'ΑΛΗΘΕΙΑ', team }) };
    });
  }
  if (state.stage === 2) {
    const a = (state.teamA || {}).points || 0; const b = (state.teamB || {}).points || 0;
    const first = a > b ? 'A' : b > a ? 'B' : ((leaderOf('A')?.penaltyStep || 0) <= (leaderOf('B')?.penaltyStep || 0) ? 'A' : 'B');
    return step('a-vault', 15000, '🔓 Θησαυροφυλάκιο', () => ({ stage: 3, grandHeist: { ...(state.grandHeist || {}), winner: first }, history: hist(state, { type: 'vault_unlocked', team: first }) }));
  }
  if (state.stage === 3) return step('a-end', 12000, '🏁 Τέλος', () => ({ rehearsalDone: true, history: hist(state, { type: 'rehearsal', detail: 'Τέλος πρόβας' }) }));
  return null;
}

// Περιγραφή για το «Τι γίνεται τώρα» της Πρόβας.
export function autoPlayStatus(state) {
  if (!state) return '';
  const mg = state.mg || {};
  if (state.rehearsalDone || mg.finishedAll) return '🏁 Η πρόβα έφτασε στο τέλος.';
  if (state.mode === 'marathon_4h') { const lg = mg.lounge || {}; return lg.finale ? '👑 Ξυπόλητη Απόδραση (φινάλε)' : `🎲 Ταμπλό · γύρος ${lg.round || 1} · φάση ${(lg.phase || 0) + 1}`; }
  if (state.mode === 'lockdown') return `⛓️ Κλείδωμα · ${{ init: 'προετοιμασία', l1: 'Επίπεδο 1', l2: 'Επίπεδο 2', l3: 'Επίπεδο 3', exit: 'Κωδικός εξόδου', won: 'Απόδραση!', lost: 'Τέλος' }[mg.ld?.stage || 'init']}`;
  if (state.mode === 'villa_takeover') { const v = mg.villa || {}; return `🏝️ Τετράγωνο ${v.sq || 1}/${V.lastSquare(v)} · ${V.phaseOf(v.sq || 1, v)?.title || ''}`; }
  if (state.mode === 'classic') return `${{ 1: '🚓 Περιπολία', 2: '🚔 Ανάκριση', 3: '👑 Φινάλε' }[state.stage] || '⏳ Έναρξη'} · γύρος ${state.round || 1}`;
  if (state.mode === 'arrest_heist') return `${{ 1: '🎯 Γύροι', 2: '🏦 Η Μεγάλη Ληστεία', 3: '🏆 Νικήτρια ομάδα' }[state.stage] || '⏳ Έναρξη'} · γύρος ${state.round || 1}/6 · Άλφα ${(state.teamA || {}).points || 0} – Βήτα ${(state.teamB || {}).points || 0}`;
  return '';
}
