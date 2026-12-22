import React, { useEffect, useRef, useState } from "react";
import { renderer } from "./render";
import { filmLength } from "./film";
export default function Screen({
  film,
  start,
  mute = false,
  tv = false,
  onEnd,
}) {
  const ref = useRef(),
    music = useRef(),
    [blocked, B] = useState(false),
    [error, E] = useState(""),
    [ended, D] = useState(false),
    [playing, P] = useState(false);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  useEffect(() => {
    const r = renderer(ref.current, film),
      len = filmLength(film);
    let timer;
    function tick() {
      const time = Date.now() - start;
      if (time >= len) {
        D(true);
        finish.current?.();
        return;
      }
      if (time >= 0) {
        P(true);
        try {
          r.draw(time);
          E("");
        } catch (e) {
          E(e.message);
        }
      }
      timer = setTimeout(tick, 42);
    }
    tick();
    return () => clearTimeout(timer);
  }, [film, start]);
  useEffect(() => {
    const el = music.current;
    if (!el || !playing || mute || ended) return;
    function sync() {
      if (Number.isFinite(el.duration) && el.duration)
        el.currentTime = (Math.max(0, Date.now() - start) / 1000) % el.duration;
    }
    el.onloadedmetadata = sync;
    sync();
    el.play().then(
      () => B(false),
      () => B(true),
    );
    return () => {
      el.onloadedmetadata = null;
      el.pause();
    };
  }, [playing, mute, ended, start]);
  if (ended) return null;
  return (
    <div
      style={{
        position: tv ? "fixed" : "relative",
        ...(tv
          ? { inset: 0, zIndex: 2147483640 }
          : { maxWidth: 820, margin: "12px auto", aspectRatio: "16/9" }),
        display: playing ? "grid" : "none",
        placeItems: "center",
        background: "#070509",
      }}
    >
      <canvas
        ref={ref}
        width="1280"
        height="720"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          position: "absolute",
        }}
      />
      {film.track && <audio loop ref={music} src={film.track} />}
      {blocked && !mute && (
        <button
          style={{
            position: "absolute",
            bottom: 24,
            background: "#edc46f",
            color: "#211315",
            padding: 12,
          }}
          onClick={() =>
            music.current.play().then(
              () => B(false),
              () => B(true),
            )
          }
        >
          Ενεργοποίηση μουσικής
        </button>
      )}
      {error && (
        <div
          role="alert"
          style={{
            position: "absolute",
            background: "#180e15",
            color: "white",
            padding: 16,
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
