import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaUsage, mb } from '../src/lib/mediaUsage.js';

const lib = [
  { name: 'a.mp4', url: '/m/a.mp4', size: 20 * 1048576, kind: 'video' },
  { name: 'b.jpg', url: '/m/b.jpg', size: 300 * 1024, kind: 'image' },
  { name: 'c.jpg', url: '/m/c.jpg', size: 900 * 1024, kind: 'image' },
  { name: 'site.jpg', url: '/m/site.jpg', size: 100 * 1024, kind: 'image' },
];
test('χώρος: μεγαλύτερα, αχρησιμοποίητα, ανά τύπο', () => {
  const u = mediaUsage(lib, (url) => url === '/m/a.mp4', JSON.stringify({ heroImage: '/m/site.jpg' }));
  assert.equal(u.count, 4);
  assert.equal(u.largest[0].name, 'a.mp4');
  assert.deepEqual(u.unused.map((f) => f.name), ['c.jpg', 'b.jpg']); // το site.jpg χρησιμοποιείται στις ρυθμίσεις του Site
  assert.equal(u.byKind.image.count, 3);
  assert.equal(mb(20 * 1048576), '20MB');
  assert.equal(mb(300 * 1024), '0.3MB');
  assert.equal(mb(325218 * 1048576), '317.6GB');
});
