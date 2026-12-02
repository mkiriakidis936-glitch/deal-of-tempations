import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeMovieConfig, publicMovieView, resolveSource, isSafeSource } from '../src/lib/moviePage.js';
import { PRESHOW_SEQUENCE, VIDEO_SLOTS } from '../src/data/mediaSlots.js';
import { galleryTargetOf, galleryTargetOfLibrary, placeInGallery, pickLightest } from '../src/lib/mediaManifestCore.js';

test('14.0.0 · /movie: ασφαλείς πηγές, κλειδωμένη χωρίς βίντεο, προεπιλογή PRE-MOVIE → Ταινία', () => {
  assert.ok(isSafeSource('slot:preMovieVideo') && isSafeSource('/media/a-b.mp4') && isSafeSource('mode:villa_takeover:trailer'));
  assert.ok(!isSafeSource('javascript:alert(1)') && !isSafeSource('/media/../x'));
  const cfg = sanitizeMovieConfig({ title: 'X', videos: [{ src: 'javascript:1' }, { src: 'slot:gameMovieVideo', title: 'Ταινία' }], ctaUrl: 'javascript:1', accent: 'red' });
  assert.equal(cfg.videos.length, 1); assert.equal(cfg.ctaUrl, ''); assert.equal(cfg.accent, '#E8C26B');
  const ov = { gameMovieVideo: '/media/m.mp4', preMovieVideo: '/media/p.mp4', modeMedia: { classic: { trailer: '/media/c.mp4' } } };
  assert.equal(resolveSource('mode:classic:trailer', ov), '/media/c.mp4');
  assert.deepEqual(publicMovieView(cfg, ov).videos.map((v) => v.url), ['/media/m.mp4']);
  assert.deepEqual(publicMovieView(sanitizeMovieConfig({}), ov).videos.map((v) => v.url), ['/media/p.mp4', '/media/m.mp4', '/media/c.mp4']);
  const locked = publicMovieView(cfg, ov, { unlocked: false, hasPassword: true });
  assert.equal(locked.locked, true); assert.equal(locked.videos.length, 0);
  assert.equal(publicMovieView(sanitizeMovieConfig({ enabled: false }), ov).videos.length, 0);
});

test('14.0.0 · pre-show σειρά και γκαλερί/διπλά', () => {
  for (const id of PRESHOW_SEQUENCE) assert.ok(VIDEO_SLOTS.some((v) => v.id === id), id);
  assert.deepEqual(galleryTargetOf('heist_03.jpg'), { gallery: 'heistPhotos', index: 2 });
  assert.equal(galleryTargetOf('heist_13.jpg'), null);
  assert.deepEqual(galleryTargetOfLibrary('mf1-abc123-pajama-12.jpg'), { gallery: 'pajamaPhotos', index: 11 });
  assert.deepEqual(placeInGallery(['a'], 2, 'c').list, ['a', '', 'c']);
  assert.equal(placeInGallery(['a'], 0, 'z').changed, false);
  assert.equal(pickLightest([{ name: 'x.jpeg', size: 900 }, { name: 'x.jpg', size: 100 }])[0].size, 100);
});
