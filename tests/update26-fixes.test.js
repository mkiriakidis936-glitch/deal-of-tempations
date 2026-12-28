// 26.0.0: προσωπικά στοιχεία μόνο σε Tablet & Admin, βραδιά από κράτηση χωρίς να χάνονται αλλαγές, φωτεινό Admin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summerName } from '../src/lib/season.js';

process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { sanitizePublicSession } = await import('../server/entities.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('26.0.0 · γαργάλημα, πέλματα και κράτηση δεν φεύγουν προς TV ή κινητά', () => {
  const record = { id: 's', state: { booking: 'DOT-ABC234', eventFormat: 'quick', players: [{ id: 'p0', name: 'Α', ticklish: 5, footSensitivity: 4 }, { id: 'p1', name: 'Β', ticklish: 2 }] } };
  for (const viewer of [null, 'p0', 'p1']) {
    const { state } = sanitizePublicSession(record, viewer);
    assert.equal('booking' in state, false);
    assert.equal(state.eventFormat, 'quick');
    for (const p of state.players) { assert.equal('ticklish' in p, false); assert.equal('footSensitivity' in p, false); assert.ok(p.name); }
  }
  assert.equal(record.state.players[0].ticklish, 5);
});

test('26.0.0 · κράτηση: η ανανέωση προσθέτει μόνο νέες, οι φόρμες ξαναμετριούνται, η Bachelorette μένει', () => {
  const s = read('src/components/tablet/SetupScreen.jsx');
  assert.match(s, /if \(bookingRef\.current\) addGroup\(bookingRef\.current, builtRoster\)/);
  assert.match(s, /const loadIntakes = async \(\) => \{\n\s+loadBookings\(\)/);
  assert.match(s, /'The Black Tower'/);
  assert.match(read('src/components/modes/ActCampaign.jsx'), /\(!state\?\.eventFormat \|\| !!state\?\.booking\) && <BachSetup/);
});

test('26.0.0 · ☀️ Admin: σταθερό φόντο και αριθμοί prompt', () => {
  const css = read('src/pages/admin-summer.css');
  assert.doesNotMatch(css, /background-attachment/);
  assert.match(css, /is-summer\.has-bg::after/);
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const file = P.files.indexOf('26.0.0_PROMPTS_ΦΟΝΤΟ_ADMIN_ΣΚΑΦΟΣ');
  assert.equal(summerName('bg_admin_16x9.jpeg'), 'bg_admin_summer_16x9.jpeg');
  assert.deepEqual(P.map['bg_admin_summer_16x9.jpeg'], [file, 1]);
  assert.deepEqual(P.map['bg_admin_summer.jpg'], [file, 2]);
});
