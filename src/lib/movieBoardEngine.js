// Η ΤΑΙΝΙΑ · Ταμπλό & Ζάρι (καθαρές συναρτήσεις πάνω στο mg.cg).
// Ο server συγχωνεύει αντικείμενα: κάθε «νέο» αντικείμενο (roll, pending) γράφεται με ΟΛΑ τα πεδία του.
import { BOARD_SQUARES, squareOf } from '../data/modes/movieBoard.js';
import { applyDelta, logLine, isJailed } from './campaignEngine.js';
import { issueWarrant } from './movieGamesEngine.js';

const lastIndex = () => BOARD_SQUARES.length - 1;
const shuffle = (rng, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Τετράγωνα που λύνονται μόνα τους· τα υπόλοιπα περιμένουν το Tablet (σκηνή + «Επόμενη σειρά»).
export const AUTO_KINDS = ['start', 'points', 'loot', 'warrant', 'safe', 'double', 'skip', 'finish'];

export const boardOn = (cg) => !!cg?.board?.on;
export const turnPid = (cg) => {
  const b = cg?.board;
  if (!b?.on || !b.order?.length || b.allDone) return null;
  return b.order[((b.turn % b.order.length) + b.order.length) % b.order.length] || null;
};
export const rollDie = (rng = Math.random) => 1 + Math.floor(rng() * 6);

// 31.4.0 · ⚡ Power-ups του ταμπλό: 🛡️ Ασπίδα · 🎲 Διπλό ζάρι · 🦹 Κλοπή 2 πόντων.
// Σε κάθε ταμπλό μπαίνουν 3 power-ups σε τυχαία ήρεμα τετράγωνα· όποια πέσει εκεί το παίρνει στο κινητό της.
export const POWER_UPS = [
  { id: 'shield', icon: '🛡️', label: 'Ασπίδα', text: 'Το επόμενο τετράγωνο ποινής (Τροχός, Ένταλμα, Καρέκλα, Χάνεις σειρά) δεν σε πιάνει.' },
  { id: 'dice2', icon: '🎲', label: 'Διπλό ζάρι', text: 'Η επόμενη ζαριά σου ρίχνει δύο ζάρια.' },
  { id: 'steal2', icon: '🦹', label: 'Κλοπή 2 πόντων', text: 'Παίρνεις 2 πόντους από όποια διαλέξεις.' },
];
export const powerOf = (id) => POWER_UPS.find((x) => x.id === id) || null;
export const PU_SQUARE_KINDS = ['points', 'loot', 'safe'];
export const SHIELD_KINDS = ['wheel', 'warrant', 'chair', 'skip'];
function placePowerUps(rng) {
  const spots = shuffle(rng, BOARD_SQUARES.map((q, i) => (PU_SQUARE_KINDS.includes(q.kind) ? i : -1)).filter((i) => i > 0));
  return Object.fromEntries(POWER_UPS.map((x, k) => [String(spots[k % spots.length]), x.id]));
}
export const invOf = (cg, pid) => cg?.board?.inv?.[pid] || [];
// Χρήση από το κινητό. shield/dice2 οπλίζονται για την επόμενη κίνηση· steal2 εκτελείται αμέσως.
export function usePowerUp(cg, pid, use, target = null, now = Date.now()) {
  const b = cg?.board;
  const inv = invOf(cg, pid);
  const i = inv.indexOf(use);
  if (!b || i < 0) return { cg, line: '' };
  if (use === 'steal2' && (!target || target === pid || !cg.players?.[target])) return { cg, line: '' };
  const left = inv.filter((_, k) => k !== i);
  let out = { ...cg, board: { ...b, inv: { ...(b.inv || {}), [pid]: left } } };
  if (use === 'shield') out = { ...out, board: { ...out.board, shield: { ...(b.shield || {}), [pid]: true } } };
  if (use === 'dice2') out = { ...out, board: { ...out.board, dice2: { ...(b.dice2 || {}), [pid]: true } } };
  if (use === 'steal2') { out = applyDelta(out, target, { points: -2 }, { penalty: true }); out = applyDelta(out, pid, { points: 2 }, { undoable: false }); }
  const p = powerOf(use);
  return { cg: logLine(out, `⚡ ${p.icon} ${p.label}`, now), line: `⚡ ${p.icon} ${p.label}`, target };
}
export const hasDice2 = (cg, pid) => !!cg?.board?.dice2?.[pid];

export function boardStart(cg, players = [], { rng = Math.random, now = Date.now() } = {}) {
  const all = shuffle(rng, players.map((p) => p.id));
  const order = all.filter((id) => !isJailed(cg, id)); // 32.2.0 · ⛓️ όποια είναι φυλακή δεν ρίχνει ζάρι σε αυτή την πράξη
  const map = (v) => Object.fromEntries(order.map((id) => [id, v]));
  const inv = Object.fromEntries(order.map((id) => [id, [...((cg.pendingPu || {})[id] || [])]])); // 32.2.0 · 🎁 δώρο μέρας → power-ups
  return logLine({
    ...cg,
    boardMode: true,
    board: { on: true, order, turn: 0, pos: map(0), skip: map(false), done: map(false), extra: false, allDone: false, rolls: 0, at: now, roll: null, pending: null, pu: placePowerUps(rng), inv, shield: map(false), dice2: map(false) },
    pendingPu: Object.fromEntries(Object.keys(cg.pendingPu || {}).map((id) => [id, order.includes(id) ? [] : cg.pendingPu[id]])), // ο server συγχωνεύει: άδειο αντί για σβήσιμο
  }, '🎲 Ξεκίνησε το ταμπλό της ηπείρου', now);
}
export const boardStop = (cg) => (cg.board ? { ...cg, board: { ...cg.board, on: false, roll: null, pending: null } } : cg);
export const setBoardMode = (cg, on) => ({ ...cg, boardMode: !!on });

// Προχωρά τη σειρά: ίδια παίκτρια αν «ξαναρίχνει», αλλιώς η επόμενη που δεν τερμάτισε και δεν «χάνει σειρά».
function advance(board) {
  const b = { ...board, skip: { ...board.skip } };
  if (b.extra) return { ...b, extra: false };
  const n = b.order.length;
  if (!n || b.order.every((id) => b.done[id])) return { ...b, allDone: true };
  let t = b.turn;
  for (let guard = 0; guard < n * 3; guard += 1) {
    t += 1;
    const id = b.order[t % n];
    if (b.done[id]) continue;
    if (b.skip[id]) { b.skip[id] = false; continue; }
    return { ...b, turn: t };
  }
  return { ...b, turn: t };
}

// Ζαριά. Επιστρέφει { cg, ok, square }. Μόνο η παίκτρια που έχει σειρά, και μόνο όταν δεν εκκρεμεί τετράγωνο.
export function boardRoll(cg, pid, value, now = Date.now()) {
  const b = cg.board;
  if (!b?.on || b.pending || b.allDone || pid !== turnPid(cg) || (cg.status && cg.status !== 'active')) return { cg, ok: false, square: null };
  const two = !!b.dice2?.[pid]; // 31.4.0 · 🎲 Διπλό ζάρι: 2–12
  const v = Math.max(two ? 2 : 1, Math.min(two ? 12 : 6, Math.round(Number(value) || 1)));
  const from = b.pos[pid] || 0;
  const to = Math.min(lastIndex(), from + v);
  const real = squareOf(to);
  // 31.4.0 · 🛡️ Ασπίδα: το τετράγωνο ποινής γίνεται ασφαλές μία φορά
  const shielded = !!b.shield?.[pid] && SHIELD_KINDS.includes(real.kind);
  const sq = shielded ? { ...real, kind: 'safe', value: null } : real;
  const auto = AUTO_KINDS.includes(sq.kind);
  const puKey = String(to);
  const got = b.pu?.[puKey] || null; // 31.4.0 · power-up στο τετράγωνο
  let out = { ...cg, board: { ...b, pos: { ...b.pos, [pid]: to }, rolls: (b.rolls || 0) + 1,
    roll: { pid, value: v, from, to, kind: sq.kind, at: now, n: (b.rolls || 0) + 1, two, shielded, got },
    ...(two ? { dice2: { ...(b.dice2 || {}), [pid]: false } } : {}),
    ...(shielded ? { shield: { ...(b.shield || {}), [pid]: false } } : {}),
    ...(got ? { pu: { ...b.pu, [puKey]: null }, inv: { ...(b.inv || {}), [pid]: [...(b.inv?.[pid] || []), got] } } : {}) } };
  if (shielded) out = logLine(out, `🛡️ Η Ασπίδα την προστάτεψε από «${real.title}»`, now);
  if (got) out = logLine(out, `⚡ Power-up: ${powerOf(got)?.icon} ${powerOf(got)?.label}`, now);
  const num = Number(sq.value) || 0;
  if (sq.kind === 'points' && num) out = applyDelta(out, pid, { points: num }, { undoable: false });
  if (sq.kind === 'loot' && num) out = applyDelta(out, pid, { loot: num }, { undoable: false });
  if (sq.kind === 'warrant') out = issueWarrant(out, pid, now, 'Τετράγωνο «Ένταλμα» στο ταμπλό');
  if (sq.kind === 'finish') {
    if (num) out = applyDelta(out, pid, { points: num }, { undoable: false });
    out = { ...out, board: { ...out.board, done: { ...out.board.done, [pid]: true } } };
  }
  if (sq.kind === 'skip') out = { ...out, board: { ...out.board, skip: { ...out.board.skip, [pid]: true } } };
  if (sq.kind === 'double') out = { ...out, board: { ...out.board, extra: true } };
  if (auto) return { cg: { ...out, board: { ...advance(out.board), pending: null } }, ok: true, square: sq };
  return { cg: { ...out, board: { ...out.board, pending: { pid, index: to, kind: sq.kind, at: now, resolved: false } } }, ok: true, square: sq };
}

// Το Tablet τελείωσε τη σκηνή του τετραγώνου → επόμενη σειρά.
export function boardResolve(cg) {
  const b = cg.board;
  if (!b?.on) return cg;
  return { ...cg, board: { ...advance({ ...b, pending: null }), pending: null } };
}
// Παράκαμψη σειράς (απούσα παίκτρια, ΣΤΟΠ, PASS): χωρίς ζαριά.
export function boardPass(cg) {
  const b = cg.board;
  if (!b?.on) return cg;
  return { ...cg, board: { ...advance({ ...b, pending: null, extra: false }), pending: null } };
}
