import { randomUUID } from "node:crypto";
import { filmLength, validateFilm } from "../src/cinema/film.js";

// Transient TV cues are independent of saved game state and the Villa timeline.
export function filmRelay() {
  const shows = new Map();
  function current(id, now = Date.now()) {
    const entry = shows.get(id);
    if (entry && entry.end > now) return entry;
    shows.delete(id);
  }
  function start(id, input, now = Date.now()) {
    const film = validateFilm(input);
    const at = now + 3500,
      end = at + filmLength(film);
    const entry = { film, at, end, token: randomUUID() };
    shows.set(id, entry);
    const expire = () => {
      if (shows.get(id) === entry) current(id);
    };
    setTimeout(expire, Math.min(end - now + 100, 2147483647)).unref();
    return entry;
  }
  function stop(id, token) {
    if (shows.get(id)?.token === token) shows.delete(id);
  }
  return { start, current, stop };
}
