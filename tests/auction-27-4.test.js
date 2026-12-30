import test from 'node:test';
import assert from 'node:assert/strict';
import { initCampaign } from '../src/lib/campaignEngine.js';
import * as AU from '../src/auction/auction.js';

const base = () => { const c = initCampaign([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], { now: 0 }); for (const id of ['a', 'b', 'c']) c.players[id] = { ...c.players[id], tokens: 5 }; return c; };

test('27.4.0 · 🔨 Δημοπρασία: 1 λεπτό, +2, πληρώνει η νικήτρια, δεν διαλέγει τον εαυτό της', () => {
  let cg = base();
  assert.equal(AU.bid(AU.startAuction({ ...cg, players: { ...cg.players, a: { ...cg.players.a, tokens: 1 } } }, 'w4_souvla', 1000), 'a', 1500).auc.top, null, 'χωρίς αρκετά tokens δεν δίνει προσφορά');
  cg = AU.startAuction(cg, 'w4_souvla', 1000);
  assert.equal(cg.auc.until, 61000);
  cg = AU.bid(cg, 'a', 2000); assert.deepEqual([cg.auc.top.pid, cg.auc.top.amt], ['a', 2]);
  assert.equal(AU.bid(cg, 'a', 2100), cg, 'δεν ξαναπλειοδοτεί τον εαυτό της');
  cg = AU.bid(cg, 'b', 2200); assert.equal(cg.auc.top.amt, 4);
  const tb = cg.players.b.tokens;
  cg = AU.closeAuction(cg, 61000); assert.equal(cg.auc.phase, 'pick'); assert.equal(cg.players.b.tokens, tb - 4);
  assert.equal(AU.pickTarget(cg, 'b', 'b'), cg, 'όχι τον εαυτό της');
  cg = AU.pickTarget(cg, 'b', 'c', 62000); assert.equal(cg.auc.target, 'c'); assert.equal(cg.auc.phase, 'done');
});

test('27.4.0 · 🔨 Δημοπρασία χωρίς προσφορά: όλες −1 πόντο και Μαύρη λίστα', () => {
  let cg = base();
  const p0 = cg.players.a.points;
  cg = AU.closeAuction(AU.startAuction(cg, 'w2_chair', 1000), 61000);
  assert.equal(cg.auc.phase, 'none');
  assert.equal(cg.players.a.points, p0 - 1);
  assert.deepEqual(cg.blackList.map((x) => x.pid).sort(), ['a', 'b', 'c']);
  assert.deepEqual(AU.offBlack(cg, 'a').blackList.map((x) => x.pid).sort(), ['b', 'c']);
});

test('27.4.0 · ⏱ Ρεκόρ αντοχής: όλες οι στάσεις, ρεκόρ μόνο της βραδιάς, «Παραδόθηκα»', () => {
  assert.equal(AU.TIE_POSES.length, 37);
  assert.ok(AU.TIE_POSES.every((p) => AU.TITLES[p]));
  let cg = AU.startHold({}, 'a', 'w4_suspension', 0);
  cg = AU.quitHold(cg, 'b', 5000); assert.equal(cg.hold.done, false, 'μόνο η ίδια');
  cg = AU.quitHold(cg, 'a', 42000); assert.equal(cg.hold.secs, 42); assert.equal(cg.holdRec.w4_suspension.pid, 'a');
  cg = AU.stopHold(AU.startHold(cg, 'b', 'w4_suspension', 100000), 130000);
  assert.equal(cg.hold.isRec, false); assert.equal(cg.holdRec.w4_suspension.secs, 42);
});
