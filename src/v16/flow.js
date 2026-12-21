export const metrics = {
  score: "Σκορ παίκτριας",
  turn: "Γύρος",
  players: "Παίκτριες",
  answers: "Απαντήσεις",
  yes: "Θετικές ψήφοι",
};
export const ops = {
  "≥": (a, b) => a >= b,
  "≤": (a, b) => a <= b,
  "=": (a, b) => a === b,
};
export function decision(f, c, outcome) {
  const r = c.rule;
  if (!r) return { path: c[outcome], bonus: 0 };
  const v = {
    score: f.scores[f.subject] || 0,
    turn: f.turn + 1,
    players: f.ids.length,
    answers: Object.keys(f.answers).length,
    yes: Object.values(f.answers).filter((x) => x === 1).length,
  };
  const match = (x) => ops[x.op](v[x.metric], x.value);
  const conditions = [r, ...(r.conditions || [])];
  const yes =
    r.mode === "OR" ? conditions.some(match) : conditions.every(match);
  return {
    path:
      (yes ? r.then : r.else) === "normal" ? c[outcome] : yes ? r.then : r.else,
    bonus: yes ? r.bonus : 0,
  };
}
export const pathOK = (v, g) =>
  ["end", "next"].includes(v) || (/^\d+$/.test(v) && +v < g.cards.length);
export function ruleOK(g, r) {
  return (
    !r ||
    (!["floor", "casting"].includes(g.kind) &&
      Object.hasOwn(metrics, r.metric) &&
      Object.hasOwn(ops, r.op) &&
      Number.isSafeInteger(r.value) &&
      Number.isSafeInteger(r.bonus) &&
      (r.mode === undefined || ["AND", "OR"].includes(r.mode)) &&
      (r.conditions === undefined ||
        (Array.isArray(r.conditions) &&
          r.conditions.every(
            (x) =>
              x &&
              Object.hasOwn(metrics, x.metric) &&
              Object.hasOwn(ops, x.op) &&
              Number.isSafeInteger(x.value),
          ))) &&
      [r.then, r.else].every((v) => v === "normal" || pathOK(v, g)))
  );
}
export function edges(g, i) {
  const c = g.cards[i],
    r = c.rule;
  const choices = r ? [r.then, r.else] : [];
  if (!r || choices.includes("normal")) choices.push(c.win, c.loss, c.tie);
  return [
    ...new Set(
      choices
        .filter((x) => x !== "normal")
        .map((x) =>
          x === "end" ? g.cards.length : x === "next" ? i + 1 : Number(x),
        ),
    ),
  ];
}
