import { subjects } from "./subjects.js";
export { subjects };
export const code = (group, index) =>
  "exp_" + group + "_" + String(index).padStart(2, "0");
export const clueIds = (i) =>
  Array.from({ length: 4 }, (_, j) => code("connection", i) + "_" + (j + 1));
// Keep the game’s clue IDs and stored images intact, including custom Factory slots.
const puzzleIds = new Set(Array.from({ length: 30 }, (_, i) => clueIds(i + 1)).flat());
export const adminSubjects = subjects.filter(x => !puzzleIds.has(x.id));
export function catalog(ov = {}) {
  return [...adminSubjects, ...(ov.experienceSlots || []).filter(x => !puzzleIds.has(x.id))];
}
export function identify(g) {
  return {
    ...g,
    cards: g.cards.map((c, i) => ({
      ...c,
      mediaKey: c.mediaKey || "c" + (i + 1),
    })),
  };
}
export function idsFor(g, c, i) {
  const n = g.kind === "connection" ? 4 : 1;
  return Array.from(
    { length: n },
    (_, j) =>
      "xf_" + g.id + "_" + (c.mediaKey || "c" + (i + 1)) + "_" + (j + 1),
  );
}
export function register(ov, library) {
  const slots = [];
  const sections = new Map(
    (ov.modeMedia?.deal_movie?.sections || []).map((s) => [s.id, s]),
  );
  for (const game of library) {
    game.cards.forEach((card, i) =>
      idsFor(game, card, i).forEach((id, j) => {
        slots.push({
          id,
          group: "custom",
          label: "Game Factory · Δημιουργίες",
          title:
            game.name +
            " · #" +
            (i + 1) +
            " · " +
            card.title +
            (game.kind === "connection" ? " · " + (j + 1) : ""),
        });
        for (const [suffix, urls] of [
          ["", card.images],
          ["_tv", card.tvImages],
        ]) {
          const key = id + suffix;
          if (urls?.[j] && !sections.has(key))
            sections.set(key, { id: key, image: urls[j] });
        }
      }),
    );
  }
  return {
    ...ov,
    experienceSlots: slots,
    modeMedia: {
      ...ov.modeMedia,
      deal_movie: {
        ...ov.modeMedia?.deal_movie,
        sections: [...sections.values()],
      },
    },
  };
}
export const dimensions = [
  ["", "Κινητό & Tablet"],
  ["_tv", "TV"],
];
