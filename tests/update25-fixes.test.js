// 25.0.0: ο καθαρισμός καλοκαιρινών δεν σβήνει φωτογραφίες των 365, το ΣΤΟΠ μένει, και σβησμένη ενότητα του site δεν ξαναμπαίνει.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('25.0.0 · καθαρισμός παλιών καλοκαιρινών: τα αρχεία των προγραμμάτων 365 μένουν', () => {
  const src = read('src/components/admin/AdminMedia.jsx');
  assert.match(src, /if \(used\.includes\(u\) \|\| media365\.includes\(u\)\) continue;/);
  assert.match(src, /<SummerCleanup [^\n]*busy=\{!!busy \|\| !media365\}/);
});

test('25.0.0 · οι νέες σκηνές χειρίζονται από το Tablet και κρατούν το ΣΤΟΠ στο κινητό', () => {
  const live = read('src/experience365/Live.jsx');
  assert.match(live, /s\.stage&&!s\.stage\.done\?<Host25 /);
  assert.match(live, /screen==='phone'&&update&&[^\n]*<SafetyBar /);
});

test('25.0.0 · site: νέο περιεχόμενο έχει το σημάδι v25, ώστε σβησμένη ενότητα να μην ξαναμπαίνει', () => {
  const src = read('src/site23/model.js');
  assert.match(src.slice(src.indexOf('export function defaultContent')), /v25: true/);
  assert.match(src, /if \(!c \|\| c\.v25\) return c;/);
});
