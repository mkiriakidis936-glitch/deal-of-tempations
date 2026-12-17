// 27.0.0 · Βήματα 5 + 10 + 8: ισοβαθμία, ζωντανή κατάταξη, αφίσα «ΚΑΤΑΖΗΤΕΙΤΑΙ».
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as X from '../src/lib/showExtras.js';
import { diffOrder } from '../src/lib/rankMoves.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }];
const base = () => E.initCampaign(players, { format: 'quick', now: 1 });

test('ισοβαθμία (7.0.0): Ζώνες → Λεία → Μονομαχία· τα ΠΑΣΟ δεν μετράνε', () => {
  let cg = base();
  cg = E.applyDelta(cg, 'a', { points: 5 }); cg = E.applyDelta(cg, 'b', { points: 5 });
  cg = E.addPass(cg, 'a');
  assert.deepEqual(E.topTie(cg, players).sort(), ['a', 'b']);
  cg = E.applyDelta(cg, 'a', { loot: 1 }); cg = E.applyDelta(cg, 'b', { points: 1 }); // ίσο σκορ 6–6, η Λεία κρίνει
  assert.equal(E.ranking(cg, players)[0].id, 'a');
});

test('πραγματική ισοπαλία → Μονομαχία, η νικήτρια της παίρνει τη στέψη', () => {
  let cg = base();
  cg = E.applyDelta(cg, 'a', { points: 4 }); cg = E.applyDelta(cg, 'b', { points: 4 });
  assert.deepEqual(E.topTie(cg, players, { final: true }).sort(), ['a', 'b']);
  assert.equal(E.finalWinner(cg, players), null);
  cg = X.startTieDuel(cg, players, { now: 10, rng: () => 0.1 });
  assert.equal(cg.duel.tie, true);
  cg = { ...cg, duel: { ...cg.duel, phase: 'reveal', winner: 'b', revealAt: 20 } };
  assert.equal(E.finalWinner(cg, players).id, 'b');
  assert.equal(X.withDuelWinner(E.ranking(cg, players, { final: true }), cg)[0].id, 'b');
});

test('μοναδική πρώτη: χωρίς Μονομαχία', () => {
  let cg = base();
  cg = E.applyDelta(cg, 'c', { points: 9 });
  assert.deepEqual(E.topTie(cg, players, { final: true }), []);
  assert.equal(E.finalWinner(cg, players).id, 'c');
});

test('ΠΑΣΟ μετριούνται (Skip)', () => {
  const cg = E.skipPenalty(base(), 'a');
  assert.equal(E.statsOf(cg, 'a').passes, 1);
});

test('ζωντανή κατάταξη: θέσεις και ΑΝΑΤΡΟΠΗ', () => {
  const r = diffOrder(['a', 'b', 'c'], ['c', 'a', 'b']);
  assert.deepEqual(r.moves, { c: 2, a: -1, b: -1 });
  assert.deepEqual(r.lead, { pid: 'c', prev: 'a' });
  assert.equal(diffOrder(['a', 'b'], ['a', 'b']).lead, null);
});

test('αφίσα ΚΑΤΑΖΗΤΕΙΤΑΙ όταν ανεβαίνει η Καταζητούμενη', () => {
  let cg = E.applyDelta(base(), 'b', { wanted: 1 });
  assert.equal(cg.wantedPoster.pid, 'b');
  assert.equal(cg.wantedPoster.level, 1);
  const at = cg.wantedPoster.at;
  cg = E.applyDelta(cg, 'b', { wanted: -1 });
  assert.equal(cg.wantedPoster.at, at); // όχι νέα αφίσα όταν πέφτει
});
