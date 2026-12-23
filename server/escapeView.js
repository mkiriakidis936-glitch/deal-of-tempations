// Escape: τι βλέπει κάθε συσκευή. Απαντήσεις, κωδικοί, σημεία, επόμενες βοήθειες και στοιχεία άλλων συσκευών μένουν στον server και στο Tablet.
import { available, deviceOfPid, norm, teamOf } from '../src/escape/engine.js';

const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const list = (x) => (Array.isArray(x) ? x : []);
const lockLen = (p) => Math.max(3, Math.min(8, String(p.answer || '').split('|')[0].replace(/,/g, '').length || 4));

export function publicEscape(e, playerId = null) {
  if (!obj(e) || !obj(e.runs) || !obj(e.defs)) return e;
  const mine = playerId ? teamOf(e, playerId) : null;
  // Κινητό: μόνο η ομάδα της. TV (χωρίς παίκτρια): όλες οι ομάδες.
  const ids = playerId ? (mine ? [mine.id] : []) : Object.keys(e.runs);
  const own = mine ? e.runs[mine.id] : null;
  const devices = mine ? [deviceOfPid(mine, playerId)] : playerId ? [] : ['tv', 'tv2', 'tv3'];
  const holds = (id) => !!own && own.items?.[id] !== undefined && !list(own.used).includes(id);
  const runs = Object.fromEntries(ids.map((id) => [id, { ...e.runs[id], attempts: [] }]));
  const defs = {};
  for (const run of Object.values(runs)) {
    const d = e.defs[run.def];
    if (!d || defs[run.def]) continue;
    const seen = Object.values(runs).filter((r) => r.def === run.def);
    const puzzle = (p) => {
      const out = { id: p.id, title: p.title, type: p.type, lock: p.lock, room: p.room, needPuzzles: p.needPuzzles, needItems: p.needItems, anyOf: p.anyOf, split: list(p.split).filter((s) => devices.includes(s.dev)) };
      if (!seen.some((r) => available(d, r, p))) return out;
      Object.assign(out, { prompt: p.prompt, photo: p.photo, audio: p.audio });
      if (!own) return out; // η TV δείχνει μόνο τίτλο και εκφώνηση
      const { spots, codes, hidden, ...data } = p.data || {};
      if (spots) data.spots = list(spots).map(() => ({}));
      if (codes) data.codes = list(codes).map((c) => (list(own.codes).includes(norm(c)) ? norm(c) : ''));
      if (hidden && (!p.data.tool || holds(p.data.tool))) data.hidden = hidden;
      const shown = own.hints?.[p.id] || 0;
      return { ...out, data, len: lockLen(p), hints: list(p.hints).map((h, i) => (i < shown ? h : '')) };
    };
    const spot = (s) => {
      const { needs, ref, text, consume: _consume, ...rest } = s;
      if (needs && !holds(needs)) return { ...rest, locked: true };
      return { ...rest, ...(s.action === 'text' ? { text } : {}), ...(s.action === 'puzzle' ? { ref } : {}) };
    };
    defs[run.def] = {
      id: d.id, name: d.name, story: d.story, cover: d.cover, mode: d.mode, minutes: d.minutes, music: d.music, hintsMax: d.hintsMax, board: d.board, outcomes: d.outcomes, start: d.start,
      rooms: list(d.rooms).map((r) => (seen.some((x) => list(x.open).includes(r.id)) ? { ...r, spots: own ? list(r.spots).map(spot) : [] } : { id: r.id })),
      items: list(d.items).filter((it) => seen.some((r) => r.items?.[it.id] !== undefined)).map(({ combine: _combine, ...it }) => it),
      puzzles: list(d.puzzles).map(puzzle),
    };
  }
  return { ...e, defs, runs };
}
