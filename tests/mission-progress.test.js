import test from 'node:test';
import assert from 'node:assert/strict';
import { missionProgress } from '../src/lib/partyExtras.js';

const make = (id, stats, extra = {}) => ({ players: { a: stats }, missions: { a: { id, done: null, base: { loot: 0, passes: 0, points: 0 }, ...extra } } });
const players = [{ id: 'a', name: 'A' }];
test('34.1 πρόοδος Μυστικού Στόχου', () => {
  assert.equal(missionProgress(make('loot3', { loot: 2 }), 'a', players).state, 'near');
  assert.equal(missionProgress(make('loot3', { loot: 5 }), 'a', players).label, '3/3 Λεία');
  assert.equal(missionProgress(make('nopass', { passes: 1 }), 'a', players).state, 'lost');
  assert.equal(missionProgress(make('loot3', { loot: 0 }, { done: true }), 'a', players).state, 'done');
});
