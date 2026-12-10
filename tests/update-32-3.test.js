// 32.3.0 · Release 3.0 Beta 3: Μονόπολη, Φιδάκι, ενέδρα, συμμαχίες με προδοσία.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as BG from '../src/lib/boardGames.js';
import * as IN from '../src/lib/intrigue.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { autoPlan } from '../src/lib/nightFlow.js';

const P = ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase() }));
const base = () => ({ ...E.initCampaign(P, { format: 'h48', now: 0 }), status: 'active', actStartedAt: 1 });
const seq = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const act = (cg, a, now = 1) => applyMovieAction(cg, { at: now, ...a }, { players: P, now }).cg;

test('32.3 · 🏠 Μονόπολη: 5 οικόπεδα = οι 5 ήπειροι, Τύχη, Κοινωνικό Ταμείο, Φυλακή', () => {
  assert.equal(BG.MONO_BOARD.filter((q) => q.kind === 'prop').length, 5);
  for (const k of ['chance', 'chest', 'jail', 'gojail', 'go']) assert.ok(BG.MONO_BOARD.some((q) => q.kind === k), k);
});

test('32.3 · 🏠 αγορά με tokens από το κινητό, νοίκι = Τροχός, Αφετηρία +1 token, Φυλακή', () => {
  let cg = BG.monoStart(base(), P, 0, () => 0);
  assert.equal(E.statsOf(cg, 'b').tokens, 1 + BG.MONO_START_TOKENS);
  cg = { ...cg, mono: { ...cg.mono, order: ['a', 'b', 'c'], turn: 0 } };
  // a: ζάρι 1 → Κλασική (ελεύθερη) → αγορά 1 token
  cg = applyMovieAction(cg, { type: 'cg_mono', playerId: 'a', value: 'roll', at: 1 }, { players: P, now: 1, rnd: seq(0) }).cg;
  assert.equal(cg.mono.pending.cont, 'classic');
  const tok = E.statsOf(cg, 'a').tokens;
  cg = act(cg, { type: 'cg_mono', playerId: 'a', value: 'buy' });
  assert.equal(cg.mono.owner.classic, 'a'); assert.equal(E.statsOf(cg, 'a').tokens, tok - 1);
  // b: ζάρι 1 → Κλασική της a → νοίκι: 1ος Τροχός
  cg = applyMovieAction(cg, { type: 'cg_mono', playerId: 'b', value: 'roll', at: 2 }, { players: P, now: 2, rnd: seq(0) }).cg;
  assert.equal(cg.wheel.pid, 'b'); assert.equal(cg.wheel.id, 1);
  // c: πηγαίνει Φυλακή
  cg = { ...cg, wheel: { ...cg.wheel, done: true }, mono: { ...cg.mono, pos: { ...cg.mono.pos, c: BG.MONO_BOARD.findIndex((q) => q.kind === 'gojail') - 1 } } };
  cg = applyMovieAction(cg, { type: 'cg_mono', playerId: 'c', value: 'roll', at: 3 }, { players: P, now: 3, rnd: seq(0) }).cg;
  assert.equal(cg.mono.jail.c, true); assert.equal(cg.mono.pos.c, BG.MONO_JAIL);
  // a περνά από την Αφετηρία
  const t0 = E.statsOf(cg, 'a').tokens;
  cg = { ...cg, mono: { ...cg.mono, pos: { ...cg.mono.pos, a: 15 } } };
  cg = applyMovieAction(cg, { type: 'cg_mono', playerId: 'a', value: 'roll', at: 4 }, { players: P, now: 4, rnd: seq(0.2) }).cg;
  assert.equal(E.statsOf(cg, 'a').tokens, Math.min(5, t0 + 1));
});

test('32.3 · 🐍 Φιδάκι: σκάλα = πάνω + δώρο, φίδι = κάτω + Τροχός, νικήτρια στο 30', () => {
  let cg = BG.snakeStart(base(), P, 0, () => 0);
  cg = { ...cg, snake: { ...cg.snake, order: ['a', 'b', 'c'], turn: 0 } };
  cg = applyMovieAction(cg, { type: 'cg_snake', playerId: 'a', at: 1 }, { players: P, now: 1, rnd: seq(1 / 6) }).cg; // 1+2 = 3 → σκάλα 11
  assert.equal(cg.snake.pos.a, 11); assert.equal(E.statsOf(cg, 'a').points, 2);
  cg = { ...cg, snake: { ...cg.snake, pos: { ...cg.snake.pos, b: 11 } } };
  cg = applyMovieAction(cg, { type: 'cg_snake', playerId: 'b', at: 2 }, { players: P, now: 2, rnd: seq(1 / 6) }).cg; // 11+2 = 13 → φίδι 4
  assert.equal(cg.snake.pos.b, 4); assert.equal(cg.wheel.pid, 'b'); assert.equal(cg.wheel.id, 2);
  cg = { ...cg, wheel: { ...cg.wheel, done: true }, snake: { ...cg.snake, pos: { ...cg.snake.pos, c: 27 } } };
  cg = applyMovieAction(cg, { type: 'cg_snake', playerId: 'c', at: 3 }, { players: P, now: 3, rnd: seq(0.9) }).cg;
  assert.equal(cg.snake.winner, 'c'); assert.equal(E.statsOf(cg, 'c').points, BG.SNAKE_WIN_POINTS);
});

test('32.3 · 🪤 ενέδρα: κρυφό τετράγωνο από το κινητό, όποια άλλη πέσει → 2ος Τροχός', () => {
  let cg = BD.boardStart(base(), P, { rng: () => 0 });
  cg = IN.giveAmbush(cg, 'a', 1);
  cg = act(cg, { type: 'cg_ambush', playerId: 'a', sq: 2 });
  assert.equal(cg.board.ambush.sq, 2);
  const pid = BD.turnPid(cg) === 'a' ? null : BD.turnPid(cg);
  const who = pid || 'b';
  cg = { ...cg, board: { ...cg.board, order: [who, ...cg.board.order.filter((x) => x !== who)], turn: 0, pos: { ...cg.board.pos, [who]: 1 } } };
  cg = applyMovieAction(cg, { type: 'cg_roll', playerId: who, at: 5 }, { players: P, now: 5, rnd: seq(0) }).cg;
  assert.equal(cg.board.ambush.hit.pid, who); assert.equal(cg.wheel.pid, who);
});

test('32.3 · 🤝 συμμαχίες: πίστη +2/+2 · προδοσία +4/−2 · στο κλείσιμο της πράξης', () => {
  let cg = IN.makeAlliance(base(), 'a', 'b', 1);
  cg = IN.makeAlliance(cg, 'c', 'a', 2);
  assert.equal(cg.alliances.length, 1, 'μία συμμαχία ανά παίκτρια');
  cg = act(cg, { type: 'cg_ally', playerId: 'b', value: 'betray' });
  cg = IN.revealAlliances(cg, P, 3);
  assert.equal(E.statsOf(cg, 'b').points, 4); assert.equal(E.statsOf(cg, 'a').points, -2);
  let c2 = IN.makeAlliance(base(), 'a', 'b', 1);
  c2 = IN.revealAlliances(c2, P, 2);
  assert.equal(E.statsOf(c2, 'a').points, 2); assert.equal(E.statsOf(c2, 'b').points, 2);
});

function rehearse(format, n, seed) {
  let s = seed; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const bots = makeBots([], n, 1);
  let now = 1_000_000;
  const plan = autoPlan(format);
  let cg = { ...E.initCampaign(bots, { format, now }), ramp: true, miniFinale: false, plan: { acts: plan.acts } };
  let shown = { key: '', at: 0 };
  const seen = new Set();
  for (let tick = 0; tick < 200000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players: bots, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players: bots, rnd, now }).cg;
    if (cg.mono?.done) seen.add('mono');
    if (Object.keys(cg.mono?.owner || {}).length) seen.add('buy');
    if (cg.snake?.winner) seen.add('snake');
    if (cg.board?.ambush?.sq != null) seen.add('ambush');
    if ((cg.alliances || []).some((x) => x.done)) seen.add('ally');
    const st = fullAutoStep({ cg, players: bots, now, speed: 'fast', rnd });
    if (!st) { if (cg.status === 'finale' && bots.every((p) => cg.boxDone?.[p.id])) break; continue; }
    if (st.key !== shown.key) { shown = { key: st.key, at: now }; continue; }
    if (now - shown.at >= st.wait) { cg = st.run(cg); shown = { key: '', at: 0 }; }
  }
  return { cg, seen };
}

test('32.3 · Πρόβα 48h: Μονόπολη (Ήπειρος 2), Φιδάκι (Ήπειρος 4), ενέδρα, συμμαχίες — ως το φινάλε', () => {
  const { cg, seen } = rehearse('h48', 4, 3);
  assert.equal(cg.status, 'finale');
  for (const k of ['mono', 'buy', 'snake', 'ambush', 'ally']) assert.ok(seen.has(k), `δεν φάνηκε: ${k}`);
  assert.equal(cg.mono, null); assert.equal(cg.snake, null);
});
