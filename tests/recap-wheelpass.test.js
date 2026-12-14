import test from 'node:test';
import assert from 'node:assert/strict';
import { recapSlides } from '../src/lib/recapVideo.js';

test('35.1 βίντεο: τίτλος, σκηνές, κατάταξη, νικήτρια', () => {
  const s = recapSlides({ players: { a: { points: 3 } }, story: { history: [{ pid: 'a', title: 'Σ', role: 'Φαβορί' }] } }, [{ id: 'a', name: 'A' }]);
  assert.equal(s.length, 4);
  assert.equal(s.at(-1).title, '👑 A');
});
