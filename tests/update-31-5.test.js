// 31.5.0 · Release 2.0 Beta 5: 🎭 Επιλογή χαρακτήρα — μόνο εμφάνιση.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { CLASSES } from '../src/data/modes/classes.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('31.5 · η παίκτρια διαλέγει χαρακτήρα από το κινητό· πόντοι και κατάσταση μένουν ίδια', () => {
  const cg0 = E.initCampaign(players, { format: 'quick' });
  const before = E.statsOf(cg0, 'a');
  const cg = applyMovieAction(cg0, { type: 'cg_class', playerId: 'a', value: 'ninja', at: 1 }, { players, now: 1 }).cg;
  const after = E.statsOf(cg, 'a');
  assert.equal(after.cls, 'ninja');
  assert.deepEqual({ ...after, cls: undefined }, { ...before, cls: undefined });
  assert.equal(applyMovieAction(cg, { type: 'cg_class', playerId: 'a', value: 'xxx', at: 2 }, { players, now: 2 }).cg.players.a.cls, 'ninja');
  assert.equal(CLASSES.length, 6);
});
