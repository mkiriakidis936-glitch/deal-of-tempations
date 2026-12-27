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
  const m = c?.text?.match(/(\d+)\s*("|″|''|λεπτ)/i);
  return m ? Number(m[1]) * (m[2].startsWith("λεπτ") ? 60 : 1) : 0;
}
export const building = (t) => ({ ...floors, ...t?.custom });
export const available = (t) =>
  Object.keys(building(t)).filter((k) => !t.closed?.includes(k));
export const towerCard = (t, id) =>
  byId[id] ||
  Object.values(t?.custom || {})
    .flatMap((f) => f.deck)
    .find((c) => c.id === id);
export function createFloor(game) {
  const id = "x_" + game.id;
  const deck = game.cards.map((c, i) => ({
    ...c,
    id: id + "_" + i,
    title: c.title || game.name,
    floor: id,
    no: i + 1,
  }));
  return {
    id,
    name: game.name,
    unit: game.currency || "Μάρκες",
    label: game.label || "★",
    color: "#68ddcc",
    deck,
    roles: game.roles
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean),
    rules: game.rules,
    seconds: game.seconds,
    award: game.win,
    penalty: game.loss,
    tie: game.tie,
    music: game.music,
    effect: game.effect,
    autoRole: game.autoRole,
    ballot: game.vote,
  };
}
const defaults = {
  cab: ["Μαντάμ", "Πελάτισσα", "Χορεύτρια"],
  roof: ["Αφέντρα", "Αιχμάλωτη"],
  motel: ["Ρεσεψιόν", "Επισκέπτρια"],
  court: ["Δικαστής", "Δήμιος", "Κατηγορούμενη"],
};
// 18.0.4 · Ελεύθερη πτώση: η πρώτη κάρτα δεσίματος παίζεται χωρίς ψηφοφορία (VERSION 2.0)
export const noVote = (t) => t?.twist === "fall" && t?.index === 1;
export function allowed(t, a, id) {
  if (t?.lanes)
    return (
      a?.round === t.seq &&
      [0, 1].includes(a.lane) &&
      a.type === "vote" &&
      allowed(t.lanes[a.lane], a, id)
    );
  if (!t || !a || !t.ids.includes(id) || a.seq !== t.seq) return false;
  if (a.type === "draw")
    return (
      t.phase === "lobby" && id === t.player && !a.force && !a.dest && !a.access
    );
  if (a.type === "fall")
    return (
      t.phase === "fall" &&
      id === t.player &&
      available(t).includes(a.floor) &&
      t.ids.includes(a.player)
    );
  return (
    a.type === "vote" &&
    t.custom?.[t.floor]?.ballot !== false &&
    !noVote(t) &&
    t.phase === "card" &&
    [1, -1].includes(a.value) &&
    !t.votes[id]
  );
}
export function step(
  old,
  a,
  now = Date.now(),
  random = Math.random,
  actor,
  access,
  selected365,
) {
  if (old?.lanes) {
    if (
      a.type === "join" &&
      !actor &&
      a.seq === old.seq &&
      old.lanes.every((l) => l.phase === "closing")
    ) {
      const t = structuredClone(old),
        lanes = t.lanes;
      delete t.lanes;
      t.ride++;
      t.seq++;
      t.at = now;
      for (const l of lanes) {
        t.route.push(l.floor);
        t.used = [...new Set([...t.used, ...l.used])];
        t.roles[l.floor] = { ...t.roles[l.floor], ...l.roles[l.floor] };
        for (const id of l.ids) {
          t.chips[id] = l.chips[id];
          if (l.ledger[id]) t.ledger[id] = l.ledger[id];
        }
        if (t.collapse && available(t).length > 1)
          t.closed = [...(t.closed || []), l.floor];
      }
      t.double = lanes.flatMap((l) => l.double);
      t.log = [...lanes.flatMap((l) => l.log), ...t.log].slice(0, 200);
      t.player = order(t).at(-1);
      if (t.ride >= t.total) t.phase = "reception";
      return t;
    }
    const l = old.lanes[a.lane];
    if (
      ![0, 1].includes(a.lane) ||
      !l ||
      a.round !== old.seq ||
      ["draw", "close", "collapse", "install", "final", "split"].includes(
        a.type,
      ) ||
      (a.floor && a.floor !== l.floor)
    )
      return old;
    const { lane, round, ...cmd } = a;
    const next = step(l, cmd, now, random, actor);
    return next === l
      ? old
      : {
          ...old,
          lanes: old.lanes.map((x) => (x === l ? next : x)),
          chips: { ...old.chips, ...next.chips },
        };
  }
  if (a?.lane != null) return old;
  if (
    old &&
    a?.type === "split" &&
    !actor &&
    a.seq === old.seq &&
    old.phase === "lobby"
  ) {
    if (
      !Array.isArray(a.left) ||
      !Array.isArray(a.floors) ||
      a.floors.length !== 2 ||
      new Set(a.floors).size !== 2 ||
      !a.floors.every((k) => available(old).includes(k))
    )
      return old;
    const teams = [true, false].map((flag) =>
      old.ids.filter((id) => a.left.includes(id) === flag),
    );
    if (teams.some((t) => !t.length)) return old;
    const lanes = teams.map((ids, i) => {
      const part = (o) =>
        Object.fromEntries(
          ids.filter((id) => Object.hasOwn(o, id)).map((id) => [id, o[id]]),
        );
      const l = {
        ...structuredClone(old),
        ids,
        player: ids[0],
        log: [],
        chips: part(old.chips),
        ledger: part(old.ledger),
        double: old.double.filter((id) => ids.includes(id)),
        collapse: false,
        extras: false,
        closed: available(old)
          .filter((k) => k !== a.floors[i])
          .concat(old.closed || []),
      };
      return step(
        l,
        { type: "draw", seq: l.seq, dest: a.floors[i] },
        now,
        random,
      );
    });
    return { ...old, lanes, seq: old.seq + 1 };
  }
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
    const pool =
      t.custom?.[f]?.deck ||
      cards.filter(
        (c) =>
          c.floor === f && c.no !== 30 && (!bind || (c.no >= 11 && c.no <= 20)),
      );
    if (selected365 && pool.some(c=>c.id===selected365)) {
      t.used.push(selected365);
      return selected365;
    }
    const fresh = pool.filter((c) => !t.used.includes(c.id));
    const c = pick(fresh.length ? fresh : pool);
    t.used.push(c.id);
    return c.id;
  }
  function arrive(f) {
    t.floor = f;
    t.route.push(f);
    t.index = 0;
    t.count = t.custom?.[f]
      ? Math.min(3, t.custom[f].deck.length)
      : 2 + Math.floor(random() * 2);
    go("opening");
    log(building(t)[f].name);
    if (t.custom?.[f]?.autoRole) spin(f);
  }
  function spin(k) {
    const roles = t.custom?.[k]?.roles?.length
      ? t.custom[k].roles
      : defaults[k] || ["Πρωταγωνίστρια", "Κριτής"];
    const ids = [...t.ids];
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    t.roles[k] = Object.fromEntries(
      ids.map((id, i) => [id, roles[i % roles.length]]),
    );
    t.roulette = { at: now, floor: k, seq: t.seq };
    log("Role Roulette · " + building(t)[k].name);
  }
  function reveal() {
    t.index++;
    t.cards = [choose(t.floor, t.twist === "fall" && t.index === 1)];
    if (t.twist === "mix" && t.index === 1) {
      const others = drawPool.filter((f) => f !== t.floor);
      if (others.length) t.cards.push(choose(pick(others)));
    }
    t.doubled = t.double.includes(t.player);
    t.double = t.double.filter((id) => id !== t.player);
    go("card");
    const sec = t.custom?.[t.floor]?.seconds;
    if (sec) t.until = now + sec * 1000;
    log(t.cards.map((id) => towerCard(t, id).title).join(" + "));
  }
  function adjust(id, delta) {
    const was = t.chips[id];
    t.chips[id] = Math.max(0, was + delta);
    if (was && t.chips[id] === 0 && !t.double.includes(id)) t.double.push(id);
    log(id + " · " + (delta > 0 ? "+" : "") + delta + " Black Chips");
  }
  const open = available(t);
  const drawPool = open.filter((k) => !access || access.includes(k));
  switch (a.type) {
    case "install": {
      if (
        t.phase !== "lobby" ||
        !a.game?.cards?.length ||
        a.game.kind !== "floor" ||
        !/^[a-zA-Z0-9_-]+$/.test(a.game.id)
      )
        return old;
      const f = createFloor(a.game);
      t.custom = { ...t.custom, [f.id]: f };
      t.seq++;
      log("Νέος όροφος · " + f.name);
      break;
    }
    case "roulette":
      if (!open.includes(a.floor) || t.phase === "done") return old;
      t.seq++;
      spin(a.floor);
      break;
    case "collapse":
      if (!["lobby", "opening", "card", "closing"].includes(t.phase))
        return old;
      t.collapse = !t.collapse;
      if (!t.collapse) t.closed = [];
      t.seq++;
      log(t.collapse ? "Tower Collapse" : "Άνοιξαν όλοι οι όροφοι");
      break;
    case "draw":
      if (
        t.phase !== "lobby" ||
        !drawPool.length ||
        (a.dest && (actor || !drawPool.includes(a.dest)))
      )
        return old;
      t.ride++;
      t.twist =
        t.extras && !a.dest
          ? Object.hasOwn(twists, a.force)
            ? a.force
            : random() < 0.15
              ? pick(Object.keys(twists))
              : ""
          : "";
      if (t.twist === "mix" && drawPool.length === 1) t.twist = "";
      if (t.twist) log(twists[t.twist]);
      if (t.twist === "fall") {
        t.player = order(t).at(-1);
        go("fall");
      } else if (t.twist === "blackout") {
        go("blackout");
        t.until = now + 60000;
      } else arrive(a.dest || pick(drawPool));
      break;
    case "fall":
      if (
        t.phase !== "fall" ||
        !drawPool.includes(a.floor) ||
        !t.ids.includes(a.player)
      )
        return old;
      t.player = a.player;
      arrive(a.floor);
      break;
    case "enter":
      if (t.phase === "blackout") {
        if (!drawPool.length) return old;
        arrive(pick(drawPool));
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
        !available(t).includes(a.floor) ||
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
      else if ([...open, "guilt"].includes(a.unit)) {
        const row = (t.ledger[a.player] ??= {});
        row[a.unit] = Math.max(
          0,
          (row[a.unit] ?? (a.unit === "cab" ? 3 : 0)) + a.delta,
        );
        log(
          a.player +
            " · " +
            (building(t)[a.unit]?.unit || "Ενοχές") +
            " " +
            a.delta,
        );
      } else return old;
      t.seq++;
      break;
    case "result":
      if (t.phase !== "card" || ![-1, 0, 1, 2].includes(a.delta)) return old;
      const custom = t.custom?.[t.floor];
      if (custom) {
        const row = (t.ledger[t.player] ??= {});
        row[t.floor] = Math.max(
          0,
          (row[t.floor] || 0) +
            (a.delta > 0
              ? custom.award
              : a.delta < 0
                ? custom.penalty
                : custom.tie),
        );
        log(custom.unit + " · " + row[t.floor]);
      }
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
      if (t.collapse && open.length > 1) {
        t.closed = [...(t.closed || []), t.floor];
        log("Έκλεισε · " + building(t)[t.floor].name);
      }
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
      if(selected365&&!open.includes(byId[selected365]?.floor))return old;
      t.floor = selected365 ? byId[selected365].floor : pick(open);
      t.cards = [
        t.custom?.[t.floor]?.deck.at(-1).id || "bt_" + t.floor + "_30",
      ];
      go("final");
      log("Reception · " + building(t)[t.floor].name);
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
  if (t.lanes) {
    const lane = t.lanes.findIndex((l) => l.phase !== "closing");
    if (lane === -1) return { type: "join", seq: t.seq };
    return { ...rehearsalCommand(t.lanes[lane]), lane, round: t.seq };
  }
  const cmd = {
    lobby: { type: "draw", force: ["mix", "blackout", "fall"][t.ride] },
    opening: { type: "enter" },
    blackout: { type: "enter" },
    fall: {
      type: "fall",
      player: t.player,
      floor: available(t)[t.ride % available(t).length],
    },
    card: { type: "result", delta: t.votes[t.player] || 1 },
    closing: { type: "close" },
    reception: { type: "final" },
    final: { type: "done" },
  }[t.phase];
  return cmd ? { ...cmd, seq: t.seq } : null;
}
