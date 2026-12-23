import {Living} from "../v16/LivingViews";
import {adminSubjects} from '@/experience/catalog'
import {lookup} from '@/experience/art'
import {HotelDesk,HotelPass} from './Hotel';
import React, { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { request, appApi } from "@/api/apiClient";
import { listMedia, uploadMedia } from "@/lib/media";
import { Canvas } from "./Stage";
const blank = {
  title: "",
  text: "",
  image: "",
  audio: "",
  act: 1,
  layout: "poster",
  color: "#f5cf86",
  zoom: false,
  listed: false,
  seconds: 0,
};
const person = {
  name: "",
  packing: "",
  agenda: "",
  welcome: "",
  room: "",
  pid: "",
};
const root = "/api/villa";
const link = (v, k, t) => location.origin + "/villa#" + [v.id, k, t].join("/");
const tstamp = (t) =>
  new Date(t).toLocaleString("el-GR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
function QR({ url, label }) {
  const ref = useRef(),
    [msg, set] = useState("");
  function download() {
    const a = document.createElement("a");
    a.href =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        new XMLSerializer().serializeToString(ref.current.querySelector("svg")),
      );
    a.download = label + ".svg";
    a.click();
  }
  return (
    <div className="vl-qr" ref={ref}>
      <QRCodeSVG value={url} size={146} marginSize={4} />
      <div>
        <b>{label}</b>
        <button onClick={download}>Λήψη QR</button>
        <button
          onClick={() =>
            navigator.clipboard
              ?.writeText(url)
              .then(() => set("Αντιγράφηκε"))
              .catch(() => set("Αντίγραψε το πεδίο"))
          }
        >
          Αντιγραφή
        </button>
        <input readOnly value={url} onFocus={(e) => e.target.select()} />
        {msg}
      </div>
    </div>
  );
}
function fields(x, set) {
  return (key, label, type = "text", opts = {}) => {
    const Tag =
      type === "area" ? "textarea" : type === "select" ? "select" : "input";
    const props =
      type === "check"
        ? { type: "checkbox", checked: !!x[key] }
        : { type, value: x[key] ?? "" };
    return (
      <label key={key} className={type === "check" ? "vl-check" : ""}>
        {label}
        <Tag
          {...props}
          {...opts}
          onChange={(e) =>
            set({
              ...x,
              [key]: type === "check" ? e.target.checked : e.target.value,
            })
          }
        />
      </label>
    );
  };
}
function Desk({ v, send, say }) {
  const { doc: d, game: g, show } = v;
  const [s, set] = useState(blank),
    [files, library] = useState([]),
    [act, select] = useState(0),
    [uploading, busy] = useState(false);
  const field = fields(s, set),
    audio = useRef();
  useEffect(() => {
    listMedia()
      .then(library)
      .catch((e) => say(e.message));
  }, [say]);
  const scenes = [...d.scenes].sort((a, b) => a.act - b.act);
  const acts = Array.from(
    { length: Math.max(g.acts.length, 4, ...scenes.map((x) => x.act)) },
    (_, i) => i + 1,
  );
  async function upload(f, k) {
    if (!f) return;
    busy(true);
    try {
      const r = await uploadMedia(f);
      set((old) => ({ ...old, [k]: r.url }));
      library(await listMedia({ force: true }));
    } catch (e) {
      say(e.message);
    } finally {
      busy(false);
    }
  }
  async function go() {
    audio.current?.pause();
    await send({ ...s, type: "take" });
  }
  const program = show.live;
  return (
    <>
      <div className="vl-pair">
        <section>
          <header>
            <em />
            ΠΡΟΕΠΙΣΚΟΠΗΣΗ <small>Μόνο εδώ</small>
          </header>
          <div className="vl-monitor">
            <Canvas s={{ ...s, title: s.title || "Η επόμενη σκηνή" }} />
          </div>
          <div className="vl-row">
            <button
              className="vl-gold"
              disabled={!s.title.trim() || !g.id || uploading || g.paused}
              onClick={go}
            >
              ΜΕΤΑΔΟΣΗ →
            </button>
            <button
              onClick={async () => {
                if (await send({ ...s, type: "save" })) set(blank);
              }}
              disabled={!s.title.trim() || uploading}
            >
              {s.id ? "Ενημέρωση" : "Αποθήκευση"}
            </button>
            <button onClick={() => set(blank)}>Νέα</button>
          </div>
        </section>
        <section>
          <header>
            <em className={g.id ? "on" : ""} />
            {g.rehearsal ? "ΠΡΟΒΑ" : g.id ? "LIVE · TV 1" : "ΕΚΤΟΣ ΣΥΝΔΕΣΗΣ"}
            <small>{program?.title || g.code || "—"}</small>
          </header>
          <div className="vl-monitor">
            {g.id ? (
              <iframe
                title="Έξοδος TV"
                data-dot-preview="1"
                src={"/tv?preview=1&embed=1&code=" + encodeURIComponent(g.code)}
              />
            ) : (
              <p>Σύνδεσε παρτίδα ή Πρόβα για μετάδοση.</p>
            )}
          </div>
          <div className="vl-row">
            <button onClick={() => send({ type: "clear" })} disabled={!d.live}>
              Επιστροφή στο παιχνίδι
            </button>
            <small>
              {g.paused
                ? "Σε παύση"
                : show.muted
                  ? "Σίγαση"
                  : program?.audio
                    ? "Ήχος σκηνής · " + program.audio.split("/").pop()
                    : "Ήχος παιχνιδιού"}
            </small>
          </div>
          <p>
            {g.task || g.acts[g.act - 1] || "Αναμονή"} ·{" "}
            {g.rank.map((p) => p.name + " " + p.score).join(" / ")}
          </p>
        </section>
      </div>
      <section>
        <header>Scene Designer</header>
        <div className="vl-fields">
          {field("title", "Τίτλος", "text", { maxLength: 180 })}
          {field("layout", "Σύνθεση", "select", {
            children: [
              <option key="a" value="poster">
                Πλήρης οθόνη
              </option>,
              <option key="b" value="split">
                Δίπτυχο
              </option>,
              <option key="c" value="lower">
                Κάτω τίτλος
              </option>,
            ],
          })}
          {field("act", "Πράξη", "number", { min: 1, max: 100 })}
          {field(
            "seconds",
            "Διάρκεια σε δευτ. · 0 για χειροκίνητη λήξη",
            "number",
            { min: 0, max: 600 },
          )}
          {field("text", "Ανακοίνωση", "area", { maxLength: 500 })}
          <div>
            {field("color", "Χρώμα τίτλου", "color")}
            {field("zoom", "Κίνηση εικόνας", "check")}
            {field("listed", "Τίτλος στο πρόγραμμα επισκεπτριών", "check")}
          </div>
          {["image", "audio"].map((k) => (
            <div key={k}>
              {field(k, k === "image" ? "Φωτογραφία" : "Ήχος", "select", {
                children: [
                  <option key="" value="">
                    Χωρίς αρχείο
                  </option>,
                  ...(k==='image'?adminSubjects.map(x=>[x,lookup(x.id,true).url]).filter(([,url])=>url).map(([x,url])=><option key={x.id} value={url}>{x.label} · {x.title}</option>):[]),
                  ...files
                    .filter((f) =>
                      (k === "image"
                        ? /\.(png|jpe?g|webp|gif)$/i
                        : /\.(mp3|wav|m4a|ogg|aac)$/i
                      ).test(f.name),
                    )
                    .map((f) => (
                      <option key={f.url} value={f.url}>
                        {f.name}
                      </option>
                    )),
                ],
              })}
              <input
                type="file"
                disabled={uploading}
                accept={k + "/*"}
                onChange={(e) => upload(e.target.files[0], k)}
              />
            </div>
          ))}
        </div>
        {s.audio && <audio controls ref={audio} src={s.audio} />}
      </section>
      <section>
        <header>
          Visual Timeline{" "}
          <small>
            {g.act ? "Πράξη " + g.act : "Σχεδιασμός"} · {d.scenes.length} σκηνές
          </small>
        </header>
        <div className="vl-track">
          {[0, ...acts].map((n) => (
            <button
              key={n}
              className={act === n ? "chosen" : ""}
              onClick={() => select(n)}
            >
              <b>
                {n ? String(n).padStart(2, "0") : "Όλες"}{" "}
                {n > 0 && n === g.act ? "●" : ""}
              </b>
              <small>{n ? g.acts[n - 1] || "Πράξη" : "Σκηνές"}</small>
              <span>
                {n ? scenes.filter((x) => x.act === n).length : scenes.length}
              </span>
            </button>
          ))}
        </div>
        {scenes
          .filter((x) => !act || x.act === act)
          .map((x) => (
            <div key={x.id} className="vl-row vl-line">
              <b>
                {x.act} · {x.title}
              </b>
              <small>{x.seconds ? x.seconds + "″" : "Χειροκίνητα"}</small>
              <button onClick={() => set(x)}>Προεπισκόπηση</button>
              {[true, false].map((up) => (
                <button
                  key={String(up)}
                  onClick={() => send({ type: "move", id: x.id, up })}
                >
                  {up ? "↑" : "↓"}
                </button>
              ))}
              <button
                onClick={async () => {
                  if (
                    confirm("Αφαίρεση της σκηνής;") &&
                    (await send({ type: "remove", id: x.id })) &&
                    s.id === x.id
                  )
                    set(blank);
                }}
              >
                Αφαίρεση
              </button>
            </div>
          ))}
        <button onClick={() => set({ ...blank, act: act || g.act || 1 })}>
          + Σκηνή στην επιλεγμένη πράξη
        </button>
        <details>
          <summary>Ιστορικό μεταδόσεων ({d.history.length})</summary>
          {d.history.map((x) => (
            <p key={x.at}>
              {tstamp(x.at)} · {x.title}
            </p>
          ))}
        </details>
      </section>
      <section>
        <header>Σχολιασμός</header>
        <p>{v.line || "Περιμένω βαθμολογία."}</p>
        <div className="vl-row">
          <button
            disabled={!v.line}
            onClick={() =>
              set({ ...blank, layout: "lower", title: v.line, act: g.act })
            }
          >
            Στην προεπισκόπηση
          </button>
          {v.aiAvailable && (
            <button
              onClick={async () => {
                try {
                  const { line } = await request(
                    "POST",
                    root + "/" + v.id + "/voice",
                    {},
                  );
                  set({ ...blank, layout: "lower", title: line, act: g.act });
                } catch (e) {
                  say(e.message);
                }
              }}
            >
              Σχόλιο μοντέλου · μόνο σκορ
            </button>
          )}
        </div>
      </section>
    </>
  );
}
function Guests({ v, send }) {
  const { doc: d, game: g } = v;
  const [p, set] = useState(person),
    [room, R] = useState({ capacity: 2 }),
    [gift, G] = useState(""),
    [id, pick] = useState("");
  const f = fields(p, set),
    r = fields(room, R);
  const active = d.guests.find((x) => x.id === id) || d.guests[0];
  return (
    <>
      <section>
        <header>Δωμάτια · 48h / 72h</header>
        <div className="vl-fields">
          {r("name", "Όνομα δωματίου")}
          {r("capacity", "Κλίνες", "number", { min: 1 })}
          {r("text", "Μήνυμα και εμπειρία δωματίου", "area")}
          <button
            onClick={async () => {
              if (await send({ ...room, type: "room" })) R({ capacity: 2 });
            }}
          >
            + Δωμάτιο
          </button>
        </div>
        {d.rooms.map((x) => (
          <p key={x.name}>
            {x.name} · {d.guests.filter((y) => y.room === x.name).length}/
            {x.capacity} — {x.text}
          </p>
        ))}
      </section>
      <div className="vl-pair">
        <section>
          <header>{p.id ? "Επεξεργασία κάρτας" : "Νέα κάρτα VIP"}</header>
          {f("name", "Όνομα")}
          {f("room", "Δωμάτιο", "select", {
            children: [
              <option key="" value="">
                Χωρίς ανάθεση
              </option>,
              ...d.rooms.map((x) => <option key={x.name}>{x.name}</option>),
            ],
          })}
          {f("pid", "Σύνδεση με παίκτρια", "select", {
            children: [
              <option key="" value="">
                Πριν την παρτίδα
              </option>,
              ...g.rank.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              )),
            ],
          })}
          {f("welcome", "Προσωπικό καλωσόρισμα", "area")}
          {f("packing", "Αποσκευές · μία ανά γραμμή", "area")}
          {f("agenda", "Hidden Agenda · μία αποστολή ανά πράξη", "area")}
          <div className="vl-row">
            <button
              className="vl-gold"
              onClick={async () => {
                const result = await send({ ...p, type: "guest" });
                if (result) {
                  pick(p.id || result.doc.guests.at(-1).id);
                  set(person);
                }
              }}
            >
              {p.id ? "Αποθήκευση αλλαγών" : "Έκδοση VIP Pass"}
            </button>
            <button onClick={() => set(person)}>Καθαρισμός</button>
          </div>
        </section>
        <section>
          <header>Προσωπικές κάρτες · {d.guests.length}</header>
          {active ? (
            <>
              <select value={active.id} onChange={(e) => pick(e.target.value)}>
                {d.guests.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {x.room || "—"} {x.arrived ? "✓" : ""}
                  </option>
                ))}
              </select>
              <QR
                label={"Προσωπικός σύνδεσμος · " + active.name}
                url={link(v, "guest", active.token)}
              />
              <p>
                Δώσε αυτόν τον σύνδεσμο μόνο στην κάτοχο. Η κάρτα εισόδου
                εμφανίζεται στο κινητό της.
              </p>
              <p>
                {active.arrived
                  ? "Είσοδος " + tstamp(active.arrived)
                  : "Αναμονή άφιξης"}{" "}
                · Αποσκευές {active.packed.length}/{active.packing.length} ·{" "}
                {g.rank.find((x) => x.id === active.pid)?.name ||
                  "Χωρίς σύνδεση"}
              </p>
              <div className="vl-row">
                <button
                  onClick={() =>
                    set({
                      ...active,
                      packing: active.packing.join("\n"),
                      agenda: active.agenda.join("\n"),
                    })
                  }
                >
                  Επεξεργασία
                </button>
                {!active.arrived && (
                  <button
                    onClick={() => send({ type: "admit", pass: active.pass })}
                  >
                    Χειροκίνητη είσοδος
                  </button>
                )}
                <button
                  onClick={() =>
                    confirm("Ακύρωση παλιού συνδέσμου και έκδοση νέου;") &&
                    send({ type: "revoke", id: active.id })
                  }
                >
                  Επανέκδοση
                </button>
              </div>
              <h3>Χρηματοκιβώτιο</h3>
              <input
                placeholder="Αντικείμενο ή προνόμιο"
                value={gift}
                onChange={(e) => G(e.target.value)}
              />
              <button
                onClick={async () => {
                  if (await send({ type: "grant", id: active.id, text: gift }))
                    G("");
                }}
              >
                Προσθήκη
              </button>
              {active.items.map((x) => (
                <div key={x.id} className="vl-row">
                  <b>{x.text}</b>
                  <button
                    disabled={!!x.used}
                    onClick={() =>
                      send({ type: "spend", id: active.id, item: x.id })
                    }
                  >
                    {x.used ? "Χρησιμοποιήθηκε" : "Εξαργύρωση"}
                  </button>
                </div>
              ))}
            </>
          ) : (
            <p>Έκδωσε την πρώτη κάρτα για να πάρεις τον προσωπικό σύνδεσμο.</p>
          )}
        </section>
      </div>
    </>
  );
}
function Hunt({ v, send }) {
  const [x, set] = useState({ act: 0 }),
    f = fields(x, set);
  return (
    <>
      <section>
        <header>QR Treasure Hunt</header>
        <p>
          Τοποθέτησε κάθε QR στο αντίστοιχο σημείο. Η σάρωση στο κινητό
          προσθέτει την έκπληξη μία φορά.
        </p>
        <div className="vl-fields">
          {f("title", "Δωμάτιο ή σημείο")}
          {f("text", "Τι αποκαλύπτεται", "area")}
          {f("reward", "Αντικείμενο στο χρηματοκιβώτιο")}
          {f("act", "Από πράξη · 0 για άφιξη", "number", { min: 0 })}
        </div>
        <button
          className="vl-gold"
          onClick={async () => {
            if (await send({ ...x, type: "station" })) set({ act: 0 });
          }}
        >
          Δημιουργία QR
        </button>
      </section>
      <div className="vl-pair">
        {v.doc.stations.map((t) => (
          <section key={t.id}>
            <QR label={t.title} url={link(v, "scan", t.token)} />
            <p>
              {t.text} · {t.reward}
            </p>
            <p>
              {
                v.doc.guests.filter((p) => p.visits.some((x) => x.id === t.id))
                  .length
              }{" "}
              σαρώσεις · από πράξη {t.act}
            </p>
            <button
              onClick={() =>
                confirm("Απενεργοποίηση του QR;") &&
                send({ type: "removeStation", id: t.id })
              }
            >
              Απενεργοποίηση
            </button>
          </section>
        ))}
      </div>
    </>
  );
}
function Story({ v, send }) {
  const { doc: d } = v;
  const [x, set] = useState({
    chapters: d.chapters.map((p) => p.clue + " | " + p.text).join("\n"),
    secret: d.secret,
  });
  const f = fields(x, set);
  const option = (patch) =>
    send({
      type: "options",
      bank: d.bank,
      comment: d.comment,
      persona: d.persona,
      ...patch,
    });
  const hour = d.hour + 3600000 > Date.now();
  return (
    <div className="vl-pair">
      <section>
        <header>Ο απαγορευμένος φάκελος</header>
        <p>
          Μία γραμμή ανά πράξη. Αριστερά το στοιχείο του κωδικού, δεξιά το
          κείμενο. Ο τελικός κωδικός ενώνει τα στοιχεία με τη σειρά.
        </p>
        {f("chapters", "Στοιχείο | αποκάλυψη", "area", {
          rows: 7,
          placeholder:
            "Α | Το πρώτο ίχνος είναι εδώ.\n7 | Ο αριθμός είναι το δεύτερο στοιχείο.",
        })}
        {f("secret", "Τελική αποκάλυψη", "area")}
        <button
          className="vl-gold"
          onClick={() => {
            if (
              !d.guests.some((p) => p.solved) ||
              confirm("Θα κλειδώσουν ξανά οι λυμένοι φάκελοι. Συνέχεια;")
            )
              send({ ...x, type: "story" });
          }}
        >
          Αποθήκευση φακέλου
        </button>
        <p>
          {d.chapters.length} κεφάλαια ·{" "}
          {d.guests.filter((p) => p.solved).length} λύσεις
        </p>
      </section>
      <section>
        <header>Η άγνωστη ώρα</header>
        <p>
          {hour
            ? "Το δημόσιο πρόγραμμα της Βίλας κρύβεται έως " +
              tstamp(d.hour + 3600000)
            : "Κρύψε το πρόγραμμα στα προσωπικά πάσα για μία ώρα. Η μετάδοση παραμένει χειροκίνητη."}
        </p>
        <button onClick={() => send({ type: "hour", on: !hour })}>
          {hour ? "Λήξη τώρα" : "Έναρξη 60′"}
        </button>
        <h3>Ίριδα · αόρατη παίκτρια</h3>
        <select
          value={d.persona}
          onChange={(e) => option({ persona: e.target.value })}
        >
          <option value="">Ανενεργή</option>
          <option>Σύμμαχος</option>
          <option>Ανταγωνιστική</option>
          <option>Απρόβλεπτη</option>
        </select>
        <p>
          {v.iris?.text ||
            "Η Ίριδα δίνει ένα κλειδί ανά πράξη με βάση τη στάση της και την κατάταξη."}
        </p>
        <h3>Τράπεζα & σχολιασμός</h3>
        <label className="vl-check">
          <input
            type="checkbox"
            checked={d.bank}
            onChange={(e) => option({ bank: e.target.checked })}
          />
          Τραπεζίτης στα πάσα
        </label>
        <p>
          Μία συμφωνία ανά πράξη και έως δύο αντιπροτάσεις. Οι μάρκες μένουν στο
          χρηματοκιβώτιο.
        </p>
        <label className="vl-check">
          <input
            type="checkbox"
            checked={d.comment}
            onChange={(e) => option({ comment: e.target.checked })}
          />
          Αυτόματο ελληνικό σχόλιο στην TV 1
        </label>
        <p>{v.line}</p>
      </section>
    </div>
  );
}
export default function Studio() {
  const [list, L] = useState([]),
    [sessions, S] = useState([]),
    [id, I] = useState(""),
    [name, N] = useState(""),
    [v, V] = useState(null),
    [tab, T] = useState(0),
    [msg, say] = useState(""),
    [busy, B] = useState(false);
  const lock = useRef(false),
    generation = useRef(0);
  async function load() {
    const [a, b] = await Promise.all([
      request("GET", root),
      appApi.entities.GameSession.filter(
        {},
        { sort: "-created_date", limit: 100 },
      ),
    ]);
    L(a);
    S(b.items || []);
    I((old) => old || a[0]?.id || "");
  }
  useEffect(() => {
    load().catch((e) => say(e.message));
  }, []);
  useEffect(() => {
    if (!id) return;
    V(null);
    let gone = false,
      timer;
    async function poll() {
      const seq = generation.current;
      try {
        const x = await request("GET", root + "/" + id);
        if (!gone && !lock.current && seq === generation.current) V(x);
      } catch (e) {
        if (!gone) say(e.message);
      }
      if (!gone) timer = setTimeout(poll, 3200);
    }
    poll();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [id]);
  async function send(a) {
    if (lock.current) return;
    generation.current++;
    lock.current = true;
    B(true);
    say("");
    try {
      const x = await request("POST", root + "/" + id, {
        ...a,
        version: v.version,
      });
      V(x);
      say(a.type === "take" ? "Η εντολή μετάδοσης στάλθηκε." : "Αποθηκεύτηκε.");
      return x;
    } catch (e) {
      say(e.message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  async function create() {
    try {
      const x = await request("POST", root, { name });
      I(x.id);
      N("");
      await load();
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <div className="villa">
      <div className="vl-row">
        <h2>Live Studio</h2>
        {list.length > 0 && (
          <select
            aria-label="Βίλα"
            disabled={busy}
            value={id}
            onChange={(e) => I(e.target.value)}
          >
            {list.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
        <input
          value={name}
          onChange={(e) => N(e.target.value)}
          placeholder="Όνομα νέου σχεδίου"
        />
        <button onClick={create} disabled={!name.trim()}>
          + Νέο σχέδιο
        </button>
      </div>
      {msg && (
        <button className="vl-status" role="status" onClick={() => say("")}>
          {msg}　×
        </button>
      )}
      {!id && (
        <section>
          <header>Η βίλα σου</header>
          <p>
            Δώσε όνομα στο σχέδιο για να ετοιμάσεις σκηνές και πάσα πριν από την
            παρτίδα.
          </p>
        </section>
      )}
      {v && v.id === id && (
        <>
          <div className="vl-row">
            <select
              aria-label="Παρτίδα"
              value={v.game.id || ""}
              disabled={busy}
              onChange={(e) => {
                if (
                  !v.game.id ||
                  confirm(
                    "Η αλλαγή σταματά τη μετάδοση και αποσυνδέει τις παίκτριες από τα πάσα. Συνέχεια;",
                  )
                )
                  send({ type: "link", session: e.target.value });
              }}
            >
              <option value="">Χωρίς παρτίδα</option>
              {sessions.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.state?.rehearsal ? "Πρόβα" : "Παρτίδα"} · {x.sessionCode} ·{" "}
                  {x.state?.players?.length} παίκτριες
                </option>
              ))}
            </select>
            <button onClick={() => load().catch((e) => say(e.message))}>
              Ανανέωση
            </button>
            {v.game.id && (
              <a
                href={"/tv?code=" + encodeURIComponent(v.game.code)}
                target="_blank"
                rel="noreferrer"
              >
                Άνοιγμα TV ↗
              </a>
            )}
          </div>
          <nav>
            {["Σκηνοθεσία", "VIP & δωμάτια", "Κυνήγι QR", "Μυστήριο & AI","Black Hotel · 3D","Living Villa"].map(
              (title, i) => (
                <button
                  key={title}
                  className={tab === i ? "chosen" : ""}
                  onClick={() => {
                    T(i);
                    say("");
                  }}
                >
                  {title}
                </button>
              ),
            )}
          </nav>
          <div key={id}>
            {[Desk, Guests, Hunt, Story,HotelDesk,Living].map((Part, i) => (
              <div key={i} hidden={i !== tab}>
                <Part v={v} send={send} say={say} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
