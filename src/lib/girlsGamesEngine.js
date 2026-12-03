import { ggOf } from '../data/modes/girlsGames.js';

// 15.5.0 · Μηχανή των 4 Girls' Games ΜΕΣΑ στην Ταινία (cg.game = 'gg', κατάσταση στο cg.gg). Καθαρή λογική.
// Φάσεις κάρτας: 'card' (παρουσίαση/δοκιμασία) → 'vote' (ψήφοι από κινητά) → 'reveal' (αποτέλεσμα) → επόμενη.
// Οι πόντοι μένουν στο παιχνίδι (gg.scores) με δική του νικήτρια· δεν αλλάζουν την κατάταξη της Ταινίας.

export function ggStart(cg, gameId, { players = [], mode = 'full', round = 0, now = Date.now() } = {}) {
  const g = ggOf(gameId);
  if (!g) return cg;
  const order = players.map((p) => p.id);
  return {
    ...cg,
    game: 'gg',
    gg: { id: g.id, mode, round: mode === 'round' ? round : 0, card: 0, phase: 'card', performer: order[0] || null, order, ballots: {}, scores: Object.fromEntries(order.map((id) => [id, 0])), history: [], special: null, timer: null, at: now, finished: false, winner: null },
  };
}

export const ggCard = (gg) => ggOf(gg?.id)?.rounds?.[gg.round]?.cards?.[gg.card] || null;
export const ggRoundName = (gg) => ggOf(gg?.id)?.rounds?.[gg.round]?.name || '';

export const ggSetPerformer = (cg, pid) => (cg.gg ? { ...cg, gg: { ...cg.gg, performer: pid } } : cg);
export const ggTimer = (cg, secs, now = Date.now()) => (cg.gg ? { ...cg, gg: { ...cg.gg, timer: { at: now, until: now + secs * 1000 } } } : cg);
export const ggOpenVote = (cg) => (cg.gg ? { ...cg, gg: { ...cg.gg, phase: 'vote', ballots: {} } } : cg);
export const ggSpecial = (cg, special) => (cg.gg ? { ...cg, gg: { ...cg.gg, special } } : cg);

// Ψήφος από κινητό. value ανά παιχνίδι: glam {c,s,p} 0–5 · redgreen 'red'|'green' · truth κείμενο|'' (PASS) · gnc pid.
export function ggVote(cg, pid, value) {
  const gg = cg.gg;
  if (!gg || gg.phase !== 'vote' || !gg.order.includes(pid)) return cg;
  const g = ggOf(gg.id);
  if (g.vote === 'rate' && pid === gg.performer) return cg; // δεν βαθμολογεί τον εαυτό της
  if (g.vote === 'best' && value === pid) return cg;
  return { ...cg, gg: { ...gg, ballots: { ...gg.ballots, [pid]: value } } };
}

const clamp = (n, a, b) => Math.max(a, Math.min(b, Number(n) || 0));

// Υπολογισμός πόντων της κάρτας (PDF): επιστρέφει { [pid]: πόντοι } και κείμενο για την TV.
export function ggTally(gg) {
  const g = ggOf(gg.id);
  const b = gg.ballots || {};
  const out = {};
  let summary = '';
  if (g.vote === 'rate') {
    const list = Object.values(b);
    const avg = (k) => (list.length ? list.reduce((s, v) => s + clamp(v?.[k], 0, 5), 0) / list.length : 0);
    const pts = Math.round(avg('c')) + Math.round(avg('s')) + Math.round(avg('p'));
    if (gg.performer) out[gg.performer] = pts;
    summary = `Δημιουργικότητα ${avg('c').toFixed(1)} · Στυλ ${avg('s').toFixed(1)} · Παρουσίαση ${avg('p').toFixed(1)} → +${pts}`;
  } else if (g.vote === 'flag') {
    const red = Object.keys(b).filter((id) => b[id] === 'red');
    const green = Object.keys(b).filter((id) => b[id] === 'green');
    if (red.length === green.length) [...red, ...green].forEach((id) => { out[id] = 1; });
    else (red.length > green.length ? red : green).forEach((id) => { out[id] = 2; });
    summary = `🚩 ΚΟΚΚΙΝΟ ${red.length} · 🟢 ΠΡΑΣΙΝΟ ${green.length}`;
  } else if (g.vote === 'answer') {
    // Πιο δημοφιλής απάντηση (ίδιο κείμενο, χωρίς κεφαλαία/κενά): +1 σε όσες την έδωσαν
    const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const counts = {};
    Object.values(b).filter(Boolean).forEach((a) => { counts[norm(a)] = (counts[norm(a)] || 0) + 1; });
    const top = Object.entries(counts).sort((x, y) => y[1] - x[1])[0];
    if (top && top[1] > 1) Object.keys(b).filter((id) => norm(b[id]) === top[0]).forEach((id) => { out[id] = 1; });
    summary = `${Object.values(b).filter(Boolean).length} απαντήσεις${top && top[1] > 1 ? ` · πιο δημοφιλής: «${top[0]}»` : ''}`;
  } else if (g.vote === 'best') {
    const counts = {};
    Object.values(b).forEach((pid) => { if (pid) counts[pid] = (counts[pid] || 0) + 1; });
    const max = Math.max(0, ...Object.values(counts));
    if (max > 0) Object.keys(counts).filter((pid) => counts[pid] === max).forEach((pid) => { out[pid] = 1; });
    summary = max > 0 ? `Bonus ψηφοφορίας: ${Object.keys(out).length} παίκτρια(ες) +1` : 'Καμία ψήφος';
  }
  return { points: out, summary };
}

const addScores = (scores, pts, k = 1) => {
  const next = { ...scores };
  Object.entries(pts).forEach(([id, v]) => { next[id] = (next[id] || 0) + v * k; });
  return next;
};

export function ggReveal(cg, now = Date.now()) {
  const gg = cg.gg;
  if (!gg || gg.phase !== 'vote') return cg;
  const { points, summary } = ggTally(gg);
  const k = gg.special === 'double' ? 2 : 1;
  const card = ggCard(gg);
  return { ...cg, gg: { ...gg, phase: 'reveal', scores: addScores(gg.scores, points, k), lastPoints: points, lastSummary: summary, special: gg.special === 'double' ? null : gg.special, history: [...gg.history, { round: gg.round, card: gg.card, title: card?.title, points, summary, at: now }].slice(-40) } };
}

// Πόντοι από το Tablet (Ολοκλήρωση/Δημιουργικότητα/Παρουσίαση, πιο πειστική/πρωτότυπη, σωστή πρόβλεψη).
export function ggAward(cg, pid, pts) {
  const gg = cg.gg;
  if (!gg || !pid) return cg;
  return { ...cg, gg: { ...gg, scores: addScores(gg.scores, { [pid]: Number(pts) || 0 }) } };
}

// Επόμενη κάρτα/γύρος· στο τέλος: νικήτρια (ισοπαλία → tie, για έξτρα δοκιμασία).
export function ggNext(cg) {
  const gg = cg.gg;
  if (!gg) return cg;
  const g = ggOf(gg.id);
  let { round, card } = gg;
  card += 1;
  if (card >= g.rounds[round].cards.length) { card = 0; round += 1; }
  const done = gg.mode === 'round' ? round !== gg.round : round >= g.rounds.length; // «μεμονωμένος γύρος» τελειώνει στις 4 κάρτες
  if (done) return ggFinish(cg);
  const idx = gg.order.indexOf(gg.performer);
  return { ...cg, gg: { ...gg, round, card, phase: 'card', ballots: {}, timer: null, stolen: null, special: gg.special === 'steal' ? null : gg.special, performer: gg.order[(idx + 1) % gg.order.length] || gg.performer } };
}

export function ggFinish(cg) {
  const gg = cg.gg;
  if (!gg) return cg;
  const max = Math.max(...Object.values(gg.scores), 0);
  const top = Object.keys(gg.scores).filter((id) => gg.scores[id] === max);
  return { ...cg, gg: { ...gg, phase: 'end', finished: true, winner: top.length === 1 ? top[0] : null, tie: top.length > 1 ? top : null } };
}

export const ggRanking = (gg) => Object.entries(gg?.scores || {}).sort((a, b) => b[1] - a[1]);

// ---------- 15.7.0 · Steal a Point (Girls' Night Challenge) ----------
// «Κέρδισε 1 πόντο από παίκτρια που επιλέγεις, μόνο αν κερδίσεις τη δοκιμασία»: ισχύει μόνο με τη ειδική κάρτα
// ενεργή, στην αποκάλυψη, όταν υπάρχει ΜΙΑ νικήτρια της κάρτας. Μία φορά (μετά η κάρτα καταναλώνεται).
export function ggStealWinner(gg) {
  if (!gg || gg.special !== 'steal' || gg.phase !== 'reveal') return null;
  const pts = gg.lastPoints || {};
  const max = Math.max(0, ...Object.values(pts));
  const top = Object.keys(pts).filter((id) => pts[id] === max && max > 0);
  return top.length === 1 ? top[0] : null;
}
export function ggSteal(cg, fromPid) {
  const gg = cg.gg;
  const winner = ggStealWinner(gg);
  if (!winner || !fromPid || fromPid === winner) return cg;
  const scores = { ...gg.scores, [winner]: (gg.scores[winner] || 0) + 1, [fromPid]: Math.max(0, (gg.scores[fromPid] || 0) - 1) };
  return { ...cg, gg: { ...gg, scores, special: null, stolen: { winner, from: fromPid } } };
}
// Αυτόματη επιλογή (πρόβα): από την πρώτη της κατάταξης που δεν είναι η νικήτρια.
export const ggStealTarget = (gg) => { const w = ggStealWinner(gg); return w ? ggRanking(gg).map(([id]) => id).find((id) => id !== w) || null : null; };

// ---------- 15.7.0 · Τι ψηφίζει μια εικονική παίκτρια (πρόβα & «ψεύτικα κινητά» του Admin) ----------
export function ggBotBallot(gg, pid, rnd = Math.random) {
  const g = ggOf(gg?.id);
  if (!g || gg.phase !== 'vote' || !gg.order.includes(pid) || gg.ballots?.[pid] != null) return undefined;
  if (g.vote === 'rate' && pid === gg.performer) return undefined;
  const r = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  if (g.vote === 'rate') return { c: r(2, 5), s: r(2, 5), p: r(2, 5) };
  if (g.vote === 'flag') return rnd() < 0.5 ? 'red' : 'green';
  if (g.vote === 'answer') return rnd() < 0.15 ? '' : ['Ειλικρίνεια', 'Χιούμορ', 'Σεβασμός', 'Συνέπεια'][r(0, 3)];
  const others = gg.order.filter((id) => id !== pid);
  return others[r(0, others.length - 1)];
}
