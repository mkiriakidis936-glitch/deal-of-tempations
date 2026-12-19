import React, { useEffect, useMemo, useState } from "react";
import { activeSet, lineup, photoShow, remember } from "@/lib/photoShow";
import { selfieById } from "@/lib/selfies";
import { MOMENT_MS, PhotoMoment } from "./NightFilm";
import "./photoShow.css";

export function Frame({ photo, mode, children, onError }) {
  return (
    <div className={"ps-frame ps-" + mode}>
      <img
        key={photo.url}
        src={photo.url}
        onError={onError}
        alt=""
        style={{
          objectPosition: (photo.x ?? 50) + "% " + (photo.y ?? 50) + "%",
          transformOrigin: (photo.x ?? 50) + "% " + (photo.y ?? 50) + "%",
        }}
      />
      {children}
    </div>
  );
}
export function Scene({
  photos,
  elapsed,
  mode,
  people = [],
  label,
  logKey,
  background,
  ms = MOMENT_MS,
}) {
  const n = Math.min(photos.length, 3);
  const index = Math.max(0, Math.min(n - 1, Math.floor((elapsed * n) / ms)));
  const photo = photos[index];
  const [broken, set] = useState([]);
  const visible =
    photo && !broken.includes(photo.url)
      ? photo
      : photos.find((p) => !broken.includes(p.url));
  useEffect(() => {
    if (logKey && visible?.url) {
      const img = new Image();
      img.onload = () =>
        remember({ url: visible.url, event: logKey, label, time: Date.now() });
      img.src = visible.url;
      return () => {
        img.onload = null;
      };
    }
  }, [visible?.url, logKey, label]);
  if (!visible && !people.length) return null;
  return (
    <div className="ps-stage">
      {visible && (
        <Frame
          photo={visible}
          mode={mode === "reveal" && index ? "zoom" : mode}
          onError={() => set((b) => [...b, visible.url])}
        />
      )}
      {!visible && background && (
        <Frame photo={{ url: background }} mode="still" />
      )}
      <div className="ps-shade" />
      <div className="ps-caption">
        <small>DEAL OF TEMPATIONS</small>
        <strong>{label}</strong>
      </div>
      <div className="ps-cast">
        {people.map((p, i) => (
          <React.Fragment key={p.id || i}>
            {i > 0 && <b>VS</b>}
            <div>
              {p.url ? <img src={p.url} alt="" /> : <em>{p.name?.[0]}</em>}
              <strong>{p.name}</strong>
              <span>{p.score != null ? p.score + " πόντοι" : ""}</span>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
export function Directed({ item, now, rank, scene, result = false }) {
  const cfg = photoShow(),
    set = activeSet(cfg);
  const at = item.at,
    key = scene || item.scene;
  const photos = useMemo(() => {
    if (!cfg.enabled || !key) return [];
    let store;
    try {
      if (window.top === window.self && window.location.pathname === "/tv") store = window.localStorage;
    } catch {
      /* no storage */
    }
    return lineup(cfg, key, at, item.img, store);
  }, [cfg, key, at, item.img]);
  if (!cfg.enabled || !key || (!photos.length && !result))
    return result ? null : <PhotoMoment src={item.img} at={at} now={now} />;
  const people =
    cfg.spotlight === false
      ? []
      : [item.pid, item.pid2]
          .filter(Boolean)
          .map((id) => rank.find((p) => p.id === id))
          .filter(Boolean)
          .map((p) => ({ ...p, url: selfieById(p.id) }));
  if (!photos.length && !people.length) return null;
  return (
    <div className={result ? "ps-result" : "ps-full"} key={key + at}>
      <Scene
        photos={photos}
        elapsed={now - at}
        mode={set.mode || "reveal"}
        people={people}
        label={item.title}
        logKey={
          typeof window !== "undefined" &&
          window.top === window.self &&
          /^\/tv/.test(window.location.pathname)
            ? key + ":" + at
            : null
        }
      />
    </div>
  );
}
