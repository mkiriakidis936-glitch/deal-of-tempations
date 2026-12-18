// 31.3.0 · Ομαδικές Δοκιμασίες & Μυστικό Κουτί με Θυσία Ομάδας (DEAL_OF_TEMPATIONS_PLUS.pdf).
// cg.teams = [{ id, pids, freedom, locked, prized }] · cg.tt = ενεργή ομαδική δοκιμασία · cg.tbox = ανοιχτό κουτί · cg.tbank = προσφορά Banker.
import * as E from './campaignEngine.js';
import { spinWheel } from './movieGamesEngine.js';
import { TEAM_TRIALS, TEAM_DONE_POINTS, teamTrialOf, teamBoxOf, bankerOfferOf, BANKER_SECS } from '../data/modes/teamTrials.js';

export const TEAM_IDS = ['A', 'B', 'C', 'D', 'E'];
export const teamName = (id) => `Ομάδα ${{ A: 'Α', B: 'Β', C: 'Γ', D: 'Δ', E: 'Ε' }[id] || id}`;
// Ο server συγχωνεύει πίνακες αντικειμένων ανά id → κρατάμε τις παλιές θέσεις ομάδων (κενές = εκτός).
export const teamsOf = (cg) => (cg?.teams || []).filter((t) => t.pids?.length);
export const teamOfPid = (cg, pid) => teamsOf(cg).find((t) => t.pids.includes(pid)) || null;

// Ομάδες: ζευγάρια με τη σειρά των παικτριών (2–10 παίκτριες). Μονός αριθμός → η τελευταία ομάδα έχει 3.
export function autoTeams(cg, pids = []) {
  const list = [...new Set(pids)].slice(0, 10);
  const teams = [];
  for (let i = 0; i < list.length; i += 2) teams.push(list.slice(i, i + 2));
  if (teams.length > 1 && teams[teams.length - 1].length === 1) teams[teams.length - 2].push(teams.pop()[0]);
  return setTeams(cg, teams);
}
export function setTeams(cg, groups = []) {
  const g = groups.filter((x) => x.length).slice(0, TEAM_IDS.length);
  const teams = TEAM_IDS.slice(0, Math.max(4, g.length, cg.teams?.length || 0)).map((id, i) => ({ id, pids: g[i] || [], freedom: 0, locked: false, prized: false, prizeReady: false }));
  return E.logLine({ ...cg, teams }, `👥 Ομάδες: ${teams.filter((t) => t.pids.length).map((t) => `${teamName(t.id)} (${t.pids.length})`).join(' · ')}`);
}
// Μετακίνηση μίας παίκτριας σε άλλη ομάδα (ή εκτός ομάδων με '').
export function movePid(cg, pid, teamId) {
  const groups = TEAM_IDS.map((id) => (teamsOf(cg).find((t) => t.id === id)?.pids || []).filter((p) => p !== pid));
  if (teamId) groups[TEAM_IDS.indexOf(teamId)].push(pid);
  const keep = cg?.teams || [];
  const teams = TEAM_IDS.map((id, i) => ({ ...(keep.find((t) => t.id === id) || { id, freedom: 0, locked: false, prized: false, prizeReady: false }), pids: groups[i] }));
  return { ...cg, teams };
}

// ---------- Ομαδικές Δοκιμασίες (Κάρτες 1–8) ----------
export function startTeamTrial(cg, id, pids = [], now = Date.now(), rnd = Math.random) {
  const t = teamTrialOf(id);
  if (!t || !pids.length) return cg;
  const side = Object.fromEntries(pids.map((p) => [p, rnd() < 0.5 ? 'L' : 'R']));
  const mission = t.missions ? t.missions[Math.floor(rnd() * t.missions.length)] : '';
  let out = { ...cg, tt: { id, pids, at: now, until: now + t.secs * 1000, res: Object.fromEntries(pids.map((p) => [p, null])), bonus: Object.fromEntries(pids.map((p) => [p, 0])), side, mission, stages: Object.fromEntries(pids.map((p) => [p, 0])), done: false } };
  out = { ...out, tt: { ...out.tt, captains: autoCaptains(out, pids) } }; // 34.1.2 · 👑 Αρχηγός ομάδας
  if (t.state) for (const p of pids) out = E.setState(out, p, t.state);
  return E.logLine(out, `👥 Ομαδική δοκιμασία · Κάρτα ${t.no}: ${t.title}`, now);
}
// 34.1.2 · 👑 Αρχηγός ομάδας: αυτόματα η παίκτρια με την υψηλότερη βαθμολογία/λεία, ή κλήρωση από το Tablet.
export function autoCaptains(cg, pids = []) {
  const out = {};
  for (const t of teamsOf(cg)) {
    const mine = t.pids.filter((p) => pids.includes(p));
    if (!mine.length) continue;
    out[t.id] = [...mine].sort((a, b) => { const x = E.statsOf(cg, a); const y = E.statsOf(cg, b); return (y.points + y.loot) - (x.points + x.loot); })[0];
  }
  return out;
}
export function drawCaptain(cg, teamId, rnd = Math.random) {
  const t = teamsOf(cg).find((x) => x.id === teamId);
  if (!cg?.tt || !t) return cg;
  const mine = t.pids.filter((p) => cg.tt.pids.includes(p));
  if (!mine.length) return cg;
  return { ...cg, tt: { ...cg.tt, captains: { ...(cg.tt.captains || {}), [teamId]: mine[Math.floor(rnd() * mine.length)] } } };
}
export const ttLeft = (cg, now = Date.now()) => (cg?.tt && !cg.tt.done ? Math.max(0, Math.ceil((cg.tt.until - now) / 1000)) : 0);
// Από το κινητό: done | skip (μόνο όσο τρέχει, μόνο για τη δική της θέση). Στη «Σκυταλοδρομία» το done προχωρά ένα στάδιο.
export function applyTT(cg, pid, value, now = Date.now()) {
  const tt = cg?.tt;
  const t = tt && teamTrialOf(tt.id);
  if (!t || tt.done || !tt.pids.includes(pid) || tt.res[pid]) return { cg, line: '' };
  if (now > tt.until + 5000) return { cg, line: '' };
  if (value === 'done' && t.stages) {
    const n = (tt.stages?.[pid] || 0) + 1;
    const stages = { ...tt.stages, [pid]: n };
    if (n < t.stages.length) return { cg: { ...cg, tt: { ...tt, stages } }, line: `🏁 Στάδιο ${n}/${t.stages.length}` };
    return { cg: { ...cg, tt: { ...tt, stages, res: { ...tt.res, [pid]: 'done' }, doneAt: { ...(tt.doneAt || {}), [pid]: now } } }, line: '🏁 Όλα τα στάδια' };
  }
  const v = value === 'done' ? 'done' : 'skip';
  return { cg: { ...cg, tt: { ...tt, res: { ...tt.res, [pid]: v }, doneAt: { ...(tt.doneAt || {}), [pid]: now } } }, line: v === 'done' ? `✅ ${t.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}` : `⏭ ${t.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}` };
}
// Tablet: ορίζει αποτέλεσμα (done | fail | skip) ή bonus (0..bonus) για μία παίκτρια.
export const setTTRes = (cg, pid, v) => (cg?.tt && !cg.tt.done ? { ...cg, tt: { ...cg.tt, res: { ...cg.tt.res, [pid]: v } } } : cg);
export function setTTBonus(cg, pid, n) {
  const t = cg?.tt && teamTrialOf(cg.tt.id);
  if (!t || cg.tt.done) return cg;
  return { ...cg, tt: { ...cg.tt, bonus: { ...cg.tt.bonus, [pid]: Math.max(0, Math.min(t.bonus, n)) } } };
}
// Κλείσιμο: +3 ολοκλήρωσης + bonus σε όσες ολοκλήρωσαν· όσες απέτυχαν/αρνήθηκαν → ποινή Τροχού (ο Tablet τον γυρίζει).
export function finishTeamTrial(cg, now = Date.now()) {
  const tt = cg?.tt;
  const t = tt && teamTrialOf(tt.id);
  if (!t || tt.done) return cg;
  let out = E.withUndo(cg);
  const wheelDue = [];
  for (const p of tt.pids) {
    const r = tt.res[p];
    if (r === 'done') out = E.unlockCard(E.applyDelta(out, p, { points: TEAM_DONE_POINTS + (tt.bonus[p] || 0) }, { undoable: false }), p, tt.id, now); // 32.4.0 · 🃏
    else if (t.wheels.length && (r === 'fail' || r === null || (r === 'skip' && t.id !== 'k6'))) wheelDue.push(p);
    if (r !== 'done') out = E.addPass(out, p);
  }
  const won = tt.pids.filter((p) => tt.res[p] === 'done').length;
  out = { ...out, tt: { ...tt, done: true, doneAt: now, wheelDue } };
  return E.logLine(out, `👥 Κάρτα ${t.no}: ${won}/${tt.pids.length} ολοκλήρωσαν${wheelDue.length ? ` · ${wheelDue.length} σε Τροχό` : ''}`, now);
}
export const closeTeamTrial = (cg) => ({ ...cg, tt: null });
// Ποινή Τροχού από ομαδική δοκιμασία/κουτί. Η 🛡️ άμυνα (Κουτί 01 / Banker) τη σώζει μία φορά.
export function teamWheel(cg, pid, wheelId, now = Date.now(), rng = Math.random) {
  const s = E.statsOf(cg, pid);
  let out = cg;
  if (cg?.tt?.wheelDue) out = { ...out, tt: { ...out.tt, wheelDue: out.tt.wheelDue.filter((p) => p !== pid) } };
  if (s.flags?.teamShield) {
    out = { ...out, players: { ...out.players, [pid]: { ...E.statsOf(out, pid), flags: { ...s.flags, teamShield: false } } } };
    return E.logLine(out, '🛡️ Η άμυνα της ομάδας τη σώζει από τον Τροχό', now);
  }
  return spinWheel(out, wheelId, pid, { reason: 'team', rng, now }).cg;
}
const giveShield = (cg, pid) => ({ ...cg, players: { ...cg.players, [pid]: { ...E.statsOf(cg, pid), flags: { ...(E.statsOf(cg, pid).flags || {}), teamShield: true } } } });
const patchTeam = (cg, id, patch) => ({ ...cg, teams: (cg.teams || []).map((t) => (t.id === id ? { ...t, ...patch } : t)) });
const mateOf = (cg, teamId, sac) => teamsOf(cg).find((t) => t.id === teamId)?.pids.find((p) => p !== sac) || null;

// ---------- Μυστικό Κουτί (Κουτιά 01–04) ----------
export function openTeamBox(cg, teamId, boxId, now = Date.now()) {
  const b = teamBoxOf(boxId);
  if (!b || !teamsOf(cg).some((t) => t.id === teamId)) return cg;
  return E.logLine({ ...cg, tbox: { team: teamId, box: boxId, at: now, stage: 'pick', sac: null, mate: null, until: null, pose: null, result: null, from: null } }, `🎁 ${teamName(teamId)} ανοίγει το Κουτί ${b.no} · ${b.title}`, now);
}
// Η θυσία: από το κινητό («Θυσιάζομαι εγώ») ή από το Tablet. Ξεκινά το χρονόμετρο του κουτιού.
export function pickSacrifice(cg, pid, now = Date.now()) {
  const x = cg?.tbox;
  const b = x && teamBoxOf(x.box);
  const team = x && teamsOf(cg).find((t) => t.id === x.team);
  if (!b || x.stage !== 'pick' || !team?.pids.includes(pid)) return cg;
  let out = { ...cg, tbox: { ...x, stage: 'run', sac: pid, mate: mateOf(cg, x.team, pid), until: now + b.secs * 1000 } };
  if (b.state) out = E.setState(out, pid, b.state);
  return out;
}
export const setBoxPose = (cg, pose) => (cg?.tbox ? { ...cg, tbox: { ...cg.tbox, pose } } : cg);
export const boxLeft = (cg, now = Date.now()) => (cg?.tbox?.stage === 'run' ? Math.max(0, Math.ceil((cg.tbox.until - now) / 1000)) : 0);
// Αποτέλεσμα θυσίας: done | fail. Το κουτί δίνει το όφελός του στη συμπαίκτρια/ομάδα.
export function resolveBox(cg, result, now = Date.now()) {
  const x = cg?.tbox;
  const b = x && teamBoxOf(x.box);
  if (!b || x.stage !== 'run') return cg;
  let out = E.withUndo(cg);
  const ok = result === 'done';
  const lines = [];
  if (x.from === 'deal') { // θυσία από DEAL του Banker: το όφελος της προσφοράς
    const o = bankerOfferOf(cg.tbank?.offer);
    if (ok && o?.effect === 'shield' && x.mate) { out = giveShield(out, x.mate); lines.push('🛡️ Η συμπαίκτρια σώθηκε από τον Τροχό'); }
    if (ok && o?.effect === 'freedom') { out = patchTeam(out, x.team, { prizeReady: true }); lines.push('🔓 Ελευθερία + Δώρο έτοιμα για τη συμπαίκτρια'); }
    if (ok && o?.effect === 'lock') { out = patchTeam(out, x.team, { locked: true }); lines.push('🔒 Κλείδωμα πίνακα υπέρ της ομάδας'); }
  } else if (ok) {
    if (b.mateWin && x.mate) { out = E.applyDelta(out, x.mate, b.mateWin, { undoable: false }); lines.push(`${b.gold ? '🥇 Χρυσό μπόνους' : '➕'} +${b.mateWin.points} στη συμπαίκτρια`); }
    if (b.shield && x.mate) { out = giveShield(out, x.mate); lines.push('🛡️ Άμυνα συμπαίκτριας'); }
    if (b.freedom) { const t = teamsOf(out).find((y) => y.id === x.team); out = patchTeam(out, x.team, { freedom: (t?.freedom || 0) + b.freedom }); lines.push('🔓 Βήμα προς την ΕΛΕΥΘΕΡΙΑ + ΔΩΡΟ'); }
    if (b.trap) lines.push('🪤 Η παγίδα αποφεύχθηκε');
  } else if (b.trap) lines.push('🪤 Παγίδα: η ομάδα χάνει πόντους ή περνάει σε κλήρωση ποινής');
  out = { ...out, tbox: { ...x, stage: 'done', result: ok ? 'done' : 'fail', resolvedAt: now } };
  return E.logLine(out, `🎁 Κουτί ${b.no}: ${ok ? 'η θυσία ολοκληρώθηκε' : 'η θυσία δεν ολοκληρώθηκε'}${lines.length ? ` · ${lines.join(' · ')}` : ''}`, now);
}
// Παγίδα (Κουτί 03) χωρίς θυσία: όλη η ομάδα χάνει πόντους (όσο η Εναλλακτική Ποινή της βραδιάς). Ο Τροχός γυρίζει με teamWheel.
export function trapLoss(cg, now = Date.now()) {
  const x = cg?.tbox;
  const team = x && teamsOf(cg).find((t) => t.id === x.team);
  if (!team) return cg;
  const n = E.refusePenaltyOf(cg);
  let out = E.withUndo(cg);
  for (const p of team.pids) out = E.applyDelta(out, p, { points: -n }, { penalty: true, undoable: false });
  return E.logLine({ ...out, tbox: { ...out.tbox, trapPaid: true } }, `🪤 ${teamName(team.id)}: −${n} πόντοι στην καθεμία`, now);
}
export const closeTeamBox = (cg) => ({ ...cg, tbox: null });

// ---------- Banker: προσφορά → DEAL / NO DEAL ----------
export function bankerOffer(cg, teamId, offerId, now = Date.now()) {
  const o = bankerOfferOf(offerId);
  if (!o || !teamsOf(cg).some((t) => t.id === teamId)) return cg;
  return E.logLine({ ...cg, tbank: { team: teamId, offer: offerId, at: now, until: now + BANKER_SECS * 1000, decision: null, decidedAt: null } }, `📞 Banker → ${teamName(teamId)}: ${o.title}`, now);
}
export const bankLeft = (cg, now = Date.now()) => (cg?.tbank && !cg.tbank.decision ? Math.max(0, Math.ceil((cg.tbank.until - now) / 1000)) : 0);
// DEAL / NO DEAL: από κινητό μέλους της ομάδας ή από το Tablet. Η πρώτη απόφαση σφραγίζει.
export function bankDecide(cg, value, pid = null, now = Date.now()) {
  const k = cg?.tbank;
  if (!k || k.decision) return cg;
  if (pid && !teamsOf(cg).find((t) => t.id === k.team)?.pids.includes(pid)) return cg;
  const decision = value === 'deal' ? 'deal' : 'nodeal';
  let out = { ...cg, tbank: { ...k, decision, decidedAt: now, by: pid } };
  // DEAL: ανοίγει θυσία (η ομάδα επιλέγει ποια) με τη δοκιμασία ενός από τα 4 κουτιά (ο Tablet διαλέγει ποιο).
  if (decision === 'deal') out = { ...out, tbox: { team: k.team, box: 'b1', at: now, stage: 'pick', sac: null, mate: null, until: null, pose: null, result: null, from: 'deal' } };
  return E.logLine(out, decision === 'deal' ? `🟢 DEAL · ${teamName(k.team)}` : `🔴 NO DEAL · ${teamName(k.team)}`, now);
}
export const setDealTest = (cg, boxId) => (cg?.tbox?.from === 'deal' && cg.tbox.stage === 'pick' && teamBoxOf(boxId) ? { ...cg, tbox: { ...cg.tbox, box: boxId } } : cg);
export const closeBank = (cg) => ({ ...cg, tbank: null });

// ---------- Τελικό Έπαθλο: Ελευθερία κοπέλας + Δώρο ----------
export function teamPrize(cg, teamId, matePid, now = Date.now()) {
  const team = teamsOf(cg).find((t) => t.id === teamId);
  if (!team || !team.pids.includes(matePid)) return cg;
  let out = E.releaseAll(cg, matePid);
  out = patchTeam(out, teamId, { prized: true, prizeReady: false });
  return E.logLine({ ...out, tprize: { team: teamId, pid: matePid, at: now } }, `🎁 ΕΛΕΥΘΕΡΙΑ ΚΟΠΕΛΑΣ + ΔΩΡΟ · ${teamName(teamId)}`, now);
}
export const closePrize = (cg) => ({ ...cg, tprize: null });

export { TEAM_TRIALS };
