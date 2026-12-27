// 365: το ΣΤΟΠ μένει μπροστά στο κινητό και οι φωτογραφίες των προγραμμάτων δεν προτείνονται για σβήσιμο.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unplacedFiles, staleDuplicates } from '../src/lib/mediaManifestCore.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('365 · η σκηνή στο κινητό έχει δικό της ΣΤΟΠ μέσα στο ίδιο επίπεδο', () => {
  const live = read('src/experience365/Live.jsx');
  const overlay = live.slice(live.indexOf('<div className="overlay365">'));
  assert.match(overlay, /screen==='phone'&&update&&[^<]*<SafetyBar [^\n]*mg:\{stop:true,stopAt:Date\.now\(\),stopBy:playerId\}/);
  assert.match(read('src/pages/Play.jsx'), /<Console365 screen="phone" update=\{updateState\}/);
  assert.match(read('src/experience365/ui.css'), /\.dock365\.host\{bottom:132px\}/);
});

test('365 · φωτογραφία που χρησιμοποιεί μόνο ένα πρόγραμμα δεν προτείνεται για σβήσιμο', () => {
  const lib = ['a', 'b'].map((n) => ({ url: `/media/${n}.jpg`, name: `${n}.jpg`, kind: 'image' }));
  const urls = (other) => unplacedFiles([], lib, {}, other).map((f) => f.url);
  assert.deepEqual(urls({ season: {}, plans365: ['/media/a.jpg'] }), ['/media/b.jpg']);
  assert.deepEqual(urls({ season: {}, plans365: lib.map((f) => f.url) }), []);
  assert.deepEqual(staleDuplicates([], lib, {}, { plans365: ['/media/a.jpg'] }), []);
  assert.match(read('src/components/admin/AdminMedia.jsx'), /\|\| !media365 \|\| media365\.includes\(url\)/);
});
