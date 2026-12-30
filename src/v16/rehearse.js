import { startSim, guests, nextSim } from "../experience/practice.js";
import { living, schedule } from "./living.js";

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
