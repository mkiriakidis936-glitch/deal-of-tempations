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
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const { sizedUrl } = await import('../src/lib/movieArt.js');
const { focalOf, baseUrl } = await import('../src/lib/photoFit.js');
const prompts = JSON.parse(read('../src/data/mediaPrompts.json'));

// Η σελίδα του Admin είναι JSX· τα καθαρά κομμάτια της ελέγχονται εδώ αντιγράφοντας τη λογική από το ίδιο αρχείο.
const src = read('../src/components/admin/MediaReview.jsx');

test('32.9.4 · Χάρτης πρόβας: καρτέλα στο Admin, σειρά βραδιάς, πρόοδος, Τοίχος οθονών, έγκριση, διπλότυπα, zip', () => {
  const am = read('../src/components/admin/AdminMedia.jsx');
  assert.match(am, /id: 'review', label: '🎬 Χάρτης πρόβας'/);
  assert.match(am, /section === 'review' && <MediaReview/);
  for (const k of ['📋 Χάρτης πρόβας', '🖼️ Τοίχος οθονών', '👁 Δεν έχω δει', '⧉ Διπλότυπα', '⬇ Όλα τα media σε zip', '✓ Εγκρίθηκε', '📋 Αντιγραφή prompt', 'photoOk']) assert.ok(src.includes(k), k);
  const order = src.match(/export const NIGHT_ORDER = \[([\s\S]*?)\];/)[1];
  const groups = [...order.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(groups.indexOf('🎬 Πράξεις') < groups.indexOf('🎡 Ποινές τροχού'));
  assert.ok(groups.indexOf('🎡 Ποινές τροχού') < groups.indexOf('🎰 Slot Arena'));
  assert.ok(groups.indexOf('👰 Bachelorette — Ξεκίνημα') < groups.indexOf('👰 Bachelorette — Φινάλε'));
});

test('32.9.4 · prompt για κάθε θέση που λείπει (+ σούβλα) · και στο «Ανά θέμα»', () => {
  for (const f of ['wheel_souvla', 'gx_jail_souvla', 'gx_jail_souvla_16x9', 'gx_ambush_souvla', 'gx_ambush_souvla_16x9', 'bach_cr_souvla', 'bach_cr_souvla_16x9']) assert.ok(prompts[f], f);
  assert.ok(Object.keys(prompts).length >= 430);
  for (const p of Object.values(prompts)) assert.ok(p.length > 200);
  const names = new Set(buildMediaManifest({}, null).map((e) => String(e.filename || '').replace(/\.(jpe?g|png)$/i, '')));
  assert.ok(Object.keys(prompts).filter((k) => names.has(k)).length >= 430, 'τα prompts ταιριάζουν με θέσεις του Admin');
  assert.match(read('../src/components/admin/PhotoThemes.jsx'), /prompts=\{prompts\}/);
});

test('32.9.4 · ελαφριές εκδόσεις: κινητό 1080 · TV/Tablet 1920 · Admin το αρχικό · ίδιο κάδρο', () => {
  assert.equal(sizedUrl('/media/a-1-x.jpg', '/play'), '/media/a-1-x.jpg?w=1080');
  assert.equal(sizedUrl('/media/a-1-x.jpg', '/tv'), '/media/a-1-x.jpg?w=1920');
  assert.equal(sizedUrl('/media/a-1-x.png', '/'), '/media/a-1-x.png?w=1920');
  assert.equal(sizedUrl('/media/a-1-x.jpg', '/admin'), '/media/a-1-x.jpg');
  assert.equal(sizedUrl('/brand/x.jpg', '/tv'), '/brand/x.jpg');
  assert.equal(sizedUrl('/media/a-1-x.svg', '/tv'), '/media/a-1-x.svg');
  assert.equal(baseUrl('/media/a.jpg?w=1080'), '/media/a.jpg');
  assert.equal(focalOf('/media/feet-x.jpg?w=1080').subject, 'feet');
  const srv = read('../server/media.js');
  assert.ok(srv.includes("imageVariant, // 32.9.4"));
  assert.match(srv, /VARIANT_WIDTHS = new Set\(\[720, 1080, 1920\]\)/);
  assert.match(srv, /r\.post\('\/export-named', requireAdmin/);
});
