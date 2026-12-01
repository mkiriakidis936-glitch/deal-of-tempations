import test from 'node:test';
import assert from 'node:assert/strict';
import { isSkipped, takeVideoActive } from '../src/lib/videoSkip.js';
import { buildRehearsalReport, missingForMode } from '../src/lib/rehearsalReport.js';

// 13.4.0 · Παράλειψη βίντεο και αναφορά πρόβας.
const vids = { trialVideo: (id) => (id === 'cuffs' ? '/media/x.mp4' : ''), cardVideo: () => '/media/c.mp4' };

test('13.4.0 · παράλειψη: μόνο ό,τι ξεκίνησε πριν την παράλειψη κόβεται', () => {
  assert.equal(isSkipped(1000, 1500), true);
  assert.equal(isSkipped(2000, 1500), false);
  assert.equal(isSkipped(0, 1500), false);
  assert.equal(isSkipped(1000, undefined), false);
});

test('13.4.0 · takeVideoActive: βίντεο δοκιμασίας παίζει 15,5″ και σταματά με παράλειψη', () => {
  const st = { mg: { cg: { trial: { id: 'cuffs', at: 10000 } } } };
  assert.equal(takeVideoActive(st, vids, 12000), true);
  assert.equal(takeVideoActive(st, vids, 26000), false);
  assert.equal(takeVideoActive({ ...st, skipVideoAt: 11000 }, vids, 12000), false);
  assert.equal(takeVideoActive({ mg: { cg: { trial: { id: 'tiptoe', at: 10000 } } } }, { ...vids, cardVideo: () => '' }, 12000), false);
  assert.equal(takeVideoActive({}, vids, 12000), false);
  // νέα δοκιμασία ΜΕΤΑ την παράλειψη παίζει κανονικά
  assert.equal(takeVideoActive({ mg: { cg: { trial: { id: 'cuffs', at: 20000 } } }, skipVideoAt: 11000 }, vids, 21000), true);
});

test('13.4.0 · αναφορά πρόβας και φίλτρο media ανά mode', () => {
  const entries = [{ label: 'A', filename: 'a.mp4', need: 'required', status: 'missing', modeId: 'classic' }, { label: 'B', filename: 'b.mp4', need: 'required', status: 'missing', modeId: 'villa_takeover' }, { label: 'K', filename: 'k.png', need: 'recommended', status: 'missing' }, { label: 'OK', filename: 'ok.png', need: 'required', status: 'ok', modeId: 'classic' }];
  const na = (e) => e.status === 'missing';
  const got = missingForMode(entries, 'classic', na).map((e) => e.label);
  assert.deepEqual(got, ['A', 'K']);
  const txt = buildRehearsalReport({ modeName: 'Classic', startedAt: 1000, endedAt: 126000, players: ['Λένα', 'Ντίνα'], result: 'η βραδιά έφτασε στο τέλος', logCount: 7, missing: got.map((l) => entries.find((e) => e.label === l)) });
  assert.match(txt, /ΑΝΑΦΟΡΑ ΠΡΟΒΑΣ — Classic/);
  assert.match(txt, /2′05″/);
  assert.match(txt, /a\.mp4/);
  assert.match(txt, /δεν καταγράφει ποια βίντεο παίχτηκαν/);
  assert.match(buildRehearsalReport({ modeName: 'X' }), /δεν λείπει τίποτα/);
});
