// 28.2.0 · 🗺️ Η ΟΔΟΣ
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as O from '../src/odos/odos.js';
import { TIE_POSES } from '../src/auction/auction.js';

test('28.2.0 · 15 στάσεις, η 14 = Σταύρωση «Τ», οι 0–13 είναι στάσεις του παιχνιδιού', () => {
  assert.equal(O.STATIONS.length, 15); assert.equal(O.LAST, 14);
  assert.equal(O.STATIONS[14].pose, 'tcross');
  for (const s of O.STATIONS.slice(0, 14)) assert.ok(TIE_POSES.includes(s.pose), s.pose);
});
test('28.2.0 · προχωρά / πίσω / τέλος', () => {
  let c = O.odosStart({}, 'p1', 1000);
  assert.equal(c.odos.at, 0);
  c = O.odosBack(c, 1100); assert.equal(c.odos.at, 0);
  for (let i = 0; i < 20; i++) c = O.odosNext(c, 2000 + i);
  assert.equal(c.odos.at, 14);
  assert.ok(O.odosBig(c.odos, 999999));
  c = O.odosBack(c, 3000); assert.equal(c.odos.at, 13);
  assert.ok(!O.odosBig(c.odos, 3000 + O.SHOW_MS + 1));
  c = O.odosEnd(c); assert.equal(c.odos, undefined);
});
test('28.2.0 · συνδεδεμένη σε Tablet / TV / κινητό + 15 θέσεις φωτογραφιών', () => {
  const r = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  assert.match(r('src/components/modes/ActCampaign.jsx'), /<OdosTablet/);
  assert.match(r('src/components/modes/CampaignTV.jsx'), /<OdosTV/);
  assert.match(r('src/components/modes/MovieShowMobile.jsx'), /<OdosPhone/);
  assert.match(r('src/data/modes/movieMedia.js'), /odos_\$\{i\}_16x9\.jpg/);
});
