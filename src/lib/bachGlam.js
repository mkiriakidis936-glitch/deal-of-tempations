// 29.0.0 · 🥂 Glam Party 18+ (από το «18.html») μέσα στο Bachelorette: Ταμπλό «Bach-Ville», «Drop Your Panties», «Bra Pong».
// Καθαρές συναρτήσεις πάνω στο cg.bach. Κάθε πρόκληση γίνεται «ζωντανή σκηνή» (startLive), άρα TV, κινητά, ΠΑΣΟ,
// Βέτο, ΣΤΟΠ και βαθμολογία δουλεύουν όπως σε κάθε σκηνή του Bachelorette. Τα όρια της φόρμας ισχύουν πάντα.
import * as E from './campaignEngine.js';
import * as B from './bacheloretteEngine.js';
import { TRIAL_SCORE } from '../data/bachelorette.js';
import {
  GLAM_BOARD, GLAM_BOARD_INFO, GLAM_TYPES, GLAM_VS, GLAM_FREE, PANTIES_INFO, PANTIES_COLORS, PANTIES_STYLES, PANTIES_EMOJI,
  PANTIES_SCORE, PANTIES_ORDERS, PONG_INFO, PONG_TARGETS, PONG_ALL_BONUS, GLAM_SAFETY,
} from '../data/bachGlam.js';

const now0 = () => Date.now();
const up = (cg, patch) => ({ ...cg, bach: { ...cg.bach, ...patch } });
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || 'Παίκτρια';
const humans = (players) => players.filter((p) => p && !p.bot);
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const SAFETY = GLAM_SAFETY.join(' ');
const needsOf = (type) => GLAM_TYPES[type]?.needs || [];
// Αντίπαλη για 1vs1 / γαργάλημα: τυχαία άλλη παίκτρια που επιτρέπει το ίδιο
function opponent(cg, players, pid, type, rng) {
  const pool = players.filter((p) => p.id !== pid && B.allowedFor(cg, p.id, type === 'feet' ? [] : needsOf(type)));
  return pool.length ? pick(pool, rng).id : null;
}
// Μία πρόκληση του Glam → ζωντανή σκηνή (ή «ελεύθερη στάση» αν είναι εκτός ορίων)
function challenge(cg, { pid, type, title, text, points, secs = 0, ref, icon, photo, players, rng, now, data = {} }) {
  const needs = needsOf(type);
  if (!B.allowedFor(cg, pid, needs)) {
    const out = E.logLine(E.applyDelta(cg, pid, { points: GLAM_FREE.points }), `🥂 ${title} · ${nameIn(players, pid)}: εκτός ορίων → ${GLAM_FREE.title} (+${GLAM_FREE.points})`);
    return B.startLive(out, { id: `${ref}_free_${now}`, kind: 'game', ref, pid, title: `${GLAM_FREE.title} · ${title}`, text: GLAM_FREE.text, icon: '🕊️', photo, data: { ...data, free: true } }, now);
  }
  const vs = GLAM_VS.has(type);
  const exec = vs ? opponent(cg, players, pid, type, rng) : null;
  const bind = ['hands', 'legs', 'hogtie', 'feet'].includes(type);
  return B.startLive(cg, {
    id: `${ref}_${now}`, kind: 'game', ref, pid, exec, title, icon: icon || GLAM_TYPES[type]?.icon || '🥂', photo, secs,
    text: bind ? `${text} · ${SAFETY}` : text,
    ok: { points }, no: TRIAL_SCORE.no,
    ...(type === 'duel' && exec ? { okExec: null, noExec: { points: 1 }, okLabel: 'κέρδισε τη μονομαχία', noLabel: 'έχασε τη μονομαχία' } : {}),
    data: { ...data, glamType: type, ...(vs && exec ? { pair: false } : {}) },
  }, now);
}

// ---------- 🎲 Ταμπλό «Bach-Ville» ----------
export const boardOf = (cg) => cg?.bach?.glamBoard || null;
export function boardOpen(cg, players = [], now = now0()) {
  if (!B.isBach(cg)) return cg;
  const order = humans(players).length ? humans(players) : players;
  const pos = Object.fromEntries(order.map((p) => [p.id, 0]));
  return E.logLine(up(cg, { glamBoard: { at: now, order: order.map((p) => p.id), turn: 0, pos, roll: null, tile: 0, winner: null, rolls: 0 } }), `${GLAM_BOARD_INFO.icon} ${GLAM_BOARD_INFO.title}: ξεκινά`);
}
export const boardTurnPid = (cg) => { const g = boardOf(cg); return g ? g.order[g.turn % g.order.length] : null; };
// Ρίχνει το ζάρι για όποια έχει σειρά, μετακινεί το πιόνι και ανοίγει την πρόκληση του τετραγώνου.
export function boardRoll(cg, players = [], { rng = Math.random, now = now0(), forceRoll = null } = {}) {
  const g = boardOf(cg);
  if (!g || g.winner) return cg;
  if (cg.bach.live && !cg.bach.live.outcome) return cg; // πρώτα να κλείσει η σκηνή που τρέχει
  const pid = boardTurnPid(cg);
  const roll = forceRoll || 1 + Math.floor(rng() * 6);
  const last = GLAM_BOARD.length - 1;
  let p = Math.min(last, (g.pos[pid] || 0) + roll);
  let tile = GLAM_BOARD[p];
  let back = false;
  if (tile.type === 'back3') { p = Math.max(0, p - 3); back = true; tile = GLAM_BOARD[p]; }
  const nextTurn = (g.turn + 1) % g.order.length;
  let out = up(cg, { glamBoard: { ...g, pos: { ...g.pos, [pid]: p }, roll: { pid, n: roll, at: now, back }, tile: p, turn: nextTurn, rolls: (g.rolls || 0) + 1 } });
  out = E.logLine(out, `🎲 ${nameIn(players, pid)} έφερε ${roll}${back ? ' → Πίσω 3' : ''} → #${p + 1} ${tile.label}`);
  const photo = tile.photo;
  if (tile.type === 'finish') {
    out = E.applyDelta(out, pid, { points: tile.points });
    out = up(out, { glamBoard: { ...out.bach.glamBoard, winner: pid } });
    out = B.bookAdd(out, '🏁', `Bach-Ville: ${nameIn(players, pid)} τερμάτισε πρώτη (+${tile.points}).`, now);
    return B.startLive(out, { id: `gb_fin_${now}`, kind: 'game', ref: 'glam_board', pid, title: `🏁 FINISH · ${nameIn(players, pid)}`, text: tile.desc, icon: '🏁', photo, data: { tile: p, finish: true } }, now);
  }
  if (['start', 'safe'].includes(tile.type)) {
    out = E.applyDelta(out, pid, { points: tile.points });
    return B.startLive(out, { id: `gb_safe_${now}`, kind: 'game', ref: 'glam_board', pid, title: `${GLAM_TYPES[tile.type].icon} ${tile.label} (+${tile.points})`, text: tile.desc, icon: GLAM_TYPES[tile.type].icon, photo, data: { tile: p, safe: true } }, now);
  }
  return challenge(out, { pid, type: tile.type, title: `#${p + 1} ${tile.label}`, text: tile.desc, points: tile.points, secs: tile.secs, ref: 'glam_board', photo, players, rng, now, data: { tile: p } });
}
export const boardClose = (cg) => (B.isBach(cg) && boardOf(cg) ? E.logLine(up(cg, { glamBoard: null }), `${GLAM_BOARD_INFO.icon} Το Ταμπλό έκλεισε`) : cg);

// ---------- 👙 Drop Your Panties ----------
export const pantiesOf = (cg) => cg?.bach?.panties || null;
export function pantiesOpen(cg, now = now0()) {
  if (!B.isBach(cg)) return cg;
  return E.logLine(up(cg, { panties: { openAt: now, used: [], round: 0 } }), `${PANTIES_INFO.icon} ${PANTIES_INFO.title}: δηλώσεις από τα κινητά`);
}
// Δηλώσεις από τα κινητά (polls.bachp: { at: openAt, decl: { pid: 'Χρώμα|Στυλ' } }) — μόνο έγκυρες τιμές.
export function pantiesDecl(cg, polls = {}) {
  const p = pantiesOf(cg);
  const d = polls?.bachp;
  if (!p || !d || Number(d.at) !== Number(p.openAt)) return {};
  const out = {};
  for (const [pid, v] of Object.entries(d.decl || {})) {
    const [c, s] = String(v || '').split('|');
    if (PANTIES_COLORS.includes(c) && PANTIES_STYLES.includes(s)) out[pid] = { c, s };
  }
  return out;
}
export { validPantiesChoice } from '../data/bachGlam.js';
// Νέος γύρος: ένα κομμάτι που δεν έχει βγει ακόμη → η παρέα ψηφίζει από το κινητό σε ποια ανήκει (η κάτοχος δεν ψηφίζει).
export function pantiesRound(cg, decl = {}, players = [], { rng = Math.random, now = now0() } = {}) {
  const p = pantiesOf(cg);
  if (!p || (cg.bach.live && !cg.bach.live.outcome)) return cg;
  const left = Object.keys(decl).filter((pid) => !p.used.includes(pid) && players.some((x) => x.id === pid));
  if (!left.length) return cg;
  const owner = pick(left, rng);
  const { c, s } = decl[owner];
  const emoji = PANTIES_EMOJI[s] || '🩲';
  const out = up(cg, { panties: { ...p, used: [...p.used, owner], round: (p.round || 0) + 1 } });
  return B.startLive(out, {
    id: `pt_${now}`, kind: 'game', ref: 'glam_panties', title: `${PANTIES_INFO.title} · Γύρος ${(p.round || 0) + 1}`,
    text: `${emoji} ${c} · ${s} — σε ποια ανήκει;`, icon: '👙', photo: PANTIES_INFO.photo,
    vote: { at: now, kind: 'who', open: true, exclude: [owner] }, data: { owner, c, s, emoji, revealed: false },
  }, now);
}
// Αποκάλυψη: σωστές +2 · αν δεν το βρει καμία, +2 στην κάτοχο. Μετά η εντολή δεσίματος για την κάτοχο (εντός ορίων).
export function pantiesReveal(cg, votes = {}, players = [], { rng = Math.random, now = now0() } = {}) {
  const l = cg?.bach?.live;
  if (!l || l.ref !== 'glam_panties' || l.outcome || l.data?.revealed) return cg;
  const owner = l.data.owner;
  let out = cg;
  const right = [];
  for (const [pid, choice] of Object.entries(votes || {})) {
    if (pid === owner || !players.some((p) => p.id === pid)) continue;
    const ch = typeof choice === 'object' ? choice?.c : choice;
    if (ch === owner) { out = E.applyDelta(out, pid, { points: PANTIES_SCORE.right }); right.push(pid); }
  }
  if (!right.length) out = E.applyDelta(out, owner, { points: PANTIES_SCORE.nobody });
  const orders = PANTIES_ORDERS.filter((o) => o.type !== 'shots' && B.allowedFor(out, owner, needsOf(o.type)));
  const order = orders.length ? pick(orders, rng) : PANTIES_ORDERS.find((o) => o.type === 'shots');
  const head = `${l.data.emoji} ${l.data.c} · ${l.data.s} — ανήκει στην ${nameIn(players, owner)}! ${right.length ? `Το βρήκαν: ${right.map((x) => nameIn(players, x)).join(', ')} (+${PANTIES_SCORE.right})` : `Καμία δεν το βρήκε (+${PANTIES_SCORE.nobody} στην ${nameIn(players, owner)})`}.`;
  out = E.logLine(out, `👙 ${head}`);
  out = B.bookAdd(out, '👙', head, now);
  out = up(out, { live: { ...out.bach.live, vote: { ...l.vote, open: false }, data: { ...l.data, revealed: true, right }, outcome: 'ok', doneAt: now } });
  if (order.type === 'shots' && !B.allowedFor(out, owner, needsOf('shots'))) return out;
  return challenge(out, { pid: owner, type: order.type, title: `👙 Εντολή · ${nameIn(players, owner)}`, text: `${head} ${order.text}`, points: order.points, secs: order.secs, ref: 'glam_panties_order', icon: '👙', photo: PANTIES_INFO.photo, players, rng, now: now + 1, data: { owner, right } });
}
export const pantiesClose = (cg) => (B.isBach(cg) && pantiesOf(cg) ? E.logLine(up(cg, { panties: null }), `${PANTIES_INFO.icon} Το Drop Your Panties έκλεισε`) : cg);

// ---------- 🎯 Bra Pong ----------
export const pongOf = (cg) => cg?.bach?.pong || null;
export function pongOpen(cg, now = now0()) {
  if (!B.isBach(cg)) return cg;
  return E.logLine(up(cg, { pong: { at: now, cleared: [], shots: 0, hits: 0, last: null } }), `${PONG_INFO.icon} ${PONG_INFO.title}: ξεκινά`);
}
// Βολή: targetId 1–6 (χτύπησε) ή null (άστοχη). Στόχος = η πρόκλησή του για όποια έριξε.
export function pongShot(cg, pid, targetId, players = [], { rng = Math.random, now = now0() } = {}) {
  const g = pongOf(cg);
  if (!g || !pid || (cg.bach.live && !cg.bach.live.outcome)) return cg;
  const t = PONG_TARGETS.find((x) => x.id === Number(targetId)) || null;
  const cleared = t && !g.cleared.includes(t.id) ? [...g.cleared, t.id] : g.cleared;
  let out = up(cg, { pong: { ...g, shots: g.shots + 1, hits: g.hits + (t ? 1 : 0), cleared, last: { pid, target: t?.id || null, at: now } } });
  if (!t) return E.logLine(out, `🎯 ${nameIn(players, pid)}: άστοχη βολή`);
  out = E.logLine(out, `🎯 ${nameIn(players, pid)} → ${t.title}`);
  if (cleared.length === PONG_TARGETS.length && g.cleared.length < PONG_TARGETS.length) {
    for (const p of players) out = E.applyDelta(out, p.id, { points: PONG_ALL_BONUS });
    out = B.bookAdd(E.logLine(out, `🎉 Bra Pong: και οι 6 στόχοι! +${PONG_ALL_BONUS} σε όλες`), '🎯', `Bra Pong: η παρέα καθάρισε και τους 6 στόχους (+${PONG_ALL_BONUS} σε όλες).`, now);
  }
  return challenge(out, { pid, type: t.type, title: `🎯 ${t.title}`, text: t.challenge, points: t.points, secs: t.secs, ref: 'glam_pong', photo: PONG_INFO.photo, players, rng, now, data: { target: t.id } });
}
export const pongClose = (cg) => (B.isBach(cg) && pongOf(cg) ? E.logLine(up(cg, { pong: null }), `${PONG_INFO.icon} Το Bra Pong έκλεισε`) : cg);

export const GLAM_REFS = ['glam_board', 'glam_panties', 'glam_panties_order', 'glam_pong'];
