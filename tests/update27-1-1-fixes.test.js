import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameRunning, onTabletBusy, ownTablet, setTabletBusy, tabletBusy } from '../src/lib/tabletBusy.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('27.1.1 · προφύλαξη οθόνης: ποτέ όσο τρέχει παιχνίδι ή ΣΤΟΠ', () => {
  for (const s of [null, undefined, {}, { mg: {} }, { gameStartedAt: null }]) assert.equal(gameRunning(s), false);
  for (const s of [{ gameStartedAt: 1 }, { tower: {} }, { factory: {} }, { stopActive: true }, { suiteStop: true }, { mg: { stop: true } }, { intro: { active: true } }]) assert.equal(gameRunning(s), true);
  let n = 0; const off = onTabletBusy(() => { n += 1; });
  setTabletBusy(true); setTabletBusy(true); assert.equal(tabletBusy(), true); assert.equal(n, 1);
  setTabletBusy(false); off(); setTabletBusy(true); assert.equal(n, 2); setTabletBusy(false);
  assert.match(read('src/pages/Tablet.jsx'), /setTabletBusy\(running\)/);
});

test('27.1.1 · προφύλαξη οθόνης: μόνο στο κανονικό Tablet', () => {
  const top = { location: { search: '?code=A' } }; top.self = top; top.top = top;
  assert.equal(ownTablet(top), true);
  const inner = (search) => { const w = { location: { search }, top }; w.self = w; return w; };
  assert.equal(ownTablet(inner('?code=A')), false);
  assert.equal(ownTablet(inner('?code=A&scrframe=1')), true);
});

test('27.1.1 · προφύλαξη οθόνης: το άγγιγμα δεν περνά από κάτω, λίγες φωτογραφίες μαζί', () => {
  const v = read('src/components/tablet/TabletScreensaver.jsx');
  assert.doesNotMatch(v, /onPointerDown/);
  assert.match(v, /setTimeout\(\(\) => setPhase\('off'\), LEAVE_MS\)/);
  assert.match(v, /stopImmediatePropagation/);
  assert.match(v, /near\.has\(k\)/);
});

test('27.1.1 · αριθμοί prompt #1–#20 στις καλοκαιρινές ανοίγματος', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  const f = P.files.indexOf('27.1.1_PROMPTS_20_ΑΝΟΙΓΜΑ_SUMMER');
  assert.ok(f > 0);
  for (let i = 1; i <= 20; i += 1) for (const e of ['jpg', 'jpeg']) assert.deepEqual(P.map[`open_${String(i).padStart(2, '0')}_summer_16x9.${e}`], [f, i]);
});
