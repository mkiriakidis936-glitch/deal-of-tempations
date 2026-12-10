// 31.0.0 · Mini-games, τρόπαια.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startMini, applyMini, throwFromSwipe, danceSeq, rewardOf } from '../src/lib/miniGames.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import * as E from '../src/lib/campaignEngine.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('31.0 · βελάκια: 3 ρίψεις → τέλος και πόντοι', () => {
  let cg = startMini({ players: {} }, 'darts', 'a', 1000);
  for (let n = 1; n <= 3; n += 1) cg = applyMovieAction(cg, { playerId: 'a', type: 'cg_mini', n, pts: 50, x: 0, y: 0 }, { players, now: 2000 + n }).cg;
  assert.equal(cg.mini.done, true);
  assert.equal(cg.mini.total, 150);
  assert.equal(rewardOf('darts', 150), 5);
});

test('31.0 · μόνο η παίκτρια του mini-game μετράει', () => {
  const cg = startMini({ players: {} }, 'bowling', 'a', 1000);
  assert.equal(applyMini(cg, 'b', { pts: 10 }).cg.mini.throws.length, 0);
});

test('31.0 · σύρσιμο → ρίψη μέσα στα όρια, ίδια σειρά βελών', () => {
  const t = throwFromSwipe('bowling', 0, 300, 160, () => 0.5);
  assert.ok(t.pts >= 0 && t.pts <= 10);
  assert.deepEqual(danceSeq(42), danceSeq(42));
});

test('31.0 · τρόπαια από το ημερολόγιο', () => {
  const cg = { players: {}, log: [{ text: '⛓️ Η Άννα δεμένη με σχοινί' }, { text: 'Η Άννα: γαργαλητό' }] };
  const titles = E.movieRecap(cg, players).awards.map((a) => a.title);
  assert.ok(titles.includes('Η Πιο Δεμένη'));
});
