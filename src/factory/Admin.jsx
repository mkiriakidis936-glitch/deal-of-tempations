import { preflight } from "../v16/archives";
import Workbench from "../v16/Workbench";
import {
  register,
  subjects,
  idsFor,
  clueIds,
  identify,
} from "@/experience/catalog";
import { solutions } from "@/experience/puzzles";
import { prepare, lookup, Art151 } from "@/experience/art";
import { applyMediaOverrides } from "@/data/brandArt";
import { patchOverrides } from "@/lib/media";
import { withSection } from "@/components/admin2/photoSlotsCore";
import React, { useEffect, useState } from "react";
import { appApi, request } from "@/api/apiClient";
import { uploadMedia } from "@/lib/media";
import {
  template,
  card,
  kinds,
  results,
  outputs,
  factoryAction,
  publicFactory,
  validate,
} from "./engine";
import { Board, Director, Photos } from "./Show";
import { Tower } from "@/tower/Tower";
import { initTower, step } from "@/tower/core";
const key = "admin_factory_v15";
const views = { tv: "TV 1", tv2: "TV 2", tv3: "TV 3", phone: "Κινητό" };
function Media({ value, set, audio, label }) {
  const [msg, M] = useState("");
  return (
    <label>
      {label}
      {value &&
        (audio ? (
          <audio src={value} controls />
        ) : (
          <img src={value} alt={label} />
        ))}
      <input
        type="file"
        accept={audio ? "audio/*" : "image/*"}
        onChange={async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            M("Μεταφόρτωση…");
            set((await uploadMedia(file)).url);
            M("");
          } catch (e) {
            M(e.message);
          }
        }}
      />
      {msg}
      {value && <button onClick={() => set("")}>Αφαίρεση</button>}
    </label>
  );
}
function Editor({ g, G }) {
  const floor = g.kind === "floor",
    cast = g.kind === "casting";
  function field(k, label, type = "text") {
    const props = {
      value: g[k],
      onChange: (e) =>
        G({ ...g, [k]: type === "number" ? +e.target.value : e.target.value }),
    };
    return (
      <label key={k}>
        {label}
        {type === "area" ? (
          <textarea {...props} />
        ) : type === "check" ? (
          <input
            type="checkbox"
            checked={g[k]}
            onChange={(e) => G({ ...g, [k]: e.target.checked })}
          />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  }
  function edit(i, values) {
    G((old) => ({
      ...old,
      cards: old.cards.map((c, j) =>
        i === j
          ? { ...c, ...(typeof values === "function" ? values(c) : values) }
          : c,
      ),
    }));
  }
  return (
    <>
      <section>
        <header>01　ΤΑΥΤΟΤΗΤΑ · {kinds[g.kind]}</header>
        {field("name", "Όνομα")}
        {field("description", "Περιγραφή")}
        {field("rules", "Κανόνες", "area")}
        <div className="gx-row">
          {field("min", "Ελάχιστες", "number")}
          {field("max", "Μέγιστες", "number")}
          {field(
            "act",
            floor ? "Διαδρομή εγκατάστασης · 0 όλες" : "Πράξη · 0 όλες",
            "number",
          )}
          {field("seconds", "Δευτερόλεπτα · 0 χωρίς όριο", "number")}
        </div>
        {field("roles", "Ρόλοι με κόμμα")}
        {!floor && field("teams", "Ομάδες με κόμμα")}
        {floor && (
          <>
            {field("label", "Σύμβολο ορόφου")}
            {field("currency", "Νόμισμα")}
            {field("autoRole", "Role Roulette στην άφιξη", "check")}
          </>
        )}
        {["game", "floor"].includes(g.kind) &&
          field("vote", "Ψηφοφορία κινητών", "check")}
        {cast ? (
          <p>
            Κάθε υποψήφια παίρνει τον μέσο βαθμό 1–10. Οι κάρτες εναλλάσσονται
            ανά δοκιμαστικό.
          </p>
        ) : (
          <div className="gx-row">
            {Object.entries(results).map(([k, v]) => field(k, v, "number"))}
          </div>
        )}
        {["voice", "connection", "scratch"].includes(g.kind) && (
          <p>
            Ατομικοί βαθμοί επιτυχίας / αποτυχίας. Η διοργανώτρια επιλέγει τη
            διαδρομή του συνόλου.
          </p>
        )}
      </section>
      <section>
        <header>02　ΚΑΡΤΕΣ · {g.cards.length}</header>
        {floor && (
          <p>
            Ο Πύργος κληρώνει έως τρεις κάρτες ανά στάση. Η τελευταία κάρτα
            χρησιμοποιείται και για το φινάλε.
          </p>
        )}
        {g.cards.map((c, i) => (
          <article key={i}>
            <header>
              #{i + 1} {c.title}
            </header>
            <label>
              Τίτλος
              <input
                value={c.title}
                onChange={(e) => edit(i, { title: e.target.value })}
              />
            </label>
            <label>
              Κείμενο
              <textarea
                value={c.text}
                onChange={(e) => edit(i, { text: e.target.value })}
              />
            </label>
            {["scratch", "connection"].includes(g.kind) && (
              <label>
                {g.kind === "scratch"
                  ? "Έπαθλα · ένα ανά γραμμή"
                  : "Κοινή απάντηση"}
                <textarea
                  value={c.answer}
                  onChange={(e) => edit(i, { answer: e.target.value })}
                />
              </label>
            )}
            {g.kind === "connection" ? (
              <label>
                Έτοιμος γρίφος από τις 120 θέσεις
                <select
                  value={c.puzzle || ""}
                  onChange={(e) => {
                    const n = +e.target.value;
                    edit(i, {
                      puzzle: n,
                      art: n ? clueIds(n) : [],
                      answer: n ? solutions[n - 1] : "",
                      title: n ? "Γρίφος " + n : "The Connection",
                      images: [],
                      tvImages: [],
                      mediaKey: template("game").id,
                    });
                  }}
                >
                  <option value="">Δικές μου φωτογραφίες</option>
                  {solutions.map((v, j) => (
                    <option value={j + 1} key={j}>
                      {j + 1} · {v}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Θέμα βιβλιοθήκης (αν δεν έχει δοθεί δικό σου αρχείο)
                <select
                  value={c.art?.[0] || ""}
                  onChange={(e) => edit(i, { art: [e.target.value] })}
                >
                  <option value="">Αυτόματο</option>
                  {subjects
                    .filter((x) => x.group !== "connection")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} · {s.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {idsFor(g, c, i).map((id, j) => (
              <div className="gx-row" key={id}>
                {["images", "tvImages"].map((k) => {
                  const tv = k === "tvImages",
                    filename = id + (tv ? "_tv" : "");
                  return (
                    <Media
                      key={k}
                      label={
                        (tv ? "TV " : "Κινητό & Tablet ") +
                        (j + 1) +
                        " · " +
                        filename +
                        ".jpg"
                      }
                      value={
                        Object.hasOwn(c.dirty || {}, filename)
                          ? c[k]?.[j]
                          : lookup(id, tv, 0, c[k]?.[j], true).url ||
                            lookup(c.art?.[j], tv, 0, "", true).url
                      }
                      set={(url) =>
                        edit(i, (prev) => {
                          const images = [...(prev[k] || [])];
                          images[j] = url;
                          return {
                            [k]: images,
                            dirty: { ...prev.dirty, [filename]: url },
                          };
                        })
                      }
                    />
                  );
                })}
              </div>
            ))}
            {!floor && !cast && (
              <div className="gx-row">
                {Object.entries(results).map(([k, label]) => (
                  <label key={k}>
                    {label} →
                    <select
                      value={c[k]}
                      onChange={(e) => edit(i, { [k]: e.target.value })}
                    >
                      <option value="next">Επόμενη</option>
                      <option value="end">Φινάλε</option>
                      {g.cards.map((x, j) => (
                        <option key={j} value={j}>
                          #{j + 1} {x.title}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
            {g.cards.length > 1 && (
              <button
                onClick={() =>
                  G({
                    ...g,
                    cards: g.cards
                      .filter((_, j) => i !== j)
                      .map((x) => {
                        x = { ...x };
                        if (x.rule) {
                          x.rule = { ...x.rule };
                          for (const k of ["then", "else"]) {
                            if (+x.rule[k] === i) x.rule[k] = "next";
                            else if (+x.rule[k] > i)
                              x.rule[k] = String(+x.rule[k] - 1);
                          }
                        }
                        for (const k in results) {
                          if (+x[k] === i) x[k] = "next";
                          else if (+x[k] > i) x[k] = String(+x[k] - 1);
                        }
                        return x;
                      }),
                  })
                }
              >
                Αφαίρεση κάρτας
              </button>
            )}
          </article>
        ))}
        <button onClick={() => G({ ...g, cards: [...g.cards, card()] })}>
          ＋ Κάρτα
        </button>
      </section>
      <section>
        <header>03　ΕΙΚΟΝΑ ΚΑΙ ΗΧΟΣ</header>
        {floor ? (
          <p>
            TV 1 · Κάρτες　TV 2 · Χάρτης　TV 3 · Κάμερες　Κινητό · Ρόλοι και
            κάρτες
          </p>
        ) : (
          <div className="gx-row">
            {Object.entries(views).map(([k, v]) => (
              <label key={k}>
                {v}
                <select
                  value={g[k]}
                  onChange={(e) => G({ ...g, [k]: e.target.value })}
                >
                  {Object.entries(outputs).map(([a, b]) => (
                    <option key={a} value={a}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        <div className="gx-row">
          {["music", "effect"].map((k) => (
            <Media
              key={k}
              label={k === "music" ? "Μουσική" : "Εφέ κάρτας"}
              audio
              value={g[k]}
              set={(url) => G((old) => ({ ...old, [k]: url }))}
            />
          ))}
        </div>
      </section>
    </>
  );
}
function Jury({ players, jury, J }) {
  return (
    <article>
      <header>Επιτροπή · χωρίς επιλογή ψηφίζουν οι υπόλοιπες</header>
      {players.map((p) => (
        <button
          key={p.id}
          aria-pressed={jury.includes(p.id)}
          onClick={() =>
            J(
              jury.includes(p.id)
                ? jury.filter((x) => x !== p.id)
                : [...jury, p.id],
            )
          }
        >
          {p.name}
        </button>
      ))}
    </article>
  );
}
function Practice({ g }) {
  const [n, N] = useState(Math.max(g.min, Math.min(3, g.max))),
    [f, F] = useState(null),
    [t, T] = useState(null),
    [me, M] = useState("test0"),
    [jury, J] = useState([]),
    [msg, E] = useState(""),
    [audio, A] = useState(false);
  const players = Array.from({ length: Math.min(100, n) }, (_, i) => ({
    id: "test" + i,
    name: ["Μαρία", "Άννα", "Ελένη"][i] || "Δοκιμή " + (i + 1),
  }));
  function send(a, id) {
    E("");
    try {
      const x = factoryAction(
        a.type === "start" ? null : f,
        { ...a, seq: a.type === "start" ? 0 : f.seq },
        players,
        id,
      );
      F(x);
      return true;
    } catch (e) {
      E(e.message);
      return false;
    }
  }
  function start() {
    E("");
    try {
      validate(g, n);
      if (g.kind !== "floor") return send({ type: "start", game: g, jury });
      const base = step(initTower(players), {
        type: "install",
        game: g,
        seq: 0,
      });
      T(step(base, { type: "draw", dest: "x_" + g.id, seq: base.seq }));
    } catch (e) {
      E(e.message);
    }
  }
  const state = { players, tower: t, rehearsal: true };
  function update({ towerCmd }, { playerId } = {}) {
    T((old) => step(old, towerCmd, Date.now(), Math.random, playerId));
  }
  return (
    <section>
      <header>ΠΡΟΒΑ · Ιδιωτική προβολή</header>
      <label>
        Δοκιμαστικές παίκτριες
        <input
          type="number"
          min="1"
          max="100"
          value={n}
          onChange={(e) => {
            N(Math.max(1, Math.min(100, +e.target.value)));
            F(null);
            T(null);
            M("test0");
            J([]);
          }}
        />
      </label>
      {g.kind === "casting" && <Jury {...{ players, jury, J }} />}
      <button className="gold" onClick={start}>
        {f || t ? "Επανεκκίνηση" : "Έναρξη πρόβας"}
      </button>
      <button onClick={() => A(!audio)}>
        {audio ? "Σίγαση" : "Δοκιμή ήχου"}
      </button>
      <select
        aria-label="Δοκιμαστικό κινητό"
        value={me}
        onChange={(e) => M(e.target.value)}
      >
        {players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <p role="alert">{msg}</p>
      {t && (
        <>
          <Tower screen="host" state={state} update={update} practice silent />
          <div className="gx-grid">
            {["tv", "map", "phone"].map((screen) => (
              <div key={screen} className="bt-preview">
                <Tower
                  {...{ screen, state, update }}
                  me={screen === "phone" ? me : undefined}
                  silent={!audio}
                  practice
                />
              </div>
            ))}
          </div>
        </>
      )}
      {f?.status && (
        <>
          <Director {...{ f, send, players }} />
          <div className="gx-grid">
            {Object.entries(views).map(([screen, label]) => (
              <article key={screen}>
                <header>{label}</header>
                <Board
                  f={publicFactory(f, screen === "phone" ? me : null)}
                  {...{ players, screen, send }}
                  silent={screen !== "tv" || !audio}
                  me={screen === "phone" ? me : null}
                />
              </article>
            ))}
          </div>
        </>
      )}
      {f && <Review {...{ f, players, send }} />}
    </section>
  );
}
export function Review({ f, players, send }) {
  const name = (id) => players.find((p) => p.id === id)?.name || id;
  return (
    <section>
      <Art151 group="var" n={3} />
      <header>VAR ROOM · Ιστορικό Factory</header>
      {!f?.history.length && (
        <p>Εδώ θα εμφανιστούν οι ολοκληρωμένες δοκιμασίες.</p>
      )}
      {f?.history.map((x) => (
        <details key={x.seq}>
          <summary>
            {new Date(x.at).toLocaleTimeString("el-GR")} · {x.game} / {x.title}{" "}
            · {name(x.subject)}
          </summary>
          <p>
            {x.text}　{results[x.outcome]}　{x.solution}
          </p>
          <Photos images={x.images} />
          {Object.entries(x.answers).map(([id, v]) => (
            <p key={id}>
              {name(id)} · {typeof v === "object" ? v.text : String(v)}
            </p>
          ))}
          {Object.entries(x.points).map(([id, before]) => (
            <form
              key={id + ":" + before}
              onSubmit={(e) => {
                e.preventDefault();
                const inputs = e.currentTarget.elements;
                send({
                  type: "review",
                  round: x.seq,
                  id,
                  before,
                  points: +inputs.points.value,
                  reason: inputs.reason.value,
                });
              }}
            >
              <label>
                {name(id)} · Αρχικά {x.original[id]} →{" "}
                <input
                  type="number"
                  name="points"
                  required
                  defaultValue={before}
                />
              </label>
              <input placeholder="Αιτιολογία" name="reason" required />
              <button>Διόρθωση βαθμών</button>
            </form>
          ))}
          {x.reviews.map((v, i) => (
            <p key={i}>
              {name(v.id)} · {v.before} → {v.after} · {v.reason}
            </p>
          ))}
        </details>
      ))}
    </section>
  );
}
function Archive({ session, send }) {
  const [list, L] = useState([]),
    [error, E] = useState("");
  useEffect(() => {
    if (session?.sessionCode)
      request("GET", "/api/rewind/" + encodeURIComponent(session.sessionCode))
        .then((x) => L(x.items))
        .catch((e) => E(e.message));
  }, [session?.sessionCode]);
  const s = session?.state;
  return (
    <section>
      <header>VAR · Στιγμιότυπα παρτίδας</header>
      {error}
      {s && (
        <>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const inputs = e.currentTarget.elements;
              await send({
                type: "verdict",
                topic: inputs.topic.value,
                reason: inputs.verdict.value,
              });
            }}
          >
            <input
              placeholder="Αμφισβητούμενη δοκιμασία"
              name="topic"
              required
            />
            <textarea
              placeholder="Απόφαση διοργανώτριας"
              name="verdict"
              required
            />
            <button>Καταγραφή απόφασης</button>
          </form>
          {s.factory?.verdicts?.map((x) => (
            <p key={x.at}>
              {new Date(x.at).toLocaleTimeString("el-GR")} · {x.topic} →{" "}
              {x.reason}
            </p>
          ))}
        </>
      )}
      <Photos images={(s?.keptMoments || []).map((x) => x.url)} />
      {s?.tower?.log.map((x, i) => (
        <p key={i}>
          {new Date(x.at).toLocaleTimeString("el-GR")} · {x.text}
        </p>
      ))}
      {list.map((x) => (
        <details key={x.id}>
          <summary>
            {new Date(x.created).toLocaleString("el-GR")} · {x.kind}
          </summary>
          {Object.entries(x.summary || {}).map(([k, v]) => (
            <p key={k}>
              {k} · {typeof v === "object" ? JSON.stringify(v) : String(v)}
            </p>
          ))}
        </details>
      ))}
    </section>
  );
}
export default function Factory({ session: real, expansions = false }) {
  const [testId, pick] = useState(""),
    [tests, setTests] = useState([]),
    [trial, Trial] = useState(null);
  const session = testId ? (trial?.id === testId ? trial : null) : real;
  useEffect(() => {
    let alive = true;
    appApi.entities.GameSession.filter(
      {},
      { sort: "-created_date", limit: 100 },
    )
      .then(({ items }) => {
        if (alive) setTests(items.filter((r) => r.state?.rehearsal));
      })
      .catch((e) => {
        if (alive) E(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!testId) return;
    let alive = true;
    function accept(row) {
      if (!alive || row.id !== testId || !row.state?.rehearsal) return;
      Trial((old) =>
        old?.id === testId &&
        Date.parse(old.updated_date) > Date.parse(row.updated_date)
          ? old
          : row,
      );
    }
    function read() {
      appApi.entities.GameSession.get(testId)
        .then(accept)
        .catch((e) => {
          if (alive) {
            Trial(null);
            E(e.message);
          }
        });
    }
    read();
    const off = appApi.entities.GameSession.subscribe((e) => {
      if (e.type === "resync") read();
      else if (e.id === testId) {
        if (e.type === "delete") Trial(null);
        else if (e.data) accept(e.data);
      }
    });
    return () => {
      alive = false;
      off();
    };
  }, [testId]);

  const [g, G] = useState(() => template("casting")),
    [tab, T] = useState(location.hash === "#practice" ? 1 : 0),
    [library, L] = useState([]),
    [msg, E] = useState(""),
    [busy, B] = useState(false),
    [jury, J] = useState([]);
  const state = session?.state,
    f = state?.factory,
    players = state?.players || [];
  const api = appApi.entities.AppSetting;
  async function load() {
    const { items } = await api.filter({ key }, { limit: 1 });
    L(items[0]?.value || []);
    return items[0];
  }
  useEffect(() => {
    load().catch((e) => E(e.message));
  }, []);
  useEffect(() => J([]), [session?.id]);
  async function perform(fn) {
    if (busy) return;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  function save() {
    return perform(async () => {
      const draft = identify(g);
      const changes = Object.assign({}, ...draft.cards.map((c) => c.dirty));
      const clean = {
        ...draft,
        cards: draft.cards.map(({ dirty, ...c }) => c),
      };
      if (
        clean.kind !== "connection" ||
        clean.cards.every((c) => c.images.filter(Boolean).length === 4)
      )
        validate(prepare(draft));
      const rec = await load(),
        value = [clean, ...(rec?.value || []).filter((x) => x.id !== g.id)];
      if (rec) await api.update(rec.id, { value });
      else await api.create({ key, value });
      const ov = await patchOverrides((cur) => {
        let next = register(cur, value);
        for (const [id, url] of Object.entries(changes))
          next = withSection(next, id, url);
        return next;
      });
      applyMediaOverrides(ov);
      G(clean);
      L(value);
      E(
        clean.kind === "connection" &&
          prepare(clean).cards.some((c) => c.images.filter(Boolean).length < 4)
          ? "Αποθηκεύτηκε ως πρόχειρο. Συμπλήρωσε τις τέσσερις φωτογραφίες για μετάδοση."
          : "Αποθηκεύτηκε στη βιβλιοθήκη.",
      );
    });
  }
  function send(a) {
    return perform(async () => {
      if (!session || (testId && !session.state?.rehearsal))
        throw Error("Δεν υπάρχει επιλεγμένη παρτίδα.");
      if (a.game?.disabled) throw Error("Ενεργοποίησε πρώτα το πακέτο.");
      if (a.game) {
        const { previous, ...active } = a.game;
        a = { ...a, game: prepare(active) };
      }
      const tower = a.type === "install";
      const patch = tower
        ? { towerCmd: { ...a, seq: state.tower.seq } }
        : { factoryCmd: { ...a, seq: f?.seq || 0 } };
      const row = await appApi.entities.GameSession.update(session.id, {
        statePatch: patch,
      });
      if (tower && row.state.tower.seq === state.tower.seq)
        throw Error("Εγκατάσταση μόνο στην αναμονή του ασανσέρ.");
      E(
        tower
          ? "Ο όροφος προστέθηκε στη συγκεκριμένη παρτίδα."
          : "Η αλλαγή καταχωρίστηκε.",
      );
    });
  }
  async function commit(game, old, action) {
    const rec = await load(),
      items = rec?.value || [],
      id = Array.isArray(game) ? game[0].id : game?.id || old.id;
    const current = items.find((x) => x.id === id);
    const stable = (v) =>
      JSON.stringify(v, (_, x) =>
        x && typeof x === "object" && !Array.isArray(x)
          ? Object.fromEntries(
              Object.keys(x)
                .sort()
                .map((k) => [k, x[k]]),
            )
          : x,
      );
    const batch = Array.isArray(game) ? game : null;
    if (batch) {
      const issues = preflight(batch, items);
      if (issues.length) throw Error(issues.join(" · "));
      if (stable(items) !== stable(library))
        throw Error("Η βιβλιοθήκη άλλαξε, ξαναδοκίμασε.");
    }
    if (!batch && stable(current) !== stable(old))
      throw Error("Η βιβλιοθήκη άλλαξε, ξαναδοκίμασε.");
    let next = game;
    const additions = batch?.map((x) => {
      const prev = items.find((v) => v.id === x.id);
      return {
        ...x,
        installed: true,
        disabled: true,
        previous: prev ? { ...prev, previous: null } : null,
      };
    });
    if (batch) next = additions[0];
    else if (action === "install") {
      if (old && !old.installed)
        throw Error(
          "Σύγκρουση με τοπική δημιουργία. Κάνε Αντίγραφο πριν την εξαγωγή.",
        );
      next = {
        ...game,
        installed: true,
        disabled: true,
        previous: old ? { ...old, previous: null } : null,
      };
    }
    const value = items.filter((x) =>
      batch ? !batch.some((y) => y.id === x.id) : x.id !== id,
    );
    if (batch) value.unshift(...additions);
    else if (next) value.unshift(next);
    if (action === "remove" || action === "restore") {
      const issues = preflight([], value);
      if (issues.length) throw Error(issues.join(" · "));
    }
    if (rec) await api.update(rec.id, { value });
    else await api.create({ key, value });
    const ov = await patchOverrides((cur) => {
      let media = register(cur, value);
      if (next && action !== "toggle")
        for (const entry of additions || [next])
          entry.cards.forEach((c, i) =>
            idsFor(entry, c, i).forEach((key, j) => {
              media = withSection(
                withSection(media, key, c.images[j] || ""),
                key + "_tv",
                c.tvImages?.[j] || "",
              );
            }),
          );
      return media;
    });
    applyMediaOverrides(ov);
    L(value);
    if (batch) {
      const updated = additions.find((entry) => entry.id === g.id);
      if (updated) choose(updated);
    } else if (g.id === id) choose(next || template("casting"));
  }
  function choose(x) {
    G(identify(x));
    E("");
    J([]);
  }
  return (
    <main className="gx">
      <Art151
        group="factory"
        n={tab === 0 ? 1 : tab === 1 ? 3 : tab === 2 ? 4 : 2}
      />
      <header>
        ◆　THE GAME FACTORY　·　{session?.sessionCode || "Εκτός μετάδοσης"}
      </header>
      <h2>{g.name}</h2>
      <button
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent("dot-preview", {
              detail: { tab: "experience", game: g },
            }),
          )
        }
      >
        Προεπισκόπηση · Όλες οι οθόνες
      </button>
      <nav>
        {["Σχεδιασμός", "Πρόβα", "Μετάδοση", "VAR Room"].map((x, i) => (
          <button
            key={x}
            aria-pressed={tab === i}
            onClick={() => {
              T(i);
              E("");
            }}
          >
            {x}
          </button>
        ))}
      </nav>
      {tab >= 2 && (
        <label>
          Προορισμός
          <select value={testId} onChange={(e) => pick(e.target.value)}>
            <option value="">
              Ζωντανή παρτίδα · {real?.sessionCode || "καμία"}
            </option>
            {tests.map((row) => (
              <option key={row.id} value={row.id}>
                Πρόβα · {row.sessionCode} {row.state.tower ? "Black Tower" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <p role="status">{msg}</p>
      <fieldset disabled={busy}>
        {tab < 3 && (
          <section>
            <header>Βιβλιοθήκη</header>
            <select
              aria-label="Βιβλιοθήκη"
              value={library.some((x) => x.id === g.id) ? g.id : ""}
              onChange={(e) =>
                choose(library.find((x) => x.id === e.target.value))
              }
            >
              <option value="" disabled>
                Επιλογή αποθηκευμένου
              </option>
              {library
                .filter((x) => tab !== 2 || !x.disabled)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
            {tab === 0 && (
              <>
                <p>Δημιουργία από πρότυπο</p>
                {Object.entries(kinds).map(([k, v]) => (
                  <button key={k} onClick={() => choose(template(k))}>
                    ＋ {v}
                  </button>
                ))}
                <button
                  onClick={() =>
                    choose({
                      ...g,
                      id: template(g.kind).id,
                      installed: false,
                      disabled: false,
                      previous: null,
                      cards: g.cards.map(({ dirty, ...c }) => c),
                      name: g.name + " · αντίγραφο",
                    })
                  }
                >
                  Αντίγραφο
                </button>
                <button className="gold" onClick={save}>
                  Αποθήκευση
                </button>
              </>
            )}
          </section>
        )}
        {tab === 0 && (
          <>
            <Workbench
              expanded={expansions}
              key={"16" + g.id}
              {...{ g, G, library, commit, choose }}
            />
            <Editor key={g.id} {...{ g, G }} />
            <button className="gold" onClick={save}>
              Αποθήκευση
            </button>
            <button onClick={() => T(1)}>Προεπισκόπηση και πρόβα →</button>
          </>
        )}
        {tab === 1 && <Practice g={prepare(g)} key={g.id} />}
        {tab === 2 &&
          (!session ? (
            <p>Επίλεξε ενεργή παρτίδα στο «Απόψε».</p>
          ) : f?.status ? (
            <>
              <Director {...{ f, players, send }} />
              <Board {...{ f, players }} />
            </>
          ) : (
            <section>
              <header>
                {session.sessionCode} · {players.length} παίκτριες
              </header>
              {g.kind === "casting" && <Jury {...{ players, jury, J }} />}
              {g.kind === "floor" ? (
                <>
                  <p>
                    Στην αναμονή του ασανσέρ, πρόσθεσε τον όροφο στη
                    συγκεκριμένη παρτίδα. Η κλήρωση τον περιλαμβάνει αμέσως.
                  </p>
                  <button
                    disabled={state.tower?.phase !== "lobby"}
                    onClick={() => send({ type: "install", game: g })}
                  >
                    Προσθήκη στο Black Tower
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Ξεχωριστοί βαθμοί Factory. Τα χρονόμετρα της βασικής
                    παρτίδας συνεχίζουν. Επίλεξε διάλειμμα για τη μετάδοση.
                  </p>
                  <button
                    className="gold"
                    onClick={() => send({ type: "start", game: g, jury })}
                  >
                    ΜΕΤΑΔΟΣΗ · {g.name}
                  </button>
                </>
              )}
            </section>
          ))}
        {tab === 3 && (
          <>
            <Review {...{ f, players, send }} />
            <Archive key={session?.id} session={session} send={send} />
          </>
        )}
      </fieldset>
    </main>
  );
}
