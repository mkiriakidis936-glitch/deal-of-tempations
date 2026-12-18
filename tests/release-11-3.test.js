import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as X from '../src/lib/showExtras.js';
import * as G from '../src/lib/showExtras11.js';
import { goldenOf } from '../src/data/modes/showExtras11.js';
import { FORMATS } from '../src/data/modes/campaignContent.js';
import { autoPlan } from '../src/lib/nightFlow.js';
import { autoTeams, teamsOf } from '../src/lib/teamGames.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { dealMissions } from '../src/lib/partyExtras.js';

process.env.DATABASE_URL ||= 'postgresql://agent@127.0.0.1:1/test';
process.env.JWT_SECRET ||= 'test-only-credential-used-for-unit-tests';
const { deepMerge, validatePlayerPatch, sanitizePublicSession } = await import('../server/entities.js');
const all = Array.from({ length: 10 }, (_, i) => ({ id: 'abcdefghij'[i], name: 'P' + i }));
const ps = all.slice(0, 4);
const init = (format = 'quick') => ({ ...E.initCampaign(ps, { format }), plan: autoPlan(format) });
const active = () => E.startAct(init(), ps);
const apply = (cg, action) => applyMovieAction(cg, action, { players: ps, now: 300 }).cg;

for (const [format, def] of Object.entries(FORMATS)) {
  test('11.3 · ' + format + ' · πράξεις με και χωρίς αποθηκευμένο αναγνωριστικό', () => {
    let c = init(format);
    const legacy = { ...c, plan: { acts: c.plan.acts.map(({ continent, minutes }) => ({ continent, minutes })) } };
    assert.deepEqual(E.actsOf(legacy), E.actsOf(c));
    for (const [i, expected] of def.acts.entries()) {
      const act = E.currentAct(c);
      assert.equal(act.index, i);
      for (const key of ['day', 'when', 'title', 'continent']) assert.equal(act[key], expected[key]);
      assert.equal(!!act.finale, i === def.acts.length - 1);
      const started = E.startAct(c, ps);
      const end = E.closeAct(started, ps);
      assert.equal(E.closeAct(end, ps), end);
      assert.equal(E.goNext(end), end);
      c = i === def.acts.length - 1 ? end : E.goNext({ ...end, mandatory: null });
    }
    assert.equal(c.status, 'finale');
    assert.equal(Object.keys(c.conquered).length, def.acts.length);
  });
}
test('11.3 · όλες οι παίκτριες 3–10 έχουν μία θέση σε ομάδα', () => {
  for (let n = 3; n <= 10; n++) {
    const ids = all.slice(0, n).map((p) => p.id);
    const groups = teamsOf(autoTeams({}, ids));
    assert.deepEqual(groups.flatMap((t) => t.pids), ids);
    assert.ok(groups.every((t) => [2, 3].includes(t.pids.length)));
  }
});
test('11.3 · στόχος top3 δεν μοιράζεται σε τριάδα', () => {
  const players = ps.slice(0, 3);
  for (let i = 0; i < 15; i++) {
    const c = dealMissions(init(), players, { rng: () => i / 15 });
    assert.ok(Object.values(c.missions).every((m) => m.id !== 'top3'));
  }
});
test('11.3 · κατάκτηση με βάση τη μεταβολή Ζωνών ή κλήρωση, ανεξάρτητα από σειρά λίστας', () => {
  const c = E.applyDelta(E.applyDelta(active(), 'a', { points: 3 }), 'b', { zones: 1 });
  assert.equal(E.closeAct(c, ps).mvp.pid, 'b');
  const tie = E.applyDelta(c, 'a', { points: -3, zones: 1 });
  for (const list of [ps, [...ps].reverse()]) {
    const result = E.closeAct(tie, list, 100, () => 0.9);
    assert.equal(result.mvp.pid, 'b');
    assert.deepEqual(result.conquered[0].draw, ['a', 'b']);
  }
});
test('11.3 · Wanted 3 ακριβώς −2, μία φορά και πλήρης αναίρεση', () => {
  const cg = E.applyDelta({ ...active(), actRule: { act: 0, id: 'harsh' } }, 'a', { points: 4, wanted: 3 });
  const result = E.closeAct(cg, ps);
  assert.equal(result.players.a.points, 2);
  assert.equal(result.actGain.a, 2);
  const undo = deepMerge(result, E.undo(result), '', true);
  assert.equal(undo.players.a.points, 4);
  assert.equal(undo.conquered[0], undefined);
  assert.equal(E.closeAct(undo, ps).players.a.points, 2);
});
test('11.3 · σύμπτωση ΠΑΣΟ σε Tablet και κινητό, διπλό πάτημα και αναίρεση', () => {
  for (const vip of [false, true]) for (const freePass of [false, true]) {
    const cg = E.startTrial({ ...active(), vip }, 'onefoot', 'a', { now: 200 });
    cg.players.a.flags.freePass = freePass;
    const phone = apply(cg, { playerId: 'a', at: 300, type: 'cg_trial_choice', value: 'pass' });
    const tablet = E.passTrial(cg, 'a', 300);
    assert.equal(phone.players.a.points, freePass ? 0 : vip ? -4 : -2);
    assert.equal(tablet.players.a.points, phone.players.a.points);
    assert.equal(E.passTrial(phone, 'a'), phone);
    const undo = E.undo(tablet);
    assert.equal(undo.trial.done, false);
    assert.equal(undo.players.a.flags.freePass, freePass);
  }
});
test('11.3 · διαθέσιμα Tokens, μία εξαργύρωση σε κάθε γύρο', () => {
  const cg = E.applyDelta(active(), 'a', { tokens: 2 });
  assert.equal(E.availableTokens(cg, 'a'), 2);
  assert.equal(E.availableTokens({ ...cg, actRule: { act: 0, id: 'notokens' } }, 'a'), 0);
  assert.equal(E.spendToken(E.spendToken(cg, 'a', 'cash').cg, 'a', 'cash').ok, false);
});
test('11.3 · κοινή σειρά επιλογών, απόρριψη καθυστερημένης απάντησης και εμφάνιση +8', () => {
  const cg = G.startGolden({ ...active(), actRule: { id: 'double', act: 0 } }, () => 0, 100);
  const q = goldenOf(cg.golden.id);
  const order = G.goldenOrder(cg.golden, q);
  assert.notDeepEqual(order, [0, 1, 2, 3]);
  assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
  const a = { type: 'cg_golden', playerId: 'a', at: 301, value: order[order.indexOf(q.a)], questionAt: 100 };
  assert.equal(apply(cg, { ...a, questionAt: 10 }), cg);
  const r = apply(cg, a);
  assert.equal(r.golden.award, 8);
  assert.equal(r.golden.award, r.ledger[0].d.p);
  assert.match(r.log[0].text, /\+8/);
  assert.equal(apply(r, a), r);
});
test('11.3 · ισοψηφία χωρίς εξάρτηση από τη σειρά ψήφου', () => {
  for (const finalVotes of [{ a: 'b', b: 'a', c: 'a', d: 'b' }, { b: 'a', a: 'b', d: 'b', c: 'a' }]) {
    const end = E.applyFinalVotes({ ...init(), finalVotes });
    assert.deepEqual(end.voteBonuses, { a: 4, b: 4 });
    assert.equal(E.applyFinalVotes(end), end);
    assert.equal(E.undo(end).players.a.bonus, 0);
  }
  assert.deepEqual(E.applyFinalVotes({ ...init(), finalVotes: { a: 'b', b: 'a', c: 'a', d: 'c' } }).voteBonuses, { a: 5, b: 1, c: 1 });
});
test('11.3 · τα κλειστά κουτιά μένουν στο Tablet και το κινητό ανοίγει μόνο στη σειρά του', () => {
  const cg = E.inviteBox(E.toFinale(init(), 100, () => 0), 'a', 200);
  const state = { players: ps, mg: { cg } };
  const pub = sanitizePublicSession({ state }, 'a').state.mg.cg;
  assert.equal(pub.boxDecks, undefined);
  assert.deepEqual(cg.boxDecks.a, [5, 2, -2, -4]);
  const action = { type: 'cg_final_box', at: 321, playerId: 'a', turnAt: 200, value: 3 };
  const valid = (a) => validatePlayerPatch(state, { mg: { playerAction: a } }, a.playerId);
  assert.equal(valid(action), true);
  for (const patch of [{ playerId: 'b' }, { turnAt: 190 }, { value: 0 }, { value: 2.5 }, { value: 5 }]) {
    assert.equal(valid({ ...action, ...patch }), false);
    assert.equal(apply(cg, { ...action, ...patch }), cg);
  }
  for (let box = 1; box <= 4; box++) {
    const end = apply(JSON.parse(JSON.stringify(cg)), { ...action, value: box });
    assert.equal(end.players.a.bonus, cg.boxDecks.a[box - 1]);
    assert.equal(end.boxReveal.values[box - 1], end.players.a.bonus);
    assert.equal(E.openFinalBox(end, 'a', 1), end);
    const undo = deepMerge(end, E.undo(end), '', true);
    assert.equal(undo.boxDone?.a, undefined);
    assert.deepEqual(undo.boxDecks, cg.boxDecks);
    assert.equal(undo.players.a.bonus, 0);
  }
});
test('11.3 · πολυπρόσωπη ισοβαθμία, κλείδωμα και ξεκλείδωμα', () => {
  let cg = E.toFinale(init());
  for (let i = 1; i < ps.length; i++) {
    assert.equal(E.finalWinner(cg, ps), null);
    cg = X.startTieDuel(cg, ps, { now: i, rng: () => 0 });
    cg = { ...cg, duel: { ...cg.duel, phase: 'reveal', winner: cg.duel.pids[1] } };
  }
  const lock = E.lockFinal(cg, ps);
  assert.equal(lock.finalLock.winner, cg.duel.winner);
  assert.equal(E.ranking(lock, ps, { final: true })[0].id, cg.duel.winner);
  assert.equal(E.openFinalBox(lock, 'a', 1), lock);
  assert.equal(E.applyFinalVotes(lock), lock);
  assert.equal(E.undo(lock), lock);
  assert.equal(E.unlockFinal(lock).finalLock, null);
});
