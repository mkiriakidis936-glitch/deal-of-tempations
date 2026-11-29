import test from 'node:test';
import assert from 'node:assert/strict';
import { planSlotLinks, unplacedFiles } from '../src/lib/mediaManifestCore.js';

const entries = [
  { id: 'classic:hero', kind: 'image', filename: 'classic_hero.jpg', need: 'required', status: 'missing', url: '' },
  { id: 'villa:g1', kind: 'image', filename: 'villa_takeover_gallery_01.jpg', aliases: ['villa_gallery_01.jpg'], need: 'recommended', status: 'missing', url: '' },
  { id: 'emblem', kind: 'image', filename: 'brand_emblem.png', need: 'required', status: 'ok', url: '/media/old.png' },
  { id: 'poster', kind: 'image', filename: 'brand_poster.jpg', need: 'recommended', status: 'default', url: '/assets/x.jpg' },
];
const f = (name, modified = 1, kind = 'image') => ({ name, url: `/media/${name}`, kind, modified });

test('13.0.1 · ό,τι ανεβαίνει με όνομα θέσης μπαίνει μόνο του, και με «(1)», «copy», «-2»', () => {
  const plan = planSlotLinks(entries, [f('mf1-abc123-classic-hero-1.jpg'), f('mf2-abc124-villa-gallery-01-copy.jpg'), f('mf3-abc125-brand-poster.jpg')]);
  assert.deepEqual(plan.map((p) => p.entry.id).sort(), ['classic:hero', 'poster', 'villa:g1']);
});

test('13.0.1 · δεν αλλάζει γεμάτη θέση (εκτός αν το ζητήσεις) και σέβεται θέση που άδειασες', () => {
  assert.equal(planSlotLinks(entries, [f('mf1-abc123-brand-emblem.png')]).length, 0);
  assert.equal(planSlotLinks(entries, [f('mf1-abc123-brand-emblem.png')], { overwrite: true }).length, 1);
  assert.equal(planSlotLinks(entries, [f('mf1-abc123-classic-hero.jpg', 5)], { skip: { 'classic:hero': 10 } }).length, 0);
  assert.equal(planSlotLinks(entries, [f('mf1-abc123-classic-hero.jpg', 20)], { skip: { 'classic:hero': 10 } }).length, 1);
});

test('13.0.1 · ο νεότερος από διπλά αρχεία κερδίζει· «gallery-01» δεν μπερδεύεται με «gallery»', () => {
  const plan = planSlotLinks(entries, [f('a1-abc123-classic-hero.jpg', 1), f('a2-abc124-classic-hero.jpg', 9)]);
  assert.equal(plan[0].file.modified, 9);
  assert.equal(planSlotLinks(entries, [f('a1-abc123-villa-takeover-gallery.jpg')]).length, 0);
});

test('13.0.1 · αρχεία χωρίς θέση φαίνονται για να τα βάλεις κάπου', () => {
  const lib = [f('a1-abc123-img-2034.jpg'), f('x.png'), { ...f('old.png') }];
  assert.deepEqual(unplacedFiles(entries, lib, {}).map((x) => x.name), ['a1-abc123-img-2034.jpg', 'x.png']);
});
