import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldCapture, summarizeState, pruneList, REWIND_EVERY_MS, REWIND_KEEP } from '../server/rewindCore.js';

test('14.0.0 · στιγμιότυπο: πρώτη φορά αμέσως, μετά κάθε 5′', () => {
  assert.equal(shouldCapture(0, 1000), true);
  assert.equal(shouldCapture(1000, 1000 + REWIND_EVERY_MS - 1), false);
  assert.equal(shouldCapture(1000, 1000 + REWIND_EVERY_MS), true);
});

test('14.0.0 · περιγραφή σημείου: mode, πράξη, παίκτριες, πρώτη', () => {
  const s = { mode: 'deal_movie', players: [{ id: 'a', name: 'Μαρία' }, { id: 'b', name: 'Ελένη' }], mg: { cg: { act: 2 }, score: { a: 3, b: 9 } } };
  assert.deepEqual(summarizeState(s), { mode: 'deal_movie', phase: 'Πράξη 3', players: 2, leader: 'Ελένη (9)' });
  assert.deepEqual(summarizeState(null), { mode: '', phase: '', players: 0, leader: '' });
  assert.equal(summarizeState({ mg: { cg: { status: 'finale' } } }).phase, 'Φινάλε');
});

test('14.0.0 · κρατά τα τελευταία 12 αυτόματα και τα τελευταία 5 «πριν από επαναφορά»', () => {
  const list = [];
  for (let i = 0; i < 20; i += 1) list.push({ id: `a${i}`, created: i, kind: 'auto' });
  for (let i = 0; i < 7; i += 1) list.push({ id: `m${i}`, created: 100 + i, kind: 'before-restore' });
  const drop = pruneList(list);
  assert.equal(drop.length, 20 - REWIND_KEEP + 2);
  assert.ok(drop.includes('a0') && !drop.includes('a19') && drop.includes('m0') && !drop.includes('m6'));
});
