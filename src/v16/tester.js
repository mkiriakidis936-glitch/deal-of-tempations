import {
  startSim,
  nextSim,
  guests,
  completed,
} from "../experience/practice.js";
import { validate } from "../factory/engine.js";
import { edges } from "./flow.js";
export function inspect(g) {
  validate(g);
  const ps = guests(Math.max(g.min, Math.min(g.max, 3))),
    warnings = [],
    seen = new Set(),
    n = g.cards.length;
  if (!["floor", "casting"].includes(g.kind)) {
    const todo = [0];
    while (todo.length) {
      const i = todo.pop();
      if (i === n || seen.has(i)) continue;
      seen.add(i);
      todo.push(...edges(g, i));
    }
    const exits = new Set([n]);
    for (let i = 0; i < n; i++)
      g.cards.forEach((c, j) => {
        if (edges(g, j).some((k) => exits.has(k))) exits.add(j);
      });
    g.cards.forEach((c, i) => {
      if (!seen.has(i)) warnings.push("Μη προσβάσιμη #" + (i + 1));
      else if (!exits.has(i)) warnings.push("Χωρίς έξοδο #" + (i + 1));
    });
  }
  return { ps, warnings };
}
export async function simulate(g, n = 200) {
  const { ps, warnings } = inspect(g),
    seen = new Set();
  let passed = 0,
    stuck = 0;
  for (let run = 0; run < n; run++) {
    const trace = [];
    let s = startSim(g.kind, ps, g);
    try {
      for (
        let i = 0;
        i < Math.max(100, g.cards.length * 3, ps.length + 2) && !completed(s);
        i++
      ) {
        if (s.f) seen.add(s.f.index);
        const result = ["win", "loss", "tie"][
          run < 3 ? run : Math.floor(Math.random() * 3)
        ];
        trace.push(
          (s.f
            ? "#" + (s.f.index + 1)
            : s.tower.floor +
              "/" +
              s.tower.phase +
              "/" +
              s.tower.cards.join(",")) +
            " " +
            result,
        );
        s = nextSim(s, ps, result);
        if (
          Object.values(s.f?.scores || s.tower.chips).some(
            (x) => !Number.isSafeInteger(x),
          )
        )
          throw Error("Μη έγκυρο σκορ");
      }
      if (completed(s)) passed++;
      else {
        if (!stuck)
          warnings.push(
            "Παρτίδα " + (run + 1) + " · Διαδρομή " + trace.join(" → "),
          );
        stuck++;
      }
    } catch (e) {
      throw Error(
        "Παρτίδα " + (run + 1) + " · " + trace.join(" → ") + " · " + e.message,
      );
    }
    if (run % 5 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return [
    passed + "/" + n + " ολοκληρώθηκαν",
    stuck + " υπέρβαση βημάτων",
    ...(g.kind === "floor"
      ? []
      : ["Κάρτες που παίχτηκαν " + seen.size + "/" + g.cards.length]),
    ...warnings,
  ].join(" · ");
}
