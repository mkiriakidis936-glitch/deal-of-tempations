// 31.6.0 · Release 2.0 στην Πρόβα: ΟΛΑ τα καινούργια παίζονται αυτόματα, μοιρασμένα στις πράξεις.
// Οι εικονικές παίκτριες παίζουν με τις ΙΔΙΕΣ κινήσεις κινητού (applyMovieAction) που στέλνει ένα αληθινό κινητό.
// r2Live: συνεχίζει ό,τι νέο τρέχει (undefined = τίποτα δικό μου, null = περιμένει, step = επόμενο βήμα).
// r2Free: όταν η σκηνή είναι ελεύθερη, ξεκινά το επόμενο νέο που λείπει.
import * as E from './campaignEngine.js';
import * as T from './teamGames.js';
import { applyMovieAction } from './movieActions.js';
import { startMini, closeMini, miniOf, startSudden, closeSudden, SUDDEN_LEAD_MS, SUDDEN_MS } from './miniGames.js';
import { CLASSES } from '../data/modes/classes.js';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS } from '../data/modes/teamTrials.js';

export const R2_FEATURES = [
  'class', 'teams', 'mini_duel', 'mini_bowling', 'mini_dance', 'sudden', 'streak', 'pu',
  ...TEAM_TRIALS.map((t) => t.id), ...TEAM_BOXES.map((b) => b.id), ...BANKER_OFFERS.map((o) => o.id), 'prize',
];
const r2Of = (cg) => cg.r2 || { done: [], acts: [] };
const markDone = (c, id) => { const r = r2Of(c); return { ...c, r2: { ...r, done: [...r.done, id], acts: [...r.acts, c.act || 0] } }; };
const setR2 = (c, patch) => ({ ...c, r2: { ...r2Of(c), ...patch } });
const actAt = (now) => (c, pl, a) => applyMovieAction(c, { at: now, ...a }, { players: pl, now }).cg; // κίνηση κινητού στο ρολόι της πρόβας
const pickOf = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];

export function r2Live({ cg, players, now, step, rnd }) {
  const act = actAt(now);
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
  if (cg.tprize) return now - cg.tprize.at < 9000 ? null : step(`r2-prize-close:${cg.tprize.at}`, 500, '🎁 Κλείσιμο', (c) => T.closePrize(c));
  return undefined;
}

export function r2Free({ cg, players, now, step, rnd }) {
  const act = actAt(now);
  const r2 = r2Of(cg);
  const pending = R2_FEATURES.filter((f) => !r2.done.includes(f));
  if (!pending.length || players.length < 2) return null;
  const a = cg.act || 0;
  const actsLeft = Math.max(1, E.actsOf(cg).length - a);
  const here = r2.acts.filter((x) => x === a).length;
  if (here >= Math.ceil((pending.length + here) / actsLeft)) return null;
  const f = pending[0];
  const ids = [...players].sort(() => rnd() - 0.5).map((p) => p.id);
  const go = (label, fn) => step(`r2:${f}`, 4000, label, (c) => markDone(fn(c), f));
  if (f === 'class') return go('🎭 Επιλογή χαρακτήρα', (c) => players.reduce((o, p, i) => act(o, players, { type: 'cg_class', playerId: p.id, value: CLASSES[i % CLASSES.length].id }), c));
  if (f === 'teams') return go('👥 Ομάδες', (c) => T.autoTeams(c, players.map((p) => p.id)));
  if (f === 'mini_duel') return go('⚔️ Μονομαχία · Βελάκια', (c) => startMini(c, 'darts', ids[0], now, ids[1]));
  if (f === 'mini_bowling') return go('🎳 Μπόουλινγκ', (c) => startMini(c, 'bowling', ids[0], now));
  if (f === 'mini_dance') return go('💃 Χορός με βέλη', (c) => startMini(c, 'dance', ids[0], now));
  if (f === 'sudden') return go('⚡ Ξαφνικός θάνατος', (c) => startSudden(c, ids.slice(0, 2), now));
  if (f === 'streak') return go('🔥 STREAK', (c) => setR2(c, { streak: { pid: ids[0], left: 4 } }));
  if (f === 'pu') return go('⚡ Power-ups', (c) => setR2(c.board ? { ...c, board: { ...c.board, inv: { ...(c.board.inv || {}), [ids[0]]: [...(c.board.inv?.[ids[0]] || []), 'shield', 'dice2', 'steal2'] } } } : c, { pu: { pid: ids[0], left: ['shield', 'dice2', 'steal2'] } }));
  const teams = T.teamsOf(cg);
  if (!teams.length) return go('👥 Ομάδες', (c) => T.autoTeams(c, players.map((p) => p.id)));
  const tr = TEAM_TRIALS.find((t) => t.id === f);
  if (tr) return go(`👥 Κάρτα ${tr.no} · ${tr.title}`, (c) => T.startTeamTrial(c, tr.id, tr.byTeam ? teams.flatMap((t) => t.pids) : players.map((p) => p.id), now, rnd));
  const bx = TEAM_BOXES.find((b) => b.id === f);
  if (bx) return go(`🎁 Κουτί ${bx.no}`, (c) => T.openTeamBox(c, pickOf(teams, rnd).id, bx.id, now));
  const of = BANKER_OFFERS.find((o) => o.id === f);
  if (of) return go(`📞 Banker ${of.no}`, (c) => T.bankerOffer(c, pickOf(teams, rnd).id, of.id, now));
  if (f === 'prize') {
    const t = teams.find((y) => y.prizeReady) || teams[0];
    return go('🎁 Ελευθερία κοπέλας + Δώρο', (c) => T.teamPrize(c, t.id, t.pids[t.pids.length - 1], now));
  }
  return go('—', (c) => c);
}
