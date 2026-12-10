// 32.2.0 · Release 3.0 Beta 2: 48h / 72h.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as MP from '../src/lib/marathonPlus.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { autoPlan } from '../src/lib/nightFlow.js';

const P = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
const base = (format = 'h72') => ({ ...E.initCampaign(P, { format, now: 0 }), status: 'active', actStartedAt: 1 });

test('32.2 · 📖 κεφάλαια: 3 στο 72h, 2 στο 48h, κάρτα ανοίγματος στην αρχή της μέρας', () => {
  assert.equal(MP.CHAPTERS.h72.length, 3); assert.equal(MP.CHAPTERS.h48.length, 2);
  const cg = { ...base(), actStartedAt: 1000 };
  assert.equal(MP.chapterCard(cg, 2000).title, 'Η ΣΥΛΛΗΨΗ');
  assert.equal(MP.chapterCard(cg, 1000 + MP.CHAPTER_MS + 1), null);
  assert.equal(MP.chapterCard({ ...E.initCampaign(P, { format: 'quick' }), status: 'active', actStartedAt: 1000 }, 2000), null);
});

test('32.2 · ⚖️ δίκη: η ένοχη την επόμενη μέρα γυρίζει Τροχό', () => {
  let cg = MP.courtOpen(base(), 10);
  for (const p of P) cg = applyMovieAction(cg, { type: 'cg_vote', playerId: p.id, value: 'b', at: 20 }, { players: P, now: 20 }).cg;
  cg = MP.courtClose(cg, P, 30);
  assert.equal(cg.court.guilty, 'b'); assert.equal(MP.courtDue(cg), false);
  const nextDay = E.actsOf(cg).findIndex((a) => a.day === 2);
  cg = { ...cg, act: nextDay };
  assert.equal(MP.courtDue(cg), true);
  cg = MP.courtPenalty(cg, 40, () => 0);
  assert.equal(cg.wheel.pid, 'b'); assert.equal(cg.court.paid, true);
});

test('32.2 · 🛡️ φρουρός πιάνει την επιδρομή · 🎁 δώρο μέρας: ασυλία & power-up στο αυριανό ταμπλό', () => {
  const night = E.actsOf(base()).findIndex((a) => a.night);
  let cg = MP.setGuard({ ...base(), act: night }, 'a', 5);
  cg = E.startTrial(cg, 'nightsock', 'b', { executors: ['c'], now: 6 });
  cg = MP.guardCatch(cg, 7);
  assert.equal(cg.trial.done, true); assert.ok(E.statsOf(cg, 'a').points > 0);
  cg = MP.dayGift(cg, 'c', 'immune', 8);
  const w = G.spinWheel(cg, 2, 'c', { now: 9 });
  assert.equal(w.item, null); assert.equal(E.statsOf(w.cg, 'c').flags.immune, false);
  cg = MP.dayGift(cg, 'd', 'dice2', 10);
  cg = BD.boardStart(cg, P, { rng: () => 0 });
  assert.deepEqual(BD.invOf(cg, 'd'), ['dice2']); assert.deepEqual(cg.pendingPu.d, []);
});

test('32.2 · ⛓️ φυλακή: όποια έχασε περισσότερα μπαίνει μέσα — όχι ζάρι/κλήρωση — βγαίνει με εγγύηση ή απόδραση', () => {
  let cg = base('h48');
  cg = E.applyDelta(cg, 'c', { points: -5 });
  cg = E.closeAct(cg, P, 100);
  assert.equal(MP.isJailed(cg, 'c'), true);
  const nxt = { ...cg, act: 1, status: 'active' };
  const b = BD.boardStart(nxt, P, { rng: () => 0 });
  assert.ok(!b.board.order.includes('c'));
  for (let k = 0; k < 10; k += 1) assert.notEqual(E.drawPlayer(b, P, { rng: () => 0 }).pid, 'c');
  const bailed = applyMovieAction(E.applyDelta(b, 'c', { tokens: 3 }), { type: 'cg_jail', playerId: 'c', value: 'bail', at: 1 }, { players: P, now: 1 }).cg;
  assert.equal(MP.isJailed(bailed, 'c'), false); assert.ok(bailed.board.order.includes('c'));
  let esc = MP.startEscape(b, 'c', 2);
  esc = E.resolveTrial(esc, 'win');
  assert.equal(MP.isJailed(esc, 'c'), false);
});

test('32.2 · 🔁 μεταφορά ποινής με 1 token και αντι-μεταφορά', () => {
  let cg = E.applyDelta(E.applyDelta(base(), 'a', { tokens: 2 }), 'b', { tokens: 2 });
  cg = G.spinWheel(cg, 2, 'a', { now: 5, rng: () => 0 }).cg;
  cg = applyMovieAction(cg, { type: 'cg_transfer', playerId: 'a', target: 'b', at: 6 }, { players: P, now: 6 }).cg;
  assert.equal(cg.wheel.pid, 'b');
  cg = applyMovieAction(cg, { type: 'cg_transfer', playerId: 'b', target: 'a', at: 7 }, { players: P, now: 7 }).cg;
  assert.equal(cg.wheel.pid, 'a');
  assert.equal(MP.transferPenalty(cg, 'a', 'c', 8), cg, 'μόνο μία αντι-μεταφορά');
});

test('32.2 · ⏱ αντοχή: 1′ → 2′ → 3′ και ρεκόρ τριημέρου · 🏆 τουρνουά 4 πρώτων', () => {
  assert.deepEqual([1, 2, 3].map(MP.enduranceSecs), [60, 120, 180]);
  let cg = MP.startEndurance(base(), ['a', 'b'], 0);
  cg = applyMovieAction(cg, { type: 'cg_giveup', playerId: 'a', at: 20000 }, { players: P, now: 20000 }).cg;
  cg = MP.finishEndurance(cg, P, 61000);
  assert.deepEqual(cg.endurRec, { a: 20, b: 60 });
  cg = MP.startCup(base(), P, 0);
  assert.equal(cg.cup.matches.length, 3);
  for (let m = 0; m < 3; m += 1) {
    cg = MP.cupNext(cg, m);
    cg = { ...cg, mini: { ...cg.mini, done: true, winners: [cg.mini.pid2] } };
    cg = MP.cupResult(cg, m);
  }
  assert.ok(cg.cup.winner);
});

function rehearse(format, n, seed) {
  let s = seed; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const bots = makeBots([], n, 1);
  let now = 1_000_000;
  const plan = autoPlan(format);
  let cg = { ...E.initCampaign(bots, { format, now }), ramp: true, miniFinale: false, plan: { acts: plan.acts } };
  let shown = { key: '', at: 0 };
  const seen = new Set();
  for (let tick = 0; tick < 200000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players: bots, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players: bots, rnd, now }).cg;
    if (MP.chapterCard(cg, now)) seen.add('chapter');
    if (cg.court?.guilty) seen.add('guilty');
    if (cg.court?.paid) seen.add('courtPaid');
    if (cg.guard) seen.add('guard');
    if (Object.keys(cg.jail || {}).length) seen.add('jail');
    if ((cg.wheel?.transfers || []).length) seen.add('transfer');
    if (cg.endurRec) seen.add('endurance');
    if (cg.cup?.winner) seen.add('cup');
    if (cg.dayGiftAt) seen.add('gift');
    const st = fullAutoStep({ cg, players: bots, now, speed: 'fast', rnd });
    if (!st) { if (cg.status === 'finale' && bots.every((p) => cg.boxDone?.[p.id])) break; continue; }
    if (st.key !== shown.key) { shown = { key: st.key, at: now }; continue; }
    if (now - shown.at >= st.wait) { cg = st.run(cg); shown = { key: '', at: 0 }; }
  }
  return { cg, seen };
}

test('32.2 · Πρόβα 72h: όλα τα νέα 48h/72h παίζονται και φτάνει στο φινάλε', () => {
  const { cg, seen } = rehearse('h72', 5, 5);
  assert.equal(cg.status, 'finale');
  for (const k of ['chapter', 'guilty', 'courtPaid', 'guard', 'jail', 'transfer', 'endurance', 'cup', 'gift']) assert.ok(seen.has(k), `δεν φάνηκε: ${k}`);
  assert.equal(cg.r3.endur.length, 3);
});

test('32.2 · Πρόβα 48h: φτάνει στο φινάλε με δίκη, αντοχή 2 μερών και τουρνουά', () => {
  const { cg, seen } = rehearse('h48', 4, 9);
  assert.equal(cg.status, 'finale');
  for (const k of ['chapter', 'guilty', 'endurance', 'cup']) assert.ok(seen.has(k), `δεν φάνηκε: ${k}`);
  assert.equal(cg.r3.endur.length, 2);
});
