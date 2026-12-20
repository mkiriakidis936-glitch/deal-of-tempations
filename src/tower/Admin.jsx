import React, { useState } from "react";
import {
  PhotoProvider,
  PhotoPair,
  PhotoMessage,
  usePhotos,
  sectionUrl,
} from "@/components/admin2/photoSlots";
import { appApi } from "@/api/apiClient";
import { generateSessionCode } from "@/lib/gameLogic";
import { patchOverrides } from "@/lib/media";
import { applyMediaOverrides } from "@/data/brandArt";
import {
  rehearsalCommand,
  initTower,
  step,
  slots,
  keys,
  floors,
  twists,
} from "./core";
import { guide } from "./guide";
import { Tower, cardOf } from "./Tower";
const players = ["Άννα", "Σοφία", "Μαρία"].map((name, i) => ({
  id: "trial" + i,
  name,
}));
function sample(s) {
  const t = initTower(players);
  t.at = Date.now();
  if (s.no) {
    Object.assign(t, {
      floor: s.floor,
      ride: 1,
      phase: s.no === 30 ? "final" : "card",
      index: 1,
      count: 3,
      cards: [s.id],
      used: [s.id],
      route: [s.floor],
    });
  } else {
    const k = s.id.slice(3);
    if (keys.includes(k))
      Object.assign(t, {
        floor: k,
        phase: "opening",
        ride: 1,
        route: [k],
        count: 2,
        index: 0,
      });
    if (twists[k]) return step(t, { type: "draw", seq: 0, force: k });
    if (k === "reception") Object.assign(t, { phase: "reception", ride: 6 });
  }
  return t;
}
function Edit({ s, refresh }) {
  const [title, T] = useState(cardOf(s.id).title),
    [text, D] = useState(cardOf(s.id).text),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  async function save(reset) {
    B(true);
    try {
      const ov = await patchOverrides((o) => {
        const custom = { ...o.towerText };
        if (reset) delete custom[s.id];
        else custom[s.id] = { title: title.trim(), text: text.trim() };
        return { ...o, towerText: custom };
      });
      applyMediaOverrides(ov);
      await refresh();
      if (reset) {
        T(s.title);
        D(s.text);
      }
      M("Αποθηκεύτηκε.");
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="bt-edit">
      <label>
        Τίτλος
        <input value={title} onChange={(e) => T(e.target.value)} />
      </label>
      <label>
        Κείμενο κάρτας
        <textarea rows={5} value={text} onChange={(e) => D(e.target.value)} />
      </label>
      <div className="bt-tools">
        <button
          disabled={busy || !title.trim() || !text.trim()}
          onClick={() => save(false)}
        >
          Αποθήκευση
        </button>
        <button
          disabled={busy}
          onClick={() => {
            if (
              confirm("Επαναφορά της συγκεκριμένης κάρτας στο κείμενο του PDF;")
            )
              save(true);
          }}
        >
          Αρχικό PDF
        </button>
        {msg}
      </div>
    </div>
  );
}
function usePractice(tower, T, active) {
  const [rec, R] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("bt-test"));
      } catch {
        return null;
      }
    }),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const [auto, play] = useState(false),
    [delay, speed] = useState(3000);
  const last = React.useRef(0),
    target = React.useRef(null);
  target.current = rec?.id;
  function clear() {
    localStorage.removeItem("bt-test");
    R(null);
    play(false);
  }
  function accept(session) {
    if (session?.id !== target.current) return;
    if (
      !session.state?.rehearsal ||
      !session.state.tower ||
      session.sessionCode !== rec.code
    ) {
      clear();
      return;
    }
    const ts = Date.parse(session.updated_date);
    if (ts <= last.current) return;
    last.current = ts;
    T(session.state.tower);
    E("");
  }
  React.useEffect(() => {
    if (!rec) return;
    let live = true;
    last.current = 0;
    async function read() {
      try {
        const row = await appApi.entities.GameSession.get(rec.id);
        if (live) accept(row);
      } catch (e) {
        if (!live) return;
        play(false);
        if (e.status === 404) clear();
        else E(e.message);
      }
    }
    read();
    const off = appApi.entities.GameSession.subscribe((e) => {
      if (!live) return;
      if (e.type === "resync") read();
      else if (e.id === rec.id) {
        if (e.type === "delete") clear();
        else read();
      }
    });
    const timer = setInterval(read, 2500);
    return () => {
      live = false;
      clearInterval(timer);
      off?.();
    };
  }, [rec?.id, active]);
  const [previous, history] = useState([]);
  const [sound, listen] = useState(false);
  const [all, watch] = useState(false);
  function remember() {
    history((old) => [tower, ...old].slice(0, 40));
  }
  function previousStep() {
    const t = previous[0];
    if (!t) return;
    play(false);
    history(previous.slice(1));
    update({ tower: t }, {}, true);
  }
  async function update(patch, { playerId } = {}, back = false) {
    if (busy) return false;
    if (!rec) {
      if (!back) remember();
      T((old) =>
        patch.tower
          ? { ...patch.tower, seq: old.seq + 1 }
          : step(old, patch.towerCmd, Date.now(), Math.random, playerId),
      );
      return true;
    }
    if (!last.current) return false;
    B(true);
    try {
      const row = await appApi.entities.GameSession.update(rec.id, {
        statePatch: patch,
        sessionCode: rec.code,
        playerId,
      });
      if (!back) remember();
      accept(row);
      return true;
    } catch (e) {
      play(false);
      E(e.message);
      return false;
    } finally {
      B(false);
    }
  }
  function reset(next) {
    play(false);
    return update({ tower: next });
  }
  function advance() {
    const cmd = rehearsalCommand(tower);
    if (cmd) return update({ towerCmd: cmd });
  }
  React.useEffect(() => {
    if (!active || tower.phase === "done") {
      play(false);
      return;
    }
    if (!auto || busy || tower.frozen) return;
    const timer = setTimeout(advance, delay);
    return () => clearTimeout(timer);
  }, [active, auto, busy, tower, delay, rec]);
  async function toggle() {
    play(false);
    B(true);
    E("");
    try {
      if (rec) {
        const session = await appApi.entities.GameSession.get(rec.id);
        if (session?.state?.rehearsal && session.state.tower)
          await appApi.entities.GameSession.delete(rec.id);
        localStorage.removeItem("bt-test");
        R(null);
      } else {
        const code = generateSessionCode();
        const session = await appApi.entities.GameSession.create({
          mode: "deal_movie",
          sessionCode: code,
          state: {
            mode: "deal_movie",
            rehearsal: true,
            stage: 1,
            players,
            tower,
            mg: { scores: tower.chips },
            gameStartedAt: Date.now(),
          },
        });
        const next = { id: session.id, code };
        localStorage.setItem("bt-test", JSON.stringify(next));
        R(next);
      }
    } catch (e) {
      if (rec && e.status === 404) {
        localStorage.removeItem("bt-test");
        R(null);
      } else E(e.message);
    } finally {
      B(false);
    }
  }
  const controls = (
    <div className="bt-tools">
      <button disabled={!previous.length || busy} onClick={previousStep}>
        ← Πίσω
      </button>
      <button onClick={() => listen(!sound)}>
        {sound ? "Σίγαση" : "Ήχος πρόβας"}
      </button>
      <button onClick={() => watch(!all)} aria-pressed={all}>
        Multi-View
      </button>
      <button
        onClick={() => {
          play(false);
          localStorage.setItem("bt151", JSON.stringify(tower));
        }}
      >
        Αποθήκευση σημείου
      </button>
      <button
        onClick={() => {
          const val = JSON.parse(localStorage.getItem("bt151") || "null");
          if (val) reset(val);
          else E("Δεν βρέθηκε σημείο.");
        }}
      >
        Ανάκτηση σημείου
      </button>
      <button
        className="gold"
        disabled={busy || tower.phase === "done"}
        onClick={() => play(!auto)}
      >
        {auto ? "Παύση αυτοματισμού" : "Αυτόματη πρόβα"}
      </button>
      <button
        disabled={busy || tower.phase === "done"}
        onClick={() => {
          play(false);
          advance();
        }}
      >
        Επόμενο βήμα
      </button>
      <select
        aria-label="Ρυθμός πρόβας"
        value={delay}
        onChange={(e) => speed(+e.target.value)}
      >
        {[1500, 3000, 6000, 12000].map((ms) => (
          <option key={ms} value={ms}>
            {ms / 1000} s / βήμα
          </option>
        ))}
      </select>
      <select
        aria-label="Διαδρομές"
        disabled={busy || !!tower.ride}
        value={tower.total}
        onChange={(e) => reset(initTower(players, +e.target.value))}
      >
        {[6, 7, 8].map((n) => (
          <option key={n} value={n}>
            {n} διαδρομές
          </option>
        ))}
      </select>
      <button disabled={busy} onClick={toggle}>
        {rec ? "Λήξη δικτυακής πρόβας" : "Πρόβα σε συσκευές από εδώ"}
      </button>
      {rec && (
        <>
          <b>{rec.code}</b>
          {[
            ["/", "Tablet"],
            ["/tv", "TV 1"],
            ["/tv2", "TV 2"],
            ["/play", "Κινητό"],
            ["/tv3", "TV 3 · Κάμερες"],
            ["/control", "Control Panel"],
            ["/tv?view=wall", "Όλες οι οθόνες"],
          ].map(([path, label]) => (
            <a
              target="_blank"
              rel="noreferrer"
              key={path}
              href={
                path + (path.includes("?") ? "&code=" : "?code=") + rec.code
              }
            >
              {label} ↗
            </a>
          ))}
        </>
      )}
      {error}
    </div>
  );
  return { controls, reset, update, busy, sound, all };
}
function Studio({ practiceOnly }) {
  const p = usePhotos();
  const [tab, A] = useState(
      practiceOnly || location.hash === "#practice" ? "Πρόβα" : "Κάρτες",
    ),
    [q, Q] = useState(""),
    [group, G] = useState("all"),
    [missing, H] = useState(false),
    [sel, S] = useState(slots[0]),
    [t, T] = useState(() => initTower(players)),
    [screen, V] = useState("tv"),
    [who, W] = useState("trial0");
  const { controls, reset, update, busy, sound, all } = usePractice(
    t,
    T,
    tab === "Πρόβα",
  );
  const complete = (s) =>
    Number(!!sectionUrl(p.ov, s.id)) + Number(!!sectionUrl(p.ov, s.id + "_tv"));
  const list = slots.filter(
    (s) =>
      (group === "all" || group === (s.floor || "scene")) &&
      (!missing || complete(s) < 2) &&
      [s.id, s.no, s.title, p.ov?.towerText?.[s.id]?.title]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const select = (s) => {
    S(s);
    if (tab === "Πρόβα") reset(sample(s));
  };
  function show(tab) {
    A(tab);
  }
  const state = { players, tower: t, rehearsal: true };
  return (
    <div className="bt bt-admin">
      <header>
        <span>◆　THE BLACK TOWER</span>
        <small>120 ΚΑΡΤΕΣ · 9 ΣΚΗΝΕΣ</small>
      </header>
      {!practiceOnly && (
        <div className="bt-tools">
          {["Κάρτες", "Πρόβα", "Οδηγός"].map((x) => (
            <button
              key={x}
              className={x === tab ? "gold" : ""}
              onClick={() => show(x)}
            >
              {x}
            </button>
          ))}
          <a className="bt-link" href="/?new=tower">
            Νέα παρτίδα ↗
          </a>
        </div>
      )}
      {tab === "Οδηγός" ? (
        Object.entries(guide).map(([k, v]) => (
          <details key={k}>
            <summary>{floors[k]?.name || "Black Tower"}</summary>
            <div className="bt-guide">{v}</div>
          </details>
        ))
      ) : (
        <>
          <div className="bt-tools">
            <select
              aria-label="Όροφος"
              value={group}
              onChange={(e) => G(e.target.value)}
            >
              <option value="all">Όλοι οι όροφοι</option>
              {keys.map((k) => (
                <option key={k} value={k}>
                  {floors[k].name}
                </option>
              ))}
              <option value="scene">Σκηνές</option>
            </select>
            <input
              placeholder="Αναζήτηση ή # κάρτας"
              value={q}
              onChange={(e) => Q(e.target.value.replace("#", ""))}
            />
            <label>
              <input
                type="checkbox"
                checked={missing}
                onChange={(e) => H(e.target.checked)}
              />{" "}
              Με ελλείψεις
            </label>
            <span>
              {slots.reduce((n, s) => n + complete(s), 0)} / 258 φωτογραφίες
            </span>
          </div>
          <div className="bt-catalog">
            <nav>
              {list.length === 0 && "Κανένα αποτέλεσμα"}
              {list.map((s) => (
                <button
                  key={s.id}
                  disabled={busy}
                  aria-pressed={s.id === sel.id}
                  onClick={() => select(s)}
                >
                  <small>
                    {s.floor ? floors[s.floor].label + " / #" + s.no : "Σκηνή"}
                    　 {complete(s)}/2
                  </small>
                  {p.ov?.towerText?.[s.id]?.title || s.title}
                </button>
              ))}
            </nav>
            <div className="bt-detail">
              {tab === "Κάρτες" ? (
                <>
                  <small>
                    {sel.id}.jpg　 ·　 {sel.id}_tv.jpg
                  </small>
                  <PhotoPair slot={sel.id} />
                  <PhotoMessage />
                  {sel.no && p.ov && (
                    <Edit key={sel.id} s={sel} refresh={p.reload} />
                  )}
                  <button
                    className="gold"
                    onClick={() => {
                      reset(sample(sel));
                      A("Πρόβα");
                    }}
                  >
                    Προεπισκόπηση & δοκιμή →
                  </button>
                </>
              ) : (
                <>
                  {controls}
                  <div className="bt-tools">
                    <button
                      disabled={busy}
                      onClick={() => reset(initTower(players, t.total))}
                    >
                      Από την αρχή
                    </button>
                    <button onClick={() => reset(sample(sel))}>
                      Επανάληψη επιλογής
                    </button>
                    <select value={screen} onChange={(e) => V(e.target.value)}>
                      <option value="tv">TV 1</option>
                      <option value="map">TV 2</option>
                      <option value="phone">Κινητό</option>
                    </select>
                    {screen === "phone" && (
                      <select value={who} onChange={(e) => W(e.target.value)}>
                        {players.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  {all ? (
                    <div className="gx gx-grid">
                      {["tv", "map", ...players.map((x) => x.id)].map((k) => (
                        <div key={k} className="bt-preview">
                          <Tower
                            state={state}
                            screen={k.startsWith("trial") ? "phone" : k}
                            me={k.startsWith("trial") ? k : undefined}
                            silent={!sound || k !== "tv"}
                            update={update}
                            practice
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bt-preview">
                      <Tower
                        state={state}
                        screen={screen}
                        me={screen === "phone" ? who : undefined}
                        update={update}
                        silent={!sound}
                        practice
                      />
                    </div>
                  )}

                  <Tower state={state} screen="host" update={update} practice />
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
export default function TowerAdmin({ practiceOnly = false }) {
  return (
    <PhotoProvider>
      <Studio practiceOnly={practiceOnly} />
    </PhotoProvider>
  );
}
