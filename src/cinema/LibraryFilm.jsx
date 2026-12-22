import React, { useEffect, useMemo, useState } from "react";
import { request } from "@/api/apiClient";
import { buildMediaManifest } from "@/lib/mediaManifest";
import { MEDIA_MODES } from "@/data/modes/modeRegistry";
import { styles, selection, filmLength, imageFile, soundFile } from "./film";
import { exportFilm, mp4Type } from "./render";
import Screen from "./Screen";
import "./cinema.css";
import { slug, stripPrefix } from "@/lib/autoLink";

function indexLibrary(library, ov) {
  const labels = Object.fromEntries(MEDIA_MODES.map((m) => [m.id, m.name]));
  Object.assign(labels, {
    tv: "TV",
    site: "Site & φόρμες",
    uncategorized: "Χωρίς κατηγορία",
  });
  const byURL = new Map();
  for (const file of library.filter(imageFile)) {
    const raw = ov.libraryCategories?.[file.url];
    const key =
      { heist: "arrest_heist", branding: "site", pajama: "uncategorized" }[
        raw
      ] || raw;
    byURL.set(file.url, {
      ...file,
      tags: new Set(key ? [labels[key] || key] : []),
    });
  }
  const byName = new Map();
  for (const slot of buildMediaManifest(ov, library)) {
    if (slot.group?.startsWith("xp_") && slot.filename)
      byName.set(slug(slot.filename.replace(/\.[^.]+$/, "")), slot.groupLabel);
    if (slot.groupLabel) byURL.get(slot.url)?.tags.add(slot.groupLabel);
  }
  const rows = [...byURL.values()];
  for (const x of rows) {
    const group = byName.get(slug(stripPrefix(x.name)));
    if (group) x.tags.add(group);
    if (!x.tags.size) x.tags.add("Χωρίς κατηγορία");
  }
  return rows;
}
const path = (id) => "/api/villa/cinema/" + encodeURIComponent(id);
export default function LibraryFilm({
  library,
  ov,
  sessions,
  run,
  busy,
  stop,
  progress,
  refresh,
}) {
  const top = React.useRef(null);
  const rows = useMemo(() => indexLibrary(library, ov), [library, ov]);
  const tags = useMemo(
    () =>
      [...new Set(rows.flatMap((r) => [...r.tags]))].sort((a, b) =>
        a.localeCompare(b, "el"),
      ),
    [rows],
  );
  const [photos, set] = useState([]),
    [tag, T] = useState(""),
    [query, Q] = useState(""),
    [seconds, S] = useState(3),
    [style, Y] = useState("dissolve"),
    [intro, I] = useState("DEAL OF TEMPATIONS"),
    [end, F] = useState("Τέλος"),
    [track, A] = useState(""),
    [id, J] = useState(""),
    [preview, V] = useState(null),
    [cue, C] = useState(null),
    [playing, M] = useState(false),
    [error, E] = useState("");
  const visible = rows.filter(
    (r) =>
      (!tag || r.tags.has(tag)) &&
      r.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const film = {
    photos,
    seconds,
    style,
    intro: intro.trim(),
    end: end.trim(),
    track,
  };
  const length = photos.length ? filmLength(film) / 1000 : 0;
  const selected = new Set(photos);
  const active = cue?.id === id && cue.token;
  useEffect(() => {
    if (!id) return;
    let gone = false,
      timer;
    const poll = async () => {
      try {
        const x = await request("GET", path(id));
        if (!gone) {
          C({ ...x, id });
          E("");
        }
      } catch (e) {
        if (!gone) E(e.message);
      }
      if (!gone) timer = setTimeout(poll, 2300);
    };
    if (!playing) poll();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [id, playing]);
  async function broadcast() {
    M(true);
    E("");
    try {
      const next = await request(
        "POST",
        path(id),
        active ? { stop: active } : { film },
      );
      C({ ...next, id });
    } catch (e) {
      E(e.message);
    } finally {
      M(false);
    }
  }
  function move(url, delta) {
    set((old) => {
      const a = [...old],
        i = a.indexOf(url);
      a.splice(i, 1);
      a.splice(i + delta, 0, url);
      return a;
    });
  }
  return (
    <div className="cf18" ref={top}>
      <div className="ps-row">
        <b>Ταινία βιβλιοθήκης</b>
        <span>
          {photos.length} / {rows.length} εικόνες · {Math.floor(length / 60)}′{" "}
          {length % 60}″
        </span>
      </div>
      {preview && (
        <>
          <Screen
            film={preview.film}
            start={preview.start}
            onEnd={() => V(null)}
          />
          <button onClick={() => V(null)}>Κλείσιμο προεπισκόπησης</button>
        </>
      )}
      <fieldset disabled={busy || !!preview || playing}>
        <div className="ps-row">
          <select
            aria-label="Κατηγορία ταινίας"
            value={tag}
            onChange={(e) => T(e.target.value)}
          >
            <option value="">Όλες οι κατηγορίες</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input
            type="search"
            placeholder="Όνομα αρχείου"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          <button onClick={() => set(selection(photos, visible, true))}>
            Επιλογή όλων ({visible.length})
          </button>
          <button onClick={() => set(selection(photos, visible, false))}>
            Αφαίρεση επιλογής φίλτρου
          </button>
          <button onClick={() => set([])}>Καθαρισμός επιλογής</button>
          <button
            onClick={() =>
              run(async () => {
                await refresh();
                return "Η λίστα ανανεώθηκε.";
              })
            }
          >
            Ανανέωση εικόνων
          </button>
        </div>
        <div className="ps-grid">
          {visible.map((r) => (
            <button
              key={r.url}
              aria-pressed={selected.has(r.url)}
              title={r.name}
              onClick={() => set(selection(photos, [r], !selected.has(r.url)))}
            >
              <img loading="lazy" src={r.url} alt="" />
              {selected.has(r.url) ? "✓ " : ""}
              {r.name}
            </button>
          ))}
        </div>
        {!visible.length && <p>Δεν βρέθηκαν εικόνες.</p>}
        {!!photos.length && (
          <details>
            <summary>Σειρά προβολής · {photos.length}</summary>
            <div className="cf-order">
              {photos.map((url, i) => (
                <div key={url}>
                  <span>
                    {i + 1}. {url.split("/").pop()}
                  </span>
                  <button
                    aria-label="Πιο πριν"
                    disabled={!i}
                    onClick={() => move(url, -1)}
                  >
                    ↑
                  </button>
                  <button
                    aria-label="Πιο μετά"
                    disabled={i === photos.length - 1}
                    onClick={() => move(url, 1)}
                  >
                    ↓
                  </button>
                  <button
                    aria-label="Αφαίρεση από ταινία"
                    onClick={() => set(photos.filter((u) => u !== url))}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </details>
        )}
        <div className="ps-row">
          <label>
            Εισαγωγή
            <input
              value={intro}
              maxLength={120}
              onChange={(e) => I(e.target.value)}
            />
          </label>
          <label>
            Φινάλε
            <input
              value={end}
              maxLength={120}
              onChange={(e) => F(e.target.value)}
            />
          </label>
          <label>
            Διάρκεια ανά εικόνα ή τίτλο
            <select value={seconds} onChange={(e) => S(+e.target.value)}>
              {Array.from({ length: 60 }, (_, i) => (
                <option value={i + 1} key={i}>
                  {i + 1}″
                </option>
              ))}
            </select>
          </label>
          <label>
            Μετάβαση
            <select value={style} onChange={(e) => Y(e.target.value)}>
              {Object.entries(styles).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Μουσική
            <select value={track} onChange={(e) => A(e.target.value)}>
              <option value="">Χωρίς μουσική</option>
              {library.filter(soundFile).map((r) => (
                <option key={r.url} value={r.url}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="ps-row">
          <button
            className="gold"
            disabled={!photos.length}
            onClick={() => {
              V({ film, start: Date.now() });
              top.current?.scrollIntoView({ block: "start" });
            }}
          >
            Προεπισκόπηση ταινίας
          </button>
          <button
            disabled={!photos.length || !mp4Type()}
            onClick={() => run((signal) => exportFilm(film, signal, progress))}
          >
            Εξαγωγή MP4
          </button>
        </div>
        <p>
          {mp4Type()
            ? "Για εξαγωγή σε πραγματικό χρόνο κράτησε την καρτέλα ανοιχτή και ενεργή."
            : "Για MP4 άνοιξε το Studio σε ενημερωμένο Chrome ή Safari."}
        </p>
      </fieldset>
      {busy && <button onClick={stop}>Ακύρωση</button>}
      <div className="ps-row">
        <label>
          Παρτίδα TV
          <select
            value={id}
            disabled={playing}
            onChange={(e) => {
              J(e.target.value);
              C(null);
              E("");
            }}
          >
            <option value="">Επίλεξε παρτίδα</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.sessionCode} ·{" "}
                {s.state?.players?.map((p) => p.name).join(", ")}
              </option>
            ))}
          </select>
        </label>
        <button
          className="gold"
          disabled={
            playing ||
            !id ||
            (!active && (busy || !!preview || !photos.length || cue?.id !== id))
          }
          onClick={broadcast}
        >
          {active ? "Διακοπή μετάδοσης" : "Μετάδοση στην TV"}
        </button>
        {active && (
          <strong>Σε μετάδοση · {Math.ceil(cue.remaining / 1000)}″</strong>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
