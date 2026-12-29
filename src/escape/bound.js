// 27.2.0 · 🔐 Δεμένες στο Escape: κάθε παίκτρια ξεκινά με δεσίματα (στάσεις του Τροχού) και κάθε γρίφος
// που λύνει ξεκλειδώνει ένα. Λύνονται με τη σειρά Σώμα → Πόδια → Χέρια (πρώτα από την καρέκλα/τον καναπέ,
// μετά τα πόδια, τελευταία τα χέρια). Όποια μείνει δεμένη στο τέλος (ή, αν λυθούν όλες, η τελευταία) παίρνει Τροχό.
// Καθαρές συναρτήσεις: ίδιο αποτέλεσμα σε Tablet, server και κινητά.
import { WHEELS } from '../data/modes/movieGames.js';

export const BOUND_GROUPS = [
  { id: 'body', name: 'Σώμα', ids: ['w2_chair', 'w2_sofa', 'w2_bed', 'w4_chair_heels', 'w4_cuffs_sofa'] },
  { id: 'feet', name: 'Πόδια', ids: ['w2_feet', 'w2_feettoes', 'w4_cuffs_ankle', 'w4_crosslegged'] },
  { id: 'hands', name: 'Χέρια', ids: ['w2_cuffs', 'w4_cuffs_flipflops', 'w4_cuffs_arrest'] },
];
export const BOUND_DEFAULT = { on: false, per: 3, allowed: BOUND_GROUPS.flatMap((g) => g.ids), wheel: 4 };
const ITEMS = Object.fromEntries(WHEELS.flatMap((w) => w.items.map((i) => [i.id, i])));
export const poseTitle = (id) => ITEMS[id]?.title || id;
export const boundCfg = (def) => ({ ...BOUND_DEFAULT, ...(def?.bound || {}) });

// Η σειρά των ομάδων ανάλογα με το πόσα δεσίματα: 1 = Χέρια · 2 = Πόδια, Χέρια · 3 = Σώμα, Πόδια, Χέρια
const groupsFor = (per) => BOUND_GROUPS.slice(3 - Math.max(1, Math.min(3, Number(per) || 3)));

export function assignBound(teams, defs, rng = Math.random, now = Date.now()) {
  const players = {};
  for (const t of teams) {
    const c = boundCfg(defs[t.def] || Object.values(defs)[0]);
    if (!c.on) continue;
    for (const pid of t.pids) {
      const locks = [];
      for (const g of groupsFor(c.per)) {
        const pool = g.ids.filter((id) => c.allowed.includes(id) && ITEMS[id]);
        if (!pool.length) continue;
        const pose = pool[Math.floor(rng() * pool.length)];
        locks.push({ group: g.id, pose, open: false, by: null, at: null, done: false });
      }
      if (locks.length) players[pid] = { team: t.id, locks };
    }
  }
  return Object.keys(players).length ? { at: now, players, last: null, result: null } : null;
}

export const lockedCount = (b, pid) => (b?.players?.[pid]?.locks || []).filter((l) => !l.open).length;
const lastOpenAt = (b, pid) => Math.max(0, ...(b?.players?.[pid]?.locks || []).map((l) => l.at || 0));

// Γρίφος λύθηκε από pid: ξεκλειδώνει το επόμενο δέσιμο της ίδιας, αλλιώς της συμπαίκτριας με τα περισσότερα.
export function onSolve(b, team, pid, now = Date.now()) {
  if (!b || !team) return b;
  const mates = team.pids.filter((id) => b.players[id]);
  const target = lockedCount(b, pid) ? pid : [...mates].sort((x, y) => lockedCount(b, y) - lockedCount(b, x))[0];
  if (!target || !lockedCount(b, target)) return b;
  const P = b.players[target];
  const i = P.locks.findIndex((l) => !l.open);
  const locks = P.locks.map((l, j) => (j === i ? { ...l, open: true, by: pid, at: now } : l));
  return { ...b, players: { ...b.players, [target]: { ...P, locks } }, last: { pid: target, by: pid, pose: P.locks[i].pose, at: now } };
}

// Η διοργανώτρια τη έλυσε στ' αλήθεια (✓ Λύθηκε)
export function confirmLock(b, pid, i) {
  const P = b?.players?.[pid]; if (!P || !P.locks[i]?.open) return b;
  return { ...b, players: { ...b.players, [pid]: { ...P, locks: P.locks.map((l, j) => (j === i ? { ...l, done: true } : l)) } } };
}

// Αποτέλεσμα: όσες έμειναν δεμένες· αν λύθηκαν όλες, η τελευταία που λύθηκε.
export function boundLosers(b) {
  if (!b) return [];
  const ids = Object.keys(b.players);
  const still = ids.filter((id) => lockedCount(b, id) > 0).sort((x, y) => lockedCount(b, y) - lockedCount(b, x));
  if (still.length) return still;
  const last = [...ids].sort((x, y) => lastOpenAt(b, y) - lastOpenAt(b, x))[0];
  return last ? [last] : [];
}
