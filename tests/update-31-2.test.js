// 31.2.0 · Release 2.0 Beta 2: μονομαχία, STREAK, ξαφνικός θάνατος.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import { startMini, applyMini, startSudden, applySudden, SUDDEN_LEAD_MS } from '../src/lib/miniGames.js';
import { TRIALS } from '../src/data/modes/campaignContent.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('31.2 · μονομαχία: τελειώνει όταν παίξουν και οι δύο, πόντοι στη νικήτρια', () => {
  let cg = startMini(E.initCampaign(players, { format: 'quick' }), 'bowling', 'a', 1000, 'b');
  cg = applyMini(cg, 'a', { pts: 10 }, 2000).cg; cg = applyMini(cg, 'a', { pts: 9 }, 2001).cg;
  assert.equal(cg.mini.done, false);
  cg = applyMini(cg, 'b', { pts: 3 }, 2002).cg; cg = applyMini(cg, 'b', { pts: 2 }, 2003).cg;
  assert.equal(cg.mini.done, true);
  assert.deepEqual(cg.mini.winners, ['a']);
});

test('31.2 · STREAK: 3 νίκες → διπλοί πόντοι στην 4η', () => {
  const t = TRIALS.find((x) => x.win?.points > 0);
  let cg = E.initCampaign(players, { format: 'quick' });
  for (let i = 0; i < 3; i += 1) cg = E.resolveTrial({ ...cg, trial: { id: t.id, pid: 'a' } }, 'win');
  assert.equal(E.statsOf(cg, 'a').double, true);
  const before = E.statsOf(cg, 'a').points;
  cg = E.resolveTrial({ ...cg, trial: { id: t.id, pid: 'a' } }, 'win');
  assert.equal(E.statsOf(cg, 'a').points - before, t.win.points * 2);
  assert.equal(E.statsOf(cg, 'a').double, false);
});

test('31.2 · ξαφνικός θάνατος: η πρώτη σωστή κερδίζει, η λάθος βγαίνει', () => {
  let cg = startSudden(E.initCampaign(players, { format: 'quick' }), ['a', 'b'], 1000);
  const t = cg.sudden.target;
  cg = applySudden(cg, 'b', (t + 1) % 4, 1000 + SUDDEN_LEAD_MS + 10).cg;
  assert.ok(cg.sudden.out.includes('b'));
  cg = applySudden(cg, 'a', t, 1000 + SUDDEN_LEAD_MS + 20).cg;
  assert.equal(cg.sudden.winner, 'a');
});
