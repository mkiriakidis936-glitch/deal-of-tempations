// 32.1.0 · Release 3.0 Beta 1: διάρκεια & ρυθμός.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import { autoPlan } from '../src/lib/nightFlow.js';
import { MINI_GAMES } from '../src/lib/miniGames.js';
import { startSpeed, applySpeed, finishSpeed, SPEED_LEAD_MS, SPEED_STEP_MS } from '../src/lib/speedRound.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }];
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('32.1 · 40 · αυτόματο πρόγραμμα: όλα μοιράζονται σε κάθε διάρκεια', () => {
  for (const f of ['quick', 'h48', 'h72']) {
    const p = autoPlan(f);
    const all = (k) => p.acts.flatMap((a) => a[k]);
    assert.equal(all('teams').length, 8, f); assert.equal(all('boxes').length, 4, f); assert.equal(all('offers').length, 5, f); assert.equal(all('minis').length, MINI_GAMES.length, f); // 32.4.0 · 7 mini-games
    assert.ok(p.acts.every((a) => a.minutes > 0 && a.speed));
  }
  assert.equal(autoPlan('quick').miniFinale, true); assert.equal(autoPlan('h48').miniFinale, false);
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /const plan = given \|\| autoPlan\(format\)/);
});

test('32.1 · Bachelorette μόνο σε 1 βράδυ', () => {
  assert.match(read('../src/components/bachelorette/BachSetup.jsx'), /FORMAT_CHOICES\.filter\(\(f\) => f\.id === 'quick'\)/);
  assert.match(read('../src/components/bachelorette/BachSetup.jsx'), /onStart\?\.\('quick'/);
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /function startBach\(_format, cfg\) \{\n.*\n    const fm = FORMATS\.quick;/);
});

test('32.1 · 41 · ένταση 1→2→3 με την ώρα· με ramp ο Τροχός δεν πέφτει κάτω από αυτήν· η παύση δεν μετράει', () => {
  const t0 = 1_000_000;
  const cg = { ...E.initCampaign(players, { format: 'quick', now: t0 }), ramp: true };
  assert.equal(E.intensityOf(cg, t0 + 10 * 60000), 1);
  assert.equal(E.intensityOf(cg, t0 + 100 * 60000), 2);
  assert.equal(E.intensityOf(cg, t0 + 200 * 60000), 3);
  assert.equal(E.intensityOf({ ...cg, pausedMs: 120 * 60000 }, t0 + 200 * 60000), 2);
  const w = G.spinWheel(cg, 1, 'a', { now: t0 + 200 * 60000, rng: () => 0 }).cg.wheel;
  assert.equal(w.id, 3);
  assert.equal(G.spinWheel({ ...cg, ramp: false }, 1, 'a', { now: t0 + 200 * 60000, rng: () => 0 }).cg.wheel.id, 1);
});

test('32.1 · 29 · παύση με αυτόματη επιστροφή: ο ρυθμός της πράξης δεν χάνεται', () => {
  let cg = { ...E.initCampaign(players, { format: 'quick', now: 0 }), status: 'active', actStartedAt: 1000 };
  cg = E.startPause(cg, 'food', 5000);
  assert.equal(cg.status, 'standby'); assert.equal(cg.pause.until, 5000 + 30 * 60000);
  assert.equal(E.pauseDue(cg, 5000 + 30 * 60000), true);
  cg = E.setStandby(cg, false, 5000 + 30 * 60000);
  assert.equal(cg.status, 'active'); assert.equal(cg.pause, null);
  assert.equal(cg.pausedMs, 30 * 60000); assert.equal(cg.actStartedAt, 1000 + 30 * 60000);
});

test('32.1 · 42 · ξεκούραση: όποια έπαιξε 3 φορές σε 20′ δεν κληρώνεται όσο υπάρχουν άλλες', () => {
  let cg = E.initCampaign(players, { format: 'quick' });
  for (let i = 0; i < 3; i += 1) cg = E.markPlayed(cg, 'a');
  assert.equal(E.isResting(cg, 'a'), true);
  for (let k = 0; k < 20; k += 1) assert.notEqual(E.drawPlayer({ ...cg, recentDraws: [] }, players, { rng: () => 0 }).pid, 'a');
  assert.equal(E.drawPlayer(cg, [players[0]], { rng: () => 0 }).pid, 'a');
});

test('32.1 · 23 · Speed round: +1 για κάθε εντολή που πρόλαβε', () => {
  let cg = startSpeed(E.initCampaign(players, { format: 'quick' }), ['a', 'b'], 0, () => 0.5);
  const at = (i) => SPEED_LEAD_MS + i * SPEED_STEP_MS + 100;
  cg = applyMovieAction(cg, { type: 'cg_speed', playerId: 'a', i: 0, at: at(0) }, { players, now: at(0) }).cg;
  cg = applyMovieAction(cg, { type: 'cg_speed', playerId: 'a', i: 1, at: at(1) }, { players, now: at(1) }).cg;
  cg = applySpeed(cg, 'b', 0, at(1)).cg; // αργά: δεν μετράει
  cg = finishSpeed(cg, at(10));
  assert.equal(E.statsOf(cg, 'a').points, 2); assert.equal(E.statsOf(cg, 'b').points, 0);
});

test('32.1 · 25 · Mini φινάλε + πρόβα όπως ξεκινά από το Tablet (αυτόματο πρόγραμμα, ένταση, Mini φινάλε)', () => {
  let s = 11; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const bots = makeBots([], 4, 1);
  let now = 1_000_000;
  const plan = autoPlan('quick');
  let cg = { ...E.initCampaign(bots, { format: 'quick', now }), ramp: true, miniFinale: true, plan: { acts: plan.acts } };
  let shown = { key: '', at: 0 };
  for (let tick = 0; tick < 120000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players: bots, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players: bots, rnd, now }).cg;
    const st = fullAutoStep({ cg, players: bots, now, speed: 'fast', rnd });
    if (!st) { if (cg.status === 'finale' && cg.miniFinaleAt && bots.every((p) => cg.boxDone?.[p.id])) break; continue; }
    if (st.key !== shown.key) { shown = { key: st.key, at: now }; continue; }
    if (now - shown.at >= st.wait) { cg = st.run(cg); shown = { key: '', at: 0 }; }
  }
  assert.equal(cg.status, 'finale'); assert.ok(cg.miniFinaleAt); assert.ok(cg.duel, 'Τελικός 1v1');
  assert.ok(!cg.votes || cg.votes.kind !== 'final', 'χωρίς Ψήφο Παρέας');
  assert.ok(cg.r2.done.includes('speed') && cg.r2.done.includes('pause'));
  assert.ok((cg.pausedMs || 0) > 0, 'η παύση μετρήθηκε');
});
