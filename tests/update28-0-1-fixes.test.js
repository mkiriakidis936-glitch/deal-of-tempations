import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('28.0.1 · η νέα εμφάνιση του Admin υπερισχύει των παλιών κανόνων', () => {
  const css = read('src/pages/admin28.css'); const ad = read('src/pages/Admin.jsx');
  assert.doesNotMatch(css, /#admin-root\.a2/);
  assert.match(css, /\.has-bg::after/); assert.match(css, /a2-seg--one::-webkit-scrollbar \{ display: block/);
  assert.match(css, /is-summer \.a28-cont b \{ color: #13293d/);
  assert.ok(ad.indexOf("./admin28.css") > ad.indexOf("./admin-summer.css"));
  assert.doesNotMatch(ad, /dot\.admin\.tabs|⋯ Περισσότερα/);
});
test('28.0.1 · «Τι λείπει»: 100% μόνο όταν έχουν μπει όλες', () => {
  assert.match(read('src/components/admin/AdminMedia.jsx'), /const pct = all \? Math\.floor/);
});
