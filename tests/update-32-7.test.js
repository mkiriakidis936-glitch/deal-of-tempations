// 32.7.0 · Release 3.0 Beta 7: 🎨 χρώματα από τις φωτογραφίες · 🖼️ όλες οι θέσεις μετρούν · 🧹 καθαρισμός για τις τελικές.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SQUARE_KINDS } from '../src/data/modes/movieBoard.js';
import { WHEEL_PHOTO } from '../src/data/modes/movieMedia.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const PLAYER_COLORS = JSON.parse(readFileSync(new URL('../src/components/modes/MovieGameUI.jsx', import.meta.url), 'utf8').match(/export const PLAYER_COLORS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const PALETTE = ['#1E1424', '#FF4FA3', '#F6C9D4', '#B9A7E8', '#F3D49B', '#B3123A', '#A8E6CF', '#5CE1E6', '#C9CED6', '#C9A24D'];

test('32.7 · 🎨 παλέτα των φωτογραφιών σε TV/Tablet/κινητά (μόνο html.dot-game· Admin & Site ίδια)', () => {
  // 7.1.0 · οι παλέτες γράφουν τα χρώματα ως var(--pg-…,#ΧΡΩΜΑ): ο έλεγχος κοιτά το αρχικό χρώμα
  const css = read('../src/design/videogame.css').replace(/var\(--pg-[0-9a-f]{6},(#[0-9A-Fa-f]{6})\)/g, '$1');
  assert.match(css, /html\.dot-game \{\n {2}--one-ink: #140D18;/);
  for (const v of ['--one-gold:', '--one-wine-hi: #FF4FA3', '--one-stage:', '--show-cyan: #5CE1E6', '--dot-red: #FF4FA3']) assert.ok(css.includes(v), v);
  for (const old of ['#ffe14d', '#7cf9ff', '#5b3bff', '#120a2e', '#2e17a8', '#ff3b5c']) assert.ok(!css.toLowerCase().includes(old), `έμεινε παλιό χρώμα ${old}`);
  assert.ok(!/^:root\s*\{[^}]*--one-ink: #140D18/m.test(read('../src/design/one.css')), 'το one.css (Site/Admin) δεν άλλαξε');
  assert.equal(PLAYER_COLORS.length, 10); assert.equal(new Set(PLAYER_COLORS).size, 10);
  assert.ok(PLAYER_COLORS.includes('#B3123A') && PLAYER_COLORS.includes('#FF4FA3') && PLAYER_COLORS.includes('#5FC9A0'));
  assert.equal(SQUARE_KINDS.warrant.color, '#B3123A'); assert.equal(SQUARE_KINDS.safe.color, '#5FC9A0'); assert.equal(SQUARE_KINDS.wheel.color, '#FF4FA3');
  assert.ok(PALETTE.every((c) => css.toUpperCase().includes(c)), 'όλη η παλέτα στο CSS');
});

test('32.7.1 · 🧹 καθαρισμός για τις τελικές: σβήνει ΟΛΕΣ τις φωτογραφίες + αδειάζει ΟΛΕΣ τις θέσεις (και Ντουλάπα & Αναμνήσεις), διπλή επιβεβαίωση', () => {
  const a = read('../src/components/admin/AdminMedia.jsx');
  assert.match(a, /const clearForFinal = async \(\) =>/);
  assert.match(a, /wardrobe = await loadWardrobe\(\); \/\/ αν αποτύχει → σταματά/);
  assert.match(a, /SessionArchive\.filter\(\{\}, \{ limit: 500 \}\)/);
  assert.match(a, /Τελευταία επιβεβαίωση: η διαγραφή ΔΕΝ αναιρείται/);
  assert.match(a, /await clearMedia\('image', \{ force: true \}\);/);
  assert.match(a, /saveWardrobe\(wardrobe\.id, wardrobe\.list\.map\(\(g\) => \(g\.photo \? \{ \.\.\.g, photo: '' \} : g\)\)\)/, 'αδειάζει και η Ντουλάπα');
  assert.match(a, /SessionArchive\.update\(m\.id, \{ memoryPhotos: \[\] \}\)/, 'αδειάζουν και οι Αναμνήσεις');
  assert.match(a, /sections: \(media\.sections \|\| \[\]\)\.map\(\(item\) => \(\{ \.\.\.item, image: '' \}\)\)/, 'αδειάζουν όλες οι θέσεις του παιχνιδιού');
  assert.match(a, />🧹 Καθαρισμός για τις τελικές φωτογραφίες</);
});

test('32.7 · χωρίς «κορδέλα» στις θέσεις φωτογραφιών', () => {
  assert.equal(WHEEL_PHOTO.w4_wrists_ribbon[1], 'Καρποί δεμένοι μπροστά με σχοινί');
  assert.ok(!Object.values(WHEEL_PHOTO).some(([, l]) => /κορδέλ/i.test(l)));
});
