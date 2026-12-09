// 27.0.0 · Βήματα 6 + 7 + 11: Μυστικός Στόχος, Μάχη Κινητών, Τελικός Εχθρός.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as PX from '../src/lib/partyExtras.js';
import { applyMovieAction } from '../src/lib/movieActions.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }, { id: 'd', name: 'Δήμητρα' }];
const base = () => E.initCampaign(players, { format: 'quick', now: 1 });
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('Μυστικός Στόχος: ένας ανά παίκτρια, αυτόματος έλεγχος, +3 στην αποκάλυψη', () => {
  let cg = PX.dealMissions(base(), players, { rng: seq(0.1, 0.5, 0.9, 0.3) });
  assert.equal(Object.keys(cg.missions).length, 4);
  cg = { ...cg, missions: { ...cg.missions, a: { ...cg.missions.a, id: 'loot3', done: null, base: { loot: 0 } } } };
  assert.equal(PX.missionDone(cg, 'a', players), false);
  cg = E.applyDelta(cg, 'a', { loot: 3 });
  assert.equal(PX.missionDone(cg, 'a', players), true);
  const before = E.statsOf(cg, 'a').bonus || 0;
  cg = PX.revealMissions(cg, players, 100);
  assert.equal((E.statsOf(cg, 'a').bonus || 0) - before, PX.MISSION_BONUS);
  assert.equal(PX.revealMissions(cg, players, 200), cg); // μία φορά
});

test('Μάχη Κινητών: ένα αποτέλεσμα ανά κινητό, βραβεία 3/2/1', () => {
  let cg = PX.battleStart(base(), 'tap', players, { now: 0 });
  cg = applyMovieAction(cg, { playerId: 'a', type: 'cg_battle', value: 50 }, { players, now: 1 }).cg;
  cg = applyMovieAction(cg, { playerId: 'b', type: 'cg_battle', value: 70 }, { players, now: 1 }).cg;
  cg = applyMovieAction(cg, { playerId: 'b', type: 'cg_battle', value: 999 }, { players, now: 1 }).cg; // δεύτερη φορά: αγνοείται
  cg = applyMovieAction(cg, { playerId: 'c', type: 'cg_battle', value: 10 }, { players, now: 1 }).cg;
  assert.equal(cg.battle.results.b, 70);
  cg = PX.battleFinish(cg, players, 20_000);
  assert.deepEqual(cg.battle.rank.map((r) => r.pid), ['b', 'a', 'c']);
  assert.equal(E.statsOf(cg, 'b').points, 3);
  assert.equal(E.statsOf(cg, 'c').points, 1);
});

test('Μάχη Κινητών (αντίδραση): όποια πατήσει νωρίς δεν κερδίζει', () => {
  let cg = PX.battleStart(base(), 'react', players, { now: 0, rng: () => 0.5 });
  cg = PX.battleResult(cg, 'a', -1);
  cg = PX.battleResult(cg, 'b', 300);
  cg = PX.battleFinish(cg, players, 30_000);
  assert.equal(cg.battle.rank[0].pid, 'b');
  assert.equal(E.statsOf(cg, 'a').points, 0);
});

test('Τελικός Εχθρός: συγχρονισμός = μεγαλύτερη ζημιά, νίκη = όλες +2', () => {
  let cg = PX.bossStart(base(), players, 0);
  const t = cg.boss.startAt + 100;
  cg = PX.bossHit(cg, 'a', 10, players, t);
  const solo = cg.boss.max - cg.boss.hp;
  cg = PX.bossHit(cg, 'b', 10, players, t);
  const second = cg.boss.max - cg.boss.hp - solo;
  assert.ok(second > 10, 'η 2η στο ίδιο παράθυρο χτυπά πιο δυνατά');
  for (let i = 0; i < 40 && !cg.boss.doneAt; i += 1) for (const p of players) cg = PX.bossHit(cg, p.id, 40, players, t + i * 10);
  assert.equal(cg.boss.won, true);
  for (const p of players) assert.equal(E.statsOf(cg, p.id).points, PX.BOSS_WIN.points);
});

test('Τελικός Εχθρός: αν χτυπούν λίγες, ξαναπαίρνει ζωή', () => {
  let cg = PX.bossStart(base(), players, 0);
  const t0 = cg.boss.startAt;
  cg = PX.bossHit(cg, 'a', 20, players, t0 + 100);
  const hp = cg.boss.hp;
  cg = PX.bossTick(cg, players, t0 + PX.BOSS_WINDOW_MS + 50);
  assert.ok(cg.boss.hp > hp);
});
