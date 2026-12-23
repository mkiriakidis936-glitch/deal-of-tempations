// 22.0.0 · Εικονικές παίκτριες στο Escape (πρόβα): μία ενέργεια τη φορά, όπως ένα κινητό.
import * as X from './engine.js';
import { puzzleType } from './types.js';

export function escBot(cg, bots, now, rnd = Math.random, think = 2500) {
  const e = cg.escRoom;
  if (!e || e.status !== 'running' || !bots.length) return null;
  for (const t of e.teams) {
    const r = e.runs[t.id]; if (r.outcome) continue;
    const mine = bots.filter((b) => t.pids.includes(b.id)); if (!mine.length) continue;
    if (now - (r.last?.at || r.at) < think) continue;
    const d = e.defs[r.def]; const who = mine[Math.floor(rnd() * mine.length)].id;
    const act = (value) => ({ playerId: who, type: 'cg_esc', value });
    const spots = d.rooms.filter((x) => r.open.includes(x.id)).flatMap((x) => (x.spots || []).map((s) => ({ ...s, room: x.id })));
    const s = spots.find((sp) => ((sp.action === 'item' && sp.ref && r.items[sp.ref] === undefined) || (sp.action === 'room' && sp.ref && !r.open.includes(sp.ref))) && (!sp.needs || r.items[sp.needs] !== undefined));
    if (s) return r.room !== s.room ? act({ op: 'go', room: s.room }) : act(s.needs ? { op: 'use', room: s.room, spot: s.id, item: s.needs } : { op: 'tap', room: s.room, spot: s.id });
    const it = (d.items || []).find((x) => x.combine && r.items[x.id] !== undefined && r.items[x.combine.with] !== undefined && r.items[x.combine.gives] === undefined && !r.used.includes(x.id));
    if (it) return act({ op: 'combine', a: it.id, b: it.combine.with });
    const p0 = X.openPuzzles(d, r)[0]; if (!p0) continue;
    const p = X.secretOf(p0);
    const kind = puzzleType(p.type)[3];
    if (kind === 'press') { const pressed = r.press[p.id] || {}; const b = mine.find((x) => !pressed[x.id] || now - pressed[x.id] > 2000); return b ? { playerId: b.id, type: 'cg_esc', value: { op: 'press', puzzle: p.id } } : null; }
    if (kind === 'codes') { const c = (p.data?.codes || []).find((x) => !r.codes.includes(X.norm(x))); return c ? act({ op: 'scan', code: c }) : null; }
    const right = rnd() < 0.75;
    return act({ op: 'answer', puzzle: p.id, value: kind === 'done' ? 'done' : kind === 'spot' ? (p.data?.spots || []).map((q) => ({ x: q.x + q.w / 2, y: q.y + q.h / 2 })) : right ? String(p.answer || '').split('|')[0] : 'λάθος' });
  }
  return null;
}
