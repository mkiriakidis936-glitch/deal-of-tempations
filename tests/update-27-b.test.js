// 27.0.0 · Βήματα 1 + 4 + 12: Bachelorette στο στυλ της Ταινίας, Admin υπολογιστή, Βιβλίο της Βραδιάς.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import { nightBookData, nightBookHtml } from '../src/lib/nightBook.js';
import { BACH_PALETTE } from '../src/data/bachelorette.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('Βιβλίο της Βραδιάς: μόνο πραγματικά στοιχεία της βραδιάς', () => {
  let cg = E.initCampaign(players, { format: 'quick', now: 1 });
  cg = E.applyDelta(cg, 'b', { points: 7, loot: 2 });
  cg = E.logLine(cg, '🏅 MVP πράξης: Βίκυ');
  const b = nightBookData(cg, players, { code: 'ABC', at: 1 });
  assert.equal(b.winner.id, 'b');
  assert.equal(b.ranking.length, 2);
  assert.equal(b.acts.length, E.actsOf(cg).length);
  assert.ok(b.moments.some((t) => t.includes('MVP')));
  const html = nightBookHtml(b);
  assert.match(html, /Το Βιβλίο της Βραδιάς/);
  assert.match(html, /Βίκυ/);
  assert.match(html, /ΚΑΤΑΤΑΞΗ/); // κεφαλαία χωρίς τόνους
});

test('Bachelorette: χρώματα Ταινίας, χωρίς μωβ/γαλάζιο', () => {
  assert.equal(BACH_PALETTE.night, '#120D0A');
  assert.equal(BACH_PALETTE.gold, '#E8C26B');
  assert.notEqual(BACH_PALETTE.veto, '#BF5AF2');
  const ui = readFileSync(new URL('../src/components/bachelorette/BachUi.jsx', import.meta.url), 'utf8');
  assert.match(ui, /var\(--one-glass\)/);
  assert.doesNotMatch(ui, /hue-rotate\(-28deg\)/);
});

test('Admin υπολογιστή: ίδιο στυλ με το κινητό', () => {
  const css = readFileSync(new URL('../src/pages/admin-ios.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(min-width: 761px\)/);
  assert.match(css, /\.a2-rail/);
});
