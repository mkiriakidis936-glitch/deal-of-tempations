// 20.1.0 · Επιλογή κάρτας από το κινητό: η TV ανακατεύει κλειστές κάρτες, η παίκτρια διαλέγει από το κινητό, η TV γυρίζει τη διαλεγμένη.
import { openVote } from './campaignEngine.js';
import { cardOf } from '../data/modes/campaignContent.js';
import { onSetting } from './settingsBus.js'; // 25.0.0

let cfg = { enabled: false, count: 3 };
export function setCardPick(o) { cfg = { enabled: !!o?.enabled, count: [2, 3, 4, 5].includes(+o?.count) ? +o.count : 3 }; }
export const cardPickCfg = () => cfg;
export const cardPickOn = () => cfg.enabled;
export const SHUFFLE_MS = 2600;
export const FLIP_MS = 4200;

// Ανοίγει επιλογή: `pool` = κάρτες (ή ids) από τις οποίες μπαίνουν τυχαία `count` κλειστές.
export function offerCards(cg, pid, pool, { rng = Math.random, now = Date.now(), pid2 = '', prompt = '', count = cfg.count } = {}) {
  const ids = [...new Set(pool.map((c) => (typeof c === 'string' ? c : c.id)).filter(Boolean))];
  const options = [];
  while (ids.length && options.length < count) options.push(ids.splice(Math.floor(rng() * ids.length), 1)[0]);
  if (!pid || !options.length) return cg;
  return { ...cg, trial: null, card: null, cardReveal: null, cardPick: { pid, pid2, prompt, options, at: now } };
}
// Η παίκτρια διάλεξε τη θέση `index` (0..n-1). Η κάρτα μπαίνει όπως όταν τη στέλνει το Tablet.
export function pickCard(cg, index, now = Date.now()) {
  const p = cg.cardPick;
  const id = p?.options?.[index];
  const card = id && cardOf(id);
  if (!card || now - p.at < SHUFFLE_MS / 2) return cg;
  let out = { ...cg, cardPick: null, cardReveal: { id, index, options: p.options, pid: p.pid, at: now }, card: { id, pid: p.pid, pid2: p.pid2 || '', prompt: p.prompt || '', at: now } };
  if (card.vote && card.vote !== 'final' && card.vote !== 'risk') out = openVote(out, { kind: card.vote, q: card.title, cardId: id, pid: p.pid }, now);
  return out;
}
export const cancelPick = (cg) => (cg.cardPick ? { ...cg, cardPick: null } : cg);
export const revealing = (cg, now = Date.now()) => !!cg?.cardReveal && now - cg.cardReveal.at < FLIP_MS;

onSetting('cardPick', setCardPick); // 25.0.0
