import { Agenda } from "../v16/LivingViews";
import { HotelDesk, HotelPass } from "./Hotel";
import React, { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { request } from "@/api/apiClient";
import "./villa.css";
const root = "/api/villa/";
function ticket(id) {
  return "villa-pass:" + id;
}
function Entry({ id, pass }) {
  const [msg, set] = useState("Έλεγχος κάρτας…"),
    [v, V] = useState(null);
  useEffect(() => {
    request("GET", root + id)
      .then((x) => {
        const p = x.doc.guests.find((y) => y.pass === pass);
        if (!p) return set("Η κάρτα δεν ισχύει.");
        V({ ...p, version: x.version });
        set(p.arrived ? "Έχει ήδη εισέλθει." : "Επιβεβαίωση εισόδου");
      })
      .catch((e) => set(e.message));
  }, [id, pass]);
  return (
    <section>
      <h2>{v?.name}</h2>
      <p>{msg}</p>
      {v && !v.arrived && (
        <button
          className="vl-gold"
          onClick={async () => {
            try {
              await request("POST", root + id, {
                type: "admit",
                pass,
                version: v.version,
              });
              set("Η είσοδος καταχωρίστηκε.");
              V({ ...v, arrived: true });
            } catch (e) {
              set(e.message);
            }
          }}
        >
          Είσοδος
        </button>
      )}
    </section>
  );
}
function Visitor({ id, kind, token }) {
  const [v, V] = useState(null),
    [msg, M] = useState(""),
    [answer, A] = useState(""),
    [ask, K] = useState(""),
    [scan, Q] = useState(""),
    [busy, B] = useState(false);
  const count = useRef(0),
    writing = useRef(false),
    reading = useRef(false),
    lastError = useRef("");
  const access = kind === "guest" ? token : localStorage.getItem(ticket(id));
  async function send(type, data = {}) {
    if (writing.current || (type === "view" && reading.current)) return;
    if (type === "view") reading.current = true;
    const n = ++count.current;
    if (type !== "view") {
      writing.current = true;
      B(true);
    }
    try {
      const x = await request(
        "POST",
        root + "visit/" + encodeURIComponent(id),
        {
          token: access,
          type,
          ...data,
        },
      );
      if (n !== count.current) return;
      V(x);
      if (lastError.current) {
        const old = lastError.current;
        M((msg) => (msg === old ? "" : msg));
        lastError.current = "";
      }
      if (type !== "view")
        M(
          type === "scan"
            ? "Άνοιξε η στάση · δες τις ανακαλύψεις σου."
            : "Αποθηκεύτηκε.",
        );
      if (kind === "guest") {
        localStorage.setItem(ticket(id), token);
        localStorage.setItem("villa-last", id);
      }
    } catch (e) {
      if (n === count.current) {
        if (type === "view") lastError.current = e.message;
        M(e.message);
      }
    } finally {
      if (type === "view") reading.current = false;
      if (type !== "view") {
        writing.current = false;
        B(false);
      }
    }
  }
  useEffect(() => {
    if (!access) return;
    const pending = localStorage.getItem("villa-scan:" + id);
    const station = kind === "scan" ? token : pending;
    if (station) {
      localStorage.removeItem("villa-scan:" + id);
      send("scan", { station }).then(() => send("view"));
    } else send("view");
    const refresh = () => {
      if (!document.hidden) send("view");
    };
    const t = setInterval(refresh, 6500);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      count.current++;
      reading.current = false;
    };
  }, [id, access, kind, token]);
  useEffect(() => {
    if (kind === "scan" && !access)
      localStorage.setItem("villa-scan:" + id, token);
  }, [kind, access, id, token]);
  if (!access)
    return (
      <section>
        Άνοιξε τον προσωπικό σύνδεσμο καλωσορίσματος σε αυτόν τον browser. Το QR
        θα περιμένει εδώ.
      </section>
    );
  if (!v) return <p>{msg || "Φόρτωση κάρτας…"}</p>;
  const b = v.banker;
  return (
    <>
      <section className="vl-pass">
        <header>VIP PASS　 /　 {v.house}</header>
        <h2>{v.name}</h2>
        <p>{v.welcome}</p>
        <QRCodeSVG
          marginSize={4}
          size={174}
          value={location.origin + "/villa#" + id + "/entry/" + v.pass}
        />
        <b>
          {v.arrived
            ? "Η είσοδος καταχωρίστηκε"
            : "Δείξε την κάρτα στην είσοδο"}
        </b>
      </section>
      {msg && (
        <button role="status" className="vl-status" onClick={() => M("")}>
          {msg}　×
        </button>
      )}
      <fieldset disabled={busy}>
        <Agenda v={v} send={send} />
        {v.hotel && <HotelPass v={v} send={send} />}
        {v.room && (
          <section>
            <header>Δωμάτιο · {v.room}</header>
            <p>{v.roomText}</p>
          </section>
        )}
        {v.packing.length > 0 && (
          <section>
            <header>
              Αποσκευές · {v.packed.length}/{v.packing.length}
            </header>
            {v.packing.map((item) => (
              <label key={item} className="vl-check">
                <input
                  type="checkbox"
                  checked={v.packed.includes(item)}
                  onChange={(e) =>
                    send("pack", { item, checked: e.target.checked })
                  }
                />
                {item}
              </label>
            ))}
          </section>
        )}
        {v.hour > 0 ? (
          <section>
            <header>Η άγνωστη ώρα</header>
            <p>Το πρόγραμμα θα επιστρέψει σε {Math.ceil(v.hour / 60000)}′.</p>
          </section>
        ) : (
          v.schedule.length > 0 && (
            <section>
              <header>Πρόγραμμα</header>
              {v.schedule.map((x, i) => (
                <p key={i}>
                  {x.act} · {x.title}
                </p>
              ))}
            </section>
          )
        )}
        <section>
          <header>Ανακαλύψεις</header>
          <p>
            Σκάναρε ένα QR της βίλας με την κάμερα του κινητού ή επικόλλησε τον
            σύνδεσμο.
          </p>
          <input
            placeholder="Σύνδεσμος QR"
            value={scan}
            onChange={(e) => Q(e.target.value)}
          />
          <button
            onClick={() => {
              const [key, k, t] = scan.split("#").pop().split("/");
              if (key !== id || k !== "scan") return M("Έλεγξε το QR.");
              send("scan", { station: t });
              Q("");
            }}
          >
            Άνοιγμα
          </button>
          {v.visits.map((x) => (
            <article key={x.id}>
              <b>{x.title}</b>
              <p>{x.text}</p>
            </article>
          ))}
        </section>
        {v.agenda.length > 0 && (
          <section>
            <header>Hidden Agenda</header>
            {v.agenda.map((text, index) => (
              <article key={index}>
                <p>
                  {index + 1} · {text}
                </p>
                <button
                  disabled={v.done.includes(index)}
                  onClick={() => send("agenda", { index })}
                >
                  {v.done.includes(index) ? "Ολοκληρώθηκε" : "Ολοκλήρωση"}
                </button>
              </article>
            ))}
          </section>
        )}
        {v.total > 0 && (
          <section>
            <header>
              Απαγορευμένος φάκελος · {v.chapters.length}/{v.total}
            </header>
            {v.chapters.map((x, i) => (
              <article key={i}>
                <b>{x.clue}</b>
                <p>{x.text}</p>
              </article>
            ))}
            {v.solved ? (
              <p>{v.secret}</p>
            ) : (
              <>
                <input
                  value={answer}
                  placeholder="Κωδικός"
                  onChange={(e) => A(e.target.value)}
                />
                <button
                  disabled={v.total !== v.chapters.length}
                  onClick={() => send("code", { answer })}
                >
                  Ξεκλείδωμα
                </button>
              </>
            )}
          </section>
        )}
        {v.ghost && (
          <section>
            <header>Ίριδα</header>
            <p>{v.ghost.text}</p>
            {v.ghost.chosen && (
              <button onClick={() => send("ghost")}>Παραλαβή κλειδιού</button>
            )}
          </section>
        )}
        {b && (
          <section>
            <header>Τραπεζίτης · Πράξη {b.act}</header>
            <h2>{b.value} μάρκες</h2>
            <p>{b.reason}</p>
            {b.closed ? (
              <b>Η συμφωνία έκλεισε</b>
            ) : (
              <>
                <button className="vl-gold" onClick={() => send("accept", b)}>
                  Αποδοχή
                </button>
                {!b.final && (
                  <div className="vl-row">
                    <input
                      type="number"
                      placeholder="Μάρκες"
                      value={ask}
                      onChange={(e) => K(e.target.value)}
                    />
                    <button
                      onClick={() => {
                        send("counter", { ...b, ask });
                        K("");
                      }}
                    >
                      Αντιπρόταση
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
        <section>
          <header>
            Χρηματοκιβώτιο · {v.items.filter((x) => !x.used).length}
          </header>
          {v.items.map((x) => (
            <article key={x.id}>
              {x.used ? <s>{x.text} · Εξαργυρώθηκε</s> : x.text}
            </article>
          ))}
        </section>
      </fieldset>
      <a href="/play">Επιστροφή στο παιχνίδι →</a>
    </>
  );
}
export default function Pass() {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    const update = () => set(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const [id, kind, token] = hash.slice(1).split("/");
  return (
    <main className="villa vl-mobile">
      <header>DEAL OF TEMPATIONS</header>
      {!id ? (
        <p>Χρησιμοποίησε τον προσωπικό σύνδεσμο.</p>
      ) : kind === "entry" ? (
        <Entry key={hash} id={id} pass={token} />
      ) : (
        <Visitor key={hash} id={id} kind={kind} token={token} />
      )}
    </main>
  );
}
