// 31.6.0 · Release 2.0 στην Πρόβα: ΟΛΑ τα καινούργια παίζονται αυτόματα, μοιρασμένα στις πράξεις.
import * as NG from './newGames.js'; // 6.3.0 · 🎲
// Οι εικονικές παίκτριες παίζουν με τις ΙΔΙΕΣ κινήσεις κινητού (applyMovieAction) που στέλνει ένα αληθινό κινητό.
// r2Live: συνεχίζει ό,τι νέο τρέχει (undefined = τίποτα δικό μου, null = περιμένει, step = επόμενο βήμα).
// r2Free: όταν η σκηνή είναι ελεύθερη, ξεκινά το επόμενο νέο που λείπει.
import * as E from './campaignEngine.js';
import * as T from './teamGames.js';
import { applyMovieAction } from './movieActions.js';
import { startMini, closeMini, miniOf, startSudden, closeSudden, SUDDEN_LEAD_MS, SUDDEN_MS, startParty, closeParty } from './miniGames.js';
import { CLASSES } from '../data/modes/classes.js';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS } from '../data/modes/teamTrials.js';
import { startSpeed, finishSpeed, closeSpeed, speedIndex, SPEED_N } from './speedRound.js'; // 32.1.0

export const R2_FEATURES = [
  'class', 'teams', 'mini_duel', 'mini_bowling', 'mini_dance', 'sudden', 'streak', 'pu',
  ...TEAM_TRIALS.map((t) => t.id), ...TEAM_BOXES.map((b) => b.id), ...BANKER_OFFERS.map((o) => o.id), 'prize',
  'speed', 'pause', // 32.1.0 · Release 3.0 Beta 1
  'mini_beat', 'mini_tilt', 'mini_memory', 'mini_react', 'party', // 32.4.0 · Release 3.0 Beta 4
];
const r2Of = (cg) => cg.r2 || { done: [], acts: [] };
const markDone = (c, id) => { const r = r2Of(c); return { ...c, r2: { ...r, done: [...r.done, id], acts: [...r.acts, c.act || 0] } }; };
const setR2 = (c, patch) => ({ ...c, r2: { ...r2Of(c), ...patch } });
const actAt = (now, rnd = Math.random) => (c, pl, a) => applyMovieAction(c, { at: now, ...a }, { players: pl, now, rnd }).cg; // ίδιο rnd με την πρόβα → ίδια αποτελέσματα κάθε φορά // κίνηση κινητού στο ρολόι της πρόβας
const pickOf = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];

export function r2Live({ cg, players, now, step, rnd }) {
  const act = actAt(now, rnd);
  if (cg.wheel && !cg.wheel.done) return undefined; // ο Τροχός (π.χ. από ομαδική δοκιμασία) τελειώνει από τη γενική ροή
  const r2 = r2Of(cg);

  // 🔥 STREAK: 4 νίκες στη σειρά (η 4η με διπλούς πόντους)
  if (r2.streak) {
    const s = r2.streak;
    if (cg.trial && !cg.trial.done && cg.trial.pid === s.pid) return step(`r2-streak-win:${cg.trial.at}`, 5000, `🔥 STREAK · νίκη ${5 - s.left}/4`, (c) => setR2(E.resolveTrial(c, 'win'), { streak: { ...s, left: s.left - 1 } }));
    if (s.left > 0) return step(`r2-streak-go:${s.left}`, 2500, '🔥 STREAK · επόμενη δοκιμασία', (c) => E.startTrial({ ...c, card: null }, 'onefoot', s.pid, { secs: 10, now: now }));
    return step('r2-streak-end', 2000, '🔥 STREAK · τέλος', (c) => setR2({ ...c, trial: null }, { streak: null }));
  }
  // ⚡ Power-ups: χρήση από το κινητό
  if (r2.pu) {
    const p = r2.pu;
    if (!p.left.length) return step('r2-pu-end', 1500, '⚡ Power-ups · τέλος', (c) => setR2(c, { pu: null }));
    const use = p.left[0];
    const target = players.find((x) => x.id !== p.pid)?.id;
    return step(`r2-pu:${use}`, 3500, `⚡ Power-up · ${use}`, (c) => setR2(act(c, players, { type: 'cg_pu', playerId: p.pid, use, ...(use === 'steal2' ? { target } : {}) }), { pu: { ...p, left: p.left.slice(1) } }));
  }
  // 🎮 Mini-game / ⚔️ Μονομαχία (με 50άρι / strike για το INSTANT REPLAY)
  if (cg.mini) {
    const m = cg.mini; const g = miniOf(m.id);
    if (!g) return step('r2-mini-x', 500, '🎮 Τέλος', (c) => closeMini(c));
    if (m.done) return now - (m.doneAt || 0) < 7000 ? null : step(`r2-mini-close:${m.at}`, 500, '🎮 Τέλος mini-game', (c) => closeMini(c));
    const n1 = (m.throws || []).length; const n2 = (m.throws2 || []).length;
    const slot2 = m.pid2 && n2 < n1;
    const pid = slot2 ? m.pid2 : m.pid;
    const n = slot2 ? n2 : n1;
    const pts = g.id === 'dance' ? 40 + Math.floor(rnd() * 61) : n === 0 && !slot2 ? g.max : Math.floor(rnd() * (g.max + 1));
    return step(`r2-mini:${m.at}:${pid}:${n}`, g.id === 'dance' ? 8000 : 5500, `${g.icon} ${g.title} · ρίψη`, (c) => act(c, players, { type: 'cg_mini', playerId: pid, n: n + 1, pts, x: (rnd() - 0.5) * 0.4, y: (rnd() - 0.5) * 0.4 }));
  }
  // 🎉 Όλες μαζί (32.4.0): κάθε εικονική στέλνει το σκορ της από το «κινητό»
  if (cg.party) {
    const p = cg.party; const g = miniOf(p.id);
    if (p.done) return now - (p.doneAt || 0) < 7000 ? null : step(`r2-party-close:${p.at}`, 500, '🎉 Κλείσιμο', (c) => closeParty(c));
    const who = p.pids.find((id) => (p.res[id]?.throws || []).length < g.tries);
    if (!who) return null;
    const n = (p.res[who]?.throws || []).length;
    return step(`r2-party:${p.at}:${who}:${n}`, 1500, `🎉 ${g.title} · σκορ`, (c) => act(c, players, { type: 'cg_party', playerId: who, n: n + 1, pts: Math.floor(rnd() * (g.max + 1)), x: 0, y: 0 }));
  }
  // ⚡ Ξαφνικός θάνατος: μία λάθος, μία σωστή
  if (cg.sudden) {
    const s = cg.sudden;
    if (s.winner) return now - (s.wonAt || 0) < 6000 ? null : step(`r2-sd-close:${s.at}`, 500, '⚡ Τέλος', (c) => closeSudden(c));
    if (now > s.at + SUDDEN_LEAD_MS + SUDDEN_MS) return step(`r2-sd-x:${s.at}`, 500, '⚡ Τέλος', (c) => closeSudden(c));
    if (now < s.at + SUDDEN_LEAD_MS + 400) return null;
    if (!s.out.length && s.pids[1]) return step(`r2-sd-wrong:${s.at}`, 300, '⚡ Λάθος πάτημα', (c) => act(c, players, { type: 'cg_sudden', playerId: s.pids[1], value: (s.target + 1) % 4 }));
    return step(`r2-sd-ok:${s.at}`, 300, '⚡ Σωστό πάτημα', (c) => act(c, players, { type: 'cg_sudden', playerId: s.pids[0], value: s.target }));
  }
  // 👥 Ομαδική δοκιμασία
  if (cg.tt) {
    const tt = cg.tt;
    if (!tt.done) {
      const left = tt.pids.filter((p) => !tt.res[p]);
      if (left.length) return step(`r2-tt-play:${tt.at}`, 7000, '👥 Οι παίκτριες απαντούν από το κινητό', (c) => {
        let out = c;
        for (const p of left) {
          const ok = rnd() < 0.75;
          for (let i = 0; i < (ok && out.tt.stages ? 3 : 1); i += 1) out = act(out, players, { type: 'cg_tt', playerId: p, value: ok ? 'done' : 'skip' });
        }
        for (const p of out.tt.pids) if (out.tt.res[p] === 'done') out = T.setTTBonus(out, p, Math.floor(rnd() * 3));
        return out;
      });
      return step(`r2-tt-finish:${tt.at}`, 4000, '🏁 Βαθμολόγηση ομαδικής', (c) => T.finishTeamTrial(c, now));
    }
    const due = tt.wheelDue || [];
    const t = TEAM_TRIALS.find((x) => x.id === tt.id);
    if (due.length && t?.wheels.length) return step(`r2-tt-wheel:${tt.at}:${due[0]}`, 3000, '🎡 Τροχός ομαδικής', (c) => T.teamWheel(c, due[0], t.wheels[0], now, rnd));
    return now - (tt.doneAt || 0) < 6000 ? null : step(`r2-tt-close:${tt.at}`, 500, '👥 Κλείσιμο κάρτας', (c) => T.closeTeamTrial(c));
  }
  // 🎁 Μυστικό Κουτί (και θυσία μετά το DEAL)
  if (cg.tbox) {
    const x = cg.tbox;
    const team = T.teamsOf(cg).find((y) => y.id === x.team);
    if (!team) return step('r2-box-x', 500, '🎁 Τέλος', (c) => T.closeBank(T.closeTeamBox(c)));
    if (x.stage === 'pick') {
      if (x.from === 'deal' && !x.testSet) { const id = pickOf(TEAM_BOXES, rnd).id; return step(`r2-box-test:${x.at}`, 2500, '🎁 Δοκιμασία θυσίας', (c) => { const o = T.setDealTest(c, id); return o.tbox ? { ...o, tbox: { ...o.tbox, testSet: true } } : o; }); }
      return step(`r2-box-me:${x.at}`, 4500, '🙋 Θυσιάζομαι εγώ', (c) => act(c, players, { type: 'cg_tbox', playerId: pickOf(team.pids, rnd), value: 'me' }));
    }
    if (x.stage === 'run') {
      const b = TEAM_BOXES.find((y) => y.id === x.box);
      if (b?.poses && !x.pose) return step(`r2-box-pose:${x.at}`, 1500, '🎁 Στάση', (c) => T.setBoxPose(c, pickOf(b.poses, rnd)));
      return step(`r2-box-res:${x.at}`, 7000, '🎁 Αποτέλεσμα θυσίας', (c) => act(c, players, { type: 'cg_tbox', playerId: x.sac, value: rnd() < 0.8 ? 'done' : 'skip' }));
    }
    const b = TEAM_BOXES.find((y) => y.id === x.box);
    if (b?.trap && x.result === 'fail' && !x.trapPaid && x.from !== 'deal') return step(`r2-box-trap:${x.at}`, 3000, '🪤 Παγίδα', (c) => T.trapLoss(c, now));
    return now - (x.resolvedAt || 0) < 6000 ? null : step(`r2-box-close:${x.at}`, 500, '🎁 Κλείσιμο κουτιού', (c) => (x.from === 'deal' ? T.closeBank(T.closeTeamBox(c)) : T.closeTeamBox(c)));
  }
  // 📞 Banker
  if (cg.tbank) {
    const k = cg.tbank;
    const team = T.teamsOf(cg).find((y) => y.id === k.team);
    if (!k.decision && team) return step(`r2-bank:${k.at}`, 6000, '📞 DEAL / NO DEAL από το κινητό', (c) => act(c, players, { type: 'cg_tdeal', playerId: pickOf(team.pids, rnd), value: rnd() < 0.6 ? 'deal' : 'nodeal' }));
    return now - (k.decidedAt || k.at) < 6000 ? null : step(`r2-bank-close:${k.at}`, 500, '📞 Κλείσιμο προσφοράς', (c) => T.closeBank(c));
  }
  // ⚡ Speed round (32.1.0): οι εικονικές πατούν «✓ ΤΟ ΕΚΑΝΑ» σε κάθε εντολή (με λίγες αστοχίες)
  if (cg.speed) {
    const sp = cg.speed;
    if (sp.done) return now - (sp.doneAt || 0) < 6000 ? null : step(`r2-speed-close:${sp.at}`, 500, '⚡ Κλείσιμο Speed round', (c) => closeSpeed(c));
    const i = speedIndex(sp, now);
    if (i < 0) return null;
    if (i >= SPEED_N) return step(`r2-speed-finish:${sp.at}`, 500, '⚡ Βαθμολόγηση Speed round', (c) => finishSpeed(c, now));
    const who = sp.pids.find((p) => !(sp.ok[p] || []).includes(i) && !(sp.miss?.[`${p}:${i}`]));
    if (!who) return null;
    const hit = rnd() < 0.8;
    return step(`r2-speed:${sp.at}:${i}:${who}`, 300, '⚡ Speed round · εντολή', (c) => (hit ? act(c, players, { type: 'cg_speed', playerId: who, i }) : { ...c, speed: c.speed ? { ...c.speed, miss: { ...(c.speed.miss || {}), [`${who}:${i}`]: true } } : c.speed }));
  }
  if (cg.tprize) return now - cg.tprize.at < 9000 ? null : step(`r2-prize-close:${cg.tprize.at}`, 500, '🎁 Κλείσιμο', (c) => T.closePrize(c));
  return undefined;
}

export function r2Free({ cg, players, now, step, rnd }) {
  const act = actAt(now, rnd);
  const r2 = r2Of(cg);
  const pending = R2_FEATURES.filter((f) => !r2.done.includes(f));
  if (!pending.length || players.length < 2) return null;
  const a = cg.act || 0;
  const actsLeft = Math.max(1, E.actsOf(cg).length - a);
  const here = r2.acts.filter((x) => x === a).length;
  if (here >= Math.ceil((pending.length + here) / actsLeft)) return null;
  // ⚡ Power-ups: για την παίκτρια που έχει σειρά στο ταμπλό (το Διπλό ζάρι θέλει ζαριά). Αν το ταμπλό τελείωσε, προχωρούν τα επόμενα
  // και τα Power-ups παίζονται σε άλλη πράξη — στην τελευταία πράξη παίζονται όπως και να 'χει, για να μη λείψει τίποτα.
  const b = cg.board;
  const turnPid = b?.on && !b.allDone && b.order?.length ? b.order[((b.turn % b.order.length) + b.order.length) % b.order.length] : null;
  const f = pending[0] === 'pu' && !turnPid && (pending.length > 1 || actsLeft > 1) ? pending[1] : pending[0];
  if (!f) return null;
  const ids = [...players].sort(() => rnd() - 0.5).map((p) => p.id);
  const go = (label, fn) => step(`r2:${f}`, 4000, label, (c) => markDone(fn(c), f));
  if (f === 'class') return go('🎭 Επιλογή χαρακτήρα', (c) => players.reduce((o, p, i) => act(o, players, { type: 'cg_class', playerId: p.id, value: CLASSES[i % CLASSES.length].id }), c));
  if (f === 'teams') return go('👥 Ομάδες', (c) => T.autoTeams(c, players.map((p) => p.id)));
  if (f === 'mini_duel') return go('⚔️ Μονομαχία · Βελάκια', (c) => startMini(c, 'darts', ids[0], now, ids[1]));
  if (f === 'mini_bowling') return go('🎳 Μπόουλινγκ', (c) => startMini(c, 'bowling', ids[0], now));
  if (f === 'mini_dance') return go('💃 Χορός με βέλη', (c) => startMini(c, 'dance', ids[0], now));
  if (f.startsWith('mini_')) { const id = f.slice(5); return go(`${miniOf(id).icon} ${miniOf(id).title}`, (c) => startMini(c, id, ids[0], now)); } // 32.4.0
  if (f === 'party') return go('🎉 Όλες μαζί', (c) => startParty(c, 'beat', players.map((p) => p.id), now));
  if (f === 'sudden') return go('⚡ Ξαφνικός θάνατος', (c) => startSudden(c, ids.slice(0, 2), now));
  if (f === 'streak') return go('🔥 STREAK', (c) => setR2(c, { streak: { pid: ids[0], left: 4 } }));
  if (f === 'pu') { // η παίκτρια που έχει σειρά: πρώτα 🎲 Διπλό ζάρι (το χρησιμοποιεί στην αμέσως επόμενη ζαριά της)
    const who = turnPid || ids[0];
    return go('⚡ Power-ups', (c) => setR2(c.board ? { ...c, board: { ...c.board, inv: { ...(c.board.inv || {}), [who]: [...(c.board.inv?.[who] || []), 'dice2', 'shield', 'steal2'] } } } : c, { pu: { pid: who, left: ['dice2', 'shield', 'steal2'] } }));
  }
  const teams = T.teamsOf(cg);
  if (!teams.length) return go('👥 Ομάδες', (c) => T.autoTeams(c, players.map((p) => p.id)));
  const tr = TEAM_TRIALS.find((t) => t.id === f);
  if (tr) return go(`👥 Κάρτα ${tr.no} · ${tr.title}`, (c) => T.startTeamTrial(c, tr.id, tr.byTeam ? teams.flatMap((t) => t.pids) : players.map((p) => p.id), now, rnd));
  const bx = TEAM_BOXES.find((b) => b.id === f);
  if (bx) return go(`🎁 Κουτί ${bx.no}`, (c) => T.openTeamBox(c, pickOf(teams, rnd).id, bx.id, now));
  const of = BANKER_OFFERS.find((o) => o.id === f);
  if (of) return go(`📞 Banker ${of.no}`, (c) => T.bankerOffer(c, pickOf(teams, rnd).id, of.id, now));
  if (f === 'speed') return go('⚡ Speed round', (c) => startSpeed(c, players.map((p) => p.id), now, rnd));
  if (f === 'pause') return go('☕ Διάλειμμα καφέ (αυτόματη επιστροφή)', (c) => E.startPause(c, 'coffee', now, 1));
  if (f === 'prize') {
    const t = teams.find((y) => y.prizeReady) || teams[0];
    return go('🎁 Ελευθερία κοπέλας + Δώρο', (c) => T.teamPrize(c, t.id, t.pids[t.pids.length - 1], now));
  }
  return go('—', (c) => c);
}

// ---------- 32.2.0 · Release 3.0 Beta 2 στην Πρόβα 48h / 72h ----------
import * as MP from './marathonPlus.js';
import { isMultiDay, dayOfAct, isLastOfDay } from './marathonDays.js';
const r3Of = (cg) => cg.r3 || { endur: [], court: [], cup: false, tAct: -1 };
const setR3 = (c, patch) => ({ ...c, r3: { ...r3Of(c), ...patch } });

export function r3Live({ cg, players, now, step, rnd }) {
  if (!isMultiDay(cg)) return undefined;
  const act = actAt(now, rnd);
  // 🏆 τουρνουά: οι αγώνες είναι μονομαχίες mini-game (τις ρίψεις τις κάνει το r2Live)
  if (cg.cup) {
    const c = cg.cup;
    if (c.winner) return now - (c.wonAt || 0) < 12000 ? null : step(`r3-cup-close:${c.at}`, 500, '🏆 Κλείσιμο τουρνουά', (x) => MP.closeCup(x));
    if (cg.mini && c.cur >= 0) return cg.mini.done && now - (cg.mini.doneAt || 0) >= 5000 ? step(`r3-cup-res:${cg.mini.at}`, 500, '🏆 Αποτέλεσμα αγώνα', (x) => MP.cupResult(x, now)) : undefined;
    if (c.cur < 0) return step(`r3-cup-next:${c.matches.filter((m) => m.w).length}`, 5000, '🏆 Επόμενος αγώνας', (x) => MP.cupNext(x, now));
  }
  // ⏱ αντοχή: κάποιες παραδίνονται από το κινητό, οι υπόλοιπες αντέχουν ως το τέλος
  if (cg.endur) {
    const x = cg.endur;
    if (x.done) return now - (x.doneAt || 0) < 8000 ? null : step(`r3-endur-close:${x.at}`, 500, '⏱ Κλείσιμο αντοχής', (c) => MP.closeEndurance(c));
    if (now >= x.until) return step(`r3-endur-fin:${x.at}`, 500, '⏱ Τέλος αντοχής', (c) => MP.finishEndurance(c, players, now));
    const quit = x.pids.find((p) => x.held[p] == null && !(x.stay || []).includes(p));
    if (!quit || now - x.at < 4000) return null;
    const give = rnd() < 0.5;
    return step(`r3-endur:${x.at}:${quit}`, 2000, '⏱ Αντοχή', (c) => (give ? act(c, players, { type: 'cg_giveup', playerId: quit }) : { ...c, endur: { ...c.endur, stay: [...(c.endur.stay || []), quit] } }));
  }
  // ⚖️ δίκη: ψηφίζουν οι εικονικές → ετυμηγορία
  if (cg.votes?.q === MP.COURT_Q && cg.votes.open) {
    const all = E.votedCount(cg, players) >= players.length;
    return all || now - cg.votes.at > 20000 ? step(`r3-court-close:${cg.votes.at}`, 2500, '⚖️ Ετυμηγορία', (c) => MP.courtClose(c, players, now)) : null;
  }
  if (MP.courtDue(cg) && !(cg.wheel && !cg.wheel.done)) return step(`r3-court-pen:${cg.court.at}`, 4000, '⚖️ Ποινή ένοχης', (c) => MP.courtPenalty(c, now, rnd));
  // 🛡️ φρουρός: πιάνει τη μισή επιδρομή καλτσών
  if (MP.guardOn(cg) && cg.trial?.id === 'nightsock' && !cg.trial.done && (cg.trial.at % 2 === 0)) return step(`r3-guard:${cg.trial.at}`, 4000, '🛡️ Ο φρουρός έπιασε την επιδρομή', (c) => MP.guardCatch(c, now));
  // 🔁 μεταφορά ποινής: μία ανά πράξη, από το κινητό
  const w = cg.wheel;
  if (w && !w.done && !(w.transfers || []).length && r3Of(cg).tAct !== (cg.act || 0) && E.canPayTokens(cg, w.pid, MP.TRANSFER_TOKENS)) {
    const to = players.find((p) => p.id !== w.pid)?.id;
    return step(`r3-transfer:${w.at}`, 2500, '🔁 Μεταφορά ποινής', (c) => setR3(act(c, players, { type: 'cg_transfer', playerId: w.pid, target: to }), { tAct: c.act || 0 }));
  }
  // 🍢 32.9.2 · πρώτα η μεταφορά στη φυλακή σε σούβλα
  const toCarry = players.find((p) => MP.jailNeedsCarry(cg, p.id));
  if (toCarry && now - (cg.jail[toCarry.id].at || 0) >= 6000) return step(`r3-jail-souvla:${toCarry.id}:${cg.jail[toCarry.id].at}`, 3000, '🍢 Σούβλα ως τη φυλακή', (c) => MP.jailCarry(c, toCarry.id, now));
  if (toCarry) return null;
  // ⛓️ φυλακή: εγγύηση αν έχει tokens, αλλιώς απόδραση με τη δοκιμασία
  const jailed = players.find((p) => MP.isJailed(cg, p.id));
  if (jailed && !(cg.trial && !cg.trial.done) && !(cg.wheel && !cg.wheel.done) && cg.status === 'active') {
    const j = cg.jail[jailed.id];
    if (E.canPayTokens(cg, jailed.id, MP.BAIL_TOKENS) && rnd() < 0.5) return step(`r3-bail:${jailed.id}:${j.at}`, 4000, '🪙 Εγγύηση', (c) => act(c, players, { type: 'cg_jail', playerId: jailed.id, value: 'bail' }));
    if (!j.escapeAsk) return step(`r3-esc-ask:${jailed.id}:${j.at}`, 3000, '🔓 Αίτημα απόδρασης', (c) => act(c, players, { type: 'cg_jail', playerId: jailed.id, value: 'escape' }));
    if (!j.tried) return step(`r3-esc:${jailed.id}:${j.at}`, 3000, '🔓 Απόδραση', (c) => { const o = MP.startEscape(c, jailed.id, now); return { ...o, jail: { ...o.jail, [jailed.id]: { ...o.jail[jailed.id], tried: true } } }; });
  }
  return undefined;
}

export function r3Free({ cg, players, now, step, rnd }) {
  if (!isMultiDay(cg) || cg.status !== 'active') return null;
  const r3 = r3Of(cg);
  const day = dayOfAct(cg, cg.act || 0);
  const rolls = cg.board?.rolls || 0;
  const queen = day > 1 ? MP.dayQueen(cg, players, day - 1) : null;
  if (queen && !cg.dayGiftAt?.[String(day)]) { const g = MP.DAY_GIFTS[Math.floor(rnd() * MP.DAY_GIFTS.length)]; return step(`r3-gift:${day}`, 4000, `🎁 Δώρο μέρας · ${g.label}`, (c) => MP.dayGift(c, queen, g.id, now)); }
  if (E.isNight(cg) && !MP.guardOn(cg)) return step(`r3-guard-set:${cg.act}`, 3000, '🛡️ Φρουρός της νύχτας', (c) => MP.setGuard(c, players[Math.floor(rnd() * players.length)].id, now));
  if (rolls >= 2 && !r3.endur.includes(day)) return step(`r3-endur-start:${day}`, 4000, `⏱ Αντοχή Μέρας ${day}`, (c) => setR3(MP.startEndurance(c, players.map((p) => p.id), now), { endur: [...r3.endur, day] }));
  if (rolls >= 3 && isLastOfDay(cg, cg.act || 0) && !r3.court.includes(day)) return step(`r3-court:${day}`, 4000, '⚖️ Βραδινή δίκη', (c) => setR3(MP.courtOpen(c, now), { court: [...r3.court, day] }));
  // Η φυλακή μπαίνει μόνη της όταν κάποια χάσει πόντους σε πράξη· αν δεν έτυχε ως τη 2η πράξη, η πρόβα τη δοκιμάζει με την τελευταία της κατάταξης.
  if (rolls >= 1 && (cg.act || 0) >= 1 && !Object.keys(cg.jail || {}).length && !r3.jailTest) {
    const last = E.ranking(cg, players).at(-1);
    return step(`r3-jail:${cg.act}`, 3000, '⛓️ Φυλακή · δοκιμή πρόβας', (c) => setR3(E.logLine({ ...c, jail: { [last.id]: { at: now, act: c.act || 0, out: null } }, board: c.board ? { ...c.board, order: c.board.order.filter((id) => id !== last.id) } : c.board }, `⛓️ ΦΥΛΑΚΗ: ${last.name} · πρόβα`, now), { jailTest: true }));
  }
  if (rolls >= 2 && (cg.act || 0) >= E.actsOf(cg).length - 1 && !r3.cup && players.length >= 4) return step('r3-cup', 5000, '🏆 Τελικό τουρνουά', (c) => setR3(MP.startCup(c, players, now), { cup: true }));
  return null;
}

// ---------- 32.3.0 · Release 3.0 Beta 3 στην Πρόβα: Μονόπολη, Φιδάκι, ενέδρα, συμμαχίες ----------
import * as BG from './boardGames.js';
import * as IN from './intrigue.js';
const r4Of = (cg) => cg.r4 || { mono: false, snake: false, allyActs: [] };
const setR4 = (c, patch) => ({ ...c, r4: { ...r4Of(c), ...patch } });

export function r4Live({ cg, players, now, step, rnd }) {
  if (cg.wheel && !cg.wheel.done) return undefined;
  const act = actAt(now, rnd);
  const m = cg.mono;
  if (m) {
    if (m.done) return now - (m.doneAt || 0) < 8000 ? null : step(`r4-mono-close:${m.at}`, 500, '🏠 Κλείσιμο Μονόπολης', (c) => BG.monoClose(c));
    if (m.pending) { const pid = m.pending.pid; const buy = rnd() < 0.75; return step(`r4-mono-buy:${m.rolls}`, 3000, buy ? '🏠 Αγορά' : '🏠 Πάσο', (c) => act(c, players, { type: 'cg_mono', playerId: pid, value: buy ? 'buy' : 'pass' })); }
    const pid = BG.monoTurnPid(cg);
    if (m.jail[pid] && E.canPayTokens(cg, pid, BG.MONO_JAIL_TOKENS) && rnd() < 0.5) return step(`r4-mono-jail:${m.rolls}`, 2500, '🪙 Έξοδος από Φυλακή', (c) => act(c, players, { type: 'cg_mono', playerId: pid, value: 'jailpay' }));
    return step(`r4-mono-roll:${m.rolls}`, 3500, '🏠 Ζαριά Μονόπολης', (c) => act(c, players, { type: 'cg_mono', playerId: pid, value: 'roll' }));
  }
  const s = cg.snake;
  if (s) {
    if (s.winner) return now - (s.wonAt || 0) < 8000 ? null : step(`r4-snake-close:${s.at}`, 500, '🐍 Κλείσιμο Φιδακιού', (c) => BG.snakeClose(c));
    const pid = BG.snakeTurnPid(cg);
    return step(`r4-snake:${s.last?.at || s.at}`, 3500, '🐍 Ζαριά Φιδακιού', (c) => act(c, players, { type: 'cg_snake', playerId: pid }));
  }
  const amb = cg.board?.ambush;
  if (IN.ambushNeedsCarry(cg)) return step(`r4-amb-souvla:${amb.hit.at}`, 4000, '🍢 Σούβλα στο επόμενο τετράγωνο', (c) => IN.ambushCarry(c, now)); // 32.9.2
  if (amb && amb.sq == null) { const sq = IN.AMBUSH_SQUARES[Math.floor(rnd() * IN.AMBUSH_SQUARES.length)]; return step(`r4-amb:${amb.at}`, 3000, '🪤 Κρυφή ενέδρα', (c) => act(c, players, { type: 'cg_ambush', playerId: amb.owner, sq })); }
  return undefined;
}

export function r4Free({ cg, players, now, step, rnd }) {
  if (cg.status !== 'active' || players.length < 2) return null;
  const act = actAt(now, rnd);
  const r4 = r4Of(cg);
  const here = BG.contHere(cg);
  if (here === BG.MONO_CONT && !r4.mono) return step('r4-mono', 5000, '🏠 ΜΟΝΟΠΟΛΗ', (c) => setR4(BG.monoStart(c, players, now, rnd), { mono: true }));
  if (here === BG.SNAKE_CONT && !r4.snake) return step('r4-snake', 5000, '🐍 ΦΙΔΑΚΙ', (c) => setR4(BG.snakeStart(c, players, now, rnd), { snake: true }));
  if (cg.board?.on && !cg.board.ambush && (cg.board.rolls || 0) >= 1) return step(`r4-amb-give:${cg.act}`, 3000, '🪤 Ενέδρα', (c) => IN.giveAmbush(c, players[Math.floor(rnd() * players.length)].id, now));
  if (!r4.allyActs.includes(cg.act || 0)) {
    const ids = [...players].sort(() => rnd() - 0.5).map((p) => p.id);
    return step(`r4-ally:${cg.act}`, 4000, '🤝 Συμμαχία', (c) => {
      let o = IN.makeAlliance(c, ids[0], ids[1], now);
      for (const p of [ids[0], ids[1]]) o = act(o, players, { type: 'cg_ally', playerId: p, value: rnd() < 0.5 ? 'loyal' : 'betray' });
      return setR4(o, { allyActs: [...r4.allyActs, c.act || 0] });
    });
  }
  return null;
}

// ---------- 32.8.0 · Release 3.0 Beta 8 στην Πρόβα: 🎰 Slot Arena ολόκληρη στο φινάλε ----------
// Όλα τα στάδια: ομάδες → Αρχηγός → γύροι Slot → ερωτήσεις → κρίση (ποινή / ισοβαθμία / πέρασμα) → εντολή → αποτέλεσμα.
import * as SA from './slotArena.js';
export const R5_QUESTIONS = 6; // στην πρόβα: έως 6 ερωτήσεις
export function r5Finale({ cg, players, now, step, rnd }) {
  if (cg.bach || players.length < 2 || cg.r5?.done) return undefined;
  const a = cg.arena;
  if (!a) return step('r5-start', 5000, '🎰 SLOT ARENA · Η Τελική Μονομαχία', (c) => SA.arenaStart(c, players, now));
  const at = (k) => `r5-${k}:${a.at}`;
  if (a.stage === 'teams') return step(at('teams'), 4000, '🔒 Κλείδωμα ομάδων', (c) => SA.lockTeams(c, now));
  if (a.stage === 'leader') {
    if (!a.spin) return step(at('leader'), 3000, '🎰 Κλήρωση Αρχηγού', (c) => SA.drawLeader(c, now, rnd));
    if (now - a.spin.at < SA.SPIN_MS) return null;
    return step(at('leader-ok'), 2500, '👑 Επιβεβαίωση Αρχηγού', (c) => SA.confirmLeader(c, now));
  }
  if (a.stage === 'p1') {
    const r = SA.curRound(cg);
    if (SA.p1Done(cg)) return step(at('p2'), 3000, '🔒 Κλείδωμα Φάσης 1ης', (c) => SA.startP2(c, now));
    if (!r || r.res) return step(at(`spin${a.rounds.length}`), 3000, '🎰 Κουλοχέρης', (c) => SA.spinSlot(c, now, rnd));
    if (now - r.at < SA.SPIN_MS) return null;
    if (!r.startAt) return step(at(`run${r.n}`), 2500, `▶ Γύρος ${r.n}`, (c) => SA.startRound(c, now));
    return step(at(`rec${r.n}`), 5000, `✍️ Καταγραφή γύρου ${r.n}`, (c) => SA.recordRound(c, rnd() < 0.75 ? 'done' : 'viol', now));
  }
  if (a.stage === 'p2') {
    if (a.q != null && !a.qRes) { const ok = rnd() < 0.5; const free = a.tied[Math.floor(rnd() * a.tied.length)] || null; return step(at(`ans${a.asked.length}`), 4000, ok ? '✅ Σωστή απάντηση' : '💀 Λάθος / υπεκφυγή', (c) => SA.answer(c, ok, free, now)); }
    if (a.asked.length < R5_QUESTIONS && !SA.questionsOver(cg, now)) return step(at(`q${a.asked.length}`), 3000, '❓ Ερώτηση ανάκρισης', (c) => SA.nextQuestion(c, now, rnd));
    return step(at('verdict'), 3000, '⚖️ Κρίση DEAD-COINS', (c) => SA.endQuestions(c, now));
  }
  if (a.stage === 'verdict') {
    if (a.verdict === 'penalty') return step(at('pen'), 3000, '💀 Ποινή DEAD-COINS', (c) => SA.startPenalty(c, null, undefined, now));
    if (a.verdict === 'tie') return step(at('tie'), 3000, '⚖️ Μονομαχία ισοβαθμίας', (c) => SA.startTie(c, now, rnd));
    return step(at('safe'), 3000, '➡️ Φάση 3η', (c) => SA.startP3(c, now));
  }
  if (a.stage === 'tie') { const res = ['leader', 'rival', 'none'][Math.floor(rnd() * 3)]; return step(at('tie-res'), 4000, '⚖️ Αποτέλεσμα μονομαχίας', (c) => SA.resolveTie(c, res, now)); }
  if (a.stage === 'penalty') {
    if (!a.pen.startAt) return step(at('pen-run'), 2500, '▶ Ποινή', (c) => SA.startPenaltyTimer(c, now));
    return step(at('pen-done'), 5000, '✔ Τέλος ποινής', (c) => SA.startP3(c, now));
  }
  if (a.stage === 'p3') {
    if (!a.order) return step(at('order'), 3000, '📜 Τυχαία εντολή', (c) => SA.setOrder(c, 'random', now, rnd));
    if (!a.orderStart) return step(at('order-run'), 2500, '▶ Εκτέλεση εντολής', (c) => SA.startOrder(c, now));
    const win = rnd() < 0.5;
    return step(at('judge'), 5000, win ? '🏆 Επιτυχία κατά γράμμα' : '⛓️ Αποτυχία', (c) => SA.judge(c, win, now, rnd));
  }
  if (a.stage === 'result') {
    if (a.final && !a.final.startAt) return step(at('final'), 2500, '⛓️ Τελική ποινή 03:00', (c) => SA.startFinal(c, now));
    return step(at('end'), 5000, '✔ Ολοκλήρωση 90′', (c) => SA.finishArena(c, now));
  }
  if (a.stage === 'end') {
    if (now - (a.endAt || 0) < 8000) return null;
    return step(at('close'), 500, '🎰 Κλείσιμο Slot Arena', (c) => ({ ...SA.closeArena(c), r5: { done: true, result: a.result, verdict: a.verdict, tie: a.tie?.res || null } }));
  }
  return undefined;
}

// ---------- 34.0.0 · Τα νέα του PDF «DEAL OF TEMPATIONS» στην Πρόβα ----------
// Μυστικό Κουτί (όλα τα είδη + επιβεβαίωση κρυφής αποστολής) · Σκηνοθέτης (Έγκριση / Απόρριψη / Αλλαγή Πρότασης)
// · Πρωτάθλημα ως τον τελικό · Ζάρι Απόδρασης · Lounge κάρτα στο διάλειμμα · Προσωποποίηση Βίλας.
import { openMysteryBox, mboxActive, mboxClose, mboxMissionDone, mboxPhase, MBOX_KINDS } from './mysteryBox.js';
import * as TR from './tournament.js';
import { storyProposals, approveProposal, rejectProposal, nextProposal } from './storyEngine.js';
import { loungePick, LOUNGE_CARDS } from './lounge.js';
import { villaPatch, EMBLEMS } from './villa.js';
import { chairOut } from './movieGamesEngine.js';

export const R6_FEATURES = [
  ...MBOX_KINDS.map((k) => `mbox_${k.id}`), 'mbox_mission_ok',
  'story_ok', 'story_no', 'story_alt', 'tour', 'escape', 'lounge', 'villa',
];
export const R6_LABELS = { story_ok: 'Σκηνοθέτης · Έγκριση', story_no: 'Σκηνοθέτης · Απόρριψη', story_alt: 'Σκηνοθέτης · Αλλαγή πρότασης', tour: 'Πρωτάθλημα', escape: 'Ζάρι απόδρασης', lounge: 'Lounge κάρτα', villa: 'Βίλα', mbox_mission_ok: 'Κρυφή αποστολή κουτιού ✓' };
export const r6Label = (id) => R6_LABELS[id] || (id.startsWith('mbox_') ? `Κουτί · ${MBOX_KINDS.find((k) => `mbox_${k.id}` === id)?.title || id}` : id);
const r6Of = (cg) => cg.r6 || { done: [] };
const mark6 = (c, id) => { const r = r6Of(c); return (r.done || []).includes(id) ? c : { ...c, r6: { ...r, done: [...(r.done || []), id] } }; };
const set6 = (c, patch) => ({ ...c, r6: { ...r6Of(c), ...patch } });
export const r6Done = (cg) => r6Of(cg).done || [];

// Ό,τι από τα νέα «παίζει» τώρα: undefined = τίποτα δικό μου · null = περίμενε · step = επόμενο βήμα.
export function r6Live({ cg, players, now, step, rnd }) {
  const act = actAt(now, rnd);
  const r6 = r6Of(cg);
  // 📦 Μυστικό Κουτί: η εικονική απαντά από το κινητό, μετά κλείνει
  const mb = cg.mbox;
  if (mb) {
    if (mb.kind === 'trial' && !mb.choice) {
      if (mboxPhase(mb, now) !== 'open' || now - mb.at < 9000) return null;
      const st = E.statsOf(cg, mb.pid);
      const r = rnd();
      const value = r < 0.55 ? 'try' : r < 0.8 || !(st.tokens > 0) ? 'pass' : 'token';
      return step(`r6-mbox-ans:${mb.at}`, 2500, `📦 Απάντηση από το κινητό · ${value === 'try' ? 'ΔΟΚΙΜΑΖΩ' : value === 'pass' ? 'ΠΑΣΟ' : 'TOKEN'}`, (c) => {
        const o = act(c, players, { type: 'cg_mbox', playerId: mb.pid, value });
        return o.mbox?.choice ? o : act(c, players, { type: 'cg_mbox', playerId: mb.pid, value: 'pass' }); // αν δεν περάσει το Token → ΠΑΣΟ
      });
    }
    if (mboxActive(cg, now)) return null;
    return step(`r6-mbox-close:${mb.at}`, 500, '📦 Κλείσιμο κουτιού', (c) => mark6(mboxClose(c), `mbox_${mb.kind}`));
  }
  // 🏆 Πρωτάθλημα: κάθε αγώνας με σκορ, φάση-φάση ως το κύπελλο
  const t = cg.tour;
  if (t?.id) {
    if (t.phase === 'done') return TR.tourVisible(cg, now) ? null : step(`r6-tour-close:${t.id}`, 500, '🏆 Κλείσιμο πρωταθλήματος', (c) => mark6(TR.tourClose(c), 'tour'));
    if (TR.tourVisible(cg, now) && now - t.at < 7000) return null;
    const m = TR.tourMatches(cg).find((x) => !x.winner && !x.bye);
    if (m) {
      const side = rnd() < 0.5 ? 'a' : 'b';
      const other = side === 'a' ? 'b' : 'a';
      return step(`r6-tour-m:${m.id}`, 6000, `🏆 Αγώνας ${TR.TOUR_PHASES[m.phase]}`, (c) => TR.tourResult(TR.tourScore(TR.tourScore(c, m.id, side, 2, now), m.id, other, rnd() < 0.5 ? 1 : 0, now), m.id, side, now));
    }
    return step(`r6-tour-adv:${t.phase}:${t.matches.length}`, 4000, '🏆 Επόμενη φάση', (c) => TR.tourAdvance(c, now));
  }
  // 🎬 Σκηνοθέτης: εναλλάξ Έγκριση · Απόρριψη · Αλλαγή Πρότασης (και μετά έγκριση)
  const p = storyProposals(cg, players);
  if (p) {
    const n = r6.storyN || 0;
    const mode = n % 3;
    if (mode === 2 && p.options.length > 1 && cg.story?.altFor !== p.pending.at) return step(`r6-story-alt:${p.pending.at}`, 3500, '🎬 Αλλαγή πρότασης', (c) => mark6(nextProposal(c), 'story_alt'));
    if (mode === 1) return step(`r6-story-no:${p.pending.at}`, 4000, '🎬 Απόρριψη πρότασης', (c) => set6(mark6(rejectProposal(c, players, now), 'story_no'), { storyN: n + 1 }));
    return step(`r6-story-ok:${p.pending.at}`, 4000, `🎬 Έγκριση & προβολή · ${p.current.scene}`, (c) => set6(mark6(approveProposal(c, players, now), 'story_ok'), { storyN: n + 1 }));
  }
  // 🪑 Καρέκλα ανάκρισης από τον Σκηνοθέτη: σηκώνεται μετά από λίγο (εκτός αν παίζει Αλήθεια ή Θάρρος)
  if (cg.chair?.active && cg.game !== 'tod' && now - (cg.chair.at || 0) > 20000) return step(`r6-chair-out:${cg.chair.at}`, 500, '🪑 Τέλος ανάκρισης', (c) => chairOut(c, now));
  return undefined;
}

// Όταν η σκηνή είναι ελεύθερη: ξεκινά ό,τι νέο λείπει.
export function r6Free({ cg, players, now, step, rnd }) {
  if (cg.status !== 'active' || players.length < 2) return null;
  const r6 = r6Of(cg);
  const done = r6.done || [];
  const a = cg.act || 0;
  // 🏰 Βίλα: θέμα, χώρος, φωτισμός, σύμβολα ομάδων (στην αρχή) · ο φωτισμός γυρνά σε «αυτόματα» από την 2η πράξη
  if (!r6.villa) {
    const teams = T.teamsOf(cg);
    const s = step('r6-villa', 3000, '🏰 Προσωποποίηση Βίλας', (c) => mark6(set6(c, { villa: 1 }), 'villa'));
    return { ...s, side: () => villaPatch({}, { theme: 'glam', room: 'Σαλόνι', light: 'party', emblems: Object.fromEntries(teams.map((tm, i) => [tm.id, EMBLEMS[i % EMBLEMS.length]])) }) };
  }
  if (r6.villa === 1 && a >= 1) { const s = step('r6-villa-auto', 2000, '🏰 Φωτισμός · αυτόματα', (c) => set6(c, { villa: 2 })); return { ...s, side: () => villaPatch({}, { theme: 'glam', room: 'Πισίνα', light: 'auto' }) }; }
  // 🕵️ κρυφή αποστολή κουτιού: η διοργανώτρια την επιβεβαιώνει
  const bm = Object.entries(cg.boxMissions || {}).find(([, m]) => !m.done && now - (m.at || 0) > 20000);
  if (bm) return step(`r6-mbox-mission:${bm[0]}`, 3000, '🕵️ Κρυφή αποστολή κουτιού · ✓', (c) => mark6(mboxMissionDone(c, bm[0], now), 'mbox_mission_ok'));
  // 📦 Μυστικό Κουτί: λίγα ανά πράξη, κάθε φορά ένα είδος που δεν έχει βγει
  const boxes = (r6.boxActs || {})[a] || 0;
  const missing = MBOX_KINDS.filter((k) => !done.includes(`mbox_${k.id}`));
  const perAct = Math.max(2, Math.ceil(MBOX_KINDS.length / Math.max(1, E.actsOf(cg).length - 1))); // να βγουν όλα τα είδη και σε σύντομη βραδιά
  if (missing.length && boxes < perAct && !cg.mbox) {
    const pid = players[Math.floor(rnd() * players.length) % players.length].id;
    return step(`r6-mbox:${a}:${boxes}`, 4000, `📦 Μυστικό Κουτί · ${missing[0].title}`, (c) => set6(openMysteryBox(c, pid, players, { kind: missing[0].id, rng: rnd, now }), { boxActs: { ...(r6.boxActs || {}), [a]: boxes + 1 } }));
  }
  // 🎲 Ζάρι Απόδρασης: αν δεν έχει μπει καμία στο κελί, η πρόβα βάζει την τελευταία της κατάταξης
  if (!done.includes('escape') && a >= 1) {
    if (players.some((p) => E.isJailed(cg, p.id))) {
      return step(`r6-escape:${a}`, 4000, '🎲 Απόδραση με ζάρι', (c) => {
        let o = E.escapeRoll(c, rnd, now);
        if (r6.jailPid && E.isJailed(o, r6.jailPid)) o = E.jailRelease(o, r6.jailPid, 'time', now); // το κελί της δοκιμής δεν μένει ανοιχτό
        return mark6(o, 'escape');
      });
    }
    if (!isMultiDay(cg)) {
      const last = E.ranking(cg, players).at(-1);
      return step(`r6-jail:${a}`, 3000, '⛓️ Κελί · δοκιμή πρόβας', (c) => set6(E.logLine({ ...c, jail: { ...(c.jail || {}), [last.id]: { at: now, act: a, out: null, carried: true } }, board: c.board ? { ...c.board, order: c.board.order.filter((id) => id !== last.id) } : c.board }, `⛓️ ΚΕΛΙ: ${last.name} · πρόβα`, now), { jailPid: last.id }));
    }
  }
  // 🥂 Διάλειμμα με Lounge (μία φορά)
  if (!done.includes('lounge') && !r6.standby && a >= 1) return step(`r6-standby:${a}`, 3000, '⏸ Διάλειμμα · Lounge', (c) => set6(E.setStandby(c, true, now), { standby: 1 }));
  // 🏆 Πρωτάθλημα (μία φορά, από τη 2η πράξη)
  if (!r6.tour && a >= 1) return step('r6-tour', 4000, '🏆 Πρωτάθλημα · έναρξη', (c) => set6(TR.tourStart(c, players, { kind: 'solo', rng: rnd, now }), { tour: 1 }));
  return null;
}

// Στο διάλειμμα: η διοργανώτρια διαλέγει κάρτα Lounge.
export function r6Standby({ cg, step, rnd, now }) {
  if (r6Done(cg).includes('lounge')) return undefined;
  return step('r6-lounge', 5000, '🥂 Lounge · κάρτα συζήτησης', (c) => mark6(loungePick(c, Math.floor(rnd() * LOUNGE_CARDS.length), now), 'lounge'));
}

// ---------- 33.2.0 · 🔒 Lockdown & Heels στην Πρόβα: μία ολόκληρη παρτίδα (3 γύροι) μετά το Slot Arena ----------
// Οι εικονικές παίζουν από τον LockDirector (ίδιος δρόμος με τα κινητά)· εδώ μόνο άνοιγμα, έναρξη και κλείσιμο.
import * as LK from './lockdown.js';
export function r7Lockdown({ cg, players, now, step }) {
  if (cg.bach || players.length < 3 || cg.r7?.done) return undefined;
  const lk = cg.lock;
  if (!lk?.on) return step('r7-open', 4000, '🔒 LOCKDOWN & HEELS', (c) => LK.setting(LK.open(c, players, now), { rounds: 3 }, now));
  if (lk.phase === 'lobby') return step('r7-start', 4000, '▶ Έναρξη Παρτίδας (Lockdown & Heels)', (c) => LK.startMatch(c, now));
  if (lk.phase === 'end') {
    if (now - (lk.winner?.at || 0) < 10000) return null;
    return step('r7-close', 500, '🔒 Κλείσιμο Lockdown & Heels', (c) => ({ ...LK.close(c), r7: { done: true, team: lk.winner?.team || null } }));
  }
  // Τρέχει: οι εικονικές παίζουν (ίδιες κινήσεις με τα κινητά) και η φάση κλείνει μόλις παίξουν όλες
  const bots = players.filter((p) => p.bot).map((p) => p.id);
  return step(`r7:${lk.round}:${lk.step}:${lk.phase}`, 3000, `🔒 ${lk.phase}`, (c) => LK.tick(LK.botMoves(c, bots, now), now + 120000));
}

// ---------- 33.3.0 · 🎞️ Ταινία της βραδιάς στην Πρόβα: παίζει στην TV (αρχή, παύση, συνέχεια, τέλος) ----------
import * as FM from './nightFilm.js';
export function r8Film({ cg, players, now, step }) {
  if (players.length < 2 || cg.r8?.done) return undefined;
  const f = cg.film;
  const r8 = cg.r8 || {};
  if (!f && !r8.started) return step('r8-start', 3000, '🎞️ Ταινία της βραδιάς στην TV', (c) => ({ ...FM.filmStart(c, now), r8: { started: true, paused: false, resumedAt: 0, done: false } }));
  if (!f) return step('r8-close', 500, '🎞️ Τέλος ταινίας', (c) => ({ ...c, r8: { ...c.r8, done: true } }));
  if (!f.paused && !r8.paused && now - f.at >= 12000) return step('r8-pause', 3000, '⏸ Παύση ταινίας', (c) => ({ ...FM.filmPause(c, now), r8: { ...c.r8, paused: true } }));
  if (f.paused) return step('r8-resume', 3000, '▶ Συνέχεια ταινίας', (c) => ({ ...FM.filmResume(c, now), r8: { ...c.r8, resumedAt: now } }));
  if (r8.resumedAt && now - r8.resumedAt >= 12000) return step('r8-stop', 3000, '■ Τέλος ταινίας', (c) => FM.filmStop(c));
  return null;
}

// 6.3.0 · 🎲 Πρόβα των 3 νέων 18+ παιχνιδιών: 🍾 Μπουκάλα (γύρισμα, ΕΚΤΕΛΩ, ✅) · 🎭 Υποκόπτης (γύρος, παγίδα, σκηνή,
// ψήφοι όλων, αποκάλυψη) · 🔗 Αλυσίδα (και οι 11 κρίκοι ως το Στέμμα). Τα βήματα που κάνουν τα κινητά τα κάνουν εδώ οι bots.
export function r9NewGames({ cg, players, now, step }) {
  if (players.length < 3 || cg.r9?.done) return undefined;
  const i = cg.r9?.i || 0;
  const S = [
    ['🍾 Μπουκάλα: άνοιγμα', (c) => NG.ngOpen(c, 'spin', now)],
    ['🍾 Μπουκάλα: γύρισμα', (c) => NG.spinGo(c, players, 'classic', Math.random, now)],
    ['🍾 Μπουκάλα: ΕΚΤΕΛΩ (κινητό κορυφής)', (c) => NG.spinChoice(c, c.ng?.target, 'do', players, now)],
    ['🍾 Μπουκάλα: ✅ Πέτυχε', (c) => NG.spinResult(c, true, players)],
    ['🎭 Υποκόπτης: άνοιγμα', (c) => NG.ngOpen(NG.ngClose(c), 'mole', now)],
    ['🎭 Υποκόπτης: νέος γύρος', (c) => NG.moleStart(c, players, Math.random, now)],
    ['🎭 Υποκόπτης: παγίδα (κινητό Υποκόπτη)', (c) => NG.moleArm(c, c.ng?.mole, c.ng?.offer?.[0], Math.random, now)],
    ['🎭 Υποκόπτης: σκηνή ✅', (c) => NG.moleScene(c, 'ok', players)],
    ['🎭 Υποκόπτης: ψηφίζουν όλες', (c) => players.reduce((x, p) => NG.moleVote(x, p.id, players.find((q) => q.id !== p.id)?.id), c)],
    ['🎭 Υποκόπτης: αποκάλυψη', (c) => NG.moleReveal(c, players)],
    ['🔗 Αλυσίδα: άνοιγμα & Κρίκος 1', (c) => NG.chainStart(NG.ngOpen(NG.ngClose(c), 'chain', now), players, players[0].id, Math.random, now)],
    ['🔗 Αλυσίδα: οι 11 κρίκοι', (c) => {
      let x = c;
      for (let k = 0; k < 30 && x.ng?.phase !== 'end'; k += 1) {
        const g = x.ng;
        if (g.phase === 'pick') x = NG.chainPick(x, g.holder, players.find((p) => p.id !== g.holder)?.id, players);
        else if (NG.chainRing(g)?.duo) x = NG.chainFinal(x, g.holder, players);
        else x = NG.chainResult(x, true, players);
      }
      return x;
    }],
    ['🎲 Τέλος νέων παιχνιδιών', (c) => NG.ngClose(c)],
  ];
  if (i >= S.length) return step('r9-done', 300, '🎲 Νέα 18+ παιχνίδια: ΟΚ', (c) => ({ ...c, r9: { ...c.r9, done: true, ok: !!c.r9?.chainEnd && !!c.r9?.moleReveal } }));
  const [label, fn] = S[i];
  return step(`r9-${i}`, 2500, label, (c) => {
    const n = fn(c);
    return { ...n, r9: { ...(c.r9 || {}), i: i + 1, moleReveal: c.r9?.moleReveal || n.ng?.phase === 'reveal', chainEnd: c.r9?.chainEnd || (n.ng?.id === 'chain' && n.ng?.phase === 'end') } };
  });
}
