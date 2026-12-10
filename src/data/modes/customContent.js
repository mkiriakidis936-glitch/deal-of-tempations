// 32.5.0 · Release 3.0 Beta 5 · ✍️ Δικές σου δοκιμασίες & ομαδικές κάρτες από το Admin (19), χωρίς κώδικα.
// Admin → Κάρτες & περιεχόμενο → «✍️ Δικές μου δοκιμασίες» / «✍️ Δικές μου ομαδικές κάρτες».
// Ό,τι προσθέτεις μπαίνει στο παιχνίδι (Tablet, TV, κινητά, Πρόβα) όπως οι έτοιμες.
import { TRIALS } from './campaignContent.js';
import { TEAM_TRIALS } from './teamTrials.js';

export const CUSTOM_TRIALS = [];
export const CUSTOM_TEAM = [];
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const wheelList = (v) => [1, 2, 3].filter((n) => String(v || '').includes(String(n)));

// Δοκιμασία: εικονίδιο, τίτλος, κείμενο TV, χρονόμετρο, πόντοι επιτυχίας/αποτυχίας, εκτελέστριες, «Έξτρα».
export function customTrialOf(x = {}, i = 0) {
  const id = `cu_${String(x.id || i).replace(/[^\w]/g, '').slice(-24) || i}`;
  return {
    id, icon: x.icon || '⭐', title: String(x.title || 'Νέα δοκιμασία'), text: String(x.text || ''),
    win: { points: num(x.winPoints, 3), ...(num(x.winLoot) ? { loot: num(x.winLoot) } : {}) },
    lose: { points: -Math.abs(num(x.losePoints, 2)), ...(x.loseWanted ? { wanted: 1 } : {}) },
    ...(num(x.secs) > 0 ? { secs: num(x.secs) } : {}),
    ...(x.executors ? { executors: true } : {}),
    screen: 3, extra: !!x.extra, custom: true,
  };
}
// Ομαδική κάρτα: όπως οι Κάρτες 1–8 (κείμενα TV/κινητού, χρόνος, bonus, Τροχός σε αποτυχία).
export function customTeamOf(x = {}, i = 0) {
  const id = `ck_${String(x.id || i).replace(/[^\w]/g, '').slice(-24) || i}`;
  return {
    id, no: `Δ${i + 1}`, icon: x.icon || '⭐', title: String(x.title || 'Νέα ομαδική κάρτα'), cat: String(x.cat || 'Δική μου κάρτα'),
    secs: Math.max(10, num(x.secs, 60)), tv: String(x.tv || ''), play: String(x.play || ''), score: String(x.score || ''),
    bonus: Math.max(0, num(x.bonus, 0)), vote: !!x.vote, wheels: wheelList(x.wheels), byTeam: !!x.byTeam, custom: true,
  };
}
// Συγχρονισμός με τις λίστες του παιχνιδιού: φεύγουν οι παλιές «δικές μου», μπαίνουν οι τωρινές.
export function applyCustomTrials(items = []) {
  for (let i = TRIALS.length - 1; i >= 0; i -= 1) if (TRIALS[i].custom) TRIALS.splice(i, 1);
  items.forEach((x, i) => TRIALS.push(customTrialOf(x, i)));
  return items;
}
export function applyCustomTeam(items = []) {
  for (let i = TEAM_TRIALS.length - 1; i >= 0; i -= 1) if (TEAM_TRIALS[i].custom) TEAM_TRIALS.splice(i, 1);
  items.forEach((x, i) => TEAM_TRIALS.push(customTeamOf(x, i)));
  return items;
}
