import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const { buildMediaManifest, manifestSummary } = await import('../src/lib/mediaManifest.js');
const { MOVIE_VIDEO_ALLOWED } = await import('../src/data/lightMedia.js');
const { compressArgs } = await import('../server/videoCompress.js');
const { cellOf } = await import('../src/components/three/scenes/dungeonBoard.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('15.8.0 · μόνο 3 βίντεο στο παιχνίδι', () => {
  assert.deepEqual([...MOVIE_VIDEO_ALLOWED].sort(), ['vid_dond_final', 'vid_night', 'vid_opening']);
});

test('15.8.0 · Media: φαίνεται ΜΟΝΟ ό,τι εμφανίζεται πραγματικά· «λείπουν» μόνο τα απαραίτητα', () => {
  const e = buildMediaManifest({}, []);
  assert.ok(e.length < 300, `λιγότερες θέσεις (${e.length})`);
  assert.ok(!e.some((x) => x.group === 'scenes'), 'χωρίς τη βιβλιοθήκη σκηνών των παλιών modes');
  assert.ok(!e.some((x) => x.modeId && x.modeId !== 'deal_movie' && x.field?.startsWith('section:')), 'χωρίς φάσεις των παλιών modes');
  assert.ok(!e.some((x) => x.modeId && x.modeId !== 'deal_movie' && (x.field === 'trailer' || x.field === 'intro')), 'χωρίς trailers/intro ηπείρων');
  const sum = manifestSummary(e);
  assert.ok(sum.missingRequired + sum.missingRecommended < 60, `λογικός αριθμός ελλείψεων (${sum.missingRequired + sum.missingRecommended})`);
  assert.match(read('../src/components/admin/AdminMediaMap.jsx'), /useState\('attention'\)/);
});

test('15.8.0 · συμπίεση βίντεο: H.264 ≤1280px, faststart, ίδιο όνομα', () => {
  const a = compressArgs('in.mov', 'out.mp4');
  assert.ok(a.includes('libx264') && a.includes('+faststart') && a.includes('28'));
  assert.ok(a.some((x) => /min\(1280,iw\)/.test(x)));
  const media = read('../server/media.js');
  assert.match(media, /if \(kind === 'video'\) enqueueCompress\(UPLOAD_DIR, name\)/);
  assert.match(media, /r\.post\('\/compress', requireAdmin/);
});

test('15.8.0 · 3D ταμπλό: διαδρομή «φιδάκι» 3×6 χωρίς κενά', () => {
  for (let i = 1; i < 18; i += 1) {
    const a = cellOf(i - 1); const b = cellOf(i);
    assert.equal(Math.abs(a.row - b.row) + Math.abs(a.col - b.col), 1, `συνεχόμενα δωμάτια ${i - 1}→${i}`);
  }
  assert.match(read('../src/components/modes/MovieBoardTV.jsx'), /buildDungeonBoard/);
});

test('15.8.0 · πρόβα: δεν κολλάει (ξεκλείδωμα ενέργειας & άμεση κίνηση εικονικής)', () => {
  const src = read('../src/components/modes/ActCampaign.jsx');
  assert.match(src, /Date\.now\(\) - \(mg\.playerAction\.at \|\| 0\) > 6000/);
  assert.match(src, /botAction\(\{ cg: mg\.cg, players, think: 0 \}\)/);
});

test('15.8.0 · Site ποτέ άδειο & φόρμα στα ελληνικά', () => {
  const site = read('../src/components/site/SiteV2.jsx');
  assert.match(site, /export function sitePhotoPool/);
  assert.match(site, /setBroken/);
  assert.match(read('../src/pages/ModeForm.jsx'), /NAIL_COLORS\.find\(\(c\) => c\.id === form\.nailColor\)\?\.label/);
});

test('15.9.0 · όλες οι 3D σκηνές του παιχνιδιού με το σκηνικό δωματίου (πυρσοί, πέτρα, low-poly)', () => {
  for (const f of ['dice', 'wheel', 'dondStage', 'nameDrum', 'penaltyProp', 'podium', 'figure', 'gift', 'briefcase']) {
    assert.match(read(`../src/components/three/scenes/${f}.js`), /return dressDungeon\(THREE, /, f);
  }
  for (const f of ['globe', 'vault']) assert.match(read(`../src/components/three/scenes/${f}.js`), /lowPolyWarm\(THREE, scene\)/, f);
  const d = read('../src/components/three/dungeon.js');
  assert.match(d, /PointLight\(0xff9a3c/);
  assert.match(d, /flatShading: true/);
});

test('15.10.0 · ρεαλιστική φιγούρα (λεία ανατομία, πρόσωπο, δάχτυλα)', () => {
  const f = read('../src/components/three/scenes/figure.js');
  assert.match(f, /LatheGeometry/);
  assert.match(f, /MeshPhysicalMaterial\(\{ color: SKIN/);
  assert.match(f, /userData\.smooth = true/);
  assert.match(f, /const eyes = \[-1, 1\]\.map/);
  assert.match(read('../src/components/three/dungeon.js'), /m\.userData\?\.smooth/);
});

test('15.11.0 · ρεαλιστικά πιόνια-άνθρωποι στο ταμπλό', () => {
  const b = read('../src/components/three/scenes/dungeonBoard.js');
  assert.match(b, /LatheGeometry/);
  assert.match(b, /kneeL: lL\.knee/);
  assert.match(b, /p\.kneeL\.rotation\.x = /);
});

test('15.12.0 · ονόματα πιονιών, κάμερα ταμπλό, ζάρι TV, βαθμολογία κινητού, επανασύνδεση TV', () => {
  const b = read('../src/components/three/scenes/dungeonBoard.js');
  assert.match(b, /if \(!nm\) continue;/);
  assert.match(b, /list\.indexOf\(id\) \* 0\.2/);
  assert.match(b, /focusTo\.x = Math\.max\(-maxX, Math\.min\(maxX, focusTo\.x\)\)/);
  assert.match(read('../src/components/three/Dice3D.jsx'), /bleed = true/);
  assert.match(read('../src/components/modes/MovieBoardTV.jsx'), /bleed=\{false\}/);
  assert.match(read('../src/components/modes/ModeBriefing.jsx'), /if \(!me \|\| mg\.cg\) return null;/);
  assert.match(read('../src/components/modes/ModeMobile.jsx'), /cgRanking\(mg\.cg, players/);
  assert.match(read('../src/pages/TV.jsx'), /timer = setTimeout\(tryJoin, 4000\)/);
});
