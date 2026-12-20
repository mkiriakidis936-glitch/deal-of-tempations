import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  subjects,
  clueIds,
  dimensions,
  register,
  identify,
  idsFor,
} from "../src/experience/catalog.js";
import { solutions } from "../src/experience/puzzles.js";
import {
  example,
  guests,
  startSim,
  nextSim,
  completed,
  presets,
  pass,
  visit,
} from "../src/experience/practice.js";
import { slug } from "../src/lib/autoLink.js";
import { validate } from "../src/factory/engine.js";
const read = (file) =>
  readFileSync(new URL("../" + file, import.meta.url), "utf8");
test("15.1 media filenames and original photo briefs", () => {
  const names = subjects
    .flatMap((x) => dimensions.map(([s]) => x.id + s + ".jpg"))
    .sort();
  assert.equal(names.length, 480);
  assert.equal(new Set(names.map((x) => slug(x.split(".")[0]))).size, 480);
  const text = read("docs/EXPERIENCE-480-PROMPTS.txt");
  assert.deepEqual(
    [...text.matchAll(/^Αρχείο: (.+)$/gm)].map((m) => m[1]).sort(),
    names,
  );
  assert.equal(
    new Set([...text.matchAll(/^PROMPT:\r?\n(.+)$/gm)].map((m) => m[1])).size,
    480,
  );
  assert.deepEqual(
    read("EXPERIENCE-480.csv")
      .match(/exp_\w+\.jpg/g)
      .sort(),
    names,
  );
  assert.deepEqual(
    read("docs/CONNECTION-30-ANSWERS.txt")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.split(" · ")[1]),
    solutions,
  );
  assert.equal(solutions.length, 30);
  assert.deepEqual(
    subjects
      .filter((x) => x.group === "connection")
      .map((x) => x.id)
      .sort(),
    solutions.flatMap((_, i) => clueIds(i + 1)).sort(),
  );
});
test("15.1 upgrade preserves old slots, filenames and edits", () => {
  const g = identify({
    id: "alpha",
    name: "test",
    kind: "connection",
    cards: [
      { title: "one", images: ["/a"] },
      { title: "two", images: ["/b"] },
    ],
  });
  const id = idsFor(g, g.cards[1], 1)[0];
  const ov = register(
    { modeMedia: { deal_movie: { sections: [{ id, image: "/replaced" }] } } },
    [g],
  );
  assert.equal(ov.experienceSlots.length, 8);
  assert.equal(
    ov.modeMedia.deal_movie.sections.find((x) => x.id === id).image,
    "/replaced",
  );
  g.cards.shift();
  assert.equal(idsFor(g, g.cards[0], 0)[0], id);
  assert.equal(register(ov, [g]).experienceSlots.length, 4);
});
for (const k of Object.keys(presets))
  test("15.1 full rehearsal · " + k, () => {
    const ps = guests(),
      g = example(k);
    for (const outcome of ["win", "loss", "tie"]) {
      let s = startSim(k, ps, g);
      const original = JSON.stringify(s),
        ref = s;
      for (let i = 0; i < 100 && !completed(s); i++)
        s = nextSim(s, ps, outcome);
      assert.ok(completed(s));
      assert.equal(JSON.stringify(ref), original);
    }
  });
test("15.1 Hotel 48/72 check out, isolation, personal rewards", () => {
  for (const duration of [48, 72]) {
    const ps = guests(),
      d = startSim("hotel", ps, example("hotel"), 9, duration);
    assert.equal(d.hotel.duration, duration);
    assert.equal(d.guests.filter((p) => p.redeemed).length, 1);
    for (const p of d.guests) {
      const h = pass(d, p).hotel;
      assert.ok(h.out);
      assert.equal(h.letters.length, 1);
      assert.equal(h.orders.length, 2);
      assert.equal(h.rooms.filter((x) => x.found).length, 1);
      assert.throws(() => visit(d, { type: "order", item: "water" }, p.id));
    }
  }
});
test("15.1 jump to any puzzle, no preview-only art in game", () => {
  const g = example("connection");
  for (let i = 0; i < 30; i++) {
    const { f } = startSim("connection", guests(), g, i);
    assert.equal(f.index, i);
    assert.equal(f.game.cards[i].answer, solutions[i]);
    assert.deepEqual(f.game.cards[i].images, ["", "", "", ""]);
    assert.throws(() => validate(f.game));
  }
});
