import test from "node:test";
import assert from "node:assert/strict";
import {
  step,
  initTower,
  rehearsalCommand,
  allowed,
} from "../src/tower/core.js";
import { living, schedule } from "../src/v16/living.js";
import { encode, decode } from "../src/v16/archives.js";
import {
  example,
  guests,
  startSim,
  nextSim,
} from "../src/experience/practice.js";
import { simulate, inspect } from "../src/v16/tester.js";
test("16 · two lanes with independent clocks, actors, closing and totals", () => {
  const ps = guests(4);
  let t = initTower(ps);
  t = step(t, {
    type: "split",
    seq: 0,
    left: ["sim0", "sim2"],
    floors: ["cab", "court"],
  });
  const act = (lane, type, args = {}) => ({
    lane,
    type,
    seq: t.lanes[lane].seq,
    round: t.seq,
    ...args,
  });
  const a = act(0, "enter"),
    b = act(1, "enter");
  t = step(step(t, b), a);
  assert.equal(t.lanes[1].phase, "card");
  assert.equal(t.lanes[0].phase, "card");
  assert.equal(step(t, b), t);
  const vote = act(0, "vote", { value: 1 });
  assert.equal(allowed(t, vote, "sim1"), false);
  assert.ok(allowed(t, vote, "sim2"));
  t = step(t, vote, Date.now(), Math.random, "sim2");
  assert.equal(t.lanes[0].votes.sim2, 1);
  assert.deepEqual(t.lanes[1].votes, {});
  t = step(t, act(0, "clock", { seconds: 42 }), 100);
  assert.equal(t.lanes[0].until, 42100);
  assert.equal(t.lanes[1].until, 0);
  for (let i = 0; t.lanes && i < 14; i++) t = step(t, rehearsalCommand(t));
  assert.equal(t.lanes, undefined);
  assert.equal(t.ride, 1);
  assert.ok(t.ids.every((id) => t.chips[id] >= 6));
});
test("16 · reservations, queue and private rewards", () => {
  const d = {},
    a = { id: "a", arrived: 1 },
    b = { id: "b", arrived: 1 };
  living(
    d,
    null,
    {
      op: "add",
      start: 1,
      end: 100,
      cap: 1,
      zone: "Μπαρ",
      title: "Bar",
      reward: "κλειδί",
      items: "Νερό",
    },
    10,
  );
  const id = d.living[0].id,
    go = (p, op) => living(d, p, { op, id, item: "Νερό" }, 10);
  go(a, "book");
  go(b, "book");
  assert.throws(() => go(b, "in"));
  go(a, "cancel");
  go(b, "in");
  go(b, "order");
  go(b, "claim");
  assert.throws(() => go(b, "claim"));
  assert.equal(schedule(d, a, 10)[0].orders.length, 0);
  assert.equal(schedule(d, b, 10)[0].count, 1);
  go(null, "toggle");
  assert.throws(() => go(a, "book"));
  assert.equal(schedule(d, b, 110)[0].open, false);
});
test("16 · conditions affect score and route, package round trip", async () => {
  const g = example("game"),
    ps = guests();
  g.release = "1.0.0";
  g.cards[0].rule = {
    metric: "score",
    op: "=",
    value: 0,
    then: "end",
    else: "normal",
    bonus: 4,
  };
  const { game } = decode(await encode(g));
  const s = nextSim(startSim("game", ps, game), ps);
  assert.equal(s.f.status, "final");
  assert.equal(s.f.scores.sim0, 5);
  assert.match(await simulate(g), /200\/200/);
  g.cards[0].rule.else = g.cards[0].rule.then = "0";
  assert.ok(inspect(g).warnings.length);
  assert.throws(() => decode(new Uint8Array(2)));
});
