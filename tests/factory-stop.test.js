import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { holdClocks } from '../server/holdClocks.js';

const at = (s) => fs.readFileSync(new URL('../' + s, import.meta.url), 'utf8');

test('το ΣΤΟΠ παγώνει τους χρόνους και η άρση τους μεταφέρει', () => {
  const live = { factory: { end: 31_000 }, tower: { until: 61_000, lanes: [{ until: 21_000 }, { until: 0 }] } };
  const stopped = holdClocks(live, { ...live, mg: { stop: true } }, 11_000);
  assert.equal(stopped.haltAt, 11_000);
  // νέα αλλαγή μέσα στο ΣΤΟΠ δεν μετακινεί την αρχή της παύσης
  const again = holdClocks(stopped, { ...stopped, stopActive: true, haltAt: 1 }, 50_000);
  assert.equal(again.haltAt, 11_000);
  const back = holdClocks(again, { ...again, stopActive: false, mg: { stop: false } }, 71_000);
  assert.equal(back.factory.end, 91_000);
  assert.equal(back.tower.until, 121_000);
  assert.deepEqual(back.tower.lanes.map((l) => l.until), [81_000, 0]);
  assert.ok(!('haltAt' in back));
});

test('χρόνος που είχε ήδη λήξει πριν το ΣΤΟΠ δεν ξαναζωντανεύει', () => {
  const s = holdClocks({}, { factory: { end: 5_000 }, stopActive: true }, 10_000);
  assert.equal(holdClocks(s, { ...s, stopActive: false }, 60_000).factory.end, 5_000);
});

test('Game Factory: ΣΤΟΠ σε κινητό, Tablet και Control Panel', () => {
  assert.match(at('src/pages/Play.jsx'), /SafetyBar[^>]*onStop/);
  for (const f of ['src/pages/Tablet.jsx', 'src/pages/Control.jsx']) assert.match(at(f), /<Director[^\n]*onStop=/);
});

test('κανένα ζευγάρι αρχείων κώδικα που διαφέρει μόνο στα κεφαλαία', () => {
  const seen = new Map();
  for (const f of fs.readdirSync(new URL('../src', import.meta.url), { recursive: true })) {
    if (!/\.jsx?$/.test(f)) continue;
    const key = f.replace(/\.jsx?$/, '').toLowerCase();
    assert.ok(!seen.has(key), `${seen.get(key)} / ${f}`);
    seen.set(key, f);
  }
});
