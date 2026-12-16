import test from 'node:test';
import assert from 'node:assert/strict';
const E = await import('../src/lib/campaignEngine.js');
const N = await import('../src/lib/newGames.js');
const D = await import('../src/data/modes/newGames.js');
const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }, { id: 'c', name: 'Γ' }, { id: 'd', name: 'Δ' }];
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const base = () => E.initCampaign(ps, { format: 'quick', now: 1 });

test('6.3 · περιεχόμενο: 30 κάρτες Μπουκάλας, 16 παγίδες, 11 κρίκοι, 4 στάσεις χωρίς «Γέφυρα»', () => {
  assert.equal(D.SPIN_CARDS.length, 30); assert.equal(D.MOLE_TRAPS.length, 16); assert.equal(D.CHAIN_RINGS.length, 11); assert.equal(D.NG_POSES.length, 4);
  assert.ok(!JSON.stringify(D).includes('Γέφυρα') && !JSON.stringify(D).includes('Στάση «Τ»'));
  assert.ok(D.MOLE_TRAPS.find((t) => t.fx === 'pass4').text.includes('−4'), 'ΠΑΣΟ πάντα — με διπλό κόστος');
  assert.deepEqual(D.NEW_GAMES.map((g) => g.no), [6, 7, 8]);
});

test('6.3 · 🍾 Spin: γύρισμα, ΠΑΣΟ −2 + Συναγερμός Ουράς, ΑΝΤΑΛΛΑΓΗ +2, ρούχα μόνο με συναίνεση', () => {
  let cg = N.ngOpen(base(), 'spin', 2);
  cg = N.spinGo(cg, ps, 'night', seq(0, 0.3, 0.75), 3);
  const { target, tail } = cg.ng; assert.notEqual(target, tail);
  const p0 = E.statsOf(cg, target).points; const l0 = E.statsOf(cg, tail).loot;
  cg = N.spinChoice(cg, target, 'pass', ps, 4);
  assert.equal(E.statsOf(cg, target).points, p0 - 2); assert.equal(E.statsOf(cg, tail).loot, l0 + 1); assert.equal(cg.ng.result, 'pass');
  cg = N.spinGo(cg, ps, 'classic', seq(0.1, 0.5, 0.2), 5);
  const t2 = cg.ng.target; const sub = ps.find((p) => p.id !== t2 && p.id !== cg.ng.tail).id;
  cg = N.spinSwap(cg, sub, ps); const s0 = E.statsOf(cg, sub).points;
  cg = N.spinResult(cg, true, ps);
  assert.ok(E.statsOf(cg, sub).points >= s0 + 2);
  // κάρτα 23 (σουτιέν) χωρίς συναίνεση → εναλλακτική
  let c3 = N.ngOpen(base(), 'spin', 2);
  const i23 = D.SPIN_CARDS.filter((x) => x.modes.includes('night')).findIndex((x) => x.undress);
  const n = D.SPIN_CARDS.filter((x) => x.modes.includes('night')).length;
  c3 = N.spinGo(c3, ps, 'night', seq(0, 0.3, (i23 + 0.5) / n), 3);
  assert.equal(N.spinCard(c3.ng).undress, true); assert.equal(c3.ng.alt, true);
  let c4 = N.setConsent(N.ngOpen(base(), 'spin', 2), ps[0].id, true);
  c4 = N.spinGo(c4, ps, 'night', seq(0, 0.3, (i23 + 0.5) / n), 3); assert.equal(c4.ng.alt, false);
});

test('6.3 · 🎭 Υποκόπτης: παγίδα μόνο από τον Υποκόπτη, ψηφοφορία, ανακάλυψη −2 / σωστές +2', () => {
  let cg = N.ngOpen(base(), 'mole', 2);
  cg = N.moleStart(cg, ps, seq(0, 0.5, 0.1, 0.2, 0.7), 3);
  const { mole, scene, offer } = cg.ng; assert.notEqual(mole, scene); assert.equal(offer.length, 2);
  assert.equal(N.moleArm(cg, scene, offer[0]), cg, 'άλλη δεν οπλίζει');
  cg = N.moleArm(cg, mole, offer[0]); assert.equal(cg.ng.trap, offer[0]);
  cg = N.moleScene(cg, 'ok', ps); assert.equal(cg.ng.phase, 'vote');
  const voters = ps.filter((p) => p.id !== mole);
  voters.forEach((p) => { cg = N.moleVote(cg, p.id, mole); });
  const m0 = E.statsOf(cg, mole).points; const v0 = E.statsOf(cg, voters[0].id).points;
  cg = N.moleReveal(cg, ps);
  assert.equal(cg.ng.result, 'found'); assert.equal(E.statsOf(cg, mole).points, m0 - 2); assert.equal(E.statsOf(cg, voters[0].id).points, v0 + 2);
});

test('6.3 · 🔗 Αλυσίδα: 11 κρίκοι, επιτυχία → διαλέγει την επόμενη, αποτυχία → κλειδωμένη, τελικός +6 & Στέμμα', () => {
  let cg = N.ngOpen(base(), 'chain', 2);
  cg = N.chainStart(cg, ps, 'a', Math.random, 3);
  cg = N.chainChoice(cg, 'a', 'do', null, ps, 4); assert.equal(cg.ng.phase, 'run');
  cg = N.chainResult(cg, true, ps); assert.equal(cg.ng.phase, 'pick');
  cg = N.chainPick(cg, 'a', 'b', ps); assert.equal(cg.ng.holder, 'b'); assert.equal(cg.ng.idx, 1);
  cg = N.chainResult(cg, false, ps); assert.equal(cg.ng.holder, 'b'); assert.equal(cg.ng.idx, 2); assert.equal(cg.ng.locked, true);
  while (cg.ng.idx < 8) { cg = N.chainResult(cg, true, ps); cg = N.chainPick(cg, cg.ng.holder, cg.ng.holder === 'c' ? 'd' : 'c', ps); }
  assert.equal(cg.ng.idx, 8); const h = cg.ng.holder;
  cg = N.chainResult(cg, true, ps); cg = N.chainPick(cg, h, 'a', ps); assert.equal(cg.ng.partner, 'a'); assert.equal(cg.ng.idx, 9);
  cg = N.chainResult(cg, true, ps); assert.equal(cg.ng.idx, 10);
  const w0 = E.statsOf(cg, 'a').points;
  cg = N.chainFinal(cg, 'a', ps); assert.equal(cg.ng.crown, 'a'); assert.equal(E.statsOf(cg, 'a').points, w0 + 6); assert.equal(cg.ng.phase, 'end');
});
