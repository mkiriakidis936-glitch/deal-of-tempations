import test from 'node:test';
import assert from 'node:assert/strict';
import { itemsFromTitle, add, releaseAll, overdue } from '../src/lib/wardrobe.js';
import { WHEELS } from '../src/data/modes/movieGames.js';

test('33.3 wardrobe: τίτλοι Τροχού → καταστάσεις', () => {
  assert.deepEqual(itemsFromTitle(WHEELS[0].items[0].title), ['shoeL']);
  assert.ok(itemsFromTitle('Χειροπέδες στους αστραγάλους').includes('cuffs'));
});
test('33.3 wardrobe: λύσιμο κρατά τα ρούχα, ειδοποίηση μετά από 5′', () => {
  const f = add({}, 'a', ['shoeL', 'wrists'], 0);
  assert.ok(overdue(f.a, 5 * 60000));
  assert.deepEqual(Object.keys(releaseAll(f).a), ['shoeL']);
});
