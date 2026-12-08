// 21.0.0 · Κάρτες v21 — καθαρές συναρτήσεις (state.mg.cg.vcard). Το Tablet στέλνει/κλείνει·
// τα κινητά ψηφίζουν μόνο σε «Αντιστροφή Συμμαχιών» (ally) και «Διπλό Ρίσκο» (risk2) μέσω /poll.
import * as E from './campaignEngine.js';
import { v21CardOf } from '../data/modes/v21Cards.js';
import * as B from './bacheloretteEngine.js';

export const vcardActive = (cg) => !!cg?.vcard && !cg.vcard.outcome;
export const vcardVisible = (cg, now = Date.now()) => !!cg?.vcard && (!cg.vcard.outcome || now - cg.vcard.endedAt < 12_000);
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || '—';
const fxAll = (cg, roles, fx = []) => fx.reduce((acc, [r, d]) => (roles[r] ? E.applyDelta(acc, roles[r], d, { undoable: false }) : acc), cg);

// Πρόταση ρόλων για «auto».
export function autoRoles(card, cg, players = []) {
  const out = {};
  for (const [k, how] of Object.entries(card.auto || {})) {
    if (how === 'leader') out[k] = E.ranking(cg, players)[0]?.id || '';
    if (how === 'topLoot') out[k] = [...players].sort((a, b) => E.statsOf(cg, b.id).loot - E.statsOf(cg, a.id).loot)[0]?.id || '';
  }
  return out;
}

export function startCard(cg, id, roles = {}, players = [], now = Date.now(), scale = 1) {
  const card = v21CardOf(id);
  if (!card || vcardActive(cg)) return cg;
  const need = Object.entries(card.roles).filter(([, r]) => !r.optional).map(([k]) => k);
  if (need.some((k) => !roles[k])) return cg;
  const ids = Object.values(roles).filter(Boolean);
  if (new Set(ids).size !== ids.length) return cg;
  let out = card.onStart ? fxAll(cg, roles, card.onStart) : cg;
  if (card.bach) out = B.deckMark(out, id);
  if (card.halfLive) out = B.adjustLiveTime(out, 'half', now); // Twist «Χρόνος στη Μέση»
  if (card.mostWanted && roles[card.mostWanted]) out = { ...out, mostWanted: roles[card.mostWanted] };
  out = { ...out, vcard: { id, at: now, until: card.secs ? now + card.secs * 1000 * scale : null, roles: { ...roles }, outcome: null, risk: {} }, vcardsPlayed: [...(cg.vcardsPlayed || []), { id, act: cg.act || 0, at: now }].slice(-60) };
  return E.logLine(out, `🃏 ${card.title}`, now);
}
export function setCardRole(cg, key, pid) {
  const v = cg?.vcard;
  if (!v || v.outcome) return cg;
  return { ...cg, vcard: { ...v, roles: { ...v.roles, [key]: pid } } };
}
export const outcomeReady = (card, v, cg, oc) => (oc.needs || []).every((k) => v.roles[k]) && (!oc.needTokens || E.statsOf(cg, v.roles[oc.needTokens]).tokens >= 1);

// Τέλος κάρτας: πόντοι/Λεία/Tokens, συμμαχίες (από τα κινητά).
export function endCard(cg, outcomeId, players = [], polls = {}, now = Date.now()) {
  const v = cg?.vcard;
  const card = v21CardOf(v?.id);
  if (!v || v.outcome || !card) return cg;
  const oc = card.outcomes.find((o) => o.id === outcomeId);
  if (!oc || !outcomeReady(card, v, cg, oc)) return cg;
  let out = fxAll(cg, v.roles, oc.fx);
  if (oc.give) {
    const [from, delta, to] = oc.give;
    const k = Object.keys(delta)[0];
    // Bachelorette: τα Tokens δεν πέφτουν κάτω από 1, άρα δίνεται μόνο ό,τι περισσεύει.
    const n = Math.min(delta[k], (E.statsOf(out, v.roles[from])[k] || 0) - (card.bach && k === 'tokens' ? 1 : 0));
    if (n > 0 && v.roles[to]) out = E.applyDelta(E.applyDelta(out, v.roles[from], { [k]: -n }, { undoable: false }), v.roles[to], { [k]: n }, { undoable: false });
  }
  if (oc.shield && v.roles[oc.shield]) {
    const s = E.statsOf(out, v.roles[oc.shield]);
    out = { ...out, players: { ...out.players, [v.roles[oc.shield]]: { ...s, flags: { ...(s.flags || {}), shield: true } } } };
  }
  if (oc.allies) {
    // Οι παλιές συμμαχίες διαλύονται· η παλιά σύμμαχος γίνεται στόχος επόμενης επίθεσης.
    const votes = polls?.ally && Number(polls.ally.at) === Number(v.at) ? polls.ally.votes || {} : {};
    const prev = cg.allies || [];
    const prevOf = (pid) => prev.filter((x) => x.a === pid || x.b === pid).map((x) => (x.a === pid ? x.b : x.a));
    out = { ...out, allies: Object.entries(votes).map(([a, b]) => ({ a, b, at: now, why: 'Αντιστροφή Συμμαχιών' })), allyTargets: players.flatMap((p) => prevOf(p.id).map((t) => ({ pid: p.id, target: t, at: now }))) };
  }
  if (card.bach) {
    const r = (x) => v.roles[x];
    if (oc.double && r(oc.double)) { const s = E.statsOf(out, r(oc.double)); out = { ...out, players: { ...out.players, [r(oc.double)]: { ...s, flags: { ...(s.flags || {}), double: true } } } }; }
    if (oc.mission) out = B.addMission(out, 1);
    if (oc.swapLive) out = B.swapLivePlayer(out, r(oc.swapLive[0]), r(oc.swapLive[1]));
    if (oc.bachLive) out = B.resolveLive(out, oc.bachLive, { players, now });
    out = B.bookAdd(out, '🃏', `${card.name}: ${oc.label}${Object.values(v.roles).filter(Boolean).length ? ` — ${Object.values(v.roles).filter(Boolean).map((x) => nameIn(players, x)).join(', ')}` : ''}`, now, 'wanted');
  }
  const logTxt = oc.edge ? `${oc.label} · πλεονέκτημα για την επόμενη πράξη: ${nameIn(players, v.roles[oc.edge])}` : oc.label;
  out = { ...out, vcard: { ...v, outcome: oc.id, endedAt: now } };
  return E.logLine(out, `🃏 ${card.name}: ${logTxt}`, now);
}
// Ανατροπή 02 · ακάλυπτη λεία → κοινό έπαθλο · απονομή του κοινού επάθλου.
export function lootToPot(cg, pid) {
  const v = cg?.vcard;
  const n = E.statsOf(cg, pid).loot;
  if (!v || v.outcome || n <= 0) return cg;
  return { ...E.applyDelta(cg, pid, { loot: -n }, { undoable: false }), pot: (cg.pot || 0) + n, vcard: { ...v, potFrom: [...(v.potFrom || []), pid] } };
}
export function awardPot(cg, pid, players = [], now = Date.now()) {
  const n = cg?.pot || 0;
  if (!n || !pid) return cg;
  return E.logLine({ ...E.applyDelta(cg, pid, { loot: n }, { undoable: false }), pot: 0 }, `💰 Κοινό έπαθλο (${n} Λεία) στην ${nameIn(players, pid)}`, now);
}
// Ανατροπή 04 · αποτέλεσμα ανά συμμετέχουσα: νίκη = διπλάσια κέρδη (στην επόμενη αλλαγή πόντων/λείας), ήττα = −4.
export function riskResult(cg, pid, win, players = [], now = Date.now()) {
  const v = cg?.vcard;
  if (!v || v.outcome || v.risk?.[pid]) return cg;
  let out = cg;
  if (win) {
    const s = E.statsOf(out, pid);
    out = { ...out, players: { ...out.players, [pid]: { ...s, flags: { ...(s.flags || {}), double: true } } } };
  } else out = E.applyDelta(out, pid, { points: -4 }, { undoable: false });
  out = { ...out, vcard: { ...v, risk: { ...(v.risk || {}), [pid]: win ? 'win' : 'lose' } } };
  return E.logLine(out, `🎲 Διπλό Ρίσκο · ${nameIn(players, pid)}: ${win ? 'νίκη (διπλάσια κέρδη)' : 'ήττα (−4)'}`, now);
}
export const clearCard = (cg) => (cg?.vcard?.outcome ? { ...cg, vcard: null } : cg);
export const abortCard = (cg) => ({ ...cg, vcard: null });
