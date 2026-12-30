// 28.0.0 · 🔐 ESCAPE: 21 κατανεμημένοι γρίφοι · 22 πίνακας στοιχείων · 23 αλληλεξαρτώμενα δωμάτια
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Z from '../src/escape/esc28.js';

const team = { id: 't1', name: 'Ομάδα 1', pids: ['a', 'b'] };
const p = { id: 'x', title: 'Χ', split: [{ dev: 'p1', text: '1' }, { dev: 'p2', text: '2' }, { dev: 'p3', text: '3' }, { dev: 'tv2', text: 'tv' }, { dev: 'p1', text: 'μετά', after: 'y' }, { dev: 'p2', text: 'άλλη', team: 't2' }, { dev: 'tablet', text: 'tab' }] };

test('28.0.0 · 21 · κυκλική κατανομή, «πότε» και «ποια ομάδα»', () => {
  const r = { solved: {} };
  assert.deepEqual(Z.piecesForPhone(p, team, r, 1).map((s) => s.text), ['1', '3']);
  assert.deepEqual(Z.piecesForPhone(p, team, r, 2).map((s) => s.text), ['2']);
  assert.deepEqual(Z.piecesForTv(p, team, r).map((s) => s.text), ['tv']);
  assert.deepEqual(Z.piecesForTablet(p, team, r).map((s) => s.text), ['tab']);
  assert.ok(Z.piecesForPhone(p, team, { solved: { y: 1 } }, 1).some((s) => s.text === 'μετά'));
});

test('28.0.0 · 23 · λύση γρίφου → βοήθεια στην επόμενη ομάδα', () => {
  const d = { puzzles: [{ id: 'q', title: 'Q', hints: ['βοήθεια 1', 'βοήθεια 2'] }] };
  const e = { teams: [team, { id: 't2', name: 'Ομάδα 2', pids: ['c'] }], defs: { d }, runs: { t1: { def: 'd', solved: {}, open: [], hints: {} }, t2: { def: 'd', solved: {}, open: [], hints: {} } } };
  let out = Z.linkSolve(e, team, 5);
  assert.equal(out.runs.t2.gifts[0].text, 'βοήθεια 1');
  out = Z.linkSolve(out, team, 6);
  assert.equal(out.runs.t2.gifts[1].text, 'βοήθεια 2');
  const one = { ...e, teams: [team] };
  assert.equal(Z.linkSolve(one, team, 7), one);
});

test('28.0.0 · 22 · ο πίνακας κρατά σημειώσεις και μεγέθυνση', async () => {
  const { escAct } = await import('../src/escape/engine.js');
  const d = { id: 'd', puzzles: [], items: [], rooms: [{ id: 'r' }] };
  const cg = { escRoom: { status: 'running', teams: [team], defs: { d }, runs: { t1: { def: 'd', room: 'r', open: ['r'], solved: {}, items: {}, used: [], codes: [], press: {}, board: { cards: [], links: [] }, boards: {}, attempts: [], hints: {}, sent: [], score: 0 } } } };
  const { cg: out } = escAct(cg, 'a', { op: 'board', board: { cards: [{ id: 'n:1', x: 1, y: 2, z: 2 }], links: [], notes: [{ id: '1', text: 'γεια' }] } }, 1);
  const b = out.escRoom.runs.t1.board;
  assert.equal(b.cards[0].z, 2); assert.equal(b.notes[0].text, 'γεια'); assert.equal(b.notes[0].pid, 'a');
});
