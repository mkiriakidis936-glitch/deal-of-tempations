import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import { TRIALS, trialOf } from '../src/data/modes/campaignContent.js';
import { EXTRA_TRIALS } from '../src/data/modes/extraTrials.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ps = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }];

test('24.2.0 · 13 Έξτρα δοκιμασίες μέσα στις δοκιμασίες της Ταινίας, με εργαλείο που υπάρχει', () => {
  assert.equal(EXTRA_TRIALS.length, 13);
  for (const t of EXTRA_TRIALS) {
    assert.equal(trialOf(t.id), t, t.id);
    assert.ok(t.title && t.text && t.win && t.lose && t.comp, t.id);
    assert.ok(fs.existsSync(new URL(`../src/components/tablet/${t.comp}.jsx`, import.meta.url)), t.comp);
  }
  assert.equal(new Set(TRIALS.map((t) => t.id)).size, TRIALS.length);
});

test('24.2.0 · Έξτρα δοκιμασία: ίδιο σκορ με κάθε δοκιμασία (επιτυχία, ποινή, Καταζητούμενη ≥ 0)', () => {
  let cg = E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps);
  const before = E.statsOf(cg, 'a').points;
  cg = E.resolveTrial(E.startTrial(cg, 'x_tpose', 'a'), 'win');
  assert.equal(E.statsOf(cg, 'a').points, before + 4);
  cg = E.resolveTrial(E.startTrial(cg, 'x_chair', 'b'), 'lose');
  assert.equal(E.statsOf(cg, 'b').wanted, 1);
  assert.equal(E.statsOf(cg, 'b').state.mask, true);
  cg = E.resolveTrial(E.startTrial(cg, 'x_prison', 'c'), 'win');
  assert.equal(E.statsOf(cg, 'c').wanted, 0);
  cg = E.startTrial(cg, 'x_double', 'a', { executors: ['b'] });
  assert.deepEqual(cg.trial.executors, ['b']);
  assert.equal(cg.trial.secs, 60);
});

test('24.2.0 · Tablet: δική τους ενότητα, εργαλείο μέσα στη δοκιμασία, όχι στο ταμπλό', () => {
  const ac = read('src/components/modes/ActCampaign.jsx');
  assert.match(ac, /🎪 Έξτρα δοκιμασίες/);
  assert.match(ac, /<ExtraTrialWidget key=\{cg\.trial\.at\}/);
  assert.match(ac, /t\.screen === 3 && !t\.extra/);
  assert.match(read('src/components/modes/MovieBoardTablet.jsx'), /!t\.extra/);
  assert.match(read('src/components/modes/ExtraTrialWidget.jsx'), /frozen=\{frozen/);
});
