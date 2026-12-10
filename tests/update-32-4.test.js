// 32.4.0 · Release 3.0 Beta 4: νέα mini-games · 🎉 όλες μαζί · 🃏 κάρτες-συλλογή.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as T from '../src/lib/teamGames.js';
import { MINI_GAMES, startMini, applyMini, startParty, applyParty, finishParty, beatScore, reactScore, memorySeq, rewardOf, BEAT_N } from '../src/lib/miniGames.js';
import { SERIES, SERIES_BONUS } from '../src/data/modes/collection.js';
import { TRIALS } from '../src/data/modes/campaignContent.js';
import { TEAM_TRIALS } from '../src/data/modes/teamTrials.js';
import { applyMovieAction } from '../src/lib/movieActions.js';

const P = ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase() }));
const base = () => ({ ...E.initCampaign(P, { format: 'quick', now: 0 }), status: 'active' });

test('32.4 · 8 · 4 νέα mini-games: Ρυθμός, Ζυγαριά, Μνήμη, Αντίδραση', () => {
  for (const id of ['beat', 'tilt', 'memory', 'react']) assert.ok(MINI_GAMES.find((g) => g.id === id), id);
  assert.equal(beatScore(Array(BEAT_N).fill(50)), 100); assert.equal(beatScore(Array(BEAT_N).fill(9999)), 0);
  assert.equal(reactScore(150), 100); assert.equal(reactScore(1000), 0);
  assert.equal(memorySeq(5).length, 10); assert.deepEqual(memorySeq(5), memorySeq(5));
  let cg = startMini(base(), 'react', 'a', 0);
  for (let n = 1; n <= 5; n += 1) cg = applyMovieAction(cg, { type: 'cg_mini', playerId: 'a', n, pts: 100, x: 0, y: 0, at: n }, { players: P, now: n }).cg;
  assert.equal(cg.mini.done, true); assert.equal(E.statsOf(cg, 'a').points, rewardOf('react', 500));
  const srv = readFileSync(new URL('../server/entities.js', import.meta.url), 'utf8');
  assert.match(srv, /action\.n <= 5/);
});

test('32.4 · 9 · όλες μαζί: ζωντανή κατάταξη, πόντοι από το σκορ και +1 στην 1η', () => {
  let cg = startParty(base(), 'beat', ['a', 'b', 'c'], 0);
  cg = applyMovieAction(cg, { type: 'cg_party', playerId: 'a', n: 1, pts: 90, x: 0, y: 0, at: 1 }, { players: P, now: 1 }).cg;
  cg = applyMovieAction(cg, { type: 'cg_party', playerId: 'b', n: 1, pts: 40, x: 0, y: 0, at: 2 }, { players: P, now: 2 }).cg;
  assert.equal(cg.party.done, false);
  cg = finishParty(cg, 3);
  assert.equal(cg.party.winner, 'a');
  assert.equal(E.statsOf(cg, 'a').points, rewardOf('beat', 90) + 1); assert.equal(E.statsOf(cg, 'b').points, rewardOf('beat', 40));
  let all = startParty(base(), 'tilt', ['a', 'b'], 0);
  all = applyParty(all, 'a', { pts: 10 }, 1).cg; all = applyParty(all, 'b', { pts: 70 }, 2).cg;
  assert.equal(all.party.done, true); assert.equal(all.party.winner, 'b');
});

test('32.4 · 2 · κάρτες-συλλογή: όλες οι δοκιμασίες ανήκουν σε σειρά· νίκη = κάρτα· ολόκληρη σειρά = μπόνους', () => {
  const ids = SERIES.flatMap((s) => s.cards);
  for (const t of TRIALS) assert.ok(ids.includes(t.id), t.id);
  for (const t of TEAM_TRIALS) assert.ok(ids.includes(t.id), t.id);
  assert.equal(new Set(ids).size, ids.length);
  let cg = base();
  const bare = SERIES.find((s) => s.id === 'bare');
  for (const id of bare.cards) cg = E.resolveTrial({ ...cg, trial: { id, pid: 'a', at: 1 } }, 'win');
  assert.deepEqual([...E.statsOf(cg, 'a').cards].sort(), [...bare.cards].sort());
  assert.ok(E.statsOf(cg, 'a').series.includes('bare')); assert.equal(cg.seriesDone.pid, 'a');
  const pts = E.statsOf(cg, 'a').points;
  const lose = E.resolveTrial({ ...cg, trial: { id: 'cuffs', pid: 'b', at: 2 } }, 'lose');
  assert.ok(!(E.statsOf(lose, 'b').cards || []).includes('cuffs'), 'μόνο με νίκη');
  assert.ok(pts >= SERIES_BONUS.points);
  let t = T.startTeamTrial(T.autoTeams(base(), ['a', 'b']), 'k1', ['a'], 0);
  t = T.finishTeamTrial(T.setTTRes(t, 'a', 'done'), 1);
  assert.ok(E.statsOf(t, 'a').cards.includes('k1'));
});
