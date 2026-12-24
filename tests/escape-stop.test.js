import test from 'node:test';
import assert from 'node:assert/strict';
import { startEscape, pauseEscape, stripRoom, timeLeft } from '../src/escape/engine.js';
import { holdClocks } from '../server/holdClocks.js';

const def = { id: 'd', name: 'Δοκιμή', start: 'r1', minutes: 10, rooms: [{ id: 'r1', name: 'Σαλόνι' }], items: [], puzzles: [{ id: 'p1', title: 'Κωδικός', type: 'code', answer: '58213' }] };
const game = () => startEscape({ players: { a: { points: 0 } } }, { d: stripRoom(def) }, [{ id: 't1', name: '1', pids: ['a'], def: 'd' }], 1000);

test('Escape: στο ΣΤΟΠ ο χρόνος παγώνει και συνεχίζει από εκεί που έμεινε', () => {
  const live = { mg: { stop: false, cg: game() } };
  const left = timeLeft(live.mg.cg.escRoom.runs.t1, 61_000);
  let s = holdClocks(live, { ...live, mg: { ...live.mg, stop: true } }, 61_000);
  assert.equal(s.mg.cg.escRoom.status, 'paused');
  // παλιό αντίγραφο από το Tablet μέσα στο ΣΤΟΠ δεν ξαναξεκινά τον χρόνο
  s = holdClocks(s, { ...s, mg: { stop: true, cg: live.mg.cg } }, 90_000);
  assert.equal(timeLeft(s.mg.cg.escRoom.runs.t1, 90_000), left);
  const back = holdClocks(s, { ...s, mg: { ...s.mg, stop: false } }, 500_000);
  assert.equal(back.mg.cg.escRoom.status, 'running');
  assert.equal(timeLeft(back.mg.cg.escRoom.runs.t1, 500_000), left);
});

test('Escape: παύση της διοργανώτριας μένει παύση και μετά το ΣΤΟΠ', () => {
  const own = { mg: { stop: false, cg: pauseEscape(game(), 5000) } };
  const t = holdClocks(own, { mg: { ...own.mg, stop: true } }, 6000);
  assert.equal(holdClocks(t, { ...t, mg: { ...t.mg, stop: false } }, 7000).mg.cg.escRoom.status, 'paused');
});
