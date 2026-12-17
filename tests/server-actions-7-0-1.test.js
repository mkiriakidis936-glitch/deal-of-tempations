import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 7.0.1 · Κάθε ενέργεια κινητού που χειρίζεται το παιχνίδι (movieActions) ΠΡΕΠΕΙ να είναι και στη λίστα του server,
// αλλιώς το κουμπί στο κινητό δεν κάνει τίποτα τη βραδιά (έτσι έλειπαν τα cg_trial_choice & cg_mbox).
const srv = fs.readFileSync(new URL('../server/entities.js', import.meta.url), 'utf8');
const list = srv.slice(srv.indexOf('const actionTypes = new Set(['), srv.indexOf(']);', srv.indexOf('const actionTypes = new Set([')));
const allowed = new Set([...list.matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]));
const handled = new Set([...fs.readFileSync(new URL('../src/lib/movieActions.js', import.meta.url), 'utf8').matchAll(/a\.type === '(cg_[a-z_0-9]+)'/g)].map((m) => m[1]));
const sent = new Set();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => {
  const p = `${d}/${f.name}`;
  if (f.isDirectory()) walk(p); else if (/\.(jsx?|mjs)$/.test(f.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/sendAction\(\s*'(cg_[a-z_0-9]+)'/g)) sent.add(m[1]);
});
walk(fileURLToPath(new URL('../src', import.meta.url)));

test('7.0.1 · κάθε ενέργεια που στέλνει το κινητό επιτρέπεται από τον server', () => {
  assert.deepEqual([...sent].filter((t) => !allowed.has(t)), []);
});
test('7.0.1 · κάθε ενέργεια που χειρίζεται το παιχνίδι επιτρέπεται από τον server', () => {
  assert.deepEqual([...handled].filter((t) => !allowed.has(t)), []);
});
