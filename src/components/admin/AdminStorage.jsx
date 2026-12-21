import React, { useEffect, useState, useRef } from "react";
import { request, appApi } from "@/api/apiClient";
import { buildMediaManifest } from "@/lib/mediaManifest";
const root = "/api/admin/storage";
const titles = {
  image: "Φωτογραφίες και γραφικά",
  audio: "Ήχοι",
  backup: "Αντίγραφα ασφαλείας",
  variants: "Εκδόσεις εικόνων για οθόνες",
  private: "Ιδιωτικά αρχεία",
  other: "Λοιπά αρχεία",
};
const size = (n) =>
  n >= 1e9
    ? (n / 1e9).toFixed(2) + " GB"
    : n >= 1e6
      ? (n / 1e6).toFixed(2) + " MB"
      : n >= 1000
        ? (n / 1000).toFixed(1) + " KB"
        : n + " B";
const panel =
  "rounded-2xl border border-white/10 bg-white/[.035] p-4 space-y-3";
const modes = {
  largest: "Μεγαλύτερα",
  dupes: "Διπλότυπα",
  unused: "Χωρίς αναφορά",
  all: "Όλα",
};
export default function AdminStorage() {
  const [info, setInfo] = useState(null),
    [error, fail] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [files, list] = useState(null),
    [mode, filter] = useState("largest"),
    [selected, select] = useState(null),
    [limit, more] = useState(30),
    [ready, show] = useState(false);
  const seq = useRef(0);
  async function refresh() {
    const n = ++seq.current;
    try {
      const x = await request("GET", root);
      if (n === seq.current) {
        setInfo(x);
        fail("");
      }
    } catch (e) {
      if (n === seq.current) fail(e.message);
    }
  }
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15000);
    return () => {
      clearInterval(id);
      seq.current++;
    };
  }, []);
  async function scan(message = "") {
    lock(true);
    select(null);
    list(null);
    say("Ελέγχονται αρχεία και αναφορές…");
    try {
      const [{ files: rows }, overrides] = await Promise.all([
        request("GET", root + "/scan"),
        appApi.entities.AppSetting.filter(
          { key: "media_overrides" },
          { limit: 1 },
        ),
      ]);
      const linked = new Set(
        buildMediaManifest(overrides.items[0]?.value || {}, rows).map(
          (x) => x.url,
        ),
      );
      for (const f of rows)
        if (linked.has(f.url)) f.refs.push("Θέση παιχνιδιού");
      list(rows);
      more(30);
      say(message + "Ελέγχθηκαν " + rows.length + " αρχεία βιβλιοθήκης.");
      refresh();
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  async function remove() {
    const { name, stamp } = selected;
    if (!window.confirm("Οριστική διαγραφή μόνο του αρχείου «" + name + "»;"))
      return;
    lock(true);
    try {
      await request("POST", root + "/remove", {
        name,
        version: stamp,
        confirm: name,
      });
      await scan("Διαγράφηκε το αρχείο. ");
    } catch (e) {
      say(e.message);
      select(null);
    } finally {
      lock(false);
    }
  }
  const disk = info?.disk,
    p = disk?.percent ?? 0,
    level = p >= 95 ? 95 : p >= 85 ? 85 : p >= 70 ? 70 : 0,
    color =
      level === 95
        ? "#ff7171"
        : level === 85
          ? "#ff9b50"
          : level
            ? "#efce76"
            : "#55d997";
  const rows = files || [],
    unlinked = rows.filter((x) => !x.refs.length && x.kind === "image"),
    duplicates = rows.filter((x) => x.group).sort((a, b) => a.group - b.group);
  const filtered = {
    largest: rows.slice(0, 20),
    dupes: duplicates,
    unused: unlinked,
    all: rows,
  }[mode];
  return (
    <div className="space-y-4">
      <section className={panel}>
        <div className="flex flex-wrap justify-between gap-2">
          <strong>
            {info?.volume ? "Railway Volume" : "Δίσκος εφαρμογής"}
          </strong>
          <span>Ανανέωση κάθε 15″</span>
        </div>
        {error && <p role="alert">{error}</p>}
        {disk ? (
          <>
            <div className="flex flex-wrap justify-between items-center gap-2">
              <b className="text-3xl" style={{ color }}>
                {p.toFixed(1)}%
              </b>
              <b>
                {size(disk.free)} ελεύθερα από {size(disk.total)}
              </b>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                style={{
                  background: color,
                  width: Math.min(100, p) + "%",
                  height: "100%",
                }}
              />
            </div>
            <div>
              Σε χρήση {size(disk.used)} · Δεσμευμένα από το σύστημα{" "}
              {size(disk.reserved)}
            </div>
            {level > 0 && (
              <p role="alert" style={{ color }}>
                {level === 95
                  ? "Κρίσιμη πληρότητα"
                  : level === 85
                    ? "Υψηλή πληρότητα"
                    : "Προειδοποίηση χώρου"}{" "}
                · όριο {level}%
              </p>
            )}
          </>
        ) : (
          <p>
            {info
              ? "Δεν είναι διαθέσιμη η μέτρηση του δίσκου."
              : "Ανάγνωση δίσκου…"}
          </p>
        )}
        {info?.incomplete && (
          <p role="alert">Η καταμέτρηση αρχείων είναι ελλιπής.</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(info?.categories || {}).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-black/20 p-3">
              <div className="text-sm opacity-80">{titles[k]}</div>
              <b>{size(v.size)}</b> · {v.files} αρχεία
            </div>
          ))}
        </div>
        <small>
          Τα μεγέθη αρχείων ενδέχεται να διαφέρουν από τη χρήση του δίσκου λόγω
          κατανομής χώρου και δεδομένων συστήματος.
        </small>
      </section>
      <section className={panel}>
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <b>Έλεγχος βιβλιοθήκης</b>
          <button
            className="a2-btn a2-btn--gold"
            disabled={busy}
            onClick={() => scan()}
          >
            Σάρωση αρχείων
          </button>
        </div>
        <p className="text-sm">
          Η σάρωση εντοπίζει ίδια αρχεία με σύγκριση περιεχομένου και ελέγχει
          τις αποθηκευμένες αναφορές. Έλεγξε και τυχόν εξωτερικές χρήσεις πριν
          διαγράψεις αρχείο.
        </p>
        <p role="status">{msg}</p>
        {files && (
          <>
            <div className="flex flex-wrap gap-2">
              {Object.entries(modes).map(([k, t]) => (
                <button
                  className={"a2-btn " + (mode === k ? "a2-btn--gold" : "")}
                  key={k}
                  disabled={busy}
                  onClick={() => {
                    filter(k);
                    more(30);
                    select(null);
                  }}
                >
                  {t}{" "}
                  {k === "dupes"
                    ? duplicates.length
                    : k === "unused"
                      ? unlinked.length
                      : ""}
                </button>
              ))}
            </div>
            {selected && (
              <div className={panel}>
                <div className="break-all">{selected.name}</div>
                {selected.kind === "image" ? (
                  <img
                    className="max-h-64 max-w-full mx-auto"
                    key={selected.url}
                    src={selected.url}
                    alt="Προεπισκόπηση"
                    onLoad={() => show(true)}
                    onError={() => show(false)}
                  />
                ) : (
                  <audio
                    key={selected.url}
                    className="max-w-full"
                    controls
                    src={selected.url}
                    onLoadedMetadata={() => show(true)}
                  />
                )}
                {selected.refs.length ? (
                  <p>Υπάρχουν αναφορές · {selected.refs.join(", ")}</p>
                ) : (
                  <p>
                    Εκτιμώμενη εξοικονόμηση με τη διαγραφή αυτού του αρχείου ·{" "}
                    {size(selected.size)}
                  </p>
                )}
                <div className="flex gap-2 flex-wrap">
                  <button
                    className="a2-btn"
                    disabled={busy}
                    onClick={() => select(null)}
                  >
                    Κλείσιμο
                  </button>
                  {!selected.refs.length && (
                    <button
                      className="a2-btn text-red-300"
                      disabled={busy || !ready}
                      onClick={remove}
                    >
                      Διαγραφή αρχείου
                    </button>
                  )}
                </div>
              </div>
            )}
            {!filtered.length && <p>Δεν βρέθηκαν αρχεία.</p>}
            <div className="max-h-96 overflow-auto">
              {filtered.slice(0, limit).map((f) => (
                <button
                  key={f.name}
                  disabled={busy}
                  className="w-full border-b border-white/10 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/5"
                  onClick={() => {
                    show(false);
                    select(f === selected ? null : f);
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{f.name}</span>
                    <small className="opacity-70">
                      {f.group ? "Ομάδα " + f.group + " · " : ""}
                      {f.refs.length ? "Σε χρήση" : "Χωρίς αναφορά"}
                    </small>
                  </span>
                  <b className="shrink-0">{size(f.size)} ›</b>
                </button>
              ))}
              {filtered.length > limit && (
                <button className="a2-btn" onClick={() => more(limit + 50)}>
                  Περισσότερα
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
