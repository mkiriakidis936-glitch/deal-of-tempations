// 28.0.0 · Ομάδα Β: Κονσόλα στο κινητό (/host) + Αυτόματη ανάκτηση.
import test from 'node:test';
import assert from 'node:assert/strict';
import { needsSafetyPoll, joinBackoff, keepTrying } from '../src/lib/recovery.js';
import { planHostCmd, hostLive, hostStamp } from '../src/lib/hostRemote.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];

test('ανάκτηση: εφεδρικός έλεγχος μόνο όταν η ζωντανή σύνδεση δεν δουλεύει', () => {
  assert.equal(needsSafetyPoll({ subscriptions: 0, state: 'closed' }, 100), false);
  assert.equal(needsSafetyPoll({ subscriptions: 1, state: 'open', lastSeen: 90000 }, 100000), false);
  assert.equal(needsSafetyPoll({ subscriptions: 1, state: 'open', lastSeen: 1000 }, 100000), true);
  assert.equal(needsSafetyPoll({ subscriptions: 1, state: 'connecting' }, 100), true);
  assert.equal(needsSafetyPoll({ subscriptions: 1, state: 'none' }, 100), true);
});

test('ανάκτηση: επαναλήψεις 2″→3″→5″→8″→10″ για πάντα, σταματούν όταν μπει', async () => {
  assert.deepEqual([0, 1, 2, 3, 4, 50].map(joinBackoff), [2000, 3000, 5000, 8000, 10000, 10000]);
  const waits = [];
  let calls = 0;
  const pending = [];
  const wait = (fn, ms) => { waits.push(ms); pending.push(fn); return pending.length; };
  keepTrying(async () => { calls += 1; return calls >= 3; }, { wait, clear: () => {} });
  await new Promise((r) => setImmediate(r));
  await pending.shift()(); await pending.shift()?.();
  assert.equal(calls, 3);
  assert.deepEqual(waits, [2000, 3000]);
  assert.equal(pending.length, 0);
});

test('ανάκτηση: stop() σταματά τις επαναλήψεις', async () => {
  let calls = 0;
  const pending = [];
  const stop = keepTrying(async () => { calls += 1; return false; }, { wait: (fn) => { pending.push(fn); return 1; }, clear: () => {} });
  await new Promise((r) => setImmediate(r));
  stop();
  await pending.shift()();
  assert.equal(calls, 1);
});

test('κονσόλα κινητού: το Tablet εκτελεί μόνο ό,τι ισχύει τώρα', () => {
  const cg = { status: 'active', trial: { id: 'shoe', pid: 'a', at: 1 }, undo: [{}] };
  assert.deepEqual(planHostCmd({ action: 'trial', arg: { outcome: 'win' } }, { cg, players }), { do: 'trial', outcome: 'win' });
  assert.ok(planHostCmd({ action: 'trial', arg: { outcome: 'win' } }, { cg: { ...cg, trial: null }, players }).skip);
  assert.ok(planHostCmd({ action: 'trial', arg: { outcome: 'boom' } }, { cg, players }).skip);
  assert.deepEqual(planHostCmd({ action: 'points', arg: { pid: 'b', delta: 1 } }, { cg, players }), { do: 'points', pid: 'b', delta: 1 });
  assert.ok(planHostCmd({ action: 'points', arg: { pid: 'zz', delta: 1 } }, { cg, players }).skip);
  assert.ok(planHostCmd({ action: 'points', arg: { pid: 'a', delta: 5 } }, { cg, players }).skip);
  assert.deepEqual(planHostCmd({ action: 'undo' }, { cg, players }), { do: 'undo' });
  assert.ok(planHostCmd({ action: 'undo' }, { cg: { ...cg, undo: [] }, players }).skip);
  assert.ok(planHostCmd({ action: 'standby' }, { cg: { status: 'finale' }, players }).skip);
  assert.deepEqual(planHostCmd({ action: 'stop' }, { cg, players }), { do: 'stop' });
  assert.ok(planHostCmd({ action: 'stop' }, { cg: null, players }).skip);
  assert.ok(planHostCmd({ action: 'xyz' }, { cg, players }).skip);
});

test('κονσόλα κινητού: «Κάνε το» μόνο αν το βήμα δεν άλλαξε στο μεταξύ', () => {
  const cg = { status: 'transition' };
  assert.deepEqual(planHostCmd({ action: 'director', arg: { key: 'start:0' } }, { cg, players, directorKey: 'start:0' }), { do: 'director' });
  assert.match(planHostCmd({ action: 'director', arg: { key: 'start:0' } }, { cg, players, directorKey: 'close:0' }).skip, /άλλαξε/);
  assert.ok(planHostCmd({ action: 'director', arg: { key: 'start:0' } }, { cg, players, directorKey: null }).skip);
});

test('κονσόλα κινητού: οι επιλογές της κάρτας φτάνουν και στο κινητό', () => {
  const cg = { card: { id: 'who', pid: 'a', at: 1 } };
  const live = hostLive(cg);
  assert.equal(live.kind, 'card');
  assert.ok(live.opts.length >= 2);
  assert.deepEqual(planHostCmd({ action: 'card', arg: { opt: 1 } }, { cg, players }), { do: 'cardOpt', opt: 1 });
  assert.ok(planHostCmd({ action: 'card', arg: { opt: 99 } }, { cg, players }).skip);
  assert.ok(planHostCmd({ action: 'card', arg: { outcome: 'win' } }, { cg, players }).skip);
  assert.ok(planHostCmd({ action: 'card', arg: { opt: 0 } }, { cg: { card: { ...cg.card, done: 'x' } }, players }).skip);
  assert.equal(hostLive({ trial: { id: 'shoe', pid: 'a', until: 11000 } }, 1000).left, 10);
  assert.equal(hostLive({}), null);
});

test('κονσόλα κινητού: η «υπογραφή» αλλάζει όταν το Tablet εκτελέσει', () => {
  const a = hostStamp({ cg: { log: [{ t: 1 }], status: 'active' } });
  assert.notEqual(a, hostStamp({ cg: { log: [{ t: 2 }, { t: 1 }], status: 'active' } }));
  assert.notEqual(a, hostStamp({ cg: { log: [{ t: 1 }], status: 'active' }, stop: true }));
  assert.equal(a, hostStamp({ cg: { log: [{ t: 1 }], status: 'active' } }));
});
