import { Art151, frameIds } from "@/experience/art";
import { notes } from "./notes";
import React, { useEffect, useState, useRef } from "react";
import { movieArt } from "@/lib/movieArt";
import { photoShow, lineup } from "@/lib/photoShow";
import { sessionNow } from "@/lib/sessionClock";
import {
  building,
  available,
  towerCard,
  order,
  byId,
  twists,
  seconds,
  noVote,
} from "./core";
import { guide } from "./guide";
import "./tower.css";

export const cardOf = (id) => ({
  ...byId[id],
  ...photoShow()?.towerText?.[id],
});
const phases = {
  lobby: "Κλήρωση ορόφου",
  opening: "Άφιξη",
  card: "Η κάρτα",
  blackout: "Κόλλησε το ασανσέρ",
  fall: "Ελεύθερη πτώση",
  closing: "Οι πόρτες κλείνουν",
  reception: "Reception",
  final: "Τελική στάση",
  done: "Κυρίαρχοι του Πύργου",
};
let ctx;
function sound(phase) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const pattern = {
      opening: [
        [90, 0, 1.4],
        [932, 1.52, 0.64],
        [740, 1.75, 0.9],
      ],
      closing: [
        [390, 0, 0.24],
        [390, 0.33, 0.24],
        [96, 0.64, 1.1],
      ],
      blackout: [
        [100, 0, 0.8],
        [50, 0.5, 1.4],
      ],
      reception: [
        [523, 0, 0.6],
        [659, 0.2, 0.6],
        [784, 0.4, 1.6],
      ],
      done: [
        [784, 0, 1],
        [1046, 0.25, 1.5],
      ],
    }[phase] || [[760, 0, 0.35]];
    for (const [hz, delay, len] of pattern) {
      const at = ctx.currentTime + delay,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = hz;
      osc.type = hz < 150 ? "triangle" : "sine";
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.exponentialRampToValueAtTime(0.11, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, at + len);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len);
    }
  } catch {}
}
function Art({ id, wide, at }) {
  const cfg = photoShow(),
    url =
      movieArt(id + (wide ? "_tv" : "")) || movieArt(id + (wide ? "" : "_tv"));
  const pic = cfg?.enabled
    ? lineup(cfg, "tower:" + id, at, url, false)[0]
    : null;
  return pic?.url || url ? (
    <img
      className="bt-art"
      alt=""
      src={pic?.url || url}
      style={{ objectPosition: (pic?.x ?? 50) + "% " + (pic?.y ?? 50) + "%" }}
    />
  ) : null;
}
function Panel({ t, now }) {
  const floors = building(t),
    keys = available(t);

  const spinning = t.phase === "opening" && now - t.at < 1550;
  return (
    <div className="bt-panel">
      {keys.map((k) => (
        <b
          key={k}
          className={
            (spinning ? keys[Math.floor(now / 110) % keys.length] : t.floor) ===
            k
              ? "lit"
              : ""
          }
        >
          {floors[k].label}
        </b>
      ))}
      {t.twist === "mix" && <b className="lit">13</b>}
    </div>
  );
}
function Fall({ send, t, name }) {
  const floors = building(t),
    keys = available(t);

  const [floor, F] = useState(keys[0]),
    [player, P] = useState(t.player);
  return (
    <div className="bt-tools">
      <select value={floor} onChange={(e) => F(e.target.value)}>
        {keys.map((k) => (
          <option key={k} value={k}>
            {floors[k].name}
          </option>
        ))}
      </select>
      <select value={player} onChange={(e) => P(e.target.value)}>
        {t.ids.map((id) => (
          <option key={id} value={id}>
            {name(id)}
          </option>
        ))}
      </select>
      <button className="gold" onClick={() => send("fall", { floor, player })}>
        Επιβεβαίωση
      </button>
    </div>
  );
}
function Ledger({ t, send, name }) {
  const floors = building(t),
    keys = available(t);

  const [p, P] = useState(t.player),
    [unit, U] = useState("chips"),
    [delta, D] = useState(1);
  return (
    <details>
      <summary>Ταμείο · μετρητές ορόφων</summary>
      <div className="bt-tools">
        <select value={p} onChange={(e) => P(e.target.value)}>
          {t.ids.map((id) => (
            <option key={id} value={id}>
              {name(id)}
            </option>
          ))}
        </select>
        <select value={unit} onChange={(e) => U(e.target.value)}>
          {["chips", ...keys, "guilt"].map((k) => (
            <option key={k} value={k}>
              {floors[k]?.unit || (k === "chips" ? "Black Chips" : "Ενοχές")}
            </option>
          ))}
        </select>
        <strong>
          {unit === "chips"
            ? t.chips[p]
            : (t.ledger[p]?.[unit] ?? (unit === "cab" ? 3 : 0))}
        </strong>
        <input
          aria-label="Ποσό"
          type="number"
          min="1"
          max="1000"
          value={delta}
          onChange={(e) => D(+e.target.value)}
        />
        {[1, -1].map((n) => (
          <button
            key={n}
            disabled={!Number.isInteger(delta) || delta < 1 || delta > 1000}
            onClick={() =>
              send("adjust", { player: p, unit, delta: n * delta })
            }
          >
            {n === 1 ? "+" : "−"}
            {delta}
          </button>
        ))}
      </div>
    </details>
  );
}
function Roles({ t, name, send }) {
  const floors = building(t),
    keys = available(t);

  const [floor, F] = useState(t.floor || keys[0]),
    [person, P] = useState(t.player);
  const [role, R] = useState("");
  return (
    <details>
      <summary>Ρόλοι ανά όροφο</summary>
      <div className="bt-tools">
        <select value={floor} onChange={(e) => F(e.target.value)}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {floors[k].name}
            </option>
          ))}
        </select>
        <select value={person} onChange={(e) => P(e.target.value)}>
          {t.ids.map((id) => (
            <option key={id} value={id}>
              {name(id)} · {t.roles?.[floor]?.[id] || "—"}
            </option>
          ))}
        </select>
        <input
          value={role}
          maxLength={70}
          onChange={(e) => R(e.target.value)}
          placeholder="Ρόλος ή κλειδί δωματίου"
        />
        <button
          onClick={() => {
            send("role", { floor, player: person, role });
            R("");
          }}
        >
          Ανάθεση
        </button>
      </div>
    </details>
  );
}
function Clock({ t, send }) {
  const [secs, S] = useState(
    t.phase === "blackout"
      ? 60
      : (t.custom?.[t.floor]?.seconds ?? seconds(cardOf(t.cards[0]))) || "",
  );
  return (
    <div className="bt-tools">
      <input
        type="number"
        min="1"
        aria-label="Δευτερόλεπτα"
        placeholder="δευτ."
        value={secs}
        onChange={(e) => S(e.target.value)}
      />
      <button
        disabled={!(+secs > 0)}
        onClick={() => send("clock", { seconds: +secs })}
      >
        ▶ Χρόνος
      </button>
      {!!(t.until || t.frozen) && (
        <>
          <button onClick={() => send("pause")}>
            {t.frozen ? "Συνέχεια" : "Παύση"}
          </button>
          <button onClick={() => send("clock", { seconds: 0 })}>
            Μηδενισμός
          </button>
        </>
      )}
    </div>
  );
}
function Split({ t, send, name }) {
  const options = available(t),
    [left, L] = useState(t.ids.filter((_, i) => !(i % 2))),
    [fs, F] = useState(options.slice(0, 2));
  if (options.length < 2 || t.ids.length < 2) return null;
  return (
    <details>
      <summary>Parallel Floors · TV 1 + TV 2</summary>
      <div className="bt-tools">
        {fs.map((k, i) => (
          <label key={i}>
            TV {i + 1}
            <select
              value={k}
              onChange={(e) =>
                F(fs.map((v, j) => (j === i ? e.target.value : v)))
              }
            >
              {options.map((v) => (
                <option key={v} value={v}>
                  {building(t)[v].name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {t.ids.map((id) => (
        <button
          key={id}
          onClick={() =>
            L(left.includes(id) ? left.filter((x) => x !== id) : [...left, id])
          }
        >
          {name(id)} · TV {left.includes(id) ? 1 : 2}
        </button>
      ))}
      <button
        disabled={
          fs[0] === fs[1] || !left.length || left.length === t.ids.length
        }
        onClick={() => send("split", { left, floors: fs })}
      >
        Έναρξη δύο ορόφων
      </button>
    </details>
  );
}
export function Tower(props) {
  const { state, screen, update, me } = props,
    t = state.tower,
    [tab, S] = useState(0);
  if (!t.lanes) return <Single {...props} />;
  const host = screen === "host",
    i = host
      ? tab
      : screen === "map"
        ? 1
        : screen === "phone"
          ? t.lanes.findIndex((l) => l.ids.includes(me))
          : 0;
  const l = t.lanes[i];
  if (!l) return null;
  return (
    <>
      {host && (
        <div
          className="bt-tools"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 50,
            background: "#191322",
          }}
        >
          {t.lanes.map((v, j) => (
            <button key={j} onClick={() => S(j)}>
              {j === i ? "◆ " : ""}TV {j + 1} · {building(v)[v.floor].name} ·{" "}
              {v.phase === "closing" ? "✓" : v.phase}
            </button>
          ))}
          <button
            disabled={!t.lanes.every((x) => x.phase === "closing")}
            onClick={() => update({ towerCmd: { type: "join", seq: t.seq } })}
          >
            Ένωση & συνέχεια
          </button>
        </div>
      )}
      <Single
        {...props}
        key={i}
        screen={screen === "map" ? "tv" : screen}
        state={{
          ...state,
          players: state.players.filter((p) => l.ids.includes(p.id)),
          tower: l,
        }}
        update={
          update &&
          ((p, o) =>
            update(
              p.towerCmd
                ? { towerCmd: { ...p.towerCmd, lane: i, round: t.seq } }
                : p,
              o,
            ))
        }
        laneMode
      />
    </>
  );
}
function Single({
  laneMode,
  state,
  screen,
  update,
  me,
  change,
  qr,
  end,
  silent = false,
  practice = false,
}) {
  const t = state.tower,
    [now, N] = useState(sessionNow),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    lock = useRef(false);

  const floors = building(t),
    keys = available(t);
  const host = screen === "host",
    wide = screen === "tv",
    phone = screen === "phone",
    map = screen === "map";
  const stopped = state.mg?.stop || state.stopActive || state.suiteStop,
    muted =
      silent ||
      state.musicOff ||
      state.muteAll ||
      state.mg?.tvSfxOff ||
      state.privacy ||
      stopped;
  const { phase, floor, player } = t,
    f = floors[floor],
    name = (id) => state.players.find((p) => p.id === id)?.name || id;
  const ranked = order(t),
    winners = ranked
      .filter((id) => t.chips[id] === t.chips[ranked[0]])
      .map(name)
      .join(" · ");
  const elapsed = now - t.at,
    spinning = phase === "opening" && elapsed < 1550;
  const remaining = Math.ceil((t.frozen || Math.max(0, t.until - now)) / 1000);
  const code = state.sessionCode;
  useEffect(() => {
    const timer = setInterval(
      () => N(sessionNow()),
      phase === "opening" ? 110 : 500,
    );
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (!wide || muted) return;
    const unlock = () => sound("unlock");
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [wide, muted]);
  const played = useRef("");
  useEffect(() => {
    if (
      wide &&
      !muted &&
      sessionNow() - t.at < 3000 &&
      played.current !== t.at
    ) {
      played.current = t.at;
      sound(phase);
    }
  }, [t.at, phase, wide, muted]);
  async function send(type, params = {}) {
    if (!update || lock.current) return;
    lock.current = true;
    B(true);
    E("");
    try {
      if (
        (await update(
          { towerCmd: { type, seq: t.seq, ...params } },
          { playerId: me },
        )) === false
      )
        E("Η ενέργεια δεν καταχωρίστηκε. Δοκίμασε ξανά.");
    } catch (e) {
      E(e.message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  if ((!host && state.privacy) || stopped)
    return (
      <div className="bt bt-hold">
        THE BLACK TOWER · Παύση{" "}
        {host && !state.suiteStop && (
          <button
            onClick={() =>
              update({
                mg: { stop: false },
                stopActive: false,
                gamePausedAt: null,
              })
            }
          >
            Συνέχεια
          </button>
        )}
      </div>
    );
  const scene = ["reception", "done"].includes(phase)
    ? "reception"
    : ["fall", "blackout"].includes(phase)
      ? phase
      : phase === "opening" && t.twist === "mix"
        ? "mix"
        : floor || "lift";
  const scores = (
    <div className="bt-score">
      {ranked.map((id, i) => (
        <div key={id} className={player === id ? "active" : ""}>
          <small>{i + 1}</small>
          <span>
            {name(id)}{" "}
            {f?.unit && t.custom?.[floor] && (
              <small>
                {" "}
                · {t.ledger?.[id]?.[floor] || 0} {f.unit}
              </small>
            )}
            {t.roles?.[floor]?.[id] && <small> · {t.roles[floor][id]}</small>}
            {t.double.includes(id) ? " ×2" : ""}
          </span>
          <b>◆ {t.chips[id]}</b>
        </div>
      ))}
    </div>
  );
  const quiz = phase === "card",
    isCard = quiz || phase === "final";
  const vals = Object.values(t.votes);
  return (
    <div
      className={"bt bt-" + screen + " phase-" + phase}
      style={{ "--tone": spinning ? "#e7c283" : f?.color || "#e7c283" }}
    >
      <header>
        <span>◆　THE BLACK TOWER</span>
        <small>
          {typeof window !== "undefined" && window.__sim17 ? "SIMULATOR　" : practice || state.rehearsal ? "ΠΡΟΒΑ　" : ""}
          {code || ""}　 ΔΙΑΔΡΟΜΗ {t.ride}/{t.total}
        </small>
      </header>
      {t.roulette && now - t.roulette.at < 5200 && (
        <div key={t.roulette.at} className="bt-spin">
          {now - t.roulette.at < 2700 ? (
            <div>◆</div>
          ) : (
            <section>
              {t.ids.map((id) => (
                <p key={id}>
                  {name(id)} · {t.roles[t.roulette.floor][id]}
                </p>
              ))}
            </section>
          )}
          <Art151
            group="roulette"
            n={now - t.roulette.at < 2700 ? 2 : 3}
            wide={wide}
          />
          <strong>Role Roulette · {floors[t.roulette.floor].name}</strong>
        </div>
      )}
      {wide && !muted && f?.music && (
        <audio key={floor} src={f.music} autoPlay loop />
      )}
      {wide && !muted && quiz && f?.effect && (
        <audio key={t.at} src={f.effect} autoPlay />
      )}
      {t.closed?.length > 0 && (
        <small>
          Κλειστοί όροφοι · {t.closed.map((k) => floors[k].name).join(" / ")}
        </small>
      )}
      {map ? (
        <div className="bt-mapbody">
          <div className="bt-building">
            {[...keys].reverse().map((k) => (
              <div
                key={k}
                style={{ "--tone": floors[k].color }}
                className={!spinning && floor === k ? "active" : ""}
              >
                <b>{floors[k].label}</b>
                <span>{floors[k].name}</span>
                <small>{t.route.filter((x) => x === k).length} ×</small>
              </div>
            ))}
          </div>
          {scores}
        </div>
      ) : (
        <>
          <div className="bt-split">
            <main>
              <Panel t={t} now={now} />
              {isCard ? (
                <>
                  <div className="bt-by">
                    {phase === "final"
                      ? "RECEPTION · #30"
                      : (t.twist === "mix" && t.index === 1
                          ? "ΟΡΟΦΟΣ 13 · "
                          : "") +
                        t.index +
                        " / " +
                        t.count}
                    　·　{name(player)} {t.doubled ? " · ×2" : ""}
                  </div>
                  <div
                    className={"bt-cards " + (t.cards.length > 1 ? "mix" : "")}
                  >
                    {t.cards.map((id) => {
                      const c = byId[id] ? cardOf(id) : towerCard(t, id);
                      return (
                        <article
                          key={id}
                          style={{ "--tone": floors[c.floor].color }}
                        >
                          {c.images && frameIds(c, wide, t.at)[0] ? (
                            <img
                              src={frameIds(c, wide, t.at)[0]}
                              alt={c.title}
                            />
                          ) : (
                            <Art id={id} at={t.at} wide={wide} />
                          )}
                          <div>
                            <small>
                              {floors[c.floor].name}　 /　 #{c.no}
                            </small>
                            <h2>{c.title}</h2>
                            <p>{c.text}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  {quiz && (
                    <div className="bt-by">
                      Ψήφοι　 ✓ {vals.filter((v) => v === 1).length}　 ×{" "}
                      {vals.filter((v) => v === -1).length}
                    </div>
                  )}
                </>
              ) : (
                <div
                  className={"bt-lift " + (phase === "opening" ? "open" : "")}
                  key={t.at}
                >
                  {phase === "closing" && t.collapse && keys.length > 1 ? (
                    <Art151
                      group="collapse"
                      n={
                        keys.length === 2
                          ? 6
                          : { cab: 2, court: 3, motel: 4, roof: 5 }[floor] || 1
                      }
                      wide={wide}
                    />
                  ) : (
                    !spinning && (
                      <Art wide={wide} at={t.at} id={"bt_" + scene} />
                    )
                  )}
                  <div>
                    <small>
                      {t.twist && phase === "opening" && !spinning
                        ? twists[t.twist]
                        : "DEAL OF TEMPATIONS"}
                    </small>
                    <h1>
                      {phase === "opening"
                        ? spinning
                          ? "Μετάβαση…"
                          : f?.name
                        : phases[phase]}
                    </h1>
                    <p>
                      {phase === "fall"
                        ? name(player) + " · Επιλογή ορόφου και παίκτριας"
                        : phase === "lobby"
                          ? name(player) + " · Επόμενη κλήρωση"
                          : phase === "blackout"
                            ? notes.blackout
                            : phase === "closing"
                              ? notes.closing
                              : phase === "reception" || phase === "done"
                                ? winners
                                : ""}
                    </p>
                    {phase === "fall" && <p>{notes.fall}</p>}
                    {phase === "reception" && <p>{notes.reception}</p>}
                    {phase === "opening" && !spinning && t.twist === "mix" && (
                      <p>{notes.mix}</p>
                    )}
                    {phase === "reception" && (
                      <p>Τελική κάρτα · {name(player)}</p>
                    )}
                  </div>
                </div>
              )}
              {!!(t.until || t.frozen) && (
                <div className="bt-clock">
                  {t.frozen ? "Ⅱ " : ""}
                  {Math.floor(remaining / 60)}:
                  {String(remaining % 60).padStart(2, "0")}
                </div>
              )}
            </main>
            {!phone && <aside>{scores}</aside>}
          </div>
          {phone && (
            <div className="bt-by">
              {name(me)}　◆ {t.chips[me]} Black Chips{" "}
              {me === player ? " · Η σειρά σου" : ""}
            </div>
          )}
          {(host || phone) && (
            <fieldset disabled={busy}>
              {host && t.phase === "lobby" && <Split {...{ t, send, name }} />}
              {t.doubled && <p>{notes.double}</p>}
              {host && (
                <details>
                  <summary>
                    Role Roulette · Tower Collapse {t.collapse ? "✓" : ""}
                  </summary>
                  <div className="bt-tools">
                    {keys.map((k) => (
                      <button
                        key={k}
                        onClick={() => send("roulette", { floor: k })}
                      >
                        ↻ {floors[k].name}
                      </button>
                    ))}
                    <button
                      disabled={laneMode}
                      onClick={() => send("collapse")}
                    >
                      {t.collapse
                        ? "Απενεργοποίηση · Άνοιγμα ορόφων"
                        : "Tower Collapse · Κλείσιμο ορόφου μετά από κάθε διαδρομή"}
                    </button>
                    {phase === "lobby" &&
                      keys
                        .filter((k) => t.custom?.[k])
                        .map((k) => (
                          <button
                            key={k}
                            onClick={() => send("draw", { dest: k })}
                          >
                            Μετάβαση · {floors[k].name}
                          </button>
                        ))}
                  </div>
                </details>
              )}
              {host && <Roles key={keys.join()} {...{ t, name, send }} />}
              {phone && t.roles?.[floor]?.[me] && (
                <p>Ρόλος · {t.roles[floor][me]}</p>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="bt-tools">
                {phase === "lobby" && (host || me === player) && (
                  <button className="red" onClick={() => send("draw")}>
                    ΚΛΗΡΩΣΗ ΟΡΟΦΟΥ
                  </button>
                )}
                {phase === "fall" && (host || me === player) && (
                  <Fall {...{ send, t, name }} />
                )}
                {phone &&
                  quiz &&
                  f?.ballot !== false &&
                  !noVote(t) &&
                  (t.votes[me] ? (
                    <span>Η ψήφος σου καταχωρίστηκε</span>
                  ) : (
                    <>
                      <button onClick={() => send("vote", { value: 1 })}>
                        ✓ Ναι
                      </button>
                      <button onClick={() => send("vote", { value: -1 })}>
                        × Όχι
                      </button>
                    </>
                  ))}
                {host && (
                  <>
                    {["lobby", "opening", "card", "reception"].includes(
                      phase,
                    ) && (
                      <select
                        aria-label="Παίκτρια"
                        value={player}
                        onChange={(e) =>
                          send("player", { player: e.target.value })
                        }
                      >
                        {t.ids
                          .filter(
                            (id) =>
                              phase !== "reception" ||
                              t.chips[id] === t.chips[ranked.at(-1)],
                          )
                          .map((id) => (
                            <option key={id} value={id}>
                              {name(id)}
                            </option>
                          ))}
                      </select>
                    )}
                    {phase === "opening" && (
                      <button
                        className="gold"
                        disabled={spinning}
                        onClick={() => send("enter")}
                      >
                        Άνοιγμα κάρτας
                      </button>
                    )}
                    {phase === "blackout" && (
                      <button
                        className="gold"
                        disabled={remaining > 0 && !practice}
                        onClick={() => send("enter")}
                      >
                        Επανεκκίνηση
                      </button>
                    )}
                    {quiz &&
                      [1, 2, -1, 0].map((delta) => (
                        <button
                          key={delta}
                          className={delta > 0 ? "gold" : ""}
                          onClick={() => send("result", { delta })}
                        >
                          {delta
                            ? (delta > 0 ? "+" : "") + delta + " ◆"
                            : "Χωρίς μεταβολή"}
                        </button>
                      ))}
                    {phase === "closing" && !laneMode && (
                      <button className="gold" onClick={() => send("close")}>
                        {t.ride === t.total ? "Reception" : "Επόμενη διαδρομή"}
                      </button>
                    )}
                    {phase === "reception" && (
                      <button className="gold" onClick={() => send("final")}>
                        Κλήρωση τελικού ορόφου
                      </button>
                    )}
                    {phase === "final" && (
                      <button className="gold" onClick={() => send("done")}>
                        Ολοκλήρωση
                      </button>
                    )}
                  </>
                )}
              </div>
              {host && (
                <>
                  {(isCard || phase === "blackout") && (
                    <Clock key={t.at} {...{ send, t }} />
                  )}
                  {phase === "lobby" && t.extras && (
                    <details>
                      <summary>Επιλογή ανατροπής</summary>
                      <div className="bt-tools">
                        {Object.entries(twists).map(([force, label]) => (
                          <button
                            key={force}
                            onClick={() => send("draw", { force })}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </details>
                  )}
                  {!["done", "final"].includes(phase) && (
                    <Ledger key={keys.join()} {...{ t, send, name }} />
                  )}
                  <details>
                    <summary>Οδηγίες · {f?.name || "Ασανσέρ"}</summary>
                    <div className="bt-guide">
                      {f?.rules || guide[floor || "tower"]}
                    </div>
                  </details>
                  <details>
                    <summary>Ιστορικό · {t.log.length}</summary>
                    {t.log.map((x, i) => (
                      <p key={i}>
                        {x.ride} · {name(x.player)} · {x.text}
                      </p>
                    ))}
                  </details>
                  <div className="bt-tools">
                    {qr && <button onClick={qr}>QR εισόδου</button>}
                    {!practice && (
                      <button
                        onClick={() => update({ musicOff: !state.musicOff })}
                      >
                        {state.musicOff ? "Ενεργοποίηση ήχου" : "Σίγαση TV"}
                      </button>
                    )}
                    {end && (
                      <button
                        onClick={() => {
                          if (
                            phase === "done" ||
                            confirm("Κλείσιμο και αρχειοθέτηση της παρτίδας;")
                          )
                            end();
                        }}
                      >
                        Κλείσιμο & αρχείο
                      </button>
                    )}
                  </div>
                </>
              )}
              {phone && (
                <>
                  {scores}
                  {!practice && (
                    <button
                      onClick={() =>
                        update({
                          mg: { stop: true, stopBy: me, stopAt: Date.now() },
                        })
                      }
                    >
                      Παύση
                    </button>
                  )}
                  {change && <button onClick={change}>Αλλαγή παίκτριας</button>}
                </>
              )}
            </fieldset>
          )}
        </>
      )}
      <footer>
        {t.route.map((x, i) => (
          <span key={i}>
            {spinning && i === t.route.length - 1 ? "…" : floors[x].label}
          </span>
        ))}
      </footer>
    </div>
  );
}
