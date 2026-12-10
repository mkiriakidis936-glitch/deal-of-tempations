// 31.0.0 · Mini-games με το κινητό (όπως τα arcade παιχνίδια): 💃 Χορός με βέλη · 🎯 Βελάκια · 🎳 Μπόουλινγκ.
// Το Tablet ξεκινά ένα mini-game για μία παίκτρια· εκείνη παίζει στο κινητό· η TV δείχνει το παιχνίδι ζωντανά.
// Καθαρές συναρτήσεις πάνω στην ταινία (cg).
import * as E from './campaignEngine.js';

export const MINI_GAMES = [
  { id: 'dance', icon: '💃', title: 'Χορός με βέλη', how: 'Πάτα το σωστό βέλος τη στιγμή που φτάνει στον κύκλο.', tries: 1, max: 100 },
  { id: 'darts', icon: '🎯', title: 'Βελάκια', how: 'Σύρε το δάχτυλο προς τα πάνω για να ρίξεις — 3 βελάκια.', tries: 3, max: 50 },
  { id: 'bowling', icon: '🎳', title: 'Μπόουλινγκ', how: 'Σύρε το δάχτυλο προς τα πάνω για να ρίξεις την μπάλα — 2 ρίψεις.', tries: 2, max: 10 },
  // 32.4.0 · Release 3.0 Beta 4: 4 νέα mini-games
  { id: 'beat', icon: '🥁', title: 'Ρυθμός', how: 'Πάτα το κουμπί ακριβώς στον χτύπο — 16 χτύποι.', tries: 1, max: 100 },
  { id: 'tilt', icon: '⚖️', title: 'Ζυγαριά', how: 'Γείρε το κινητό και κράτα την μπίλια στο κέντρο για 20″.', tries: 1, max: 100 },
  { id: 'memory', icon: '🧠', title: 'Μνήμη χρωμάτων', how: 'Δες τη σειρά των χρωμάτων και πάτα την ίδια — κάθε γύρος +1 χρώμα.', tries: 1, max: 100 },
  { id: 'react', icon: '⚡', title: 'Αντίδραση', how: 'Μόλις γίνει ΠΡΑΣΙΝΟ, πάτα όσο πιο γρήγορα μπορείς — 5 φορές.', tries: 5, max: 100 },
];
// 32.4.0 · Ρυθμός: 16 χτύποι κάθε 750ms μετά από 3″ αντίστροφη μέτρηση
export const BEAT_N = 16;
export const BEAT_MS = 750;
export const beatEndAt = (m) => (m?.at || 0) + DANCE_LEAD_MS + BEAT_N * BEAT_MS + 1200;
export function beatScore(offsets = []) { // απόκλιση (ms) από κάθε χτύπο → 0–100
  const pts = offsets.reduce((t, off) => t + (off <= 90 ? 1 : off <= 180 ? 0.5 : 0), 0);
  return Math.round((pts / BEAT_N) * 100);
}
// 32.4.0 · Ζυγαριά: 20″ — σκορ = % του χρόνου που η μπίλια έμεινε στο κέντρο
export const TILT_MS = 20000;
export const tiltEndAt = (m) => (m?.at || 0) + DANCE_LEAD_MS + TILT_MS + 1000;
// 32.4.0 · Μνήμη: 10 γύροι, κάθε γύρος +1 χρώμα · σκορ = γύροι που πέρασε × 10
export const MEMORY_COLORS = ['🔴', '🟢', '🔵', '🟡'];
export const MEMORY_MAX = 10;
export function memorySeq(seed = 1) {
  let s = (Number(seed) || 1) >>> 0;
  const out = [];
  for (let i = 0; i < MEMORY_MAX; i += 1) { s = (s * 22695477 + 1) >>> 0; out.push((s >>> 8) % 4); }
  return out;
}
// 32.4.0 · Αντίδραση: χρόνος (ms) → 0–100 (≤180ms = 100, ≥680ms = 0)
export const reactScore = (ms) => Math.max(0, Math.min(100, Math.round(100 - (Math.max(0, ms - 180) / 5))));
export const miniOf = (id) => MINI_GAMES.find((g) => g.id === id) || null;

// Χορός: 16 βέλη μέσα σε 24″ (ίδια σειρά σε TV και κινητό από το seed)
export const DANCE_ARROWS = 16;
export const DANCE_LEAD_MS = 3000; // αντίστροφη μέτρηση πριν το πρώτο βέλος
export const DANCE_STEP_MS = 1500;
export const DANCE_DIRS = ['⬅️', '⬆️', '⬇️', '➡️'];
export function danceSeq(seed = 1) {
  let s = (Number(seed) || 1) >>> 0;
  const out = [];
  for (let i = 0; i < DANCE_ARROWS; i += 1) { s = (s * 1664525 + 1013904223) >>> 0; out.push(s % 4); }
  return out;
}
export const danceEndAt = (mini) => (mini?.at || 0) + DANCE_LEAD_MS + DANCE_ARROWS * DANCE_STEP_MS + 1500;

// Πόντοι παιχνιδιού από το σύνολο (έως +5)
export function rewardOf(id, total) {
  if (id === 'darts') return Math.min(5, Math.round(total / 30));
  if (id === 'bowling') return Math.min(5, Math.round(total / 4));
  if (id === 'dance') return Math.min(5, Math.round(total / 20));
  if (['beat', 'tilt', 'memory'].includes(id)) return Math.min(5, Math.round(total / 20)); // 32.4.0
  if (id === 'react') return Math.min(5, Math.round(total / 100)); // 32.4.0 · 5 προσπάθειες × 100
  return 0;
}

// 31.2.0 · ⚔️ Μονομαχία: pid2 = 2η παίκτρια (1P εναντίον 2P, ίδιο παιχνίδι ταυτόχρονα)
export function startMini(cg, id, pid, now = Date.now(), pid2 = '') {
  if (!miniOf(id) || !pid) return cg;
  const duel = pid2 && pid2 !== pid ? { pid2, throws2: [], total2: 0 } : {};
  return { ...cg, mini: { id, pid, at: now, seed: (now % 100000) + 7, throws: [], total: 0, done: false, ...duel } };
}
export function closeMini(cg) { return { ...cg, mini: null }; }

// Μία κίνηση από το κινητό: { n, pts, x, y } — μία ρίψη (βελάκια/μπόουλινγκ) ή το τελικό σκορ (χορός).
export function applyMini(cg, pid, a = {}, now = Date.now()) {
  const m = cg?.mini;
  const g = miniOf(m?.id);
  const slot = !m ? '' : pid === m.pid ? '' : m.pid2 && pid === m.pid2 ? '2' : null;
  if (!m || !g || m.done || slot === null) return { cg, line: '' };
  const mine = m[`throws${slot}`] || [];
  if (mine.length >= g.tries) return { cg, line: '' };
  const pts = Math.max(0, Math.min(g.max, Math.round(Number(a.pts) || 0)));
  const clamp = (v) => Math.max(-1.2, Math.min(1.2, Number(v) || 0));
  const throws = [...mine, { pts, x: clamp(a.x), y: clamp(a.y), at: now }];
  const total = throws.reduce((t, x) => t + x.pts, 0);
  const next = { ...m, [`throws${slot}`]: throws, [`total${slot}`]: total };
  const done = (next.throws || []).length >= g.tries && (!next.pid2 || (next.throws2 || []).length >= g.tries);
  let c = { ...cg, mini: { ...next, done, doneAt: done ? now : undefined } };
  let line = '';
  if (done && !next.pid2) {
    const pointsWon = rewardOf(g.id, next.total);
    if (pointsWon > 0) c = E.applyDelta(c, next.pid, { points: pointsWon }, { undoable: false });
    line = `${g.icon} ${g.title}: σκορ ${next.total}${pointsWon > 0 ? ` → +${pointsWon} πόντοι` : ''}`;
  } else if (done) {
    // Μονομαχία: παίρνει πόντους η νικήτρια (στην ισοπαλία και οι δύο)
    const a1 = next.total; const a2 = next.total2;
    const winners = a1 === a2 ? [next.pid, next.pid2] : [a1 > a2 ? next.pid : next.pid2];
    winners.forEach((w) => { const won = rewardOf(g.id, w === next.pid ? a1 : a2); if (won > 0) c = E.applyDelta(c, w, { points: won }, { undoable: false }); });
    c = { ...c, mini: { ...c.mini, winners } };
    line = `⚔️ ${g.icon} ${g.title}: ${a1} – ${a2}`;
  }
  return { cg: c, line };
}

// ---------- 31.2.0 · ⚡ Ξαφνικός θάνατος (ισοπαλία): 10″, όποια πατήσει ΠΡΩΤΗ το σωστό σύμβολο κερδίζει +1 ----------
export const SUDDEN_SYMBOLS = ['🔴', '🟢', '🔵', '🟡'];
export const SUDDEN_LEAD_MS = 3000;
export const SUDDEN_MS = 10000;
export function startSudden(cg, pids = [], now = Date.now()) {
  if (pids.length < 2) return cg;
  return { ...cg, sudden: { at: now, pids, target: now % 4, out: [], winner: null } };
}
export function applySudden(cg, pid, value, now = Date.now()) {
  const s = cg?.sudden;
  if (!s || s.winner || !s.pids.includes(pid) || s.out.includes(pid)) return { cg, line: '' };
  if (now < s.at + SUDDEN_LEAD_MS || now > s.at + SUDDEN_LEAD_MS + SUDDEN_MS) return { cg, line: '' };
  if (Number(value) !== s.target) return { cg: { ...cg, sudden: { ...s, out: [...s.out, pid] } }, line: '' };
  const c = E.applyDelta({ ...cg, sudden: { ...s, winner: pid, wonAt: now } }, pid, { points: 1 }, { undoable: false });
  return { cg: c, line: '⚡ Ξαφνικός θάνατος: +1' };
}
export const closeSudden = (cg) => ({ ...cg, sudden: null });

// Υπολογισμός ρίψης από το «σύρσιμο» στο κινητό: dx/dy σε px, dt σε ms.
export function throwFromSwipe(kind, dx, dy, dt, rnd = Math.random) {
  const dist = Math.hypot(dx, dy);
  const speed = dt > 0 ? dist / dt : 0; // px/ms
  const power = Math.max(0, Math.min(1, speed / 2.2));
  const side = Math.max(-1, Math.min(1, dx / 220));
  if (kind === 'darts') {
    const x = side + (rnd() - 0.5) * 0.16;
    const y = (0.62 - power) * 1.6 + (rnd() - 0.5) * 0.16; // ιδανική δύναμη ≈ 0.62
    const r = Math.hypot(x, y);
    const pts = r < 0.07 ? 50 : r < 0.16 ? 25 : r > 1 ? 0 : Math.max(1, Math.round((1 - r) * 20));
    return { pts, x, y };
  }
  if (kind === 'bowling') {
    const aim = Math.max(0, 1 - Math.abs(side) * 1.5);
    const pts = Math.max(0, Math.min(10, Math.round(10 * aim * Math.min(1, power * 1.3))));
    return { pts, x: side, y: power };
  }
  return { pts: 0, x: 0, y: 0 };
}

// ---------- 32.4.0 · 🎉 Mini-game για ΟΛΕΣ μαζί: όλες παίζουν ταυτόχρονα, η TV δείχνει ζωντανή κατάταξη ----------
// cg.party = { id, at, seed, pids, res: { pid: { throws, total } }, done }. Κάθε μία παίρνει τους πόντους του σκορ της (rewardOf)
// και η 1η +1 μπόνους νίκης.
export const PARTY_WIN_BONUS = 1;
export function startParty(cg, id, pids = [], now = Date.now()) {
  if (!miniOf(id) || pids.length < 2) return cg;
  return E.logLine({ ...cg, party: { id, at: now, seed: (now % 100000) + 11, pids, res: Object.fromEntries(pids.map((p) => [p, { throws: [], total: 0 }])), done: false, doneAt: null } }, `🎉 ${miniOf(id).icon} ${miniOf(id).title} — ΟΛΕΣ ΜΑΖΙ`, now);
}
export const partyRank = (party) => (party ? [...party.pids].sort((a, b) => (party.res[b]?.total || 0) - (party.res[a]?.total || 0)) : []);
export function applyParty(cg, pid, a = {}, now = Date.now()) {
  const p = cg?.party; const g = miniOf(p?.id);
  if (!p || !g || p.done || !p.pids.includes(pid)) return { cg, line: '' };
  const mine = p.res[pid]?.throws || [];
  if (mine.length >= g.tries) return { cg, line: '' };
  const pts = Math.max(0, Math.min(g.max, Math.round(Number(a.pts) || 0)));
  const clamp = (v) => Math.max(-1.2, Math.min(1.2, Number(v) || 0));
  const throws = [...mine, { pts, x: clamp(a.x), y: clamp(a.y), at: now }];
  const res = { ...p.res, [pid]: { throws, total: throws.reduce((t, x) => t + x.pts, 0) } };
  const done = p.pids.every((id) => (res[id]?.throws || []).length >= g.tries);
  let c = { ...cg, party: { ...p, res, done, doneAt: done ? now : null } };
  if (done) c = partyPay(c, now);
  return { cg: c, line: '' };
}
function partyPay(cg, now) {
  const p = cg.party; const g = miniOf(p.id);
  let c = cg;
  for (const id of p.pids) { const won = rewardOf(g.id, p.res[id]?.total || 0); if (won > 0) c = E.applyDelta(c, id, { points: won }, { undoable: false }); }
  const top = partyRank(p)[0];
  if (top && (p.res[top]?.total || 0) > 0) c = E.applyDelta(c, top, { points: PARTY_WIN_BONUS }, { undoable: false });
  return E.logLine({ ...c, party: { ...c.party, done: true, doneAt: now, winner: top } }, `🎉 ${g.icon} ${g.title}: 1η με ${p.res[top]?.total || 0}`, now);
}
// Tablet: τέλος τώρα (όσες δεν τελείωσαν μένουν με ό,τι έχουν)
export const finishParty = (cg, now = Date.now()) => (cg?.party && !cg.party.done ? partyPay(cg, now) : cg);
export const closeParty = (cg) => ({ ...cg, party: null });
