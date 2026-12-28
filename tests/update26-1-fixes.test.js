// 26.1.1: «Ετοίμασε συσκευές» (TV, σωστή πρόοδος, μόνο τα δικά της), ☀️ ευανάγνωστο, ελαφριές εκδόσεις σβήνονται, αριθμοί prompt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('26.1 · η TV ετοιμάζεται και στην κανονική βραδιά, όχι μόνο στο The Black Tower', () => {
  assert.equal(read('src/pages/TV.jsx').match(/<PrefetchBadge /g).length, 2);
});

test('26.1 · πρόοδος: 100% μόνο αν κατέβηκαν όλα, κάθε συσκευή τα δικά της', async () => {
  const src = read('src/lib/prefetch.js');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)).replaceAll('export ', '');
  const run = new Function(`${cut('export async function runPrefetch', '// Σε κάθε συσκευή: όταν')} return runPrefetch;`)();
  const usedOn = new Function(`${cut('const SURFACE', 'export function prefetchList')} return usedOn;`)();
  const list = { images: ['a', 'b', 'c'], sounds: ['s'] };
  const ok = async () => true;
  assert.deepEqual(await run(null, undefined, 'tv', { list, img: ok, any: ok }), { total: 4, done: 4, pct: 100, complete: true });
  const bad = await run(null, undefined, 'tv', { list, img: async (u) => u !== 'b', any: ok });
  assert.equal(bad.complete, false); assert.equal(bad.pct, 75);
  let n = 0;
  const cutOff = await run(null, () => n > 1, 'tv', { list, img: async () => { n += 1; return true; }, any: ok });
  assert.equal(cutOff.complete, false);
  assert.equal(usedOn({ surfaces: ['tv'] }, 'play'), false);
  assert.equal(usedOn({ surfaces: ['admin'] }, 'play'), false);
  assert.equal(usedOn({ surfaces: ['mobile'] }, 'play'), true);
  assert.equal(usedOn({}, 'tablet'), true);
});

test('26.1 · ☀️ τα φωτεινά χρώματα μένουν μέσα στις φωτεινές σελίδες', () => {
  const css = read('src/design/device-summer.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{/g)) assert.match(m[1], /\.dot-lobby, \.ui-page:not\(\.mode-shell\)/);
});

test('26.1 · σβήνοντας φωτογραφία σβήνονται και οι ελαφριές εκδόσεις της', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dot-v-'));
  const old = process.env.UPLOAD_DIR;
  process.env.UPLOAD_DIR = dir;
  process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
  process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
  try {
    const { removeVariants } = await import('../server/media.js');
    for (const w of ['1080', '1920']) { fs.mkdirSync(path.join(dir, '.v', w), { recursive: true }); for (const f of ['x.jpg.jpg', 'y.jpg.jpg']) fs.writeFileSync(path.join(dir, '.v', w, f), '1'); }
    await removeVariants('x.jpg');
    for (const w of ['1080', '1920']) assert.deepEqual(fs.readdirSync(path.join(dir, '.v', w)), ['y.jpg.jpg']);
  } finally { if (old === undefined) delete process.env.UPLOAD_DIR; else process.env.UPLOAD_DIR = old; fs.rmSync(dir, { recursive: true, force: true }); }
});

test('26.1 · αριθμοί prompt #1–#4 για τις ταπετσαρίες', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const f = P.files.indexOf('26.1.0_PROMPTS_ΦΟΝΤΟ_TABLET_TV');
  ['wallpaper_tablet_4x3', 'wallpaper_tv_16x9', 'wallpaper_tablet_4x3_summer', 'wallpaper_tv_summer_16x9'].forEach((n, i) => assert.deepEqual(P.map[`${n}.jpg`], [f, i + 1]));
});

test('26.1 · η ταπετσαρία Tablet & TV δεν καλύπτεται από τα σκούρα φόντα (body, σελίδες)', () => {
  const css = read('src/app.css');
  const strong = ':root:not(:has(#admin-root)) body[data-wallpaper]';
  assert.ok(css.includes(`${strong}.dot-mobile-experience .ui-page:not(.mode-shell):not(.dot-lobby) { background: transparent !important; }`));
  assert.ok(css.includes(`${strong}:is(.dot-tablet-experience, .dot-tv-experience),`));
  assert.ok(css.includes(`${strong}:not(.is-summer):is(.dot-tablet-experience, .dot-tv-experience) .ui-page:not(.mode-shell) { background: transparent !important; }`));
});
