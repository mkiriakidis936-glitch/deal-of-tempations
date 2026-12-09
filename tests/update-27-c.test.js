// 27.0.0 · Βήματα 2 + 3: Αυτόματος Σκηνοθέτης, Συνέχεια βραδιάς.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import { directorNext, stepKind } from '../src/lib/director.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }];

test('Σκηνοθέτης: δουλεύει με αληθινές παίκτριες και προτείνει βήμα', () => {
  const cg = E.initCampaign(players, { format: 'quick', now: 1 });
  const n = directorNext({ cg, players, now: 2, rnd: () => 0.3 });
  assert.ok(n, 'υπάρχει πρόταση');
  assert.ok(['flow', 'wait'].includes(n.kind));
  if (n.kind === 'flow') { const out = n.run(cg); assert.notEqual(out, cg); }
});

test('Σκηνοθέτης: τα αποτελέσματα ΠΟΤΕ αυτόματα', () => {
  assert.equal(stepKind('trial:123'), 'wait'); // κέρδισε/έχασε
  assert.equal(stepKind('x-ev:vault:1'), 'wait');
  assert.equal(stepKind('dond-offer:1'), 'wait');
  assert.equal(stepKind('close:0'), 'flow');
  assert.equal(stepKind('cg-start:0:1'), 'flow');
  assert.equal(stepKind('cg-skip:0'), 'skip');
});

test('Σκηνοθέτης: δοκιμασία σε εξέλιξη → «Περιμένει εσένα», χωρίς run', () => {
  let cg = E.initCampaign(players, { format: 'quick', now: 1 });
  cg = { ...cg, status: 'active', board: { on: true, rolls: 3 } };
  cg = E.startTrial(cg, 'x_wire', 'a', { now: 1 });
  const n = directorNext({ cg, players, now: 60_000, rnd: () => 0.3 });
  if (n) { assert.equal(n.kind, 'wait'); assert.equal(n.run, null); }
});
