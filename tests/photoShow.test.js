import test from "node:test";
import assert from "node:assert/strict";
import {
  lineup,
  pictures,
  phonePhoto,
  setPhotoShow,
} from "../src/lib/photoShow.js";
const config = {
  enabled: true,
  active: "one",
  sets: {
    one: { scenes: { a: ["x", "y", "x", "z"] }, frames: { x: { y: 12 } } },
    two: { scenes: { a: ["w"] } },
  },
};
test("Collection isolation, duplicate filtering and framing", () => {
  assert.deepEqual(pictures(config, "a"), [
    { url: "x", y: 12 },
    { url: "y" },
    { url: "z" },
  ]);
  assert.equal(pictures({ ...config, active: "two" }, "a")[0].url, "w");
  assert.equal(pictures(config, "unknown", "fallback")[0].url, "fallback");
});
test("One event has stable photos and the next event rotates", () => {
  const map = new Map(),
    storage = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const start = (t) => lineup(config, "a", t, "", storage)[0].url;
  assert.deepEqual([3, 3, 6, 9, 12].map(start), ["x", "x", "y", "z", "x"]);
});
test("Disabled studio preserves the original artwork", () => {
  setPhotoShow(config);
  assert.equal(phonePhoto("a", 1, "old"), "y");
  setPhotoShow({});
  assert.equal(phonePhoto("a", 1, "old"), "old");
});
