import test from "node:test";
import assert from "node:assert/strict";
import {
  step,
  initTower,
  byId,
  slots,
  keys,
  allowed,
  order,
} from "../src/tower/core.js";
const players = ["a", "b", "c"].map((id) => ({ id }));
function game(n = 6, extras = true) {
  let t = initTower(players, n, extras);
  return {
    get t() {
      return t;
    },
    send(type, a = {}, who) {
      return (t = step(t, { type, seq: t.seq, ...a }, 5000, () => 0.79, who));
    },
  };
}
test("120 cards with matching IDs and 258 independent media slots", () => {
  assert.equal(Object.keys(byId).length, 120);
  assert.equal(new Set(slots.flatMap((s) => [s.id, s.id + "_tv"])).size, 258);
  for (const k of keys)
    for (let i = 1; i <= 30; i++) {
      const c = byId["bt_" + k + "_" + String(i).padStart(2, "0")];
      assert.ok(c.title && c.text && c.no === i);
    }
});
for (const n of [6, 7, 8])
  test("Reception after " + n + " trips without reusing a card", () => {
    const g = game(n, false);
    for (let i = 1; i <= n; i++) {
      assert.equal(g.send("draw").ride, i);
      g.send("enter");
      while (g.t.phase === "card") {
        assert.notEqual(byId[g.t.cards[0]].no, 30);
        g.send("result", { delta: 1 });
      }
      g.send("close");
    }
    assert.equal(g.t.phase, "reception");
    assert.equal(g.t.used.length, new Set(g.t.used).size);
    assert.equal(byId[g.send("final").cards[0]].no, 30);
    assert.equal(g.send("done").phase, "done");
  });
test("Mobile role, vote isolation, stale actions and floor 13", () => {
  const g = game();
  assert.ok(!allowed(g.t, { seq: 0, type: "draw" }, "b"));
  g.send("draw", { force: "mix" });
  g.send("enter");
  assert.equal(new Set(g.t.cards.map((x) => byId[x].floor)).size, 2);
  const seq = g.t.seq;
  for (const id of ["a", "b"]) g.send("vote", { value: 1 }, id);
  g.send("vote", { value: -1 }, "a");
  assert.deepEqual(g.t.votes, { a: 1, b: 1 });
  g.send("result", { delta: 2 }, "a");
  assert.equal(g.t.chips.a, 5);
  g.send("result", { delta: 2 });
  g.send("result", { seq, delta: 2 });
  assert.equal(g.t.index, 2);
  assert.equal(g.t.chips.a, 7);
});
test("Free fall, zero chips, forced player & second deck", () => {
  const g = game();
  g.send("adjust", { player: "b", unit: "chips", delta: -5 });
  assert.equal(order(g.t).at(-1), "b");
  g.send("draw", { force: "fall" });
  g.send("fall", { floor: "cab", player: "b" }, "b");
  g.send("enter");
  assert.ok(g.t.doubled);
  assert.equal(g.t.floor, "cab");
  assert.ok(byId[g.t.cards[0]].no >= 11 && byId[g.t.cards[0]].no <= 20);
});
test("Blackout, freeze and resume", () => {
  const g = game();
  assert.equal(g.send("draw", { force: "blackout" }).until, 65000);
  assert.equal(g.send("pause").frozen, 60000);
  assert.equal(g.send("pause").until, 65000);
  assert.equal(g.send("enter").phase, "opening");
});
