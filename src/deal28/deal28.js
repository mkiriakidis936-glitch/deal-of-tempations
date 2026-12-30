// 28.0.0 · 💼 ΚΛΑΣΙΚΟ DEAL
//  8 · Τι θα γινόταν αν συνέχιζες; — υποθετική συνέχεια μετά τη ΣΥΜΦΩΝΙΑ (χωρίς πόντους, αντικείμενα, Τροχούς, ανταμοιβές)
//  9 · Η απόφαση της παρέας — κρυφή ψήφος στα κινητά ως την πραγματική απόφαση, μετά αποτέλεσμα στην TV
// 10 · Βαλίτσες με φωτογραφίες — η φωτογραφία ακολουθεί το περιεχόμενο (όχι τον αριθμό της βαλίτσας)
import { DOND_BOXES, DOND_OFFERS, DOND_ROUNDS } from '../data/modes/movieGames.js';

// ---------- 10 · Οι 13 ετικέτες περιεχομένου (16 βαλίτσες) ----------
export const CASE_CONTENTS = [
  ['freedom', 'Ελευθερία + Δώρο', ['b1']],
  ['advantage', 'Απόλυτο πλεονέκτημα', ['b2']],
  ['p15', '+15 πόντοι', ['b3']],
  ['immunity', 'Ασυλία από τους Τροχούς', ['b4']],
  ['p5', '+5 πόντοι', ['b5']],
  ['loot2', '+2 λεία', ['b6']],
  ['token1', '+1 Μάρκα', ['b7']],
  ['p3', '+3 πόντοι', ['b8']],
  ['free', 'Ελεύθερη επιλογή', ['b9']],
  ['wheel1', 'Ποινή 1ου Τροχού', ['b10', 'b11']],
  ['wheel2', 'Ποινή 2ου Τροχού', ['b12', 'b13']],
  ['wheel3', 'Ποινή 3ου Τροχού', ['b14', 'b15']],
  ['m3', '−3 πόντοι', ['b16']],
];
const BY_VALUE = new Map(DOND_BOXES.map((b) => [b.value, CASE_CONTENTS.find((c) => c[2].includes(b.id))?.[0] || '']));
export const caseSlot = (key) => `deal_case_${key}`;
// Το περιεχόμενο μιας βαλίτσας: από την αξία της (μένει ίδια όταν ανακατεύονται ή αλλάζουν τα ονόματα).
export const contentOf = (box) => (box ? BY_VALUE.get(box.value) || '' : '');

// ---------- 9 · Η απόφαση της παρέας ----------
export const CROWD_MS = 10000;
export const isClassic = (d) => !d?.dp || (d.dp.type || 'classic') === 'classic';
// Οι ψήφοι της τρέχουσας/τελευταίας προσφοράς (polls.banker), χωρίς τη διαγωνιζόμενη.
export function crowdOf(d, polls = {}) {
  const pl = polls?.banker;
  if (!d || !pl || Number(pl.at) !== Number(d.offerAt)) return { votes: {}, deal: 0, nodeal: 0, total: 0 };
  const votes = Object.fromEntries(Object.entries(pl.votes || {}).filter(([pid, v]) => pid !== d.pid && ['deal', 'nodeal'].includes(v)));
  const deal = Object.values(votes).filter((v) => v === 'deal').length;
  const nodeal = Object.values(votes).filter((v) => v === 'nodeal').length;
  return { votes, deal, nodeal, total: deal + nodeal };
}
export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);
// Μετά την πραγματική απόφαση: 10″ στην TV.
export function crowdVisible(d, polls = {}, now = Date.now()) {
  if (!d || !isClassic(d) || !d.decision || !d.decidedAt || now - d.decidedAt > CROWD_MS) return false;
  return crowdOf(d, polls).total > 0;
}
export function crowdResult(d, polls = {}) {
  const c = crowdOf(d, polls);
  const crowd = c.deal > c.nodeal ? 'deal' : c.nodeal > c.deal ? 'nodeal' : 'tie';
  return { ...c, decision: d?.decision || null, crowd, agree: crowd === d?.decision, pctDeal: pct(c.deal, c.total), pctNo: pct(c.nodeal, c.total) };
}

// ---------- 8 · Υποθετική συνέχεια ----------
const offersOf = (d) => (Array.isArray(d?.dp?.offers) && d.dp.offers.length ? d.dp.offers : DOND_OFFERS);
export const canHypo = (d) => !!d && d.result?.kind === 'deal' && (!d.hypo || d.hypo.status === 'closed');
export function hypoStart(cg, now = Date.now()) {
  const d = cg?.dond;
  if (!canHypo(d)) return cg;
  const hypo = { at: now, round: (d.round || 0) + 1, openedInRound: 0, boxes: d.boxes.map((b) => ({ ...b })), offers: [], status: 'open', lastOpened: null, revealedAt: null, dealRound: (d.round || 0) + 1 };
  return { ...cg, dond: { ...d, hypo } };
}
const closedLeft = (h, myBox) => h.boxes.filter((b) => !b.open && b.no !== myBox).length;
// Ανοίγει βαλίτσα μόνο στην υποθετική συνέχεια (καμία αλλαγή σε πόντους, αντικείμενα, Τροχούς).
export function hypoOpen(cg, no, now = Date.now()) {
  const d = cg?.dond; const h = d?.hypo;
  if (!h || h.status !== 'open' || no === d.myBox) return cg;
  const box = h.boxes.find((b) => b.no === no);
  if (!box || box.open) return cg;
  const boxes = h.boxes.map((b) => (b.no === no ? { ...b, open: true } : b));
  const R = d.rounds || DOND_ROUNDS;
  const need = R[Math.min(h.round, R.length - 1)];
  const opened = h.openedInRound + 1;
  let next = { ...h, boxes, openedInRound: opened, lastOpened: { no, at: now } };
  const left = closedLeft(next, d.myBox);
  if (left === 0) next = { ...next, status: 'final' };
  else if (opened >= need) { // αυτόματη υποθετική προσφορά στο τέλος κάθε γύρου
    const list = offersOf(d);
    next = { ...next, offers: [...next.offers, { round: h.round + 1, text: String(list[h.round % list.length] || ''), at: now }], round: h.round + 1, openedInRound: 0 };
  }
  return { ...cg, dond: { ...d, hypo: next } };
}
export function hypoReveal(cg, now = Date.now()) {
  const d = cg?.dond; const h = d?.hypo;
  if (!h || h.status !== 'final') return cg;
  return { ...cg, dond: { ...d, hypo: { ...h, status: 'revealed', revealedAt: now, boxes: h.boxes.map((b) => ({ ...b, open: true })) } } };
}
export const hypoClose = (cg) => (cg?.dond?.hypo ? { ...cg, dond: { ...cg.dond, hypo: { ...cg.dond.hypo, status: 'closed' } } } : cg);
export const hypoOnTv = (d) => !!d?.hypo && d.hypo.status !== 'closed';
// Τελική σύγκριση: πραγματική απόφαση ↔ υποθετική εξέλιξη.
export function hypoCompare(d) {
  const h = d?.hypo;
  if (!h) return null;
  const mine = h.boxes.find((b) => b.no === d.myBox);
  return {
    real: { offer: d.result?.text || d.offer || '', round: h.dealRound },
    hypo: { box: mine?.label || '', kind: mine?.kind || '', offers: h.offers, rounds: Math.max(0, h.round - h.dealRound) },
  };
}
