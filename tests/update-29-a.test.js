// 29.0.0 · 🥂 Glam Party 18+ (18.html) στο Bachelorette: Ταμπλό «Bach-Ville», Drop Your Panties, Bra Pong.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as B from '../src/lib/bacheloretteEngine.js';
import * as G from '../src/lib/bachGlam.js';
import { GLAM_BOARD, GLAM_TRIALS, PONG_TARGETS, PONG_ALL_BONUS, validPantiesChoice } from '../src/data/bachGlam.js';
import { ALL_TRIALS } from '../src/data/bachelorette.js';

const players = [{ id: 'b', name: 'Νύφη' }, { id: 'k', name: 'Κική' }, { id: 'm', name: 'Μαρία' }, { id: 'e', name: 'Έλενα' }];
const fresh = () => B.initBach(E.initCampaign(players, { format: 'quick' }), players, {
  brideId: 'b', groomName: 'Νίκος', weddingDate: '2030-06-01', color: 'blush',
  limits: { m: { no: ['hogtie', 'rope', 'clothes', 'shots'], tickle: 0 } },
});
const pts = (cg, id) => E.statsOf(cg, id).points;
const rng0 = () => 0;

test('περιεχόμενο: 28 τετράγωνα, πόντοι στην κλίμακα του Bachelorette, 20 προκλήσεις στις δοκιμασίες', () => {
  assert.equal(GLAM_BOARD.length, 28);
  assert.ok(GLAM_BOARD.every((t) => t.points >= 1 && t.points <= 5));
  assert.equal(GLAM_BOARD.at(-1).type, 'finish');
  assert.equal(GLAM_TRIALS.length, 20);
  assert.ok(GLAM_TRIALS.every((t) => ALL_TRIALS.some((x) => x.id === t.id && x.group === 'glam')));
  assert.ok(GLAM_TRIALS.every((t) => t.needs.length > 0), 'κάθε πρόκληση έχει όρια');
});

test('Ταμπλό: ζάρι → πιόνι → πρόκληση του τετραγώνου· «Πίσω 3»· σειρά παικτριών', () => {
  let cg = G.boardOpen(fresh(), players, 1000);
  assert.equal(G.boardTurnPid(cg), 'b');
  cg = G.boardRoll(cg, players, { forceRoll: 1, rng: rng0, now: 2000 }); // #2 Δέσιμο χεριών
  assert.equal(cg.bach.glamBoard.pos.b, 1);
  assert.equal(cg.bach.live.ref, 'glam_board');
  assert.match(cg.bach.live.text, /σατέν κορδέλα/);
  assert.equal(G.boardTurnPid(cg), 'k');
  assert.equal(G.boardRoll(cg, players, { forceRoll: 3 }), cg, 'όσο τρέχει σκηνή, το ζάρι περιμένει');
  cg = B.resolveLive(cg, 'ok', { players });
  assert.equal(pts(cg, 'b'), GLAM_BOARD[1].points);
  cg = G.boardRoll(cg, players, { forceRoll: 10, rng: rng0, now: 3000 }); // #11 Πίσω 3 → #8
  assert.equal(cg.bach.glamBoard.pos.k, 7);
  assert.ok(cg.bach.glamBoard.roll.back);
});

test('Ταμπλό: εκτός ορίων → «Ελεύθερη στάση» +1 (ποτέ η πρόκληση)', () => {
  let cg = G.boardOpen(fresh(), players, 1000);
  cg = { ...cg, bach: { ...cg.bach, glamBoard: { ...cg.bach.glamBoard, turn: 2 } } }; // σειρά της Μαρίας (όχι σχοινί/hogtie)
  cg = G.boardRoll(cg, players, { forceRoll: 1, rng: rng0, now: 2000 });
  assert.equal(cg.bach.live.data.free, true);
  assert.equal(pts(cg, 'm'), 1);
});

test('Ταμπλό: FINISH → +5, νικήτρια, το ζάρι σταματά', () => {
  let cg = G.boardOpen(fresh(), players, 1000);
  cg = { ...cg, bach: { ...cg.bach, glamBoard: { ...cg.bach.glamBoard, pos: { ...cg.bach.glamBoard.pos, b: 25 } } } };
  cg = G.boardRoll(cg, players, { forceRoll: 6, rng: rng0, now: 2000 });
  assert.equal(cg.bach.glamBoard.winner, 'b');
  assert.equal(pts(cg, 'b'), 5);
  cg = B.resolveLive(cg, 'ok', { players });
  assert.equal(G.boardRoll(cg, players, { forceRoll: 2 }), cg);
});

test('Drop Your Panties: κρυφές δηλώσεις → ψήφοι → αποκάλυψη, βαθμοί και εντολή εντός ορίων', () => {
  let cg = G.pantiesOpen(fresh(), 5000);
  assert.ok(validPantiesChoice('Μαύρο|Δαντέλα'));
  assert.ok(!validPantiesChoice('Μαύρο|<script>'));
  const polls = { bachp: { at: 5000, decl: { m: 'Κόκκινο|Σατέν', k: 'Μαύρο|Δαντέλα', e: 'κακό|x' } } };
  const decl = G.pantiesDecl(cg, polls);
  assert.deepEqual(Object.keys(decl).sort(), ['k', 'm'], 'μόνο έγκυρες δηλώσεις');
  cg = G.pantiesRound(cg, { m: decl.m }, players, { rng: rng0, now: 6000 });
  const l = cg.bach.live;
  assert.equal(l.ref, 'glam_panties');
  assert.deepEqual(l.vote.exclude, ['m'], 'η κάτοχος δεν ψηφίζει');
  assert.match(l.text, /Κόκκινο · Σατέν/);
  assert.doesNotMatch(l.text, /Μαρία/, 'η TV δεν προδίδει την κάτοχο');
  cg = G.pantiesReveal(cg, { b: 'm', k: 'e', e: 'm' }, players, { rng: rng0, now: 7000 });
  assert.equal(pts(cg, 'b'), 2); assert.equal(pts(cg, 'e'), 2); assert.equal(pts(cg, 'k'), 0);
  // Η Μαρία έχει αποκλείσει σχοινί, hogtie, ρούχα, γαργάλημα ΚΑΙ σφηνάκια → καμία εντολή, μόνο η αποκάλυψη
  assert.equal(cg.bach.live.ref, 'glam_panties');
  assert.equal(cg.bach.live.data.revealed, true);
  assert.equal(cg.bach.live.outcome, 'ok');
  assert.deepEqual(cg.bach.panties.used, ['m']);
});

test('Drop Your Panties: χωρίς όρια → εντολή δεσίματος για την κάτοχο, με κανόνες ασφαλείας', () => {
  let cg = G.pantiesOpen(fresh(), 5000);
  cg = G.pantiesRound(cg, { k: { c: 'Μαύρο', s: 'Δαντέλα' } }, players, { rng: rng0, now: 6000 });
  cg = G.pantiesReveal(cg, { b: 'k' }, players, { rng: rng0, now: 7000 });
  assert.equal(cg.bach.live.ref, 'glam_panties_order');
  assert.equal(cg.bach.live.pid, 'k');
  assert.match(cg.bach.live.text, /ανήκει στην Κική/);
  assert.match(cg.bach.live.text, /ποτέ γύρω από τον λαιμό/i);
});

test('Drop Your Panties: αν δεν το βρει καμία, +2 στην κάτοχο', () => {
  let cg = G.pantiesOpen(fresh(), 5000);
  cg = G.pantiesRound(cg, { k: { c: 'Μαύρο', s: 'Δαντέλα' } }, players, { rng: rng0, now: 6000 });
  cg = G.pantiesReveal(cg, { b: 'm' }, players, { rng: rng0, now: 7000 });
  assert.equal(pts(cg, 'k'), 2);
});

test('Bra Pong: στόχος → πρόκληση· άστοχη χωρίς τίποτα· και οι 6 → +2 σε όλες', () => {
  let cg = G.pongOpen(fresh(), 1000);
  cg = G.pongShot(cg, 'k', null, players, { now: 1500 });
  assert.equal(cg.bach.pong.shots, 1); assert.equal(cg.bach.live, null);
  for (const t of PONG_TARGETS) {
    cg = G.pongShot(cg, 'k', t.id, players, { rng: rng0, now: 2000 + t.id });
    assert.equal(cg.bach.live.ref, 'glam_pong');
    cg = B.resolveLive(cg, 'ok', { players });
  }
  assert.equal(cg.bach.pong.cleared.length, 6);
  assert.ok(pts(cg, 'b') >= PONG_ALL_BONUS);
});
