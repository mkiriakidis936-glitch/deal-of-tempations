import React from "react";
import { MODE_MEDIA } from "@/data/brandArt";
import { movieArt } from "@/lib/movieArt";
import { lineup, photoShow } from "@/lib/photoShow";
import { code, idsFor } from "./catalog";
export function lookup(id, wide = false, at = 0, fallback = "", exact = false) {
  if (!id) return { url: fallback };
  const cfg = photoShow();
  const keys = [id + (wide ? "_tv" : "")];
  if (!exact) keys.push(id + (wide ? "" : "_tv"));
  for (const key of keys) {
    const url = movieArt(key);
    const frame = cfg?.enabled && lineup(cfg, "exp:" + key, at, url, false)[0];
    if (frame?.url) return frame;
    if (url) return { url };
  }
  return {
    url: MODE_MEDIA.deal_movie?.sections?.some((x) => keys.includes(x.id))
      ? ""
      : fallback,
  };
}
export function Art151({
  id,
  group,
  n = 1,
  wide = false,
  at,
  caption,
  empty = false,
  exact = false,
}) {
  const frame = lookup(id || code(group, n), wide, at, "", exact);
  return frame.url ? (
    <img
      src={frame.url}
      alt={caption || ""}
      className="exp-photo"
      style={{
        width: "100%",
        maxHeight: wide ? "36vh" : "26vh",
        objectFit: "contain",
        objectPosition: (frame.x ?? 50) + "% " + (frame.y ?? 50) + "%",
        borderRadius: 12,
      }}
    />
  ) : empty ? (
    <p>
      Κενή θέση · {id || code(group, n)}
      {wide ? "_tv" : ""}.jpg
    </p>
  ) : null;
}
export function prepare(g) {
  return {
    ...g,
    cards: g.cards.map((c, i) => {
      const slots = idsFor(g, c, i);
      const resolve = (tv) =>
        slots.map((id, j) => {
          const field = tv ? "tvImages" : "images",
            key = id + (tv ? "_tv" : "");
          if (Object.hasOwn(c.dirty || {}, key)) return c.dirty[key];
          return lookup(id, tv, 0, c[field]?.[j], true).url;
        });
      const mobile = resolve(false),
        tvImages = resolve(true);
      const images = mobile.map(
        (url, j) => url || tvImages[j] || lookup(c.art?.[j]).url || "",
      );
      return { ...c, slots, images, tvImages };
    }),
  };
}
export function frameIds(c, wide, at) {
  return (c.slots || c.art || c.images).map((_, j) => {
    const id = c.slots?.[j];
    if (
      c.dirty &&
      (Object.hasOwn(c.dirty, id) || Object.hasOwn(c.dirty, id + "_tv"))
    )
      return (
        (wide && c.tvImages?.[j]) ||
        c.images[j] ||
        c.tvImages?.[j] ||
        lookup(c.art?.[j], wide, at).url
      );
    return (
      lookup(id, wide, at).url ||
      (wide ? c.tvImages?.[j] : null) ||
      lookup(c.art?.[j], wide, at).url ||
      c.images[j] ||
      c.tvImages?.[j]
    );
  });
}
