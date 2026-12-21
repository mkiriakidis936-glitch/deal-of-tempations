import React, { useState } from "react";
import { metrics, ops } from "./flow";
import { results } from "../factory/engine";
import { simulate } from "./tester";
import { prepare, frameIds } from "../experience/art";
import { encode, decode, fields, preflight } from "./archives";
import { uploadMedia } from "../lib/media";
function Graph({ g, G }) {
  const [at, A] = useState(0),
    [link, L] = useState("select"),
    n = g.cards.length,
    i = Math.min(n - 1, at),
    c = g.cards[i],
    r = c.rule;
  const drag = React.useRef(null),
    [zoom, Z] = useState(100);
  const point = (j) => g.cards[j]?.position || [4, 8 + 65 * j];
  const width = Math.max(640, ...g.cards.map((_, j) => point(j)[0] + 550)),
    height = Math.max(65 * (n + 1), ...g.cards.map((_, j) => point(j)[1] + 80));
  const colors = {
    win: "#58df96",
    loss: "#ff7888",
    tie: "#7db9ff",
    then: "#ffd266",
    else: "#d4a0ff",
  };
  const edit = (p) =>
    G({ ...g, cards: g.cards.map((v, j) => (j === i ? { ...v, ...p } : v)) });
  const rule = (p) => edit({ rule: { ...r, ...p } });
  const labels = { ...results, then: "Τότε", else: "Αλλιώς" };
  function destination(k) {
    return (
      <label key={k}>
        {labels[k]}
        <select
          value={(k in results ? c : r)[k]}
          onChange={(e) =>
            k in results
              ? edit({ [k]: e.target.value })
              : rule({ [k]: e.target.value })
          }
        >
          {!(k in results) && <option value="normal">Ανά αποτέλεσμα</option>}
          <option value="next">Επόμενη</option>
          <option value="end">Φινάλε</option>
          {g.cards.map((x, j) => (
            <option key={j} value={j}>
              #{j + 1} {x.title}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <article>
      <header>
        Flow Designer · #{i + 1} {c.title}
      </header>
      <label>
        Μεγέθυνση {zoom}%
        <input
          type="range"
          min="50"
          max="200"
          step="10"
          value={zoom}
          onChange={(e) => Z(+e.target.value)}
        />
      </label>
      <button
        onClick={() => {
          Z(100);
          G({ ...g, cards: g.cards.map(({ position, ...v }) => v) });
        }}
      >
        Αρχική διάταξη
      </button>
      <div style={{ maxHeight: 340, overflow: "auto" }}>
        <svg
          width={(width * zoom) / 100}
          height={(height * zoom) / 100}
          viewBox={`0 0 ${width} ${height}`}
          style={{ display: "block", maxWidth: "none" }}
        >
          {g.cards.map((v, k) => {
            const [x, y] = point(k);
            const names = v.rule
              ? [
                  "then",
                  "else",
                  ...([v.rule.then, v.rule.else].includes("normal")
                    ? Object.keys(results)
                    : []),
                ]
              : Object.keys(results);
            return names.map((name, b) => {
              const dest = (name in results ? v : v.rule)[name];
              if (dest === "normal") return null;
              const j = dest === "end" ? n : dest === "next" ? k + 1 : +dest;
              if (!Number.isInteger(j) || j < 0 || j > n) return null;
              const [u, w] = point(j),
                color = colors[name],
                h = Math.max(x, u) + 390 + 32 * b,
                dy = 8 + 8 * b;
              return (
                <g key={k + name} opacity={i === k ? 1 : 0.7}>
                  <title>
                    {labels[name]} · #{k + 1} →{" "}
                    {j === n ? "Φινάλε" : "#" + (j + 1)}
                  </title>
                  <path
                    d={`M${x + 350} ${y + dy} C${h} ${y + dy - 32} ${h} ${w + dy + 36} ${u + 350} ${w + dy + 4}`}
                    stroke={color}
                    fill="none"
                    strokeWidth={i === k ? 3 : 1.6}
                  />
                  <path d={`M${u + 350} ${w + dy + 4}l10 -4v8Z`} fill={color} />
                </g>
              );
            });
          })}
          {[...g.cards, { title: "Φινάλε" }].map((v, j) => (
            <g
              key={j}
              style={{
                cursor: j < n ? "grab" : "pointer",
                touchAction: "none",
                userSelect: "none",
              }}
              transform={"translate(" + point(j).join(" ") + ")"}
              onPointerDown={(e) => {
                drag.current = null;
                if (j < n && link === "select") {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = {
                    start: point(j),
                    x: e.clientX,
                    y: e.clientY,
                  };
                }
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || !e.currentTarget.hasPointerCapture(e.pointerId))
                  return;
                const dx = e.clientX - d.x,
                  dy = e.clientY - d.y;
                if (Math.abs(dx) + Math.abs(dy) < 4 && !d.moved) return;
                d.moved = true;
                const position = [
                  Math.max(4, Math.round(d.start[0] + (dx * 100) / zoom)),
                  Math.max(8, Math.round(d.start[1] + (dy * 100) / zoom)),
                ];
                G({
                  ...g,
                  cards: g.cards.map((c, k) =>
                    k === j ? { ...c, position } : c,
                  ),
                });
              }}
              onClick={() => {
                if (drag.current?.moved) return;
                if (link === "select") {
                  if (j < n) A(j);
                } else {
                  edit({ [link]: j === n ? "end" : String(j) });
                  L("select");
                }
              }}
            >
              <rect
                width="350"
                height="48"
                rx="9"
                fill={i === j ? "#714634" : "#30263c"}
                stroke={i === j ? "#fc6" : "#706580"}
              />
              <text x="12" y="30" fill="white">
                {j < n ? j + 1 + " · " : ""}
                {v.title.slice(0, 29)}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p>
        Σύρε μια κάρτα για μετακίνηση ή επίλεξε σύνδεση και πάτησε τον
        προορισμό.
      </p>
      <p>
        {Object.entries(colors).map(([k, color]) => (
          <span style={{ color }} key={k}>
            ● {labels[k]}{" "}
          </span>
        ))}
      </p>
      {Object.entries({ select: "Επιλογή", ...results }).map(([k, t]) => (
        <button key={k} aria-pressed={link === k} onClick={() => L(k)}>
          {t}
        </button>
      ))}
      <div className="gx-row">{Object.keys(results).map(destination)}</div>
      <header>Logic Builder</header>
      <button
        onClick={() =>
          edit({
            rule: r
              ? null
              : {
                  metric: "score",
                  op: "≥",
                  value: 1,
                  then: "end",
                  else: "normal",
                  bonus: 0,
                },
          })
        }
      >
        {r ? "Αφαίρεση κανόνα" : "＋ Συνθήκη"}
      </button>
      {r && (
        <div className="gx-row">
          <label>
            Αν
            <select
              value={r.metric}
              onChange={(e) => rule({ metric: e.target.value })}
            >
              {Object.entries(metrics).map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <select value={r.op} onChange={(e) => rule({ op: e.target.value })}>
            {Object.keys(ops).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input
            type="number"
            value={r.value}
            onChange={(e) => rule({ value: +e.target.value })}
          />
          <label>
            Συνδυασμός
            <select
              value={r.mode || "AND"}
              onChange={(e) => rule({ mode: e.target.value })}
            >
              <option value="AND">Όλες · AND</option>
              <option value="OR">Οποιαδήποτε · OR</option>
            </select>
          </label>
          {r.conditions?.map((q, j) => {
            const update = (p) =>
              rule({
                conditions: r.conditions.map((x, k) =>
                  k === j ? { ...x, ...p } : x,
                ),
              });
            return (
              <div key={j} className="gx-row">
                <select
                  value={q.metric}
                  onChange={(e) => update({ metric: e.target.value })}
                >
                  {Object.entries(metrics).map(([k, t]) => (
                    <option key={k} value={k}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={q.op}
                  onChange={(e) => update({ op: e.target.value })}
                >
                  {Object.keys(ops).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={q.value}
                  onChange={(e) => update({ value: +e.target.value })}
                />
                <button
                  onClick={() =>
                    rule({ conditions: r.conditions.filter((_, k) => k !== j) })
                  }
                >
                  Αφαίρεση συνθήκης {j + 2}
                </button>
              </div>
            );
          })}
          <button
            onClick={() =>
              rule({
                conditions: [
                  ...(r.conditions || []),
                  { metric: "turn", op: "≥", value: 1 },
                ],
              })
            }
          >
            ＋ Επιπλέον συνθήκη
          </button>
          {destination("then")}
          <label>
            Μεταβολή πόντων αν ισχύει
            <input
              type="number"
              value={r.bonus}
              onChange={(e) => rule({ bonus: +e.target.value })}
            />
          </label>
          {destination("else")}
        </div>
      )}
      <small>
        Ο έλεγχος γίνεται πριν από τους πόντους γύρου. Πάτησε Αποθήκευση στο
        Game Factory.
      </small>
    </article>
  );
}
export default function Workbench({ g, G, library, commit, expanded }) {
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [draft, D] = useState(null);
  async function run(fn) {
    B(true);
    M("Σε εξέλιξη…");
    try {
      M(await fn());
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  const [picked, pick] = useState([]);
  const extras = library.filter((x) => x.id !== g.id);
  const issues = draft
    ? [...draft.warnings, ...preflight(draft.games, library)]
    : [];
  const hit = library.find((x) => draft?.games.some((y) => y.id === x.id));
  async function install() {
    if (hit && !hit.installed)
      throw Error("Τοπικό παιχνίδι με το ίδιο ID. Εξήγαγε αντίγραφο.");
    if (issues.length) throw Error(issues.join(" · "));
    const games = structuredClone(draft.games);
    const urls = {};
    for (const game of games)
      for (const [obj, k] of fields(game)) {
        const path = obj[k],
          ext = path.split(".").pop();
        if (!urls[path])
          urls[path] = (
            await uploadMedia(
              new File(
                [draft.files[path]],
                "expansion-" + game.id + "-" + path.slice(6),
                {
                  type:
                    {
                      jpg: "image/jpeg",
                      jpeg: "image/jpeg",
                      mp3: "audio/mpeg",
                      m4a: "audio/mp4",
                    }[ext] ||
                    (["ogg", "wav", "aac"].includes(ext)
                      ? "audio/"
                      : "image/") + ext,
                },
              ),
            )
          ).url;
        obj[k] = urls[path];
      }
    await commit(games, hit, "install");
    D(null);
    return "Εγκαταστάθηκε ανενεργό. Κάνε πρόβα πριν την ενεργοποίηση.";
  }
  return (
    <details open={expanded || undefined}>
      <summary>
        ◆ Studio 16 · Logic Builder · Flow Designer · Automatic Game Tester ·
        Expansion Manager
      </summary>
      <fieldset disabled={busy}>
        {["casting", "floor"].includes(g.kind) ? (
          <p>
            Η σειρά καθορίζεται από την επιτροπή ή την κλήρωση του Πύργου. Για
            διακλαδώσεις επίλεξε παιχνίδι, ξυστό, φωνή ή γρίφο.
          </p>
        ) : (
          <Graph g={g} G={G} />
        )}
        <article>
          <header>Automatic Game Tester</header>
          <button
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("dot-preview", {
                  detail: { tab: "experience", game: g },
                }),
              )
            }
          >
            Προεπισκόπηση δημιουργίας σε όλες τις οθόνες
          </button>
          <button onClick={() => run(() => simulate(prepare(g)))}>
            200 δοκιμαστικές παρτίδες
          </button>
        </article>
        <p role="status">{msg}</p>
        <article>
          <header>Expansion Manager</header>
          <label>
            Έκδοση
            <input
              value={g.release ?? "1.0.0"}
              onChange={(e) => G({ ...g, release: e.target.value })}
            />
          </label>
          {extras.length > 0 && (
            <details>
              <summary>Μαζί στο ZIP · παιχνίδια και όροφοι</summary>
              {extras.map((x) => (
                <label key={x.id}>
                  <input
                    type="checkbox"
                    checked={picked.includes(x.id)}
                    onChange={(e) =>
                      pick(
                        e.target.checked
                          ? [...picked, x.id]
                          : picked.filter((id) => id !== x.id),
                      )
                    }
                  />
                  {x.name} · {x.kind}
                </label>
              ))}
            </details>
          )}
          <button
            onClick={() =>
              run(async () => {
                const bundle = [
                  g,
                  ...extras.filter((x) => picked.includes(x.id)),
                ].map((g) => {
                  const game = prepare(g);
                  game.release = g.release || "1.0.0";
                  game.cards = game.cards.map(({ dirty, ...c }) => {
                    const mobile = frameIds(c, false, 0),
                      tv = frameIds(c, true, 0);
                    return {
                      ...c,
                      images: mobile,
                      tvImages: tv,
                      art: [],
                      slots: undefined,
                    };
                  });
                  return game;
                });
                const game = bundle[0],
                  bytes = await encode(bundle),
                  a = document.createElement("a");
                a.download = game.id + "-" + game.release + ".zip";
                a.href = URL.createObjectURL(
                  new Blob([bytes], { type: "application/zip" }),
                );
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 3000);
                return "Εξαγωγή ZIP ✓";
              })
            }
          >
            Εξαγωγή ZIP
          </button>
          <label>
            Εισαγωγή ZIP
            <input
              type="file"
              accept=".zip"
              onChange={(e) => {
                const file = e.target.files[0];
                e.target.value = "";
                D(null);
                if (file)
                  run(async () => {
                    const d = decode(new Uint8Array(await file.arrayBuffer()));
                    D(d);
                    return (
                      [...d.warnings, ...preflight(d.games, library)].join(
                        " · ",
                      ) || "Έγκυρο πακέτο"
                    );
                  });
              }}
            />
          </label>
          {draft && (
            <div>
              {draft.games.map((x) => (
                <p key={x.id}>
                  {x.name} · {x.release} · {x.cards.length} κάρτες
                </p>
              ))}
              {issues.map((m, i) => (
                <p key={i}>{m}</p>
              ))}
              {Object.keys(draft.files).length - 1} αρχεία
              <button
                onClick={() =>
                  run(async () => {
                    const out = [];
                    for (const x of draft.games)
                      out.push(x.name + " · " + (await simulate(x)));
                    return out.join(" / ");
                  })
                }
              >
                Δοκιμή πακέτου
              </button>
              <button disabled={!!issues.length} onClick={() => run(install)}>
                {hit
                  ? issues.length > 0
                    ? "Ήδη εγκατεστημένο"
                    : "Αντικατάσταση " +
                      hit.name +
                      " " +
                      (hit.release || "τοπικό")
                  : "Εγκατάσταση"}
              </button>
            </div>
          )}
          {library
            .filter((x) => x.installed)
            .map((x) => (
              <div key={x.id}>
                <strong>
                  {x.name} · {x.release}
                </strong>
                <button
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("dot-preview", {
                        detail: { tab: "experience", game: x },
                      }),
                    )
                  }
                >
                  Πρόβα
                </button>
                <button
                  onClick={() =>
                    run(async () => {
                      await commit(
                        { ...x, disabled: !x.disabled },
                        x,
                        "toggle",
                      );
                      return "Αποθηκεύτηκε";
                    })
                  }
                >
                  {x.disabled ? "Ενεργοποίηση" : "Απενεργοποίηση"}
                </button>
                {x.previous && (
                  <button
                    onClick={() =>
                      run(async () => {
                        await commit(x.previous, x, "restore");
                        return "Επαναφορά ✓";
                      })
                    }
                  >
                    Επαναφορά
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm("Απεγκατάσταση " + x.name + ";"))
                      run(async () => {
                        await commit(null, x, "remove");
                        return "Απεγκαταστάθηκε";
                      });
                  }}
                >
                  Απεγκατάσταση
                </button>
              </div>
            ))}
        </article>
      </fieldset>
    </details>
  );
}
