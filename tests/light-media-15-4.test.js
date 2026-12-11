import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) { const base = path.join(SRC, spec.slice(2)); for (const c of [base, `${base}.js`, `${base}.jsx`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx); }
  return next(spec, ctx);
} });
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const { MOVIE_VIDEO_ALLOWED } = await import('../src/data/lightMedia.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('15.4.0 · μόνο τα βίντεο του PDF χρειάζονται', () => {
  const entries = buildMediaManifest({}, []);
  const videos = entries.filter((e) => e.kind === 'video');
  const needed = videos.filter((e) => e.need !== 'inactive' && e.need !== 'optional');
  for (const e of needed) assert.ok(MOVIE_VIDEO_ALLOWED.has(e.field?.slice(8)), `${e.id} δεν πρέπει να χρειάζεται`);
  assert.ok(!entries.some((e) => e.id === 'gameMovieVideo'), 'η σελίδα βίντεο καταργήθηκε· η θέση της δεν εμφανίζεται');
  // 15.8.0 · τα περιττά βίντεο ΔΕΝ εμφανίζονται καν στη λίστα· μένουν μόνο ελάχιστα
  assert.ok(entries.every((e) => e.need !== 'inactive'), 'καμία ανενεργή θέση στη λίστα');
  assert.ok(videos.length <= 16, `πολύ λίγα βίντεο (${videos.length})`); // 4.0.0 · + τα 10 «Βίντεο 4.0»
});

test('15.4.0 · το app δεν φορτώνει βίντεο σόου/ταινίας/trailers', () => {
  assert.match(read('../src/data/brandArt.js'), /for \(const id of \['welcomeVideo', 'countdownVideo', 'gameIntroVideo', \.\.\.SHOW_VIDEO_IDS\]\) FILM\[id\] = '';/);
  assert.match(read('../src/lib/movieArt.js'), /VIDEO_SLOT_IDS\.has\(id\) && !MOVIE_VIDEO_ALLOWED\.has\(id\)/);
  assert.match(read('../src/components/admin/AdminMediaMap.jsx'), /📷 TXT — φωτογραφίες που χρειάζονται/);
});
