// 28.0.0 · 🃏 DIGITAL TABLE · 4 · Αντικείμενα που μεταφέρει η διοργανώτρια με το δάχτυλο: από το τραπέζι στην παίκτρια
// και ξανά πίσω. Κάθε αντικείμενο κάνει ό,τι κάνει ήδη στο παιχνίδι. Η μεταφορά φαίνεται στην TV και στο κινητό της.
import * as E from '../lib/campaignEngine.js';
import { MIN_TOKENS } from '../data/modes/campaignContent.js';
import { dondStart } from '../lib/movieGamesEngine.js';
import { titleBuy } from './titles.js';

export const OBJECTS = [
  ['key', '🔑', 'Κλειδί', 'Λύνεται από όλα τα δεσίματα'],
  ['token', '🪙', 'Μάρκα', '+1 Μάρκα'],
  ['loot', '💰', 'Λεία', '+1 Λεία'],
  ['card', '🎴', 'Κάρτα', 'Μοιράζεται κάρτα'],
  ['case', '💼', 'Βαλίτσα', 'Ξεκινά DEAL για αυτήν'],
  ['perk', '⭐', 'Προσωπικό προνόμιο', 'Προνόμιο MVP'],
  ['title', '🏠', 'Τίτλος ιδιοκτησίας', 'Ιδιοκτησία στη Μονόπολη'],
];
export const objectOf = (k) => OBJECTS.find((o) => o[0] === k) || null;
export const TABLE_MOVE_MS = 4000;
const tied = (st) => ['hands', 'feet'].some((k) => st?.[k] && st[k] !== 'free') || !!st?.mask;
// Επιτρέπεται η ενέργεια; (to = προς την παίκτρια · back = πίσω στο τραπέζι)
export function canMove(cg, kind, pid, dir = 'to', extra = {}) {
  const s = E.statsOf(cg, pid);
  if (!cg?.players?.[pid]) return false;
  if (dir === 'back') {
    if (kind === 'token') return s.tokens > MIN_TOKENS; // καμία δεν πέφτει κάτω από 1
    if (kind === 'loot') return s.loot > 0;
    if (kind === 'perk') return !!s.flags?.mvpPerk;
    if (kind === 'title') return !!extra.cont && cg.mono?.owner?.[extra.cont] === pid;
    return false;
  }
  if (kind === 'key') return tied(s.state);
  if (kind === 'token' || kind === 'loot' || kind === 'card') return true;
  if (kind === 'case') return !cg.dond || ['won', 'lost'].includes(cg.dond.status);
  if (kind === 'perk') return E.MVP_PERKS.some((p) => p.id === extra.perk);
  if (kind === 'title') return !!cg.mono && !!extra.cont && cg.mono.owner?.[extra.cont] !== pid;
  return false;
}
export function moveObject(cg, kind, pid, dir = 'to', extra = {}, now = Date.now()) {
  if (!canMove(cg, kind, pid, dir, extra)) return cg;
  let out = cg;
  const back = dir === 'back';
  if (kind === 'key') out = E.releaseAll(out, pid);
  if (kind === 'token') out = E.applyDelta(out, pid, { tokens: back ? -1 : 1 }, { undoable: false });
  if (kind === 'loot') out = E.applyDelta(out, pid, { loot: back ? -1 : 1 }, { undoable: false });
  if (kind === 'case') out = dondStart(out, pid, pid, { now });
  if (kind === 'perk') { const s = E.statsOf(out, pid); out = { ...out, players: { ...out.players, [pid]: { ...s, flags: { ...(s.flags || {}), mvpPerk: back ? '' : extra.perk } } } }; }
  if (kind === 'title') {
    const owner = { ...(out.mono.owner || {}) };
    if (back) delete owner[extra.cont]; else owner[extra.cont] = pid;
    out = { ...out, mono: back ? { ...out.mono, owner } : titleBuy({ ...out.mono, owner }, extra.cont, pid, now) };
  }
  const o = objectOf(kind);
  return E.logLine({ ...out, tmove: { kind, pid, dir, extra, at: now } }, `${o[1]} ${o[2]} ${back ? '← πίσω στο τραπέζι' : '→ παίκτρια'}`, now);
}
export const moveVisible = (cg, now = Date.now()) => !!cg?.tmove && now - cg.tmove.at < TABLE_MOVE_MS;
