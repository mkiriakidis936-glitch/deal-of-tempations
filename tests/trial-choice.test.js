import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('33.4 ΠΑΣΟ από κινητό: συνδεδεμένο σε server, μηχανή και οθόνη', () => {
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(read('server/entities.js'), /action\.type === 'cg_trial'\) validAction = \['go', 'pass', 'wheelpass'\]/);
  assert.match(read('src/lib/movieActions.js'), /c\.trial\.pid === pid/);
  assert.match(read('src/components/modes/CampaignMobile.jsx'), /<TrialChoice/);
});
