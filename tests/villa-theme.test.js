import test from 'node:test';
import assert from 'node:assert/strict';
import { villaScene } from '../src/lib/villaTheme.js';

test('34.7 βίλα: χωρίς θέμα τίποτα, αλλιώς δυναμώνει ως το φινάλε', () => {
  assert.equal(villaScene({}), null);
  const a = villaScene({ villa: 'royal', act: 0 }, 7);
  const b = villaScene({ villa: 'royal', act: 5 }, 7);
  const f = villaScene({ villa: 'royal', status: 'finale' }, 7);
  assert.ok(b.glow > a.glow && f.count > b.count);
  assert.equal(f.room, 'Η Αίθουσα Στέψης');
});
