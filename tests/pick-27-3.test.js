import test from 'node:test';
import assert from 'node:assert/strict';
import { startPick, choose, cardOf, markTied, PICK_N, pickTitle } from '../src/pick/pick.js';

test('27.3.0 · 🔐 Κρυφή Στάση: 20 κάρτες, κάθε κάρτα μία φορά, μία κάρτα ανά παίκτρια', () => {
  assert.equal(PICK_N, 20);
  for (let n = 1; n <= 20; n += 1) assert.ok(pickTitle(n) && !pickTitle(n).startsWith('Κάρτα'), `στάση της κάρτας ${n}`);
  let cg = startPick({}, 1000);
  let r = choose(cg, 'a', 5, 2000); assert.ok(r.ok); cg = r.cg;
  assert.equal(cardOf(cg.pick, 'a'), 5);
  assert.equal(choose(cg, 'b', 5, 2100).ok, false, 'η κάρτα 5 είναι πιασμένη');
  assert.equal(choose(cg, 'a', 6, 2200).ok, false, 'η Α έχει ήδη κάρτα');
  assert.equal(choose(cg, 'b', 21, 2300).ok, false, 'μόνο 1–20');
  r = choose(cg, 'b', 6, 2400); assert.ok(r.ok); cg = r.cg;
  assert.deepEqual(cg.pick.last, { pid: 'b', n: 6, at: 2400 });
  assert.equal(markTied(cg, 'b').pick.tied.b, true);
});
