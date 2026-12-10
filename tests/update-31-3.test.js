// 31.3.0 · Release 2.0 Beta 3: Ομαδικές Δοκιμασίες & Μυστικό Κουτί με Θυσία Ομάδας.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as T from '../src/lib/teamGames.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS, TEAM_PHOTOS } from '../src/data/modes/teamTrials.js';
import { MOVIE_MEGA_SECTIONS } from '../src/data/modes/movieMedia.js';

const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
const base = () => T.autoTeams(E.initCampaign(players, { format: 'quick' }), ['a', 'b', 'c', 'd']);

test('31.3 · PDF: 8 κάρτες, 4 κουτιά, 5 προσφορές Banker, 16 θέματα φωτογραφιών', () => {
  assert.equal(TEAM_TRIALS.length, 8); assert.equal(TEAM_BOXES.length, 4); assert.equal(BANKER_OFFERS.length, 5); assert.equal(TEAM_PHOTOS.length, 16);
  assert.deepEqual(TEAM_TRIALS.map((t) => t.secs), [60, 45, 40, 60, 60, 45, 30, 120]);
  assert.deepEqual(TEAM_BOXES.map((b) => b.secs), [45, 35, 40, 30]);
});

test('31.3 · ζευγάρια: 4 παίκτριες → 2 ομάδες, 5 → η τελευταία με 3', () => {
  assert.deepEqual(T.teamsOf(base()).map((t) => t.pids), [['a', 'b'], ['c', 'd']]);
  const five = T.autoTeams(E.initCampaign([...players, { id: 'e', name: 'E' }]), ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(T.teamsOf(five).map((t) => t.pids), [['a', 'b'], ['c', 'd', 'e']]);
  assert.equal(five.teams.length, 4);
});

test('31.3 · κάρτα: +3 + bonus σε όσες ολοκληρώσουν, Τροχός σε όσες αποτύχουν', () => {
  let cg = T.startTeamTrial(base(), 'k2', ['a', 'b'], 1000);
  cg = applyMovieAction(cg, { type: 'cg_tt', playerId: 'a', value: 'done', at: 2000 }, { players, now: 2000 }).cg;
  cg = T.setTTBonus(cg, 'a', 5); assert.equal(cg.tt.bonus.a, 3);
  cg = T.setTTRes(cg, 'b', 'fail');
  cg = T.finishTeamTrial(cg, 3000);
  assert.equal(E.statsOf(cg, 'a').points, 6);
  assert.deepEqual(cg.tt.wheelDue, ['b']);
  cg = T.teamWheel(cg, 'b', 2, 3100, () => 0);
  assert.equal(cg.wheel.pid, 'b'); assert.equal(cg.wheel.id, 2);
});

test('31.3 · Κάρτα 6 hogtie: η παράλειψη δεν φέρνει ποινή', () => {
  let cg = T.startTeamTrial(base(), 'k6', ['a'], 1000);
  cg = T.finishTeamTrial(T.setTTRes(cg, 'a', 'skip'), 2000);
  assert.deepEqual(cg.tt.wheelDue, []);
});

test('31.3 · Κουτί 01: η θυσία από το κινητό → +2 & άμυνα στη συμπαίκτρια, η άμυνα σώζει από τον Τροχό', () => {
  let cg = T.openTeamBox(base(), 'A', 'b1', 1000);
  cg = applyMovieAction(cg, { type: 'cg_tbox', playerId: 'a', value: 'me', at: 1100 }, { players, now: 1100 }).cg;
  assert.equal(cg.tbox.sac, 'a'); assert.equal(cg.tbox.mate, 'b');
  cg = applyMovieAction(cg, { type: 'cg_tbox', playerId: 'a', value: 'done', at: 2000 }, { players, now: 2000 }).cg;
  assert.equal(E.statsOf(cg, 'b').points, 2);
  cg = T.teamWheel(cg, 'b', 2, 3000);
  assert.ok(!cg.wheel); assert.equal(E.statsOf(cg, 'b').flags.teamShield, false);
});

test('31.3 · Κουτί 02: βήμα προς την ελευθερία · Κουτί 03 χωρίς θυσία: η ομάδα χάνει πόντους', () => {
  let cg = T.resolveBox(T.pickSacrifice(T.openTeamBox(base(), 'B', 'b2', 1000), 'c', 1100), 'done', 2000);
  assert.equal(cg.teams.find((t) => t.id === 'B').freedom, 1);
  cg = T.trapLoss(T.openTeamBox(T.closeTeamBox(cg), 'A', 'b3', 3000), 3100);
  assert.equal(E.statsOf(cg, 'a').points, -E.refusePenaltyOf(cg));
});

test('31.3 · Banker: DEAL από μέλος της ομάδας ανοίγει θυσία, άλλη ομάδα δεν μπορεί να αποφασίσει', () => {
  let cg = T.bankerOffer(base(), 'A', 'o2', 1000);
  cg = applyMovieAction(cg, { type: 'cg_tdeal', playerId: 'c', value: 'deal', at: 1100 }, { players, now: 1100 }).cg;
  assert.equal(cg.tbank.decision, null);
  cg = applyMovieAction(cg, { type: 'cg_tdeal', playerId: 'b', value: 'deal', at: 1200 }, { players, now: 1200 }).cg;
  assert.equal(cg.tbank.decision, 'deal'); assert.equal(cg.tbox.from, 'deal');
  cg = T.resolveBox(T.pickSacrifice(T.setDealTest(cg, 'b4'), 'a', 1300), 'done', 2000);
  assert.equal(cg.teams.find((t) => t.id === 'A').prizeReady, true);
  cg = T.teamPrize(cg, 'A', 'b', 2100);
  assert.equal(cg.tprize.pid, 'b'); assert.equal(E.statsOf(cg, 'b').state.hands, 'free');
});

test('31.3 · φωτογραφίες: 32 θέσεις στο Χάρτη media με τα ονόματα αρχείων των prompts', () => {
  const files = new Set(MOVIE_MEGA_SECTIONS.map((s) => s.filename));
  for (const [, f] of TEAM_PHOTOS) { assert.ok(files.has(`${f}.jpg`), f); assert.ok(files.has(`${f}_16x9.jpg`), f); }
});
