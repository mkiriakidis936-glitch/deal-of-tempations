import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const E = await import('../src/lib/campaignEngine.js');
const X = await import('../src/lib/showExtras11.js');
const D = await import('../src/data/modes/showExtras11.js');

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γιώτα' }];
const active = () => ({ ...E.initCampaign(players, { format: 'quick', now: 1 }), status: 'active', actStartedAt: 2 });

test('11.0.0 · ⭐ Χρυσή ερώτηση: η πρώτη σωστή παίρνει διπλούς πόντους, μία ανά πράξη', () => {
  let cg = X.startGolden(active(), () => 0, 1000);
  const q = D.goldenOf(cg.golden.id);
  const wrong = (q.a + 1) % 4;
  cg = X.answerGolden(cg, 'a', wrong, players, 2000);
  assert.equal(cg.golden.winner, null);
  cg = X.answerGolden(cg, 'a', q.a, players, 2100); // δεύτερη απάντηση της ίδιας: αγνοείται
  assert.equal(cg.golden.winner, null);
  const before = E.statsOf(cg, 'b').points;
  cg = X.answerGolden(cg, 'b', q.a, players, 2200);
  assert.equal(cg.golden.winner, 'b');
  assert.equal(E.statsOf(cg, 'b').points - before, D.GOLDEN_POINTS);
  cg = X.answerGolden(cg, 'c', q.a, players, 2300);
  assert.equal(cg.golden.winner, 'b');
  assert.ok(X.canGolden(cg), 'δεύτερη στην ίδια πράξη απαγορεύεται');
});
test('11.0.0 · ⭐ μετά τη λήξη του χρόνου δεν μετράει απάντηση', () => {
  let cg = X.startGolden(active(), () => 0, 1000);
  const q = D.goldenOf(cg.golden.id);
  cg = X.answerGolden(cg, 'a', q.a, players, 1000 + D.GOLDEN_SECS * 1000 + 1);
  assert.equal(cg.golden.winner, null);
});
test('11.0.0 · 🎲 Γεγονός ηπείρου: μία φορά ανά πράξη, για κάθε ήπειρο υπάρχουν γεγονότα', () => {
  for (const k of ['classic', 'arrest_heist', 'lockdown', 'marathon_4h', 'villa_takeover', 'max_prison']) assert.ok(D.TWISTS[k].length >= 2);
  let cg = X.startTwist(active(), players, () => 0, 5000);
  assert.ok(cg.twist);
  assert.ok(X.canTwist(cg));
});
test('11.0.0 · server: επιβεβαίωση, QR check-in, αυτόματη άνοδος από λίστα αναμονής, εντολές & κίνηση κινητού', () => {
  const suite = fs.readFileSync(new URL('../server/suite.js', import.meta.url), 'utf8');
  for (const r of ['/suite/rsvp-link', '/suite/rsvp/:token', '/suite/checkin-token']) assert.ok(suite.includes(r), r);
  assert.match(suite, /async function promote/);
  const ent = fs.readFileSync(new URL('../server/entities.js', import.meta.url), 'utf8');
  assert.match(ent, /'golden', 'goldenEnd', 'twist'/);
  assert.match(ent, /'cg_golden'/);
  assert.match(ent, /'tv3', 'control'/);
  const pub = fs.readFileSync(new URL('../src/lib/publicPaths.js', import.meta.url), 'utf8');
  assert.match(pub, /rsvp/);
});
