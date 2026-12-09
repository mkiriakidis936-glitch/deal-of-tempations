// 27.0.0 · Βήμα 9: 📸 Paparazzi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canSnap, snapCaption, liveSnap, SNAP_SHOW_MS } from '../src/lib/paparazzi.js';
import { nightBookData, nightBookHtml } from '../src/lib/nightBook.js';
import * as E from '../src/lib/campaignEngine.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('Paparazzi μόνο την ώρα δοκιμασίας ΑΛΛΗΣ παίκτριας', () => {
  const cg = { trial: { id: 'x_wire', pid: 'a', done: false } };
  assert.equal(canSnap(cg, 'b'), true);
  assert.equal(canSnap(cg, 'a'), false);
  assert.equal(canSnap({ trial: { ...cg.trial, done: true } }, 'b'), false);
  assert.equal(canSnap({}, 'b'), false);
});

test('λεζάντα, εμφάνιση στην TV και Βιβλίο της Βραδιάς', () => {
  const s = { url: '/media/snap-x.jpg', by: 'b', at: 1000, trial: { id: 'x_wire', pid: 'a' } };
  assert.match(snapCaption(s, players), /από την Βίκυ · .* της Άννα/);
  assert.equal(liveSnap([s], 1000 + SNAP_SHOW_MS - 1), s);
  assert.equal(liveSnap([s], 1000 + SNAP_SHOW_MS + 1), null);
  const cg = E.initCampaign(players, { format: 'quick', now: 1 });
  const b = nightBookData(cg, players, { snaps: [s] });
  assert.equal(b.snaps.length, 1);
  assert.match(nightBookHtml(b), /PAPARAZZI/);
});

test('server: Paparazzi μόνο σε δοκιμασία άλλης, όριο ανά κινητό', () => {
  const src = readFileSync(new URL('../server/entities.js', import.meta.url), 'utf8');
  assert.match(src, /kind === 'snap'/);
  assert.match(src, /tr\.pid !== playerId/);
  assert.match(src, /bKey = `\$\{ip\}:/);
});
