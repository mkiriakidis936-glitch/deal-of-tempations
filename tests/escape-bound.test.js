import test from 'node:test';
import assert from 'node:assert/strict';
import { startEscape, escAct } from '../src/escape/engine.js';
import { boundLosers, lockedCount, confirmLock } from '../src/escape/bound.js';
import { endBound, nextLoser, spinNextLoser } from '../src/escape/boundEnd.js';

const def = (bound) => ({ id: 'd', name: 'Δοκιμή', start: 'r1', minutes: 10, rooms: [{ id: 'r1', name: 'Σαλόνι' }], items: [],
  puzzles: [{ id: 'p1', title: 'Α', type: 'code', answer: '11' }, { id: 'p2', title: 'Β', type: 'code', answer: '22' }, { id: 'p3', title: 'Γ', type: 'code', answer: '33' }], bound });
const game = (bound) => startEscape({ players: { a: { points: 0 }, b: { points: 0 } } }, { d: def(bound) }, [{ id: 't1', name: '1', pids: ['a', 'b'], def: 'd' }], 1000);

test('27.2.0 · Δεμένες στο Escape: χωρίς ενεργοποίηση δεν δένεται καμία', () => {
  assert.equal(game(undefined).escRoom.bound, null);
});

test('27.2.0 · Δεμένες στο Escape: 3 δεσίματα (Σώμα → Πόδια → Χέρια), κάθε γρίφος λύνει ένα', () => {
  let cg = game({ on: true, per: 3 });
  const b = cg.escRoom.bound;
  assert.deepEqual(b.players.a.locks.map((l) => l.group), ['body', 'feet', 'hands']);
  assert.equal(lockedCount(b, 'a'), 3);
  cg = escAct(cg, 'a', { op: 'answer', puzzle: 'p1', value: '11' }, 2000).cg;
  assert.equal(lockedCount(cg.escRoom.bound, 'a'), 2);
  assert.equal(cg.escRoom.bound.players.a.locks[0].open, true);
  assert.equal(cg.escRoom.bound.last.pid, 'a');
  const c2 = { ...cg.escRoom.bound, players: { ...cg.escRoom.bound.players } };
  assert.equal(confirmLock(c2, 'a', 0).players.a.locks[0].done, true);
});

test('27.2.0 · Δεμένες στο Escape: ελεύθερη → ο γρίφος λύνει τη συμπαίκτρια με τα περισσότερα', () => {
  let cg = game({ on: true, per: 1 });
  cg = escAct(cg, 'a', { op: 'answer', puzzle: 'p1', value: '11' }, 2000).cg;
  assert.equal(lockedCount(cg.escRoom.bound, 'a'), 0);
  cg = escAct(cg, 'a', { op: 'answer', puzzle: 'p2', value: '22' }, 3000).cg;
  assert.equal(lockedCount(cg.escRoom.bound, 'b'), 0);
  assert.deepEqual(boundLosers(cg.escRoom.bound), ['b'], 'λύθηκαν όλες: ποινή η τελευταία');
});

test('27.2.0 · Δεμένες στο Escape: στο τέλος Τροχός για όσες έμειναν δεμένες, μία-μία', () => {
  let cg = game({ on: true, per: 2, wheel: 2 });
  cg = escAct(cg, 'a', { op: 'answer', puzzle: 'p1', value: '11' }, 2000).cg;
  assert.deepEqual(boundLosers(cg.escRoom.bound), ['b', 'a']);
  cg = endBound(cg, 5000);
  assert.equal(cg.wheel.pid, 'b');
  assert.equal(nextLoser(cg), 'a');
  cg = spinNextLoser({ ...cg, wheel: { ...cg.wheel, done: true } }, 9000);
  assert.equal(cg.wheel.pid, 'a');
  assert.equal(nextLoser(cg), null);
});
