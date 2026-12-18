// 32.1.0 · Release 3.0 Beta 1 · ⚙️ Αυτόματη προσαρμογή διάρκειας (40): «1 απόγευμα» / 48h / 72h.
// Από τη διάρκεια φτιάχνει το πρόγραμμα: λεπτά ανά πράξη και μοιράζει mini-games, ομαδικές κάρτες, Μυστικά Κουτιά,
// προσφορές Banker και Speed round στις πράξεις, ώστε να γεμίζει σωστά ο χρόνος.
import { FORMATS } from '../data/modes/campaignContent.js';
import { MINI_GAMES } from './miniGames.js';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS } from '../data/modes/teamTrials.js';
import { actKey, actTargetMin } from './campaignEngine.js';

// Μοιράζει μια λίστα σε n πράξεις, όσο πιο ομοιόμορφα γίνεται.
export function spread(list = [], n = 1) {
  const out = Array.from({ length: Math.max(1, n) }, () => []);
  list.forEach((x, i) => out[Math.floor((i * out.length) / list.length)].push(x));
  return out;
}

export function autoPlan(format = 'quick') {
  const f = FORMATS[format] || FORMATS.quick;
  const n = f.acts.length;
  const minis = spread(MINI_GAMES.map((g) => g.id), n);
  const teams = spread(TEAM_TRIALS.map((t) => t.id), n);
  const boxes = spread(TEAM_BOXES.map((b) => b.id), n);
  const offers = spread(BANKER_OFFERS.map((o) => o.id), n);
  return {
    format: f.id,
    auto: true,
    miniFinale: f.id === 'quick', // 25 · στο απόγευμα: Mini φινάλε (αλλάζει από το Tablet)
    acts: f.acts.map((a, i) => ({
      actKey: actKey(f.id, i), continent: a.continent,
      minutes: actTargetMin({ format: f.id, act: i }),
      minis: minis[i], teams: teams[i], boxes: boxes[i], offers: offers[i],
      speed: true,
      mono: a.continent === 'arrest_heist', snake: a.continent === 'marathon_4h', // 32.3.0 · Μονόπολη (Ήπειρος 2) · Φιδάκι (Ήπειρος 4)
    })),
  };
}
export const planOfAct = (cg = {}) => cg.plan?.acts?.[cg.act || 0] || null;
