import { frameIds, Art151 } from "@/experience/art";
import React, { useEffect, useRef, useState } from "react";
import { sessionNow } from "@/lib/sessionClock";
import { results } from "./engine";
import "./factory.css";

function Scratch({ answer }) {
  const ref = useRef(null),
    done = useRef(false),
    [percent, P] = useState(0);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    ctx.fillStyle = "#bc9855";
    ctx.fillRect(0, 0, 320, 120);
    ctx.fillStyle = "#29181a";
    ctx.font = "bold 20px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("ΞΥΣΕ ΕΔΩ", 160, 66);
    ctx.globalCompositeOperation = "destination-out";
  }, []);
  function rub(e) {
    if ((!e.buttons && e.type !== "pointerdown") || done.current) return;
    const el = ref.current,
      r = el.getBoundingClientRect(),
      ctx = el.getContext("2d");
    ctx.beginPath();
    ctx.arc(
      ((e.clientX - r.left) * 320) / r.width,
      ((e.clientY - r.top) * 120) / r.height,
      21,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    const a = ctx.getImageData(0, 0, 320, 120).data;
    let cleared = 0;
    for (let i = 3; i < a.length; i += 40) if (!a[i]) cleared++;
    P(Math.min(100, Math.floor(cleared / 19.2)));
    if (cleared >= 1920) {
      done.current = true;
      answer(true);
    }
  }
  return (
    <div>
      <canvas
        ref={ref}
        style={{
          width: "100%",
          maxWidth: 320,
          touchAction: "none",
          background: "#512442",
          borderRadius: 16,
        }}
        width="320"
        height="120"
        onPointerDown={rub}
        onPointerMove={rub}
      />
      <p>{percent}%</p>
      <button onClick={() => answer(true)}>Αποκάλυψη με κουμπί</button>
    </div>
  );
}
function Voice({ answer }) {
  const [msg, M] = useState(""),
    [progress, P] = useState(0),
    [on, B] = useState(false),
    token = useRef(0),
    release = useRef(() => {});
  useEffect(
    () => () => {
      token.current++;
      release.current();
    },
    [],
  );
  async function start() {
    const id = ++token.current;
    B(true);
    M("");
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error("Για μικρόφωνο άνοιξε με HTTPS ή localhost.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const stop = () => stream.getTracks().forEach((x) => x.stop());
      if (token.current !== id) {
        stop();
        return;
      }
      release.current = stop;
      const ctx = new AudioContext(),
        node = ctx.createAnalyser(),
        buf = new Float32Array(1024);
      let timer, startTime;
      release.current = () => {
        clearInterval(timer);
        stop();
        ctx.close().catch(() => {});
      };
      await ctx.resume();
      if (token.current !== id) return;
      node.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(node);
      timer = setInterval(() => {
        node.getFloatTimeDomainData(buf);
        const rms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
        if (rms > 0.025) startTime ??= performance.now();
        else startTime = null;
        const elapsed = startTime ? (performance.now() - startTime) / 1000 : 0;
        P(Math.min(100, elapsed * 50));
        if (elapsed >= 2) {
          release.current();
          B(false);
          answer(2);
        }
      }, 60);
    } catch (e) {
      release.current();
      B(false);
      M(e.message);
    }
  }
  return (
    <>
      <p>Συνεχής ήχος για 2″ · τοπική μέτρηση έντασης</p>
      <progress max="100" value={progress} />
      <button
        onClick={
          on
            ? () => {
                token.current++;
                release.current();
                B(false);
              }
            : start
        }
      >
        {on ? "Διακοπή" : "Άνοιγμα μικροφώνου"}
      </button>
      {msg}
    </>
  );
}
function Response({ f, me, send }) {
  const [v, V] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const mine = f.answers[me],
    k = f.game.kind;
  async function answer(value) {
    if (busy) return;
    B(true);
    try {
      if ((await send({ type: "answer", value }, me)) === false)
        E("Δεν καταχωρίστηκε. Δοκίμασε ξανά.");
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  if (mine !== undefined)
    return (
      <h3>
        ✓{" "}
        {k === "scratch"
          ? mine
          : k === "connection"
            ? mine.text
            : "Καταχωρίστηκε"}
      </h3>
    );
  return (
    <fieldset disabled={busy}>
      {k === "voice" ? (
        <Voice answer={answer} />
      ) : k === "scratch" ? (
        <Scratch answer={answer} />
      ) : k === "casting" ? (
        f.jury.includes(me) && me !== f.subject ? (
          <>
            <p>Επιτροπή · βαθμός 1–10</p>
            {Array.from({ length: 10 }, (_, i) => (
              <button key={i} onClick={() => answer(i + 1)}>
                {i + 1}
              </button>
            ))}
          </>
        ) : (
          <p>{me === f.subject ? "Η σειρά σου" : "Αναμονή επιτροπής"}</p>
        )
      ) : k === "connection" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer(v);
          }}
        >
          <input
            placeholder="Κοινή λέξη"
            maxLength="160"
            required
            value={v}
            onChange={(e) => V(e.target.value)}
          />
          <button>Απάντηση</button>
        </form>
      ) : f.game.vote ? (
        <>
          <button onClick={() => answer(1)}>Ναι</button>
          <button onClick={() => answer(-1)}>Όχι</button>
        </>
      ) : null}
      <p role="alert">{error}</p>
    </fieldset>
  );
}
export function active(state, screen) {
  return !!(
    state?.factory?.status &&
    state.factory.game[screen] !== "off" &&
    !state.privacy &&
    !state.stopActive &&
    !state.suiteStop &&
    !state.mg?.stop
  );
}
const nameOf = (players, id) => players.find((x) => x.id === id)?.name || id;
export function Board({ f, players, me, screen = "tv", send, silent = true }) {
  const [now, N] = useState(sessionNow);
  useEffect(() => {
    if (!f.end) return;
    const t = setInterval(() => N(sessionNow()), 250);
    return () => clearInterval(t);
  }, [f.end]);
  const g = f.game,
    c = g.cards[f.index],
    final = f.status === "final",
    casting = g.kind === "casting",
    mode = final ? "scores" : g[screen],
    time = Math.max(0, Math.ceil((f.end - now) / 1000)),
    name = (id) => nameOf(players, id);
  const score = (id) => (casting ? (f.ratings[id] ?? 0) : f.scores[id] || 0);
  const ranking = [...(casting ? f.cast : f.ids)].sort(
    (a, b) => score(b) - score(a),
  );
  const wide = screen.startsWith("tv"),
    imgs = frameIds(c, wide, f.started);
  const totals = {};
  for (const id of ranking) {
    const team = f.roster[id].team;
    if (team) totals[team] = (totals[team] || 0) + score(id);
  }
  return (
    <div className={"gx gx-screen gx-" + screen}>
      <header>
        ◆　{g.name}　{f.end > 0 && <b>{time}″</b>}
      </header>
      {!silent && g.music && <audio controls loop autoPlay src={g.music} />}
      {!silent && g.effect && <audio autoPlay key={f.seq} src={g.effect} />}
      {mode === "off" ? (
        <p>Εδώ συνεχίζει η κανονική οθόνη.</p>
      ) : (
        <>
          {me && (
            <p>
              {[name(me), f.roster[me]?.role, f.roster[me]?.team]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {mode === "card" && (
            <>
              <small>
                {casting ? "ΔΟΚΙΜΑΣΤΙΚΟ · " : ""}
                {name(f.subject)} · {f.roster[f.subject]?.role}
              </small>
              <h2>{c.title}</h2>
              <Photos images={imgs} clues={g.kind === "connection"} />
              {!imgs.some(Boolean) && g.kind !== "connection" && (
                <Art151
                  group={g.kind === "game" ? "factory" : g.kind}
                  n={
                    g.kind === "casting"
                      ? 3 + (f.turn % 8)
                      : g.kind === "scratch" && me && f.answers[me]
                        ? 4
                        : 1
                  }
                  wide={wide}
                />
              )}
              <p>{c.text}</p>
            </>
          )}
          {mode === "rules" && (
            <>
              <h2>{g.description}</h2>
              <p>{g.rules}</p>
            </>
          )}
          {mode === "votes" && (
            <>
              <h2>{f.count ?? Object.keys(f.answers).length} απαντήσεις</h2>
              <p>{c.title}</p>
            </>
          )}
          {final && (
            <Art151
              wide={wide}
              group={
                casting
                  ? "casting"
                  : g.kind === "voice"
                    ? "voice"
                    : g.kind === "scratch"
                      ? "scratch"
                      : "factory"
              }
              n={
                casting
                  ? f.winner
                    ? 15
                    : 14
                  : g.kind === "voice"
                    ? 15
                    : g.kind === "scratch"
                      ? 20
                      : 4
              }
            />
          )}
          {mode === "scores" && (
            <>
              <h2>
                {f.winner
                  ? "★ " + name(f.winner)
                  : casting
                    ? "Βαθμολογία επιτροπής"
                    : "Βαθμολογία Factory"}
              </h2>
              {ranking.map((id, i) => (
                <p key={id}>
                  {i + 1}. {name(id)} · {score(id)}
                  {casting ? " / 10" : ""}
                </p>
              ))}
              {Object.entries(totals).map(([k, v]) => (
                <b key={k}>
                  {k} · {v}　
                </b>
              ))}
              {final && g.kind === "connection" && (
                <p>Λύση · {f.solution || c.answer}</p>
              )}
            </>
          )}
          {me && g.kind === "scratch" && final && <p>{f.answers[me]}</p>}
          {me &&
            !final &&
            send &&
            (!f.end || time > 0 || f.answers[me] !== undefined) && (
              <Response key={me + f.seq} {...{ f, me, send }} />
            )}
        </>
      )}
    </div>
  );
}
export function Photos({ images, clues = false }) {
  return (
    <div className="gx-pics">
      {images.map((src, i) =>
        !src ? (
          clues ? (
            <span key={i} className="gx-missing">
              Εικόνα {i + 1} · Κενή θέση
            </span>
          ) : null
        ) : (
          <img key={i} src={src} alt={"Εικόνα " + (i + 1)} />
        ),
      )}
    </div>
  );
}
export function Live({ state, screen, me, update, silent }) {
  const f = state.factory;
  return (
    <Board
      {...{ f, me, screen }}
      players={state.players}
      silent={
        silent ||
        screen !== "tv" ||
        state.musicOff ||
        state.muteAll ||
        state.mg?.tvSfxOff
      }
      send={
        update &&
        ((a) => update({ factoryCmd: { ...a, seq: f.seq } }, { playerId: me }))
      }
    />
  );
}
export function Director({ f, players, send, onStop }) {
  const name = (id) => nameOf(players, id),
    cast = f.game.kind === "casting";
  return (
    <section className="gx">
      <header>
        ● {f.game.name} · {name(f.subject)}
      </header>
      {Object.entries(f.answers).map(([id, a]) => (
        <p key={id}>
          {name(id)} ·{" "}
          {typeof a === "object" ? a.text + (a.ok ? " ✓" : " ×") : String(a)}
        </p>
      ))}
      {f.status === "playing" ? (
        <>
          {f.game.kind === "connection" && (
            <p>Λύση · {f.game.cards[f.index].answer}</p>
          )}
          {f.game.vote && f.game.kind === "game" && (
            <button
              onClick={() =>
                send({ type: "resolve", result: "tie", byVote: true })
              }
            >
              Αποτέλεσμα από ψήφους
            </button>
          )}
          {cast ? (
            <button
              disabled={!Object.keys(f.answers).length}
              onClick={() => send({ type: "resolve", result: "win" })}
            >
              Κλείσιμο βαθμολογίας
            </button>
          ) : (
            Object.entries(results).map(([result, label]) => (
              <button
                key={result}
                onClick={() => send({ type: "resolve", result })}
              >
                {label} →
              </button>
            ))
          )}
        </>
      ) : (
        cast && (
          <>
            <h3>Τελική επιλογή</h3>
            {f.cast.map((id) => (
              <button key={id} onClick={() => send({ type: "winner", id })}>
                {name(id)} · {f.ratings[id]}
              </button>
            ))}
          </>
        )
      )}
      <button onClick={() => send({ type: "stop" })}>Τέλος μετάδοσης</button>
      {onStop && (
        <button style={{ background: "#c4283c", color: "#fff" }} onClick={onStop}>
          ⛔ ΣΤΟΠ
        </button>
      )}
    </section>
  );
}
