// 28.0.0 · Ομάδα Γ: Τεστ πριν τη βραδιά, ίδια κάρτα παντού, γρηγορότερο άνοιγμα.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { testReport, testPingPatch, testFresh, TEST_WAIT_MS } from '../src/lib/nightTest.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'x', name: 'Bot', bot: true }];
const level = (r, id) => r.checks.find((c) => c.id === id)?.level;

test('τεστ: χωρίς σήμα δεν δείχνει τίποτα· το σήμα είναι φρέσκο μόνο για 60″', () => {
  assert.equal(testReport({}).state, 'idle');
  assert.deepEqual(testPingPatch(5), { testPing: { at: 5 } });
  assert.ok(testFresh({ at: 1000 }, 5000));
  assert.ok(!testFresh({ at: 1000 }, 70000));
  assert.ok(!testFresh(null));
});

test('τεστ: όσο περιμένει, ό,τι δεν απάντησε είναι ⏳ (όχι κόκκινο)', () => {
  const r = testReport({ ping: { at: 1000 }, ack: null, players, now: 3000, serverMs: 120 });
  assert.equal(r.state, 'running');
  assert.equal(level(r, 'tv'), 'wait');
  assert.equal(level(r, 'phones'), 'wait');
  assert.equal(level(r, 'server'), 'ok');
});

test('τεστ: όλα απάντησαν → έτοιμα (τα εικονικά κινητά δεν μετράνε)', () => {
  const ack = { at: 1000, tv: { ms: 400, sound: true, voice: true, w: 1920, h: 1080 }, players: { a: { ms: 300 }, b: { ms: 500 } } };
  const r = testReport({ ping: { at: 1000 }, ack, players, now: 1000 + TEST_WAIT_MS, serverMs: 90, selfies: 2 });
  assert.equal(r.state, 'done');
  assert.equal(r.bad, 0);
  assert.equal(r.warn, 0);
  assert.match(r.checks.find((c) => c.id === 'phones').title, /2\/2/);
});

test('τεστ: λέει ποια κινητά δεν απάντησαν, κλειδωμένο ήχο και φωνή που λείπει', () => {
  const ack = { at: 1000, tv: { ms: 400, sound: false, voice: false }, players: { a: { ms: 300 } } };
  const r = testReport({ ping: { at: 1000 }, ack, players, now: 1000 + TEST_WAIT_MS + 1, serverMs: 90, selfies: 1 });
  assert.equal(level(r, 'tv-sound'), 'bad');
  assert.equal(level(r, 'tv-voice'), 'warn');
  assert.equal(level(r, 'phones'), 'warn');
  assert.match(r.checks.find((c) => c.id === 'phones').fix, /Βίκυ/);
  assert.equal(level(r, 'selfies'), 'warn');
});

test('τεστ: παλιές απαντήσεις (άλλο τεστ) δεν μετράνε· TV που δεν απάντησε είναι κόκκινη', () => {
  const ack = { at: 999, tv: { ms: 1, sound: true, voice: true }, players: { a: { ms: 1 }, b: { ms: 1 } } };
  const r = testReport({ ping: { at: 1000 }, ack, players, now: 1000 + TEST_WAIT_MS, serverMs: 90 });
  assert.equal(level(r, 'tv'), 'bad');
  assert.equal(level(r, 'phones'), 'bad');
});

test('ταχύτητα: ο σαρωτής QR φορτώνει μόνο όταν ανοίξει η κάμερα· ο server στέλνει έτοιμα .gz', () => {
  const qr = fs.readFileSync(new URL('../src/components/play/QRScanner.jsx', import.meta.url), 'utf8');
  assert.ok(!/^import .*html5-qrcode/m.test(qr), 'χωρίς στατικό import');
  assert.match(qr, /await import\('html5-qrcode'\)/);
  const srv = fs.readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  assert.match(srv, /Content-Encoding': 'gzip'/);
  const vite = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
  assert.match(vite, /gzipAssets\(\)/);
});

test('ίδια κάρτα παντού: δοκιμασίες και κάρτες Οδηγού σε TV και κινητό με GameCard', () => {
  const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
  assert.match(read('components/modes/CampaignTV.jsx'), /Δοκιμασία · \$\{nameOf\(cg\.trial\.pid\)\}/);
  assert.match(read('components/modes/CampaignMobile.jsx'), /Δοκιμασία για σένα/);
  assert.match(read('components/modes/V21CardsShows.jsx'), /<GameCard variant="canvas"/);
  assert.match(read('components/play/V21CardPhone.jsx'), /<GameCard /);
  assert.match(read('components/admin/AdminModes.jsx'), /gamePreview\(col\.id, item\)/);
});
