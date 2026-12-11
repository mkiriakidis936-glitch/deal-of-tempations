// 4.0.0 · Release 4.0: Εκδίκηση (15) · Κοινό ψηφίζει (8) · Η νύφη κάνει κουμάντο (20) · Χάρτης βίλας (19) ·
// Πακέτα βραδιάς (10) · σήματα για Traktor (9). Καθαρές συναρτήσεις: ίδιες για Tablet, TV, κινητά, server και τεστ.
import * as E from './campaignEngine.js';
import { WHEELS } from '../data/modes/movieGames.js';
import { VILLA_ZONES } from '../data/modes/continentGames.js';
import { autoPlan } from './nightFlow.js';

const pickN = (list, n, rng = Math.random) => { const a = [...list]; const out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(rng() * a.length), 1)[0]); return out; };
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || '—';
export const wheelItemById = (id) => WHEELS.flatMap((w) => w.items.map((i) => ({ ...i, wheel: w.id }))).find((i) => i.id === id) || null;
// Ποινές για την Εκδίκηση και την ψηφοφορία του κοινού: από τους Τροχούς 2–4 (οι πιο δυνατές).
export const strongPenalties = () => WHEELS.filter((w) => w.id >= 2).flatMap((w) => w.items.map((i) => ({ ...i, wheel: w.id })));

// ---------------- 15 · 😈 Εκδίκηση ----------------
// Κάθε 3η ποινή Τροχού μιας παίκτριας → κάρτα «Εκδίκηση» στο κινητό της: διαλέγει άλλη παίκτρια και μία από 3 ποινές.
export const REVENGE_EVERY = 3;
export const penCount = (cg, pid) => (cg?.penCount || {})[pid] || 0;
export function countPenalty(cg, pid, { now = Date.now(), rng = Math.random } = {}) {
  if (!cg || !pid || cg.bach) return cg;
  const n = penCount(cg, pid) + 1;
  let out = { ...cg, penCount: { ...(cg.penCount || {}), [pid]: n } };
  const busy = out.revenge && out.revenge.phase !== 'done';
  if (n % REVENGE_EVERY === 0 && !busy) {
    out = { ...out, revenge: { pid, at: now, phase: 'pick', n, opts: pickN(strongPenalties(), 3, rng).map((i) => i.id), target: null, itemId: null, pickedAt: null, doneAt: null } }; // όλα τα πεδία (ο server συγχωνεύει)
    out = E.logLine(out, `😈 ΕΚΔΙΚΗΣΗ: ${n} ποινές — η κάρτα «Εκδίκηση» πάει στο κινητό της`, now);
  }
  return out;
}
export const revengeOf = (cg) => (cg?.revenge && cg.revenge.phase !== 'done' ? cg.revenge : null);
export function revengePick(cg, pid, target, itemId, now = Date.now()) {
  const r = cg?.revenge;
  if (!r || r.phase !== 'pick' || r.pid !== pid || !target || target === pid || !cg.players?.[target] || !r.opts.includes(itemId)) return cg;
  return E.logLine({ ...cg, revenge: { ...r, phase: 'exec', target, itemId, pickedAt: now } }, `😈 Εκδίκηση: ${wheelItemById(itemId)?.title || ''}`, now);
}
export function revengeDone(cg, now = Date.now()) {
  const r = cg?.revenge;
  if (!r || r.phase !== 'exec') return cg;
  return E.logLine({ ...cg, revenge: { ...r, phase: 'done', doneAt: now }, revengeLog: [...(cg.revengeLog || []), { pid: r.pid, target: r.target, itemId: r.itemId, at: now }] }, '😈 Η Εκδίκηση εκτελέστηκε', now);
}

// ---------------- 8 · 🗳️ Κοινό ψηφίζει (LIVE) ----------------
// Οι καλεσμένοι που δεν παίζουν σκανάρουν το QR της TV (σελίδα ΖΩΝΤΑΝΑ) και ψηφίζουν: ποινή για μια παίκτρια ή νικήτρια.
export const AUD_SECS = 45;
export const AUD_WINNER_POINTS = 2;
export function openAudPoll(cg, { kind = 'penalty', pid = null, pids = [], rng = Math.random, now = Date.now(), players = [] } = {}) {
  if (!cg) return cg;
  let options = [];
  let title = '';
  if (kind === 'penalty') {
    if (!pid) return cg;
    options = pickN(strongPenalties(), 3, rng).map((i) => ({ id: i.id, label: i.title }));
    title = `Ποια ποινή παίρνει η ${nameIn(players, pid)};`;
  } else {
    const list = (pids.length ? pids : players.map((p) => p.id)).filter((id) => cg.players?.[id]).slice(0, 6);
    if (list.length < 2) return cg;
    options = list.map((id) => ({ id, label: nameIn(players, id) }));
    title = 'Ποια είναι η νικήτρια;';
  }
  const poll = { id: `ap${now.toString(36)}`, kind, pid, title, options, open: true, at: now, until: now + AUD_SECS * 1000, closedAt: null, counts: null, result: null, rehVotes: null }; // όλα τα πεδία
  return E.logLine({ ...cg, audPoll: poll }, `🗳️ Το κοινό ψηφίζει: ${title}`, now);
}
// votes: { [optId]: πλήθος } από τον server (state.audVotes[pollId]) · στην Πρόβα προστίθενται οι εικονικές ψήφοι (rehVotes).
export function audCounts(poll, votes = {}) {
  const out = {};
  for (const o of poll?.options || []) out[o.id] = (Number(votes?.[o.id]) || 0) + (Number(poll?.rehVotes?.[o.id]) || 0);
  return out;
}
export const audLeader = (poll, votes = {}) => { const c = audCounts(poll, votes); const best = Math.max(0, ...Object.values(c)); return best > 0 ? (poll.options.find((o) => c[o.id] === best)?.id || null) : null; };
export function closeAudPoll(cg, votes = {}, { now = Date.now(), players = [] } = {}) {
  const p = cg?.audPoll;
  if (!p || !p.open) return cg;
  const counts = audCounts(p, votes);
  const result = audLeader(p, votes);
  let out = { ...cg, audPoll: { ...p, open: false, closedAt: now, counts, result } };
  const label = p.options.find((o) => o.id === result)?.label || 'καμία ψήφος';
  if (p.kind === 'winner' && result) out = E.applyDelta(out, result, { points: AUD_WINNER_POINTS }, { undoable: false });
  return E.logLine(out, p.kind === 'winner' ? `🗳️ Το κοινό ψήφισε νικήτρια: ${label}${result ? ` (+${AUD_WINNER_POINTS})` : ''}` : `🗳️ Το κοινό διάλεξε για την ${nameIn(players, p.pid)}: ${label}`, now);
}
export const audVisible = (cg, now = Date.now()) => !!cg?.audPoll && (cg.audPoll.open || now - (cg.audPoll.closedAt || 0) < 12000);

// ---------------- 20 · 👰 Η νύφη κάνει κουμάντο ----------------
// Κάρτες που παίζει ΜΟΝΟ η νύφη από το κινητό της, 2 ανά πράξη.
export const BRIDE_CMD_PER_ACT = 2;
export const BRIDE_CMDS = [
  { id: 'barefoot', icon: '🦶', title: 'Όλες ξυπόλυτες', text: 'Όλες βγάζουν παπούτσια, σαγιονάρες και κάλτσες για 5′.', secs: 300, target: false },
  { id: 'tie2', icon: '🪢', title: 'Δέσιμο 2′', text: 'Καρποί δεμένοι σφιχτά πίσω από την πλάτη με χοντρό σχοινί για 2′.', secs: 120, target: true },
  { id: 'tickle', icon: '🪶', title: 'Γαργάλημα 30″', text: '30″ γαργάλημα στις πατούσες, χωρίς να τραβήξει τα πόδια.', secs: 30, target: true },
  { id: 'cuffs', icon: '⛓️', title: 'Χειροπέδες', text: 'Χειροπέδες πίσω από την πλάτη ως την επόμενη σκηνή.', secs: 0, target: true },
  { id: 'dance', icon: '💃', title: 'Χορός για τη νύφη', text: '30″ χορός μπροστά στη νύφη.', secs: 30, target: true },
  { id: 'shot', icon: '🥃', title: 'Σφηνάκι', text: 'Ένα σφηνάκι (ή χυμός) χωρίς χέρια.', secs: 0, target: true },
];
export const brideCmdOf = (id) => BRIDE_CMDS.find((c) => c.id === id) || null;
export const brideCmdsLeft = (cg) => (cg?.bach ? Math.max(0, BRIDE_CMD_PER_ACT - ((cg.bach.cmdUsed || {})[cg.act || 0] || 0)) : 0);
export function brideCommand(cg, pid, cmdId, target = null, { now = Date.now(), players = [] } = {}) {
  const b = cg?.bach;
  const c = brideCmdOf(cmdId);
  if (!b || !c || b.brideId !== pid || brideCmdsLeft(cg) <= 0) return cg;
  if (b.cmd && !b.cmd.done) return cg;
  if (c.target && (!target || target === pid || !cg.players?.[target])) return cg;
  const act = cg.act || 0;
  const cmd = { id: c.id, target: c.target ? target : null, at: now, until: c.secs ? now + c.secs * 1000 : 0, done: false, doneAt: null };
  const out = { ...cg, bach: { ...b, cmd, cmdUsed: { ...(b.cmdUsed || {}), [act]: ((b.cmdUsed || {})[act] || 0) + 1 }, cmdLog: [...(b.cmdLog || []), { ...cmd, act }] } };
  return E.logLine(out, `👰 Κουμάντο νύφης: ${c.icon} ${c.title}${c.target ? ` · ${nameIn(players, target)}` : ' · όλες'}`, now);
}
export function brideCmdDone(cg, now = Date.now()) {
  const b = cg?.bach;
  if (!b?.cmd || b.cmd.done) return cg;
  return E.logLine({ ...cg, bach: { ...b, cmd: { ...b.cmd, done: true, doneAt: now } } }, '👰 Το κουμάντο της νύφης εκτελέστηκε', now);
}
export const brideCmdVisible = (cg, now = Date.now()) => !!cg?.bach?.cmd && (!cg.bach.cmd.done || now - (cg.bach.cmd.doneAt || 0) < 6000);
// choice από το κινητό: «cmd_<id>» ή «cmd_<id>:<pid>»
export const CMD_CHOICE = /^cmd_([a-z0-9]{2,12})(?::([\w-]{1,80}))?$/;

// ---------------- 19 · 🏰 Χάρτης βίλας ----------------
// Κάτοψη που ζωγραφίζει το ίδιο το app (χωρίς φωτογραφίες): 4 ζώνες σε καμβά 1000×600.
export const VILLA_MAP = [
  { zone: VILLA_ZONES[0], icon: '🛋️', x: 40, y: 40, w: 560, h: 300 },
  { zone: VILLA_ZONES[1], icon: '🌿', x: 620, y: 40, w: 340, h: 300 },
  { zone: VILLA_ZONES[2], icon: '🍸', x: 40, y: 360, w: 400, h: 200 },
  { zone: VILLA_ZONES[3], icon: '🛏️', x: 460, y: 360, w: 500, h: 200 },
];
export function villaMap(cg = {}) {
  const owners = cg.villaZones || {};
  const since = cg.villaZoneSince || {};
  return VILLA_MAP.map((r) => ({ ...r, owner: owners[r.zone] || null, since: since[r.zone] || null }));
}
// Η πιο πρόσφατη κατάληψη ζώνης (για την TV, 8″).
export function lastCapture(cg = {}, now = Date.now()) {
  const list = Object.entries(cg.villaZoneSince || {}).map(([zone, s]) => ({ zone, ...s })).sort((a, b) => (b.at || 0) - (a.at || 0));
  const c = list[0];
  return c && now - (c.at || 0) < 8000 ? c : null;
}
export const villaMapOn = (cg = {}) => E.currentAct(cg)?.continent === 'villa_takeover' || Object.keys(cg.villaZones || {}).length > 0;

// ---------------- 10 · 📦 Πακέτα βραδιάς ----------------
// Με ένα κουμπί: μορφή, λεπτά ανά πράξη, ρυθμός, ένταση που ανεβαίνει, VIP, mini φινάλε.
export const NIGHT_PACKS = [
  { id: 'intro', icon: '🌙', name: 'Βραδιά Γνωριμίας', format: 'quick', minutes: 45, pace: 'relaxed', ramp: false, vip: false, miniFinale: true,
    desc: 'Γρήγορο σετ (4 πράξεις × 45′) για παρέα που παίζει πρώτη φορά. Χαλαρός ρυθμός, η ένταση δεν ανεβαίνει μόνη της, Mini φινάλε.' },
  { id: 'classic', icon: '🔥', name: 'Κλασική Βραδιά', format: 'quick', minutes: 60, pace: 'normal', ramp: true, vip: false, miniFinale: true,
    desc: 'Γρήγορο σετ (4 πράξεις × 60′) με όλα: ένταση που ανεβαίνει με την ώρα, Τροχοί, ταμπλό, mini-games και Mini φινάλε.' },
  { id: 'h48', icon: '🗓️', name: 'Μαραθώνιος 48h', format: 'h48', minutes: null, pace: 'normal', ramp: true, vip: false, miniFinale: false,
    desc: '2 μέρες, 7 πράξεις μαζί με την Ήπειρο 6 (Φυλακή Υψίστης Ασφαλείας), Μονόπολη, Φιδάκι, φυλακή, δίκη και Slot Arena στο φινάλε.' },
  { id: 'h72', icon: '🏰', name: 'Hardcore 72h · VIP', format: 'h72', minutes: null, pace: 'normal', ramp: true, vip: true, miniFinale: false,
    desc: '3 μέρες, 10 πράξεις μαζί με την Ήπειρο 6. VIP: οι πιο έντονες ποινές βγαίνουν 5 φορές πιο συχνά στον Τροχό.' },
];
export const packOf = (id) => NIGHT_PACKS.find((p) => p.id === id) || null;
export function packPlan(id) {
  const p = packOf(id);
  if (!p) return null;
  const base = autoPlan(p.format);
  return { ...base, auto: false, pack: p.id, pace: p.pace, ramp: p.ramp, vip: p.vip, miniFinale: p.miniFinale, acts: base.acts.map((a) => (p.minutes ? { ...a, minutes: p.minutes } : a)) };
}

// ---------------- 9 · 🎧 Σήματα για Traktor Pro (MIDI) ----------------
// Κάθε γεγονός → μία νότα MIDI (κανάλι 1). Στο Traktor: Controller Manager → Add (Generic MIDI) → Learn.
export const DJ_EVENTS = [
  { id: 'act_start', label: '▶ Έναρξη πράξης', note: 60 },
  { id: 'act_close', label: '■ Κλείσιμο πράξης', note: 61 },
  { id: 'wheel', label: '🎡 Τροχός γυρίζει', note: 62 },
  { id: 'arrest', label: '🚔 Σύλληψη / ένταλμα', note: 63 },
  { id: 'standby', label: '⏸ Διάλειμμα', note: 64 },
  { id: 'finale', label: '👑 Φινάλε', note: 65 },
  { id: 'arena', label: '🎰 Slot Arena', note: 66 },
  { id: 'revenge', label: '😈 Εκδίκηση', note: 67 },
  { id: 'audience', label: '🗳️ Κοινό ψηφίζει', note: 68 },
  { id: 'prison', label: '🔒 Ήπειρος 6 · Φυλακή', note: 69 },
  { id: 'bride', label: '👰 Κουμάντο νύφης', note: 70 },
  { id: 'stop', label: '🛑 ΣΤΟΠ', note: 71 },
];
// Από την προηγούμενη στην τωρινή κατάσταση → ποια γεγονότα έγιναν (για το Web MIDI του /dj).
export function djEvents(prev = null, cur = null, { stop = false, prevStop = false } = {}) {
  if (!cur) return [];
  const p = prev || {};
  const out = [];
  if (stop && !prevStop) out.push('stop');
  if (cur.status === 'active' && cur.actStartedAt && cur.actStartedAt !== p.actStartedAt) {
    out.push('act_start');
    try { if (E.currentAct(cur).continent === 'max_prison') out.push('prison'); } catch { /* */ }
  }
  if (cur.lastClosed && cur.lastClosed !== p.lastClosed) out.push('act_close');
  if (cur.wheel?.at && cur.wheel.at !== p.wheel?.at) out.push('wheel');
  if (cur.announce?.at && cur.announce.at !== p.announce?.at && ['warrant', 'arrestwheel', 'mostwanted'].includes(cur.announce.kind)) out.push('arrest');
  if (cur.status === 'standby' && p.status !== 'standby') out.push('standby');
  if (cur.status === 'finale' && p.status !== 'finale') out.push('finale');
  if (cur.arena && !p.arena) out.push('arena');
  if (cur.revenge?.at && cur.revenge.at !== p.revenge?.at) out.push('revenge');
  if (cur.audPoll?.at && cur.audPoll.at !== p.audPoll?.at) out.push('audience');
  if (cur.bach?.cmd?.at && cur.bach.cmd.at !== p.bach?.cmd?.at) out.push('bride');
  return out;
}
export const DJ_MIDI_KEY = 'dot_dj_midi_v1';

// ---------------- 🎬 Βίντεο 4.0 (Gemini/Veo) ----------------
// Ποια κλιπ πρέπει να παίξουν τώρα στην TV: κάθε γεγονός μία φορά (κλειδί), μόνο αν έγινε τα τελευταία 20″.
export const R4_VIDEO_WINDOW = 20000;
export function r4VideoEvents(cg, now = Date.now()) {
  if (!cg || cg.bach) return [];
  const out = [];
  const fresh = (t) => t && now - t >= 0 && now - t < R4_VIDEO_WINDOW;
  if (cg.status === 'active' && fresh(cg.actStartedAt)) {
    let act = null; try { act = E.currentAct(cg); } catch { /* */ }
    if (act) out.push({ key: `act:${cg.actStartedAt}`, ids: [...(act.index === 0 ? ['vid4_opening'] : []), `vid4_cont_${act.continent}`] });
  }
  if (cg.arena && fresh(cg.arena.at)) out.push({ key: `arena:${cg.arena.at}`, ids: ['vid4_arena'] });
  if (cg.status === 'finale' && fresh(cg.finaleAt)) out.push({ key: `fin:${cg.finaleAt}`, ids: ['vid4_coronation'] });
  return out;
}
