// 31.4.0 · Release 2.0 Beta 4: power-ups ταμπλό, LEVEL UP, σχολιαστής, χαρακτήρας, πιόνια χάρτη.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { BOARD_SQUARES } from '../src/data/modes/movieBoard.js';
import { commentFor, currentComment } from '../src/lib/commentator.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
const fresh = () => ({ ...BD.boardStart({ ...E.initCampaign(players, { format: 'quick' }), status: 'active' }, players, { rng: () => 0 }), status: 'active' });
const idx = (kind) => BOARD_SQUARES.findIndex((q) => q.kind === kind);

test('31.4 · 3 power-ups σε ήρεμα τετράγωνα, όποια πέσει εκεί το παίρνει', () => {
  let cg = fresh();
  const keys = Object.keys(cg.board.pu);
  assert.equal(keys.length, 3);
  for (const k of keys) assert.ok(BD.PU_SQUARE_KINDS.includes(BOARD_SQUARES[Number(k)].kind));
  const pid = BD.turnPid(cg); const to = Number(keys[0]);
  cg = { ...cg, board: { ...cg.board, pos: { ...cg.board.pos, [pid]: to - 1 } } };
  cg = BD.boardRoll(cg, pid, 1, 1000).cg;
  assert.deepEqual(BD.invOf(cg, pid), [fresh().board.pu[keys[0]]]);
  assert.equal(cg.board.pu[keys[0]], null);
});

test('31.4 · 🛡️ Ασπίδα: το τετράγωνο Τροχού γίνεται ασφαλές μία φορά', () => {
  let cg = fresh(); const pid = BD.turnPid(cg); const w = idx('wheel');
  cg = { ...cg, board: { ...cg.board, inv: { ...cg.board.inv, [pid]: ['shield'] }, pos: { ...cg.board.pos, [pid]: w - 1 } } };
  cg = BD.usePowerUp(cg, pid, 'shield').cg;
  cg = BD.boardRoll(cg, pid, 1, 1000).cg;
  assert.equal(cg.board.roll.shielded, true); assert.equal(cg.board.pending, null); assert.equal(cg.board.shield[pid], false);
});

test('31.4 · 🎲 Διπλό ζάρι: ζαριά 2–12 από το κινητό · 🦹 Κλοπή 2 πόντων', () => {
  let cg = fresh(); const pid = BD.turnPid(cg); const other = pid === 'a' ? 'b' : 'a';
  cg = { ...cg, board: { ...cg.board, inv: { ...cg.board.inv, [pid]: ['dice2', 'steal2'] } } };
  cg = applyMovieAction(cg, { type: 'cg_pu', playerId: pid, use: 'dice2', at: 1 }, { players, now: 1 }).cg;
  cg = applyMovieAction(cg, { type: 'cg_roll', playerId: pid, at: 2 }, { players, rnd: () => 0.99, now: 2 }).cg;
  assert.equal(cg.board.roll.value, 12); assert.equal(cg.board.roll.two, true);
  cg = applyMovieAction(cg, { type: 'cg_pu', playerId: pid, use: 'steal2', target: other, at: 3 }, { players, now: 3 }).cg;
  assert.equal(E.statsOf(cg, other).points, -2); assert.ok(E.statsOf(cg, pid).points >= 2);
  assert.deepEqual(BD.invOf(cg, pid), []);
});

test('31.4 · LEVEL 1–5 και LEVEL UP στο κλείσιμο της πράξης', () => {
  assert.deepEqual([0, 9, 10, 25, 44, 45, 70, 999].map(E.levelOf), [1, 1, 2, 3, 3, 4, 5, 5]);
  let cg = { ...E.initCampaign(players, { format: 'quick' }), status: 'active', actStartedAt: 1 };
  cg = E.applyDelta(cg, 'a', { points: 26 });
  cg = E.closeAct(cg, players, 5000);
  const ra = cg.levelUp.rows.find((r) => r.pid === 'a');
  assert.equal(ra.from, 1); assert.equal(ra.to, 3);
  assert.equal(cg.lvSnap.a, 3);
  assert.ok(cg.log.some((l) => /LEVEL UP · Άννα → Level 3/.test(l.text)));
});

test('31.4 · 🎙️ σχολιαστής: ατάκα για τις μεγάλες στιγμές, σβήνει μετά από λίγα δευτερόλεπτα', () => {
  assert.ok(commentFor({ text: '🔥 STREAK x3! Διπλοί πόντοι', t: 0 }));
  assert.equal(commentFor({ text: 'κάτι άσχετο', t: 0 }), '');
  const cg = { log: [{ t: 1000, text: '🟢 DEAL · Ομάδα Α' }] };
  assert.ok(currentComment(cg, 2000)); assert.equal(currentComment(cg, 20000), null);
});

test('31.4 · πιόνια στον χάρτη (3D + 2D) και ο χαρακτήρας στο κινητό', () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  assert.match(read('../src/components/three/scenes/globe.js'), /pawnGroup/);
  assert.match(read('../src/components/modes/WorldMap.jsx'), /wm-pawn/);
  assert.match(read('../src/components/modes/CampaignTV.jsx'), /pawns=\{players/);
  assert.match(read('../src/components/modes/CampaignMobile.jsx'), /<CharacterCard/);
});
