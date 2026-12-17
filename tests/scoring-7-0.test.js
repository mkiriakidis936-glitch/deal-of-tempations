import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DATABASE_URL ||= 'postgresql://u:p@127.0.0.1:1/none';
process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123';
const E = await import('../src/lib/campaignEngine.js');
const { applyMovieAction } = await import('../src/lib/movieActions.js');
const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }, { id: 'c', name: 'Γ' }];
const base = () => E.initCampaign(ps, { format: 'quick', now: 1 });

test('7.0 · κάθε αλλαγή γράφεται μία φορά με μοναδικό κωδικό· ίδιο eid δεύτερη φορά → καμία αλλαγή', () => {
  let c = E.applyDelta(base(), 'a', { points: 3 }, { eid: 'x1' });
  c = E.applyDelta(c, 'a', { points: 3 }, { eid: 'x1' });
  c = E.applyDelta(c, 'b', { loot: 2 });
  assert.equal(E.statsOf(c, 'a').points, 3);
  assert.equal(c.ledger.length, 2);
  assert.equal(new Set(c.ledger.map((e) => e.no)).size, 2);
});

test('7.0 · αντιλογισμός: ακριβώς η αντίστροφη εγγραφή, μία φορά, με αιτιολογία', () => {
  let c = E.applyDelta(base(), 'a', { points: 4, loot: 1, tokens: 1 });
  const id = c.ledger[0].no;
  c = E.reverseEvent(c, id, 'λάθος παίκτρια');
  c = E.reverseEvent(c, id, 'ξανά');
  const s = E.statsOf(c, 'a');
  assert.equal(s.points, 0); assert.equal(s.loot, 0); assert.equal(s.tokens, E.statsOf(base(), 'a').tokens);
  const rev = c.ledger.filter((e) => e.rev === id);
  assert.equal(rev.length, 1); assert.equal(rev[0].why, 'λάθος παίκτρια');
  assert.deepEqual(rev[0].d, { p: -4, l: -1, k: -1 });
});

test('7.0 · Αναίρεση γράφεται κι αυτή στο βιβλίο', () => {
  let c = E.applyDelta(base(), 'a', { points: 2 });
  c = E.undo(c);
  assert.equal(E.statsOf(c, 'a').points, 0);
  assert.deepEqual(c.ledger[0].d, { p: -2 }); assert.equal(c.ledger[0].why, '↶ Αναίρεση');
});

test('7.0 · ίδια ενέργεια κινητού δύο φορές → μία καταχώριση', () => {
  let c = { ...base(), nailsOpen: true };
  const a = { type: 'cg_nail', playerId: 'a', nail: 'Κόκκινο', at: 555 };
  c = applyMovieAction(c, a, { players: ps }).cg;
  const once = E.statsOf(c, 'a').points;
  c = { ...c, players: { ...c.players, a: { ...c.players.a, nailLocked: false } } };
  c = applyMovieAction(c, a, { players: ps }).cg;
  assert.equal(E.statsOf(c, 'a').points, once);
});

test('7.0 · Τελικό = Πόντοι + Λεία + 3×Ζώνες + 5×Ήπειροι (μία φορά η καθεμία) + μπόνους', () => {
  let c = base();
  c = E.applyDelta(c, 'a', { points: 52, loot: 8, zones: 3, bonus: 8 }, { undoable: false });
  c = { ...c, conquered: { 0: { continent: 'classic', winner: 'a' }, 1: { continent: 'heist', winner: 'a' }, 2: { continent: 'classic', winner: 'a' } } };
  assert.equal(E.finalScore(c, 'a'), 52 + 8 + 9 + 10 + 8); // 87
});

test('7.0 · ισοβαθμία: Ζώνες → Λεία → Μονομαχία', () => {
  let c = base();
  c = E.applyDelta(c, 'a', { points: 10, zones: 1 }, { undoable: false }); // 13
  c = E.applyDelta(c, 'b', { points: 13 }, { undoable: false }); // 13
  assert.equal(E.ranking(c, ps)[0].id, 'a');
  let d = E.applyDelta(base(), 'a', { points: 10, loot: 2 }, { undoable: false });
  d = E.applyDelta(d, 'b', { points: 11, loot: 1 }, { undoable: false });
  assert.equal(E.ranking(d, ps)[0].id, 'a');
  let t = E.applyDelta(base(), 'a', { points: 5 }, { undoable: false });
  t = E.applyDelta(t, 'b', { points: 5 }, { undoable: false });
  assert.deepEqual(E.topTie(t, ps, { final: true }).sort(), ['a', 'b']);
  assert.equal(E.finalWinner(t, ps), null);
});

test('7.0 · κλείδωμα φινάλε: δεύτερο κλείσιμο ίδιο αποτέλεσμα, καμία αλλαγή μετά', () => {
  let c = E.applyDelta(base(), 'a', { points: 9 }, { undoable: false });
  c = E.applyDelta(c, 'b', { points: 4 }, { undoable: false });
  const l1 = E.lockFinal(c, ps, 100);
  const l2 = E.lockFinal(l1, ps, 200);
  assert.deepEqual(l1.finalLock, l2.finalLock);
  const after = E.applyDelta(l2, 'b', { points: 50 });
  assert.equal(after, l2);
  assert.equal(E.ranking(l2, ps, { final: true })[0].id, 'a');
  assert.equal(E.statsOf(E.unlockFinal(l2), 'a').points, 9);
});

test('7.0 · υπογραφή διπλού πατήματος: ίδια αλλαγή → ίδια υπογραφή', () => {
  const c = base();
  const x = E.applyDelta(c, 'a', { points: 1 });
  const y = E.applyDelta(c, 'b', { points: 1 });
  assert.equal(E.scoreSig(c, x), E.scoreSig(c, E.applyDelta(c, 'a', { points: 1 })));
  assert.notEqual(E.scoreSig(c, x), E.scoreSig(c, y));
  assert.equal(E.scoreSig(c, c), '');
});

test('7.0.1 · οι εγγραφές του βιβλίου δεν έχουν «id» (ο server ενώνει λίστες με id → δεν θα κόβονταν)', async () => {
  const { deepMerge } = await import('../server/entities.js');
  let c = base();
  for (let i = 0; i < E.LEDGER_MAX + 20; i += 1) c = E.applyDelta(c, 'a', { points: 1 }, { undoable: false });
  assert.ok(c.ledger.every((e) => !('id' in e) && e.no));
  const old = { ledger: c.ledger.slice(5).concat([{ no: 'E0', t: 0, pid: 'a', d: { p: 1 } }]) };
  const merged = deepMerge(old, { ledger: c.ledger }, '', true);
  assert.equal(merged.ledger.length, E.LEDGER_MAX);
  assert.equal(merged.ledger[0].no, c.ledger[0].no);
});
