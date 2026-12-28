import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const map = readFileSync(new URL('../src/components/admin/AdminMediaMap.jsx', import.meta.url), 'utf8');

// Η groupCounts ζει μέσα στο .jsx: την «βγάζουμε» ως καθαρή συνάρτηση για να ελέγξουμε τους μετρητές.
const src = map.slice(map.indexOf('export function groupCounts'), map.indexOf('export function setEntryValue'));
const groupCounts = new Function(`${src.replace('export function', 'function')}; return groupCounts;`)();

const e = (group, status, need = 'optional', surfaces = ['tv']) => ({ group, status, need, surfaces });
const entries = [
  e('a', 'ok'), e('a', 'default', 'required'), e('a', 'missing', 'required'), e('a', 'broken'), e('a', 'missing'),
  e('a', 'missing', 'inactive'), e('b', 'ok', 'required', ['site']), e('b', 'ok', 'optional', ['site']),
];

test('15.0.0 · Media: η ενσωματωμένη εικόνα ΔΕΝ μετρά «έτοιμη» και φαίνεται πόσα λείπουν ανά καρτέλα', () => {
  const a = groupCounts(entries, 'a');
  assert.deepEqual(a, { total: 5, uploaded: 1, builtIn: 1, missing: 3, needed: 2 }); // σβησμένο = λείπει και χρειάζεται
  assert.deepEqual(groupCounts(entries, 'b'), { total: 2, uploaded: 2, builtIn: 0, missing: 0, needed: 0 }); // «✓ Όλα έτοιμα»
  assert.equal(groupCounts(entries, 'all', 'site').total, 2); // σέβεται το φίλτρο οθόνης
});

test('15.0.0 · Media: το φίλτρο «Όλα όσα λείπουν» δείχνει και τις θέσεις με σβησμένο αρχείο', () => {
  assert.match(map, /status === 'missing' && !\(\['missing', 'broken'\]\.includes\(e\.status\)/);
  assert.match(map, /✓ Όλα έτοιμα/);
  assert.match(map, /✕ λείπουν \{c\.needed\}/); // 15.8.0 · μόνο όσα πραγματικά χρειάζονται
});

test('27.0.1 · Media: οι ήχοι δεν μετράνε πουθενά', () => {
  const list = [...entries, { ...e('sounds', 'missing'), builtinSound: true }, { ...e('sounds', 'broken'), builtinSound: true }, { ...e('sounds', 'ok'), builtinSound: true }];
  assert.deepEqual(groupCounts(list, 'all'), groupCounts(entries, 'all'));
  assert.deepEqual(groupCounts(list, 'sounds'), { total: 0, uploaded: 0, builtIn: 0, missing: 0, needed: 0 });
  for (const [f, re] of [['src/components/admin/AdminMedia.jsx', /e\.filename && !isSoundEntry\(e\)/g], ['src/components/admin2/StudioChecks.jsx', /!isSoundEntry\(e\)/g]]) assert.equal(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').match(re)?.length, 2, f);
  assert.match(map, /const all = c\.total > 0 && c\.uploaded === c\.total/);
  assert.match(map, /status === 'missing' && isSoundEntry\(e\)\) return false/);
});
