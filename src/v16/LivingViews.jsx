import React, { useState } from "react";
import { zones } from "./living";
const when = (t) =>
  new Date(t).toLocaleString("el-GR", {
    dateStyle: "short",
    timeStyle: "short",
  });
function MapView({ rows, select }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(123px,1fr))",
        gap: 6,
      }}
    >
      {zones.map((z) => {
        const x = rows.find((s) => s.zone === z && s.open);
        return (
          <button
            key={z}
            style={{
              textAlign: "left",
              minHeight: 80,
              background: x ? "#164d46" : "#31283b",
            }}
            onClick={() => select(z)}
          >
            {z}
            <br />
            {x ? x.count + "/" + x.cap + " · " + x.title : "Κλειστό"}
          </button>
        );
      })}
    </div>
  );
}
export function Living({ v, send }) {
  const [zone, Z] = useState(""),
    [guest, G] = useState("");
  const d = v.doc,
    rows = d.living || [],
    name = (id) => d.guests.find((x) => x.id === id)?.name || "—";
  const act = (op, id, extra = {}) =>
    send({ type: "living", id, op, guest, ...extra });
  return (
    <section>
      <h2>Living Villa · 48h / 72h</h2>
      <p>
        Διάλεξε χώρο για το πρόγραμμά του. Στον χάρτη φαίνονται όσες έχουν κάνει
        check-in.
      </p>
      {guest && (
        <article>
          <header>Πρόγραμμα · {name(guest)}</header>
          {rows
            .filter((s) => s.queue.includes(guest))
            .map((s) => (
              <p key={s.id}>
                {when(s.start)} · {s.zone} · {s.title} ·{" "}
                {s.queue.indexOf(guest) >= s.cap ? "Αναμονή" : "Κράτηση"}
              </p>
            ))}
        </article>
      )}
      <MapView
        rows={rows.map((s) => ({
          ...s,
          count: s.inside.length,
          open: !s.closed && Date.now() >= s.start && Date.now() < s.end,
        }))}
        select={Z}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget,
            a = Object.fromEntries(new FormData(f));
          if (
            await act("add", null, {
              ...a,
              start: +new Date(a.start),
              end: +new Date(a.end),
              cap: +a.cap,
            })
          )
            f.reset();
        }}
      >
        <article>
          <header>Πρόγραμμα · τοπική ώρα</header>
          <select name="zone" key={zone} defaultValue={zone || zones[0]}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
          <input
            required
            name="title"
            placeholder="Δραστηριότητα / πρόγραμμα TV"
          />
          <label>
            Από
            <input required type="datetime-local" name="start" />
          </label>
          <label>
            Έως
            <input required type="datetime-local" name="end" />
          </label>
          <input
            name="cap"
            type="number"
            min="1"
            required
            placeholder="Χωρητικότητα"
          />
          <input name="items" placeholder="Αντικείμενα / μενού με κόμμα" />
          <input name="reward" placeholder="Κρυφό εύρημα μετά το check-in" />
          <button className="vl-gold">Προσθήκη στο πρόγραμμα</button>
        </article>
      </form>
      <button onClick={() => Z("")}>Όλοι οι χώροι</button>
      <select value={guest} onChange={(e) => G(e.target.value)}>
        <option value="">Κράτηση για…</option>
        {d.guests.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {rows
        .filter((s) => !zone || s.zone === zone)
        .map((s) => (
          <article key={s.id}>
            <header>
              {s.zone} · {s.title}
            </header>
            {when(s.start)} — {when(s.end)}
            <p>
              {s.items} · Θέσεις {s.cap}
            </p>
            <button onClick={() => act("toggle", s.id)}>
              {s.closed ? "Επαναφορά ωραρίου" : "Προσωρινό κλείσιμο"}
            </button>
            <button disabled={!guest} onClick={() => act("book", s.id)}>
              Κράτηση
            </button>
            <button
              onClick={() => {
                const cap = prompt("Χωρητικότητα", s.cap);
                if (cap) act("capacity", s.id, { cap: +cap });
              }}
            >
              Χωρητικότητα
            </button>
            {!s.queue.length && !s.orders.length && (
              <button onClick={() => act("remove", s.id)}>
                Διαγραφή κενής ζώνης
              </button>
            )}
            {s.queue.map((id, i) => (
              <div key={id}>
                {name(id)} ·{" "}
                {i >= s.cap
                  ? "Αναμονή " + (i - s.cap + 1)
                  : s.inside.includes(id)
                    ? "Μέσα"
                    : "Θέση " + (i + 1)}{" "}
                {i < s.cap && !s.inside.includes(id) && (
                  <button onClick={() => act("in", s.id, { guest: id })}>
                    Check-in
                  </button>
                )}
                <button onClick={() => act("cancel", s.id, { guest: id })}>
                  Αποδέσμευση
                </button>
              </div>
            ))}
            {s.orders.map((o) => (
              <p key={o.id}>
                {name(o.guest)} · {o.item}{" "}
                {o.done ? (
                  "✓"
                ) : (
                  <button onClick={() => act("serve", s.id, { order: o.id })}>
                    Παράδοση
                  </button>
                )}
              </p>
            ))}
          </article>
        ))}
    </section>
  );
}
export function Agenda({ v, send }) {
  const [zone, Z] = useState(""),
    rows = v.living || [];
  if (!rows.length && !v.livingAlerts?.length) return null;
  return (
    <section>
      <h2>Living Villa</h2>
      <p role="status">{v.livingAlerts?.[0]?.text}</p>
      {v.livingAlerts?.length > 0 && (
        <details>
          <summary>Ειδοποιήσεις κρατήσεων</summary>
          {v.livingAlerts.map((x, i) => (
            <p key={i}>
              {when(x.at)} · {x.text}
            </p>
          ))}
        </details>
      )}
      <MapView rows={rows} select={Z} />
      <button onClick={() => Z("")}>Όλα</button>
      <button onClick={() => Z("*")}>Το πρόγραμμά μου</button>
      {rows
        .filter((s) => !zone || (zone === "*" ? s.position : s.zone === zone))
        .map((s) => {
          const go = (op, item) => send("living", { op, id: s.id, item });
          return (
            <article key={s.id}>
              <header>
                {s.zone} · {s.title}
              </header>
              {when(s.start)} — {when(s.end)}
              <p aria-live="polite">
                {s.closed ? "Κλειστό" : s.open ? "Ανοιχτό" : "Εκτός ωραρίου"} ·{" "}
                {s.count}/{s.cap} · Αναμονή {s.waiting}
              </p>
              {s.present &&
                s.open &&
                v.livingCode &&
                ["Game Room", "Black Tower"].includes(s.zone) && (
                  <p>
                    <a href={"/play?code=" + encodeURIComponent(v.livingCode)}>
                      Άνοιγμα συνδεδεμένης παρτίδας →
                    </a>
                  </p>
                )}
              {s.position ? (
                <div>
                  {s.position > s.cap
                    ? "Αναμονή #" + (s.position - s.cap)
                    : s.present
                      ? "Μέσα"
                      : "Κράτηση ✓"}
                  {s.open && !s.present && s.position <= s.cap && (
                    <button onClick={() => go("in")}>Check-in</button>
                  )}
                  <button onClick={() => go("cancel")}>
                    {s.present ? "Έξοδος" : "Ακύρωση"}
                  </button>
                </div>
              ) : (
                s.bookable && (
                  <button onClick={() => go("book")}>Κράτηση / αναμονή</button>
                )
              )}
              {s.present && s.open && s.prize && (
                <button onClick={() => go("claim")}>Ανακάλυψε το εύρημα</button>
              )}
              {s.zone === "Μπαρ" ? (
                s.items
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean)
                  .map((x, i) => (
                    <button
                      key={i}
                      disabled={!s.present || !s.open}
                      onClick={() => go("order", x)}
                    >
                      {x}
                    </button>
                  ))
              ) : (
                <p>{s.items}</p>
              )}
              {s.orders.map((o, i) => (
                <div key={i}>
                  {o.item} · {o.done ? "Παραδόθηκε" : "Ετοιμάζεται"}
                </div>
              ))}
            </article>
          );
        })}
    </section>
  );
}
