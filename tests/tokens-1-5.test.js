import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';

const ps = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
const fresh = () => E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps);

test('24.2.0 · Tokens 1–5: ξεκινούν από 1, δεν πέφτουν κάτω από 1, πάνω από 5 γίνονται πόντοι', () => {
  let cg = fresh();
  assert.equal(E.statsOf(cg, 'a').tokens, 1);
  cg = E.applyDelta(cg, 'a', { tokens: -3 }, { penalty: true });
  assert.equal(E.statsOf(cg, 'a').tokens, 1);
  cg = E.applyDelta(cg, 'a', { tokens: 6 });
  assert.equal(E.statsOf(cg, 'a').tokens, 5);
  assert.ok(E.statsOf(cg, 'a').points > 0);
});

test('24.2.0 · Tokens 1–5: πληρώνει μόνο όποια της μένει 1 μετά την πληρωμή', () => {
  let cg = fresh();
  assert.equal(E.canPayTokens(cg, 'a'), false);
  assert.equal(E.spendToken(cg, 'a', 'cash').ok, false);
  cg = E.applyDelta(cg, 'a', { tokens: 1 });
  assert.equal(E.canPayTokens(cg, 'a'), true);
  const r = E.spendToken(cg, 'a', 'cash');
  assert.equal(r.ok, true);
  assert.equal(E.statsOf(r.cg, 'a').tokens, 1);
});
