// 34.0.0 · PDF #5 «Tournament Mode — Πρωτάθλημα»: προκριματικοί γύροι → ημιτελικοί → τελικός, ατομικοί ή ομαδικοί
// αγώνες, πίνακας πρωταθλήματος, κύπελλο νικήτριας και αυτόματη παρουσίαση στην TV.
// cg.tour = { id, at, kind:'solo'|'team', phase:'qual'|'semi'|'final'|'done', entrants:[id], matches:[{ id, phase, round, a, b, winner }],
//             table:{ [id]: { p, w, l, pts } }, last:{ type:'pairs'|'result'|'champion', mid }, champion, runnerUp }
// Οι συμμετέχουσες είναι παίκτριες (solo) ή ομάδες της βραδιάς (cg.teams · team). Ο αγώνας παίζεται στον χώρο· το Tablet γράφει τη νικήτρια.
import { logLine } from './campaignEngine.js';
import { teamsOf, teamName } from './teamGames.js';

export const TOUR_PHASES = { qual: 'ΠΡΟΚΡΙΜΑΤΙΚΑ', semi: 'ΗΜΙΤΕΛΙΚΟΙ', final: 'ΤΕΛΙΚΟΣ', done: 'ΣΤΕΨΗ ΠΡΩΤΑΘΛΗΤΡΙΑΣ' };
export const TOUR_WIN_PTS = 3;
export const TOUR_BYE_PTS = 1;
export const TOUR_TV_MS = 15000;
export const TOUR_CHAMP_MS = 30000;

const shuffle = (list, rng) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const emptyRow = () => ({ p: 0, w: 0, l: 0, pts: 0 });
const touch = (t, last, now) => ({ ...t, at: now, last });

export const tourOn = (cg) => !!cg?.tour?.id;
// Οι εικονικές παίζουν μόνο όταν είναι όλες εικονικές (Πρόβα).
export const tourEntrantsFor = (cg, players = [], kind = 'solo') => { if (kind === 'team') return teamsOf(cg).map((t) => `team:${t.id}`); const real = players.filter((p) => p && !p.bot); return (real.length ? real : players.filter(Boolean)).map((p) => p.id); };
export function tourName(cg, id, nameOf = (x) => x, emblems = {}) {
  if (String(id).startsWith('team:')) {
    const tid = String(id).slice(5);
    const t = teamsOf(cg).find((x) => x.id === tid);
    const emb = emblems?.[tid] || ''; // 34.0.0 · σύμβολα ομάδων από την Προσωποποίηση Βίλας
    return `${emb ? `${emb} ` : ''}${teamName(tid)}${t ? ` (${t.pids.map(nameOf).join(' · ')})` : ''}`;
  }
  return nameOf(id);
}
// Πίνακας: πόντοι, νίκες, λιγότερες ήττες, όνομα — σταθερή σειρά.
export function tourTable(cg) {
  const t = cg?.tour;
  if (!t) return [];
  return t.entrants.map((id) => ({ id, ...(t.table?.[id] || emptyRow()) }))
    .sort((a, b) => b.pts - a.pts || b.w - a.w || a.l - b.l || String(a.id).localeCompare(String(b.id)));
}
export const tourMatches = (cg, phase = cg?.tour?.phase) => (cg?.tour?.matches || []).filter((m) => m.phase === phase);
export const tourPhaseDone = (cg) => tourMatches(cg).every((m) => m.winner);

// Ζευγάρια ενός γύρου προκριματικών: προτιμά αντιπάλους που δεν έχουν ξανασυναντηθεί· μονός αριθμός → μία «ελεύθερη» (+1).
function qualRound(t, rng, now) {
  const round = Math.max(0, ...t.matches.filter((m) => m.phase === 'qual').map((m) => m.round)) + 1;
  const met = new Set(t.matches.map((m) => [m.a, m.b].sort().join('|')));
  let pool = shuffle(t.entrants, rng);
  const matches = [];
  const table = { ...t.table };
  if (pool.length % 2 === 1) {
    const byes = t.matches.filter((m) => m.bye).map((m) => m.a);
    const bye = pool.find((id) => !byes.includes(id)) || pool[0];
    pool = pool.filter((id) => id !== bye);
    matches.push({ id: `q${round}-bye`, phase: 'qual', round, a: bye, b: null, bye: true, winner: 'a' });
    table[bye] = { ...(table[bye] || emptyRow()), pts: (table[bye]?.pts || 0) + TOUR_BYE_PTS };
  }
  while (pool.length) {
    const a = pool.shift();
    const idx = Math.max(0, pool.findIndex((b) => !met.has([a, b].sort().join('|'))));
    const b = pool.splice(idx, 1)[0];
    matches.push({ id: `q${round}-${matches.length + 1}`, phase: 'qual', round, a, b, winner: null });
  }
  return touch({ ...t, phase: 'qual', matches: [...t.matches, ...matches], table }, { type: 'pairs' }, now);
}

export function tourStart(cg, players = [], { kind = 'solo', rng = Math.random, now = Date.now() } = {}) {
  const entrants = tourEntrantsFor(cg, players, kind);
  if (entrants.length < 2) return cg;
  const t0 = { id: `t${now}`, at: now, kind, phase: 'qual', entrants, matches: [], table: Object.fromEntries(entrants.map((id) => [id, emptyRow()])), last: null, champion: null, runnerUp: null };
  // Με 2 συμμετέχουσες πάμε κατευθείαν στον τελικό.
  const tour = entrants.length === 2
    ? touch({ ...t0, phase: 'final', matches: [{ id: 'f1', phase: 'final', round: 1, a: entrants[0], b: entrants[1], winner: null }] }, { type: 'pairs' }, now)
    : qualRound(t0, rng, now);
  return logLine({ ...cg, tour }, `🏆 Ξεκίνησε το Πρωτάθλημα (${kind === 'team' ? 'ομαδικό' : 'ατομικό'} · ${entrants.length} συμμετοχές)`, now);
}
export function tourNextQualRound(cg, { rng = Math.random, now = Date.now() } = {}) {
  const t = cg.tour;
  if (!t || t.phase !== 'qual' || !tourPhaseDone(cg)) return cg;
  return logLine({ ...cg, tour: qualRound(t, rng, now) }, '🏆 Νέος γύρος προκριματικών', now);
}

export function tourResult(cg, mid, side, now = Date.now()) {
  const t = cg.tour;
  const m = t?.matches.find((x) => x.id === mid);
  if (!m || m.bye || !['a', 'b'].includes(side)) return cg;
  const table = { ...t.table };
  // Αλλαγή αποτελέσματος: αναιρείται πρώτα το προηγούμενο (μόνο στα προκριματικά μετράει ο πίνακας).
  const apply = (s, sign) => {
    if (m.phase !== 'qual') return;
    const win = s === 'a' ? m.a : m.b; const lose = s === 'a' ? m.b : m.a;
    table[win] = { ...(table[win] || emptyRow()), p: (table[win]?.p || 0) + sign, w: (table[win]?.w || 0) + sign, pts: (table[win]?.pts || 0) + sign * TOUR_WIN_PTS };
    table[lose] = { ...(table[lose] || emptyRow()), p: (table[lose]?.p || 0) + sign, l: (table[lose]?.l || 0) + sign };
  };
  if (m.winner) apply(m.winner, -1);
  apply(side, 1);
  const matches = t.matches.map((x) => (x.id === mid ? { ...x, winner: side } : x));
  return { ...cg, tour: touch({ ...t, matches, table }, { type: 'result', mid }, now) };
}

// 34.0.0 · Σκορ αγώνα (π.χ. 2–0, 2–1 όπως στο ταμπλό του /tv2): +1/−1 ανά πλευρά. Η νικήτρια γράφεται με tourResult.
export function tourScore(cg, mid, side, d = 1, now = Date.now()) {
  const t = cg.tour;
  const m = t?.matches.find((x) => x.id === mid);
  if (!m || m.bye || !['a', 'b'].includes(side)) return cg;
  const key = side === 'a' ? 'sa' : 'sb';
  const matches = t.matches.map((x) => (x.id === mid ? { ...x, [key]: Math.max(0, (x[key] || 0) + d) } : x));
  return { ...cg, tour: { ...t, matches, at: now, last: { type: 'result', mid } } };
}

const winnerOf = (m) => (m.winner === 'a' ? m.a : m.winner === 'b' ? m.b : null);
const loserOf = (m) => (m.winner === 'a' ? m.b : m.winner === 'b' ? m.a : null);

// Επόμενη φάση: προκριματικά → ημιτελικοί (1η–4η, 2η–3η) ή τελικός αν είναι <4 · ημιτελικοί → τελικός · τελικός → στέψη.
export function tourAdvance(cg, now = Date.now()) {
  const t = cg.tour;
  if (!t || t.phase === 'done' || !tourPhaseDone(cg)) return cg;
  if (t.phase === 'qual') {
    const top = tourTable(cg).map((r) => r.id);
    if (top.length >= 4) {
      const matches = [{ id: 's1', phase: 'semi', round: 1, a: top[0], b: top[3], winner: null }, { id: 's2', phase: 'semi', round: 1, a: top[1], b: top[2], winner: null }];
      return logLine({ ...cg, tour: touch({ ...t, phase: 'semi', matches: [...t.matches, ...matches] }, { type: 'pairs' }, now) }, '🏆 Ημιτελικοί', now);
    }
    const matches = [{ id: 'f1', phase: 'final', round: 1, a: top[0], b: top[1], winner: null }];
    return logLine({ ...cg, tour: touch({ ...t, phase: 'final', matches: [...t.matches, ...matches] }, { type: 'pairs' }, now) }, '🏆 Τελικός', now);
  }
  if (t.phase === 'semi') {
    const semis = tourMatches(cg, 'semi');
    const matches = [{ id: 'f1', phase: 'final', round: 1, a: winnerOf(semis[0]), b: winnerOf(semis[1]), winner: null }];
    return logLine({ ...cg, tour: touch({ ...t, phase: 'final', matches: [...t.matches, ...matches] }, { type: 'pairs' }, now) }, '🏆 Τελικός', now);
  }
  const fin = tourMatches(cg, 'final')[0];
  return logLine({ ...cg, tour: touch({ ...t, phase: 'done', champion: winnerOf(fin), runnerUp: loserOf(fin) }, { type: 'champion' }, now) }, '🏆 Κύπελλο Πρωταθλήματος', now);
}

// Τελική σειρά για τη στέψη: πρωταθλήτρια, φιναλίστ, όσες έχασαν στους ημιτελικούς, μετά ο πίνακας.
export function tourStandings(cg) {
  const t = cg?.tour;
  if (!t) return [];
  const order = [t.champion, t.runnerUp, ...tourMatches(cg, 'semi').map(loserOf), ...tourTable(cg).map((r) => r.id)].filter(Boolean);
  return [...new Set(order)];
}
export const tourShow = (cg) => (cg?.tour?.at ? { ...cg.tour.last, at: cg.tour.at } : null);
export const tourVisible = (cg, now = Date.now()) => !!cg?.tour?.at && now - cg.tour.at < (cg.tour.last?.type === 'champion' ? TOUR_CHAMP_MS : TOUR_TV_MS);
export const tourReshow = (cg, now = Date.now()) => (cg.tour ? { ...cg, tour: touch(cg.tour, cg.tour.phase === 'done' ? { type: 'champion' } : { type: 'pairs' }, now) } : cg);
export const tourClose = (cg) => ({ ...cg, tour: null });
