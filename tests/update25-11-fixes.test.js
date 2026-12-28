// 25.1.1: το φόντο του Admin έχει αριθμούς prompt, ανήκει στο Admin και δεν βγαίνει ποτέ στην προβολή της βραδιάς.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVIE_MEGA_SECTIONS } from '../src/data/modes/movieMedia.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('25.1.1 · φόντο Admin: οθόνη «Admin» και αριθμοί prompt', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const file = P.files.indexOf('25.1.1_PROMPTS_ΦΟΝΤΟ_ADMIN');
  assert.deepEqual(P.map['bg_admin_16x9.jpeg'], [file, 1]);
  assert.deepEqual(P.map['bg_admin.jpg'], [file, 2]);
  for (const id of ['bg_admin', 'bg_admin_tv']) assert.deepEqual(MOVIE_MEGA_SECTIONS.find((s) => s.id === id).surfaces, ['admin']);
});

test('25.1.1 · η προβολή της βραδιάς δεν δείχνει φωτογραφίες του Admin', async () => {
  const { filmList } = await import('../src/lib/nightFilm.js');
  const list = filmList(() => 'x');
  assert.ok(list.length > 100);
  assert.equal(list.filter((x) => /^(bg_admin|admin_hero)/.test(x.slot)).length, 0);
});

test('25.1.1 · το φόντο μένει σταθερό στο μέγεθος της οθόνης (και στο iPhone)', () => {
  assert.match(read('src/pages/admin-v5.css'), /has-bg::after \{[^}]*position: fixed; inset: 0; z-index: -1/);
});
