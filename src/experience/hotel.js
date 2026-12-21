import { floors } from "../tower/core.js";
export function hotelEngine(uid, randomInt) {
  const check = (x, msg = "Μη διαθέσιμη επιλογή.") => {
    if (!x) throw Object.assign(new Error(msg), { status: 400 });
    return x;
  };
  const text = (v) =>
    check(
      String(v || "")
        .trim()
        .slice(0, 800),
      "Συμπλήρωσε το κείμενο.",
    );
  const open = (p) => p.arrived && !p.out;
  function hotelView(d, p, g) {
    const h = d.hotel;
    if (!h?.on || !p.arrived) return null;
    const access = p.access || Object.keys(floors);
    return {
      duration: h.duration,
      room: p.room || "Lobby",
      number: 101 + d.rooms.findIndex((r) => r.name === p.room),
      rooms: d.rooms.map((r) => ({
        name: r.name,
        art: r.art,
        activity: r.activity || "",
        x: r.x,
        y: r.y,
        found: p.finds?.includes(r.name) ? r.secret : null,
      })),
      access: access.map((id) => ({
        id,
        name: g.floors?.[id]?.name || floors[id]?.name || id,
        current: g.floor === id,
      })),
      menu: h.menu,
      orders: p.orders || [],
      letters: p.letters || [],
      out: p.out,
      ticket:
        h.winner === p.id
          ? { used: p.redeemed, experience: p.redeemed ? h.experience : "" }
          : null,
    };
  }
  function concierge(d, p, a, grant) {
    const h = d.hotel;
    check(h?.on && open(p), "Χρειάζεται ενεργή διαμονή.");
    if (a.type === "discover") {
      const r = check(d.rooms.find((r) => r.name === a.room));
      check(r.secret, "Δεν βρέθηκε κάτι εδώ.");
      p.finds ??= [];
      if (!p.finds.includes(r.name)) {
        p.finds.push(r.name);
        grant(p, r.secret, "map:" + r.name);
      }
    } else if (a.type === "redeem") {
      check(h.winner === p.id && !p.redeemed);
      p.redeemed = Date.now();
      grant(p, h.experience, "golden");
    } else if (a.type === "order") {
      const item = check(h.menu.find((x) => x.id === a.item));
      p.orders ??= [];
      check(
        !p.orders.some((x) => x.item === item.id && !x.status),
        "Η παραγγελία εκκρεμεί.",
      );
      p.orders.push({
        id: uid(),
        item: item.id,
        name: item.name,
        price: item.price,
        kind: item.kind,
        at: Date.now(),
      });
    } else check(false);
  }
  function reception(d, g, a) {
    const h = (d.hotel ??= { menu: [] });
    if (a.type === "hotel") {
      h.on = !!a.on;
      h.duration = +a.duration === 72 ? 72 : 48;
      return;
    }
    if (a.type === "layout") {
      const r = check(d.rooms.find((x) => x.name === a.room));
      for (const k of ["x", "y"])
        check(
          Number.isInteger(a[k]) &&
            a[k] >= 0 &&
            a[k] < (k === "x" ? 3 : Math.max(3, Math.ceil(d.rooms.length / 3))),
        );
      const i = d.rooms.indexOf(r);
      const other = d.rooms.find(
        (v, j) => (v.x ?? j % 3) === a.x && (v.y ?? Math.floor(j / 3)) === a.y,
      );
      if (other && other !== r)
        Object.assign(other, { x: r.x ?? i % 3, y: r.y ?? Math.floor(i / 3) });
      Object.assign(r, {
        x: a.x,
        art: /^exp_(hotel|map)_\d{2}$/.test(a.art) ? a.art : "",
        y: a.y,
        activity: String(a.activity || "").slice(0, 300),
        secret: String(a.secret || "").slice(0, 300),
      });
      return;
    }
    if (a.type === "offer") {
      check(
        Number.isInteger(a.price) && a.price >= 0 && a.price <= 100000,
        "Μη έγκυρη τιμή.",
      );
      h.menu.push({
        id: uid(),
        kind: a.kind === "Minibar" ? "Minibar" : "Room Service",
        name: text(a.name),
        price: a.price,
      });
      return;
    }
    if (a.type === "withdraw") {
      h.menu = h.menu.filter((x) => x.id !== a.item);
      return;
    }
    if (a.type === "gold") {
      const pool = d.guests.filter(open);
      check(
        pool.length && !h.winner,
        "Μία κλήρωση ανά σχέδιο με ενεργές αφίξεις.",
      );
      h.experience = text(a.text);
      h.winner = pool[randomInt(pool.length)].id;
      return;
    }
    const p = check(d.guests.find((x) => x.id === a.id));
    check(open(p), "Χρειάζεται ενεργή διαμονή.");
    switch (a.type) {
      case "letter":
        (p.letters ??= []).push({ text: text(a.text), at: Date.now() });
        break;
      case "access":
        p.access =
          check(a.access?.length, "Διάλεξε όροφο.") &&
          a.access.map((k) => check(Object.hasOwn(g.floors || floors, k)) && k);
        break;
      case "fulfil": {
        const o = check(p.orders?.find((x) => x.id === a.item && !x.status));
        o.status = a.cancel ? "Ακυρώθηκε" : "Παραδόθηκε";
        break;
      }
      case "checkout":
        check(
          !p.orders?.some((x) => !x.status),
          "Κλείσε τις εκκρεμείς παραγγελίες.",
        );
        p.out = Date.now();
        for (const row of d.living || []) {
          row.inside = row.inside.filter((k) => k !== p.id);
          row.queue = row.queue.filter((k) => k !== p.id);
        }
        break;
      default:
        check(false);
    }
  }

  return { hotelView, concierge, reception };
}
