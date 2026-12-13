import test from 'node:test';
import assert from 'node:assert/strict';
import { cardAt, nextCard, recap, CARDS, CARD_MS } from '../src/lib/lounge.js';

test('34.2 διάλειμμα: κάρτες με τον χρόνο και χειροκίνητα, σύνοψη μόνο της πράξης', () => {
  const cg = { standbyAt: 1000, players: {}, log: [{ text: '⏸ Διάλειμμα' }, { text: '✅ νίκη' }, { text: '▶ Πράξη 1' }, { text: 'παλιό' }] };
  assert.equal(cardAt(cg, 1000), CARDS[0]);
  assert.equal(cardAt(cg, 1000 + CARD_MS), CARDS[1]);
  assert.equal(cardAt(nextCard(cg), 1000), CARDS[1]);
  assert.deepEqual(recap(cg, []).moments, ['✅ νίκη']);
});
