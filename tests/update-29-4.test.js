// 29.4.0 · Ομάδα Α (εφαρμογή, όχι σελίδα) & Ομάδα Β (κινητό σαν χειριστήριο).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('29.4 · Α: TV, Tablet, κινητό σε λειτουργία παιχνιδιού (πλήρης οθόνη, χωρίς κύλισμα σελίδας, χωρίς ζουμ)', () => {
  assert.match(read('src/pages/TV.jsx'), /useGameScreen\('tv'\)/);
  assert.match(read('src/pages/Tablet.jsx'), /useGameScreen\('tablet'\)/);
  assert.match(read('src/pages/Play.jsx'), /useGameScreen\('phone'\)/);
  const g = read('src/lib/gameScreen.js');
  assert.match(g, /user-scalable=no/);
  assert.match(g, /requestFullscreen/);
  assert.match(g, /gesturestart/);
  const css = read('src/design/gamescreen.css');
  assert.match(css, /overscroll-behavior: none/);
  assert.match(css, /html\.dot-game body \{\s*position: fixed/);
  assert.match(read('src/main.jsx'), /gamescreen\.css/);
  for (const k of ['play', 'tablet', 'tv']) assert.equal(JSON.parse(read(`public/manifest-${k}.webmanifest`)).display, 'fullscreen');
  const idx = read('index.html');
  assert.match(idx, /manifest-tablet\.webmanifest/);
  assert.match(idx, /manifest-tv\.webmanifest/);
});

test('29.4 · Β: κινητό = χειριστήριο — σκηνή με ό,τι κάνεις τώρα, «☰ Εγώ» για τα υπόλοιπα, μεγάλα κουμπιά', () => {
  const m = read('src/components/modes/ModeMobile.jsx');
  assert.match(m, /className="pc-shell"/);
  assert.match(m, /className="pc-stage"/);
  assert.match(m, /part="stage"/);
  assert.match(m, /part="me"/);
  assert.match(m, /☰ Εγώ/);
  assert.match(m, /Λύστε αμέσως κάθε δέσιμο και ελέγξτε ότι όλες είναι καλά/, 'το κείμενο του ΣΤΟΠ μένει ίδιο');
  const c = read('src/components/modes/CampaignMobile.jsx');
  assert.match(c, /part = 'all'/);
  assert.match(c, /\{M && <MissionCard/);
  assert.match(c, /\{S && myTrial && \(/);
  const css = read('src/design/gamescreen.css');
  assert.match(css, /\.pc-stage button, \.pc-sheet button \{ min-height: 52px; \}/);
  assert.match(css, /html\.dot-game--phone \{ font-size: 18px; \}/);
});

test('29.4 · TV: η αφίσα «ΚΑΤΑΖΗΤΕΙΤΑΙ» χωράει μέσα στην κάρτα', () => {
  assert.match(read('src/design/one.css'), /\.one-poster__h \{[^}]*font-size: 52px[^}]*white-space: nowrap/);
});
