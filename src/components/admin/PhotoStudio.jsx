import LibraryFilm from '@/cinema/LibraryFilm';
import {catalog,dimensions} from '@/experience/catalog';
import {slots as towerSlots} from '@/tower/core';
import {movieArt} from '@/lib/movieArt';
import React, { useEffect, useRef, useState } from "react";
import { TRIALS, MOVIE_CARDS, FORMATS } from "@/data/modes/campaignContent";
import { trialArt, cardArt, actTvArt } from "@/lib/movieArt";
import { activeSet, pictures } from "@/lib/photoShow";
import { applyMediaOverrides } from "@/data/brandArt";
import {
  uploadMedia,
  fetchOverrides,
  patchOverrides,
  listMedia,
} from "@/lib/media";
import { Scene, Frame } from "../modes/PhotoShow";
import { montageSlides } from "@/lib/nightMontage";
import { ranking } from "@/lib/campaignEngine";
import { withDuelWinner } from "@/lib/showExtras";
import {
  picture,
  blob,
  canvas,
  paint,
  signature,
  crop,
  cutout,
  download,
  movie,
} from "@/lib/photoExport";
import { zipSync, strToU8 } from "fflate";
const empty = {
  active: "base",
  enabled: false,
  spotlight: true,
  sets: { base: { name: "Κύρια", mode: "reveal", scenes: {}, frames: {} } },
};
const group = (list, key, name, art) =>
  list.map((t) => [
    key + ":" + t.id,
    name + " · " + t.title,
    () => art(t.id, true),
  ]);
function options(ov) {
  const acts = Object.values(FORMATS).flatMap((f) => f.acts || []);
  return [
    ["draw", "Κλήρωση"],
    ["duel", "Μονομαχία"],
    ["win", "Επιτυχία"],
    ["lose", "Αποτυχία"],
    ...Array.from(
      new Map(
        acts.map((a) => [
          a.title,
          ["act:" + a.title, "Πράξη · " + a.title, () => actTvArt(a)],
        ]),
      ).values(),
    ),
    ...group(TRIALS, "trial", "Δοκιμασία", trialArt),
    ...catalog(ov).flatMap(s=>dimensions.map(([suffix,format])=>['exp:'+s.id+suffix,s.label+' · '+s.title+' · '+format,()=>movieArt(s.id+suffix)])),
    ...towerSlots.map(s=>['tower:'+s.id,'Black Tower · '+s.id+' · '+s.title,()=>movieArt(s.id+'_tv')||movieArt(s.id)]),
    ...group(MOVIE_CARDS, "card", "Κάρτα", cardArt),
  ];
}
function Preview({ photos, mode, label, spotlight, duel }) {
  const [ms, set] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => set(Date.now() - start), 160);
    return () => clearInterval(t);
  }, []);
  const people = [
    { name: "Ελένη", score: 12 },
    { name: "Άννα", score: 10 },
  ].slice(0, spotlight ? (duel ? 2 : 1) : 0);
  return (
    <div className="ps-preview">
      <div>
        <div style={{ aspectRatio: "16/9" }}>
          <Scene
            key={Math.floor(ms / 5000)}
            photos={photos}
            elapsed={ms % 5000}
            mode={mode}
            label={label}
            people={people}
          />
        </div>
        TV · δείγμα 16:9
      </div>
      {[
        ["Tablet", "4/5"],
        ["Κινητό", "9/16"],
      ].map(([name, ratio]) => (
        <div key={name}>
          <div style={{ aspectRatio: ratio }}>
            {photos[0] && <Frame photo={photos[0]} mode="still" />}
          </div>
          {name} · {ratio}
        </div>
      ))}
    </div>
  );
}
function Album({ sessions, run, busy, stop, progress }) {
  const [id, choose] = useState(sessions[0]?.id || ""),
    [omit, hide] = useState([]),
    [track, music] = useState(null);
  const session = sessions.find((s) => s.id === id) || sessions[0];
  const state = session?.state || {},
    cg = state.mg?.cg,
    players = state.players || [],
    selfieOf = (id) => state.selfies?.[id];
  const final = cg && ["done", "finale"].includes(cg.status);
  const rank = cg ? withDuelWinner(ranking(cg, players, { final }), cg) : [];
  const winner = rank[0],
    portrait = selfieOf(winner?.id);
  const all = montageSlides(cg || {}, players, {
    snaps: state.snaps || [],
    selfieOf,
    rank: final ? rank : [],
    max: Infinity,
  });
  const slides = all.filter((_, i) => !omit.includes(i));
  const title = final ? "ΝΙΚΗΤΡΙΑ" : "ΠΡΩΤΗ ΣΤΗΝ ΚΑΤΑΤΑΞΗ";
  const caption = winner
    ? winner.name + " · " + winner.score + " πόντοι"
    : "Deal of Tempations";
  async function poster() {
    const c = canvas(1080, 1350);
    paint(c, await picture(portrait), caption, title);
    download(await blob(c), "Poster.png");
  }
  async function album() {
    const files = {
      "Album.txt": strToU8(
        slides.map((s, i) => i + 1 + " · " + s.caption).join("\n"),
      ),
    };
    for (const [i, s] of slides.entries()) {
      progress("Άλμπουμ " + (i + 1) + " / " + slides.length);
      const response = await fetch(s.url);
      if (!response.ok) throw Error("Λείπει η φωτογραφία " + (i + 1));
      const b = await response.blob();
      if (!b.type.startsWith("image/")) throw Error("Μη έγκυρη εικόνα");
      files[
        String(i + 1).padStart(3, "0") +
          "." +
          b.type.split("/")[1].replace("jpeg", "jpg")
      ] = new Uint8Array(await b.arrayBuffer());
    }
    download(new Blob([zipSync(files, { level: 0 })]), "Album.zip");
  }
  return (
    <>
      <select
        disabled={busy}
        value={session?.id || ""}
        onChange={(e) => {
          choose(e.target.value);
          hide([]);
        }}
      >
        {sessions.map((s) => (
          <option key={s.id} value={s.id}>
            {s.sessionCode} · {s.state?.players?.map((p) => p.name).join(", ")}
          </option>
        ))}
      </select>
      <p>
        {slides.length} στιγμές · Επίλεξε ποιες θα μπουν στο άλμπουμ και το
        βίντεο. Η αφίσα χρειάζεται selfie της πρώτης παίκτριας.
      </p>
      <div className="ps-grid">
        {all.map((s, i) => (
          <button
            key={i}
            disabled={busy}
            className={omit.includes(i) ? "" : "selected"}
            onClick={() =>
              hide(
                omit.includes(i) ? omit.filter((j) => j !== i) : [...omit, i],
              )
            }
          >
            <img src={s.url} alt="" />
            {s.caption}
          </button>
        ))}
      </div>
      <label>
        Μουσική · προαιρετικό αρχείο αντί για τη μελωδία του Studio
        <input
          disabled={busy}
          type="file"
          accept="audio/*"
          onChange={(e) => music(e.target.files[0])}
        />
      </label>
      <div className="ps-row">
        <button disabled={busy || !portrait} onClick={() => run(poster)}>
          Αφίσα PNG
        </button>
        <button disabled={busy || !slides.length} onClick={() => run(album)}>
          Άλμπουμ ZIP
        </button>
        <button
          className="gold"
          disabled={busy || !slides.length}
          onClick={() =>
            run((signal) =>
              movie(
                [
                  ...slides,
                  { caption, kicker: winner ? title : "ΤΙΤΛΟΙ ΤΕΛΟΥΣ" },
                ],
                track,
                progress,
                signal,
              ),
            )
          }
        >
          Aftermovie · {(slides.length + 1) * 3}″
        </button>
        {busy && <button onClick={stop}>Διακοπή βίντεο</button>}
      </div>
    </>
  );
}
function History() {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem("dot:shown") || "[]");
  } catch {
    /* empty */
  }
  return (
    <>
      <p>
        Πρόσφατες προβολές του σκηνοθέτη στην TV από αυτή τη συσκευή και το ίδιο
        προφίλ εφαρμογής · {list.length}
      </p>
      <div className="ps-grid">
        {list.map((p, i) => (
          <div key={i}>
            <img loading="lazy" src={p.url} alt="" />
            {p.label}
            <br />
            {new Date(p.time).toLocaleString("el-GR")}
          </div>
        ))}
      </div>
    </>
  );
}
function PhotoStudio({ ov,config, save, library, refresh, sessions }) {
  const [cfg, change] = useState(config || empty),
    [tab, show] = useState("Σκηνοθεσία"),
    [key, scene] = useState("draw"),
    [focus, select] = useState(""),
    [filter, search] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [pairs, report] = useState([]),
    [dirty, mark] = useState(false);
  const task = useRef(null);
  useEffect(() => () => task.current?.abort(), []);
  const set = activeSet(cfg);
  const update = (patch) => {
    change({ ...cfg, ...patch });
    mark(true);
    say("");
  };
  const edit = (patch) =>
    update({ sets: { ...cfg.sets, [cfg.active]: { ...set, ...patch } } });
  const choices = options(ov),
    [, label, art] = choices.find((x) => x[0] === key) || choices[0];
  const urls = set.scenes[key] || [],
    photos = pictures(cfg, key, art?.());
  const selected = photos.find((p) => p.url === focus) || photos[0];
  const add = (values) => {
    edit({
      scenes: { ...set.scenes, [key]: [...new Set([...urls, ...values])] },
    });
    select(values[0]);
  };
  const remove = (url) =>
    edit({ scenes: { ...set.scenes, [key]: urls.filter((x) => x !== url) } });
  const files = library.filter(
    (f) =>
      /\.(jpe?g|webp|png|gif|avif)$/i.test(f.name) &&
      f.name.toLowerCase().includes(filter.toLowerCase()),
  );
  async function run(fn) {
    if (busy) return;
    task.current = new AbortController();
    lock(true);
    say("Επεξεργασία…");
    try {
      const text = await fn(task.current.signal);
      say(text || "Ολοκληρώθηκε");
    } catch (e) {
      say("Σφάλμα · " + e.message);
    } finally {
      lock(false);
    }
  }
  async function upload(batch) {
    const added = [],
      bad = [];
    for (const file of batch) {
      try {
        if (!/\.(jpg|jpeg|png|heic|webp|gif)$/i.test(file.name)) throw Error();
        added.push((await uploadMedia(file)).url);
      } catch {
        bad.push(file.name);
      }
    }
    if (added.length) add(added);
    await refresh();
    return (
      "Προστέθηκαν " +
      added.length +
      (bad.length ? " · Απέτυχαν " + bad.join(", ") : "")
    );
  }
  async function compare(signal) {
    const seen = [],
      matches = [];
    let skipped = 0;
    for (const f of files) {
      if (signal.aborted) throw Error("Ακυρώθηκε");
      say("Σύγκριση " + (seen.length + skipped + 1) + " / " + files.length);
      try {
        const bits = await signature(f.url);
        const hit = seen.find(
          (x) => x.bits.reduce((n, b, i) => n + Number(b !== bits[i]), 0) <= 5,
        );
        if (hit) matches.push([hit.url, f.url]);
        seen.push({ url: f.url, bits });
      } catch {
        skipped++;
      }
    }
    report(matches);
    return matches.length + " πιθανά ζευγάρια · " + skipped + " μη αναγνώσιμα";
  }
  return (
    <section className="ps-admin">
      <div className="ps-row">
        <b>Photo Studio</b>
        {["Σκηνοθεσία", "Ταινία βιβλιοθήκης", "Άλμπουμ & βίντεο", "Ιστορικό"].map((t) => (
          <button
            key={t}
            disabled={busy}
            className={tab === t ? "gold" : ""}
            onClick={() => {
              show(tab === t ? "" : t);
              say("");
            }}
          >
            {t}
          </button>
        ))}
        {dirty && <span>Μη αποθηκευμένες αλλαγές</span>}
      </div>
      {tab === "Ταινία βιβλιοθήκης" && <LibraryFilm {...{library,ov,sessions,run,busy,refresh}} progress={say} stop={()=>task.current?.abort()}/>}
      {tab === "Ιστορικό" && <History />}
      {tab === "Άλμπουμ & βίντεο" && (
        <Album
          sessions={sessions}
          run={run}
          progress={say}
          busy={busy}
          stop={() => task.current?.abort()}
        />
      )}
      {tab === "Σκηνοθεσία" && (
        <fieldset disabled={busy}>
          <div className="ps-row">
            <label>
              <input
                type="checkbox"
                checked={cfg.enabled}
                onChange={(e) => update({ enabled: e.target.checked })}
              />{" "}
              Ενεργό στην καμπάνια
            </label>
            <label>
              <input
                type="checkbox"
                checked={cfg.spotlight}
                onChange={(e) => update({ spotlight: e.target.checked })}
              />{" "}
              Πορτρέτα & VS
            </label>
            <button
              className="gold"
              onClick={() =>
                run(async () => {
                  await save(cfg);
                  mark(false);
                  return "Αποθηκεύτηκε · " + set.name;
                })
              }
            >
              Αποθήκευση
            </button>
          </div>
          <div className="ps-row">
            <select
              aria-label="Συλλογή"
              value={cfg.active}
              onChange={(e) => update({ active: e.target.value })}
            >
              {Object.entries(cfg.sets).map(([k, v]) => (
                <option value={k} key={k}>
                  {v.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                const name = prompt("Όνομα νέας συλλογής")?.trim();
                if (name) {
                  const id = "s" + Date.now();
                  update({
                    active: id,
                    sets: { ...cfg.sets, [id]: { ...empty.sets.base, name } },
                  });
                }
              }}
            >
              + Συλλογή
            </button>
            <select
              aria-label="Σκηνή"
              value={key}
              onChange={(e) => {
                scene(e.target.value);
                select("");
              }}
            >
              {choices.map(([k, t]) => (
                <option key={k} value={k}>
                  {set.scenes[k]?.length ? "● " : ""}
                  {t}
                </option>
              ))}
            </select>
            <select
              aria-label="Κίνηση"
              value={set.mode}
              onChange={(e) => edit({ mode: e.target.value })}
            >
              <option value="reveal">Αποκάλυψη</option>
              <option value="zoom">Ζουμ</option>
              <option value="pan">Πανοραμική</option>
              <option value="still">Στατική</option>
            </select>
          </div>
          <Preview
            key={key + set.mode + photos.length}
            photos={
              selected
                ? [selected, ...photos.filter((x) => x !== selected)]
                : []
            }
            mode={set.mode}
            label={label}
            spotlight={cfg.spotlight}
            duel={key === "duel"}
          />
          <p>
            Δείγμα κάδρων · έως τρεις εικόνες στην αποκάλυψη της TV. Η επόμενη
            εμφάνιση ξεκινά από την επόμενη φωτογραφία. Χωρίς επιλογή
            διατηρείται η αρχική εικόνα.
          </p>
          <div className="ps-grid">
            {photos.map((p) => (
              <button
                className={selected === p ? "selected" : ""}
                key={p.url}
                onClick={() => select(p.url)}
              >
                <img alt="" src={p.url} />
                {urls.length ? "Εστίαση" : "Αρχική"}
              </button>
            ))}
          </div>
          {selected && (
            <div className="ps-row">
              {["x", "y"].map((axis) => (
                <label key={axis}>
                  {axis === "x" ? "Οριζόντια" : "Κάθετα"}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={selected[axis] ?? 50}
                    onChange={(e) =>
                      edit({
                        frames: {
                          ...set.frames,
                          [selected.url]: {
                            ...set.frames[selected.url],
                            [axis]: +e.target.value,
                          },
                        },
                      })
                    }
                  />
                </label>
              ))}
              {urls.length > 0 && (
                <button onClick={() => remove(selected.url)}>
                  Απόσυρση από σκηνή
                </button>
              )}
              <button
                onClick={() =>
                  run(async () =>
                    download(await cutout(selected.url), "Portrait.png"),
                  )
                }
              >
                Αφαίρεση φόντου · PNG
              </button>
              {[
                [1920, 1080],
                [1080, 1350],
                [1080, 1920],
              ].map(([w, h]) => (
                <button
                  key={h}
                  onClick={() =>
                    run(async () =>
                      download(
                        await crop(selected, w, h),
                        "Frame-" + w + "x" + h + ".png",
                      ),
                    )
                  }
                >
                  {w}×{h} ↓
                </button>
              ))}
            </div>
          )}
          <label
            className="ps-drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!busy) {
                const batch = Array.from(e.dataTransfer.files);
                run(() => upload(batch));
              }
            }}
          >
            Σύρε φωτογραφίες εδώ ή επίλεξε αρχεία · αποθηκεύονται στη βιβλιοθήκη
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const batch = Array.from(e.target.files);
                e.target.value = "";
                run(() => upload(batch));
              }}
            />
          </label>
          <div className="ps-row">
            <input
              placeholder="Αναζήτηση βιβλιοθήκης"
              value={filter}
              onChange={(e) => {
                search(e.target.value);
                report([]);
              }}
            />
            <button onClick={() => run(compare)}>
              Εύρεση παρόμοιων ({files.length})
            </button>
          </div>
          {pairs.map(([a, b]) => (
            <div className="ps-row" key={b}>
              {[a, b].map((u) => (
                <img key={u} src={u} title={u} alt={u} style={{ width: 110 }} />
              ))}
            </div>
          ))}
          <div className="ps-grid">
            {files.map((f) => (
              <button
                key={f.url}
                disabled={urls.includes(f.url)}
                onClick={() => add([f.url])}
              >
                <img loading="lazy" src={f.url} alt="" />
                {f.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}

export default function PhotoDesk({ sessions }) {
  const [library, setLibrary] = useState([]),
    [loaded, set] = useState(null),
    [error, fail] = useState("");
  const refresh = async () => setLibrary(await listMedia({ force: true }));
  useEffect(() => {
    Promise.all([fetchOverrides(), refresh()])
      .then(([r]) => set(r?.value || {}))
      .catch((e) => fail(e.message));
  }, []);
  async function save(photoShow) {
    const next = await patchOverrides((o) => ({ ...o, photoShow }));
    applyMediaOverrides(next);
  }
  if (!loaded) return <p>{error || "Φόρτωση Photo Studio…"}</p>;
  return (
    <PhotoStudio
      ov={loaded} config={loaded.photoShow}
      sessions={sessions}
      library={library}
      refresh={refresh}
      save={save}
    />
  );
}
