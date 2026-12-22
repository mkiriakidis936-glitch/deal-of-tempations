import Screen from '@/cinema/Screen';
import React, { useEffect, useRef, useState } from "react";
import { request } from "@/api/apiClient";
import "./villa.css";
export function Canvas({ s }) {
  if (!s) return null;
  return (
    <div className={"vl-canvas vl-" + s.layout} style={{ "--ink": s.color }}>
      {s.image && (
        <img src={s.image} className={s.zoom ? "vl-zoom" : ""} alt="" />
      )}
      <div className="vl-caption">
        <small>DEAL OF TEMPATIONS　 /　 {String(s.act).padStart(2, "0")}</small>
        <strong>{s.title}</strong>
        <p>{s.text}</p>
      </div>
    </div>
  );
}
export function VillaTV({ id, mute, hide }) {
  const [show, set] = useState(null),
    [blocked, block] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!id) return;
    let known = "", plan, start;
    let gone = false,
      timer;
    async function loop() {
      try {
        const x = await request(
          "GET",
          "/api/villa/on/" + encodeURIComponent(id) + (known?"?known="+known:""),
        );
        if (x.cinema && x.film) {
          known=x.cinema;
          plan=x.film;
          start=Date.now()+x.at-x.now;
        }
        if (!gone) set({ ...x, id, plan, start });
      } catch {
        if (!gone) set(null);
      }
      if (!gone) timer = setTimeout(loop, 1800);
    }
    loop();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [id]);
  const live = !hide && show?.id === id ? show.live : null;
  const play = live?.audio && !mute && !show?.muted;
  useEffect(() => {
    block(false);
    if (play && ref.current) {
      const el = ref.current;
      el.play().catch(() => {
        if (el === ref.current) block(true);
      });
    }
  }, [live?.cue, play]);
  if (hide || show?.id !== id) return null;
  if (show.cinema && show.plan) return <Screen key={show.cinema} film={show.plan} start={show.start} tv mute={mute||show.muted}/>;
  return (
    <>
      {live && (
        <div className="vl-air" key={live.cue}>
          <Canvas s={live} />
          {play && <audio ref={ref} src={live.audio} />}
          {blocked && (
            <button
              type="button"
              onClick={() =>
                ref.current
                  ?.play()
                  .then(() => block(false))
                  .catch(() => {})
              }
            >
              Ενεργοποίηση ήχου
            </button>
          )}
        </div>
      )}
      {!live && show.comment && (
        <div className="vl-comment">{show.comment}</div>
      )}
    </>
  );
}
