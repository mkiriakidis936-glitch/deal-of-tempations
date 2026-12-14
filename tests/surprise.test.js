import test from 'node:test';
import assert from 'node:assert/strict';
import { openBox, draw, BOXES } from '../src/lib/surprise.js';

const players = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
const cg = { players: { a: { points: 9, loot: 0, tokens: 1 }, b: { points: 1, loot: 0, tokens: 1 } }, log: [] };
const pick = (id) => { const total = BOXES.reduce((s, b) => s + b.w, 0); const before = BOXES.slice(0, BOXES.findIndex((b) => b.id === id)).reduce((s, b) => s + b.w, 0); return () => (before + 0.5) / total; };

test('34.5 κουτιά: μία εφαρμογή, όχι διπλή σε διπλό πάτημα', () => {
  assert.equal(draw(pick('crown')).id, 'crown');
  const one = openBox(cg, 'b', players, { rnd: pick('bonus'), now: 10000 });
  assert.equal(one.players.b.points, 4);
  assert.equal(openBox(one, 'b', players, { rnd: pick('bonus'), now: 11000 }), one);
});
test('34.5 κουτιά: Ρομπέν και ιδιωτική αποστολή', () => {
  const r = openBox(cg, 'b', players, { rnd: pick('robin'), now: 1 });
  assert.deepEqual([r.players.a.points, r.players.b.points], [7, 3]);
  const m = openBox(cg, 'a', players, { rnd: pick('word'), now: 1 });
  assert.equal(m.boxItems.a.missions.length, 1);
  assert.ok(!m.log[0].text.includes('στέμμα'));
});

test('35.2 ο ρόλος αλλάζει τις πιθανότητες', () => {
  const count = (role) => Array.from({ length: 200 }, (_, i) => draw(() => i / 200, role)).filter((b) => b.kind === 'Προσωπική αποστολή').length;
  assert.ok(count('Ύποπτη') > count(''));
});
