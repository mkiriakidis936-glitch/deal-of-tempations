// 24.0.0 · ⚖️ Ο Δικαστής · 🎡 Τροχός ομάδων · 🙋 «Θέλω εγώ!» · 🪑 Θέσεις στη βίλα · ⏸ Παύση μόνο για μένα.
// Καθαρές συναρτήσεις (τις χρησιμοποιούν Tablet, κινητά μέσω movieActions και τα τεστ). Σχετικά imports (.js) για τα node τεστ.
// Κατάσταση στην ταινία: cg.judge24 · cg.twheel24 · cg.vol24 · cg.seats24 · cg.pause24
import * as E from '../lib/campaignEngine.js';
import * as TG from '../lib/teamGames.js';
import { onSetting } from '../lib/settingsBus.js'; // 25.0.0

export const WHEEL_SECTORS = [
  ['swapCaptains', '🔁 Ανταλλαγή αρχηγών'],
  ['allVsLeader', '🎯 Όλες εναντίον της πρώτης'],
  ['shuffle', '🔀 Ανακάτεμα ομάδων'],
  ['swapOne', '↔️ Μία αλλάζει ομάδα'],
  ['nothing', '😌 Τίποτα'],
];
export const sectorName = (id) => (WHEEL_SECTORS.find(([k]) => k === id) || ['', id])[1];

export const V24_DEFAULTS = {
  judge: { enabled: true, acts: [], objections: 1, pick: 'random', secs: 45 },
  wheel: { enabled: true, perAct: 1, weights: { swapCaptains: 2, allVsLeader: 1, shuffle: 2, swapOne: 2, nothing: 1 } },
  vol: { enabled: true, points: 2, tokens: 0 },
  seats: { enabled: false, plan: {} },
  pause: { enabled: true },
};
let cfg = V24_DEFAULTS;
export function setV24(o) {
  const v = o || {};
  cfg = {
    judge: { ...V24_DEFAULTS.judge, ...(v.judge || {}) },
    wheel: { ...V24_DEFAULTS.wheel, ...(v.wheel || {}), weights: { ...V24_DEFAULTS.wheel.weights, ...(v.wheel?.weights || {}) } },
    vol: { ...V24_DEFAULTS.vol, ...(v.vol || {}) },
    seats: { ...V24_DEFAULTS.seats, ...(v.seats || {}), plan: { ...(v.seats?.plan || {}) } },
    pause: { ...V24_DEFAULTS.pause, ...(v.pause || {}) },
  };
}
export const v24 = () => cfg;

const paused = (cg, pid) => !!cg?.pause24?.[pid];
const actKey = (cg) => E.currentAct(cg)?.continent || String(cg?.act || 0);

// ---------- ⚖️ Ο Δικαστής ----------
export const judgeOn = (cg, c = cfg) => !!c.judge.enabled && (!(c.judge.acts || []).length || c.judge.acts.includes(actKey(cg)));
export function setJudge(cg, pid, now = Date.now()) {
  if (!pid || !cg.players?.[pid]) return cg;
  return E.logLine({ ...cg, judge24: { pid, act: cg.act || 0, at: now, ask: null, obj: cg.judge24?.obj || {} } }, `⚖️ Νέος Δικαστής: ${cg.players[pid].name || ''}`.trim(), now);
}
export function randomJudge(cg, players = [], rnd = Math.random, now = Date.now()) {
  const pool = players.map((p) => p.id).filter((id) => cg.players?.[id] && !paused(cg, id) && id !== cg.judge24?.pid);
  const list = pool.length ? pool : players.map((p) => p.id).filter((id) => cg.players?.[id]);
  return list.length ? setJudge(cg, list[Math.floor(rnd() * list.length) % list.length], now) : cg;
}
// Το Tablet ρωτά: «Πέρασε ή ξανά;» για τη δοκιμασία της target.
export function judgeAsk(cg, target, text = '', now = Date.now(), c = cfg) {
  const j = cg.judge24;
  if (!j?.pid || !target || target === j.pid) return cg;
  return { ...cg, judge24: { ...j, ask: { id: 'q' + now.toString(36), target, text: String(text || '').slice(0, 120), at: now, until: now + (Number(c.judge.secs) || 45) * 1000, verdict: null, objected: false, final: null } } };
}
export function judgeRule(cg, pid, verdict, now = Date.now()) {
  const j = cg.judge24; const a = j?.ask;
  if (!a || a.verdict || pid !== j.pid || !['pass', 'again'].includes(verdict)) return cg;
  const out = { ...cg, judge24: { ...j, ask: { ...a, verdict, ruledAt: now, final: verdict } } };
  return E.logLine(out, `⚖️ ΕΤΥΜΗΓΟΡΙΑ: ${verdict === 'pass' ? 'ΠΕΡΑΣΕ' : 'ΞΑΝΑ'} · ${cg.players?.[a.target]?.name || ''}`, now);
}
export const objectionsLeft = (cg, pid, c = cfg) => Math.max(0, (Number(c.judge.objections) || 0) - (cg.judge24?.obj?.[pid] || 0));
// Η κρινόμενη κάνει ένσταση (μόνο στο «ΞΑΝΑ») → αποφασίζει η διοργανώτρια από το Tablet.
export function judgeObject(cg, pid, now = Date.now(), c = cfg) {
  const j = cg.judge24; const a = j?.ask;
  if (!a || a.verdict !== 'again' || a.objected || pid !== a.target || objectionsLeft(cg, pid, c) <= 0) return cg;
  const out = { ...cg, judge24: { ...j, obj: { ...(j.obj || {}), [pid]: (j.obj?.[pid] || 0) + 1 }, ask: { ...a, objected: true, objAt: now, final: null } } };
  return E.logLine(out, `⚖️ Ένσταση: ${cg.players?.[pid]?.name || ''}`, now);
}
export function judgeOverride(cg, verdict, now = Date.now()) {
  const j = cg.judge24; const a = j?.ask;
  if (!a || !['pass', 'again'].includes(verdict)) return cg;
  const out = { ...cg, judge24: { ...j, ask: { ...a, verdict: a.verdict || verdict, final: verdict, hostAt: now } } };
  return E.logLine(out, `⚖️ Τελική απόφαση: ${verdict === 'pass' ? 'ΠΕΡΑΣΕ' : 'ΞΑΝΑ'} · ${cg.players?.[a.target]?.name || ''}`, now);
}
export const judgeClose = (cg) => (cg.judge24?.ask ? { ...cg, judge24: { ...cg.judge24, ask: null } } : cg);

// ---------- 🎡 Τροχός ομάδων ----------
export function wheelSectors(c = cfg) { return WHEEL_SECTORS.map(([id]) => [id, Math.max(0, Number(c.wheel.weights?.[id]) || 0)]).filter(([, w]) => w > 0); }
export const wheelSpins = (cg) => (cg.twheel24?.act === (cg.act || 0) ? cg.twheel24.spins || 0 : 0);
export const canSpin = (cg, c = cfg) => !!c.wheel.enabled && TG.teamsOf(cg).length >= 2 && wheelSpins(cg) < (Number(c.wheel.perAct) || 1) && wheelSectors(c).length > 0;
function regroup(cg, groups) {
  const keep = cg.teams || [];
  return { ...cg, teams: TG.TEAM_IDS.map((id, i) => ({ ...(keep.find((t) => t.id === id) || { id, freedom: 0, locked: false, prized: false, prizeReady: false }), pids: groups[i] || [] })) };
}
export function applySector(cg, id, players = [], rnd = Math.random) {
  const teams = TG.teamsOf(cg);
  const groups = TG.TEAM_IDS.map((tid) => [...(teams.find((t) => t.id === tid)?.pids || [])]);
  const used = groups.map((g, i) => (g.length ? i : -1)).filter((i) => i >= 0);
  if (used.length < 2 || id === 'nothing') return { cg, text: 'Οι ομάδες μένουν ίδιες' };
  if (id === 'swapCaptains') {
    const caps = used.map((i) => groups[i][0]);
    used.forEach((i, k) => { groups[i][0] = caps[(k + 1) % caps.length]; });
    return { cg: regroup(cg, groups), text: 'Οι αρχηγοί άλλαξαν ομάδα' };
  }
  if (id === 'swapOne') {
    const a = used[Math.floor(rnd() * used.length) % used.length];
    const others = used.filter((i) => i !== a); const b = others[Math.floor(rnd() * others.length) % others.length];
    const pa = Math.floor(rnd() * groups[a].length) % groups[a].length, pb = Math.floor(rnd() * groups[b].length) % groups[b].length;
    const x = groups[a][pa]; groups[a][pa] = groups[b][pb]; groups[b][pb] = x;
    return { cg: regroup(cg, groups), text: `${cg.players?.[groups[b][pb]]?.name || ''} ↔ ${cg.players?.[groups[a][pa]]?.name || ''}` };
  }
  if (id === 'shuffle') {
    const sizes = used.map((i) => groups[i].length); const all = used.flatMap((i) => groups[i]);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)) % (i + 1); [all[i], all[j]] = [all[j], all[i]]; }
    let k = 0; used.forEach((i, n) => { groups[i] = all.slice(k, k + sizes[n]); k += sizes[n]; });
    return { cg: regroup(cg, groups), text: 'Νέες ομάδες' };
  }
  if (id === 'allVsLeader') {
    const inTeams = used.flatMap((i) => groups[i]);
    const top = E.ranking(cg, players.filter((p) => inTeams.includes(p.id)))[0]?.id || inTeams[0];
    const g = TG.TEAM_IDS.map(() => []); g[0] = [top]; g[1] = inTeams.filter((p) => p !== top);
    return { cg: regroup(cg, g), text: `Όλες εναντίον: ${cg.players?.[top]?.name || ''}` };
  }
  return { cg, text: '' };
}
export function spinTeams(cg, players = [], rnd = Math.random, now = Date.now(), c = cfg) {
  if (!canSpin(cg, c)) return cg;
  const list = wheelSectors(c); const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total; let id = list[list.length - 1][0];
  for (const [k, w] of list) { if (r < w) { id = k; break; } r -= w; }
  const res = applySector(cg, id, players, rnd);
  const out = { ...res.cg, twheel24: { act: cg.act || 0, spins: wheelSpins(cg) + 1, at: now, sector: id, text: res.text, sectors: list.map(([k]) => k) } };
  return E.logLine(out, `🎡 Τροχός ομάδων: ${sectorName(id)}${res.text ? ' · ' + res.text : ''}`, now);
}

// ---------- 🙋 «Θέλω εγώ!» ----------
export function volOpen(cg, text = '', now = Date.now()) {
  if (cg.vol24 && !cg.vol24.pid) return cg;
  return E.logLine({ ...cg, vol24: { id: 'v' + now.toString(36), text: String(text || '').slice(0, 120), at: now, pid: null } }, '🙋 Ζητείται εθελόντρια!', now);
}
export function volClaim(cg, pid, now = Date.now(), c = cfg) {
  const v = cg.vol24;
  if (!v || v.pid || !cg.players?.[pid] || paused(cg, pid)) return cg;
  let out = { ...cg, vol24: { ...v, pid, claimedAt: now } };
  const points = Number(c.vol.points) || 0, tokens = Number(c.vol.tokens) || 0;
  if (points || tokens) out = E.applyDelta(out, pid, { points, tokens }, { eid: 'vol24:' + v.id, why: 'Εθελόντρια' });
  return E.logLine(out, `🙋 Εθελόντρια: ${cg.players[pid].name || ''}${points ? ` · +${points}` : ''}`, now);
}
export const volClose = (cg) => (cg.vol24 ? { ...cg, vol24: null } : cg);

// ---------- 🪑 Θέσεις στη βίλα ----------
// Admin: plan[continent][n] = roomId (n = σειρά παίκτριας 1, 2, 3…) · Tablet: cg.seats24[continent][pid] = roomId (αλλαγές της βραδιάς).
export function seatsFor(cg, players = [], c = cfg) {
  if (!c.seats.enabled) return [];
  const key = actKey(cg);
  const base = c.seats.plan?.[key] || c.seats.plan?.['*'] || {};
  const night = cg.seats24?.[key] || {};
  return players.map((p, i) => ({ pid: p.id, name: p.name, n: i + 1, room: night[p.id] ?? base[i + 1] ?? '' }));
}
export const setSeat = (cg, pid, room) => { const key = actKey(cg); return { ...cg, seats24: { ...(cg.seats24 || {}), [key]: { ...(cg.seats24?.[key] || {}), [pid]: room } } }; };

// ---------- ⏸ Παύση μόνο για μένα ----------
export function pauseMe(cg, pid, on, now = Date.now(), c = cfg) {
  if (!cg.players?.[pid] || (on && !c.pause.enabled)) return cg;
  if (on) return paused(cg, pid) ? cg : { ...cg, pause24: { ...(cg.pause24 || {}), [pid]: { at: now, seen: false } } };
  if (!paused(cg, pid)) return cg;
  const rest = { ...cg.pause24 }; delete rest[pid];
  return { ...cg, pause24: rest };
}
export const isPaused = paused;
export const pauseList = (cg) => Object.entries(cg?.pause24 || {}).map(([pid, v]) => ({ pid, ...v })).sort((a, b) => a.at - b.at);
export const pauseSeen = (cg, pid) => (paused(cg, pid) ? { ...cg, pause24: { ...cg.pause24, [pid]: { ...cg.pause24[pid], seen: true } } } : cg);
export function pauseRelease(cg, pid, now = Date.now()) {
  const out = pauseMe(E.releaseAll(cg, pid), pid, false, now);
  return E.logLine(out, `🔓 Λύσιμο τώρα: ${cg.players?.[pid]?.name || ''}`, now);
}

onSetting('v24', setV24); // 25.0.0
