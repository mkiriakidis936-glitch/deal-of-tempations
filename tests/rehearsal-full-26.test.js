// 26.0.0 · Πλήρης πρόβα: κανονική βραδιά και Bachelorette παίζουν ΟΛΑ τα είδη περιεχομένου.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as BE from '../src/lib/bacheloretteEngine.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { rehearsalBachCfg } from '../src/lib/bachAuto.js';
import { coverageReport } from '../src/lib/rehearsalCoverage.js';
import { TRIAL_GROUPS } from '../src/data/bachelorette.js';

function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
function runNight({ bach = false, seed = 7, n = 5 } = {}) {
  const rnd = seeded(seed);
  const players = makeBots([], n, 1);
  let now = 1_000_000;
  let cg = E.initCampaign(players, { format: 'quick', now });
  if (bach) cg = BE.initBach(cg, players, rehearsalBachCfg(players, now));
  let shown = { key: '', at: 0 };
  for (let tick = 0; tick < 80000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
    if (!s) { if (cg.status === 'finale' && players.every((p) => cg.boxDone?.[p.id]) && (!bach || cg.bach?.finale?.savedAt)) break; continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
  }
  return cg;
}

test('26.0.0 · πλήρης πρόβα (κανονική): όλα τα Παιχνίδια/Γεγονότα και όλες οι έξτρα δοκιμασίες, ως το φινάλε', () => {
  const cg = runNight({ seed: 7 });
  assert.equal(cg.status, 'finale');
  const r = coverageReport(cg);
  assert.deepEqual(r.xgames.missing, [], `λείπουν παιχνίδια: ${r.xgames.missing}`);
  assert.deepEqual(r.extraTrials.missing, [], `λείπουν έξτρα δοκιμασίες: ${r.extraTrials.missing}`);
  assert.equal(cg.xgame, null);
  // 32.9.3 · Μπιρ πονγκ, Μάντεψε τι είναι, Ένταλμα, +1 Καταζητούμενη, Καταζητούμενη
  for (const k of ['rehBpAt', 'rehGuessAt', 'rehWarrantAt', 'rehWantedAt', 'rehMostAt']) assert.ok(cg[k], k);
});

test('26.0.0 · πλήρης πρόβα (Bachelorette): Τράπουλα, Τροχός, Ανακρίσεις, όλες οι δοκιμασίες Πράξεων, Βιβλίο', () => {
  const cg = runNight({ bach: true, seed: 1 });
  assert.equal(cg.status, 'finale');
  const reh = cg.bach.reh || [];
  const actTrials = TRIAL_GROUPS.filter((g) => /^act\d/.test(g.id)).flatMap((g) => g.items.map((t) => t.id));
  for (const id of [...actTrials, 'i1', 'i6', 'i11', 'deck_event', 'deck_twist', 'deck_defense', 'deck_warrant', 'deck_heist', 'wheel_1', 'wheel_2', 'who', 'veil', 'oath', 'groom', 'hunt', 'cops']) assert.ok(reh.includes(id), `λείπει: ${id}`);
  assert.ok(cg.bach.finale?.savedAt, 'Βιβλίο της Νύφης');
  assert.deepEqual(coverageReport(cg).xgames.missing, []);
});
