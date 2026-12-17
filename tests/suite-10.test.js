import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lightScene, AUTO_LIGHT_ROW } from '../src/lib/lightScenes.js';

const now = 1_000_000;
test('10.0.0 · ✨ είσοδος παίκτριας: χρυσό φως για 8″ και μετά τίποτα', () => {
  assert.equal(lightScene({ entry: { pid: 'a', at: now - 1000 } }, now)?.id, 'entry');
  assert.notEqual(lightScene({ entry: { pid: 'a', at: now - 9000 } }, now)?.id, 'entry');
});
test('10.0.0 · 🤖 κλειστή γραμμή → τα φώτα δεν αλλάζουν· το ΣΤΟΠ μένει πάντα', () => {
  assert.equal(lightScene({ entry: { pid: 'a', at: now }, autoDir: { entry: false } }, now), null);
  assert.equal(lightScene({ stopActive: true, autoDir: { entry: false, draw: false, trial: false, win: false, finale: false } }, now)?.id, 'safety');
  for (const row of Object.values(AUTO_LIGHT_ROW)) assert.ok(['entry', 'act', 'draw', 'trial', 'win', 'finale'].includes(row));
});
test('10.0.0 · server: check-in, λίστα αναμονής, ιστορικό, στιγμές στο άλμπουμ', () => {
  const suite = fs.readFileSync(new URL('../server/suite.js', import.meta.url), 'utf8');
  assert.match(suite, /\/suite\/checkin/);
  assert.match(suite, /\/suite\/waitlist/);
  assert.match(suite, /p\.past=\{nights,wins\}/);
  const fn = fs.readFileSync(new URL('../server/functions.js', import.meta.url), 'utf8');
  assert.match(fn, /keptMoments/);
});
test('10.0.0 · TV 3 και Control Room συνδεδεμένα', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /path="\/tv3"/);
  const admin = fs.readFileSync(new URL('../src/pages/Admin.jsx', import.meta.url), 'utf8');
  assert.match(admin, /case 'control':\s*\n\s*return <ControlRoom/);
});
test('10.0.1 · πρόβα στην τηλεόραση: οθόνες χωρίς κωδικό, φώτα, Control Room, TV 3 στην πρόβα', () => {
  const suite = fs.readFileSync(new URL('../server/suite.js', import.meta.url), 'utf8');
  assert.match(suite, /export async function screenCode/);
  assert.match(suite, /\/suite\/rehearsal-screen/);
  const idx = fs.readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  assert.match(idx, /!record\.state\.rehearsal \|\| rehearsal/);
  const reh = fs.readFileSync(new URL('../src/components/admin/AdminRehearsal.jsx', import.meta.url), 'utf8');
  assert.match(reh, /setOnTv\(code\)/);
  assert.match(reh, /\/tv3\?code=/);
  const admin = fs.readFileSync(new URL('../src/pages/Admin.jsx', import.meta.url), 'utf8');
  assert.match(admin, /getActiveSessionCode\(\{real:true\}\)/);
});
