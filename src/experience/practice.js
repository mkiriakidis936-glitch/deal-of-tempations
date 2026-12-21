import { living, schedule } from "../v16/living.js";
import { template, card, factoryAction } from "../factory/engine.js";
import { initTower, step, rehearsalCommand, available } from "../tower/core.js";
import { hotelEngine } from "./hotel.js";
import { clueIds } from "./catalog.js";
import { solutions } from "./puzzles.js";
const hotel = hotelEngine(
  () => Math.random().toString(36).slice(2),
  () => 0,
);
export const presets = {
  hotel: "Black Hotel",
  map: "Villa Map 3D",
  gold: "Golden Ticket",
  parallel: "Parallel Floors",
  roulette: "Role Roulette",
  collapse: "Tower Collapse",
  casting: "The Casting",
  connection: "The Connection",
  scratch: "Scratch Cards",
  voice: "Voice Challenges",
  game: "Game Factory",
  floor: "Νέος όροφος",
  review: "VAR Room",
};
export function example(kind) {
  const g = template(kind === "review" ? "game" : kind);
  g.id = "demo_" + kind;
  if (kind === "connection")
    g.cards = solutions.map((answer, i) => ({
      ...card("Γρίφος " + (i + 1), "Ποια λέξη ενώνει τις τέσσερις εικόνες;"),
      answer,
      art: clueIds(i + 1),
    }));
  if (kind === "game" || kind === "review") {
    g.name = presets[kind];
    g.vote = true;
    g.cards = [
      card("Πρώτη επιλογή", "Η ομάδα επιλέγει ένα τραγούδι."),
      card("Δεύτερη επιλογή", "Διάλεξε ποια θα παρουσιάσει την ομάδα."),
    ];
  }
  if (kind === "floor") {
    g.name = "Δοκιμαστικός όροφος";
    g.cards = [
      card("Η πρώτη κάρτα", "Διάλεξε συμπαίκτρια."),
      card("Η δεύτερη κάρτα", "Δώσε όνομα στην ομάδα."),
    ];
    g.autoRole = true;
  }
  return g;
}
export const stays = [
  "Άφιξη",
  "Ψηφιακό πάσο",
  "Εύρημα χάρτη",
  "Επιστολή",
  "Golden Ticket",
  "Εξαργύρωση",
  "Minibar",
  "Room Service",
  "Παράδοση",
  "Check-out",
];
export function guests(n = 3) {
  return Array.from({ length: n }, (_, i) => ({
    id: "sim" + i,
    name: ["Ελένη", "Νίκη", "Άννα"][i] || "Παίκτρια " + (i + 1),
  }));
}
export function stay(ps, duration = 48, rooms) {
  return {
    type: "hotel",
    stage: 0,
    rooms: rooms?.length
      ? rooms.map((r, i) => ({ ...r, secret: "Εύρημα " + (i + 1) }))
      : ps.map((p, i) => ({
          name: "Suite " + (101 + i),
          activity: ["Πρωινό", "Δοκιμαστικά", "Μουσική"][i % 3],
          secret: "Κλειδί " + (i + 1),
        })),
    guests: ps.map((p, i) => ({
      ...p,
      room: rooms?.length ? rooms[i % rooms.length].name : "Suite " + (101 + i),
      items: [],
      visits: [],
    })),
    hotel: {
      on: true,
      duration,
      menu: [
        { name: "Νερό", price: 2, kind: "Minibar", id: "water" },
        { name: "Πρωινό", price: 10, kind: "Room Service", id: "meal" },
      ],
    },
  };
}
export function pass(d, p) {
  return { ...p, living: schedule(d, p), hotel: hotel.hotelView(d, p, {}) };
}
export function visit(old, a, id) {
  const d = structuredClone(old),
    p = d.guests.find((x) => x.id === id);
  if (a.type === "living") {
    living(d, p, a);
    return d;
  }
  if (p)
    hotel.concierge(d, p, a, (x, text, key) => x.items.push({ id: key, text }));
  else hotel.reception(d, {}, a);
  return d;
}
export function hotelNext(old) {
  let d = structuredClone(old);
  if (d.stage >= 9) return d;
  d.stage++;
  for (const p of d.guests) {
    const desk = (a) => hotel.reception(d, {}, a);
    const guest = (a) =>
      hotel.concierge(d, p, a, (x, text, key) =>
        x.items.push({ id: key, text }),
      );
    if (p.out) continue;
    switch (d.stage) {
      case 1:
        p.arrived = Date.now();
        break;
      case 2:
        guest({ type: "discover", room: p.room });
        break;
      case 3:
        desk({
          type: "letter",
          id: p.id,
          text: "Συνάντηση στη βεράντα στις 20:00.",
        });
        break;
      case 4:
        if (!d.hotel.winner)
          desk({ type: "gold", text: "Ιδιωτική προβολή στην ταράτσα" });
        break;
      case 5:
        if (d.hotel.winner === p.id && !p.redeemed) guest({ type: "redeem" });
        break;
      case 6:
      case 7: {
        const item = d.stage === 6 ? "water" : "meal";
        if (!p.orders?.some((o) => o.item === item))
          guest({ type: "order", item });
        break;
      }
      case 8:
      case 9:
        for (const o of p.orders || [])
          if (!o.status) desk({ type: "fulfil", id: p.id, item: o.id });
        if (d.stage === 9) desk({ type: "checkout", id: p.id });
        break;
    }
  }
  return d;
}
export function startSim(kind, ps, g, index = 0, duration, rooms) {
  if (["hotel", "map", "gold"].includes(kind)) {
    let d = stay(ps, duration, rooms);
    while (d.stage < Math.min(index, 9)) d = hotelNext(d);
    return d;
  }
  if (kind === "parallel") {
    const t = initTower(ps, 6, false),
      options = available(t);
    const tower = step(t, {
      type: "split",
      seq: t.seq,
      left: ps.filter((_, i) => i % 2 === 0).map((p) => p.id),
      floors: [options[index], options[(index + 1) % options.length]],
    });
    if (!tower.lanes) throw Error("Απαιτούνται δύο ομάδες.");
    return { type: "tower", tower };
  }
  if (["floor", "roulette", "collapse"].includes(kind)) {
    let tower = initTower(ps, 6, false);
    const cmd = (a) => (tower = step(tower, { ...a, seq: tower.seq }));
    if (kind === "floor") {
      cmd({ type: "install", game: g });
      cmd({ type: "draw", dest: "x_" + g.id });
      cmd({ type: "enter" });
      const deck = tower.custom[tower.floor].deck;
      tower.cards = [deck[index].id];
      tower.used = [...tower.cards];
    } else {
      if (kind === "collapse") cmd({ type: "collapse" });
      cmd({ type: "draw", dest: available(tower)[index] });
      if (kind === "roulette") cmd({ type: "roulette", floor: tower.floor });
    }
    return { type: "tower", tower };
  }
  const game = structuredClone(g);
  const missing = [];
  if (game.kind === "connection")
    game.cards.forEach((c, i) => {
      c.images = Array.from({ length: 4 }, (_, j) => {
        if (c.images[j]) return c.images[j];
        missing.push([i, j]);
        return "preview-only";
      });
    });
  const f = factoryAction(null, { type: "start", seq: 0, game }, ps);
  for (const [i, j] of missing) f.game.cards[i].images[j] = "";
  f.index = index;
  if (kind === "review")
    return {
      type: "factory",
      f: factoryAction(f, { type: "resolve", result: "win", seq: f.seq }, ps),
    };
  return { type: "factory", f };
}
export function nextSim(sim, ps, result = "win") {
  if (sim.type === "hotel") return hotelNext(sim);
  if (sim.tower) {
    const t = sim.tower,
      cmd = rehearsalCommand(t);
    if (!cmd) return sim;
    if (cmd.type === "result") cmd.delta = { win: 1, loss: -1, tie: 0 }[result];
    let next = t;
    if (t.phase === "card" && t.custom?.[t.floor]?.ballot !== false)
      ps.forEach((p, i) => {
        if (!next.votes[p.id])
          next = step(
            next,
            { type: "vote", value: i % 3 === 2 ? -1 : 1, seq: t.seq },
            Date.now(),
            Math.random,
            p.id,
          );
      });
    return { type: "tower", tower: step(next, cmd) };
  }
  let f = sim.f;
  if (f.status === "final") {
    if (f.game.kind === "casting" && !f.winner)
      f = factoryAction(
        f,
        {
          type: "winner",
          id: [...f.cast].sort((a, b) => f.ratings[b] - f.ratings[a])[0],
          seq: f.seq,
        },
        ps,
      );
    return { ...sim, f };
  }
  const g = f.game;
  for (const [i, p] of ps.entries()) {
    if (Object.hasOwn(f.answers, p.id) || (f.end && f.end <= Date.now()))
      continue;
    if (g.kind === "casting" && (p.id === f.subject || !f.jury.includes(p.id)))
      continue;
    if (g.kind === "game" && !g.vote) continue;
    const value = {
      casting: 1 + ((i + f.turn * 3 + 5) % 10),
      voice: 2,
      scratch: true,
      connection: i % 2 ? "δοκιμή" : g.cards[f.index].answer,
      game: i % 2 ? 1 : -1,
    }[g.kind];
    f = factoryAction(f, { type: "answer", seq: f.seq, value }, ps, p.id);
  }
  if (g.kind === "casting" && !Object.keys(f.answers).length)
    throw Error("Η βαθμολογία έκλεισε χωρίς ψήφους. Επανάλαβε το δοκιμαστικό.");
  return {
    ...sim,
    f: factoryAction(f, { type: "resolve", seq: f.seq, result }, ps),
  };
}
export function completed(s) {
  return (
    s.stage === 9 ||
    s.tower?.phase === "done" ||
    (s.f?.status === "final" && (s.f.game.kind !== "casting" || !!s.f.winner))
  );
}
