import test from 'node:test';
import assert from 'node:assert/strict';
import { worldView } from '../src/lib/world3d.js';

test('34.9 κόσμος: μία ενεργή ήπειρος, κατακτήσεις πάνω στις παίκτριες', () => {
  const v = worldView({ act: 1, players: { a: { zones: 2, wanted: 1 } } }, [{ id: 'a', name: 'A' }]);
  assert.equal(v.lands.filter((l) => l.active).length, 1);
  assert.ok(v.lands.some((l) => l.done));
  assert.deepEqual([v.pieces[0].zones, v.pieces[0].wanted], [2, 1]);
});
