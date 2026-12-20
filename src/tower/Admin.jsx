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
import { initTower, step, slots, keys, floors, twists } from "./core";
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
function Network({ tower }) {
  const [rec, R] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("bt-test"));
      } catch {
        return null;
      }
    }),
    [busy, B] = useState(false),
    [error, E] = useState("");
  async function toggle() {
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
  return (
    <div className="bt-tools">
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
          ].map(([path, label]) => (
            <a
              target="_blank"
              rel="noreferrer"
              key={path}
              href={path + "?code=" + rec.code}
            >
              {label} ↗
            </a>
          ))}
        </>
      )}
      {error}
    </div>
  );
}
function Studio() {
  const p = usePhotos();
  const [tab, A] = useState(location.hash === "#practice" ? "Πρόβα" : "Κάρτες"),
    [q, Q] = useState(""),
    [group, G] = useState("all"),
    [missing, H] = useState(false),
    [sel, S] = useState(slots[0]),
    [t, T] = useState(() => initTower(players)),
    [screen, V] = useState("tv"),
    [who, W] = useState("trial0");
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
    T(sample(s));
  };
  function show(tab) {
    if (tab === "Πρόβα" && t.phase === "lobby" && !t.ride)
      T(initTower(players));
    A(tab);
  }
  const state = { players, tower: t, rehearsal: true };
  function update({ towerCmd }, { playerId } = {}) {
    T((old) => step(old, towerCmd, Date.now(), Math.random, playerId));
  }
  return (
    <div className="bt bt-admin">
      <header>
        <span>◆　THE BLACK TOWER</span>
        <small>120 ΚΑΡΤΕΣ · 9 ΣΚΗΝΕΣ</small>
      </header>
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
                      T(sample(sel));
                      A("Πρόβα");
                    }}
                  >
                    Προεπισκόπηση & δοκιμή →
                  </button>
                </>
              ) : (
                <>
                  <div className="bt-tools">
                    <button onClick={() => T(initTower(players))}>
                      Από την αρχή
                    </button>
                    <button onClick={() => T(sample(sel))}>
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
                  <div className="bt-preview">
                    <Tower
                      state={state}
                      screen={screen}
                      me={screen === "phone" ? who : undefined}
                      update={update}
                      silent
                      practice
                    />
                  </div>
                  <Network tower={t} />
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
export default function TowerAdmin() {
  return (
    <PhotoProvider>
      <Studio />
    </PhotoProvider>
  );
}
