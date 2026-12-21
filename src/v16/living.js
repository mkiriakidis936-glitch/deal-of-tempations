export const zones = [
  "Σαλόνι",
  "Πισίνα",
  "Κουζίνα",
  "Υπνοδωμάτια",
  "Κήπος",
  "Ταράτσα",
  "Μπαρ",
  "Reception",
  "Game Room",
  "Black Tower",
];
const ok = (b, msg = "Η ενέργεια δεν είναι διαθέσιμη.") => {
  if (!b) throw Object.assign(Error(msg), { status: 400 });
};
const overlap = (a, b) => a.start < b.end && a.end > b.start;
function notify(d, s, id, text, now) {
  const p = d.guests?.find((x) => x.id === id);
  if (p)
    p.livingAlerts = [
      { at: now, text: s.zone + " · " + s.title + " — " + text },
      ...(p.livingAlerts || []),
    ].slice(0, 20);
}
export function living(d, p, a, now = Date.now()) {
  const rows = (d.living ??= []);
  const s = rows.find((x) => x.id === a.id);
  if (!p) {
    if (a.op === "add") {
      const { zone, start, end, cap } = a;
      ok(
        zones.includes(zone) &&
          Number.isSafeInteger(cap) &&
          cap > 0 &&
          Number.isSafeInteger(start) &&
          Number.isSafeInteger(end) &&
          start < end &&
          end - start <= 72 * 3600000 &&
          end > now &&
          end < 9e15 &&
          String(a.title || "").trim(),
        "Έλεγξε ώρες, τίτλο και θέσεις.",
      );
      ok(
        !rows.some((x) => x.zone === zone && overlap(x, a)),
        "Ο χώρος έχει ήδη πρόγραμμα αυτές τις ώρες.",
      );
      rows.push({
        zone,
        start,
        end,
        cap,
        id: crypto.randomUUID(),
        title: String(a.title).slice(0, 160),
        items: String(a.items || "").slice(0, 500),
        reward: String(a.reward || "").slice(0, 160),
        queue: [],
        inside: [],
        orders: [],
        claimed: [],
      });
      rows.sort((a, b) => a.start - b.start);
      return;
    }
    ok(s);
    if (a.op === "toggle") {
      s.closed = !s.closed;
      return;
    }
    if (a.op === "serve") {
      const o = s.orders.find((x) => x.id === a.order);
      ok(o);
      o.done = true;
      return;
    }
    if (a.op === "capacity") {
      ok(
        Number.isInteger(a.cap) &&
          a.cap >= Math.max(1, s.inside.length) &&
          !s.inside.some((id) => s.queue.indexOf(id) >= a.cap),
      );
      if (now < s.end)
        for (
          let i = Math.min(s.cap, a.cap);
          i < Math.min(s.queue.length, Math.max(s.cap, a.cap));
          i++
        )
          notify(
            d,
            s,
            s.queue[i],
            a.cap > s.cap
              ? "Ελευθερώθηκε θέση · επιβεβαιώθηκε η κράτησή σου"
              : "Μεταφορά σε αναμονή",
            now,
          );
      s.cap = a.cap;
      return;
    }
    if (a.op === "remove") {
      ok(
        !s.queue.length && !s.orders.length,
        "Υπάρχουν κρατήσεις ή παραγγελίες. Κλείσε προσωρινά τον χώρο.",
      );
      rows.splice(rows.indexOf(s), 1);
      return;
    }
    ok(["book", "cancel", "in", "out"].includes(a.op));
    p = d.guests.find((x) => x.id === a.guest);
  }
  ok(s && p);
  const id = p.id,
    has = s.queue.includes(id),
    inside = s.inside.includes(id);
  if (a.op === "cancel" || a.op === "out") {
    ok(has);
    s.inside = s.inside.filter((k) => k !== id);
    if (now < s.end) {
      notify(
        d,
        s,
        id,
        a.op === "out" ? "Ολοκληρώθηκε η έξοδος" : "Ακυρώθηκε η κράτησή σου",
        now,
      );
      if (s.queue.indexOf(id) < s.cap && s.queue.length > s.cap)
        notify(
          d,
          s,
          s.queue[s.cap],
          "Ελευθερώθηκε θέση · επιβεβαιώθηκε η κράτησή σου",
          now,
        );
    }
    s.queue = s.queue.filter((k) => k !== id);
    return;
  }
  ok(!p.out && !s.closed && now < s.end, "Ο χώρος είναι κλειστός.");
  if (a.op === "book") {
    ok(
      !has && !rows.some((x) => x.queue.includes(id) && overlap(x, s)),
      "Υπάρχει κράτηση την ίδια ώρα.",
    );
    s.queue.push(id);
    notify(
      d,
      s,
      id,
      s.queue.length <= s.cap
        ? "Επιβεβαιώθηκε η κράτησή σου"
        : "Μπήκες στη λίστα αναμονής",
      now,
    );
    return;
  }
  ok(
    p.arrived && now >= s.start && has && s.queue.indexOf(id) < s.cap,
    "Χρειάζεται άφιξη και επιβεβαιωμένη θέση στο ωράριο.",
  );
  if (a.op === "in") {
    ok(!inside);
    s.inside.push(id);
    return;
  }
  ok(inside);
  if (a.op === "claim") {
    ok(s.reward && !s.claimed.includes(id));
    s.claimed.push(id);
    (p.items ??= []).push({ text: s.reward, id: "living" + s.id });
    return;
  }
  ok(
    a.op === "order" &&
      s.zone === "Μπαρ" &&
      s.items
        .split(",")
        .map((x) => x.trim())
        .includes(a.item) &&
      a.item &&
      !s.orders.some((o) => o.guest === id && !o.done && o.item === a.item),
  );
  s.orders.push({
    id: crypto.randomUUID(),
    guest: id,
    item: a.item,
    done: false,
  });
}
export function schedule(d, p, now = Date.now()) {
  return (d.living || []).map(
    ({ queue, inside, orders, claimed, reward, ...s }) => ({
      ...s,
      position: queue.indexOf(p.id) + 1,
      waiting: Math.max(0, queue.length - s.cap),
      present: inside.includes(p.id),
      count: now < s.end ? inside.length : 0,
      open: !s.closed && now >= s.start && now < s.end,
      bookable: !s.closed && now < s.end,
      prize: !!reward && !claimed.includes(p.id),
      orders: orders
        .filter((o) => o.guest === p.id)
        .map((o) => ({ item: o.item, done: o.done })),
    }),
  );
}
