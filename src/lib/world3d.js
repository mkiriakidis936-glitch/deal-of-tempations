// 34.9.0 · Δεδομένα για τον 3D χάρτη: ποια ήπειρος είναι ενεργή, ποιες πέρασαν, ποιες κατακτήσεις.
import { actsOf, currentAct, statsOf } from './campaignEngine.js';
import { CONTINENTS } from '../data/modes/campaignContent.js';

// Θέση στον «κόσμο» (% του επιπέδου) και φωτισμός ανά ήπειρο, με τη σειρά τους.
// 36.1.0 · και δική της κάμερα (κλίση rx, στροφή rz, ζουμ s) και δικό της φως (sun / sirens / night / neon / gold / searchlight).
const LOOK = [
  [16, 70, '#38bdf8', { rx: 24, rz: -6, s: 1.1 }, 'sun'],
  [24, 24, '#f97316', { rx: 34, rz: 8, s: 1.14 }, 'sirens'],
  [50, 68, '#a78bfa', { rx: 42, rz: -10, s: 1.18 }, 'night'],
  [50, 20, '#f43f5e', { rx: 32, rz: 12, s: 1.14 }, 'neon'],
  [84, 70, '#e8c26b', { rx: 28, rz: -14, s: 1.12 }, 'gold'],
  [76, 24, '#94a3b8', { rx: 48, rz: 4, s: 1.22 }, 'searchlight'],
];

export function worldView(cg, players = []) {
  const active = currentAct(cg).continent;
  const acts = actsOf(cg);
  const past = new Set(acts.slice(0, cg.act || 0).map((a) => a.continent));
  const playable = new Set(acts.map((a) => a.continent));
  const lands = CONTINENTS.map((c, i) => {
    const [x, y, color, cam, light] = LOOK[i % LOOK.length];
    // κατάκτηση: ποια πήρε την ήπειρο (η τελευταία πράξη της)
    const won = Object.values(cg.conquered || {}).filter((k) => k.continent === c.id && k.winner).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    // 36.0.0 · αριθμός πράξης (πρώτη φορά που παίζεται η ήπειρος) και 🔒 για όσες δεν έχουν ανοίξει ακόμα
    const no = acts.findIndex((a) => a.continent === c.id) + 1;
    const isActive = c.id === active;
    const done = past.has(c.id) && !isActive;
    return { id: c.id, name: c.name, x, y, color, cam, light, winner: won?.winner || null, no, playable: playable.has(c.id), active: isActive, done, locked: !isActive && !done };
  }).filter((l) => l.playable || l.active);
  const pieces = players.map((p) => ({ id: p.id, name: p.name, zones: statsOf(cg, p.id).zones || 0, wanted: statsOf(cg, p.id).wanted || 0 }));
  const prevId = (cg.act || 0) > 0 ? acts[(cg.act || 0) - 1]?.continent : null;
  const prev = prevId && prevId !== active ? lands.find((l) => l.id === prevId) || null : null;
  return { lands, pieces, prev, focus: lands.find((l) => l.active) || lands[0] };
}
