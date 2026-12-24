import { Living, Agenda } from "../v16/LivingViews";
import { simulate } from "../v16/tester";
import React, { useEffect, useState } from "react";
import { appApi } from "@/api/apiClient";
import { useAssets } from "@/components/admin2/StudioChecks";
import { networkDrill } from "@/lib/rehearsalNetwork";
import { factoryAction, publicFactory, results } from "@/factory/engine";
import { Board, Director } from "@/factory/Show";
import { Review } from "@/factory/Admin";
import { HotelPass, HotelDesk } from "@/villa/Hotel";
import "@/villa/villa.css";
import { Tower } from "@/tower/Tower";
import { step, floors } from "@/tower/core";
import { Art151, prepare, frameIds } from "./art";
import { adminSubjects, idsFor } from "./catalog";
import {
  example,
  guests,
  pass,
  visit,
  stays,
  startSim,
  nextSim,
  completed,
  presets,
} from "./practice";
import "./lab.css";
const savedKey = "dot:practice151";
const label = (s) =>
  s.type === "hotel"
    ? stays[s.stage]
    : s.tower
      ? "Πύργος · " + s.tower.phase + " · " + s.tower.ride
      : s.f?.status === "final"
        ? "Φινάλε"
        : s.f?.game.cards[s.f.index]?.title;
const screens = {
  all: "Multi-View",
  tv: "TV 1",
  tv2: "TV 2",
  tv3: "TV 3",
  host: "Tablet",
  phone: "Κινητό",
};
function reportFile(log, entries) {
  const body =
    log.join("\n") +
    "\n\n" +
    entries
      .map((e) => e.status + " · " + e.filename + " · " + e.label)
      .join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + body], { type: "text/plain;charset=utf-8" }),
  );
  a.download = "REHEARSAL-15.1.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function Audit({ entries = [], files = [], log = [], error }) {
  const all = entries.filter((e) => e.kind === "image"),
    urls = new Set(files.map((x) => x.url));
  const rows = all.map((x) =>
    x.url?.startsWith("/media/") && !urls.has(x.url.split("?")[0])
      ? { ...x, status: "broken" }
      : x,
  );
  return (
    <details>
      <summary>Έλεγχος φωτογραφιών · αναφορά</summary>
      {error ? (
        "Αποτυχία φόρτωσης βιβλιοθήκης"
      ) : !all.length ? (
        "Φόρτωση…"
      ) : (
        <>
          {["Όλες", "Παλαιότερες", "15.1", "Δημιουργίες"].map((l, i) => {
            const items = rows.filter(
              (x) =>
                i === 0 ||
                (i === 1
                  ? !x.group?.startsWith("xp_")
                  : i === 2
                    ? x.group?.startsWith("xp_") && x.group !== "xp_custom"
                    : x.group === "xp_custom"),
            );
            return (
              <p key={l}>
                {l} · {items.length} θέσεις ·{" "}
                {items.filter((x) => !x.url).length} κενές ·{" "}
                {items.filter((x) => x.status === "broken").length} χαμένες
                συνδέσεις
              </p>
            );
          })}
          <button onClick={() => reportFile(log, rows)}>
            Λήψη αναφοράς TXT
          </button>
        </>
      )}
    </details>
  );
}
function Seat({ title, children }) {
  return (
    <article className="lab-seat">
      <header>{title}</header>
      {children}
    </article>
  );
}
export default function Lab({ initial = {}, close }) {
  const assets = useAssets();
  const [checking, checkingNow] = useState(false),
    [villaOpen, openVilla] = useState(initial.kind === "living");
  const [library, L] = useState([]),
    [kind, K] = useState(
      initial.game?.kind ||
        (initial.kind === "living" ? "hotel" : initial.kind) ||
        "hotel",
    ),
    [g, G] = useState(initial.game || null),
    [s, S] = useState(null),
    [ps, P] = useState(() => guests()),
    [undo, U] = useState([]),
    [log, R] = useState([]),
    [auto, A] = useState(false),
    [seconds, D] = useState(3),
    [duration, H] = useState(48),
    [audio, M] = useState(false),
    [screen, V] = useState("all"),
    [who, W] = useState("sim0"),
    [offline, O] = useState(""),
    [msg, E] = useState(""),
    [art, I] = useState(initial.art || ""),
    [result, B] = useState("win"),
    [rev, reset] = useState(0);
  const note = (m) =>
    R((old) =>
      [new Date().toLocaleTimeString("el-GR") + " · " + m, ...old].slice(
        0,
        200,
      ),
    );
  const games = initial.game
    ? [initial.game, ...library.filter((x) => x.id !== initial.game.id)]
    : library;
  const hotel = ["hotel", "map", "gold"].includes(kind),
    tower = ["parallel", "floor", "roulette", "collapse"].includes(kind);
  const choices = hotel
    ? stays
    : kind === "parallel" || kind === "roulette" || kind === "collapse"
      ? Object.values(floors).map((x) => x.name)
      : (g?.cards || []).map((c, i) => "#" + (i + 1) + " " + c.title);
  function change(next, reason, clear = false) {
    if (clear) U([]);
    else if (s)
      U((old) => [{ snapshot: s, at: Date.now() }, ...old].slice(0, 30));
    S(next);
    E("");
    note(reason + " · " + label(next));
    if (completed(next)) A(false);
  }
  function attempt(fn) {
    try {
      fn();
      return true;
    } catch (e) {
      E(e.message);
      note("Σφάλμα · " + e.message);
      A(false);
      return false;
    }
  }
  function launch(k, game, index = 0, fresh = true, dur = duration) {
    A(false);
    O("");
    reset((x) => x + 1);
    attempt(() => {
      const draft = game || example(k);
      const roster = guests(
        k === "parallel"
          ? 4
          : Math.min(
              100,
              Math.max(draft.min || 1, Math.min(3, draft.max || 3)),
            ),
      );
      const selected = prepare(draft);
      const next = startSim(k, roster, selected, index, dur, initial.rooms);
      K(k);
      G(draft);
      P(roster);
      if (!roster.some((x) => x.id === who)) W(roster[0].id);
      change(next, "Μετάβαση", fresh);
    });
  }
  useEffect(() => {
    let live = true;
    appApi.entities.AppSetting.filter(
      { key: "admin_factory_v15" },
      { limit: 1 },
    )
      .then((r) => {
        if (live) L(r.items[0]?.value || []);
      })
      .catch((e) => {
        if (live) E(e.message);
      });
    let game = initial.game;
    if (
      !game &&
      initial.art &&
      ["game", "scratch", "voice", "casting", "review"].includes(kind)
    ) {
      game = example(kind);
      game.cards[0].art = [initial.art];
    }
    launch(
      kind,
      game,
      initial.index ?? (kind === "gold" ? 4 : kind === "map" ? 1 : 0),
    );
    return () => {
      live = false;
    };
  }, []);
  const next = () =>
    attempt(() => change(nextSim(s, ps, result), "Βήμα · " + results[result]));
  useEffect(() => {
    if (!s || !auto || completed(s)) return;
    const timer = setTimeout(next, seconds * 1000);
    return () => clearTimeout(timer);
  }, [s, seconds, auto, result]);
  function send(a, id) {
    if (offline && offline === id) return false;
    return attempt(() => {
      if (s.f) {
        if (a.type === "stop") {
          launch(kind, g);
          return;
        }
        const f = factoryAction(s.f, { ...a, seq: s.f.seq }, ps, id);
        change({ ...s, f }, a.type);
      } else if (s.tower) {
        const t = step(s.tower, a.towerCmd, Date.now(), Math.random, id);
        if (t === s.tower)
          throw Error("Η ενέργεια δεν ισχύει σε αυτό το βήμα.");
        change({ ...s, tower: t }, a.towerCmd.type);
      } else change(visit(s, a, id), a.type);
    });
  }
  function save() {
    attempt(() => {
      localStorage.setItem(
        savedKey,
        JSON.stringify({ s, g, kind, ps, log, duration, who, at: Date.now() }),
      );
      E("Η πρόβα αποθηκεύτηκε σε αυτόν τον browser.");
    });
  }
  function restore(state, elapsed) {
    const copy = structuredClone(state);
    if (copy.f?.end) copy.f.end += elapsed;
    if (copy.tower?.until) copy.tower.until += elapsed;
    for (const lane of copy.tower?.lanes || [])
      if (lane.until) lane.until += elapsed;
    S(copy);
    A(false);
    O("");
    reset((x) => x + 1);
  }
  function resume() {
    attempt(() => {
      const x = JSON.parse(localStorage.getItem(savedKey));
      if (!x) throw Error("Δεν υπάρχει αποθηκευμένη πρόβα.");
      restore(x.s, Date.now() - x.at);
      G(x.g);
      K(x.kind);
      P(x.ps);
      R(x.log);
      H(x.duration);
      W(x.who);
      U([]);
      I("");
      E("Συνέχεια από την αποθηκευμένη πρόβα.");
    });
  }
  const drill = () =>
    attempt(() => {
      const tests = networkDrill();
      for (const [title, ok] of tests) note((ok ? "✓ " : "✗ ") + title);
      E(
        "Τοπική προσομοίωση δικτύου · " +
          tests.filter((x) => x[1]).length +
          "/" +
          tests.length,
      );
    });
  const show = (k) => screen === "all" || screen === k;
  function draw(view, p) {
    const id = p?.id,
      phone = view === "phone",
      host = view === "host";
    if (phone && offline === id) return <p>Εκτός σύνδεσης</p>;
    if (s.tower) {
      if (view === "tv3")
        return (
          <p>
            Κάμερες και στιγμές · δεν υπάρχει ζωντανή κάμερα στην ιδιωτική
            πρόβα.
          </p>
        );
      return (
        <div className="bt-preview">
          <Tower
            state={{ players: ps, rehearsal: true, tower: s.tower }}
            me={id}
            screen={view === "tv2" ? "map" : view}
            silent={view !== "tv" || !audio}
            practice
            update={(a) => send(a, id)}
          />
        </div>
      );
    }
    if (s.f) {
      if (host)
        return (
          <>
            <Director players={ps} f={s.f} send={send} />
            {s.f.history.length > 0 && (
              <Review f={s.f} players={ps} send={send} />
            )}
          </>
        );
      return (
        <Board
          players={ps}
          f={publicFactory(s.f, id)}
          screen={view}
          me={id}
          send={send}
          silent={view !== "tv" || !audio}
        />
      );
    }
    if (host)
      return (
        <div className="villa">
          <details
            open={villaOpen}
            onToggle={(e) => openVilla(e.currentTarget.open)}
          >
            <summary>Living Villa · δοκιμαστικές κρατήσεις</summary>
            <Living v={{ doc: s }} send={(a) => send(a)} />
          </details>
          <HotelDesk v={{ doc: s, game: {} }} send={(a) => send(a)} practice />
        </div>
      );
    if (phone) {
      const v = pass(
        s,
        s.guests.find((x) => x.id === id),
      );
      return (
        <div className="villa">
          <Agenda v={v} send={(type, args) => send({ type, ...args }, id)} />
          {v.hotel ? (
            <HotelPass
              v={v}
              send={(type, args) => send({ type, ...args }, id)}
            />
          ) : (
            <p>{p.name} · Αναμονή εισόδου</p>
          )}
          <h3>Χρηματοκιβώτιο</h3>
          {v.items.map((x) => (
            <p key={x.id}>{x.text}</p>
          ))}
        </div>
      );
    }
    return (
      <>
        <small>Δείγμα σκηνής · ιδιωτική προβολή</small>
        <Art151
          wide
          empty
          id={
            art && /^exp_(gold|map|hotel)_/.test(art)
              ? art
              : kind === "map"
                ? s.rooms[0]?.art || "exp_map_01"
                : undefined
          }
          group={s.stage === 4 || s.stage === 5 ? "gold" : "hotel"}
          n={[3, 4, 15, 21, 3, 5, 16, 18, 20, 25][s.stage]}
        />
        <h2>{stays[s.stage]}</h2>
      </>
    );
  }
  const list = subjectList(g);
  const blanks =
    s?.f?.game.kind === "connection"
      ? frameIds(s.f.game.cards[s.f.index], false, 0).flatMap((url, j) =>
          url ? [] : [j + 1],
        )
      : [];
  return (
    <div className="gx lab151">
      <header>
        ΠΡΟΒΑ 16.0 · Ιδιωτική προβολή{" "}
        {close && <button onClick={close}>← Όλες οι πρόβες</button>}
      </header>
      <div>
        <button
          onClick={() => {
            I("");
            launch("hotel", null, 1);
            openVilla(true);
            V("all");
          }}
        >
          Living Villa
        </button>
        {Object.entries(presets).map(([k, name]) => (
          <button
            key={k}
            aria-pressed={kind === k && g?.id === "demo_" + k}
            onClick={() => {
              I("");
              launch(k, null, k === "gold" ? 4 : k === "map" ? 1 : 0);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="gx-row">
        <label>
          Δημιουργίες & όροφοι
          <select
            value={games.some((x) => x.id === g?.id) ? g.id : ""}
            onChange={(e) => {
              const x = games.find((x) => x.id === e.target.value);
              I("");
              launch(x.kind, x);
            }}
          >
            <option value="" disabled>
              Επιλογή από βιβλιοθήκη
            </option>
            {games.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Άμεση μετάβαση
          <select
            key={kind + g?.id + rev}
            value=""
            onChange={(e) => launch(kind, g, +e.target.value, false)}
          >
            <option value="" disabled>
              Κάρτα ή σκηνή
            </option>
            {choices.map((x, i) => (
              <option key={i} value={i}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <label>
          Συσκευή
          <select value={screen} onChange={(e) => V(e.target.value)}>
            {Object.entries(screens).map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Παίκτρια
          <select value={who} onChange={(e) => W(e.target.value)}>
            {ps.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {hotel &&
        [48, 72].map((n) => (
          <button
            key={n}
            aria-pressed={n === duration}
            onClick={() => {
              H(n);
              launch(kind, g, 0, true, n);
            }}
          >
            {n}h
          </button>
        ))}
      {!hotel && (
        <select
          aria-label="Αποτέλεσμα"
          value={result}
          onChange={(e) => B(e.target.value)}
        >
          {Object.entries(results).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      )}
      <section className="labbar">
        <button
          disabled={!undo.length}
          onClick={() => {
            restore(undo[0].snapshot, Date.now() - undo[0].at);
            E("");
            U(undo.slice(1));
            note("Επιστροφή");
          }}
        >
          ← Πίσω
        </button>
        <button
          disabled={!s || completed(s)}
          onClick={() => {
            A(false);
            next();
          }}
        >
          Επόμενο →
        </button>
        <button
          className="gold"
          disabled={!s || completed(s)}
          onClick={() => A(!auto)}
        >
          {auto ? "Παύση αυτοματισμού" : "Ρομπο-παίκτριες ▶"}
        </button>
        <select
          aria-label="Ταχύτητα"
          value={seconds}
          onChange={(e) => D(+e.target.value)}
        >
          {[1, 3, 6, 12].map((x) => (
            <option key={x} value={x}>
              {x}″ / βήμα
            </option>
          ))}
        </select>
        <button onClick={() => launch(kind, g)}>Από την αρχή</button>
        <button disabled={!s} onClick={save}>
          Αποθήκευση πρόβας
        </button>
        <button onClick={resume}>Συνέχεια αποθηκευμένης</button>
        <button onClick={() => M(!audio)}>
          {audio ? "Σίγαση" : "Ήχος TV 1"}
        </button>
        <button
          onClick={() => {
            O(offline ? "" : who);
            note(offline ? "Επανασύνδεση" : "Προσομοίωση αποσύνδεσης · " + who);
          }}
        >
          {offline ? "Επανασύνδεση" : "Αποσύνδεση κινητού"}
        </button>
        <button
          disabled={checking}
          onClick={async () => {
            checkingNow(true);
            A(false);
            try {
              const { rehearse } = await import("../v16/rehearse.js");
              const checks = await rehearse();
              for (const [text, ok] of checks) note((ok ? "✓ " : "✗ ") + text);
              E(
                "Προσομοίωση 16.0.1 · " +
                  checks.filter((x) => x[1]).length +
                  "/" +
                  checks.length +
                  " · Δες το ημερολόγιο",
              );
            } catch (e) {
              E(e.message);
              note(e.message);
            } finally {
              checkingNow(false);
            }
          }}
        >
          Ενιαίος έλεγχος 16.0.1
        </button>
        <button onClick={drill}>Έλεγχος δικτύου</button>
      </section>
      {msg && <p role="status">{msg}</p>}
      {blanks.length > 0 && (
        <p role="status">
          Γρίφος σε πρόβα · λείπουν οι εικόνες {blanks.join(", ")}. Για μετάδοση
          χρειάζονται και οι τέσσερις.
        </p>
      )}
      {s && (
        <h3>
          {label(s)} ·{" "}
          {completed(s)
            ? "Ολοκληρώθηκε"
            : auto
              ? "Αυτόματη ροή"
              : "Χειροκίνητη ροή"}
        </h3>
      )}
      <details open={!!initial.art}>
        <summary>Προεπισκόπηση φωτογραφίας και ήχου</summary>
        <select
          aria-label="Φωτογραφία"
          value={art}
          onChange={(e) => I(e.target.value)}
        >
          <option value="">Διάλεξε λήψη</option>
          {list.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label} · {x.title}
            </option>
          ))}
        </select>
        {art && (
          <div className="gx-grid">
            {[true, false].map((wide) => (
              <Seat
                key={String(wide)}
                title={wide ? "TV · 16:9" : "Κινητό και Tablet · 4:5"}
              >
                <Art151 id={art} wide={wide} empty exact />
              </Seat>
            ))}
          </div>
        )}
        <AudioTest files={assets.files || []} g={g} />
      </details>
      {s && g && (s.f || kind === "floor") && (
        <button
          onClick={async () => {
            E("Εκτέλεση…");
            try {
              E(await simulate(prepare(g)));
            } catch (e) {
              E(e.message);
            }
          }}
        >
          Automatic Game Tester · 200 παρτίδες
        </button>
      )}
      <Audit {...assets} log={log} />
      <details>
        <summary>Ημερολόγιο · {log.length}</summary>
        {log.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </details>
      {s && (
        <div className={screen === "all" ? "gx-grid" : ""} key={rev}>
          {["tv", "tv2", "tv3", "host"].filter(show).map((x) => (
            <Seat title={screens[x]} key={x}>
              {draw(x)}
            </Seat>
          ))}
          {show("phone") &&
            ps
              .filter((x) => screen === "all" || x.id === who)
              .map((p) => (
                <Seat key={p.id} title={"Κινητό · " + p.name}>
                  {draw("phone", p)}
                </Seat>
              ))}
        </div>
      )}
    </div>
  );
}
function subjectList(g) {
  return [
    ...adminSubjects,
    ...(g?.cards || []).flatMap((c, i) =>
      idsFor(g, c, i).map((id, j) => ({
        id,
        label: g.name,
        title: c.title + " · " + (j + 1),
      })),
    ),
  ];
}
function AudioTest({ files, g }) {
  const [url, set] = useState("");
  const choices = [
    g?.music,
    g?.effect,
    ...files
      .filter((x) => /\.(mp3|wav|m4a|ogg|aac)$/i.test(x.name))
      .map((x) => x.url),
  ];
  return (
    <>
      <select
        aria-label="Δοκιμή ήχου"
        value={url}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">Δοκιμή ήχου</option>
        {[...new Set(choices.filter(Boolean))].map((u) => (
          <option key={u} value={u}>
            {u.split("/").pop()}
          </option>
        ))}
      </select>
      {url && <audio src={url} controls autoPlay />}
    </>
  );
}
