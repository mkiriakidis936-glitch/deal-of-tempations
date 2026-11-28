import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DATABASE_URL ||= 'postgresql://u:p@127.0.0.1:1/none';
process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123';
const { deepMerge } = await import('../server/entities.js');

test('13.0.1 · νέα κάρτα (άλλο at) από το Tablet: δεν κρατά πεδία της παλιάς', () => {
  const state = { mg: { villa: { round: 2, card: { title: 'Α', pid: 'p1', at: 1, response: 'done', secs: 60, vote: true } } } };
  const out = deepMerge(state, { mg: { villa: { round: 2, card: { title: 'Β', pid: 'p2', at: 2 } } } }, '', true);
  assert.deepEqual(out.mg.villa.card, { title: 'Β', pid: 'p2', at: 2 });
});

test('13.0.1 · νέα ψηφοφορία (άλλο id): ξεκινά χωρίς τις παλιές ψήφους', () => {
  const state = { mg: { villa: { vote: { id: 1, open: false, votes: { a: 'b' } } } } };
  const out = deepMerge(state, { mg: { villa: { vote: { id: 2, open: true, votes: {} } } } }, '', true);
  assert.deepEqual(out.mg.villa.vote.votes, {});
});

test('13.0.1 · ίδιο αντικείμενο (ίδιο at/id): συνεχίζει να συγχωνεύεται', () => {
  const state = { mg: { card: { at: 5, title: 'Α', response: 'done' } }, players: [{ id: 'p1', name: 'Α', score: 3 }] };
  const out = deepMerge(state, { mg: { card: { at: 5, title: 'Α2' } }, players: [{ id: 'p1', score: 4 }] }, '', true);
  assert.deepEqual(out.mg.card, { at: 5, title: 'Α2', response: 'done' });
  assert.deepEqual(out.players[0], { id: 'p1', name: 'Α', score: 4 });
});

test('13.0.1 · κινητό (χωρίς allowClear): πάντα συγχώνευση', () => {
  const state = { sealedVotes: { v1: { id: 'v1', votes: { a: 'x' } } } };
  const out = deepMerge(state, { sealedVotes: { v1: { id: 'v1', votes: { b: 'y' } } } });
  assert.deepEqual(out.sealedVotes.v1.votes, { a: 'x', b: 'y' });
});

test('13.0.1 · βίντεο: μετά το ■, το επόμενο ▶ παίζει (δεν κρατά το stop)', () => {
  const state = { showCue: { stop: true, id: 'opening', at: 10 } };
  const out = deepMerge(state, { showCue: { id: 'break', at: 20 } }, '', true);
  assert.deepEqual(out.showCue, { id: 'break', at: 20 });
});
