// 32.9.0 · Release 3.0 RC · 🖥️ Οθόνες · 🌐 Site χωρίς spoilers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('32.9 · Admin → Οθόνες: σύνδεσμοι/QR, ρυθμίσεις, δοκιμή, κατάσταση · κάθε οθόνη μέσα σε ScreenFrame', () => {
  const ad = read('../src/pages/Admin.jsx');
  assert.match(ad, /label: 'Οθόνες'/); assert.match(ad, /case 'screens':/);
  const s = read('../src/components/admin/AdminScreens.jsx');
  for (const x of ['QRCodeSVG', 'Ζουμ', 'Περιστροφή', 'Περιθώριο', 'Πλήρης οθόνη', 'Δοκιμαστική εικόνα', 'loadPresence', 'MacBook']) assert.ok(s.includes(x), x);
  const app = read('../src/App.jsx');
  for (const k of ['tablet', 'tv', 'tv2', 'play', 'host', 'control']) assert.match(app, new RegExp(`<ScreenFrame screen="${k}">`), k);
  assert.match(app, /path="\/screen-test"/);
  assert.match(read('../server/entities.js'), /r\.post\('\/screen-presence'/);
  assert.match(read('../server/entities.js'), /r\.get\('\/screen-presence', requireAdmin/);
});

test('32.9 · Site: τίποτα από το παιχνίδι στα κείμενα ούτε στις φωτογραφίες', () => {
  const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const site = noComments(read('../src/data/siteContent.js') + read('../src/components/site/SiteV2.jsx') + read('../src/pages/Site.jsx') + read('../src/data/bachPublic.js'));
  for (const w of ['Χειροπέδες', 'σχοινί', 'ήπειροι', 'Λεία', 'Tokens', 'Ζώνες', 'σαγιονάρες', 'νύχια, παπούτσια', 'Βασίλισσα της Νύχτας', 'Βιβλίο της Νύφης', 'hogtie']) assert.ok(!site.includes(w), w);
  assert.doesNotMatch(read('../src/components/site/SiteV2.jsx'), /movie\.sections|contArt|movieArt|modeRegistry|modeGuide/);
  assert.doesNotMatch(read('../src/data/brandArt.js'), /from '@\/data\/modes\/modeRegistry'/);
  assert.doesNotMatch(read('../src/components/bachelorette/BachSiteCard.jsx'), /@\/data\/bachelorette'|movieArt/);
});

test('32.9 · Admin → Site: ένα κουμπί σβήνει τα παλιά αποθηκευμένα κείμενα · Πιτζάμες χωρίς κορδέλα/χαλαρό/σατέν', () => {
  const a = read('../src/components/admin/AdminSite.jsx');
  assert.match(a, /const resetAll = \(\) =>/); assert.match(a, /persist\(\{\}, 'Μπήκαν τα νέα κείμενα χωρίς spoilers ✓'\)/);
  assert.doesNotMatch(read('../src/data/pajamaContent.js'), /κορδέλ|χαλαρ|σατέν/);
});

test('32.9.1 · Πρόβα: όλες οι οθόνες (Tablet, TV, TV 2, Control, κάθε κινητό) και όλα τα νέα στη λίστα', () => {
  const r = read('../src/components/admin/AdminRehearsal.jsx');
  for (const x of ['title="Tablet πρόβας"', 'title="TV πρόβας"', 'title="TV 2 πρόβας"', 'title="Control Panel πρόβας"', '/play/preview?code=']) assert.ok(r.includes(x), x);
  for (const x of ['Release 2.0 & 3.0', 'Μονόπολη', 'Φιδάκι', 'Συμμαχίες', 'Αντοχή', 'Φυλακή', 'Τελικό τουρνουά', 'Slot Arena']) assert.ok(r.includes(x), x);
  assert.match(read('../src/lib/movieFullAuto.js'), /r5Finale/);
});
