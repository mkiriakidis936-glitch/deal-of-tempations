// 31.1.0 · Release 2.0 Beta 1: Control Panel (mini-game εντολές), πρόβα x2/x4, Πρόγραμμα βραδιάς.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import { planHostCmd } from '../src/lib/hostRemote.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('31.1 · Πρόγραμμα: ήπειροι & λεπτά ανά πράξη', () => {
  const cg = { ...E.initCampaign(players, { format: 'quick' }), plan: { acts: [{ continent: 'villa_takeover', minutes: 45 }, { continent: 'classic', minutes: 30 }] } };
  assert.equal(E.actsOf(cg).length, 2);
  assert.equal(E.actsOf(cg)[0].continent, 'villa_takeover');
  assert.equal(E.actTargetMin(cg), 45);
});

test('31.1 · Control Panel: εντολές mini-game', () => {
  const cg = E.initCampaign(players, { format: 'quick' });
  assert.deepEqual(planHostCmd({ action: 'mini', arg: { key: 'darts', pid: 'a' } }, { cg, players }), { do: 'mini', key: 'darts', pid: 'a' });
  assert.ok(planHostCmd({ action: 'mini', arg: { key: 'xx', pid: 'a' } }, { cg, players }).skip);
  assert.ok(planHostCmd({ action: 'miniEnd' }, { cg, players }).skip);
});

test('31.1 · /control & ταχύτητες πρόβας', () => {
  assert.match(fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8'), /path="\/control"/);
  assert.match(fs.readFileSync(new URL('../src/lib/movieFullAuto.js', import.meta.url), 'utf8'), /x2: 0\.5, x4: 0\.25/);
});
