import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { validate, kinds } from "../factory/engine.js";
import { inspect } from "./tester.js";
const check = (x, msg = "Μη έγκυρο πακέτο 16.0") => {
  if (!x) throw Error(msg);
};
export function fields(g) {
  const pairs = [
    [g, "music"],
    [g, "effect"],
  ];
  for (const c of g.cards)
    for (const k of ["images", "tvImages"])
      if (c[k]) c[k].forEach((_, i) => pairs.push([c[k], i]));
  return pairs.filter(([o, k]) => o[k]);
}
export function verify(g) {
  check(
    g &&
      typeof g.id === "string" &&
      /^[a-z0-9_-]{1,48}$/i.test(g.id) &&
      Array.isArray(g.cards) &&
      g.cards.length <= 200 &&
      Object.hasOwn(kinds, g.kind),
  );
  check(
    [
      "name",
      "roles",
      "teams",
      "description",
      "rules",
      "currency",
      "label",
      "music",
      "effect",
    ].every((k) => typeof g[k] === "string"),
  );
  check(
    g.cards.every(
      (c) =>
        Array.isArray(c.images) &&
        (!c.tvImages || Array.isArray(c.tvImages)) &&
        typeof c.answer === "string" &&
        (!c.mediaKey || /^[a-z0-9_-]+$/i.test(c.mediaKey)),
    ),
  );
  check(/^\d+\.\d+\.\d+$/.test(g.release), "Έκδοση π.χ. 1.0.0");
  validate(g);
  return inspect(g).warnings;
}
export async function encode(game) {
  const g = structuredClone(game);
  delete g.previous;
  delete g.disabled;
  verify(g);
  const files = {},
    map = new Map();
  for (const [obj, k] of fields(g)) {
    const url = obj[k];
    if (!map.has(url)) {
      check(
        /^\/(media|icons|images|sounds)\//.test(url) && !url.includes(".."),
        "Απαιτείται τοπικό αρχείο Μedia.",
      );
      const res = await fetch(url);
      check(res.ok, "Δεν βρέθηκε " + url);
      const path =
        "media/" +
        map.size +
        "." +
        url.split("?")[0].split(".").pop().toLowerCase();
      map.set(url, path);
      files[path] = new Uint8Array(await res.arrayBuffer());
    }
    obj[k] = map.get(url);
  }
  files["manifest.json"] = strToU8(
    JSON.stringify({ format: "deal-16", game: g }),
  );
  const zip = zipSync(files, { level: 1 });
  decode(zip);
  return zip;
}
export function decode(bytes) {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      total += f.originalSize;
      check(
        total < 150e6 &&
          /^(manifest\.json|media\/\d+\.(jpg|jpeg|png|webp|avif|gif|mp3|wav|ogg|m4a|aac))$/.test(
            f.name,
          ),
      );
      return true;
    },
  });
  const m = JSON.parse(strFromU8(files["manifest.json"]));
  check(m.format === "deal-16");
  const game = m.game;
  delete game.previous;
  delete game.disabled;
  for (const c of game.cards || []) {
    delete c.dirty;
    delete c.slots;
    delete c.art;
  }
  check(
    new Set(game.cards?.map((c, i) => c.mediaKey || "c" + (i + 1))).size ===
      game.cards?.length,
    "Διπλό ID κάρτας",
  );
  const warnings = verify(game);
  for (const [o, k] of fields(game))
    check(
      typeof o[k] === "string" &&
        o[k].startsWith("media/") &&
        files[o[k]]?.length,
      "Λείπει υλικό",
    );
  return { game, files, warnings };
}
