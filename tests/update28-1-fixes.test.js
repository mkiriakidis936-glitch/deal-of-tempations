import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { sanitizePublicSession, validatePlayerPatch } = await import('../server/entities.js');
const { holdClocks } = await import('../server/holdClocks.js');
const { initCampaign } = await import('../src/lib/campaignEngine.js');
const V = await import('../src/v281/engine.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const players = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const base = () => { const cg = initCampaign(players); return { ...cg, players: Object.fromEntries(players.map((p) => [p.id, { ...(cg.players?.[p.id] || {}), tokens: 3 }])) }; };
const running = { id: 1, pid: 'c', itemId: 'x', at: 1, done: false };

test('28.1.0 · ΣΤΟΠ: ούτε ψήφοι ούτε πονταρίσματα, ο χρόνος δεν μετράει', () => {
  const st = (mg) => ({ players, mg });
  const p = (x) => ({ mg: { playerAction: { playerId: 'a', at: 1, ...x } } });
  const acts = [{ type: 'cg_tr_vote', target: 'b' }, { type: 'cg_cas_bet', bet: 'n', value: 7, amt: 1 }, { type: 'cg_cas_clear' }, { type: 'cg_cas_pick', target: 'b' }, { type: 'cg_lad_stop' }, { type: 'cg_gc_vote', value: 'w2_chair' }];
  for (const x of acts) { assert.equal(validatePlayerPatch(st({}), p(x), 'a'), true, x.type); assert.equal(validatePlayerPatch(st({ stop: true }), p(x), 'a'), false, x.type); }
  const run = { mg: { stop: false, cg: { cas: { phase: 'spin', spinAt: 10000 }, gc: { phase: 'apology', at: 9000 } } } };
  const stop = holdClocks(run, { ...run, mg: { ...run.mg, stop: true } }, 11000);
  const go = holdClocks(stop, { ...stop, mg: { ...stop.mg, stop: false } }, 31000);
  assert.equal(go.mg.cg.cas.spinAt, 30000); assert.equal(go.mg.cg.gc.at, 29000);
});

test('28.1.0 · η Προδότρια και οι ψήφοι μένουν κρυφές', () => {
  const mk = (phase) => ({ state: { players, mg: { cg: { players: {}, tr: { phase, traitor: 'b', votes: { a: 'b', c: 'a' } } } } } });
  assert.equal(sanitizePublicSession(mk('vote'), 'a').state.mg.cg.tr.traitor, null);
  assert.deepEqual(sanitizePublicSession(mk('vote'), 'a').state.mg.cg.tr.votes, { a: 'b' });
  assert.equal(sanitizePublicSession(mk('play'), 'b').state.mg.cg.tr.traitor, 'b');
  assert.equal(sanitizePublicSession(mk('reveal'), 'a').state.mg.cg.tr.traitor, 'b');
});

test('28.1.0 · κανένα παιχνίδι δεν σβήνει Τροχό', () => {
  const lad = { ...V.ladStart(base(), 'a', ['q1', 'q2']), wheel: running };
  assert.equal(V.ladStop({ ...lad, lad: { ...lad.lad, step: 2 } }, 'a').wheel, running); assert.equal(V.ladAnswer(lad, false), lad);
  const gc = { ...V.gcOpenVote(V.gcStart(base(), 'a')), wheel: running };
  assert.equal(V.gcClose(gc), gc);
  const cas = { ...base(), cas: { phase: 'done', queue: ['a'], results: {}, picks: {} } };
  assert.equal(V.casOpen(cas), cas); assert.equal(V.casEnd(cas), cas);
  const spun = V.casNextWheel(cas); assert.equal(spun.wheel.pid, 'a'); assert.equal(V.casEnd(spun).cas, null);
  assert.equal(V.trEnd({ tr: { queue: ['a'] } }).tr.queue.length, 1);
});

test('28.1.0 · ρουλέτα: πληρώνει από κάθε καρτέλα και σωστά', () => {
  let cg = V.casBet(V.casOpen(base(), 0), 'a', 'red', null, 1); cg = V.casBet(cg, 'b', 'black', null, 1);
  cg = V.casSpin(cg, 1000, () => 1.5 / 37);
  assert.equal(V.casResolve(cg, 2000), cg);
  const end = V.casResolve(cg, 1000 + V.SPIN_MS_CAS);
  assert.deepEqual(end.cas.results, { a: 1, b: -1 }); assert.deepEqual(end.cas.queue, ['b']); assert.equal(end.players.a.tokens, 4);
  assert.match(read('src/components/modes/ActCampaign.jsx'), /useCasinoTicker\(\{ cg, up, off: mirror \|\| !driveLeader \|\| stopped \}\)/);
});

test('28.1.0 · κινητό, Τροχός TV και Site', () => {
  assert.match(read('src/components/modes/MovieShowMobile.jsx'), /if \(v281PhoneOn\(cg, me\)\) out\.push/);
  assert.doesNotMatch(read('src/components/modes/MovieShowTV.jsx'), /className="mv-rise" style=\{\{[^}]*translate/);
  assert.match(read('src/site23/Extras28.jsx'), /window\.self !== window\.top/);
});
