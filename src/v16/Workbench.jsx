import React, { useState } from "react";
import { metrics, ops, edges } from "./flow";
import { results, template } from "../factory/engine";
import { simulate } from "./tester";
import { prepare, frameIds } from "../experience/art";
import { encode, decode, fields } from "./archives";
import { uploadMedia } from "../lib/media";
function Graph({ g, G }) {
  const [at, A] = useState(0),
    [link, L] = useState("select"),
    n = g.cards.length,
    i = Math.min(n - 1, at),
    c = g.cards[i],
    r = c.rule;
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
      <div style={{ maxHeight: 340, overflow: "auto" }}>
        <svg
          width="100%"
          viewBox={"0 0 640 " + 65 * (n + 1)}
          style={{ minWidth: 470, display: "block" }}
        >
          {g.cards.map((v, k) =>
            edges(g, k).map((j, b) => {
              const a = 32 + k * 65,
                z = 32 + j * 65,
                h = 405 + 30 * b + Math.min(120, 12 * Math.abs(k - j)),
                color = k === i ? "#ffcd72" : "#817290";
              return (
                <g key={k + "-" + j}>
                  <path
                    d={
                      "M355 " +
                      (a - 8) +
                      " C" +
                      h +
                      " " +
                      (a - 35) +
                      " " +
                      h +
                      " " +
                      (z + 35) +
                      " 355 " +
                      (z + 8)
                    }
                    stroke={color}
                    fill="none"
                    strokeWidth={k === i ? 3 : 1}
                  />
                  <path d={"M355 " + (z + 8) + " l12 -5 v10Z"} fill={color} />
                </g>
              );
            }),
          )}
          {[...g.cards, { title: "Φινάλε" }].map((v, j) => (
            <g
              key={j}
              style={{ cursor: "pointer" }}
              transform={"translate(4 " + (8 + 65 * j) + ")"}
              onClick={() => {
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
      <p>Διάλεξε κάρτα ή επίλεξε σύνδεση και πάτησε τον προορισμό.</p>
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
  const hit = library.find((x) => x.id === draft?.game.id);
  async function install() {
    if (hit && !hit.installed)
      throw Error("Τοπικό παιχνίδι με το ίδιο ID. Εξήγαγε αντίγραφο.");
    const game = structuredClone(draft.game);
    const urls = {};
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
                  (["ogg", "wav", "aac"].includes(ext) ? "audio/" : "image/") +
                    ext,
              },
            ),
          )
        ).url;
      obj[k] = urls[path];
    }
    await commit(game, hit, "install");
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
          <button
            onClick={() =>
              run(async () => {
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
                const bytes = await encode(game),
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
                    return d.warnings.join(" · ") || "Έγκυρο πακέτο";
                  });
              }}
            />
          </label>
          {draft && (
            <div>
              {draft.game.name} · {draft.game.release} ·{" "}
              {draft.game.cards.length} κάρτες ·{" "}
              {Object.keys(draft.files).length - 1} αρχεία
              <button onClick={() => run(() => simulate(draft.game))}>
                Δοκιμή πακέτου
              </button>
              <button
                disabled={
                  !!draft.warnings.length || hit?.release === draft.game.release
                }
                onClick={() => run(install)}
              >
                {hit
                  ? hit.release === draft.game.release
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
