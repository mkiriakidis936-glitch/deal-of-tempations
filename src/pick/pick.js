// 27.3.0 · 🔐 Κρυφή Στάση: 20 κρυφές κάρτες· κάθε παίκτρια ανοίγει μία από το δικό της link
// και παίρνει τη στάση της κοπέλας στο κέντρο της φωτογραφίας. Κάθε κάρτα μία φορά.
import { WHEELS } from '../data/modes/movieGames.js';

// Η στάση στο κέντρο κάθε φωτογραφίας (κάρτα 1–20)
export const PICK_CENTER = ['w4_souvla', 'w4_xcross', 'w4_suspension', 'w4_foot_stocks', 'w4_mermaid', 'w4_frogtie', 'w4_barre_tiptoe', 'w4_ladder', 'w4_armsup_spreader', 'w2_tiptoe',
  'w4_hogtie_rug', 'w2_hogtie', 'w4_hogtie_sofa', 'w2_bed', 'w2_chair', 'w4_chair_heels', 'w2_sofa', 'w4_crosslegged', 'w2_feettoes', 'w4_cuffs_arrest'];
export const PICK_N = PICK_CENTER.length;
const ITEMS = Object.fromEntries(WHEELS.flatMap((w) => w.items.map((i) => [i.id, i])));
export const pickTitle = (n) => ITEMS[PICK_CENTER[n - 1]]?.title || `Κάρτα ${n}`;

export const startPick = (cg, now = Date.now()) => ({ ...cg, pick: { on: true, at: now, cards: {}, tied: {}, last: null } });
export const stopPick = (cg) => ({ ...cg, pick: cg.pick ? { ...cg.pick, on: false } : null });
export const cardOf = (p, pid) => Number(Object.keys(p?.cards || {}).find((n) => p.cards[n] === pid)) || 0;

export function choose(cg, pid, n, now = Date.now()) {
  const p = cg?.pick; n = Number(n);
  if (!p?.on || !pid || !(n >= 1 && n <= PICK_N) || p.cards[n] || cardOf(p, pid)) return { cg, ok: false };
  return { cg: { ...cg, pick: { ...p, cards: { ...p.cards, [n]: pid }, last: { pid, n, at: now } } }, ok: true };
}
export const markTied = (cg, pid, v = true) => (cg?.pick ? { ...cg, pick: { ...cg.pick, tied: { ...cg.pick.tied, [pid]: v } } } : cg);
