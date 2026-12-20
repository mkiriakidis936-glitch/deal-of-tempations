import { test } from "node:test";
import assert from "node:assert/strict";
import {
  template,
  card,
  validate,
  factoryAction,
  publicFactory,
} from "../src/factory/engine.js";
import { initTower, step, available, towerCard } from "../src/tower/core.js";
import {
  fresh,
  direct,
  game,
  guestView,
  visitor,
} from "../server/villaCore.js";
const ps = ["a", "b", "c"].map((id) => ({ id, name: id }));
function play(kind, edit = () => {}, jury = []) {
  const g = template(kind);
  edit(g);
  let f;
  const go = (type, p = {}, id, now = 100) =>
    (f = factoryAction(
      f,
      { type, seq: f?.seq || 0, ...p },
      ps,
      id,
      1,
      now,
      () => 0,
    ));
  go("start", { game: g, jury });
  return {
    go,
    get f() {
      return f;
    },
    reply: (value, id = "a", now) => go("answer", { value }, id, now),
  };
}
test("Casting independent jury, auditioner rotation and choice", () => {
  const r = play("casting", () => {}, ["c"]);
  assert.throws(() => r.reply(7));
  for (const id of ["a", "b"]) {
    assert.equal(r.f.subject, id);
    r.reply(9, "c");
    assert.throws(() => r.reply(3, "c"));
    r.go("resolve", { result: "win" });
  }
  r.go("winner", { id: "b" });
  assert.equal(r.f.winner, "b");
  assert.equal(r.f.ratings.a, 9);
});
test("Connection hidden solution, 4 images, accent folding, VAR and stale correction", () => {
  assert.throws(() => validate(template("connection")));
  const r = play("connection", (g) =>
    Object.assign(g.cards[0], { images: ["a", "b", "c", "d"], answer: "Νερό" }),
  );
  assert.ok(!JSON.stringify(publicFactory(r.f, "b")).includes("Νερό"));
  r.reply("ΝΕΡΟ");
  assert.deepEqual(publicFactory(r.f, "b").answers, {});
  r.go("resolve", { result: "win" });
  assert.equal(r.f.scores.a, 1);
  r.go("stop");
  const cmd = { id: "a", round: 1, before: 1, points: 3, reason: "test" };
  r.go("review", cmd);
  assert.throws(() => r.go("review", cmd));
  assert.equal(r.f.scores.a, 3);
  assert.equal(r.f.history[0].original.a, 1);
});
test("Scratch single reveal per player, isolated, voice duration and timer", () => {
  const r = play("scratch");
  r.reply(true);
  assert.throws(() => r.reply(true));
  assert.equal(
    publicFactory(r.f, "a").answers.a,
    "Διάλεξε το επόμενο τραγούδι",
  );
  assert.equal(publicFactory(r.f, "b").answers.a, undefined);
  const v = play("voice", (g) => (g.seconds = 10));
  assert.throws(() => v.reply(1));
  assert.throws(() => v.reply(2, "b", 11000));
  v.reply(2);
});
test("Factory paths, roles, teams, voting and act gating", () => {
  const r = play("game", (g) => {
    g.vote = true;
    g.teams = "1,2";
    g.roles = "Α,Β";
    g.cards = [{ ...card("1", "a"), tie: "2" }, card("2", "b"), card("3", "c")];
  });
  assert.equal(r.f.roster.b.role, "Β");
  assert.equal(r.f.roster.c.team, "1");
  r.reply(1);
  r.reply(-1, "b");
  r.go("resolve", { result: "win", byVote: true });
  assert.equal(r.f.index, 2);
  assert.throws(() => play("scratch", (g) => (g.act = 2)));
});
test("Tower dynamic floor, role roulette, currency, collapse and hotel filter", () => {
  const g = template("floor");
  g.cards = [card("Sample", "Test")];
  g.roles = "Α,Β,Γ";
  g.autoRole = true;
  g.win = 5;
  g.seconds = 30;
  let t = initTower(ps, 6, false);
  const go = (type, a = {}, actor, access) =>
    (t = step(t, { type, seq: t.seq, ...a }, 5000, () => 0, actor, access));
  go("install", { game: g });
  go("collapse");
  const key = "x_" + g.id;
  go("draw", {}, "a", [key]);
  assert.equal(t.floor, key);
  assert.equal(new Set(Object.values(t.roles[key])).size, 3);
  go("enter");
  assert.equal(t.until, 35000);
  assert.equal(towerCard(t, t.cards[0]).title, "Sample");
  go("result", { delta: 1 });
  assert.equal(t.ledger.a[key], 5);
  go("close");
  assert.ok(!available(t).includes(key));
  for (let i = 0; i < 5; i++) {
    go("draw");
    go("enter");
    while (t.phase === "card") go("result", { delta: 1 });
    go("close");
  }
  assert.equal(available(t).length, 1);
  go("final");
  assert.equal(t.floor, available(t)[0]);
});
test("Hotel check-in, map, golden ticket, delivery, private letter, checkout", () => {
  const d = fresh("Villa"),
    g = game();
  const send = (type, a) => direct(d, g, { type, ...a });
  send("hotel", { on: true, duration: 72 });
  send("room", { name: "R", text: "Hi", capacity: 2 });
  send("layout", { room: "R", x: 1, y: 0, activity: "Pool", secret: "Hidden" });
  send("guest", { name: "Anna", room: "R" });
  const p = d.guests[0],
    id = p.id;
  assert.equal(guestView(d, p, g).hotel, null);
  send("admit", { pass: p.pass });
  send("gold", { text: "Reward" });
  assert.throws(() => send("gold", { text: "Reward" }));
  const visit = (type, a) => visitor(d, p, g, { type, ...a });
  assert.ok(!JSON.stringify(guestView(d, p, g)).includes("Hidden"));
  visit("discover", { room: "R" });
  visit("discover", { room: "R" });
  visit("redeem");
  assert.equal(p.items.length, 2);
  assert.throws(() => visit("redeem"));
  send("offer", { name: "Water", price: 3, kind: "Minibar" });
  visit("order", { item: d.hotel.menu[0].id });
  assert.throws(() => send("checkout", { id }));
  send("letter", { id, text: "Private" });
  send("guest", { name: "Maria", room: "R" });
  send("admit", { pass: d.guests[1].pass });
  assert.ok(!JSON.stringify(guestView(d, d.guests[1], g)).includes("Private"));
  send("fulfil", { id, item: p.orders[0].id });
  send("checkout", { id });
  assert.ok(p.out);
  assert.throws(() => visit("order", { item: d.hotel.menu[0].id }));
});
