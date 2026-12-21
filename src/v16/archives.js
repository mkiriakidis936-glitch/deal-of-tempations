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
        (!("position" in c) ||
          (Array.isArray(c.position) &&
            c.position.length === 2 &&
            c.position.every(
              (v) => Number.isSafeInteger(v) && v >= 0 && v < 100000,
            ))) &&
        (!c.tvImages || Array.isArray(c.tvImages)) &&
        typeof c.answer === "string" &&
        (!c.mediaKey || /^[a-z0-9_-]+$/i.test(c.mediaKey)),
    ),
  );
  check(/^\d+\.\d+\.\d+$/.test(g.release), "Έκδοση π.χ. 1.0.0");
  validate(g);
  return inspect(g).warnings;
}
const versionOK = (v) => typeof v === "string" && /^\d+\.\d+\.\d+$/.test(v);
function compare(a, b) {
  const left = a.split("."),
    right = b.split(".");
  for (let i = 0; i < 3; i++) {
    const d = Number(left[i]) - Number(right[i]);
    if (d) return d;
  }
  return 0;
}
export function preflight(games, library = []) {
  const warnings = [];
  const all = new Map(library.map((x) => [x.id, x]));
  for (const g of games) {
    const old = all.get(g.id);
    if (old && !old.installed)
      warnings.push(g.name + " · Σύγκρουση με τοπική δημιουργία");
    else if (
      old &&
      (old.kind !== g.kind ||
        !versionOK(old.release) ||
        compare(g.release, old.release) <= 0)
    )
      warnings.push(g.name + " · Ήδη εγκατεστημένο ή ασύμβατη έκδοση");
    all.set(g.id, g);
  }
  for (const g of all.values())
    for (const dep of g.requires || []) {
      const other = all.get(dep.id);
      if (
        !other ||
        !versionOK(other.release) ||
        compare(other.release, dep.min) < 0
      )
        warnings.push(g.name + " · Απαιτείται " + dep.id + " ≥ " + dep.min);
    }
  return warnings;
}
export async function encode(input) {
  const games = Array.isArray(input) ? input : [input];
  const files = {},
    map = new Map(),
    bundle = [];
  for (const game of games) {
    const g = structuredClone(game);
    delete g.previous;
    delete g.disabled;
    verify(g);
    bundle.push(g);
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
  }
  files["manifest.json"] = strToU8(
    JSON.stringify(
      bundle.length === 1
        ? { format: "deal-16", game: bundle[0] }
        : { format: "deal-16", minApp: "16.0.1", games: bundle },
    ),
  );
  const zip = zipSync(files, { level: 1 });
  decode(zip);
  return zip;
}
export function decode(bytes) {
  let total = 0;
  const paths = new Set();
  const files = unzipSync(bytes, {
    filter: (f) => {
      check(!paths.has(f.name), "Διπλό αρχείο ZIP");
      paths.add(f.name);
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
  check(
    m.format === "deal-16" &&
      (m.minApp === undefined ||
        (versionOK(m.minApp) && compare(m.minApp, "16.0.1") <= 0)),
    "Ασύμβατη έκδοση πακέτου",
  );
  check("game" in m !== "games" in m);
  const games = m.games ?? [m.game],
    warnings = [];
  check(Array.isArray(games) && games.length > 0 && games.length <= 100);
  check(
    new Set(games.map((g) => g.id)).size === games.length,
    "Διπλό ID παιχνιδιού",
  );
  for (const game of games) {
    check(
      game.requires === undefined ||
        (Array.isArray(game.requires) &&
          game.requires.every(
            (x) =>
              x &&
              typeof x.id === "string" &&
              x.id !== game.id &&
              versionOK(x.min),
          )),
      "Μη έγκυρες εξαρτήσεις",
    );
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
    warnings.push(...verify(game).map((w) => game.name + " · " + w));
    for (const [o, k] of fields(game))
      check(
        typeof o[k] === "string" &&
          o[k].startsWith("media/") &&
          files[o[k]]?.length,
        "Λείπει υλικό",
      );
  }
  return { game: games[0], games, files, warnings };
}
