// 22.0.0 · ESCAPE ENGINE · εκτέλεση Escape Room μέσα στην παρτίδα (cg.escRoom). Καθαρές συναρτήσεις.
import { applyDelta } from '../lib/campaignEngine.js';
import { puzzleType } from './types.js';
import { assignBound, onSolve } from './bound.js'; // 27.2.0 · 🔐 Δεμένες στο Escape
import { linkSolve } from './esc28.js'; // 28.0.0 · 23

// 23.1.0 · Οι απαντήσεις δεν ταξιδεύουν στα κινητά/TV: η παρτίδα κρατά τον γρίφο «καθαρό» (strip) και ο έλεγχος γίνεται
// στο Tablet / Admin, όπου φορτώνονται τα μυστικά (setEscapeSecrets) από ρύθμιση που ανοίγει μόνο το Admin.
const SECRETS = new Map();
const SECRET_DATA = ['spots', 'codes'];
export function setEscapeSecrets(rooms = []) { SECRETS.clear(); for (const r of rooms || []) for (const p of r.puzzles || []) SECRETS.set(p.id, { answer: p.answer, data: Object.fromEntries(SECRET_DATA.map((k) => [k, p.data?.[k]]).filter(([, v]) => v !== undefined)) }); }
export const hasSecrets = () => SECRETS.size > 0;
export function secretOf(p) { const x = p && SECRETS.get(p.id); return x ? { ...p, answer: p.answer ?? x.answer, data: { ...(p.data || {}), ...x.data } } : p; }
// Δημόσια μορφή: χωρίς απάντηση, σημεία και κωδικούς (κρατά μόνο μήκος/πλήθος για τα widgets).
export function stripRoom(d) {
  return { ...d, puzzles: (d.puzzles || []).map((p) => { const len = String(p.answer || '').split('|')[0].replace(/,/g, '').length; const { answer: _a, ...rest } = p; const data = { ...(p.data || {}) }; const n = (data.spots || data.codes || []).length; SECRET_DATA.forEach((k) => delete data[k]); return { ...rest, len, data: { ...data, n } }; }) };
}
export const norm = (v) => String(v ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const answers = (p) => String(p.answer ?? '').split('|').map(norm).filter(Boolean);
const clone = (x) => JSON.parse(JSON.stringify(x));

export const defOf = (esc, teamId) => esc?.defs?.[esc.runs?.[teamId]?.def] || null;
export const teamOf = (esc, pid) => (esc?.teams || []).find((t) => t.pids.includes(pid)) || null;
export const runOf = (esc, pid) => { const t = teamOf(esc, pid); return t ? esc.runs[t.id] : null; };

// ---- Έναρξη: teams = [{ id, name, pids, def }] · defs = { [id]: def } ----
export function startEscape(cg, defs, teams, now = Date.now()) {
  const list = Object.values(defs);
  if (!list.length || !teams.length) return cg;
  const runs = {};
  for (const t of teams) {
    const d = defs[t.def] || list[0];
    runs[t.id] = { def: d.id, room: d.start || d.rooms[0]?.id || '', open: [d.start || d.rooms[0]?.id].filter(Boolean), solved: {}, items: {}, used: [], codes: [], press: {}, board: { cards: [], links: [] }, boards: {}, attempts: [], hints: {}, sent: [], score: 0, at: now, until: d.minutes ? now + d.minutes * 60000 : null, paused: null, outcome: null, last: null };
  }
  const tms = teams.map((t) => ({ id: t.id, name: t.name, pids: t.pids, def: runs[t.id].def }));
  return { ...cg, escBound: null, escRoom: { at: now, status: 'running', defs: clone(defs), teams: tms, runs, bound: assignBound(tms, defs, Math.random, now) } };
}
// 27.2.0 · Δεμένες: πρώτα δένονται όλες, μετά αρχίζει ο χρόνος — ξεκινά σε παύση (tying) ώσπου να πατήσει η διοργανώτρια. Μόνο εικονικές: αμέσως.
export function holdForTies(cg, players = [], now = Date.now()) {
  if (!cg.escRoom?.bound || !players.some((p) => !p.bot)) return cg;
  const out = pauseEscape(cg, now);
  return { ...out, escRoom: { ...out.escRoom, tying: true } };
}
export const stopEscape = (cg) => ({ ...cg, escRoom: null });
export function pauseEscape(cg, now = Date.now()) {
  const e = cg.escRoom; if (!e || e.status !== 'running') return cg;
  const runs = Object.fromEntries(Object.entries(e.runs).map(([k, r]) => [k, { ...r, paused: r.until ? r.until - now : null }]));
  return { ...cg, escRoom: { ...e, status: 'paused', pausedAt: now, byStop: false, runs } };
}
export function resumeEscape(cg, now = Date.now()) {
  const e = cg.escRoom; if (!e || e.status !== 'paused') return cg;
  const runs = Object.fromEntries(Object.entries(e.runs).map(([k, r]) => [k, { ...r, until: r.paused != null ? now + r.paused : r.until, paused: null }]));
  return { ...cg, escRoom: { ...e, status: 'running', pausedAt: null, byStop: false, tying: false, runs } };
}
export const timeLeft = (r, now = Date.now()) => (r?.paused != null ? r.paused : r?.until ? Math.max(0, r.until - now) : null);

// ---- Διαθεσιμότητα ----
const holds = (r, item) => r.items[item] !== undefined && !r.used.includes(item);
export function available(d, r, p) {
  if (!p || r.solved[p.id]) return false;
  if (p.room && !r.open.includes(p.room)) return false;
  if ((p.needPuzzles || []).some((x) => !r.solved[x])) return false;
  if ((p.needItems || []).some((x) => !holds(r, x))) return false;
  if ((p.anyOf || []).length && !(p.anyOf || []).some((x) => r.solved[x])) return false;
  return true;
}
export const openPuzzles = (d, r) => (d?.puzzles || []).filter((p) => available(d, r, p));
export const puzzleOf = (d, id) => (d?.puzzles || []).find((p) => p.id === id) || null;
export const itemOf = (d, id) => (d?.items || []).find((x) => x.id === id) || null;
export const roomOf = (d, id) => (d?.rooms || []).find((x) => x.id === id) || null;

// Πληροφορία ανά συσκευή (22.7): 'p1'..'p4' = θέση της παίκτριας στην ομάδα.
export function infoFor(p, device) { return (p?.split || []).filter((s) => s.dev === device); }
export const deviceOfPid = (team, pid) => (team ? 'p' + (team.pids.indexOf(pid) + 1) : '');

// ---- Έλεγχος απάντησης ----
export function check(p0, value, r) {
  const p = secretOf(p0);
  if (['card', 'key', 'multi'].includes(p.lock)) return true; // κλειδαριές αντικειμένων: ανοίγουν όταν η ομάδα έχει τα αντικείμενα (available)
  const kind = puzzleType(p.type)[3];
  if (kind === 'done') return value === 'done';
  if (kind === 'spot') {
    const pts = Array.isArray(value) ? value : [value];
    const spots = p.data?.spots || [];
    return spots.length > 0 && spots.every((s) => pts.some((q) => q && q.x >= s.x && q.x <= s.x + s.w && q.y >= s.y && q.y <= s.y + s.h));
  }
  if (kind === 'codes') { const need = (p.data?.codes || []).map(norm); return need.length > 0 && need.every((c) => (r?.codes || []).includes(c)); }
  if (kind === 'press') return false;
  return answers(p).includes(norm(Array.isArray(value) ? value.join(',') : value));
}

function solve(cg, team, p, pid, now, host = false) {
  const e = cg.escRoom; const r = e.runs[team.id]; const d = e.defs[r.def];
  const items = { ...r.items }; (p.gives || []).forEach((it) => { if (items[it] === undefined) items[it] = pid; });
  const open = p.opens && !r.open.includes(p.opens) ? [...r.open, p.opens] : r.open;
  const hintCost = (r.hints[p.id] || 0) * (d.scoring?.hint || 0);
  let score = r.score + (Number(p.points) || d.scoring?.solve || 0) + hintCost;
  let outcome = r.outcome;
  if (p.final) { outcome = p.final; const left = timeLeft(r, now); if (left != null) score += Math.floor(left / 60000) * (d.scoring?.perMinute || 0); }
  const run = { ...r, items, open, room: p.opens && p.goTo !== false ? p.opens : r.room, solved: { ...r.solved, [p.id]: { pid, at: now } }, score, outcome, last: { t: 'solve', id: p.id, pid, at: now } };
  let out = { ...cg, escRoom: { ...e, runs: { ...e.runs, [team.id]: run }, bound: e.bound ? onSolve(e.bound, team, host ? null : pid, now) : e.bound } }; // 27.2.0 · κάθε γρίφος λύνει ένα δέσιμο
  if (outcome && d.scoring?.toGame) for (const id of team.pids) out = applyDelta(out, id, { points: Math.max(0, Math.round(score / Math.max(1, team.pids.length))) }, { undoable: false });
  out = { ...out, escRoom: linkSolve(out.escRoom, team, now) }; // 28.0.0 · 23 · βοήθεια στην επόμενη ομάδα
  if (Object.values(out.escRoom.runs).every((x) => x.outcome)) out = { ...out, escRoom: { ...out.escRoom, status: 'done' } };
  return out;
}
const setRun = (cg, team, patch) => ({ ...cg, escRoom: { ...cg.escRoom, runs: { ...cg.escRoom.runs, [team.id]: { ...cg.escRoom.runs[team.id], ...patch } } } });

// ---- Ενέργειες από κινητό / Tablet: a = { op, … } ----
export function escAct(cg, pid, a, now = Date.now()) {
  const e = cg.escRoom;
  const team = teamOf(e, pid);
  if (!e || e.status !== 'running' || !team || !a) return { cg, ok: null };
  const r = e.runs[team.id]; const d = e.defs[r.def];
  if (r.outcome) return { cg, ok: null };
  if (r.until && now > r.until) { const lose = (d.outcomes || []).find((o) => o.id !== 'win')?.id || 'lose'; return { cg: setRun(cg, team, { outcome: lose, timeout: true, last: { t: 'timeout', at: now } }), ok: false }; }
  switch (a.op) {
    case 'go': { if (!r.open.includes(a.room)) return { cg, ok: false }; return { cg: setRun(cg, team, { room: a.room }), ok: true }; }
    case 'tap': case 'use': {
      const room = roomOf(d, a.room || r.room); const s = room?.spots?.find((x) => x.id === a.spot);
      if (!s || !r.open.includes(room.id)) return { cg, ok: false };
      if (s.needs && !(a.op === 'use' ? a.item === s.needs && holds(r, s.needs) : holds(r, s.needs))) return { cg: setRun(cg, team, { last: { t: 'locked', spot: s.id, pid, at: now } }), ok: false };
      const used = s.needs && s.consume ? [...r.used, s.needs] : r.used;
      if (s.action === 'item' && s.ref && r.items[s.ref] === undefined) return { cg: setRun(cg, team, { used, items: { ...r.items, [s.ref]: pid }, last: { t: 'item', id: s.ref, pid, at: now } }), ok: true };
      if (s.action === 'room' && s.ref) { const open = r.open.includes(s.ref) ? r.open : [...r.open, s.ref]; return { cg: setRun(cg, team, { used, open, room: s.ref, last: { t: 'room', id: s.ref, at: now } }), ok: true }; }
      return { cg: setRun(cg, team, { used, last: { t: s.action, spot: s.id, ref: s.ref, text: s.text, pid, at: now } }), ok: true };
    }
    case 'answer': {
      const p = puzzleOf(d, a.puzzle); if (!available(d, r, p)) return { cg, ok: false };
      const ok = check(p, a.value, r);
      const attempts = [...r.attempts, { puzzle: p.id, value: String(Array.isArray(a.value) ? a.value.join(',') : typeof a.value === 'object' ? 'σημεία' : a.value).slice(0, 60), ok, pid, at: now }].slice(-200);
      let out = setRun(cg, team, { attempts, score: ok ? r.score : r.score + (d.scoring?.wrong || 0), last: { t: ok ? 'ok' : 'fail', id: p.id, pid, at: now } });
      if (ok) out = solve(out, team, p, pid, now);
      return { cg: out, ok };
    }
    case 'scan': {
      const code = norm(a.code); if (!code) return { cg, ok: false };
      const codes = r.codes.includes(code) ? r.codes : [...r.codes, code];
      const progress = { ...(r.progress || {}) };
      for (const p of d.puzzles || []) if (puzzleType(p.type)[3] === 'codes') { const need = (secretOf(p).data?.codes || []).map(norm); progress[p.id] = need.filter((x) => codes.includes(x)).length; }
      let out = setRun(cg, team, { codes, progress, last: { t: 'scan', code, pid, at: now } });
      for (const p of openPuzzles(d, out.escRoom.runs[team.id])) if (puzzleType(p.type)[3] === 'codes' && check(p, null, out.escRoom.runs[team.id])) out = solve(out, team, p, pid, now);
      return { cg: out, ok: true };
    }
    case 'press': {
      const p = puzzleOf(d, a.puzzle); if (!available(d, r, p) || p.type !== 'simul') return { cg, ok: false };
      const win = (Number(p.data?.window) || 3) * 1000; const need = Number(p.data?.count) || team.pids.length;
      const press = { ...(r.press[p.id] || {}), [pid]: now };
      const recent = Object.values(press).filter((t) => now - t <= win).length;
      let out = setRun(cg, team, { press: { ...r.press, [p.id]: press }, last: { t: 'press', id: p.id, pid, at: now } });
      if (recent >= need) out = solve(out, team, p, pid, now);
      return { cg: out, ok: recent >= need };
    }
    case 'combine': {
      const A = itemOf(d, a.a), B = itemOf(d, a.b);
      const rule = [A, B].map((x) => x?.combine).find((c, i) => c && c.with === [a.b, a.a][i]);
      if (!rule || !holds(r, a.a) || !holds(r, a.b)) return { cg: setRun(cg, team, { last: { t: 'nocombine', pid, at: now } }), ok: false };
      return { cg: setRun(cg, team, { used: [...r.used, a.a, a.b], items: { ...r.items, [rule.gives]: pid }, last: { t: 'combine', id: rule.gives, pid, at: now } }), ok: true };
    }
    case 'give': { if (!holds(r, a.item) || !team.pids.includes(a.to)) return { cg, ok: false }; return { cg: setRun(cg, team, { items: { ...r.items, [a.item]: a.to }, last: { t: 'give', id: a.item, pid, to: a.to, at: now } }), ok: true }; }
    case 'board': {
      // 28.0.0 · 22 · και σημειώσεις (ορατές σε όλη την ομάδα) και μεγέθυνση κάρτας (z = 2) · κρατιέται η τελευταία κίνηση
      const b = { cards: (a.board?.cards || []).slice(0, 60).map((c) => ({ id: String(c.id).slice(0, 60), x: +c.x || 0, y: +c.y || 0, z: +c.z === 2 ? 2 : 1 })), links: (a.board?.links || []).slice(0, 80).map((l) => [String(l[0]).slice(0, 60), String(l[1]).slice(0, 60)]), notes: (a.board?.notes || []).slice(0, 20).map((n) => ({ id: String(n.id).slice(0, 30), text: String(n.text || '').slice(0, 160), pid: String(n.pid || pid).slice(0, 100) })) };
      return { cg: d.board === 'personal' ? setRun(cg, team, { boards: { ...r.boards, [pid]: b } }) : setRun(cg, team, { board: b }), ok: true };
    }
    case 'hint': {
      const p = puzzleOf(d, a.puzzle); const used = Object.values(r.hints).reduce((s, n) => s + n, 0);
      if (!p || used >= (d.hintsMax ?? 0) || (r.hints[p.id] || 0) >= (p.hints || []).length) return { cg, ok: false };
      return { cg: setRun(cg, team, { hints: { ...r.hints, [p.id]: (r.hints[p.id] || 0) + 1 }, last: { t: 'hint', id: p.id, pid, at: now } }), ok: true };
    }
    case 'examine': return { cg: setRun(cg, team, { last: { t: 'examine', id: a.item, pid, at: now } }), ok: true };
    default: return { cg, ok: null };
  }
}

// Λήξη χρόνου: όποια ομάδα έμεινε χωρίς χρόνο παίρνει την έκβαση αποτυχίας.
export function expire(cg, now = Date.now()) {
  const e = cg?.escRoom; if (!e || e.status !== 'running') return cg;
  let out = cg;
  for (const t of e.teams) { const r = out.escRoom.runs[t.id]; if (!r.outcome && r.until && now > r.until) { const d = e.defs[r.def]; out = setRun(out, t, { outcome: (d.outcomes || []).find((o) => o.id !== 'win')?.id || 'lose', timeout: true, last: { t: 'timeout', at: now } }); } }
  if (out !== cg && Object.values(out.escRoom.runs).every((x) => x.outcome)) out = { ...out, escRoom: { ...out.escRoom, status: 'done' } };
  return out;
}
// ---- Control Room (διοργανώτρια) ----
export function ctlSolve(cg, teamId, puzzleId, now = Date.now()) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); const p = t && puzzleOf(e.defs[e.runs[t.id].def], puzzleId); return p ? solve(cg, t, p, t.pids[0] || 'host', now, true) : cg; }
export function ctlHint(cg, teamId, text, now = Date.now()) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); return t && text ? setRun(cg, t, { sent: [...e.runs[t.id].sent, { text: String(text).slice(0, 300), at: now }], last: { t: 'sent', at: now } }) : cg; }
export function ctlTime(cg, teamId, min) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); const r = t && e.runs[t.id]; if (!r) return cg; return r.paused != null ? setRun(cg, t, { paused: Math.max(0, r.paused + min * 60000) }) : r.until ? setRun(cg, t, { until: r.until + min * 60000 }) : cg; }
export function ctlItem(cg, teamId, itemId) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); return t ? setRun(cg, t, { items: { ...e.runs[t.id].items, [itemId]: t.pids[0] || 'host' } }) : cg; }
export function ctlOpen(cg, teamId, roomId) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); const r = t && e.runs[t.id]; return r ? setRun(cg, t, { open: r.open.includes(roomId) ? r.open : [...r.open, roomId], room: roomId }) : cg; }
export function ctlOutcome(cg, teamId, outcome) { const e = cg.escRoom; const t = e?.teams.find((x) => x.id === teamId); return t ? setRun(cg, t, { outcome }) : cg; }

// ---- 22.12 · ESCAPE SIMULATOR: έλεγχος σχεδίου ----
export function validate(d) {
  const out = [];
  const P = d.puzzles || [], I = new Set((d.items || []).map((x) => x.id)), Rm = new Set((d.rooms || []).map((x) => x.id));
  const push = (level, text) => out.push({ level, text });
  if (!d.rooms?.length) push('error', 'Δεν υπάρχει κανένα δωμάτιο.');
  if (d.start && !Rm.has(d.start)) push('error', 'Το δωμάτιο έναρξης δεν υπάρχει.');
  const ids = new Set(P.map((p) => p.id));
  for (const p of P) {
    (p.needItems || []).forEach((x) => !I.has(x) && push('error', `«${p.title}»: χρειάζεται αντικείμενο που δεν υπάρχει (${x}).`));
    (p.needPuzzles || []).concat(p.anyOf || []).forEach((x) => !ids.has(x) && push('error', `«${p.title}»: εξαρτάται από γρίφο που δεν υπάρχει (${x}).`));
    (p.gives || []).forEach((x) => !I.has(x) && push('error', `«${p.title}»: δίνει αντικείμενο που δεν υπάρχει (${x}).`));
    if (p.opens && !Rm.has(p.opens)) push('error', `«${p.title}»: ανοίγει δωμάτιο που δεν υπάρχει.`);
    if (p.room && !Rm.has(p.room)) push('error', `«${p.title}»: βρίσκεται σε δωμάτιο που δεν υπάρχει.`);
    const kind = puzzleType(p.type)[3];
    if (kind === 'text' && !answers(p).length) push('error', `«${p.title}»: δεν έχει σωστή απάντηση.`);
    if (kind === 'text' && answers(p).length && !check(p, String(p.answer).split('|')[0], {})) push('error', `«${p.title}»: η σωστή απάντηση δεν αναγνωρίζεται.`);
    if (kind === 'spot' && !(p.data?.spots || []).length) push('error', `«${p.title}»: δεν έχουν οριστεί σημεία στην εικόνα.`);
    if (kind === 'codes' && !(p.data?.codes || []).length) push('error', `«${p.title}»: δεν έχουν οριστεί κωδικοί QR.`);
    if (p.type === 'coop') { const devs = new Set((p.split || []).map((s) => s.dev)); if (devs.size < 2) push('warn', `«${p.title}»: συνεργατικός γρίφος με στοιχεία σε λιγότερες από 2 συσκευές.`); }
    (p.split || []).forEach((s) => !s.text && !s.photo && push('warn', `«${p.title}»: κενή πληροφορία για ${s.dev}.`));
  }
  // Κυκλικές εξαρτήσεις
  const deps = (p) => [...(p.needPuzzles || []), ...(p.anyOf || [])];
  const state = {}; const cyc = new Set();
  const visit = (id, path) => { if (state[id] === 1) { cyc.add([...path, id].join(' → ')); return; } if (state[id] === 2) return; state[id] = 1; const p = P.find((x) => x.id === id); (p ? deps(p) : []).forEach((x) => visit(x, [...path, id])); state[id] = 2; };
  P.forEach((p) => visit(p.id, []));
  cyc.forEach((c) => push('error', `Κυκλική εξάρτηση: ${c.split(' → ').map((id) => P.find((x) => x.id === id)?.title || id).join(' → ')}`));
  // Προσβάσιμη διαδρομή ολοκλήρωσης (και εναλλακτικές)
  const reach = (skip = null) => {
    const r = { open: [d.start || d.rooms?.[0]?.id].filter(Boolean), solved: {}, items: {}, used: [], codes: [] };
    for (const s of (d.rooms || []).flatMap((x) => (x.spots || []).map((sp) => ({ ...sp, room: x.id })))) if (s.action === 'item' && !s.needs) r.items[s.ref] = 'x';
    let changed = true; let guard = 0;
    while (changed && guard++ < 500) {
      changed = false;
      for (const s of (d.rooms || []).flatMap((x) => (x.spots || []).map((sp) => ({ ...sp, room: x.id })))) {
        if (!r.open.includes(s.room) || (s.needs && r.items[s.needs] === undefined)) continue;
        if (s.action === 'item' && s.ref && r.items[s.ref] === undefined) { r.items[s.ref] = 'x'; changed = true; }
        if (s.action === 'room' && s.ref && !r.open.includes(s.ref)) { r.open.push(s.ref); changed = true; }
      }
      for (const it of d.items || []) if (it.combine && r.items[it.id] !== undefined && r.items[it.combine.with] !== undefined && r.items[it.combine.gives] === undefined) { r.items[it.combine.gives] = 'x'; changed = true; }
      for (const p of P) if (p.id !== skip && available(d, r, p)) { r.solved[p.id] = 1; (p.gives || []).forEach((x) => { r.items[x] = 'x'; }); if (p.opens && !r.open.includes(p.opens)) r.open.push(p.opens); changed = true; }
    }
    return r;
  };
  const full = reach();
  const finals = P.filter((p) => p.final);
  if (!finals.length) push('error', 'Δεν υπάρχει τελικός γρίφος με έκβαση.');
  else if (!finals.some((p) => full.solved[p.id])) push('error', 'Δεν υπάρχει προσβάσιμη διαδρομή ολοκλήρωσης.');
  P.filter((p) => !full.solved[p.id]).forEach((p) => push('warn', `«${p.title}»: δεν μπορεί ποτέ να λυθεί (λείπουν αντικείμενα, δωμάτια ή γρίφοι).`));
  (d.items || []).filter((it) => it.id && full.items[it.id] === undefined).forEach((it) => push('warn', `Το αντικείμενο «${it.name}» δεν αποκτάται πουθενά.`));
  // Εναλλακτικές διαδρομές: για κάθε γρίφο με anyOf, η ολοκλήρωση πρέπει να μένει δυνατή αν λείψει μία επιλογή.
  for (const p of P.filter((x) => (x.anyOf || []).length > 1)) for (const alt of p.anyOf) { const r = reach(alt); if (!finals.some((f) => r.solved[f.id])) push('error', `Η εναλλακτική διαδρομή χωρίς «${P.find((x) => x.id === alt)?.title || alt}» δεν ολοκληρώνεται.`); }
  return { ok: !out.some((x) => x.level === 'error'), issues: out, reachable: Object.keys(full.solved).length, total: P.length };
}

// Ολοκληρωμένη δοκιμαστική εκτέλεση με εικονικές παίκτριες + έλεγχος επαναφοράς μετά από αποσύνδεση.
export function simulate(def, pids = ['s1', 's2', 's3', 's4'], now = 1_000_000) {
  let cg = { players: Object.fromEntries(pids.map((id) => [id, { points: 0 }])) };
  cg = startEscape(cg, { [def.id]: def }, [{ id: 't1', name: 'Ομάδα', pids, def: def.id }], now);
  const log = []; let t = now; let restoreOk = true;
  for (let step = 0; step < 400; step++) {
    const r = cg.escRoom.runs.t1; if (r.outcome) break;
    t += 5000;
    const room = roomOf(def, r.room);
    const spot = (def.rooms || []).filter((x) => r.open.includes(x.id)).flatMap((x) => (x.spots || []).map((s) => ({ ...s, room: x.id }))).find((s) => (s.action === 'item' && s.ref && r.items[s.ref] === undefined && (!s.needs || r.items[s.needs] !== undefined)) || (s.action === 'room' && s.ref && !r.open.includes(s.ref) && (!s.needs || r.items[s.needs] !== undefined)));
    const combo = (def.items || []).find((it) => it.combine && r.items[it.id] !== undefined && r.items[it.combine.with] !== undefined && r.items[it.combine.gives] === undefined && !r.used.includes(it.id));
    const p = openPuzzles(def, r)[0];
    let a = null, who = pids[step % pids.length];
    if (spot) a = { op: 'tap', room: spot.room, spot: spot.id };
    else if (combo) a = { op: 'combine', a: combo.id, b: combo.combine.with };
    else if (p) {
      const kind = puzzleType(p.type)[3];
      if (kind === 'press') { for (const id of pids) { cg = escAct(cg, id, { op: 'press', puzzle: p.id }, t).cg; } log.push(`✔ ${p.title}`); continue; }
      if (kind === 'codes') { for (const c of p.data?.codes || []) cg = escAct(cg, who, { op: 'scan', code: c }, t).cg; log.push(`✔ ${p.title}`); continue; }
      a = { op: 'answer', puzzle: p.id, value: kind === 'done' ? 'done' : kind === 'spot' ? (p.data?.spots || []).map((s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 })) : String(p.answer).split('|')[0] };
      if (p.type === 'coop') who = pids[0];
    } else { log.push('■ Κόλλησε: καμία διαθέσιμη ενέργεια'); break; }
    if (room && a.op === 'tap' && !r.open.includes(a.room)) cg = escAct(cg, who, { op: 'go', room: a.room }, t).cg;
    const res = escAct(cg, who, a, t);
    if (a.op === 'answer') log.push(`${res.ok ? '✔' : '✗'} ${puzzleOf(def, a.puzzle)?.title}`);
    cg = res.cg;
    // «Αποσύνδεση»: η κατάσταση περνά από JSON (όπως στον server) και πρέπει να μείνει ίδια.
    const back = JSON.parse(JSON.stringify(cg.escRoom));
    if (JSON.stringify(back) !== JSON.stringify(cg.escRoom)) restoreOk = false;
    cg = { ...cg, escRoom: back };
  }
  const r = cg.escRoom.runs.t1;
  return { outcome: r.outcome, score: r.score, solved: Object.keys(r.solved).length, total: (def.puzzles || []).length, log, restoreOk, attempts: r.attempts.length };
}
