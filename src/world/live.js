// 21.0.0 · Ζωντανή κατάσταση του κόσμου από την παρτίδα (μόνο ανάγνωση — δεν αλλάζει τίποτα στο παιχνίδι).
import * as E from '@/lib/campaignEngine';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { gamesForAct, contGameOf } from '@/data/modes/continentGames';
import { regionOf, world } from './config';

export function liveWorld(cg = {}, players = [], cfg = world()) {
  const acts = E.actsOf(cg);
  const cur = E.currentAct(cg);
  const idx = cg.act || 0;
  const done = new Set(Object.values(cg.conquered || {}).map((c) => c?.continent).filter(Boolean));
  const order = acts.map((a) => a.continent);
  const next = acts[idx + 1]?.continent || null;
  const activeGames = [cg.cgame?.id && contGameOf(cg.cgame.id)?.title, cg.game && cg.game !== 'none' && cg.game, cg.trial?.id && 'trial', cg.card?.id && 'card'].filter(Boolean);
  const regions = CONTINENTS.map((c) => {
    const r = regionOf(cfg, c.id);
    const inAct = order.indexOf(c.id);
    const state = c.id === cur.continent ? 'active' : done.has(c.id) ? 'done' : inAct > idx ? 'available' : inAct === -1 ? 'locked' : 'done';
    const games = (r.games?.length ? r.games.map(contGameOf).filter(Boolean) : inAct >= 0 ? gamesForAct(c.id, cg.format, inAct) : []).map((g) => ({ id: g.id, title: g.title }));
    const winner = Object.values(cg.conquered || {}).find((x) => x?.continent === c.id)?.winner || null;
    return { id: c.id, no: c.no, name: c.short, text: c.motif || '', state, x: r.x, y: r.y, photo: r.photo, buildings: r.buildings || [], points: r.points || [], games, winner, act: inAct };
  });
  const finished = Object.keys(cg.conquered || {}).length;
  return {
    regions, active: cur.continent, next, actIndex: idx, actTotal: acts.length, actTitle: cur.title || '',
    progress: acts.length ? Math.round((finished / acts.length) * 100) : 0,
    games: activeGames, pawns: players.map((p) => ({ id: p.id, name: p.name, at: cur.continent })),
  };
}
// Μετακίνηση: όταν άλλαξε η πράξη πριν από λίγο, από την προηγούμενη ήπειρο στη νέα.
export function travelOf(cg = {}, cfg = world(), now = Date.now()) {
  if (!cfg.enabled || !cfg.travel || !cg.actStartedAt || (cg.act || 0) < 1) return null;
  if (now - cg.actStartedAt > cfg.travelMs) return null;
  const acts = E.actsOf(cg);
  const from = acts[(cg.act || 0) - 1]?.continent;
  const to = E.currentAct(cg).continent;
  return from && to && from !== to ? { from, to, at: cg.actStartedAt, ms: cfg.travelMs, style: cfg.style } : null;
}
// Φάσεις της μετακίνησης (21.2.3): απομάκρυνση → όλος ο κόσμος → επισήμανση → προσέγγιση → αποκάλυψη → έναρξη.
export const TRAVEL_STAGES = [[0, 'Η κάμερα απομακρύνεται'], [0.2, 'Ολόκληρος ο κόσμος'], [0.38, 'Η επόμενη περιοχή'], [0.55, 'Πλησιάζουμε τον προορισμό'], [0.8, 'Το νέο περιβάλλον'], [0.93, 'Ξεκινά η πράξη']];
export const stageAt = (p) => TRAVEL_STAGES.reduce((s, [t, l], i) => (p >= t ? i : s), 0);
