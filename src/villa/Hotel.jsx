import { Art151 } from "@/experience/art";
import { subjects } from "@/experience/catalog";
import React, { useState } from "react";
import { floors } from "@/tower/core";
import "./hotel.css";
const time = (t) => new Date(t).toLocaleString("el-GR");
function Plan({ rooms, send, preview = false }) {
  const [angle, A] = useState(-22),
    [sel, S] = useState(0),
    [tilt, T] = useState(48);
  const r = rooms[sel] || rooms[0];
  if (!r) return <p>Πρόσθεσε πρώτα δωμάτια από το «VIP & δωμάτια».</p>;
  return (
    <article>
      <header>VILLA MAP · 3D</header>
      <div className="hotelmap">
        <div
          style={{
            transform: "rotateX(" + tilt + "deg) rotateZ(" + angle + "deg)",
          }}
        >
          {rooms.map((x, i) => (
            <button
              key={x.name}
              style={{
                gridColumn: (x.x ?? i % 3) + 1,
                gridRow: (x.y ?? Math.floor(i / 3)) + 1,
              }}
              aria-pressed={x === r}
              onClick={() => S(i)}
            >
              <span style={{ transform: "rotateZ(" + -angle + "deg)" }}>
                {x.name}
              </span>
            </button>
          ))}
        </div>
      </div>
      <label>
        Περιστροφή
        <input
          type="range"
          min="-60"
          max="60"
          value={angle}
          onChange={(e) => A(+e.target.value)}
        />
      </label>
      <button onClick={() => T(tilt ? 0 : 48)}>{tilt ? "Κάτοψη" : "3D"}</button>
      <h3>{r.name}</h3>
      <Art151 id={r.art} group="map" n={1 + (sel % 12)} />
      <p>{r.activity || "Ελεύθερος χρόνος"}</p>
      {preview ? (
        <Location key={r.name} {...{ r, rooms, send }} />
      ) : r.found ? (
        <p>◆ {r.found}</p>
      ) : (
        <button onClick={() => send("discover", { room: r.name })}>
          Αναζήτηση κρυφού σημείου
        </button>
      )}
    </article>
  );
}
function Location({ r, rooms, send }) {
  const i = rooms.indexOf(r),
    [pos, P] = useState((r.x ?? i % 3) + 3 * (r.y ?? Math.floor(i / 3))),
    [activity, A] = useState(r.activity || ""),
    [art, changeArt] = useState(r.art || ""),
    [secret, S] = useState(r.secret || "");
  return (
    <>
      <label>
        Θέση · μετακινεί το άλλο δωμάτιο στην παλιά θέση
        <select value={pos} onChange={(e) => P(+e.target.value)}>
          {Array.from(
            { length: Math.max(9, Math.ceil(rooms.length / 3) * 3) },
            (_, i) => (
              <option key={i} value={i}>
                {Math.floor(i / 3) + 1}η σειρά · {(i % 3) + 1}η στήλη
              </option>
            ),
          )}
        </select>
      </label>
      <input
        placeholder="Δημόσια δραστηριότητα"
        value={activity}
        onChange={(e) => A(e.target.value)}
      />
      <label>
        Φωτογραφία δωματίου
        <select value={art} onChange={(e) => changeArt(e.target.value)}>
          <option value="">Αυτόματη</option>
          {subjects
            .filter((x) => ["map", "hotel"].includes(x.group))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.label} · {x.title}
              </option>
            ))}
        </select>
      </label>
      <input
        placeholder="Κρυφό εύρημα → χρηματοκιβώτιο"
        value={secret}
        onChange={(e) => S(e.target.value)}
      />
      <button
        onClick={() =>
          send({
            type: "layout",
            art,
            room: r.name,
            activity,
            secret,
            x: pos % 3,
            y: Math.floor(pos / 3),
          })
        }
      >
        Αποθήκευση θέσης
      </button>
    </>
  );
}
function Bill({ orders = [], send, id }) {
  return (
    <article>
      <header>
        Λογαριασμός ·{" "}
        {orders.reduce(
          (n, x) => n + (x.status === "Παραδόθηκε" ? x.price : 0),
          0,
        )}{" "}
        μονάδες
      </header>
      {orders.map((o) => (
        <div key={o.id}>
          {time(o.at)} · {o.kind} · {o.name} · {o.price} ·{" "}
          {o.status || "Σε αναμονή"}
          {id &&
            !o.status &&
            [false, true].map((cancel) => (
              <button
                key={String(cancel)}
                onClick={() => send({ type: "fulfil", id, item: o.id, cancel })}
              >
                {cancel ? "Ακύρωση" : "Παράδοση"}
              </button>
            ))}
        </div>
      ))}
    </article>
  );
}
export function HotelDesk({ v, send, practice = false }) {
  const d = v.doc,
    h = d.hotel || {},
    [duration, D] = useState(h.duration || 48),
    [kind, K] = useState("Minibar"),
    [name, N] = useState(""),
    [price, P] = useState(0),
    [letter, L] = useState(""),
    [prize, G] = useState("");
  return (
    <>
      <section>
        {!practice && (
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("dot-preview", {
                  detail: {
                    tab: "experience",
                    kind: "hotel",
                    rooms: d.rooms.map(({ name, activity, x, y, art }) => ({
                      name,
                      activity,
                      x,
                      y,
                      art,
                    })),
                  },
                }),
              )
            }
          >
            Προεπισκόπηση διαμονής
          </button>
        )}
        <header>THE BLACK HOTEL · {h.on ? "Ανοιχτό" : "Κλειστό"}</header>
        <select value={duration} onChange={(e) => D(+e.target.value)}>
          <option value="48">48 ώρες</option>
          <option value="72">72 ώρες</option>
        </select>
        <button
          disabled={practice}
          className="vl-gold"
          onClick={() => send({ type: "hotel", duration, on: !h.on })}
        >
          {h.on ? "Απενεργοποίηση" : "Ενεργοποίηση στα πάσα"}
        </button>
        <p>
          Δωμάτια και αφίξεις από το VIP. Οι τιμές είναι σε μονάδες παιχνιδιού.
        </p>
        <Plan rooms={d.rooms} send={send} preview />
        <header>Κατάλογος</header>
        <select value={kind} onChange={(e) => K(e.target.value)}>
          <option>Minibar</option>
          <option>Room Service</option>
        </select>
        <input
          placeholder="Είδος ή υπηρεσία"
          value={name}
          onChange={(e) => N(e.target.value)}
        />
        <label>
          Τιμή
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => P(+e.target.value)}
          />
        </label>
        <button
          onClick={async () => {
            if (await send({ type: "offer", kind, name, price })) N("");
          }}
        >
          Προσθήκη
        </button>
        {h.menu?.map((o) => (
          <p key={o.id}>
            {o.kind} · {o.name} · {o.price}{" "}
            <button onClick={() => send({ type: "withdraw", item: o.id })}>
              Απόσυρση
            </button>
          </p>
        ))}
      </section>
      <section>
        <header>Golden Ticket · μία νικήτρια ανά σχέδιο</header>
        {h.winner ? (
          <p>
            {d.guests.find((p) => p.id === h.winner)?.name} · {h.experience}
          </p>
        ) : (
          <>
            <textarea
              placeholder="Αποκλειστική εμπειρία και οδηγίες πρόσβασης"
              value={prize}
              onChange={(e) => G(e.target.value)}
            />
            <button
              disabled={!h.on || !prize.trim()}
              onClick={() => send({ type: "gold", text: prize })}
            >
              Κλήρωση μεταξύ αφίξεων
            </button>
          </>
        )}
      </section>
      {d.guests
        .filter((p) => p.arrived)
        .map((p) => (
          <section key={p.id}>
            <header>
              {p.name} · {p.room || "Lobby"} ·{" "}
              {p.out ? "Check-out " + time(p.out) : "Εντός"}
            </header>
            <Bill orders={p.orders} id={p.id} send={send} />
            {!p.out && (
              <>
                <p>
                  Πρόσβαση στην κλήρωση · αντιστοίχισε παίκτρια στο VIP για τον
                  Πύργο
                </p>
                {Object.entries(v.game.floors || floors).map(([k, f]) => {
                  const list = p.access || Object.keys(floors);
                  return (
                    <button
                      key={k}
                      className={list.includes(k) ? "vl-gold" : ""}
                      onClick={() =>
                        send({
                          type: "access",
                          id: p.id,
                          access: list.includes(k)
                            ? list.filter((x) => x !== k)
                            : [...list, k],
                        })
                      }
                    >
                      {list.includes(k) ? "✓ " : ""}
                      {f.name}
                    </button>
                  );
                })}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    if (
                      await send({
                        type: "letter",
                        id: p.id,
                        text: form.elements.note.value,
                      })
                    )
                      form.reset();
                  }}
                >
                  <input name="note" required placeholder="Ιδιωτική επιστολή" />
                  <button>Αποστολή στο πάσο</button>
                </form>
                {p.letters?.map((l) => (
                  <p key={l.at}>{l.text}</p>
                ))}
                <button
                  onClick={() =>
                    confirm("Check-out για " + p.name + ";") &&
                    send({ type: "checkout", id: p.id })
                  }
                >
                  Check-out
                </button>
              </>
            )}
          </section>
        ))}
    </>
  );
}
export function HotelPass({ v, send }) {
  const h = v.hotel;
  return (
    <section>
      <article className="hk">
        <Art151
          id={h.out ? null : h.rooms.find((r) => r.name === h.room)?.art}
          group="hotel"
          n={h.out ? 25 : 4}
        />
        <header>◆ THE BLACK HOTEL · {h.duration}h</header>
        <h2>{v.name}</h2>
        <b>
          {h.room} · № {h.number}
        </b>
        <p>
          {time(v.arrived)} →{" "}
          {h.out ? time(h.out) : time(v.arrived + h.duration * 3600000)}
        </p>
        {h.access.map((x) => (
          <p key={x.id}>
            {x.current ? "● Τώρα · " : "✓ "}
            {x.name}
          </p>
        ))}
      </article>
      {h.ticket && (
        <article>
          <Art151 group="gold" n={h.ticket.used ? 5 : 3} />
          <header>★ GOLDEN TICKET</header>
          {h.ticket.used
            ? h.ticket.experience
            : !h.out && (
                <button className="vl-gold" onClick={() => send("redeem")}>
                  Άνοιξε την εμπειρία
                </button>
              )}
        </article>
      )}
      {h.letters.map((x) => (
        <article key={x.at}>
          <Art151 group="hotel" n={22} />
          <header>✉ {time(x.at)}</header>
          {x.text}
        </article>
      ))}
      {!h.out && (
        <>
          <Plan rooms={h.rooms} send={send} />
          {["Minibar", "Room Service"].map((k) => (
            <article key={k}>
              <Art151 group="hotel" n={k === "Minibar" ? 16 : 18} />
              <header>{k}</header>
              {h.menu
                .filter((x) => x.kind === k)
                .map((o) => (
                  <button
                    key={o.id}
                    onClick={() => send("order", { item: o.id })}
                  >
                    {o.name} · {o.price} ＋
                  </button>
                ))}
            </article>
          ))}
        </>
      )}
      {h.out && (
        <>
          <Art151 group="hotel" n={24} />
          <h2>Check-out</h2>
          <p>
            {v.visits.length} σταθμοί · {h.letters.length} επιστολές ·{" "}
            {v.items.length} αντικείμενα
          </p>
          {v.items.map((x) => (
            <p key={x.id}>
              {x.text} {x.spent ? "✓" : ""}
            </p>
          ))}
        </>
      )}
      <Bill orders={h.orders} />
    </section>
  );
}
