// 28.0.0 · 💼 ΚΛΑΣΙΚΟ DEAL: 8 υποθετική συνέχεια · 9 απόφαση της παρέας · 10 φωτογραφίες βαλιτσών
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/deal28/deal28.js';
import { DOND_BOXES } from '../src/data/modes/movieGames.js';

test('28.0.0 · 10 · 13 περιεχόμενα για τις 16 βαλίτσες · η φωτογραφία ακολουθεί το περιεχόμενο', () => {
  assert.equal(D.CASE_CONTENTS.length, 13);
  assert.equal(D.CASE_CONTENTS.flatMap((c) => c[2]).length, 16);
  for (const b of DOND_BOXES) assert.ok(D.contentOf({ value: b.value, no: 99, label: 'άλλο όνομα' }), b.id);
  assert.equal(D.contentOf({ value: 8 }), 'wheel1');
  assert.equal(D.caseSlot('p15'), 'deal_case_p15');
});

test('28.0.0 · 9 · η ψήφος της παρέας: χωρίς τη διαγωνιζόμενη, μόνο κλασικό, 10″ μετά την απόφαση', () => {
  const d = { pid: 'a', offerAt: 5, decision: 'deal', decidedAt: 1000 };
  const polls = { banker: { at: 5, votes: { a: 'deal', b: 'deal', c: 'nodeal', e: 'deal' } } };
  const r = D.crowdResult(d, polls);
  assert.equal(r.total, 3); assert.equal(r.crowd, 'deal'); assert.equal(r.pctDeal, 67); assert.equal(r.pctNo, 33);
  assert.ok(D.crowdVisible(d, polls, 5000));
  assert.ok(!D.crowdVisible(d, polls, 1000 + D.CROWD_MS + 1));
  assert.ok(!D.crowdVisible({ ...d, dp: { type: 'team' } }, polls, 5000));
});

test('28.0.0 · 8 · υποθετική συνέχεια: ίδιες βαλίτσες, αυτόματες προσφορές, αποκάλυψη, χωρίς πόντους', () => {
  const boxes = DOND_BOXES.map((b, i) => ({ no: i + 1, kind: b.kind, label: b.label, value: b.value, open: i < 6 }));
  let cg = { players: { a: { points: 3 } }, dond: { pid: 'a', myBox: 16, round: 1, boxes, status: 'deal', result: { kind: 'deal', text: '+5 πόντοι' } } };
  assert.ok(D.canHypo(cg.dond));
  cg = D.hypoStart(cg, 1);
  assert.equal(cg.dond.hypo.boxes.filter((b) => b.open).length, 6);
  for (let i = 0; i < 40 && cg.dond.hypo.status === 'open'; i++) {
    const b = cg.dond.hypo.boxes.find((x) => !x.open && x.no !== 16);
    cg = D.hypoOpen(cg, b.no, 10 + i);
  }
  assert.equal(cg.dond.hypo.status, 'final');
  assert.ok(cg.dond.hypo.offers.length >= 1);
  cg = D.hypoReveal(cg, 99);
  const cmp = D.hypoCompare(cg.dond);
  assert.equal(cmp.real.offer, '+5 πόντοι');
  assert.equal(cmp.hypo.box, DOND_BOXES[15].label);
  assert.deepEqual(cg.players, { a: { points: 3 } });
  assert.equal(cg.dond.status, 'deal');
});
