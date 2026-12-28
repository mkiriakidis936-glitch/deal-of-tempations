// 25.0.2: «Αντικατάσταση» ανοίγει τη σωστή θέση· φωτογραφία σε χρήση από 365 δεν γράφει «Χωρίς θέση»· πλήρης οθόνη πάνω από το μενού.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/admin/AdminMedia.jsx', import.meta.url), 'utf8');

test('25.0.2 · «↺ Αντικατάσταση» φιλτράρει τον Χάρτη στη θέση της φωτογραφίας', () => {
  const maps = src.match(/<AdminMediaMap [^\n]*/g);
  assert.equal(maps.length, 2);
  for (const m of maps) {
    assert.equal(m.match(/initialQ=/g).length, 1);
    assert.match(m, /initialQ=\{jumpQ \|\| \(jump \? '' : searchQ\)\}/);
  }
});

test('25.0.2 · «Χωρίς θέση» μόνο όσες δεν χρησιμοποιεί τίποτα (ούτε Site, ούτε 365)', () => {
  assert.match(src, /!media365 \|\| extra === null \|\| media365\.includes\(x\.url\) \|\| rest\.includes\(x\.url\) \|\| extra\.includes\(x\.url\)/);
  assert.match(src, /'Χωρίς θέση', \(x\) => !x\.where\.length && !x\.elsewhere/);
  assert.match(src, /<MyPhotos [^\n]*media365=\{media365\}/);
});

test('25.0.2 · «Οι φωτογραφίες μου» δεν δείχνει όσες έστειλαν παίκτριες & καλεσμένοι', () => {
  assert.ok(src.includes('!/^(snap|look|public)-/.test(x.name)'));
});
