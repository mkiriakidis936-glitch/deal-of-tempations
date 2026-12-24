// 23.1.0 · Η ΒΡΑΔΙΑ: σενάριο με χρόνους (18), λίστα προετοιμασίας (19), Wild events (10), ψηφοφορία κοινού με αποτέλεσμα (5).
// Καθαρές συναρτήσεις (σχετικά imports: τρέχουν και στα τεστ / στον Simulator).
import * as E from '../lib/campaignEngine.js';
import { onSetting } from '../lib/settingsBus.js'; // 25.0.0

export const PREP_DEFAULT = ['Σχοινιά', 'Μπαταρίες', 'Φορτιστές', 'Props', 'Έλεγχος TV'];
export const PREP_KINDS = [['classic', 'Κλασικό Deal'], ['themed', 'Θεματικές'], ['vip', 'VIP'], ['bachelorette', 'Bachelorette'], ['h48', '48ωρο'], ['h72', '72ωρο'], ['tower', 'Black Tower'], ['hotel', 'Black Hotel'], ['escape', 'Escape']];
export const WILD_EFFECTS = [['double', 'Διπλοί πόντοι (για όσο διαρκεί)'], ['token', '+1 Token σε όλες'], ['point', '+1 πόντος σε όλες']];
export const NIGHT_DEFAULTS = { actMinutes: {}, defaultMinutes: 30, prep: {}, wild: { enabled: false, auto: true, perAct: 1, events: [] }, live: { auto: false, tieOptions: [] } };
let cfg = NIGHT_DEFAULTS;
export function setNight(o) { cfg = { ...NIGHT_DEFAULTS, ...(o || {}), wild: { ...NIGHT_DEFAULTS.wild, ...(o?.wild || {}) }, live: { ...NIGHT_DEFAULTS.live, ...(o?.live || {}) } }; }
export const night = () => cfg;
export const prepList = (kind, c = cfg) => (Array.isArray(c.prep?.[kind]) ? c.prep[kind] : PREP_DEFAULT);
export const kindOfNight = (cg = {}) => (cg.bach ? 'bachelorette' : cg.format === 'h72' ? 'h72' : cg.format === 'h48' ? 'h48' : 'classic');

// ---- 18 · Σενάριο βραδιάς ----
export const minutesFor = (act, i, c = cfg) => Number(c.actMinutes?.[act?.continent]) || Number(c.actMinutes?.[i]) || Number(c.defaultMinutes) || 30;
export function recordActs(cg, now = Date.now()) {
  if (!cg || cg.status !== 'active' || !cg.actStartedAt) return cg;
  const n = cg.n23 || {};
  const idx = cg.act || 0;
  if (n.acts?.[idx] === cg.actStartedAt) return cg;
  return { ...cg, n23: { ...n, start: n.start || cg.actStartedAt, acts: { ...(n.acts || {}), [idx]: cg.actStartedAt } } };
}
export function timeline(cg = {}, c = cfg, now = Date.now()) {
  const acts = E.actsOf(cg);
  const idx = cg.act || 0;
  const plan = acts.map((a, i) => ({ i, title: a.title || '', continent: a.continent, min: minutesFor(a, i, c), at: cg.n23?.acts?.[i] || null }));
  const start = cg.n23?.start || cg.n23?.acts?.[0] || cg.actStartedAt || null;
  const paused = cg.status === 'standby' && cg.standbyAt ? now - cg.standbyAt : 0;
  const plannedBefore = plan.slice(0, idx).reduce((s, x) => s + x.min, 0) * 60000;
  const cur = plan[idx];
  const inAct = cg.status === 'active' && cg.actStartedAt ? Math.max(0, now - cg.actStartedAt - paused) : 0;
  const left = cur ? cur.min * 60000 - inAct : 0;
  const elapsed = start ? now - start - (cg.pausedMs || 0) - paused : 0;
  const curMs = (cur?.min || 0) * 60000;
  // θετικό = πίσω από το πρόγραμμα, αρνητικό = μπροστά (καθυστέρηση προηγούμενων πράξεων/μεταβάσεων + υπέρβαση της τρέχουσας)
  const lateMs = start ? (elapsed - plannedBefore - inAct) + Math.max(0, inAct - curMs) : 0;
  const future = plan.slice(idx + 1).reduce((s, x) => s + x.min, 0) * 60000;
  const eta = start ? now + Math.max(0, left) + future : null;
  return { plan, idx, cur, next: plan[idx + 1] || null, left, inAct, elapsed, behind: Math.round(lateMs / 60000), eta, start, status: cg.status };
}

// ---- 10 · Wild events ----
export const wildActive = (cg, now = Date.now()) => !!cg?.wild && now < (cg.wild.until || 0);
export function fireWild(cg, ev, now = Date.now(), players = []) {
  if (!cg || !ev) return cg;
  const min = Math.max(1, Math.min(30, Number(ev.minutes) || 5));
  let out = { ...cg, wild: { id: ev.id, name: String(ev.name || 'WILD EVENT'), text: String(ev.text || ''), effect: ev.effect, at: now, until: now + min * 60000 }, n23: { ...(cg.n23 || {}), wildAct: cg.act || 0, wildCount: { ...(cg.n23?.wildCount || {}), [cg.act || 0]: (cg.n23?.wildCount?.[cg.act || 0] || 0) + 1 }, wildPlan: null } };
  const ids = (players.length ? players.map((p) => p.id) : Object.keys(cg.players || {})).filter((id) => cg.players?.[id]);
  if (ev.effect === 'token') for (const id of ids) out = E.applyDelta(out, id, { tokens: 1 }, { undoable: false });
  if (ev.effect === 'point') for (const id of ids) out = E.applyDelta(out, id, { points: 1 }, { undoable: false });
  return E.logLine(out, `⚡ WILD EVENT · ${out.wild.name}`, now);
}
export const endWild = (cg) => (cg?.wild ? { ...cg, wild: null } : cg);
// Αυτόματα: μία τυχαία στιγμή μέσα στην πράξη (20%–80% του χρόνου της), έως perAct φορές.
export function driveWild(cg, players = [], c = cfg, now = Date.now(), rng = Math.random) {
  const w = c.wild || {};
  if (!cg || !w.enabled || !w.auto || !(w.events || []).length || cg.status !== 'active' || !cg.actStartedAt || cg.finalLock) return cg;
  const idx = cg.act || 0;
  if ((cg.n23?.wildCount?.[idx] || 0) >= Math.max(1, Number(w.perAct) || 1) || wildActive(cg, now)) return cg;
  const plan = cg.n23?.wildPlan;
  if (!plan || plan.act !== idx || plan.from !== cg.actStartedAt) {
    const min = minutesFor(E.actsOf(cg)[idx], idx, c);
    return { ...cg, n23: { ...(cg.n23 || {}), wildPlan: { act: idx, from: cg.actStartedAt, at: Math.max(now + 60000, cg.actStartedAt + (0.2 + rng() * 0.6) * min * 60000) } } };
  }
  if (now < plan.at) return cg;
  const list = w.events.filter((e) => e && e.name);
  return list.length ? fireWild(cg, list[Math.floor(rng() * list.length)], now, players) : cg;
}

// ---- 19 · Λίστα προετοιμασίας ----
export const prepState = (cg = {}, c = cfg) => { const kind = cg.n23?.prepKind || kindOfNight(cg); const items = prepList(kind, c); const done = cg.n23?.prep || []; return { kind, items, done, missing: items.filter((x) => !done.includes(x)) }; };
export const togglePrep = (cg, item) => { const done = cg.n23?.prep || []; return { ...cg, n23: { ...(cg.n23 || {}), prep: done.includes(item) ? done.filter((x) => x !== item) : [...done, item] } }; };
export const setPrepKind = (cg, kind) => ({ ...cg, n23: { ...(cg.n23 || {}), prepKind: kind, prep: [] } });

onSetting('night', setNight); // 25.0.0
