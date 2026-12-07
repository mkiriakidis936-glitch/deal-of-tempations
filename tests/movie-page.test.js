import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESHOW_SEQUENCE, VIDEO_SLOTS } from '../src/data/mediaSlots.js';
import { galleryTargetOf, galleryTargetOfLibrary, placeInGallery, pickLightest } from '../src/lib/mediaManifestCore.js';

test('14.0.0 · pre-show σειρά και γκαλερί/διπλά', () => {
  for (const id of PRESHOW_SEQUENCE) assert.ok(VIDEO_SLOTS.some((v) => v.id === id), id);
  assert.deepEqual(galleryTargetOf('heist_03.jpg'), { gallery: 'heistPhotos', index: 2 });
  assert.equal(galleryTargetOf('heist_13.jpg'), null);
  assert.deepEqual(galleryTargetOfLibrary('mf1-abc123-pajama-12.jpg'), { gallery: 'pajamaPhotos', index: 11 });
  assert.deepEqual(placeInGallery(['a'], 2, 'c').list, ['a', '', 'c']);
  assert.equal(placeInGallery(['a'], 0, 'z').changed, false);
  assert.equal(pickLightest([{ name: 'x.jpeg', size: 900 }, { name: 'x.jpg', size: 100 }])[0].size, 100);
});
