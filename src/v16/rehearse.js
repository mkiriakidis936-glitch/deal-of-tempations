import { startSim, guests, example, nextSim } from "../experience/practice.js";
import { living, schedule } from "./living.js";
import { encode, decode, preflight } from "./archives.js";
import { inspect, simulate } from "./tester.js";

export async function rehearse() {
  const checks = [],
    ps = guests(4);
  const check = (name, ok) => {
    checks.push([name, !!ok]);
  };
  let s = startSim("parallel", ps);
  for (let i = 0; i < 24 && s.tower.lanes; i++)
    s = nextSim(JSON.parse(JSON.stringify(s)), ps);
  check("Parallel Floors · ένωση", !s.tower.lanes && s.tower.ride === 1);
  const g = example("game"),
    floor = example("floor");
  g.release = floor.release = "1.0.0";
  const r = (g.cards[0].rule = {
    metric: "players",
    op: "=",
    value: 4,
    conditions: [{ metric: "turn", op: "=", value: 2 }],
    mode: "AND",
    then: "end",
    else: "next",
    bonus: 1,
  });
  const turn = () => nextSim(startSim("game", ps, g), ps).f;
  check("Logic Builder · AND", turn().index === 1);
  r.mode = "OR";
  check("Logic Builder · OR", turn().status === "final");
  check("Flow Designer · συνδέσεις", !inspect(g).warnings.length);
  const { games } = decode(await encode([g, floor]));
  check(
    "Expansion Manager · ZIP στη μνήμη",
    games.length === 2 && !preflight(games).length,
  );
  for (const game of games)
    check(
      "Automatic Game Tester · " + game.kind,
      (await simulate(game, 3)).startsWith("3/3"),
    );
  for (const h of [48, 72]) {
    const d = { guests: structuredClone(ps) },
      start = Date.now(),
      end = start + h * 3600000;
    living(
      d,
      null,
      { op: "add", zone: "Σαλόνι", title: "Πρόβα", cap: 1, start, end },
      start,
    );
    const id = d.living[0].id,
      [a, b] = d.guests;
    living(d, a, { id, op: "book" }, start);
    living(d, b, { id, op: "book" }, start);
    living(d, a, { id, op: "cancel" }, end - 1);
    check(
      "Living Villa · προσομοίωση " + h + "h",
      schedule(d, b, end - 1)[0].position === 1 &&
        b.livingAlerts.length === 2 &&
        !schedule(d, b, end)[0].open,
    );
  }
  return checks;
}
