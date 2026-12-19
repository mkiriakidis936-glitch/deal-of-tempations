import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) { if (spec.startsWith('@/')) { const p = path.join(root, spec.slice(2)); return next(pathToFileURL(p.endsWith('.js') ? p : `${p}.js`).href, ctx); } return next(spec, ctx); } });
import { readFileSync } from 'node:fs';
const F = await import('../src/lib/nightFilm.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('33.3.0 · 🎞️ Ταινία: σειρά βραδιάς, παύση, επόμενη, τέλος', () => {
  const t = F.filmThemes();
  assert.ok(t.length > 300, `θέματα ${t.length}`);
  const ranks = t.map((x) => F.filmRank(x.group));
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), 'με τη σειρά της βραδιάς');
  assert.ok(F.filmRank('🎬 Πράξεις') < F.filmRank('⛓️ Γύροι & δοκιμασίες') && F.filmRank('🎡 Ποινές τροχού') < F.filmRank('🔒 Lockdown & Heels'));
  const art = (id) => (id.startsWith('lk_') ? `/media/${id}.jpg` : '');
  const list = F.filmList(art);
  assert.ok(list.length >= 38 && list.every((x) => x.group === '🔒 Lockdown & Heels'));
  let cg = F.filmStart({}, 1000);
  assert.equal(F.filmIndex(cg.film, 1000), 0);
  assert.equal(F.filmIndex(cg.film, 1000 + 5000 * 3 + 10), 3);
  cg = F.filmPause(cg, 1000 + 5000 * 3 + 10);
  assert.equal(F.filmIndex(cg.film, 999999), 3);
  cg = F.filmGo(F.filmResume(cg, 50000), 7, 50000);
  assert.equal(F.filmIndex(cg.film, 50000), 7);
  assert.ok(F.filmDone(cg.film, 8, 50000 + 5000 + 1));
  assert.equal(F.filmStop(cg).film, null);
  const chk = F.filmCheck(art);
  assert.ok(chk.some((x) => !x.url && x.missing), 'όσα λείπουν έχουν όνομα αρχείου');
});


test('33.3.0 · Admin & Tablet: έλεγχος βραδιάς, αναζήτηση, ανέβασμα με έλεγχο, ένα κουμπί, αλλαγή με ένα πάτημα', () => {
  assert.match(read('src/components/admin2/TonightPage.jsx'), /Νέο παιχνίδι/);
  assert.match(read('src/pages/Admin.jsx'), /CONTENT_SEARCH/);
  assert.match(read('src/components/admin/AdminMediaMap.jsx'), /Έλεγχος πριν το ανέβασμα/);
  assert.match(read('src/components/admin/AdminMedia.jsx'), /▶ Δες την ταινία/);
  const sc = read('src/components/tablet/StoryConsole.jsx');
  assert.match(sc, /▶ ΕΠΟΜΕΝΟ: \{plan\.label\}/);
  assert.match(sc, /sc-quick/);
  assert.match(sc, /'ΤΑΙΝΙΑ'/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /<FilmTV cg=\{cg\} \/>/);
  assert.match(read('src/components/admin/AdminRehearsal.jsx'), /Φωτογραφίες ανά κομμάτι/);
});
