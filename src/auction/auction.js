// 27.4.0 · 🔨 Δημοπρασία στάσεων & ⏱ Ρεκόρ αντοχής (καθαρές συναρτήσεις: ίδιο αποτέλεσμα Tablet/server/κινητά)
import { WHEELS } from '../data/modes/movieGames.js';
import { applyDelta, statsOf } from '../lib/campaignEngine.js';

// Οι στάσεις δεσίματος του Τροχού (όλες)
export const TIE_POSES = ['w4_souvla', 'w4_xcross', 'w4_suspension', 'w4_foot_stocks', 'w4_mermaid', 'w4_frogtie', 'w4_barre_tiptoe', 'w4_ladder', 'w4_armsup_spreader', 'w2_tiptoe',
  'w4_hogtie_rug', 'w2_hogtie', 'w4_hogtie_sofa', 'w2_bed', 'w2_chair', 'w4_chair_heels', 'w2_sofa', 'w4_crosslegged', 'w2_feettoes', 'w4_cuffs_arrest',
  'w2_cuffs', 'w2_feet', 'w4_cuffs_ankle', 'w4_cuffs_sofa', 'w4_cuffs_flipflops', 'w3_tickle_tiptoe', 'w3_tickle_hogtie', 'w4_tickle_hogtie', 'w4_tickle_feather', 'w4_tickle_brush',
  'w4_tickle_group', 'w4_tickle_chair', 'w3_serve', 'w3_bounddance', 'w4_backtoback', 'w4_backtoback_floor', 'w4_cuffs_pair'];
const ITEMS = Object.fromEntries(WHEELS.flatMap((w) => w.items.map((i) => [i.id, i])));
export const poseName = (id) => ITEMS[id]?.title || id;

// ── 🔨 Δημοπρασία: 1 λεπτό, +2 tokens κάθε προσφορά, η νικήτρια δεν διαλέγει τον εαυτό της
export const AUC_MS = 60000;
export const AUC_STEP = 2;
export const startAuction = (cg, pose, now = Date.now()) => ({ ...cg, auc: { pose, at: now, until: now + AUC_MS, top: null, phase: 'bid', target: null } });
export const nextBid = (a) => (a?.top ? a.top.amt + AUC_STEP : AUC_STEP);
export function bid(cg, pid, now = Date.now()) {
  const a = cg?.auc;
  if (!a || a.phase !== 'bid' || now >= a.until || !cg.players?.[pid] || a.top?.pid === pid) return cg;
  const amt = nextBid(a);
  if ((statsOf(cg, pid).tokens || 0) < amt) return cg;
  return { ...cg, auc: { ...a, top: { pid, amt, at: now } } };
}
// Τέλος χρόνου: η νικήτρια πληρώνει και διαλέγει· χωρίς προσφορά → όλες −1 πόντο και στη Μαύρη λίστα
export function closeAuction(cg, now = Date.now()) {
  const a = cg?.auc;
  if (!a || a.phase !== 'bid') return cg;
  if (a.top) {
    const next = applyDelta(cg, a.top.pid, { tokens: -a.top.amt }, { exact: true, why: '🔨 Δημοπρασία' });
    const paid = (statsOf(cg, a.top.pid).tokens || 0) - (statsOf(next, a.top.pid).tokens || 0);
    return { ...next, auc: { ...a, phase: 'pick', closedAt: now, paid } };
  }
  let out = cg;
  const pids = Object.keys(cg.players || {});
  for (const pid of pids) out = applyDelta(out, pid, { points: -1 }, { penalty: true, exact: true, why: '🔨 Δημοπρασία χωρίς προσφορά' });
  const black = [...(cg.blackList || []).filter((x) => !pids.includes(x.pid)), ...pids.map((pid) => ({ pid, at: now }))];
  return { ...out, blackList: black, auc: { ...a, phase: 'none', closedAt: now } };
}
export function pickTarget(cg, pid, target, now = Date.now()) {
  const a = cg?.auc;
  if (!a || a.phase !== 'pick' || a.top?.pid !== pid || !target || target === pid || !cg.players?.[target]) return cg;
  return { ...cg, auc: { ...a, phase: 'done', target, pickedAt: now } };
}
// Ακύρωση από το Tablet: αν η νικήτρια είχε ήδη πληρώσει, παίρνει πίσω όσα έδωσε
export function cancelAuction(cg) {
  const a = cg?.auc;
  if (!a || !['bid', 'pick'].includes(a.phase)) return cg;
  const out = a.phase === 'pick' && a.paid > 0 ? applyDelta(cg, a.top.pid, { tokens: a.paid }, { exact: true, why: '🔨 Ακύρωση δημοπρασίας' }) : cg;
  return { ...out, auc: null };
}
export const offBlack = (cg, pid) => ({ ...cg, blackList: (cg.blackList || []).filter((x) => x.pid !== pid) });

// ── ⏱ Ρεκόρ αντοχής (μόνο για τη βραδιά)
export const TITLES = {
  w4_souvla: 'Βασίλισσα της Σούβλας', w4_xcross: 'Βασίλισσα του Σταυρού', w4_suspension: 'Βασίλισσα της Δοκού', w4_foot_stocks: 'Βασίλισσα του Ξύλου', w4_mermaid: 'Γοργόνα της Βραδιάς', w4_frogtie: 'Βασίλισσα του Frogtie',
  w4_barre_tiptoe: 'Πρίμα Μπαλαρίνα', w4_ladder: 'Βασίλισσα της Σκάλας', w4_armsup_spreader: 'Βασίλισσα του Spreader', w2_tiptoe: 'Βασίλισσα των Μυτών', w4_hogtie_rug: 'Βασίλισσα του Hogtie', w2_hogtie: 'Βασίλισσα του Hogtie',
  w4_hogtie_sofa: 'Βασίλισσα του Hogtie', w2_chair: 'Βασίλισσα της Καρέκλας', w4_chair_heels: 'Βασίλισσα της Καρέκλας', w2_sofa: 'Βασίλισσα του Καναπέ', w4_cuffs_sofa: 'Βασίλισσα του Καναπέ', w2_bed: 'Βασίλισσα του Κρεβατιού',
  w4_crosslegged: 'Βασίλισσα του Σταυροποδιού', w2_feettoes: 'Βασίλισσα των Δαχτύλων', w2_feet: 'Βασίλισσα των Δαχτύλων', w2_cuffs: 'Βασίλισσα των Χειροπέδων', w4_cuffs_ankle: 'Βασίλισσα των Χειροπέδων', w4_cuffs_flipflops: 'Βασίλισσα των Χειροπέδων',
  w4_cuffs_arrest: 'Η Σιδερένια', w3_tickle_tiptoe: 'Η Αγαργάλιστη', w3_tickle_hogtie: 'Η Αγαργάλιστη', w4_tickle_hogtie: 'Η Αγαργάλιστη', w4_tickle_feather: 'Η Αγαργάλιστη', w4_tickle_brush: 'Η Αγαργάλιστη', w4_tickle_group: 'Η Αγαργάλιστη', w4_tickle_chair: 'Η Αγαργάλιστη',
  w4_backtoback: 'Η Αχώριστη', w4_backtoback_floor: 'Η Αχώριστη', w4_cuffs_pair: 'Η Αχώριστη', w3_serve: 'Η Σερβιτόρα', w3_bounddance: 'Η Χορεύτρια',
};
export const startHold = (cg, pid, pose, now = Date.now()) => ({ ...cg, hold: { pid, pose, at: now, done: false, secs: 0, closed: false } });
export function stopHold(cg, now = Date.now()) {
  const h = cg?.hold;
  if (!h || h.done) return cg;
  const secs = Math.max(0, Math.round((now - h.at) / 1000));
  const rec = { ...(cg.holdRec || {}) };
  const best = rec[h.pose];
  const isRec = !best || secs > best.secs;
  if (isRec) rec[h.pose] = { pid: h.pid, secs };
  return { ...cg, hold: { ...h, done: true, secs, doneAt: now, isRec }, holdRec: rec };
}
export const quitHold = (cg, pid, now = Date.now()) => (cg?.hold && !cg.hold.done && cg.hold.pid === pid ? stopHold(cg, now) : cg);
export const closeHold = (cg) => (cg?.hold ? { ...cg, hold: { ...cg.hold, closed: true } } : cg);
export const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
