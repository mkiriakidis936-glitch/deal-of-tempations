import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as X from '../src/lib/showExtras.js';
import * as E from '../src/lib/campaignEngine.js';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { sanitizePublicSession } = await import('../server/entities.js');

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γιώτα' }];
const base = () => ({ ...E.initCampaign(players, { format: 'h48', now: 1000 }), status: 'active' });

test('19.0.0 · Χρυσή Βαλίτσα: η πρώτη που πατά κερδίζει δώρο ή παγίδα', () => {
  let cg = X.startGold(base(), { now: 5000, rng: () => 0.1 });
  assert.equal(cg.gold.prize, 'gift');
  cg = X.resolveGold(cg, { gold: { at: 5000, winner: 'b' } }, players, 6000);
  assert.equal(cg.gold.result.pid, 'b');
  assert.equal(E.statsOf(cg, 'b').points, E.statsOf(base(), 'b').points + X.GOLD_GIFT);
  let trap = X.startGold(base(), { now: 5000, rng: () => 0.9 });
  trap = X.resolveGold(trap, {}, players, 5000 + X.GOLD_MS + 4000);
  assert.equal(trap.gold.result.pid, null);
});

test('19.0.0 · Τελικός: στοιχήματα → επιλογή → αποκάλυψη, η νικήτρια πρώτη στο φινάλε', () => {
  let cg = E.applyDelta(base(), 'c', { points: 9 });
  cg = X.startDuel(cg, players, { now: 1000, rng: () => 0.2 });
  assert.equal(cg.duel.pids[0], 'c');
  assert.equal(cg.duel.gold, 'A');
  cg = X.advanceDuel(cg, {}, players, { now: 1000 + X.DUEL_BET_MS });
  assert.equal(cg.duel.phase, 'pick');
  cg = X.advanceDuel(cg, { duelpick: { at: 1000, choice: 'B' } }, players, { now: 1000 + X.DUEL_BET_MS + 10 });
  assert.equal(cg.duel.phase, 'reveal');
  assert.notEqual(cg.duel.winner, 'c');
  const rank = X.withDuelWinner(E.ranking(cg, players), cg);
  assert.equal(rank[0].id, 'c', '21.0.0 · νικήτρια με το Τελικό Σκορ, όχι με τη βαλίτσα');
});

test('19.0.0 · Ταμπλό ποινών: φρενάρει πάντα στο πλακίδιο της κλήρωσης', () => {
  for (let target = 0; target < 8; target += 1) {
    const wl = { at: 0, index: target };
    const stopAt = X.boardStopAt(wl, { stop: { at: 0, t: 3100 } }, 3100);
    assert.equal(X.boardIndex({ at: 0, stopAt, now: stopAt + X.BOARD_DECEL_MS, n: 8, target }), target);
  }
  assert.equal(X.boardStopAt({ at: 0 }, {}, null), X.BOARD_CHASE_MS);
});

test('19.0.0 · Δημόσια κατάσταση: κρυφό περιεχόμενο βαλίτσας, ψήφοι μόνο ως σύνολα, χωρίς token του LIVE', () => {
  const cg = { ...base(), gold: { at: 1, until: 2, prize: 'trap', amount: 3, result: null }, duel: { at: 1, pids: ['a', 'b'], phase: 'bet', gold: 'B' } };
  const rec = sanitizePublicSession({ state: { players, mg: { cg }, live: { on: true, token: 'f'.repeat(32) }, polls: { banker: { at: 1, votes: { a: 'deal', b: 'deal', c: 'nodeal' } } } } }, 'c');
  assert.equal(rec.state.mg.cg.gold.prize, undefined);
  assert.equal(rec.state.mg.cg.duel.gold, undefined);
  // 28.0.0 · 9 · όσο η προσφορά είναι ανοιχτή: μόνο πόσες ψήφισαν (κρυφά ως την απόφαση)
  if (rec.state.mg?.cg?.dond?.status === 'offer') assert.equal(rec.state.polls.banker.n, 3); else assert.deepEqual(rec.state.polls.banker.tally, { deal: 2, nodeal: 1 });
  assert.deepEqual(rec.state.polls.banker.votes, rec.state.mg?.cg?.dond?.status === 'offer' ? { c: 'nodeal' } : { a: 'deal', b: 'deal', c: 'nodeal' }); // 28.0.0 · 9 · μετά την απόφαση φαίνονται όλες
  assert.deepEqual(rec.state.live, { on: true });
});

test('19.0.0 · Server: /poll, /presenter, LIVE λινκ & κάμερα Παρουσιάστριας', () => {
  const ent = fs.readFileSync('server/entities.js', 'utf8');
  assert.match(ent, /r\.post\('\/poll'/);
  assert.match(ent, /r\.post\('\/presenter'/);
  const cam = fs.readFileSync('server/camera.js', 'utf8');
  assert.match(cam, /r\.get\('\/live\/:token'/);
  assert.match(cam, /presenter-cam/);
  assert.match(fs.readFileSync('src/App.jsx', 'utf8'), /\/live\/:token/);
});

test('19.0.0 · Τόνος στούντιο ανά ήπειρο', () => {
  assert.equal(X.toneOf('classic'), 'gold');
  assert.equal(X.toneOf('arrest_heist'), 'siren');
  assert.equal(X.toneOf('villa_takeover'), 'pool');
  assert.ok(X.presenterScript({ cg: base(), players }).lines.length > 0);
});
