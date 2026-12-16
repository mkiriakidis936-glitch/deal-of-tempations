import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) { if (spec.startsWith('@/')) { const p = path.join(root, spec.slice(2)); return next(pathToFileURL(p.endsWith('.js') ? p : `${p}.js`).href, ctx); } return next(spec, ctx); } });
const K = await import('../src/lib/lockdown.js');
const { LK_DECK, LOCK_CHOICE } = await import('../src/data/modes/lockdown.js');

test('33.2.0 · Lockdown & Heels: ολόκληρη παρτίδα με εικονικές, από τον δρόμο των κινητών', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const players = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id.toUpperCase(), bot: true }));
  let cg = K.open({ log: [] }, players, 1000);
  cg = K.setting(cg, { rounds: 3 }, 1000);
  assert.equal(LK_DECK.length, 33);
  let t = 2000;
  cg = K.startMatch(cg, t, rnd);
  assert.equal(K.active(cg).length, 5);
  assert.equal(K.active(cg).filter((p) => cg.lock.ps[p].role === 'bad').length, 1);
  for (let i = 0; i < 400 && cg.lock.phase !== 'end'; i++) {
    t += 3000;
    cg = K.botMoves(cg, players.map((p) => p.id), t, rnd);
    cg = K.tick(cg, t + 60000, rnd);
  }
  assert.equal(cg.lock.phase, 'end');
  assert.ok(['squad', 'bad'].includes(cg.lock.winner.team));
  assert.equal(cg.lock.winner.table.length, 5);
});

test('33.2.0 · κινήσεις κινητού: μόνο οι γνωστές μορφές', () => {
  ['offer:25', 'unlock', 'act:cuff:p1::back', 'act:swap:p1:p2:laces', 'act:wait:::', 'col:rbgy:1234', 'tap:early', 'tap:321', 'vote:p1', 'key:p1', 'abil:p1', 'again'].forEach((x) => assert.ok(LOCK_CHOICE.test(x), x));
  ['offer:-1', 'act:kill:p1::', 'col:rbg:1', 'drop table'].forEach((x) => assert.ok(!LOCK_CHOICE.test(x), x));
});
