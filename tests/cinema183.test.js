import test from "node:test";
import assert from "node:assert/strict";
import {
  filmLength,
  frames,
  selection,
  validateFilm,
} from "../src/cinema/film.js";
import { catalog, dimensions } from "../src/experience/catalog.js";
import { filmRelay } from "../server/libraryFilm.js";
const photos = catalog().flatMap((s) =>
  dimensions.map(([suffix]) => "/media/" + s.id + suffix + ".jpg"),
);
const film = {
  photos,
  intro: "Αρχή",
  end: "Τέλος",
  track: "/media/audio.mp3",
  seconds: 2,
  style: "dissolve",
};
test("Cinema: all 84 slots and unattached images, no duplicate selection", () => {
  const list = photos.map((url) => ({ url }));
  assert.equal(list.length, 84);
  const picked = selection(["/media/other.avif"], list, true);
  assert.equal(picked.length, 85);
  assert.deepEqual(selection(picked, list, true), picked);
  assert.deepEqual(selection(picked, list, false), ["/media/other.avif"]);
  assert.equal(filmLength(film), 172000);
  assert.equal(frames({ ...film, intro: "", end: "" }).length, 84);
  assert.deepEqual(
    frames(film)
      .slice(1, -1)
      .map((x) => x.url),
    photos,
  );
});
test("Cinema: reject invalid media and timing", () => {
  for (const patch of [
    { photos: [] },
    { photos: ["/media/../file.jpg"] },
    { photos: ["/media/private-test.jpg"] },
    { track: "https://example.org/a.wav" },
    { seconds: 0 },
    { style: "missing" },
  ])
    assert.throws(() => validateFilm({ ...film, ...patch }));
});
test("Cinema: session separation, stop, stale stop and automatic return", () => {
  const relay = filmRelay();
  const first = relay.start("a", film, 1);
  assert.equal(relay.current("b", 2), undefined);
  assert.equal(relay.current("a", first.at).token, first.token);
  relay.stop("a", first.token);
  assert.equal(relay.current("a", first.at), undefined);
  const second = relay.start("a", film, first.at);
  relay.stop("a", first.token);
  assert.equal(relay.current("a", second.end - 1).token, second.token);
  assert.equal(relay.current("a", second.end), undefined);
});
