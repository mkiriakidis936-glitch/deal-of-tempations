// 26.1.1 · Οι «…_summer» φωτογραφίες πάνε μόνες τους στις Καλοκαιρινές, από όποια σελίδα του Χάρτη κι αν τις ρίξεις.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) { if (spec.startsWith('@/')) { const p = path.join(root, spec.slice(2)); return next(pathToFileURL(/\.(js|json)$/.test(p) ? p : `${p}.js`).href, ctx); } return next(spec, ctx); } });
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const { asSummer, bundleLayers } = await import('../src/lib/bundleLayers.js');
const { nameKey, galleryTargetOf } = await import('../src/lib/mediaManifestCore.js');

const winter = buildMediaManifest({}, []);
const lists = { winter, summer: asSummer(winter) };
const SUMMER = { 'wallpaper_tv_summer_16x9.jpeg': 'wallpaperTv', 'wallpaper_tablet_4x3_summer.jpeg': 'wallpaperTablet', 'bg_admin_summer.jpeg': 'bg_admin', 'bg_admin_summer_16x9.jpeg': 'bg_admin_tv' };

test('26.1.1 · οι 4 καλοκαιρινές βρίσκουν τη θέση τους και από τις δύο σελίδες', () => {
  for (const page of ['winter', 'summer']) {
    const b = bundleLayers(lists, page, nameKey);
    for (const [file, id] of Object.entries(SUMMER)) {
      assert.equal(b.layerOf(file), 'summer');
      const [e] = b.wantOf(file);
      assert.ok(e && e.layer === 'summer' && (e.id.endsWith(id) || e.field === `section:${id}`), `${page} ${file} → ${e?.id}`);
    }
    for (const file of ['wallpaper_tv_16x9.jpeg', 'wallpaper_tablet_4x3.jpeg']) assert.equal(b.wantOf(file)[0]?.layer, 'winter');
  }
});

test('26.1.1 · ΚΑΘΕ όνομα πάει στη δική του εποχή (και τα πολύ μεγάλα)', () => {
  for (const page of ['winter', 'summer']) {
    const b = bundleLayers(lists, page, nameKey);
    const wrong = [];
    for (const l of ['winter', 'summer']) for (const e of lists[l]) if (e.filename && !galleryTargetOf(e.filename) && b.layerOf(e.filename) !== l) wrong.push(`${l}:${e.filename}`);
    assert.deepEqual(wrong, []);
  }
  assert.ok(winter.every((e) => !e.filename || !galleryTargetOf(asSummer([e])[0].filename)));
});
