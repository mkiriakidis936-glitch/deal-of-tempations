// 25.0.1: «📋 Τι λείπει» και Χάρτης δείχνουν τον ίδιο αριθμό· οι νέες στάσεις του 4ου Τροχού έχουν ζεύγος κινητό/TV παντού.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('25.0.1 · «→ Θέσεις» δείχνει και τις παλιές ενσωματωμένες που μέτρησε ως «λείπουν»', () => {
  assert.match(read('src/components/admin/AdminMediaMap.jsx'), /pfile === initialPfile && e\.status === 'default'/);
  assert.match(read('src/components/admin/AdminMedia.jsx'), /setLayer=\{\(l\) => \{ setJump\(''\);/);
});

test('25.0.1 · κάθε νέα στάση έχει θέση κινητού & TV με αριθμό prompt', async () => {
  const { NEW_W4, WHEEL_PHOTO, MOVIE_MEGA_SECTIONS } = await import('../src/data/modes/movieMedia.js');
  const map = JSON.parse(read('src/data/promptIndex.json')).map;
  const ids = new Set(MOVIE_MEGA_SECTIONS.map((s) => s.id));
  assert.equal(NEW_W4.size, 10);
  for (const id of NEW_W4) {
    const f = WHEEL_PHOTO[id][0];
    assert.ok(ids.has(f) && ids.has(`${f}_tv`), id);
    assert.ok(map[`${f}.jpeg`] && map[`${f}_16x9.jpeg`], id);
  }
  assert.match(read('src/components/modes/MovieShowMobile.jsx'), /NEW_W4\.has\(item\.id\) \? '3\/4' : '4\/3'/);
});

test('25.0.1 · «Τι λείπει»: και οι θέσεις χωρίς αριθμό prompt (χωρίς καλοκαιρινούς ήχους), με ίδιο φίλτρο στον Χάρτη', async () => {
  const src = read('src/lib/mediaShape.js');
  assert.match(src, /!promptOf\(e\.filename\) && !\(layer === 'summer' && e\.kind === 'audio'\)/);
  assert.match(read('src/components/admin/AdminMedia.jsx'), /noPrompt\(e, layer\) \? \{ file: NO_PROMPT/);
  assert.match(read('src/components/admin/AdminMediaMap.jsx'), /pfile === NO_PROMPT \? !noPrompt\(e, layer\)/);
});
