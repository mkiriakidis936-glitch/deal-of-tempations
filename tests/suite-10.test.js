import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('10.0.0 · server: check-in, λίστα αναμονής, ιστορικό (27.1.0 · χωρίς άλμπουμ Αναμνήσεων)', () => {
  const suite = fs.readFileSync(new URL('../server/suite.js', import.meta.url), 'utf8');
  assert.match(suite, /\/suite\/checkin/);
  assert.match(suite, /\/suite\/waitlist/);
  assert.match(suite, /p\.past=\{nights,wins\}/);
  const fn = fs.readFileSync(new URL('../server/functions.js', import.meta.url), 'utf8');
  assert.doesNotMatch(fn, /memoryPhotos|shareToken/);
});
test('10.0.0 · TV 3 και Control Room συνδεδεμένα', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /path="\/tv3"/);
  const admin = fs.readFileSync(new URL('../src/pages/Admin.jsx', import.meta.url), 'utf8');
  assert.match(admin, /case 'control':\s*\n\s*return <ControlRoom/);
});
test('10.0.1 · πρόβα στην τηλεόραση: οθόνες χωρίς κωδικό, Control Room, TV 3 στην πρόβα', () => {
  const suite = fs.readFileSync(new URL('../server/suite.js', import.meta.url), 'utf8');
  assert.match(suite, /export async function screenCode/);
  assert.match(suite, /\/suite\/rehearsal-screen/);
  const idx = fs.readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(idx,/syncLights|lightRoutes/);
  const reh = fs.readFileSync(new URL('../src/components/admin/AdminRehearsal.jsx', import.meta.url), 'utf8');
  assert.match(reh, /setOnTv\(code\)/);
  assert.match(reh, /\/tv3\?code=/);
  const admin = fs.readFileSync(new URL('../src/pages/Admin.jsx', import.meta.url), 'utf8');
  assert.match(admin, /getActiveSessionCode\(\{real:true\}\)/);
});
