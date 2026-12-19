import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRealtimeBus, encodeEvent, decodeEvent, MAX_INLINE_BYTES, CHANNEL } from '../server/realtimeBus.js';

// Ψεύτικη «βάση»: ό,τι γίνεται NOTIFY φτάνει σε όλους τους ακροατές, όπως στην Postgres.
function fakeDb() {
  const listeners = new Set();
  const records = new Map();
  const pool = {
    async query(sql, params) {
      if (/pg_notify/.test(sql)) { for (const c of listeners) setImmediate(() => c.emit('notification', { channel: params[0], payload: params[1] })); }
      return { rows: [] };
    },
    async connect() {
      const c = new EventEmitter();
      c.query = async (sql) => { if (/^LISTEN/.test(sql)) listeners.add(c); if (/^UNLISTEN/.test(sql)) listeners.delete(c); return { rows: [] }; };
      c.release = () => listeners.delete(c);
      return c;
    },
  };
  return { pool, records };
}
const quiet = { warn() {} };
const tick = () => new Promise((r) => setTimeout(r, 15));
// περιμένει ώσπου να ισχύσει η συνθήκη (έως 1″) — όχι σταθερό διάστημα, για να μην «πέφτει» σε φορτωμένο μηχάνημα
const until = async (fn, ms = 1000) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await tick(); };

test('14.0.0 · αλλαγή σε ένα replica φτάνει στις συσκευές του άλλου (και όχι ξανά στο ίδιο)', async () => {
  const { pool } = fakeDb();
  const gotA = []; const gotB = [];
  const a = createRealtimeBus({ pool, deliver: (e, ev) => gotA.push([e, ev]), fetchRecord: async () => null, enabled: true, log: quiet });
  const b = createRealtimeBus({ pool, deliver: (e, ev) => gotB.push([e, ev]), fetchRecord: async () => null, enabled: true, log: quiet });
  await a.start(); await b.start();
  a.publish('GameSession', { type: 'update', id: 's1', data: { id: 's1', sessionCode: 'ABC', state: { x: 1 } } });
  await until(() => gotB.length > 0); await tick();
  assert.equal(gotA.length, 0);
  assert.deepEqual(gotB, [['GameSession', { type: 'update', id: 's1', data: { id: 's1', sessionCode: 'ABC', state: { x: 1 } } }]]);
  await a.stop(); await b.stop();
});

test('14.0.0 · μεγάλη κατάσταση βραδιάς στέλνεται χωρίς data και διαβάζεται από τη βάση', async () => {
  const { pool } = fakeDb();
  const big = { id: 's2', sessionCode: 'XYZ', state: { blob: 'x'.repeat(MAX_INLINE_BYTES + 100) } };
  const enc = decodeEvent(encodeEvent('i1', 'GameSession', { type: 'update', id: 's2', data: big }));
  assert.equal(enc.d, undefined); assert.equal(enc.sc, 'XYZ');
  const got = [];
  const a = createRealtimeBus({ pool, deliver: () => {}, fetchRecord: async () => null, enabled: true, log: quiet });
  const b = createRealtimeBus({ pool, deliver: (e, ev) => got.push(ev), fetchRecord: async (id) => (id === 's2' ? big : null), enabled: true, log: quiet });
  await a.start(); await b.start();
  a.publish('GameSession', { type: 'update', id: 's2', data: big });
  a.publish('GameSession', { type: 'delete', id: 's9', data: { id: 's9', sessionCode: 'XYZ' } });
  await until(() => got.length >= 2);
  assert.equal(got[0].data, big);
  assert.deepEqual(got[1], { type: 'delete', id: 's9', data: { id: 's9', sessionCode: 'XYZ' } });
});

test('14.0.0 · REALTIME_BUS=off ή βάση εκτός: δεν πετά σφάλμα, ξαναπροσπαθεί', async () => {
  const off = createRealtimeBus({ pool: { query: () => { throw new Error('no'); }, connect: () => { throw new Error('no'); } }, deliver() {}, fetchRecord: async () => null, enabled: false, log: quiet });
  await off.start(); off.publish('X', { type: 'create', id: 1 });
  assert.equal(off.stats.published, 0);
  const broken = createRealtimeBus({ pool: { query: async () => { throw new Error('down'); }, connect: async () => { throw new Error('down'); } }, deliver() {}, fetchRecord: async () => null, enabled: true, log: quiet, retryMs: 5 });
  await broken.start(); broken.publish('X', { type: 'create', id: 1 });
  await until(() => broken.stats.errors >= 2);
  assert.ok(broken.stats.errors >= 2);
  assert.equal(broken.stats.connected, false);
  await broken.stop();
  assert.equal(CHANNEL, 'dot_realtime');
});

test('12.0.1 · large undo stacks bypass serialization, small updates stay inline', () => {
  const cg = { undo: Array(5).fill({ players: {} }) };
  const event = { type: 'update', id: 'm', data: { sessionCode: 'TEST', state: { mg: { cg } } } };
  const message = () => decodeEvent(encodeEvent('local', 'GameSession', event));
  const large = message();
  assert.equal(large.id, 'm');
  assert.equal(large.sc, 'TEST');
  assert.equal(large.d, undefined);
  cg.undo = [];
  assert.deepEqual(message().d, event.data);
});
