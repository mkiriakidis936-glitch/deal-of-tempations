// 28.1.0 · Προδότης · Καζίνο (ευρωπαϊκή ρουλέτα) · Σκάλα · Δικαστήριο παρέας
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as V from '../src/v281/engine.js';

test('28.1.0 · engine exports & ladder poses', () => {
  for (const f of ['trStart', 'trVote', 'casOpen', 'casBet', 'casSpin', 'casResolve', 'casPick', 'ladStart', 'ladAnswer', 'ladStop', 'gcStart', 'gcVote', 'gcClose']) assert.equal(typeof V[f], 'function', f);
  assert.equal(V.LADDER.length, 10);
  assert.ok(V.LADDER.includes('w4_souvla') && V.LADDER.includes('w2_hogtie'));
});
test('28.1.0 · wiring everywhere', () => {
  const r = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  assert.match(r('src/components/modes/ActCampaign.jsx'), /<V281Tablet/);
  assert.match(r('src/components/modes/CampaignTV.jsx'), /<V281TV/);
  assert.match(r('src/components/modes/MovieShowMobile.jsx'), /<V281Phone/);
  assert.match(r('src/components/modes/DigitalTable.jsx'), /<HallOfTied/);
  const s = r('server/entities.js');
  for (const t of ['cg_tr_vote', 'cg_cas_bet', 'cg_cas_clear', 'cg_cas_pick', 'cg_lad_stop', 'cg_gc_vote']) { assert.ok(s.includes(`'${t}'`), t); assert.ok(r('src/lib/movieActions.js').includes(`'${t}'`), t); }
  const site = r('src/site23/Site23.jsx');
  assert.match(site, /<VaultGate>/); assert.match(site, /<PhotoTrailer/); assert.match(site, /<TrialsPage/);
  assert.match(r('src/data/modes/movieMedia.js'), /site_vault_16x9\.jpg/);
});
