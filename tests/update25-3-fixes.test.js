// 25.0.3: στην Αναμονή δεν μπαίνουν ποτέ φωτογραφίες παικτριών/καλεσμένων ούτε των προγραμμάτων 365.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extraPhotosOf, setExtraPhotos, EXTRA_PHOTOS } from '../src/lib/extraPhotos.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const img = (n) => ({ kind: 'image', name: n, url: `/media/${n}` });

test('25.0.3 · Αναμονή: μόνο φωτογραφίες του Admin χωρίς θέση', () => {
  const lib = ['snap-A-1.jpg', 'look-A-1.jpg', 'selfie-A-1.jpg', 'public-x-1.jpg', 'plan365.jpg', 'site.jpg', 'slot.jpg', 'free-looks.jpg'].map(img);
  const out = extraPhotosOf([{ url: '/media/slot.jpg', need: 'required' }], [], lib, {}, '"/media/site.jpg"', ['/media/plan365.jpg']);
  assert.deepEqual(out, ['/media/free-looks.jpg']);
  setExtraPhotos(['/media/snap-A-1.jpg', '/media/free-looks.jpg']);
  assert.deepEqual([...EXTRA_PHOTOS], ['/media/free-looks.jpg']);
  setExtraPhotos([]);
});

test('25.0.3 · η λίστα περιμένει τα 365, η εναλλαγή τρέχει μόνο στην Αναμονή, ένα κουτί «Λείπουν»', () => {
  const m = read('src/components/admin/AdminMedia.jsx');
  assert.match(m, /otherText == null \|\| !media365\) return;/);
  assert.ok(m.indexOf('const [media365,') < m.indexOf('otherText, media365]'));
  assert.match(read('src/pages/TV.jsx'), /useRotation\([^\n]*state\?\.stage === 0\)/);
  assert.doesNotMatch(read('src/components/admin/AdminMediaMap.jsx'), /Λείπουν (υποχρεωτικά|προτεινόμενα|προαιρετικά)"/);
});
