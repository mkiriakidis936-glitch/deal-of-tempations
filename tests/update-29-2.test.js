// 29.2.0 · «📸 Ανά θέμα»: πρώτα όσα λείπουν, κινητό & TV μαζί, εκδόσεις (παλιές & νέες), δανεικά.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const T = await import('../src/lib/photoThemes.js');
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const { ALL_V21_PHOTOS, PHOTO_ALIAS } = await import('../src/data/modes/v21Media.js');
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('29.2 · θέματα: κινητό & TV στο ίδιο θέμα, πρώτα όσα λείπουν', () => {
  const themes = T.sortThemes(T.buildThemes(buildMediaManifest({})));
  const glam = themes.find((t) => t.base === 'bach_glam_board');
  assert.equal(glam.phone.filename, 'bach_glam_board.jpg');
  assert.equal(glam.tv.filename, 'bach_glam_board_16x9.jpg');
  const v22 = themes.find((t) => t.base === 'v22_t4_tic_tac_toe');
  assert.ok(v22.phone && v22.tv);
  const states = themes.map((t) => t.state);
  assert.deepEqual(states, [...states].sort((a, b) => a - b), 'πρώτα όσα λείπουν');
  const st = T.themeStats(themes);
  assert.ok(st.themes > 300 && st.slots > st.themes);
});

test('29.2 · εκδόσεις: ίδιο όνομα στη βιβλιοθήκη + ιστορικό, η ενεργή πρώτη', () => {
  const e = { id: 'deal_movie:section:bach_glam_pong', filename: 'bach_glam_pong.jpg', url: '/media/b-222222-bach-glam-pong.jpg' };
  const library = [
    { name: 'a-111111-bach-glam-pong.jpg', url: '/media/a-111111-bach-glam-pong.jpg', kind: 'image', modified: 1 },
    { name: 'b-222222-bach-glam-pong.jpg', url: '/media/b-222222-bach-glam-pong.jpg', kind: 'image', modified: 2 },
    { name: 'c-333333-bach-glam-pong-1.jpg', url: '/media/c-333333-bach-glam-pong-1.jpg', kind: 'image', modified: 3 },
    { name: 'd-444444-bach-glam-pong-16x9.jpg', url: '/media/d-444444-bach-glam-pong-16x9.jpg', kind: 'image', modified: 4 },
  ];
  const v = T.versionsOf(e, { ov: { photoHistory: { [e.id]: ['/media/old.jpg'] } }, library });
  assert.equal(v[0], e.url);
  assert.ok(v.includes('/media/a-111111-bach-glam-pong.jpg') && v.includes('/media/c-333333-bach-glam-pong-1.jpg') && v.includes('/media/old.jpg'));
  assert.ok(!v.includes('/media/d-444444-bach-glam-pong-16x9.jpg'), 'η TV δεν μπαίνει στις εκδόσεις του κινητού');
  const ov = T.withHistory({}, e, '/media/new.jpg');
  assert.deepEqual(ov.photoHistory[e.id], [e.url], 'η προηγούμενη κρατιέται');
  assert.deepEqual(T.dropFromHistory(ov, e.id, e.url).photoHistory, {});
});

test('29.2 · δανεικά: όλα τα θέματα του PHOTO_ALIAS, με «Δώσε δική της»', () => {
  const lent = T.borrowedThemes(ALL_V21_PHOTOS, PHOTO_ALIAS, () => '');
  assert.equal(lent.length, ALL_V21_PHOTOS.filter(([, s]) => PHOTO_ALIAS[s]).length);
  assert.ok(lent.length > 50);
  const one = lent[0];
  assert.equal(one.phone.field, `section:${one.base}`);
  assert.equal(one.tv.field, `section:${one.base}_tv`);
  assert.ok(one.phone.borrowed.from && one.tv.borrowed.from.endsWith('_tv'));
  assert.ok(!lent.some((t) => t.base.startsWith('v22_')), 'τα 10 Παιχνίδια έχουν πλέον δικές τους');
});

test('29.2 · Admin → Φωτογραφίες: «📸 Ανά θέμα» δίπλα στο «Όλες οι θέσεις», πρώτο', () => {
  const m = read('src/components/admin/AdminMedia.jsx');
  assert.match(m, /id: 'theme', label: '📸 Ανά θέμα'/);
  assert.match(m, /useState\('missing'\)/); // 25.0.1 · πρώτα «📋 Τι λείπει», μετά «📸 Ανά θέμα»
  assert.match(m, /<PhotoThemes ov=\{ov\} library=\{library\}/);
  assert.match(m, /id: 'map', label: '🧭 Όλες οι θέσεις'/);
  const c = read('src/components/admin/PhotoThemes.jsx');
  assert.match(c, /useState\('missing'\)/);
  assert.match(c, /Δώσε δική της/);
  assert.match(c, /Εκδόσεις/);
});
