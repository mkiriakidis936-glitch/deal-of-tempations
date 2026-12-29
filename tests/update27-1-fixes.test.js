import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isAppScreen } from '../src/lib/publicPaths.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('27.1.0 · φωτογραφία ανοίγματος: μόνο στις οθόνες της εφαρμογής, ποτέ σε πελάτισσες ή προεπισκοπήσεις', () => {
  for (const p of ['/', '/admin', '/admin/scene', '/tv', '/tv2', '/tv3', '/play', '/host', '/control']) assert.ok(isAppScreen(p), p);
  for (const p of ['/site', '/join/ABC', '/me/tok', '/villa', '/vip/x', '/live/x', '/rsvp/x', '/memories/x', '/login', '/forms', '/adminx', '/playground']) assert.ok(!isAppScreen(p), p);
  const rx = read('src/lib/publicPaths.js').match(/APP_SCREEN = (.+);/)[1];
  const html = read('index.html');
  assert.ok(html.includes(`window.self !== window.top || !${rx}.test(`), 'ίδιος κανόνας στο index.html');
  assert.match(read('src/lib/publicPaths.js'), /window\.self === window\.top/);
});

test('27.1.0 · VIP Unrated: χωρίς τα προφίλ δεν ξεκινά', () => {
  const v = read('src/components/modes/VIPUnratedMode.jsx');
  assert.ok(v.indexOf('if(failed&&!game.active') > 0 && v.indexOf('if(failed&&!game.active') < v.indexOf('onClick={()=>start(m.id)}'));
  assert.match(v, /Δοκίμασε ξανά/);
  assert.match(read('server/entities.js'), /'\/vip-access\/vault', requireAdmin/);
});

test('27.1.0 · αριθμοί prompt #1–#20 στις θέσεις ανοίγματος', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const f = P.files.indexOf('27.1.0_PROMPTS_20_ΑΝΟΙΓΜΑ');
  assert.ok(f > 0);
  for (let i = 1; i <= 20; i += 1) for (const e of ['jpg', 'jpeg']) assert.deepEqual(P.map[`open_${String(i).padStart(2, '0')}_16x9.${e}`], [f, i]);
});
