import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { buildMediaManifest, needsAttention } = await import('../src/lib/mediaManifest.js');
const { nameKey, setGallerySlot } = await import('../src/lib/mediaManifestCore.js');
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('13.4.1 · Γκαλερί Site: θέσεις heist_01–12 και pajama_01–12 στον Χάρτη media', () => {
  const entries = buildMediaManifest({}, []);
  const gallery = entries.filter((e) => e.group === 'site_gallery');
  assert.equal(gallery.length, 24);
  const keys = new Set(entries.map((e) => nameKey(e.filename)));
  for (let n = 1; n <= 12; n += 1) {
    const nn = String(n).padStart(2, '0');
    assert.ok(keys.has(nameKey(`heist_${nn}.jpg`)), `heist_${nn}`);
    assert.ok(keys.has(nameKey(`pajama_${nn}.jpg`)), `pajama_${nn}`);
  }
  // προαιρετικές: δεν ανεβάζουν τον μετρητή «λείπουν» της Επισκόπησης
  assert.ok(gallery.every((e) => e.need === 'required' && needsAttention(e) === (e.status === 'missing'))); // 25.0.3 · κανόνας Α
});

test('13.4.1 · η θέση N της γκαλερί = η N-οστή φωτογραφία, με κενά ανάμεσα', () => {
  assert.deepEqual(setGallerySlot([], 4, '/media/h5.jpg'), ['', '', '', '', '/media/h5.jpg']);
  assert.deepEqual(setGallerySlot(['/a', '/b'], 0, '/c'), ['/c', '/b']);
  assert.deepEqual(setGallerySlot(['/a', '', '/c'], 2, ''), ['/a']);
  assert.deepEqual(setGallerySlot(undefined, 1, '/x'), ['', '/x']);
  const entries = buildMediaManifest({ heistPhotos: ['', '', '/media/h3.jpg'] }, [{ url: '/media/h3.jpg', name: 'h3.jpg', kind: 'image' }]);
  const h3 = entries.find((e) => e.id === 'heistPhotos:2');
  const h1 = entries.find((e) => e.id === 'heistPhotos:0');
  assert.equal(h3.filename, 'heist_03.jpg');
  assert.equal(h3.status, 'ok');
  assert.equal(h1.status, 'missing');
});

test('13.4.1 · ο Χάρτης γράφει τη γκαλερί μέσω setGallerySlot και το σβήσιμο αρχείου δεν μετακινεί θέσεις', () => {
  const map = read('../src/components/admin/AdminMediaMap.jsx');
  assert.match(map, /if \(entry\.galleryId\) \{\s*next\[entry\.galleryId\] = setGallerySlot\(/);
  const media = read('../src/components/admin/AdminMedia.jsx');
  assert.match(media, /POSITIONAL_LISTS = new Set\(\['gallery', 'heistPhotos', 'pajamaPhotos'\]\)/);
  assert.match(media, /list\.map\(\(src, i\) => !src \? null :/);
});

test('13.4.1 · το Site αγνοεί τις κενές θέσεις της γκαλερί', () => {
  const art = read('../src/data/brandArt.js');
  assert.match(art, /o\.heistPhotos\.filter\(str\)/);
  assert.match(art, /o\.pajamaPhotos\.filter\(str\)/);
});
