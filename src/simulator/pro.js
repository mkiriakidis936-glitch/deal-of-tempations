// 19.0.0 · SIMULATOR PRO · μαζικοί έλεγχοι, σύγκριση εκβάσεων και αναπαραγωγή σφάλματος.
// Τρέχει τους πραγματικούς μηχανισμούς χωρίς να σχεδιάζει τις 16 οθόνες (η οπτική επιβεβαίωση γίνεται χωριστά).
import { begin, plan, final } from './engine.js';
import { ranking } from '../lib/campaignEngine.js';
import { coverageReport } from '../lib/rehearsalCoverage.js';
import { byId } from '../tower/core.js';
import { writeFindings, readFindings } from '../intel/audit.js';

export const VERSION = '19.0.0';
const pause = () => new Promise((r) => setTimeout(r, 0));

export function runOnce({ kind, count = 5, seed = 1, result = 'win', behaviors = {}, rides = 6, game }) {
  const t = Date.now();
  const s = begin(kind, count, 1700000000000, game, rides);
  const rows = plan(s, result, seed, { behaviors, partial: true });
  const last = rows.at(-1).s;
  const issues = [];
  if (rows.stopped) issues.push('Σταμάτησε στο «' + rows.stopped + '»');
  if (last.cg) {
    const r = ranking(last.cg, last.players, { final: true });
    if (r.some((p) => !Number.isFinite(p.score))) issues.push('Μη αριθμητική βαθμολογία');
    if (last.cg.trial && !last.cg.trial.done && last.cg.trial.until && final(last)) issues.push('Χρονόμετρο ενεργό μετά το τέλος');
  }
  if (last.tower && Object.values(last.tower.chips || {}).some((n) => !Number.isInteger(n) || n < 0)) issues.push('Μάρκες εκτός ορίων');
  const cover = last.cg ? coverageReport(last.cg) : null;
  return {
    version: VERSION, kind, count, seed, result, behaviors, rides, ok: !issues.length, issues, steps: rows.length, ms: Date.now() - t,
    stoppedAt: rows.stopped || '', finished: !rows.stopped,
    cards: last.tower ? [...new Set(last.tower.used || [])] : [],
    trials: cover ? { done: cover.extraTrials.done.length, total: cover.extraTrials.done.length + cover.extraTrials.missing.length } : null,
    route: rows.filter((r) => /^Πράξη \d+/.test(r.label)).map((r) => r.label.split(' · ')[0]).filter((x, i, a) => a[i - 1] !== x).join(' → '),
    top: last.cg ? ranking(last.cg, last.players, { final: true }).slice(0, 3).map((p) => p.name + ' ' + p.score) : last.tower ? Object.entries(last.tower.chips).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => (last.players.find((p) => p.id === id)?.name || id) + ' ' + n) : [],
  };
}

// 2.12 · N παρτίδες ή επανάληψη μέχρι να εμφανιστεί πρόβλημα.
export async function runBatch({ kind, count, n = 10, result = 'mixed', behaviors = {}, untilFail = false, rides, game, onProgress, stop }) {
  const out = [];
  const max = untilFail ? 500 : n;
  for (let i = 0; i < max; i++) {
    if (stop?.()) break;
    const res = result === 'mixed' ? ['win', 'loss', 'tie'][i % 3] : result;
    let r;
    try { r = runOnce({ kind, count, seed: i + 1, result: res, behaviors, rides, game }); }
    catch (e) { r = { version: VERSION, kind, count, seed: i + 1, result: res, behaviors, rides, ok: false, issues: [String(e.message || e)], steps: 0, cards: [], stoppedAt: String(e.message || e), finished: false, top: [], route: '' }; }
    out.push(r);
    onProgress?.(i + 1, max, r);
    if (i % 2 === 0) await pause();
    if (untilFail && !r.ok) break;
  }
  return out;
}

// 2.14 · Αναφορά Simulator.
export function batchReport(runs = []) {
  const towerCards = new Set(runs.flatMap((r) => r.cards || []));
  const trials = runs.filter((r) => r.trials);
  const routes = new Set(runs.map((r) => r.route).filter(Boolean));
  return {
    completed: runs.filter((r) => r.finished).length,
    stopped: runs.filter((r) => !r.finished).length,
    withIssues: runs.filter((r) => !r.ok).length,
    towerCover: runs.some((r) => r.cards?.length) ? Math.round((towerCards.size / Object.keys(byId).length) * 100) : null,
    trialCover: trials.length ? Math.round((Math.max(...trials.map((r) => r.trials.done)) / Math.max(1, trials[0].trials.total)) * 100) : null,
    routes: routes.size,
    failures: runs.filter((r) => !r.ok),
  };
}

// 2.13 · Τα σφάλματα πάνε στο Content Intelligence (Κέντρο προβλημάτων) με ό,τι χρειάζεται για αναπαραγωγή.
export function recordFailures(runs, label) {
  const old = readFindings();
  const fresh = runs.filter((r) => !r.ok).map((r) => ({
    at: Date.now(), text: `${label} · ${r.issues.join(' · ')}`, detail: `seed ${r.seed} · ${r.count} παίκτριες · ${r.result}${Object.keys(r.behaviors || {}).length ? ' · συμπεριφορές' : ''}`,
    run: { kind: r.kind, players: r.count, seed: r.seed, result: r.result, behaviors: r.behaviors, rides: r.rides, version: r.version, stoppedAt: r.stoppedAt },
  }));
  const key = (f) => f.run.kind + '|' + f.run.seed + '|' + f.run.result + '|' + JSON.stringify(f.run.behaviors || {});
  const seen = new Set(fresh.map(key));
  writeFindings([...fresh, ...old.filter((f) => !seen.has(key(f)))]);
  return fresh.length;
}
export function clearFindings() { writeFindings([]); }

// 2.8 · Ίδια παρτίδα με όλες τις προβλεπόμενες εκβάσεις, για σύγκριση.
export function compareOutcomes({ kind, count, seed = 1, behaviors = {}, rides, game }) {
  return ['win', 'loss', 'tie'].map((result) => {
    try { return runOnce({ kind, count, seed, result, behaviors, rides, game }); }
    catch (e) { return { result, ok: false, issues: [String(e.message || e)], steps: 0, top: [], route: '', cards: [] }; }
  });
}

// 2.2 · Προσωπική διάταξη οθονών (αποθηκεύεται σε αυτόν τον browser).
const LAYOUT_KEY = 'dot.simulator.layout.19';
export function saveLayout(layout) { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch { /* χωρίς storage */ } }
export function loadLayout() { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); } catch { return null; } }
