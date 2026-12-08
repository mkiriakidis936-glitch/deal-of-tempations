import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as X from '../src/lib/xGames.js';
import { X_GAMES } from '../src/data/modes/xGames.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ps = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }, { id: 'd', name: 'Δήμητρα' }];
const fresh = () => E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps);
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const pts = (cg, id) => E.statsOf(cg, id).points;

test('24.2.0 · 5 παιχνίδια + 2 Ειδικά Γεγονότα, τα Γεγονότα μόνο στις ηπείρους της Ληστείας', () => {
  assert.deepEqual(X_GAMES.map((g) => g.id), ['poker', 'roulette', 'trial', 'oracle', 'slots', 'vault', 'raid']);
  const cg = fresh();
  assert.equal(X.xAllowedHere(cg, 'poker'), true);
  assert.equal(X.xAllowedHere(cg, 'vault'), E.currentAct(cg).continent === 'arrest_heist' || E.currentAct(cg).continent === 'marathon_4h');
  assert.equal(X.xAllowedHere(E.jumpTo(cg, 'arrest_heist'), 'vault'), true);
});

test('24.2.0 · Πόκερ Ψεμάτων: σωστή προσφορά → χάνει όποια είπε «ΨΕΜΑ»', () => {
  let cg = X.pokerStart(fresh(), ['a', 'b', 'c'], { rng: seq(0.1, 0.2, 0.3, 0.9, 0.1, 0.1) });
  const hands = cg.xgame.data.hands;
  const dares = hands.filter((h) => h.suit === 'dare').length;
  assert.equal(X.pokerCanBid(cg.xgame.data, 0, 'truth'), false);
  cg = X.pokerBid(cg, Math.max(1, dares), 'dare', ps);
  const bidder = cg.xgame.data.bid.by;
  cg = X.pokerCall(cg, ps);
  assert.equal(cg.xgame.result.bidTrue, dares >= 1);
  const loser = cg.xgame.result.loser;
  assert.equal(pts(cg, loser), -2);
  assert.equal(loser === bidder, !cg.xgame.result.bidTrue);
  assert.ok(cg.xgame.doneAt);
});

test('24.2.0 · Ρουλέτα: η πρώτη δίνει το επόμενο κομμάτι, η δεύτερη +1 Λεία', () => {
  let cg = X.rouletteSpin(fresh(), ps, { rng: seq(0, 0) });
  const { a, b, piece } = cg.xgame.data;
  assert.equal(piece, 'shoeL');
  cg = X.rouletteApply(cg, ps);
  assert.equal(E.statsOf(cg, a).state.shoeL, 'off');
  assert.equal(E.statsOf(cg, b).loot, 1);
});

test('24.2.0 · Η Δίκη: ψήφοι από τα κινητά (verdict), ισοψηφία = Αθώα, η κατηγορούμενη δεν μετράει', () => {
  let cg = X.trialOpenVote(X.trialStart(fresh(), 'a', 'Προδοσία'));
  assert.equal(cg.votes.kind, 'verdict');
  cg = { ...cg, votes: { ...cg.votes, ballots: { a: 'Αθώα', b: 'Ένοχη', c: 'Ένοχη', d: 'Αθώα' } } };
  cg = X.trialVerdict(cg, ps);
  assert.equal(cg.xgame.result.verdict, 'Ένοχη');
  assert.equal(pts(cg, 'a'), -3);
  assert.equal(E.statsOf(cg, 'a').wanted, 1);
  let t = X.trialOpenVote(X.trialStart(fresh(), 'b', 'x'));
  t = X.trialVerdict({ ...t, votes: { ...t.votes, ballots: { a: 'Ένοχη', c: 'Αθώα' } } }, ps);
  assert.equal(t.xgame.result.verdict, 'Αθώα');
  assert.equal(t.votes.open, false);
});

test('24.2.0 · Μαντείο: 3 μοίρες στα τυφλά, +1/−2 ανά μοίρα, +2 στο Μαντείο στο τέλος', () => {
  let cg = X.oracleStart(fresh(), 'a', ps, { rng: seq(0.1, 0.5, 0.9) });
  assert.ok(!cg.xgame.data.letters.includes('a'));
  cg = X.oraclePick(X.oraclePick(X.oraclePick(cg, 0), 1), 2);
  assert.equal(cg.xgame.step, 'reveal');
  const [p0, p1, p2] = cg.xgame.data.picks;
  cg = X.oracleSettle(cg, 0, true, ps);
  cg = X.oracleSettle(cg, 1, false, ps);
  assert.equal(cg.xgame.doneAt, null);
  cg = X.oracleSettle(cg, 2, true, ps);
  assert.ok(cg.xgame.doneAt);
  assert.equal(pts(cg, 'a'), 2);
  const exp = {}; [[p0, 1], [p1, -2], [p2, 1]].forEach(([p, v]) => { exp[p.pid] = (exp[p.pid] || 0) + v; });
  for (const [id, v] of Object.entries(exp)) assert.equal(pts(cg, id), v);
});

test('24.2.0 · Κουλοχέρης: πληρώνει το πόνταρισμα, 3 ίδια = Τζακπότ', () => {
  const cg = X.slotsSpin(fresh(), 'a', 'points', { rng: () => 0.01 }); // 🌙🌙🌙
  assert.equal(cg.xgame.data.type, 'jackpot');
  assert.equal(pts(cg, 'a'), -2 + 8);
  const bust = X.slotsSpin(fresh(), 'b', 'points', { rng: seq(0.01, 0.2, 0.4) });
  assert.equal(bust.xgame.data.type, 'bust');
  assert.equal(pts(bust, 'b'), -2);
});

test('24.2.0 · Θησαυροφυλάκιο & Έφοδος: χρόνος, παύση, αποτέλεσμα σε όλες', () => {
  let cg = X.vaultStart(fresh(), 'a', { index: 0, now: 1000 });
  assert.equal(X.xSecsLeft(cg.xgame, 1000), 60);
  cg = X.xPause(cg, true, 11_000);
  assert.equal(X.xSecsLeft(cg.xgame, 50_000), 50);
  cg = X.xPause(cg, false, 50_000);
  assert.equal(X.xSecsLeft(cg.xgame, 50_000), 50);
  cg = X.eventResolve(cg, true, ps);
  assert.equal(E.statsOf(cg, 'a').loot, 2);
  let r = X.raidStart(fresh(), ['b', 'c', 'd', 'a'], { index: 1 });
  assert.deepEqual(r.xgame.pids, ['b', 'c', 'd']);
  r = X.eventResolve(r, false, ps);
  for (const id of ['b', 'c', 'd']) assert.equal(E.statsOf(r, id).wanted, 1);
  assert.equal(X.xClose(r).xgame, null);
});

test('24.2.0 · Παιχνίδια σε Tablet, TV και κινητό', () => {
  assert.match(read('src/components/modes/ActCampaign.jsx'), /<XGamesControl /);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /xVisible\(cg, now\)\) return <XGameTV/);
  assert.match(read('src/components/modes/CampaignMobile.jsx'), /Παιχνίδι για σένα/);
});
