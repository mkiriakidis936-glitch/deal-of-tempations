import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initTower, step, allowed, noVote } from '../src/tower/core.js';

test('18.0.4 · Ελεύθερη πτώση: η πρώτη κάρτα χωρίς ψηφοφορία, η δεύτερη με ψηφοφορία', () => {
  let t = initTower([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 6, true);
  t = step(t, { type: 'draw', seq: t.seq, force: 'fall' }, 1, () => 0.1);
  assert.equal(t.phase, 'fall');
  t = step(t, { type: 'fall', seq: t.seq, floor: 'cab', player: 'b' }, 2, () => 0.1);
  t = step(t, { type: 'enter', seq: t.seq }, 3, () => 0.1);
  assert.equal(t.phase, 'card');
  assert.ok(noVote(t));
  assert.equal(allowed(t, { type: 'vote', seq: t.seq, value: 1 }, 'a'), false);
  assert.equal(step(t, { type: 'vote', seq: t.seq, value: 1 }, 4, Math.random, 'a'), t);
  t = step(t, { type: 'result', seq: t.seq, delta: 1 }, 5, () => 0.1);
  assert.equal(t.phase, 'card');
  assert.equal(noVote(t), false);
  assert.equal(allowed(t, { type: 'vote', seq: t.seq, value: 1 }, 'a'), true);
});
