import test from 'node:test';
import assert from 'node:assert/strict';
import { proposals, approve, finale } from '../src/lib/story.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
const cg = { players: { a: { points: 5 }, b: { points: 1, passes: 1 } }, log: [] };
test('34.0 story: πρόταση από το σκορ, τίποτα χωρίς έγκριση, μνήμη μετά', () => {
  const list = proposals(cg, players);
  assert.equal(list[0].pid, 'a');
  assert.ok(list.some((s) => s.kind === 'pass' && s.pid === 'b'));
  assert.equal(cg.story, undefined);
  const next = approve(cg, list[0], players, { now: 1 });
  assert.equal(next.story.history.length, 1);
  assert.ok(proposals(next, players).filter((s) => s.pid === 'a').every((s) => s.text.includes(list[0].title)));
  assert.match(finale(next, players).text, /Άννα/);
});
test('34.0 story: το μπόνους μόνο όταν το τσεκάρει η διοργανώτρια', () => {
  const s = { pid: 'b', bonus: 1, role: 'x', title: 't', text: 'y' };
  assert.equal(approve(cg, s, players).players.b.points, 1);
  assert.equal(approve(cg, s, players, { withBonus: true }).players.b.points, 2);
});
