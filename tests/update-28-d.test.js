// 28.0.0 · Ομάδα Δ: καθάρισμα Admin & κινητού (ό,τι διάλεξε ο Μάριος).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const { V21_PHOTOS } = await import('../src/data/modes/v21Media.js');
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Admin → Περιεχόμενο: ένα σημείο για φωτογραφίες (Κείμενα · Όλες οι θέσεις · Site · Φόρμες)', () => {
  const ad = read('src/pages/Admin.jsx');
  assert.match(ad, /parts: \[\{ id: 'modes', label: 'Κείμενα & κάρτες' \}/); assert.match(ad, /parts: \[\{ id: 'media', label: 'Φωτογραφίες' \}/); // 25.0.0 · Περιεχόμενο / Φωτογραφίες
  assert.match(ad, /\{ id: 'site23', label: '🌐 Site & Φόρμες' \}/); assert.match(ad, /\{ id: 'website', label: 'Παλιό Site \(αρχείο\)', more: true \}, \{ id: 'forms', label: 'Παλιές Φόρμες \(αρχείο\)', more: true \}/); // 25.0.0 · ένα site· τα παλιά στο «⋯ Περισσότερα»
  assert.doesNotMatch(ad, /case 'catalog':|case 'photos':|case 'lights':/);
  assert.doesNotMatch(ad, /label: 'Όλες οι θέσεις φωτογραφιών'/);
  assert.doesNotMatch(ad, /label: 'Φώτα & Samsung TV'/);
  assert.match(ad, /catalog: 'modes'/); assert.match(ad, /photos: 'media'/); // παλιοί σύνδεσμοι ανοίγουν το σωστό σημείο
});

test('καμία θέση φωτογραφίας δεν χάθηκε: όλες οι φωτογραφίες v21 είναι στο «Όλες οι θέσεις»', () => {
  const all = JSON.stringify(buildMediaManifest({}, []));
  const miss = V21_PHOTOS.map(([, slot]) => slot).filter((slot) => !all.includes(slot));
  assert.deepEqual(miss, []);
});

test('Σύστημα → Ρυθμίσεις: χωρίς «Σχεδίαση εφαρμογής» και «Ιστορικό ρυθμίσεων»· το εικονίδιο εφαρμογής ήρθε εδώ', () => {
  const st = read('src/components/admin/AdminSettings.jsx');
  assert.doesNotMatch(st, /<AdminGlobalDesign|>Ιστορικό ρυθμίσεων</);
  assert.match(st, /<AdminAppBranding \/>/);
  assert.match(st, /<WhatsNew \/>/);
  assert.doesNotMatch(read('src/components/GlobalDesignProvider.jsx'), /applySavedGlobalDesign/);
});

test('Προσκλήσεις VIP μένουν (θα ξαναφτιαχτούν)· τα Φώτα δεν σταματούν ποτέ τη βραδιά', () => {
  assert.match(read('src/pages/Admin.jsx'), /\{ id: 'invitations', label: 'Προσκλήσεις'/);
  assert.doesNotMatch(read('src/lib/nightReadiness.js'), /add\('lights', 'bad'/);
});

test('κινητό: χωρίς «Το προφίλ μου τώρα» και γραμμή Καταζητούμενης· «Η κατάστασή μου» κλειστό', () => {
  const m = read('src/components/modes/CampaignMobile.jsx');
  assert.doesNotMatch(m, /Το προφίλ μου τώρα<\/div>/);
  assert.doesNotMatch(m, /WANTED_LEVELS\[s\.wanted\]\.text/);
  assert.match(m, /<summary className="cursor-pointer text-\[15px\] font-bold">🧾 Η κατάστασή μου<\/summary>/);
  assert.match(m, /wanted \{s\.wanted\}\/3/); // το πλακίδιο Καταζητούμενης μένει
});
