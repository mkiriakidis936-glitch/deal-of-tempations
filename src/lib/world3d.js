// 34.9.0 · Δεδομένα για τον 3D χάρτη: ποια ήπειρος είναι ενεργή, ποιες πέρασαν, ποιες κατακτήσεις.
import { actsOf, currentAct, statsOf } from './campaignEngine.js';
import { CONTINENTS } from '../data/modes/campaignContent.js';

// Θέση στον «κόσμο» (% του επιπέδου) και φωτισμός ανά ήπειρο, με τη σειρά τους.
const LOOK = [[16, 70, '#38bdf8'], [24, 24, '#f97316'], [50, 68, '#a78bfa'], [50, 20, '#f43f5e'], [84, 70, '#e8c26b'], [76, 24, '#94a3b8']];

export function worldView(cg, players = []) {
  const active = currentAct(cg).continent;
  const acts = actsOf(cg);
  const past = new Set(acts.slice(0, cg.act || 0).map((a) => a.continent));
  const playable = new Set(acts.map((a) => a.continent));
  const lands = CONTINENTS.map((c, i) => {
    const [x, y, color] = LOOK[i % LOOK.length];
    return { id: c.id, name: c.name, x, y, color, playable: playable.has(c.id), active: c.id === active, done: past.has(c.id) && c.id !== active };
  }).filter((l) => l.playable || l.active);
  const pieces = players.map((p) => ({ id: p.id, name: p.name, zones: statsOf(cg, p.id).zones || 0, wanted: statsOf(cg, p.id).wanted || 0 }));
  return { lands, pieces, focus: lands.find((l) => l.active) || lands[0] };
}
