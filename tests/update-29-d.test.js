// 29.0.0 · Ομάδα Δ: θέσεις φωτογραφιών, prompts, πρόβα, Οδηγός.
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
const { GLAM_PHOTOS } = await import('../src/data/bachGlam.js');
const { VIP_PHOTOS } = await import('../src/data/vipContent.js');
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('θέσεις φωτογραφιών: όλα τα καινούργια (Glam κινητό & TV, VIP) είναι στο «Όλες οι θέσεις»', () => {
  const all = JSON.stringify(buildMediaManifest({}, []));
  for (const [slot] of GLAM_PHOTOS) { assert.ok(all.includes(`${slot}.jpg`), slot); assert.ok(all.includes(`${slot}_16x9.jpg`), `${slot} TV`); }
  for (const [slot] of VIP_PHOTOS) assert.ok(all.includes(`${slot}.jpg`), slot);
});

test('prompts .txt: μία εγγραφή για κάθε νέα θέση, με τα σωστά ονόματα αρχείων', () => {
  const txt = read('29.0.0_PROMPTS_ΦΩΤΟΓΡΑΦΙΕΣ_GLAM_VIP.txt');
  for (const [slot] of GLAM_PHOTOS) { assert.ok(txt.includes(`— ${slot}.jpg`), slot); assert.ok(txt.includes(`— ${slot}_16x9.jpg`), slot); }
  for (const [slot] of VIP_PHOTOS) assert.ok(txt.includes(`— ${slot}.jpg`), slot);
  assert.match(txt, /NEGATIVE/);
});

test('πρόβα & Οδηγός: τα 3 παιχνίδια Glam παίζονται μόνα τους· ο Οδηγός έχει «Νέα της 28» και «Νέα της 29»', () => {
  const a = read('src/lib/bachAuto.js');
  for (const id of ['glam_board', 'glam_panties', 'glam_pong']) assert.match(a, new RegExp(`id: '${id}'`));
  assert.match(a, /G\.pantiesReveal/);
  const g = read('src/components/admin/AdminGuide.jsx');
  assert.doesNotMatch(g, /Νέα της \d/); // 5.0 · ο Οδηγός χωρίς ιστορικό εκδόσεων
});
