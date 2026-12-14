import test from 'node:test';
import assert from 'node:assert/strict';
import { createCup, setWinner } from '../src/lib/cup.js';

const make = (n) => Array.from({ length: n }, (_, i) => ({ name: `P${i}` }));
test('34.8 πρωτάθλημα: κάθε πλήθος 2–12 βγάζει μία πρωταθλήτρια', () => {
  for (const pairs of [false, true]) {
    for (let n = pairs ? 4 : 2; n <= 12; n++) {
      let cup = createCup(make(n), { pairs });
      const entered = cup.rounds[0].flatMap((m) => [m.a, m.b]).filter(Boolean).join(' & ').split(' & ');
      assert.equal(new Set(entered).size, n);
      for (let guard = 0; !cup.champion && guard < 20; guard++) {
        const i = cup.rounds.at(-1).findIndex((m) => !m.winner);
        cup = setWinner(cup, i, cup.rounds.at(-1)[i].a);
      }
      assert.ok(cup.champion, `n=${n} pairs=${pairs}`);
    }
  }
});

test('34.8 τριάδες: καμία δεν μένει έξω ή μόνη', () => {
  const teams = createCup(make(8), { size: 3 }).rounds[0].flatMap((m) => [m.a, m.b]).filter(Boolean);
  assert.deepEqual(teams.map((t) => t.split(' & ').length).sort(), [4, 4]);
});
