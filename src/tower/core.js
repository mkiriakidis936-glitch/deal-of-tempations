import { cards } from "./cards.js";
export const floors = {
  cab: {
    label: "−1",
    name: "Cabaret Roulette",
    color: "#ff6576",
    unit: "Μάρκες Πόθου",
  },
  court: {
    label: "0",
    name: "Δικαστήριο της Ηδονής",
    color: "#e4eeff",
    unit: "Σφραγίδες",
  },
  motel: {
    label: "1",
    name: "Σκοτεινό Μοτέλ · Δωμάτιο 69",
    color: "#da8bff",
    unit: "Δολάρια",
  },
  roof: {
    label: "R",
    name: "Νύχτα στην Έρημο",
    color: "#ffb34e",
    unit: "Αλυσίδες",
  },
};
export const keys = Object.keys(floors);
export const twists = {
  blackout: "Κόλλησε το ασανσέρ",
  mix: "Όροφος 13",
  fall: "Ελεύθερη πτώση",
};
export const slots = [
  ...cards,
  ...[...keys, "lift", "reception", ...Object.keys(twists)].map((k) => ({
    id: "bt_" + k,
    title:
      floors[k]?.name || twists[k] || (k === "lift" ? "Ασανσέρ" : "Reception"),
  })),
];
export const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
export function initTower(players, total = 6, extras = true) {
  const ids = players.map((p) => p.id);
  return {
    phase: "lobby",
    seq: 0,
    ride: 0,
    total: [6, 7, 8].includes(+total) ? +total : 6,
    extras,
    ids,
    player: ids[0],
    chips: Object.fromEntries(ids.map((id) => [id, 5])),
    ledger: {},
    roles: {},
    used: [],
    route: [],
    log: [],
    cards: [],
    votes: {},
    double: [],
    floor: "",
    twist: "",
    at: 0,
    until: 0,
  };
}
export const order = (t) => [...t.ids].sort((a, b) => t.chips[b] - t.chips[a]);
export function seconds(c) {
  const m = c?.text.match(/(\d+)\s*("|″|''|λεπτ)/i);
  return m ? Number(m[1]) * (m[2].startsWith("λεπτ") ? 60 : 1) : 0;
}
export function allowed(t, a, id) {
  if (!t || !a || !t.ids.includes(id) || a.seq !== t.seq) return false;
  if (a.type === "draw")
    return t.phase === "lobby" && id === t.player && !a.force;
  if (a.type === "fall")
    return (
      t.phase === "fall" &&
      id === t.player &&
      keys.includes(a.floor) &&
      t.ids.includes(a.player)
    );
  return (
    a.type === "vote" &&
    t.phase === "card" &&
    [1, -1].includes(a.value) &&
    !t.votes[id]
  );
}
export function step(old, a, now = Date.now(), random = Math.random, actor) {
  if (!old || a.seq !== old.seq || (actor && !allowed(old, a, actor)))
    return old;
  const t = structuredClone(old),
    pick = (arr) => arr[Math.floor(random() * arr.length)];
  const log = (text) => {
    t.log = [{ at: now, ride: t.ride, player: t.player, text }, ...t.log].slice(
      0,
      200,
    );
  };
  function go(phase) {
    t.phase = phase;
    t.at = now;
    t.until = 0;
    t.votes = {};
    t.frozen = 0;
    t.seq++;
  }
  function choose(f, bind = false) {
    const pool = cards.filter(
      (c) =>
        c.floor === f && c.no !== 30 && (!bind || (c.no >= 11 && c.no <= 20)),
    );
    const fresh = pool.filter((c) => !t.used.includes(c.id));
    const c = pick(fresh.length ? fresh : pool);
    t.used.push(c.id);
    return c.id;
  }
  function arrive(f) {
    t.floor = f;
    t.route.push(f);
    t.index = 0;
    t.count = 2 + Math.floor(random() * 2);
    go("opening");
    log(floors[f].name);
  }
  function reveal() {
    t.index++;
    t.cards = [choose(t.floor, t.twist === "fall" && t.index === 1)];
    if (t.twist === "mix" && t.index === 1)
      t.cards.push(choose(pick(keys.filter((f) => f !== t.floor))));
    t.doubled = t.double.includes(t.player);
    t.double = t.double.filter((id) => id !== t.player);
    go("card");
    log(t.cards.map((id) => byId[id].title).join(" + "));
  }
  function adjust(id, delta) {
    const was = t.chips[id];
    t.chips[id] = Math.max(0, was + delta);
    if (was && t.chips[id] === 0 && !t.double.includes(id)) t.double.push(id);
    log(id + " · " + (delta > 0 ? "+" : "") + delta + " Black Chips");
  }
  switch (a.type) {
    case "draw":
      if (t.phase !== "lobby") return old;
      t.ride++;
      t.twist = t.extras
        ? Object.hasOwn(twists, a.force)
          ? a.force
          : random() < 0.15
            ? pick(Object.keys(twists))
            : ""
        : "";
      if (t.twist) log(twists[t.twist]);
      if (t.twist === "fall") {
        t.player = order(t).at(-1);
        go("fall");
      } else if (t.twist === "blackout") {
        go("blackout");
        t.until = now + 60000;
      } else arrive(pick(keys));
      break;
    case "fall":
      if (
        t.phase !== "fall" ||
        !keys.includes(a.floor) ||
        !t.ids.includes(a.player)
      )
        return old;
      t.player = a.player;
      arrive(a.floor);
      break;
    case "enter":
      if (t.phase === "blackout") {
        arrive(pick(keys));
        break;
      }
      if (t.phase !== "opening") return old;
      reveal();
      break;
    case "player":
      if (
        !["opening", "lobby", "card", "reception"].includes(t.phase) ||
        !t.ids.includes(a.player)
      )
        return old;
      if (
        t.phase === "reception" &&
        t.chips[a.player] !== t.chips[order(t).at(-1)]
      )
        return old;
      if (t.phase === "card") {
        if (t.doubled) t.double.push(t.player);
        t.doubled = t.double.includes(a.player);
        t.double = t.double.filter((id) => id !== a.player);
        t.votes = {};
      }
      t.player = a.player;
      t.seq++;
      break;
    case "vote":
      if (!actor) return old;
      t.votes[actor] = a.value;
      break;
    case "clock":
      if (
        !["card", "blackout", "final"].includes(t.phase) ||
        !Number.isInteger(a.seconds) ||
        a.seconds < 0 ||
        a.seconds > 86400
      )
        return old;
      t.until = a.seconds ? now + a.seconds * 1000 : 0;
      t.frozen = 0;
      t.seq++;
      break;
    case "pause":
      if (!t.frozen && !(t.until > now)) return old;
      if (t.frozen) {
        t.until = now + t.frozen;
        t.frozen = 0;
      } else {
        t.frozen = t.until - now;
        t.until = 0;
      }
      t.seq++;
      break;
    case "role":
      if (
        !t.ids.includes(a.player) ||
        !keys.includes(a.floor) ||
        typeof a.role !== "string"
      )
        return old;
      t.roles ??= {};
      t.roles[a.floor] = {
        ...t.roles[a.floor],
        [a.player]: a.role.trim().slice(0, 70),
      };
      t.seq++;
      break;
    case "adjust":
      if (
        !t.ids.includes(a.player) ||
        !Number.isInteger(a.delta) ||
        Math.abs(a.delta) > 1000 ||
        ["final", "done"].includes(t.phase)
      )
        return old;
      if (a.unit === "chips") adjust(a.player, a.delta);
      else if ([...keys, "guilt"].includes(a.unit)) {
        const row = (t.ledger[a.player] ??= {});
        row[a.unit] = Math.max(
          0,
          (row[a.unit] ?? (a.unit === "cab" ? 3 : 0)) + a.delta,
        );
        log(
          a.player + " · " + (floors[a.unit]?.unit || "Ενοχές") + " " + a.delta,
        );
      } else return old;
      t.seq++;
      break;
    case "result":
      if (t.phase !== "card" || ![-1, 0, 1, 2].includes(a.delta)) return old;
      if (a.delta) adjust(t.player, a.delta);
      log(t.cards.join(" + ") + " · " + a.delta + " ◆");
      t.player = t.ids[(t.ids.indexOf(t.player) + 1) % t.ids.length];
      if (t.index < t.count) reveal();
      else {
        t.cards = [];
        t.doubled = false;
        go("closing");
      }
      break;
    case "close":
      if (t.phase !== "closing") return old;
      t.floor = "";
      t.twist = "";
      if (t.ride < t.total) go("lobby");
      else {
        go("reception");
        t.player = order(t).at(-1);
        log("Reception");
      }
      break;
    case "final":
      if (t.phase !== "reception") return old;
      t.floor = pick(keys);
      t.cards = ["bt_" + t.floor + "_30"];
      go("final");
      log("Reception · " + floors[t.floor].name);
      break;
    case "done":
      if (t.phase !== "final") return old;
      t.cards = [];
      go("done");
      log("Τελική στάση");
      break;
    default:
      return old;
  }
  return t;
}

// Demo uses ordinary game commands, without altering live play.
export function rehearsalCommand(t) {
  const cmd = {
    lobby: { type: "draw", force: ["mix", "blackout", "fall"][t.ride] },
    opening: { type: "enter" },
    blackout: { type: "enter" },
    fall: { type: "fall", player: t.player, floor: keys[t.ride % keys.length] },
    card: { type: "result", delta: t.votes[t.player] || 1 },
    closing: { type: "close" },
    reception: { type: "final" },
    final: { type: "done" },
  }[t.phase];
  return cmd ? { ...cmd, seq: t.seq } : null;
}
