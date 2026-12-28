// 26.1.2: αριθμοί prompt #1–#8 για τις στάσεις του 4ου Τροχού, οδηγία ασφάλειας όπου τα χέρια είναι ψηλά και πατάει στις μύτες.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('26.1.2 · αριθμοί prompt', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const f = P.files.indexOf('26.1.2_PROMPTS_ΣΤΑΣΕΙΣ_ΤΡΟΧΟΥ');
  assert.ok(f > 0);
  ['xcross', 'armsup_spreader', 'foot_stocks', 'suspension'].forEach((n, i) => {
    assert.deepEqual(P.map[`wheel_${n}_16x9.jpeg`], [f, i * 2 + 1]);
    assert.deepEqual(P.map[`wheel_${n}.jpeg`], [f, i * 2 + 2]);
  });
});

test('26.1.2 · Δοκός & spreader bar: το βάρος στα πόδια, μία παίκτρια δίπλα (TV & κινητό)', () => {
  const src = read('src/data/modes/movieGames.js');
  for (const id of ['w4_armsup_spreader', 'w4_suspension']) {
    const line = src.split('\n').find((l) => l.includes(`P('${id}'`));
    assert.equal(line.match(/Το βάρος μένει στα πόδια σου/g)?.length, 2, id);
  }
});
