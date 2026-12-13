import test from 'node:test';
import assert from 'node:assert/strict';
import { setShow, showData } from '../src/lib/finaleShow.js';

const players = [{ id: 'a', name: 'Ζωή' }, { id: 'b', name: 'Άννα' }];
const cg = { players: { a: { points: 9 }, b: { points: 2 } }, log: [] };
test('34.6 finale show: φιναλίστ χωρίς spoiler, τρόπαιο μόνο στο φινάλε', () => {
  assert.deepEqual(showData(setShow(cg, 'finalists'), players).lines, ['Άννα', 'Ζωή']);
  assert.ok(!showData(setShow(cg, 'trophy'), players).trophy);
  assert.equal(showData({ ...setShow(cg, 'trophy'), status: 'finale' }, players).title, 'Ζωή');
});
